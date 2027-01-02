import { OpsError } from "./errors";
import type { Db } from "./db";
import { opsDb } from "./db";
import {
  audit,
  getConfig,
  PAY_METHODS,
  recordPayment,
  SESSION_STATUSES,
  shiftIdFor,
  staffNamesMap,
} from "./core";
import {
  dateStr,
  daysBetween,
  formatManilaDateTime,
  id_,
  manilaParts,
  money,
  num,
  rangeFor,
  str,
  todayManila,
  validDate,
} from "./dates";
import type { CoachingView, OpsUser } from "./types";

export type CoachSessionView = {
  id: string;
  packageId: string;
  date: string;
  time: string;
  client: string;
  memberId: string;
  coach: string;
  status: "PENDING" | "COMPLETED";
  packageName: string;
  total: number;
  remaining: number;
  staff: string;
  notes: string;
  usedAfter: number | null;
  remainingAfter: number | null;
};

// Status is ACTIVE, DONE (all sessions used) or EXPIRED (past its expiry date with sessions left).
// EXPIRED is worked out from the date, so extending the expiry makes the package usable again.
export function coachingView(c: any, today: string = todayManila()): CoachingView {
  const total = num(c.sessions_total);
  const used = num(c.sessions_used);
  const paid = money(c.amount);
  const price = money(c.price);
  const expRaw = dateStr(c.expiry_date);
  const expiry = validDate(expRaw) ? expRaw : "";
  let status: string = str(c.status) || (used >= total ? "DONE" : "ACTIVE");
  if (status === "ACTIVE" && expiry && expiry < today) status = "EXPIRED";
  return {
    id: str(c.id),
    date: dateStr(c.date),
    time: str(c.time).slice(0, 5),
    memberId: str(c.member_id),
    client: str(c.client_name),
    packageName: str(c.package_name),
    total,
    used,
    remaining: Math.max(0, total - used),
    coach: str(c.coach),
    amount: paid,
    paid,
    price,
    balance: money(Math.max(0, price - paid)),
    expiry,
    method: str(c.method),
    status: status as CoachingView["status"],
    lastUsedAt: formatManilaDateTime(c.last_used_at),
  };
}

async function allPackageRows(sql: Db): Promise<any[]> {
  return sql`SELECT * FROM ops_coaching_packages ORDER BY date, time, id`;
}

export async function activeCoaching(sql: Db = opsDb()): Promise<CoachingView[]> {
  const rows = await allPackageRows(sql);
  return rows
    .filter((c) => str(c.id))
    .map((c) => coachingView(c))
    .filter((c) => c.status === "ACTIVE" && c.remaining > 0)
    .sort((a, b) => a.client.localeCompare(b.client));
}

// ---------- Coaching sessions ----------

function sessionStatus(s: any): "PENDING" | "COMPLETED" {
  return str(s.status).toUpperCase() === "PENDING" ? "PENDING" : "COMPLETED";
}

function sessionView(s: any, pkgs: Record<string, CoachingView>, staff: Record<string, string>): CoachSessionView {
  const p = pkgs[str(s.package_id)];
  return {
    id: str(s.id),
    packageId: str(s.package_id),
    date: dateStr(s.date),
    time: str(s.time).slice(0, 5),
    client: str(s.client_name) || (p ? p.client : ""),
    memberId: str(s.member_id) || (p ? p.memberId : ""),
    coach: str(s.coach),
    status: sessionStatus(s),
    packageName: p ? p.packageName : "",
    total: p ? p.total : 0,
    remaining: p ? p.remaining : 0,
    staff: staff[str(s.staff_id)] || "",
    notes: str(s.notes),
    usedAfter: s.used_after == null ? null : num(s.used_after),
    remainingAfter: s.remaining_after == null ? null : num(s.remaining_after),
  };
}

async function sessionsWithFilter(filter: (s: CoachSessionView) => boolean, sql: Db): Promise<CoachSessionView[]> {
  const pkgRows = await allPackageRows(sql);
  const pkgs: Record<string, CoachingView> = {};
  pkgRows.forEach((c) => {
    if (str(c.id)) pkgs[str(c.id)] = coachingView(c);
  });
  const staff = await staffNamesMap(sql);
  const rows: any[] = await sql`SELECT * FROM ops_coaching_sessions ORDER BY id`;
  return rows
    .filter((s) => str(s.id))
    .map((s) => sessionView(s, pkgs, staff))
    .filter(filter)
    .sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1));
}

/** Today's sessions plus any still pending (coach view and owner dashboard). */
export async function deskSessions(sql: Db = opsDb(), today: string = todayManila()): Promise<CoachSessionView[]> {
  return (await sessionsWithFilter((s) => s.date === today || s.status === "PENDING", sql)).slice(0, 50);
}

/** A member's active packages, oldest first; sessions are used from the oldest package. */
async function memberActivePackages(memberId: string, sql: Db): Promise<any[]> {
  if (!memberId) return [];
  const rows: any[] = await sql`SELECT * FROM ops_coaching_packages WHERE member_id = ${memberId}`;
  return rows
    .filter((c) => {
      const v = coachingView(c);
      return v.status === "ACTIVE" && v.remaining > 0;
    })
    .sort((a, b) => (dateStr(a.date) + str(a.time) < dateStr(b.date) + str(b.time) ? -1 : 1));
}

async function memberRemaining(memberId: string, sql: Db): Promise<number> {
  const pkgs = await memberActivePackages(memberId, sql);
  return pkgs.reduce((s, c) => s + coachingView(c).remaining, 0);
}

async function useOneSession(sql: Db, c: any, now: Date): Promise<void> {
  const v = coachingView(c);
  if (v.status === "EXPIRED") {
    throw new OpsError(`${v.client}'s coaching package expired on ${v.expiry}. The owner can extend it.`);
  }
  if (v.status !== "ACTIVE" || v.remaining <= 0) {
    throw new OpsError(`${v.client} has no coaching sessions left in this package.`);
  }
  c.sessions_used = v.used + 1;
  c.last_used_at = now;
  c.status = c.sessions_used >= v.total ? "DONE" : "ACTIVE";
  await sql`
    UPDATE ops_coaching_packages
    SET sessions_used = ${c.sessions_used}, last_used_at = ${now}, status = ${c.status}
    WHERE id = ${c.id}
  `;
}

export async function addCoachingSession(user: OpsUser, req: any) {
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const today = todayManila();
    const status = str(req.status || "COMPLETED").toUpperCase();
    const isCoach = user.role === "coach";
    const coach = isCoach ? user.name : str(req.coach);
    const date = isCoach ? today : str(req.date) || today;
    if (!SESSION_STATUSES.includes(status)) throw new OpsError("Please choose the session status.");
    if (!coach) throw new OpsError("Please choose the coach.");
    if (!validDate(date)) throw new OpsError("Please choose a valid date.");
    if (Math.abs(daysBetween(today, date)) > 366) throw new OpsError("The date must be within a year of today.");

    let pkgRow: any = null;
    if (str(req.packageId)) {
      const rows: any[] = await t`SELECT * FROM ops_coaching_packages WHERE id = ${str(req.packageId)} FOR UPDATE`;
      pkgRow = rows[0] || null;
    } else {
      const first = (await memberActivePackages(str(req.memberId), t))[0];
      if (first) {
        const rows: any[] = await t`SELECT * FROM ops_coaching_packages WHERE id = ${first.id} FOR UPDATE`;
        pkgRow = rows[0] || null;
      }
    }
    if (!pkgRow) {
      throw new OpsError(
        str(req.memberId) && !str(req.packageId)
          ? "This member has no coaching sessions left. Add coaching sessions first."
          : "Please select a member with an active coaching package.",
      );
    }
    const v = coachingView(pkgRow);
    if (v.status === "EXPIRED") {
      throw new OpsError(`${v.client}'s coaching package expired on ${v.expiry}. The owner can extend it.`);
    }
    if (v.status !== "ACTIVE" || v.remaining <= 0) {
      throw new OpsError(`${v.client} has no coaching sessions left. Sell a new package first.`);
    }

    const shiftId = await shiftIdFor(t, user);
    const now = new Date();
    const mp = manilaParts(now);
    const done = status === "COMPLETED";
    if (done) await useOneSession(t, pkgRow, now);
    const remainingAfter = done ? (v.memberId ? await memberRemaining(v.memberId, t) : v.remaining - 1) : null;
    const sessionId = id_("CSES");

    await t`
      INSERT INTO ops_coaching_sessions (id, package_id, date, time, client_name, coach, staff_id, shift_id,
        notes, status, member_id, updated_at, used_after, remaining_after)
      VALUES (${sessionId}, ${pkgRow.id}, ${date}, ${mp.time}, ${v.client}, ${coach}, ${user.id}, ${shiftId},
        ${str(req.notes)}, ${status}, ${v.memberId}, ${now},
        ${done ? num(pkgRow.sessions_used) : null}, ${remainingAfter})
    `;
    await audit(
      t,
      user,
      "COACHING_SESSION_ADDED",
      "Coaching",
      String(pkgRow.id),
      `${v.client} coaching session with ${coach} on ${date} (${status.toLowerCase()})` +
        (done ? `, ${v.remaining - 1} of ${v.total} left` : ""),
    );
    return { sessionId, packageId: String(pkgRow.id) };
  });
}

export async function completeCoachingSession(user: OpsUser, req: any) {
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const rows: any[] = await t`SELECT * FROM ops_coaching_sessions WHERE id = ${str(req.sessionId)} FOR UPDATE`;
    const s = rows[0];
    if (!s) throw new OpsError("Coaching session not found.");
    if (sessionStatus(s) !== "PENDING") throw new OpsError("This session is already completed.");
    const pkgs: any[] = await t`SELECT * FROM ops_coaching_packages WHERE id = ${s.package_id} FOR UPDATE`;
    const c = pkgs[0];
    if (!c) throw new OpsError("Coaching package not found.");

    const now = new Date();
    await useOneSession(t, c, now);
    const v = coachingView(c);
    s.status = "COMPLETED";
    await t`
      UPDATE ops_coaching_sessions
      SET status = 'COMPLETED', updated_at = ${now}, used_after = ${v.used},
          remaining_after = ${v.memberId ? await memberRemaining(v.memberId, t) : v.remaining}
      WHERE id = ${s.id}
    `;
    await audit(
      t,
      user,
      "COACHING_SESSION_COMPLETED",
      "Coaching",
      String(c.id),
      `${v.client} coaching session with ${str(s.coach) || "-"} on ${dateStr(s.date)} completed, ${v.remaining} of ${v.total} left`,
    );
    return { sessionId: String(s.id), packageId: String(c.id) };
  });
}

export async function listCoachingSessions(req: any) {
  const sql = opsDb();
  const today = todayManila();
  const r = rangeFor("custom", str(req.from) || today, str(req.to) || today);
  const coach = str(req.coach).toLowerCase();
  const status = str(req.status).toUpperCase();
  const list = await sessionsWithFilter(
    (s) =>
      s.date >= r.from &&
      s.date <= r.to &&
      (!coach || s.coach.toLowerCase() === coach) &&
      (!status || s.status === status),
    sql,
  );
  const cfg = await getConfig(sql);
  const coaches: Record<string, boolean> = {};
  cfg.coachList.forEach((c) => (coaches[c] = true));
  const rows: any[] = await sql`SELECT DISTINCT coach FROM ops_coaching_sessions`;
  rows.forEach((s) => {
    if (str(s.coach)) coaches[str(s.coach)] = true;
  });
  return {
    range: r,
    sessions: list.slice(0, 1000),
    coaches: Object.keys(coaches).sort(),
    totals: {
      total: list.length,
      completed: list.filter((s) => s.status === "COMPLETED").length,
      pending: list.filter((s) => s.status === "PENDING").length,
    },
  };
}

export async function listCoaching(req: any) {
  const sql = opsDb();
  const staff = await staffNamesMap(sql);
  const rows = await allPackageRows(sql);
  const all = rows
    .filter((c) => str(c.id))
    .map((c) => ({ ...coachingView(c), staff: staff[str(c.staff_id)] || "", notes: str(c.notes) }));
  const status = str(req?.status).toUpperCase();
  const list = all
    .filter((c) => !status || (status === "BALANCE" ? c.balance > 0 : c.status === status))
    .sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1));

  const bal: Record<string, any> = {};
  all.forEach((c) => {
    const usable = c.status === "ACTIVE" && c.remaining > 0;
    if (!usable && !(c.balance > 0)) return;
    const k = c.memberId || `client:${c.client}`;
    const b =
      bal[k] || (bal[k] = { member: c.client, memberId: c.memberId, remaining: 0, total: 0, packages: 0, balance: 0, lastUsed: "" });
    if (usable) {
      b.remaining += c.remaining;
      b.total += c.total;
      b.packages++;
    }
    b.balance = money(b.balance + c.balance);
    if (c.lastUsedAt > b.lastUsed) b.lastUsed = c.lastUsedAt;
  });
  const balances = Object.keys(bal)
    .map((k) => bal[k])
    .sort((a, b) => a.member.localeCompare(b.member));
  const cfg = await getConfig(sql);
  return { packages: list, balances, coaches: cfg.coachList, payMethods: PAY_METHODS };
}

export type CoachingClearOptions = {
  dryRun?: boolean;
  sessionsOnly?: boolean;
  reason?: string;
};

export type CoachingClearResult = {
  dryRun: boolean;
  sessionsOnly: boolean;
  sessions: number;
  packages: number;
  deletedSessions: number;
  deletedPackages: number;
  packageList: { id: string; client: string; packageName: string; status: string; remaining: number }[];
};

/**
 * Clears coaching records. By default previews only; pass dryRun: false to
 * delete. sessionsOnly: true deletes only sessions and leaves packages.
 * Owner-only; each run that deletes anything writes one audit entry.
 */
export async function clearCoachingData(user: OpsUser, opts: CoachingClearOptions = {}): Promise<CoachingClearResult> {
  if (user.role !== "owner") throw new OpsError("Only the owner can delete coaching records.");
  const dryRun = opts.dryRun !== false;
  const sessionsOnly = opts.sessionsOnly === true;
  const reason = str(opts.reason) || (sessionsOnly ? "Delete all coaching sessions" : "Delete all coaching records");
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const sessionRows: any[] = await t`SELECT id FROM ops_coaching_sessions ORDER BY id FOR UPDATE`;
    const packageRows: any[] = sessionsOnly
      ? []
      : await t`SELECT * FROM ops_coaching_packages ORDER BY date, id FOR UPDATE`;
    const result: CoachingClearResult = {
      dryRun,
      sessionsOnly,
      sessions: sessionRows.length,
      packages: packageRows.length,
      deletedSessions: 0,
      deletedPackages: 0,
      packageList: packageRows.map((p) => ({
        id: str(p.id),
        client: str(p.client_name),
        packageName: str(p.package_name),
        status: str(p.status),
        remaining: Math.max(0, num(p.sessions_total) - num(p.sessions_used)),
      })),
    };
    if (dryRun || (sessionRows.length === 0 && packageRows.length === 0)) return result;

    if (sessionRows.length) {
      const deleted: any[] = await t`DELETE FROM ops_coaching_sessions RETURNING id`;
      result.deletedSessions = deleted.length;
    }
    if (!sessionsOnly && packageRows.length) {
      const deleted: any[] = await t`DELETE FROM ops_coaching_packages RETURNING id`;
      result.deletedPackages = deleted.length;
    }
    await audit(
      t,
      user,
      sessionsOnly ? "COACHING_SESSIONS_CLEARED" : "COACHING_CLEARED",
      "Coaching",
      sessionsOnly ? "sessions" : "all",
      sessionsOnly
        ? `Deleted ${result.deletedSessions} coaching session(s)`
        : `Deleted ${result.deletedPackages} coaching package(s) and ${result.deletedSessions} coaching session(s)`,
      { sessions: result.deletedSessions, packages: result.deletedPackages, packageList: result.packageList, sessionsOnly },
      reason,
    );
    return result;
  });
}

export async function addCoachingPackage(user: OpsUser, req: any) {
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const today = todayManila();
    const members: any[] = await t`SELECT id, name FROM ops_members WHERE id = ${str(req.memberId)}`;
    const m = members[0];
    if (!m) throw new OpsError("Please select the member.");

    const sessions = Number(req.sessions);
    const price = Number(req.price);
    const paid = req.paid === "" || req.paid == null || req.paid === undefined ? 0 : Number(req.paid);
    if (!(Number.isInteger(sessions) && sessions >= 1 && sessions <= 500)) {
      throw new OpsError("Number of sessions must be a whole number from 1 to 500.");
    }
    if (req.price === "" || req.price == null || !(price >= 0) || price > 1000000) {
      throw new OpsError("Please enter the total price.");
    }
    if (!(paid >= 0) || money(paid) > money(price)) {
      throw new OpsError("Amount paid must be from ₱0 up to the total price.");
    }
    const method = str(req.method);
    if (paid > 0 && method !== "none" && !PAY_METHODS.includes(method)) {
      throw new OpsError("Please choose the mode of payment.");
    }
    const date = str(req.date) || today;
    if (!validDate(date) || date > today || daysBetween(date, today) > 400) {
      throw new OpsError("The purchase date must be today or within the past year.");
    }
    const expiry = str(req.expiryDate);
    if (expiry && (!validDate(expiry) || expiry < date)) {
      throw new OpsError("The expiry date must be on or after the purchase date.");
    }

    const shiftId = await shiftIdFor(t, user);
    const now = new Date();
    const mp = manilaParts(now);
    const name = str(req.packageName) || `${sessions} session${sessions === 1 ? "" : "s"}`;
    const recorded = paid > 0 && method !== "none";
    const id = id_("COACH");

    await t`
      INSERT INTO ops_coaching_packages (id, date, time, member_id, client_name, package_name,
        sessions_total, sessions_used, coach, amount, method, staff_id, shift_id, status, notes,
        last_used_at, price, expiry_date)
      VALUES (${id}, ${date}, ${mp.time}, ${String(m.id)}, ${str(m.name)}, ${name}, ${sessions}, 0,
        ${str(req.coach)}, ${money(paid)}, ${recorded ? method : ""}, ${user.id}, ${shiftId}, 'ACTIVE',
        ${str(req.notes)}, NULL, ${money(price)}, ${expiry || null})
    `;
    if (recorded) {
      await recordPayment(t, user, shiftId, {
        type: "COACHING",
        memberId: String(m.id),
        memberName: str(m.name),
        item: `Coaching: ${name}${paid < price ? " (partial)" : ""}`,
        amount: paid,
        method,
        refId: id,
      });
    }
    const rows: any[] = await t`SELECT * FROM ops_coaching_packages WHERE id = ${id}`;
    const v = coachingView(rows[0]);
    await audit(
      t,
      user,
      "COACHING_PACKAGE_ADDED",
      "Coaching",
      id,
      `Coaching ${name} for ${v.client}: ${sessions} sessions, ₱${v.price} · paid ₱${v.paid}` +
        (recorded ? ` by ${method}` : paid > 0 ? " (paid earlier)" : "") +
        (v.balance ? ` · balance ₱${v.balance}` : ""),
    );
    return v;
  });
}

export async function coachingPayment(user: OpsUser, req: any) {
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const rows: any[] = await t`SELECT * FROM ops_coaching_packages WHERE id = ${str(req.packageId)} FOR UPDATE`;
    const c = rows[0];
    if (!c) throw new OpsError("Coaching package not found.");
    const v = coachingView(c);
    const amount = Number(req.amount);
    const method = str(req.method);
    if (!(v.balance > 0)) throw new OpsError("This package is already fully paid.");
    if (!(amount > 0)) throw new OpsError("Please enter the amount paid.");
    if (money(amount) > v.balance) throw new OpsError(`That is more than the remaining balance of ₱${v.balance}.`);
    if (!PAY_METHODS.includes(method)) throw new OpsError("Please choose the mode of payment.");

    const shiftId = await shiftIdFor(t, user);
    await t`
      UPDATE ops_coaching_packages
      SET amount = ${money(v.paid + amount)}, method = ${str(c.method) || method}
      WHERE id = ${c.id}
    `;
    await recordPayment(t, user, shiftId, {
      type: "COACHING",
      memberId: v.memberId,
      memberName: v.client,
      item: `Coaching balance: ${v.packageName}`,
      amount,
      method,
      refId: String(c.id),
      notes: str(req.notes),
    });
    const after: any[] = await t`SELECT * FROM ops_coaching_packages WHERE id = ${c.id}`;
    const av = coachingView(after[0]);
    await audit(
      t,
      user,
      "COACHING_PAYMENT",
      "Coaching",
      String(c.id),
      `${v.client} paid ₱${money(amount)} by ${method} for ${v.packageName} · balance ₱${av.balance}`,
    );
    return av;
  });
}

export async function updateCoachingPackage(user: OpsUser, req: any) {
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const rows: any[] = await t`SELECT * FROM ops_coaching_packages WHERE id = ${str(req.packageId)} FOR UPDATE`;
    const c = rows[0];
    if (!c) throw new OpsError("Coaching package not found.");
    const before = coachingView(c);
    const given = (k: string) => req[k] !== undefined && req[k] !== null;
    const total = given("total") ? Math.floor(Number(req.total)) : before.total;
    const used = given("used") ? Math.floor(Number(req.used)) : before.used;
    const price = given("price") ? Number(req.price) : before.price;
    const name = given("packageName") ? str(req.packageName) : before.packageName;
    const coach = given("coach") ? str(req.coach) : before.coach;
    const expiry = given("expiryDate") ? str(req.expiryDate) : before.expiry;
    const notes = given("notes") ? str(req.notes) : str(c.notes);
    const reason = str(req.reason);
    if (!name) throw new OpsError("Please enter the package name.");
    if (!(total >= 1 && total <= 500)) throw new OpsError("Total sessions must be between 1 and 500.");
    if (!(used >= 0 && used <= total)) throw new OpsError("Sessions used must be between 0 and the total.");
    if ((given("price") && str(req.price) === "") || !(price >= 0) || price > 1000000) {
      throw new OpsError("Please enter the total price.");
    }
    if (money(price) < before.paid) {
      throw new OpsError(`The price cannot be less than the ₱${before.paid} already paid.`);
    }
    if (expiry && (!validDate(expiry) || expiry < before.date)) {
      throw new OpsError("The expiry date must be on or after the purchase date.");
    }

    const changes: string[] = [];
    if (total !== before.total || used !== before.used) changes.push(`sessions ${before.used}/${before.total} → ${used}/${total}`);
    if (money(price) !== before.price) changes.push(`price ₱${before.price} → ₱${money(price)}`);
    if (name !== before.packageName) changes.push(`name "${before.packageName}" → "${name}"`);
    if (coach !== before.coach) changes.push(`coach ${before.coach || "none"} → ${coach || "none"}`);
    if (expiry !== before.expiry) changes.push(`expiry ${before.expiry || "none"} → ${expiry || "none"}`);
    if (notes !== str(c.notes)) changes.push("notes updated");
    if (!changes.length) throw new OpsError("Nothing was changed.");
    if (!reason) throw new OpsError("Please give a reason for the change.");

    const status = used >= total ? "DONE" : "ACTIVE";
    await t`
      UPDATE ops_coaching_packages
      SET sessions_total = ${total}, sessions_used = ${used}, price = ${money(price)},
          package_name = ${name}, coach = ${coach}, expiry_date = ${expiry || null}, notes = ${notes},
          status = ${status}
      WHERE id = ${c.id}
    `;
    const afterRows: any[] = await t`SELECT * FROM ops_coaching_packages WHERE id = ${c.id}`;
    const after = coachingView(afterRows[0]);
    await audit(
      t,
      user,
      "COACHING_PACKAGE_UPDATED",
      "Coaching",
      String(c.id),
      `${before.client} ${name}: ${changes.join(", ")}`,
      {
        before: { used: before.used, total: before.total, price: before.price, coach: before.coach, expiry: before.expiry },
        after: { used, total, price: after.price, coach, expiry },
      },
      reason,
    );
    return after;
  });
}

// ---------- Detail views ----------

function coachingPaymentView(p: any, staff: Record<string, string>, pkgs?: Record<string, CoachingView>) {
  return {
    date: dateStr(p.date),
    time: str(p.time).slice(0, 5),
    amount: num(p.amount),
    method: str(p.method),
    item: str(p.item),
    staff: staff[str(p.staff_id)] || "",
    notes: str(p.notes),
    packageName: pkgs && pkgs[str(p.ref_id)] ? pkgs[str(p.ref_id)].packageName : "",
  };
}

function coachingSessionRow(s: any, staff: Record<string, string>, pkgs?: Record<string, CoachingView>) {
  return {
    date: dateStr(s.date),
    time: str(s.time).slice(0, 5),
    coach: str(s.coach),
    staff: staff[str(s.staff_id)] || "",
    notes: str(s.notes),
    status: sessionStatus(s),
    packageName: pkgs && pkgs[str(s.package_id)] ? pkgs[str(s.package_id)].packageName : "",
  };
}

async function activePaymentsForRefs(refIds: string[], fromDate: string, sql: Db): Promise<any[]> {
  if (!refIds.length) return [];
  const rows: any[] = await sql`
    SELECT * FROM ops_payments
    WHERE upper(status) <> 'VOID' AND upper(type) = 'COACHING' AND date >= ${fromDate}
      AND ref_id = ANY(${refIds})
    ORDER BY date, time, id
  `;
  return rows;
}

export async function coachingDetail(packageId: string) {
  const sql = opsDb();
  const rows: any[] = await sql`SELECT * FROM ops_coaching_packages WHERE id = ${packageId}`;
  const c = rows[0];
  if (!c) throw new OpsError("Coaching package not found.");
  const staff = await staffNamesMap(sql);
  const sessions: any[] = await sql`
    SELECT * FROM ops_coaching_sessions WHERE package_id = ${packageId} ORDER BY date, time, id
  `;
  const payments = await activePaymentsForRefs([packageId], dateStr(c.date), sql);
  const cfg = await getConfig(sql);
  return {
    ...coachingView(c),
    staff: staff[str(c.staff_id)] || "",
    sessions: sessions.reverse().map((s) => coachingSessionRow(s, staff)),
    payments: payments.reverse().map((p) => coachingPaymentView(p, staff)),
    notes: str(c.notes),
    coaches: cfg.coachList,
    payMethods: PAY_METHODS,
  };
}

/** Everything for one member: all their packages (newest first), every payment and every session. */
export async function coachingMember(memberId: string) {
  const sql = opsDb();
  const id = str(memberId);
  const rows: any[] = id ? await sql`SELECT * FROM ops_coaching_packages WHERE member_id = ${id}` : [];
  const list: (CoachingView & { staff?: string })[] = rows.filter((c) => str(c.id)).map((c) => coachingView(c));
  if (!list.length) throw new OpsError("No coaching packages found for this member.");
  list.sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1));
  const pkgs: Record<string, CoachingView> = {};
  list.forEach((p) => (pkgs[p.id] = p));
  const staff = await staffNamesMap(sql);
  const oldest = list[list.length - 1].date;
  const usable = list.filter((p) => p.status === "ACTIVE");
  const payments = await activePaymentsForRefs(Object.keys(pkgs), oldest, sql);
  const sessions: any[] = await sql`
    SELECT * FROM ops_coaching_sessions WHERE package_id = ANY(${Object.keys(pkgs)}) ORDER BY date, time, id
  `;
  return {
    member: list[0].client,
    memberId: id,
    packages: list,
    payments: payments.reverse().map((p) => coachingPaymentView(p, staff, pkgs)),
    sessions: sessions.reverse().map((s) => coachingSessionRow(s, staff, pkgs)),
    totals: {
      remaining: usable.reduce((s, p) => s + p.remaining, 0),
      price: money(list.reduce((s, p) => s + p.price, 0)),
      paid: money(list.reduce((s, p) => s + p.paid, 0)),
      balance: money(list.reduce((s, p) => s + p.balance, 0)),
    },
  };
}

// ---------- Coach view (read-only apart from recording sessions: no prices or payment amounts) ----------

/** One row per member with sessions left, plus today's and pending sessions. */
export async function coachHome(sql: Db = opsDb()) {
  const rows: any[] = await allPackageRows(sql);
  const acc: Record<string, any> = {};
  rows
    .filter((c) => str(c.id))
    .map((c) => coachingView(c))
    .forEach((c) => {
      if (c.status !== "ACTIVE" || c.remaining <= 0) return;
      const k = c.memberId || `client:${c.client}`;
      const r =
        acc[k] ||
        (acc[k] = {
          member: c.client,
          memberId: c.memberId,
          remaining: 0,
          total: 0,
          balanceDue: false,
          lastUsed: "",
          packageId: "",
          packageDate: "",
        });
      r.remaining += c.remaining;
      r.total += c.total;
      if (c.balance > 0) r.balanceDue = true;
      if (c.lastUsedAt > r.lastUsed) r.lastUsed = c.lastUsedAt;
      // Sessions come out of the oldest package first (same rule as addCoachingSession).
      if (!r.packageId || c.date + c.time < r.packageDate) {
        r.packageId = c.id;
        r.packageDate = c.date + c.time;
      }
    });
  const members = Object.keys(acc)
    .map((k) => acc[k])
    .sort((a, b) => a.member.localeCompare(b.member));
  members.forEach((r) => delete r.packageDate);
  return { members, today: await deskSessions(sql) };
}

export async function coachMember(memberId: string) {
  const h = await coachingMember(memberId);
  return {
    member: h.member,
    memberId: h.memberId,
    remaining: h.totals.remaining,
    balanceDue: h.totals.balance > 0,
    packages: h.packages.map((p) => ({
      id: p.id,
      packageName: p.packageName,
      date: p.date,
      total: p.total,
      used: p.used,
      remaining: p.remaining,
      coach: p.coach,
      expiry: p.expiry,
      status: p.status,
      paid: !(p.balance > 0),
    })),
    sessions: h.sessions,
  };
}
