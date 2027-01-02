import { OpsError } from "./errors";
import type { Db } from "./db";
import { opsDb } from "./db";
import {
  formatManilaDateTime,
  formatManilaTime,
  id_,
  manilaParts,
  money,
  num,
  str,
  todayManila,
} from "./dates";
import type { OpsUser, Plan, ShiftSnapshot, ShiftStats } from "./types";

export const ROLES = ["owner", "attendant", "coach"] as const;
export const DEFAULT_CONFIG: Record<string, string> = {
  walkInFee: "70",
  expiringDays: "7",
  expenseCategories: "Rent,Utilities,Supplies,Maintenance,Equipment,Salary,Other",
  coaches: "Jco,Marvin,Joyce",
};
export const DEFAULT_PLANS: Plan[] = [
  { id: null, name: "Monthly", months: 1, price: 0, active: true, coaching: 0 },
  { id: null, name: "Student Monthly", months: 1, price: 0, active: true, coaching: 0 },
  { id: null, name: "Monthly 8 Coaching", months: 1, price: 0, active: true, coaching: 8 },
  { id: null, name: "Monthly 12 Coaching", months: 1, price: 0, active: true, coaching: 12 },
  { id: null, name: "Monthly 15 Coaching", months: 1, price: 0, active: true, coaching: 15 },
];
export const PAYMENT_METHODS = ["Cash", "GCash", "Bank transfer", "Card", "Other"];
export const PAY_METHODS = ["Cash", "GCash", "Bank Transfer"];
export const MEMBER_PAY_METHODS = ["Cash", "GCash"];
export const STAFF_EXPENSE_METHODS = ["Cash", "GCash", "Other"];
export const SESSION_STATUSES = ["PENDING", "COMPLETED"];
export const WALK_IN = "WALK_IN";
export const VOID = "VOID";

export function isCash(method: unknown): boolean {
  return str(method).toLowerCase() === "cash";
}

export function retailCash(method: unknown): boolean {
  return !str(method).trim() || isCash(method);
}

export type Config = {
  walkInFee: number;
  expiringDays: number;
  expenseCategories: string;
  coaches: string;
  categories: string[];
  coachList: string[];
};

export async function getConfig(sql: Db = opsDb()): Promise<Config> {
  const rows: any[] = await sql`SELECT key, value FROM ops_config`;
  const cfg: Record<string, string> = { ...DEFAULT_CONFIG };
  for (const r of rows) {
    if (Object.prototype.hasOwnProperty.call(DEFAULT_CONFIG, r.key) && str(r.value) !== "") {
      cfg[r.key] = str(r.value);
    }
  }
  const walkInFee = num(cfg.walkInFee);
  const expiringDays = num(cfg.expiringDays) || num(DEFAULT_CONFIG.expiringDays);
  const split = (value: string) =>
    String(value)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  return {
    walkInFee,
    expiringDays,
    expenseCategories: cfg.expenseCategories,
    coaches: cfg.coaches,
    categories: split(cfg.expenseCategories),
    coachList: split(cfg.coaches),
  };
}

export async function getPlans(includeInactive = false, sql: Db = opsDb()): Promise<Plan[]> {
  const rows: any[] = await sql`
    SELECT id, name, months, monthly_rate, active, coaching_sessions
    FROM ops_plans
    ORDER BY created_at NULLS LAST, id
  `;
  const list: Plan[] = rows
    .filter((p) => num(p.months) > 0 && str(p.name))
    .map((p) => ({
      id: String(p.id),
      name: str(p.name),
      months: num(p.months),
      price: num(p.monthly_rate),
      active: !!p.active,
      coaching: Math.floor(num(p.coaching_sessions)),
    }));
  if (!list.length) return DEFAULT_PLANS.map((p) => ({ ...p }));
  return includeInactive ? list : list.filter((p) => p.active);
}

export async function getSettings(sql: Db = opsDb()) {
  const cfg = await getConfig(sql);
  return {
    walkInFee: cfg.walkInFee,
    expiringDays: cfg.expiringDays,
    categories: cfg.categories,
    coaches: cfg.coachList,
    plans: await getPlans(true, sql),
    paymentMethods: PAYMENT_METHODS,
  };
}

export async function saveSettings(user: OpsUser, req: any) {
  const fee = Number(req.walkInFee);
  const days = Math.floor(Number(req.expiringDays));
  if (!(fee >= 0) || fee > 100000) throw new OpsError("Walk-in fee must be a number of 0 or more.");
  if (!(days >= 1 && days <= 60)) throw new OpsError('"Expiring soon" must be between 1 and 60 days.');

  const cats: string[] = [];
  (Array.isArray(req.categories) ? req.categories : []).forEach((raw: unknown) => {
    const c = str(raw).replace(/,/g, " ");
    if (c && cats.map((x) => x.toLowerCase()).indexOf(c.toLowerCase()) === -1) cats.push(c);
  });
  if (!cats.length) throw new OpsError("Add at least one expense category.");

  const coaches: string[] = [];
  (Array.isArray(req.coaches) ? req.coaches : []).forEach((raw: unknown) => {
    const c = str(raw).replace(/,/g, " ");
    if (c && coaches.map((x) => x.toLowerCase()).indexOf(c.toLowerCase()) === -1) coaches.push(c);
  });

  const inputPlans: any[] = Array.isArray(req.plans) ? req.plans : [];
  const seen: Record<string, boolean> = {};
  for (const p of inputPlans) {
    const name = str(p.name);
    const months = Math.floor(Number(p.months));
    if (!name) throw new OpsError("Every plan needs a name.");
    if (!(months >= 1 && months <= 60)) throw new OpsError(`Plan "${name}" must last 1 to 60 months.`);
    if (!(Number(p.price) >= 0)) throw new OpsError(`Plan "${name}" needs a valid price.`);
    if (seen[name.toLowerCase()]) throw new OpsError(`There are two plans called "${name}".`);
    if (p.coaching !== undefined && p.coaching !== "" && !(Math.floor(Number(p.coaching)) >= 0 && Number(p.coaching) <= 100)) {
      throw new OpsError(`Plan "${name}" coaching sessions must be 0 to 100.`);
    }
    seen[name.toLowerCase()] = true;
  }
  if (!inputPlans.some((p) => p.active)) throw new OpsError("Keep at least one plan active.");

  const values: Record<string, string> = {
    walkInFee: String(fee),
    expiringDays: String(days),
    expenseCategories: cats.join(","),
    coaches: coaches.join(","),
  };
  const now = new Date();

  const sql = opsDb();
  await sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    for (const key of Object.keys(values)) {
      await t`
        INSERT INTO ops_config (key, value, updated_at) VALUES (${key}, ${values[key]}, ${now})
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at
      `;
    }

    const existing: any[] = await t`SELECT id FROM ops_plans`;
    const ids = new Set(existing.map((r) => String(r.id)));
    for (const p of inputPlans) {
      const id = p.id != null && p.id !== "" && ids.has(String(p.id)) ? String(p.id) : null;
      const name = str(p.name);
      const months = Math.floor(Number(p.months));
      const price = Number(p.price);
      const active = !!p.active;
      const coaching = p.coaching === undefined || p.coaching === "" ? null : Math.floor(Number(p.coaching));
      if (id) {
        await t`
          UPDATE ops_plans
          SET name = ${name}, months = ${months}, monthly_rate = ${price}, active = ${active},
              coaching_sessions = COALESCE(${coaching}, coaching_sessions)
          WHERE id = ${id}
        `;
      } else {
        await t`
          INSERT INTO ops_plans (id, name, months, monthly_rate, active, coaching_sessions, created_at)
          VALUES (${id_("PLAN")}, ${name}, ${months}, ${price}, ${active}, ${coaching ?? 0}, ${now})
        `;
      }
    }
    await audit(t, user, "SETTINGS_UPDATED", "Settings", "", "Updated settings", values);
  });

  return getSettings();
}

// ---------- Staff expense categories ----------

const DEFAULT_STAFF_CATEGORIES = ["Tissue", "Alcohol", "Cleaning Supplies"].map((name, i) => ({
  id: `DEFAULT_${i}`,
  name,
  active: true,
}));

export async function staffExpenseCategories(sql: Db = opsDb()) {
  const rows: any[] = await sql`
    SELECT id, name, active FROM ops_staff_expense_categories ORDER BY created_at NULLS LAST, id
  `;
  if (!rows.length) return DEFAULT_STAFF_CATEGORIES.map((c) => ({ ...c }));
  return rows.map((r) => ({ id: String(r.id), name: str(r.name), active: !!r.active }));
}

export async function staffNamesMap(sql: Db = opsDb()): Promise<Record<string, string>> {
  const rows: any[] = await sql`SELECT id, name FROM ops_staff`;
  const names: Record<string, string> = {};
  rows.forEach((a) => {
    names[String(a.id)] = str(a.name);
  });
  return names;
}

// ---------- Audit log ----------

export async function audit(
  sql: Db,
  user: OpsUser | null,
  action: string,
  entityType: string,
  entityId: string,
  summary: string,
  details?: Record<string, unknown> | null,
  reason?: string,
): Promise<void> {
  await sql`
    INSERT INTO ops_audit_log (created_at, action, entity_type, entity_id, details, notes, user_name)
    VALUES (now(), ${action}, ${entityType}, ${String(entityId || "")},
      ${sql.json(Object.assign({ summary }, details || {}))}, ${reason || ""}, ${user ? user.name : ""})
  `;
}

export type ActivityRow = {
  when: string;
  action: string;
  summary: string;
  reason: string;
  user: string;
};

export async function activity(limit = 150, sql: Db = opsDb()): Promise<ActivityRow[]> {
  const rows: any[] = await sql`
    SELECT created_at, action, entity_type, details, notes, user_name
    FROM ops_audit_log
    ORDER BY created_at DESC, id DESC
    LIMIT ${limit}
  `;
  return rows.map((r) => {
    const d = r.details && typeof r.details === "object" ? r.details : {};
    return {
      when: formatManilaDateTime(r.created_at),
      action: str(r.action),
      summary: str(d.summary) || `${str(r.action)} ${str(r.entity_type)}`.trim(),
      reason: str(r.notes),
      user: str(r.user_name),
    };
  });
}

// ---------- Payments ----------

export type PaymentInput = {
  type: string;
  memberId?: string;
  memberName?: string;
  item: string;
  amount: number;
  method: string;
  refId?: string;
  notes?: string;
};

export async function recordPayment(sql: Db, user: OpsUser, shiftId: string, p: PaymentInput) {
  const id = id_("PAY");
  const mp = manilaParts();
  await sql`
    INSERT INTO ops_payments (id, date, time, member_id, member_name, amount, type, status, item, method,
      staff_id, shift_id, ref_id, notes)
    VALUES (${id}, ${mp.date}, ${mp.time}, ${p.memberId || ""}, ${p.memberName || ""}, ${money(p.amount)},
      ${p.type}, 'PAID', ${p.item}, ${p.method}, ${user.id}, ${shiftId}, ${p.refId || ""}, ${p.notes || ""})
  `;
  return { id, amount: money(p.amount), method: p.method };
}

// ---------- Shifts (shared helpers) ----------

export type ShiftRow = {
  id: string;
  staff_id: string;
  staff_name: string;
  start_time: Date;
  end_time: Date | null;
  walk_ins: number;
  member_check_ins: number;
  items_sold: number;
  product_sales: string;
  walk_in_sales: string;
  total_sales: string;
  cash_counted: string | null;
  expected_cash: string | null;
  cash_difference: string | null;
  notes: string;
  status: string;
  submitted_at: Date | null;
  membership_sales: string;
  coaching_sales: string;
  non_cash_sales: string;
  shift_expenses: string;
};

export async function openShiftFor(user: OpsUser, sql: Db = opsDb()) {
  const rows: any[] = await sql`
    SELECT id, start_time FROM ops_shifts
    WHERE staff_id = ${user.id} AND end_time IS NULL
    ORDER BY start_time DESC LIMIT 1
  `;
  const s = rows[0];
  return s ? { id: String(s.id), start: formatManilaDateTime(s.start_time) } : null;
}

export async function currentShift(user: OpsUser, sql: Db = opsDb()): Promise<ShiftRow> {
  const rows: any[] = await sql`
    SELECT * FROM ops_shifts
    WHERE staff_id = ${user.id} AND end_time IS NULL
    ORDER BY start_time DESC LIMIT 1
  `;
  const s = rows[0] as ShiftRow | undefined;
  if (!s) throw new OpsError("Please start your shift first.", "NO_SHIFT");
  return s;
}

/**
 * Staff payments always belong to their open shift; the owner's only if they
 * are working the desk. Coaches do not work shifts.
 */
export async function shiftIdFor(sql: Db, user: OpsUser): Promise<string> {
  if (user.role === "coach") return "";
  const open = await openShiftFor(user, sql);
  if (user.role === "owner") return open ? open.id : "";
  if (!open) throw new OpsError("Please start your shift first.", "NO_SHIFT");
  return open.id;
}

export async function productNamesMap(sql: Db = opsDb()): Promise<Record<string, string>> {
  const rows: any[] = await sql`SELECT sku, name FROM ops_products`;
  const names: Record<string, string> = {};
  rows.forEach((p) => {
    names[String(p.sku)] = str(p.name);
  });
  return names;
}

export async function shiftStats(sql: Db, shiftId: string): Promise<ShiftStats> {
  const [names, walkIns, lines, pays, exps] = await Promise.all([
    productNamesMap(sql),
    sql`
      SELECT id, check_in_time, fee, payment_method FROM ops_attendance
      WHERE shift_id = ${shiftId} AND member_id = ${WALK_IN} AND notes <> ${VOID}
      ORDER BY id
    `,
    sql`
      SELECT sku, product_name, quantity, total_price, payment_method FROM ops_sales
      WHERE shift_id = ${shiftId} AND status <> ${VOID}
      ORDER BY id
    `,
    sql`
      SELECT id, date, time, type, member_name, item, amount, method FROM ops_payments
      WHERE shift_id = ${shiftId} AND upper(status) <> ${VOID}
      ORDER BY date, time, id
    `,
    sql`
      SELECT id, description, amount, payment_method FROM ops_expenses
      WHERE shift_id = ${shiftId} AND status <> ${VOID}
      ORDER BY created_at, id
    `,
  ]);

  const byProduct: Record<string, { name: string; qty: number; amount: number }> = {};
  lines.forEach((l) => {
    const key = String(l.sku);
    const b = byProduct[key] || (byProduct[key] = { name: str(l.product_name) || names[key] || key, qty: 0, amount: 0 });
    b.qty += num(l.quantity);
    b.amount = money(b.amount + num(l.total_price));
  });

  const walkInSales = money(walkIns.reduce((s, r) => s + num(r.fee), 0));
  const productSales = money(lines.reduce((s, l) => s + num(l.total_price), 0));

  const cashPays = pays.filter((p) => isCash(p.method));
  const membershipSales = money(cashPays.filter((p) => str(p.type).toUpperCase() === "MEMBERSHIP").reduce((s, p) => s + num(p.amount), 0));
  const coachingSales = money(cashPays.filter((p) => str(p.type).toUpperCase() === "COACHING").reduce((s, p) => s + num(p.amount), 0));
  const retailNonCash = money(
    walkIns.filter((r) => !retailCash(r.payment_method)).reduce((s, r) => s + num(r.fee), 0) +
      lines.filter((l) => !retailCash(l.payment_method)).reduce((s, l) => s + num(l.total_price), 0),
  );
  const nonCashSales = money(retailNonCash + pays.filter((p) => !isCash(p.method)).reduce((s, p) => s + num(p.amount), 0));
  const gcashSales = money(
    retailNonCash + pays.filter((p) => str(p.method).toLowerCase() === "gcash").reduce((s, p) => s + num(p.amount), 0),
  );
  const cashExpenses = money(
    exps.filter((e) => isCash(e.payment_method)).reduce((s, e) => s + num(e.amount), 0),
  );
  const totalSales = money(
    walkIns.filter((r) => retailCash(r.payment_method)).reduce((s, r) => s + num(r.fee), 0) +
      lines.filter((l) => retailCash(l.payment_method)).reduce((s, l) => s + num(l.total_price), 0) +
      membershipSales +
      coachingSales,
  );

  return {
    walkIns: walkIns.length,
    walkInSales,
    itemsSold: lines.reduce((s, l) => s + num(l.quantity), 0),
    productSales,
    membershipSales,
    coachingSales,
    nonCashSales,
    gcashSales,
    cashSales: totalSales,
    grossSales: money(totalSales + nonCashSales),
    walkInPayments: walkIns
      .slice()
      .reverse()
      .map((r) => ({
        id: str(r.id),
        time: formatManilaTime(r.check_in_time),
        amount: num(r.fee),
        method: str(r.payment_method) || "Cash",
      })),
    cashExpenses,
    totalSales,
    expectedCash: money(totalSales - cashExpenses),
    byProduct: Object.keys(byProduct)
      .map((k) => byProduct[k])
      .sort((a, b) => b.qty - a.qty),
    payments: pays
      .slice()
      .reverse()
      .map((p) => ({
        time: str(p.time).slice(0, 5),
        name: str(p.member_name),
        item: str(p.item),
        amount: num(p.amount),
        method: str(p.method),
        type: str(p.type),
      })),
    expenses: exps
      .slice()
      .reverse()
      .map((e) => ({ description: str(e.description), amount: num(e.amount), method: str(e.payment_method) })),
  };
}

export async function shiftSnapshot(sql: Db, shiftId: string): Promise<ShiftSnapshot> {
  const [rows, st] = await Promise.all([
    sql`SELECT id, start_time FROM ops_shifts WHERE id = ${shiftId}`,
    shiftStats(sql, shiftId),
  ]);
  const s = rows[0];
  return { id: shiftId, start: s ? formatManilaDateTime(s.start_time) : "", ...st };
}

export async function getToday() {
  return todayManila();
}
