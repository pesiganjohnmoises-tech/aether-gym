import { OpsError } from "./errors";
import type { Db } from "./db";
import { opsDb } from "./db";
import { audit, VOID, WALK_IN } from "./core";
import {
  dateStr,
  formatManilaDateTime,
  formatManilaTime,
  id_,
  money,
  num,
  str,
  todayManila,
  validDate,
} from "./dates";
import type { OpsUser } from "./types";
import {
  computeTreasuryTotals,
  treasuryAccount,
  type TreasuryAccount,
  type TreasuryEntry,
  type TreasuryEntryKind,
  type TreasuryTotals,
} from "./treasury-calc";

export type TreasurySettings = {
  configured: boolean;
  openingDate: string;
  openingCash: number;
  openingGcash: number;
  updatedAt: string;
  updatedBy: string;
};

export type TreasuryMovement = {
  id: string;
  date: string;
  time: string;
  account: TreasuryAccount;
  kind: TreasuryEntryKind;
  source: string;
  description: string;
  amount: number;
  status?: "ACTIVE" | "VOID";
  createdBy?: string;
};

export type TreasuryExcluded = {
  count: number;
  amount: number;
  methods: string[];
};

export type TreasuryData = {
  settings: TreasurySettings;
  totals: TreasuryTotals;
  movements: TreasuryMovement[];
  excluded: TreasuryExcluded;
};

function emptyTotals(): TreasuryTotals {
  return computeTreasuryTotals({ cash: 0, gcash: 0 }, []);
}

export async function getTreasury(sql: Db = opsDb()): Promise<TreasuryData> {
  const settingsRows: any[] = await sql`SELECT * FROM ops_treasury_settings WHERE id = 'default'`;
  const row = settingsRows[0];
  if (!row) {
    return {
      settings: {
        configured: false,
        openingDate: todayManila(),
        openingCash: 0,
        openingGcash: 0,
        updatedAt: "",
        updatedBy: "",
      },
      totals: emptyTotals(),
      movements: [],
      excluded: { count: 0, amount: 0, methods: [] },
    };
  }

  const openingDate = dateStr(row.opening_date);
  const openingCash = money(row.opening_cash);
  const openingGcash = money(row.opening_gcash);

  const [walkIns, sales, payments, expenses, adjustments]: any[][] = await Promise.all([
    sql`
      SELECT id, date, check_in_time, fee, payment_method
      FROM ops_attendance
      WHERE member_id = ${WALK_IN} AND notes <> ${VOID} AND date >= ${openingDate}
      ORDER BY date, check_in_time, id
    `,
    sql`
      SELECT id, date, time, product_name, sku, quantity, total_price, payment_method
      FROM ops_sales
      WHERE date >= ${openingDate} AND status <> ${VOID} AND transaction_id <> ''
      ORDER BY date, time, id
    `,
    sql`
      SELECT id, date, time, type, member_name, item, amount, method
      FROM ops_payments
      WHERE date >= ${openingDate} AND upper(status) <> ${VOID} AND id <> ''
      ORDER BY date, time, id
    `,
    sql`
      SELECT id, date, created_at, category, description, amount, payment_method
      FROM ops_expenses
      WHERE date >= ${openingDate} AND status <> ${VOID} AND id <> ''
      ORDER BY date, created_at, id
    `,
    sql`
      SELECT * FROM ops_treasury_adjustments
      WHERE date >= ${openingDate}
      ORDER BY date, created_at, id
    `,
  ]);

  const movements: TreasuryMovement[] = [];
  const entries: TreasuryEntry[] = [];
  let excludedCount = 0;
  let excludedAmount = 0;
  const excludedMethods = new Set<string>();
  const noteExcluded = (method: unknown, amount: number) => {
    excludedCount++;
    excludedAmount += Math.abs(num(amount));
    excludedMethods.add(str(method) || "(blank)");
  };

  for (const r of walkIns) {
    const account = treasuryAccount(r.payment_method, true);
    const amount = money(r.fee);
    if (!account) {
      noteExcluded(r.payment_method, amount);
      continue;
    }
    entries.push({ account, kind: "income", amount });
    movements.push({
      id: `WALK-${str(r.id)}`,
      date: dateStr(r.date),
      time: r.check_in_time ? formatManilaTime(r.check_in_time) : "",
      account,
      kind: "income",
      source: "Walk-in",
      description: `Walk-in (${str(r.payment_method) || "Cash"})`,
      amount,
    });
  }

  for (const r of sales) {
    const account = treasuryAccount(r.payment_method, true);
    const amount = money(r.total_price);
    if (!account) {
      noteExcluded(r.payment_method, amount);
      continue;
    }
    entries.push({ account, kind: "income", amount });
    movements.push({
      id: `SALE-${str(r.id)}`,
      date: dateStr(r.date),
      time: str(r.time).slice(0, 5),
      account,
      kind: "income",
      source: "Product sale",
      description: `${str(r.product_name) || str(r.sku) || "Sale"} × ${num(r.quantity)}`,
      amount,
    });
  }

  for (const r of payments) {
    const account = treasuryAccount(r.method, false);
    const amount = money(r.amount);
    if (!account) {
      noteExcluded(r.method, amount);
      continue;
    }
    entries.push({ account, kind: "income", amount });
    movements.push({
      id: `PAY-${str(r.id)}`,
      date: dateStr(r.date),
      time: str(r.time).slice(0, 5),
      account,
      kind: "income",
      source: `Payment · ${str(r.type) || "Payment"}`,
      description: str(r.item) || str(r.member_name) || "Payment",
      amount,
    });
  }

  for (const r of expenses) {
    const account = treasuryAccount(r.payment_method, true);
    const amount = money(r.amount);
    if (!account) {
      noteExcluded(r.payment_method, amount);
      continue;
    }
    entries.push({ account, kind: "expense", amount: -amount });
    movements.push({
      id: `EXP-${str(r.id)}`,
      date: dateStr(r.date),
      time: r.created_at ? formatManilaTime(r.created_at) : "",
      account,
      kind: "expense",
      source: "Expense",
      description: `${str(r.category) || "Expense"}${str(r.description) ? ` · ${str(r.description)}` : ""}`,
      amount: -amount,
    });
  }

  for (const r of adjustments) {
    const rawAccount = str(r.account);
    if (rawAccount !== "Cash" && rawAccount !== "GCash") continue;
    const account: TreasuryAccount = rawAccount;
    const status = str(r.status).toUpperCase() === VOID ? "VOID" : "ACTIVE";
    const amount = money(r.amount);
    movements.push({
      id: str(r.id),
      date: dateStr(r.date),
      time: r.created_at ? formatManilaTime(r.created_at) : "",
      account,
      kind: "adjustment",
      source: "Adjustment",
      description: `${str(r.reason)}${str(r.notes) ? ` · ${str(r.notes)}` : ""}`,
      amount,
      status,
      createdBy: str(r.created_by),
    });
    if (status === "ACTIVE") entries.push({ account, kind: "adjustment", amount });
  }

  movements.sort(
    (a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time) || b.id.localeCompare(a.id),
  );

  return {
    settings: {
      configured: true,
      openingDate,
      openingCash,
      openingGcash,
      updatedAt: formatManilaDateTime(row.updated_at),
      updatedBy: str(row.updated_by),
    },
    totals: computeTreasuryTotals({ cash: openingCash, gcash: openingGcash }, entries),
    movements,
    excluded: {
      count: excludedCount,
      amount: money(excludedAmount),
      methods: Array.from(excludedMethods).sort(),
    },
  };
}

function requireOwner(user: OpsUser) {
  if (user.role !== "owner") throw new OpsError("Only the owner can manage Treasury.");
}

function cleanNonNegative(value: unknown, label: string): number {
  const raw = str(value);
  const n = Number(raw);
  if (raw === "" || !Number.isFinite(n) || n < 0) throw new OpsError(`Please enter a valid ${label}.`);
  if (n > 1_000_000_000) throw new OpsError(`${label} is too large.`);
  return money(n);
}

export async function saveTreasurySettings(user: OpsUser, req: any) {
  requireOwner(user);
  const openingDate = str(req.openingDate);
  if (!validDate(openingDate)) throw new OpsError("Please enter a valid opening date.");
  const openingCash = cleanNonNegative(req.openingCash, "opening cash");
  const openingGcash = cleanNonNegative(req.openingGcash, "opening GCash");

  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const previous = (await t`SELECT * FROM ops_treasury_settings WHERE id = 'default' FOR UPDATE`)[0] || null;
    await t`
      INSERT INTO ops_treasury_settings (id, opening_date, opening_cash, opening_gcash, updated_at, updated_by)
      VALUES ('default', ${openingDate}, ${openingCash}, ${openingGcash}, now(), ${user.name})
      ON CONFLICT (id) DO UPDATE SET
        opening_date = EXCLUDED.opening_date,
        opening_cash = EXCLUDED.opening_cash,
        opening_gcash = EXCLUDED.opening_gcash,
        updated_at = now(),
        updated_by = EXCLUDED.updated_by
    `;
    await audit(
      t,
      user,
      "TREASURY_SETTINGS_UPDATED",
      "Treasury",
      "default",
      `Opening balances set as of ${openingDate}: Cash ₱${openingCash}, GCash ₱${openingGcash}`,
      {
        before: previous
          ? {
              openingDate: dateStr(previous.opening_date),
              openingCash: money(previous.opening_cash),
              openingGcash: money(previous.opening_gcash),
            }
          : null,
        after: { openingDate, openingCash, openingGcash },
      },
    );
    return { openingDate, openingCash, openingGcash };
  });
}

export async function saveTreasuryAdjustment(user: OpsUser, req: any) {
  requireOwner(user);
  const rawAccount = str(req.account);
  if (rawAccount !== "Cash" && rawAccount !== "GCash") throw new OpsError("Please choose Cash or GCash.");
  const account: TreasuryAccount = rawAccount;
  const direction = str(req.direction).toLowerCase();
  if (direction !== "add" && direction !== "deduct") throw new OpsError("Please choose Add or Deduct.");
  const rawAmount = Number(str(req.amount));
  const amount = money(rawAmount);
  if (str(req.amount) === "" || !Number.isFinite(rawAmount) || !(amount > 0)) {
    throw new OpsError("Please enter a valid adjustment amount.");
  }
  if (amount > 1_000_000_000) throw new OpsError("Adjustment amount is too large.");
  const date = str(req.date) || todayManila();
  if (!validDate(date)) throw new OpsError("Please enter a valid adjustment date.");
  if (date > todayManila()) throw new OpsError("Adjustment date cannot be in the future.");
  const reason = str(req.reason);
  if (!reason) throw new OpsError("Please give a reason for this adjustment.");
  const notes = str(req.notes);
  const signed = direction === "deduct" ? -amount : amount;

  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const settings = (await t`SELECT * FROM ops_treasury_settings WHERE id = 'default' FOR SHARE`)[0];
    if (!settings) throw new OpsError("Set opening balances before adding adjustments.");
    const openingDate = dateStr(settings.opening_date);
    if (date < openingDate) throw new OpsError(`Adjustment date cannot be before the opening date (${openingDate}).`);

    const id = id_("TREAS");
    await t`
      INSERT INTO ops_treasury_adjustments (id, date, account, amount, reason, notes, status, created_by, created_at)
      VALUES (${id}, ${date}, ${account}, ${signed}, ${reason}, ${notes}, 'ACTIVE', ${user.name}, now())
    `;
    const verb = direction === "deduct" ? "Deducted" : "Added";
    await audit(
      t,
      user,
      "TREASURY_ADJUSTMENT_ADDED",
      "Treasury",
      id,
      `${verb} ₱${amount} ${direction === "deduct" ? "from" : "to"} ${account}: ${reason}`,
      { adjustment: { id, date, account, amount: signed, reason, notes, direction } },
      reason,
    );
    return { id, date, account, amount: signed, reason, notes };
  });
}

export async function voidTreasuryAdjustment(user: OpsUser, req: any) {
  requireOwner(user);
  const id = str(req.id);
  const reason = str(req.reason);
  if (!id) throw new OpsError("Adjustment not found.");
  if (!reason) throw new OpsError("Please give a reason for voiding this adjustment.");

  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const rows: any[] = await t`SELECT * FROM ops_treasury_adjustments WHERE id = ${id} FOR UPDATE`;
    const existing = rows[0];
    if (!existing) throw new OpsError("Adjustment not found.");
    if (str(existing.status).toUpperCase() === VOID) throw new OpsError("This adjustment is already void.");

    await t`
      UPDATE ops_treasury_adjustments
      SET status = ${VOID}, voided_by = ${user.name}, voided_at = now(), void_reason = ${reason}
      WHERE id = ${id}
    `;
    await audit(
      t,
      user,
      "TREASURY_ADJUSTMENT_VOIDED",
      "Treasury",
      id,
      `Voided ${str(existing.account)} adjustment ₱${money(existing.amount)}: ${reason}`,
      { before: existing },
      reason,
    );
    return { id };
  });
}
