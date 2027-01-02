import type { Db } from "./db";
import { opsDb } from "./db";
import {
  activity,
  isCash,
  productNamesMap,
  retailCash,
  shiftStats,
  staffNamesMap,
  VOID,
  WALK_IN,
} from "./core";
import type { ShiftRow } from "./core";
import {
  addDays,
  dateStr,
  daysBetween,
  inRange,
  money,
  num,
  rangeFor,
  str,
  todayManila,
  validDate,
} from "./dates";
import { expiringList, listMemberViews, memberCounts } from "./members";
import { allProducts } from "./inventory";
import { activeCoaching, coachingView, deskSessions, type CoachSessionView } from "./coaching";
import { shiftRow, type ShiftListRow } from "./shifts";
import type { MemberView } from "./types";

type AttRow = { date: string; member_id: string; fee: number; payment_method: string; notes: string; staff_id: string };
type SaleRow = {
  date: string;
  sku: string;
  product_name: string;
  quantity: number;
  total_price: number;
  payment_method: string;
  staff_id: string;
  time: string;
};
type ExpRow = { date: string; category: string; amount: number; payment_method: string };
type PayRow = { date: string; amount: number; type: string; method: string; staff_id: string; time: string };
type MemRow = { join_date: string; expiry_date: string };

async function loadFinance(since: string, sql: Db) {
  const [attRows, saleRows, expRows, payRows, memRows]: any[][] = await Promise.all([
    sql`
      SELECT date, member_id, fee, payment_method, notes, staff_id FROM ops_attendance
      WHERE date >= ${since} ORDER BY id
    `,
    sql`
      SELECT date, sku, product_name, quantity, total_price, payment_method, staff_id, time
      FROM ops_sales
      WHERE date >= ${since} AND status <> ${VOID} AND transaction_id <> ''
      ORDER BY date, time, id
    `,
    sql`
      SELECT date, category, amount, payment_method FROM ops_expenses
      WHERE status <> ${VOID} AND id <> ''
      ORDER BY date, created_at, id
    `,
    sql`
      SELECT date, amount, type, method, staff_id, time FROM ops_payments
      WHERE date >= ${since} AND upper(status) <> ${VOID} AND id <> ''
      ORDER BY date, time, id
    `,
    sql`SELECT join_date, expiry_date FROM ops_members WHERE id <> '' ORDER BY created_at, id`,
  ]);

  return {
    att: attRows.map((a) => ({
      date: dateStr(a.date),
      member_id: str(a.member_id),
      fee: num(a.fee),
      payment_method: str(a.payment_method),
      notes: str(a.notes),
      staff_id: str(a.staff_id),
    })) as AttRow[],
    sales: saleRows.map((l) => ({
      date: dateStr(l.date),
      sku: str(l.sku),
      product_name: str(l.product_name),
      quantity: num(l.quantity),
      total_price: num(l.total_price),
      payment_method: str(l.payment_method),
      staff_id: str(l.staff_id),
      time: str(l.time).slice(0, 5),
    })) as SaleRow[],
    exps: expRows.map((e) => ({
      date: dateStr(e.date),
      category: str(e.category),
      amount: num(e.amount),
      payment_method: str(e.payment_method),
    })) as ExpRow[],
    pays: payRows.map((p) => ({
      date: dateStr(p.date),
      amount: num(p.amount),
      type: str(p.type).toUpperCase(),
      method: str(p.method),
      staff_id: str(p.staff_id),
      time: str(p.time).slice(0, 5),
    })) as PayRow[],
    members: memRows.map((m) => ({ join_date: dateStr(m.join_date), expiry_date: dateStr(m.expiry_date) })) as MemRow[],
  };
}

function totals(data: Awaited<ReturnType<typeof loadFinance>>, r: { from: string; to: string }) {
  const walkIns = data.att.filter((a) => a.member_id === WALK_IN && a.notes !== VOID && inRange(a.date, r));
  const visits = data.att.filter((a) => a.member_id && a.member_id !== WALK_IN && a.notes !== VOID && inRange(a.date, r));
  const lines = data.sales.filter((l) => inRange(l.date, r));
  const exps = data.exps.filter((e) => inRange(e.date, r));
  const pays = data.pays.filter((p) => inRange(p.date, r));
  const sum = <T,>(list: T[], fn: (x: T) => number) => list.reduce((s, x) => s + fn(x), 0);

  const walkInSales = money(sum(walkIns, (a) => a.fee));
  const productSales = money(sum(lines, (l) => l.total_price));
  const membershipSales = money(sum(pays.filter((p) => p.type === "MEMBERSHIP"), (p) => p.amount));
  const coachingSales = money(sum(pays.filter((p) => p.type === "COACHING"), (p) => p.amount));
  const nonCashSales = money(
    sum(walkIns.filter((a) => !retailCash(a.payment_method)), (a) => a.fee) +
      sum(lines.filter((l) => !retailCash(l.payment_method)), (l) => l.total_price) +
      sum(pays.filter((p) => !isCash(p.method)), (p) => p.amount),
  );
  const cashSales = money(
    sum(walkIns.filter((a) => retailCash(a.payment_method)), (a) => a.fee) +
      sum(lines.filter((l) => retailCash(l.payment_method)), (l) => l.total_price) +
      sum(pays.filter((p) => isCash(p.method)), (p) => p.amount),
  );
  const sales = money(cashSales + nonCashSales);
  const expenses = money(sum(exps, (e) => e.amount));
  return {
    walkIns: walkIns.length,
    memberVisits: visits.length,
    unitsSold: sum(lines, (l) => l.quantity),
    walkInSales,
    productSales,
    membershipSales,
    coachingSales,
    cashSales,
    nonCashSales,
    sales,
    expenses,
    net: money(sales - expenses),
    newMembers: data.members.filter((m) => m.join_date && inRange(m.join_date, r)).length,
    _walkIns: walkIns,
    _lines: lines,
    _exps: exps,
    _pays: pays,
  };
}

function publicTotals(t: ReturnType<typeof totals>) {
  const out: Record<string, number> = {};
  for (const k of Object.keys(t)) {
    if (k[0] !== "_") out[k] = (t as any)[k];
  }
  return out;
}

export async function getDashboard() {
  const sql = opsDb();
  const t = todayManila();
  const weekR = rangeFor("week", undefined, undefined, t);
  const monthR = rangeFor("month", undefined, undefined, t);
  const yesterday = addDays(t, -1);
  const sevenStart = addDays(t, -6);
  let from = weekR.from < monthR.from ? weekR.from : monthR.from;
  if (yesterday < from) from = yesterday;
  if (sevenStart < from) from = sevenStart;
  const data = await loadFinance(from, sql);

  // Last 7 days (oldest first) for the trend chart.
  const dayMap: Record<string, { sales: number; expenses: number }> = {};
  for (let d = sevenStart; d <= t; d = addDays(d, 1)) dayMap[d] = { sales: 0, expenses: 0 };
  data.att
    .filter((a) => a.member_id === WALK_IN && a.notes !== VOID)
    .forEach((a) => {
      const x = dayMap[a.date];
      if (x) x.sales += a.fee;
    });
  data.sales.forEach((l) => {
    const x = dayMap[l.date];
    if (x) x.sales += l.total_price;
  });
  data.pays.forEach((p) => {
    const x = dayMap[p.date];
    if (x) x.sales += p.amount;
  });
  data.exps.forEach((e) => {
    const x = dayMap[e.date];
    if (x) x.expenses += e.amount;
  });
  const last7 = Object.keys(dayMap)
    .sort()
    .map((d) => ({ date: d, sales: money(dayMap[d].sales), expenses: money(dayMap[d].expenses) }));
  const weekAgo = addDays(t, -7);
  const [views, names, staff, inventory, coaching, pkgRows, shiftRows, sessionsToday, recentActivity] = await Promise.all([
    listMemberViews(sql, t),
    productNamesMap(sql),
    staffNamesMap(sql),
    allProducts(sql),
    activeCoaching(sql),
    sql`SELECT * FROM ops_coaching_packages WHERE id <> ''`,
    sql`SELECT * FROM ops_shifts ORDER BY start_time DESC`,
    deskSessions(sql, t),
    activity(8, sql),
  ]);
  const stockBySku: Record<string, (typeof inventory)[number]> = {};
  inventory.forEach((p) => {
    stockBySku[p.sku] = p;
  });
  const expiring = expiringList(views);
  const allPkgViews = (pkgRows as any[]).map((c) => coachingView(c));

  const openStats = new Map<string, Awaited<ReturnType<typeof shiftStats>>>();
  await Promise.all(
    (shiftRows as any[])
      .filter((s) => !s.end_time && str(s.id))
      .map(async (s) => {
        const id = str(s.id);
        openStats.set(id, await shiftStats(sql, id));
      }),
  );
  const mappedShifts: ShiftListRow[] = [];
  for (const s of shiftRows as any[]) {
    mappedShifts.push(await shiftRow(s as ShiftRow, openStats.get(str(s.id)) ?? null));
  }

  const cashIssues = mappedShifts
    .filter((s) => s.status === "CLOSED" && s.difference !== null && Math.abs(s.difference) >= 1 && s.date >= weekAgo)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 5);

  const attention: (MemberView & { name: string })[] = views
    .filter((v) => v.status !== "INACTIVE" && v.days !== null && v.days >= -7 && v.days <= 7)
    .sort((a, b) => a.expiry.localeCompare(b.expiry) || a.name.localeCompare(b.name));

  const monthLabel = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", month: "long", year: "numeric" }).format(
    new Date(),
  );

  return {
    date: t,
    monthLabel,
    today: publicTotals(totals(data, { from: t, to: t })),
    yesterday: publicTotals(totals(data, { from: yesterday, to: yesterday })),
    week: publicTotals(totals(data, weekR)),
    month: publicTotals(totals(data, monthR)),
    last7,
    membershipAttention: attention,
    expiringSoon: views
      .filter((v) => v.status === "EXPIRING_SOON")
      .sort((a, b) => (a.days ?? 0) - (b.days ?? 0))
      .slice(0, 10),
    expiredRecent: views
      .filter((v) => v.status === "EXPIRED" && v.days != null && v.days >= -7)
      .sort((a, b) => (b.days ?? 0) - (a.days ?? 0))
      .slice(0, 10),
    coachingToday: sessionsToday,
    coachingBalances: {
      clients: new Set(coaching.map((c) => c.memberId || `client:${c.client}`)).size,
      sessionsLeft: coaching.reduce((s, c) => s + c.remaining, 0),
      balanceDue: money(allPkgViews.reduce((s, c) => s + c.balance, 0)),
    },
    cashIssues,
    members: memberCounts(views),
    newMembersLastWeek: views.filter((v) => validDate(v.joinDate) && inRange(v.joinDate, { from: addDays(t, -6), to: t })).length,
    expiring: expiring.slice(0, 8),
    expiringTotal: expiring.length,
    remainingStocks: inventory.filter((p) => p.active),
    inventoryAlerts: inventory
      .filter((p) => p.active && p.status !== "GOOD")
      .sort((a, b) => a.qty - b.qty),
    salesToday: data.sales
      .filter((l) => l.date === t)
      .slice()
      .sort((a, b) => b.time.localeCompare(a.time))
      .map((l) => {
        const p = stockBySku[l.sku];
        return {
          product: l.product_name || names[l.sku] || l.sku,
          qty: l.quantity,
          amount: l.total_price,
          time: l.time,
          remaining: p ? p.qty : null,
          stockStatus: p ? p.status : "UNKNOWN",
        };
      }),
    openShifts: mappedShifts.filter((s) => s.status === "OPEN"),
    recentSales: data.sales
      .slice(-8)
      .reverse()
      .map((l) => ({
        product: l.product_name || names[l.sku] || l.sku,
        qty: l.quantity,
        amount: l.total_price,
        staff: staff[l.staff_id] || "",
        date: l.date,
        time: l.time,
      })),
    recentActivity,
  };
}

export async function getReport(req: any) {
  const sql = opsDb();
  const today = todayManila();
  const r = rangeFor(str(req.period) || "month", req.from, req.to, today);
  const [data, names, staff, views] = await Promise.all([
    loadFinance(r.from, sql),
    productNamesMap(sql),
    staffNamesMap(sql),
    listMemberViews(sql, today),
  ]);
  const T = totals(data, r);

  const byProduct: Record<string, { name: string; qty: number; amount: number }> = {};
  T._lines.forEach((l) => {
    const b = byProduct[l.sku] || (byProduct[l.sku] = { name: l.product_name || names[l.sku] || l.sku, qty: 0, amount: 0 });
    b.qty += l.quantity;
    b.amount = money(b.amount + l.total_price);
  });

  const byStaff: Record<string, any> = {};
  const staffRow = (id: string) =>
    byStaff[id] ||
    (byStaff[id] = { name: staff[id] || "Unknown", walkIns: 0, walkInSales: 0, productSales: 0, paymentSales: 0, nonCash: 0, total: 0 });
  T._walkIns.forEach((a) => {
    const s = staffRow(a.staff_id);
    s.walkIns++;
    s.walkInSales = money(s.walkInSales + a.fee);
    if (!retailCash(a.payment_method)) s.nonCash = money(s.nonCash + a.fee);
  });
  T._lines.forEach((l) => {
    const s = staffRow(l.staff_id);
    s.productSales = money(s.productSales + l.total_price);
    if (!retailCash(l.payment_method)) s.nonCash = money(s.nonCash + l.total_price);
  });
  T._pays.forEach((p) => {
    const s = staffRow(p.staff_id);
    s.paymentSales = money(s.paymentSales + p.amount);
    if (!isCash(p.method)) s.nonCash = money(s.nonCash + p.amount);
  });
  Object.keys(byStaff).forEach((k) => {
    const s = byStaff[k];
    s.total = money(s.walkInSales + s.productSales + s.paymentSales);
  });

  const byCategory: Record<string, number> = {};
  T._exps.forEach((e) => {
    byCategory[e.category] = money((byCategory[e.category] || 0) + e.amount);
  });

  let daily: { date: string; walkIns: number; sales: number; expenses: number; net: number }[] = [];
  if (r.from !== "0001-01-01" && daysBetween(r.from, r.to) <= 62) {
    const day: Record<string, { date: string; walkIns: number; sales: number; expenses: number }> = {};
    for (let d = r.from; d <= r.to; d = addDays(d, 1)) day[d] = { date: d, walkIns: 0, sales: 0, expenses: 0 };
    T._walkIns.forEach((a) => {
      const x = day[a.date];
      if (x) {
        x.walkIns++;
        x.sales += a.fee;
      }
    });
    T._lines.forEach((l) => {
      const x = day[l.date];
      if (x) x.sales += l.total_price;
    });
    T._pays.forEach((p) => {
      const x = day[p.date];
      if (x) x.sales += p.amount;
    });
    T._exps.forEach((e) => {
      const x = day[e.date];
      if (x) x.expenses += e.amount;
    });
    daily = Object.keys(day).map((k) => ({
      ...day[k],
      sales: money(day[k].sales),
      expenses: money(day[k].expenses),
      net: money(day[k].sales - day[k].expenses),
    }));
  }

  return {
    range: r,
    totals: publicTotals(T),
    byProduct: Object.keys(byProduct)
      .map((k) => byProduct[k])
      .sort((a, b) => b.amount - a.amount),
    byStaff: Object.keys(byStaff)
      .map((k) => byStaff[k])
      .sort((a, b) => b.total - a.total),
    byCategory: Object.keys(byCategory)
      .map((k) => ({ category: k, amount: byCategory[k] }))
      .sort((a, b) => b.amount - a.amount),
    members: {
      ...memberCounts(views),
      newInRange: T.newMembers,
      expiredInRange: views.filter((v) => v.expiry && inRange(v.expiry, r) && v.expiry < today).length,
    },
    daily,
  };
}

export type { CoachSessionView, ShiftListRow };
export { shiftStats };
