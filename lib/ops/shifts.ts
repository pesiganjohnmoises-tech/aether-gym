import { OpsError } from "./errors";
import type { Db } from "./db";
import { opsDb } from "./db";
import {
  audit,
  currentShift,
  getConfig,
  getPlans,
  MEMBER_PAY_METHODS,
  openShiftFor,
  productNamesMap,
  retailCash,
  shiftIdFor,
  shiftSnapshot,
  shiftStats,
  STAFF_EXPENSE_METHODS,
  staffExpenseCategories,
  WALK_IN,
  VOID,
} from "./core";
import type { ShiftRow } from "./core";
import {
  dateStr,
  formatManilaDate,
  formatManilaDateTime,
  formatManilaTime,
  id_,
  manilaParts,
  money,
  num,
  rangeFor,
  str,
  todayManila,
} from "./dates";
import { memberCounts, expiringList, listMemberViews, upcomingExpiringMembers } from "./members";
import { listProducts } from "./inventory";
import type { OpsUser, ShiftSnapshot, ShiftStats } from "./types";
import { parseAttendanceId } from "./walkin";
import { recordVoucherRedemption, resolveVoucher, voidWalkInRedemption } from "./vouchers";

function retailMethod(method: unknown): string {
  const value = str(method).trim().toLowerCase();
  if (!value || value === "cash") return "Cash";
  if (value === "gcash") return "GCash";
  throw new OpsError("Please choose Cash or GCash.");
}

export async function startShift(user: OpsUser) {
  const existing = await openShiftFor(user);
  if (existing) return { shift: existing };
  const sql = opsDb();
  const id = id_("SHIFT");
  const now = new Date();
  await sql`
    INSERT INTO ops_shifts (id, staff_id, staff_name, start_time, status)
    VALUES (${id}, ${user.id}, ${user.name}, ${now}, 'OPEN')
  `;
  return { shift: { id, start: formatManilaDateTime(now) } };
}

async function lockCurrentShift(t: Db, user: OpsUser): Promise<ShiftRow> {
  const rows: any[] = await t`
    SELECT * FROM ops_shifts
    WHERE staff_id = ${user.id} AND end_time IS NULL
    ORDER BY start_time DESC LIMIT 1 FOR UPDATE
  `;
  if (!rows[0]) throw new OpsError("Please start your shift first.", "NO_SHIFT");
  return rows[0] as ShiftRow;
}

export async function getDeskHomeData(user: OpsUser, open?: { id: string } | null) {
  const sql = opsDb();
  const shift = open ?? (await openShiftFor(user));
  if (!shift) throw new OpsError("Please start your shift first.", "NO_SHIFT");
  const [snapshot, cfg, cats, upcomingExpiring] = await Promise.all([
    shiftSnapshot(sql, shift.id),
    getConfig(sql),
    staffExpenseCategories(sql),
    upcomingExpiringMembers(7, sql),
  ]);
  return {
    shift: snapshot,
    walkInFee: cfg.walkInFee,
    expenseMethods: STAFF_EXPENSE_METHODS,
    categories: cats.filter((c) => c.active),
    upcomingExpiring,
  };
}

export async function getDeskProductsData(user: OpsUser, open?: { id: string } | null) {
  const sql = opsDb();
  const shift = open ?? (await openShiftFor(user));
  if (!shift) throw new OpsError("Please start your shift first.", "NO_SHIFT");
  const [snapshot, products] = await Promise.all([
    shiftSnapshot(sql, shift.id),
    listProducts(true, sql),
  ]);
  return { shift: snapshot, products };
}

export async function getDeskMembersData() {
  const [views, plans] = await Promise.all([listMemberViews(), getPlans(false)]);
  return {
    expiring: expiringList(views).slice(0, 25),
    expiredMembers: views
      .filter((v) => v.status === "EXPIRED" && v.days != null && v.days >= -7)
      .sort((a, b) => (b.days ?? 0) - (a.days ?? 0))
      .slice(0, 25),
    expiringSoon: views
      .filter((v) => v.status === "EXPIRING_SOON")
      .sort((a, b) => (a.days ?? 0) - (b.days ?? 0))
      .slice(0, 25),
    activeMembers: memberCounts(views).active,
    plans: plans.map((p) => ({ name: p.name, months: p.months, price: p.price, coaching: p.coaching })),
    memberPayMethods: MEMBER_PAY_METHODS,
  };
}

export async function walkIn(user: OpsUser, paymentMethod: unknown, voucherCode?: unknown) {
  const method = retailMethod(paymentMethod);
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const s = await lockCurrentShift(t, user);
    const cfg = await getConfig(t);
    const originalFee = money(cfg.walkInFee);
    const voucher = await resolveVoucher(t, voucherCode, { kind: "walkin", originalAmount: originalFee });
    const finalFee = voucher ? voucher.finalAmount : originalFee;
    const now = new Date();
    const mp = manilaParts(now);
    const rows: any[] = await t`
      INSERT INTO ops_attendance (date, member_id, member_name, check_in_time, staff_id, shift_id, fee, payment_method, notes)
      VALUES (${mp.date}, ${WALK_IN}, 'Walk-in', ${now}, ${user.id}, ${s.id}, ${finalFee}, ${method},
        ${voucher ? `Voucher ${voucher.code}` : ""})
      RETURNING id
    `;
    if (voucher) {
      await recordVoucherRedemption(t, user, voucher, {
        kind: "walkin",
        referenceId: str(rows[0].id),
        memberName: "Walk-in",
        shiftId: s.id,
      });
    }
    return {
      shift: await shiftSnapshot(t, s.id),
      voucher: voucher
        ? { code: voucher.code, discount: voucher.discount, finalAmount: voucher.finalAmount }
        : null,
    };
  });
}

export async function voidWalkIn(user: OpsUser, attendanceId: string) {
  const id = parseAttendanceId(attendanceId);
  if (!id) throw new OpsError("Walk-in not found.");
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const s = await lockCurrentShift(t, user);
    const rows: any[] = await t`
      UPDATE ops_attendance
      SET notes = ${VOID}
      WHERE id = ${id}::bigint
        AND shift_id = ${s.id}
        AND member_id = ${WALK_IN}
        AND notes <> ${VOID}
      RETURNING id
    `;
    if (!rows[0]) throw new OpsError("That walk-in was not found on your open shift.");
    await voidWalkInRedemption(t, user, str(rows[0].id), "Walk-in deleted");
    return { shift: await shiftSnapshot(t, s.id) };
  });
}

export type SaleItem = { sku: string; qty: number };

export async function sell(user: OpsUser, items: SaleItem[], paymentMethod: unknown) {
  const method = retailMethod(paymentMethod);
  if (!Array.isArray(items) || !items.length) throw new OpsError("Nothing to charge.");

  const want: Record<string, number> = {};
  for (const item of items) {
    const qty = Math.floor(Number(item && item.qty));
    if (!(qty > 0)) throw new OpsError("Invalid quantity.");
    want[str(item.sku)] = (want[str(item.sku)] || 0) + qty;
  }

  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const s = await lockCurrentShift(t, user);
    const now = new Date();
    const mp = manilaParts(now);
    const txn = id_("SALE");
    const lines: any[] = [];
    let total = 0;

    for (const sku of Object.keys(want).sort()) {
      const rows: any[] = await t`SELECT * FROM ops_products WHERE sku = ${sku} FOR UPDATE`;
      const p = rows[0];
      if (!p || !p.active) throw new OpsError("A product in this order is no longer available.");
      const stock = num(p.quantity);
      const qty = want[sku];
      if (qty > stock) throw new OpsError(`Not enough stock. Only ${stock} ${str(p.name)} remain.`);
      const price = num(p.sale_price);
      total += price * qty;

      lines.push({
        sku,
        qty,
        unitPrice: price,
        totalPrice: money(price * qty),
        name: str(p.name),
        prev: stock,
      });
    }

    for (const l of lines) {
      await t`UPDATE ops_products SET quantity = ${l.prev - l.qty} WHERE sku = ${l.sku}`;
      await t`
        INSERT INTO ops_sales (transaction_id, date, member_id, sku, quantity, unit_price, total_price,
          staff_id, payment_method, notes, time, shift_id, status, product_name)
        VALUES (${txn}, ${mp.date}, ${WALK_IN}, ${l.sku}, ${l.qty}, ${l.unitPrice}, ${l.totalPrice},
          ${user.id}, ${method}, '', ${mp.time}, ${s.id}, '', ${l.name})
      `;
      await t`
        INSERT INTO ops_inventory_transactions (id, sku, transaction_type, quantity, previous_stock,
          new_stock, reason, reference_id, created_at, user_name)
        VALUES (${id_("INVT")}, ${l.sku}, 'SALE', ${-l.qty}, ${l.prev}, ${l.prev - l.qty}, '',
          ${txn}, now(), ${user.name})
      `;
    }

    return {
      total: money(total),
      shift: await shiftSnapshot(t, s.id),
      products: await listProducts(true, t),
    };
  });
}

export async function shiftReview(user: OpsUser) {
  const sql = opsDb();
  const s = await currentShift(user, sql);
  const st = await shiftStats(sql, s.id);
  return {
    id: s.id,
    staff: str(s.staff_name),
    start: formatManilaDateTime(s.start_time),
    end: formatManilaDateTime(new Date()),
    ...st,
  };
}

async function closeShift(t: Db, s: ShiftRow, cash: number, notes: string) {
  const st = await shiftStats(t, s.id);
  const now = new Date();
  const [visitRow] = await t`
    SELECT count(*)::int AS n FROM ops_attendance
    WHERE shift_id = ${s.id} AND member_id <> ${WALK_IN} AND notes <> ${VOID}
  `;
  const diff = money(cash - st.expectedCash);
  await t`
    UPDATE ops_shifts
    SET end_time = ${now}, walk_ins = ${st.walkIns}, member_check_ins = ${num(visitRow?.n)},
        items_sold = ${st.itemsSold}, product_sales = ${st.productSales}, walk_in_sales = ${st.walkInSales},
        total_sales = ${st.totalSales}, cash_counted = ${cash}, expected_cash = ${st.expectedCash},
        cash_difference = ${diff}, notes = ${notes}, status = 'CLOSED', submitted_at = ${now},
        membership_sales = ${st.membershipSales}, coaching_sales = ${st.coachingSales},
        non_cash_sales = ${st.nonCashSales}, shift_expenses = ${st.cashExpenses}
    WHERE id = ${s.id}
  `;
  return {
    staff: str(s.staff_name),
    start: formatManilaDateTime(s.start_time),
    end: formatManilaDateTime(now),
    actualCash: cash,
    difference: diff,
    notes,
    ...st,
  };
}

export async function endShift(user: OpsUser, req: any) {
  const cash = str(req.actualCash);
  if (cash === "" || !(Number(cash) >= 0)) throw new OpsError("Please enter the actual cash in the drawer.");
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const s = await lockCurrentShift(t, user);
    if (str(req.shiftId) && str(req.shiftId) !== s.id) {
      throw new OpsError("This shift has already been submitted.", "NO_SHIFT");
    }
    const summary = await closeShift(t, s, money(cash), str(req.notes));
    return { summary };
  });
}

export async function closeShiftByOwner(user: OpsUser, req: any) {
  const cash = str(req.actualCash);
  if (cash === "" || !(Number(cash) >= 0)) throw new OpsError("Please enter the actual cash.");
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const rows: any[] = await t`SELECT * FROM ops_shifts WHERE id = ${str(req.shiftId)} FOR UPDATE`;
    const s = rows[0] as ShiftRow | undefined;
    if (!s) throw new OpsError("Shift not found.");
    if (s.end_time) throw new OpsError("This shift has already been submitted.");
    const note = `Closed by ${user.name}. ${str(req.notes)}`.trim();
    const summary = await closeShift(t, s, money(cash), note);
    await audit(
      t,
      user,
      "SHIFT_CLOSED_BY_OWNER",
      "Shift",
      s.id,
      `Closed ${str(s.staff_name)}'s open shift (cash ₱${money(cash)})`,
      null,
      str(req.notes),
    );
    return { summary };
  });
}

export type ShiftListRow = {
  id: string;
  staff: string;
  staffId: string;
  date: string;
  start: string;
  end: string;
  walkIns: number;
  itemsSold: number;
  sales: number;
  expected: number;
  nonCash: number;
  actual: number | null;
  difference: number | null;
  notes: string;
  status: "OPEN" | "CLOSED";
  submittedAt: string;
  hoursOpen: number;
  long: boolean;
};

export async function shiftRow(s: ShiftRow, stats?: ShiftStats | null): Promise<ShiftListRow> {
  const open = !s.end_time;
  const st = open ? (stats ?? (await shiftStats(opsDb(), s.id))) : null;
  const hours = open ? (Date.now() - new Date(s.start_time).getTime()) / 3600000 : 0;
  const cashCounted = s.cash_counted;
  return {
    id: str(s.id),
    staff: str(s.staff_name),
    staffId: str(s.staff_id),
    date: formatManilaDate(s.start_time),
    start: formatManilaDateTime(s.start_time),
    end: formatManilaDateTime(s.end_time),
    walkIns: open ? st!.walkIns : num(s.walk_ins),
    itemsSold: open ? st!.itemsSold : num(s.items_sold),
    sales: open ? st!.grossSales : money(num(s.total_sales) + num(s.non_cash_sales)),
    expected: open ? st!.expectedCash : s.expected_cash == null ? num(s.total_sales) : num(s.expected_cash),
    nonCash: open ? st!.nonCashSales : num(s.non_cash_sales),
    actual: cashCounted == null ? null : num(cashCounted),
    difference:
      cashCounted == null
        ? null
        : s.cash_difference == null
          ? money(num(cashCounted) - num(s.total_sales))
          : num(s.cash_difference),
    notes: str(s.notes),
    status: open ? "OPEN" : "CLOSED",
    submittedAt: formatManilaDateTime(s.submitted_at),
    hoursOpen: Math.round(hours * 10) / 10,
    long: open && hours > 12,
  };
}

export async function listShifts(req: any) {
  const sql = opsDb();
  const r = rangeFor(str(req.period) || "week", req.from, req.to);
  const rows: any[] = await sql`SELECT * FROM ops_shifts ORDER BY start_time DESC`;
  const staffRows: any[] = await sql`SELECT id, name FROM ops_staff ORDER BY name`;
  const staffId = str(req.staffId);
  const status = str(req.status);
  const mapped: ShiftListRow[] = [];
  for (const s of rows) {
    if (!str(s.id)) continue;
    const startDate = formatManilaDate(s.start_time);
    if (s.end_time && !(startDate >= r.from && startDate <= r.to)) continue;
    if (staffId && str(s.staff_id) !== staffId) continue;
    mapped.push(await shiftRow(s));
  }
  return {
    shifts: mapped.filter((s) => !status || s.status === status),
    staff: staffRows.map((s) => ({ id: str(s.id), name: str(s.name) })),
    range: r,
  };
}

export async function shiftDetail(shiftId: string) {
  const sql = opsDb();
  const rows: any[] = await sql`SELECT * FROM ops_shifts WHERE id = ${shiftId}`;
  const s = rows[0] as ShiftRow | undefined;
  if (!s) throw new OpsError("Shift not found.");
  const names = await productNamesMap(sql);
  const rawLines: any[] = await sql`SELECT * FROM ops_sales WHERE shift_id = ${shiftId} ORDER BY id`;
  const lines = rawLines.map((l) => ({
    date: dateStr(l.date),
    time: str(l.time).slice(0, 5),
    product: str(l.product_name) || names[str(l.sku)] || str(l.sku),
    qty: num(l.quantity),
    amount: num(l.total_price),
    method: str(l.payment_method) || "Cash",
    status: str(l.status) === VOID ? "VOID" : l.correction_of ? "CORRECTED" : "OK",
  }));
  return { ...(await shiftRow(s)), live: await shiftStats(sql, shiftId), lines };
}

export type { ShiftSnapshot };
