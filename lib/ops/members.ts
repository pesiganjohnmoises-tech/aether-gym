import { OpsError } from "./errors";
import type { Db } from "./db";
import { opsDb } from "./db";
import {
  audit,
  getConfig,
  getPlans,
  MEMBER_PAY_METHODS,
  recordPayment,
  shiftIdFor,
} from "./core";
import {
  addDays,
  dateStr,
  daysBetween,
  expiryFor,
  id_,
  manilaParts,
  money,
  num,
  renewalStart,
  str,
  todayManila,
  validDate,
} from "./dates";
import type { MemberStatus, MemberView, OpsUser, Plan } from "./types";
import { activeCoaching } from "./coaching";
import { cleanupExpiredCandidates, EXPIRED_CLEANUP_DAYS } from "./members-cleanup";
import { recordVoucherRedemption, resolveVoucher } from "./vouchers";

export function cleanPhone(p: unknown): string {
  return str(p).replace(/[\s-]/g, "");
}

export function memberView(m: any, today: string, soonDays: number): MemberView {
  const expiryRaw = dateStr(m.expiry_date);
  const expiry = validDate(expiryRaw) ? expiryRaw : "";
  let status: MemberStatus;
  let days: number | null = null;
  if (str(m.status).toLowerCase() !== "active") {
    status = "INACTIVE";
  } else if (!expiry) {
    status = "ACTIVE";
  } else {
    days = daysBetween(today, expiry);
    status = days < 0 ? "EXPIRED" : days <= soonDays ? "EXPIRING_SOON" : "ACTIVE";
  }
  const joinDate = dateStr(m.join_date);
  const start = dateStr(m.start_date) || joinDate;
  return {
    id: str(m.id),
    name: str(m.name),
    phone: str(m.phone),
    plan: str(m.plan_name),
    start,
    expiry,
    joinDate,
    status,
    days,
    renewFrom: renewalStart(expiry, today),
  };
}

export async function listMemberViews(sql: Db = opsDb(), today: string = todayManila()): Promise<MemberView[]> {
  const [cfg, rows] = await Promise.all([
    getConfig(sql),
    sql`SELECT * FROM ops_members ORDER BY created_at, id`,
  ]);
  return (rows as any[]).filter((m) => str(m.id)).map((m) => memberView(m, today, cfg.expiringDays));
}

export function memberCounts(views: MemberView[]) {
  const count = (s: MemberStatus) => views.filter((v) => v.status === s).length;
  return {
    active: count("ACTIVE") + count("EXPIRING_SOON"),
    expiringSoon: count("EXPIRING_SOON"),
    expired: count("EXPIRED"),
    inactive: count("INACTIVE"),
    total: views.length,
  };
}

export function expiringList(views: MemberView[]): MemberView[] {
  return views
    .filter((v) => v.status === "EXPIRING_SOON" || (v.status === "EXPIRED" && v.days != null && v.days >= -7))
    .sort((a, b) => (a.days ?? 0) - (b.days ?? 0));
}

/** Active-status members expiring today through the next `days` days. */
export async function upcomingExpiringMembers(days = 7, sql: Db = opsDb()): Promise<MemberView[]> {
  const today = todayManila();
  const end = addDays(today, days);
  const rows: any[] = await sql`
    SELECT * FROM ops_members
    WHERE lower(status) = 'active'
      AND expiry_date IS NOT NULL
      AND expiry_date >= ${today}::date
      AND expiry_date <= ${end}::date
    ORDER BY expiry_date, name
  `;
  return rows.filter((m) => str(m.id)).map((m) => memberView(m, today, days));
}

export async function searchMembers(query: string, sql: Db = opsDb()): Promise<MemberView[]> {
  const q = str(query).toLowerCase();
  if (q.length < 2) return [];
  const [cfg, rows] = await Promise.all([
    getConfig(sql),
    sql`
      SELECT * FROM ops_members
      WHERE id <> '' AND (
        POSITION(${q} IN lower(name)) > 0
        OR POSITION(${q} IN lower(phone)) > 0
        OR POSITION(${q} IN lower(id)) > 0
      )
      ORDER BY name
      LIMIT 15
    `,
  ]);
  const today = todayManila();
  return (rows as any[])
    .filter((m) => str(m.id))
    .map((m) => memberView(m, today, cfg.expiringDays));
}

/** Read-only lookup for the desk. The owner also sees remaining coaching sessions. */
export async function checkMembership(query: string, user: OpsUser, sql: Db = opsDb()) {
  const members = await searchMembers(query, sql);
  if (!members.length || user.role !== "owner") return members;
  const remaining: Record<string, number> = {};
  const active = await activeCoaching(sql);
  active.forEach((c) => {
    if (c.memberId) remaining[c.memberId] = (remaining[c.memberId] || 0) + c.remaining;
  });
  return members.map((m) => ({ ...m, coachingLeft: remaining[m.id] || 0 }));
}

async function membershipPayment(
  t: Db,
  user: OpsUser,
  req: any,
  plan: Plan,
  kind: "membership_new" | "membership_renew",
  today: string,
) {
  const method = str(req.method);
  const voucherCode = str(req.voucher);
  if (method === "none" && user.role === "owner") {
    if (voucherCode) throw new OpsError("Vouchers can only be used with Cash or GCash membership payments.");
    return null;
  }
  if (!MEMBER_PAY_METHODS.includes(method)) {
    throw new OpsError("Please choose the mode of payment (Cash or GCash).");
  }
  if (!(plan.price > 0)) {
    throw new OpsError(`The price for "${plan.name}" is not set yet. Ask the owner to set it in Settings.`);
  }
  const voucher = await resolveVoucher(t, voucherCode, { kind, originalAmount: plan.price, today });
  return { method, amount: voucher ? voucher.finalAmount : plan.price, voucher };
}

async function planCoaching(
  sql: Db,
  user: OpsUser,
  shiftId: string,
  member: { id: string; name: string },
  plan: Plan,
  pay: { method: string } | null,
) {
  if (!(plan.coaching > 0)) return null;
  const mp = manilaParts();
  const id = id_("COACH");
  await sql`
    INSERT INTO ops_coaching_packages (id, date, time, member_id, client_name, package_name,
      sessions_total, sessions_used, coach, amount, method, staff_id, shift_id, status, notes,
      last_used_at, price, expiry_date)
    VALUES (${id}, ${mp.date}, ${mp.time}, ${member.id}, ${member.name}, ${`${plan.name} (membership)`},
      ${plan.coaching}, 0, '', 0, ${pay ? pay.method : ""}, ${user.id}, ${shiftId}, 'ACTIVE',
      ${`Included with ${plan.name} membership`}, NULL, 0, NULL)
  `;
  return { id, sessionsTotal: plan.coaching };
}

export async function addMember(user: OpsUser, req: any) {
  const today = todayManila();
  const name = str(req.name).replace(/\s+/g, " ");
  const phone = cleanPhone(req.phone);
  if (!name) throw new OpsError("Please enter the member's full name.");
  if (phone.replace(/\D/g, "").length < 7) throw new OpsError("Please enter a valid phone number.");

  const start = str(req.startDate) || today;
  if (!validDate(start)) throw new OpsError("Please enter a valid start date.");
  if (Math.abs(daysBetween(today, start)) > 366) throw new OpsError("The start date must be within a year of today.");

  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;

    const plans = await getPlans(false, t);
    const plan = plans.find((p) => p.name === str(req.plan));
    if (!plan) throw new OpsError("Please choose a membership plan.");

    const dup: any[] = await t`
      SELECT id FROM ops_members
      WHERE regexp_replace(phone, '[[:space:]-]', '', 'g') = ${phone}
      LIMIT 1
    `;
    if (dup.length) {
      throw new OpsError("This phone number already belongs to a member. Search for them and tap Renew instead.");
    }

    const shiftId = await shiftIdFor(t, user);
    const pay = await membershipPayment(t, user, req, plan, "membership_new", today);
    const memberId = id_("MEM");
    const now = new Date();
    const mp = manilaParts(now);
    const expiry = expiryFor(start, plan.months);

    await t`
      INSERT INTO ops_members (id, name, phone, email, plan_name, join_date, status, notes,
        created_at, updated_at, start_date, expiry_date)
      VALUES (${memberId}, ${name}, ${phone}, ${str(req.email)}, ${plan.name}, ${mp.date}, 'active', '',
        ${now}, ${now}, ${start}, ${expiry})
    `;
    if (pay) {
      const payment = await recordPayment(t, user, shiftId, {
        type: "MEMBERSHIP",
        memberId,
        memberName: name,
        item: `${plan.name} (new)`,
        amount: pay.amount,
        method: pay.method,
        refId: memberId,
        notes: pay.voucher ? `Voucher ${pay.voucher.code}` : "",
      });
      if (pay.voucher) {
        await recordVoucherRedemption(t, user, pay.voucher, {
          kind: "membership_new",
          referenceId: payment.id,
          memberId,
          memberName: name,
          shiftId,
        });
      }
    }
    const credit = await planCoaching(t, user, shiftId, { id: memberId, name }, plan, pay);
    const payText = pay ? ` · paid ₱${money(pay.amount)} by ${pay.method}` : "";
    const voucherText = pay?.voucher ? ` · voucher ${pay.voucher.code} (−₱${pay.voucher.discount})` : "";
    const coachText = credit ? ` · +${credit.sessionsTotal} coaching sessions` : "";
    await audit(
      t,
      user,
      "MEMBER_ADDED",
      "Member",
      memberId,
      `Added member ${name} (${plan.name}, until ${expiry})${payText}${voucherText}${coachText}`,
    );
    return {
      memberId,
      payment: pay,
      voucher: pay?.voucher ?? null,
      coachingAdded: credit ? credit.sessionsTotal : 0,
    };
  });
}

export async function renewMember(user: OpsUser, req: any) {
  const today = todayManila();
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const rows: any[] = await t`SELECT * FROM ops_members WHERE id = ${str(req.memberId)} FOR UPDATE`;
    const m = rows[0];
    if (!m) throw new OpsError("Member not found.");

    const plans = await getPlans(false, t);
    const plan = plans.find((p) => p.name === str(req.plan));
    if (!plan) throw new OpsError("Please choose a membership plan.");

    const start = str(req.startDate) || renewalStart(dateStr(m.expiry_date), today);
    if (!validDate(start)) throw new OpsError("Please enter a valid start date.");
    if (Math.abs(daysBetween(today, start)) > 400) throw new OpsError("The start date must be within a year of today.");

    const shiftId = await shiftIdFor(t, user);
    const pay = await membershipPayment(t, user, req, plan, "membership_renew", today);
    const expiry = expiryFor(start, plan.months);
    const before = {
      plan: str(m.plan_name),
      start: dateStr(m.start_date),
      expiry: dateStr(m.expiry_date),
      status: str(m.status),
    };

    await t`
      UPDATE ops_members
      SET plan_name = ${plan.name}, start_date = ${start}, expiry_date = ${expiry},
          status = 'active', updated_at = now()
      WHERE id = ${m.id}
    `;
    if (pay) {
      const payment = await recordPayment(t, user, shiftId, {
        type: "MEMBERSHIP",
        memberId: String(m.id),
        memberName: str(m.name),
        item: `${plan.name} (renewal)`,
        amount: pay.amount,
        method: pay.method,
        refId: String(m.id),
        notes: pay.voucher ? `Voucher ${pay.voucher.code}` : "",
      });
      if (pay.voucher) {
        await recordVoucherRedemption(t, user, pay.voucher, {
          kind: "membership_renew",
          referenceId: payment.id,
          memberId: String(m.id),
          memberName: str(m.name),
          shiftId,
        });
      }
    }
    const credit = await planCoaching(t, user, shiftId, { id: String(m.id), name: str(m.name) }, plan, pay);
    const payText = pay ? ` · paid ₱${money(pay.amount)} by ${pay.method}` : "";
    const voucherText = pay?.voucher ? ` · voucher ${pay.voucher.code} (−₱${pay.voucher.discount})` : "";
    const coachText = credit ? ` · +${credit.sessionsTotal} coaching sessions` : "";
    await audit(
      t,
      user,
      "MEMBER_RENEWED",
      "Member",
      String(m.id),
      `Renewed ${str(m.name)}: ${plan.name}, ${start} to ${expiry}${payText}${voucherText}${coachText}`,
      { before },
      "Renewal",
    );
    return {
      memberId: String(m.id),
      payment: pay,
      voucher: pay?.voucher ?? null,
      coachingAdded: credit ? credit.sessionsTotal : 0,
    };
  });
}

export async function deleteMember(user: OpsUser, req: any) {
  const m = await getMemberRow(str(req.id));
  if (!m) throw new OpsError("Member not found. It may already have been deleted.");
  const reason = str(req.reason);
  if (!reason) throw new OpsError("Please give a reason for deleting this member.");

  const sql = opsDb();
  await sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    await t`DELETE FROM ops_members WHERE id = ${m.id}`;
    await audit(
      t,
      user,
      "MEMBER_DELETED",
      "Member",
      str(m.id),
      `Deleted member ${str(m.name)} (${str(m.plan_name) || "no plan"}, expiry ${dateStr(m.expiry_date) || "—"})`,
      { member: m },
      reason,
    );
  });
  return { name: str(m.name) };
}

export type ExpiredCleanupOptions = {
  days?: number;
  dryRun?: boolean;
  reason?: string;
  today?: string;
};

export type ExpiredCleanupPreview = {
  id: string;
  name: string;
  phone: string;
  plan: string;
  expiry: string;
  days: number;
};

export type ExpiredCleanupResult = {
  dryRun: boolean;
  days: number;
  today: string;
  cutoff: string;
  count: number;
  deleted: number;
  members: ExpiredCleanupPreview[];
};

/**
 * Removes (or previews, by default) active-status members whose expiry is more
 * than `days` days before today. Dry-run is the default; pass dryRun: false to
 * delete. Every deleted row gets its own MEMBER_DELETED audit entry.
 */
export async function cleanupExpiredMembers(
  user: OpsUser,
  opts: ExpiredCleanupOptions = {},
): Promise<ExpiredCleanupResult> {
  if (user.role !== "owner") throw new OpsError("Only the owner can clean up expired members.");
  const days = opts.days ?? EXPIRED_CLEANUP_DAYS;
  if (!Number.isInteger(days) || days < 1) throw new OpsError("Days must be a whole number of at least 1.");
  const dryRun = opts.dryRun !== false;
  const reason = str(opts.reason) || `Expired over ${days} days cleanup`;
  const today = validDate(str(opts.today)) ? str(opts.today) : todayManila();
  const cutoff = addDays(today, -days);
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const cfg = await getConfig(t);
    const rows: any[] = await t`SELECT * FROM ops_members ORDER BY created_at, id FOR UPDATE`;
    const rowById = new Map(rows.filter((m) => str(m.id)).map((m) => [str(m.id), m]));
    const views = rows.filter((m) => str(m.id)).map((m) => memberView(m, today, cfg.expiringDays));
    const targets = cleanupExpiredCandidates(views, days);
    const result: ExpiredCleanupResult = {
      dryRun,
      days,
      today,
      cutoff,
      count: targets.length,
      deleted: 0,
      members: targets.map((v) => ({
        id: v.id,
        name: v.name,
        phone: v.phone,
        plan: v.plan,
        expiry: v.expiry,
        days: v.days as number,
      })),
    };
    if (dryRun || !targets.length) return result;
    for (const v of targets) {
      await t`DELETE FROM ops_members WHERE id = ${v.id}`;
      await audit(
        t,
        user,
        "MEMBER_DELETED",
        "Member",
        v.id,
        `Deleted member ${v.name} (${v.plan || "no plan"}, expiry ${v.expiry || "—"}) · expired cleanup >${days}d`,
        { member: rowById.get(v.id), cleanup: { days, cutoff, today } },
        reason,
      );
    }
    result.deleted = targets.length;
    return result;
  });
}

export async function updateMember(user: OpsUser, req: any) {
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const rows: any[] = await t`SELECT * FROM ops_members WHERE id = ${str(req.id)} FOR UPDATE`;
    const m = rows[0];
    if (!m) throw new OpsError("This member's subscription could not be updated. Member not found.");

    const name = str(req.name).replace(/\s+/g, " ");
    const phone = cleanPhone(req.phone);
    const reason = str(req.reason);
    if (!name) throw new OpsError("Please enter a name.");
    if (phone.replace(/\D/g, "").length < 7) throw new OpsError("Please enter a valid phone number.");

    const dup: any[] = await t`
      SELECT id FROM ops_members
      WHERE id <> ${String(m.id)} AND regexp_replace(phone, '[[:space:]-]', '', 'g') = ${phone}
      LIMIT 1
    `;
    if (dup.length) throw new OpsError("This phone number already belongs to another member.");
    if (!reason) throw new OpsError("Please choose a reason for the change.");

    const planName = str(req.plan);
    const plans = await getPlans(true, t);
    const plan = plans.find((p) => p.name === planName);
    if (!plan && planName !== str(m.plan_name)) throw new OpsError("Please choose a valid plan.");

    const start = str(req.startDate);
    if (!validDate(start)) throw new OpsError("Please enter a valid start date.");
    let expiry = str(req.expiryDate);
    if (!expiry && plan) expiry = expiryFor(start, plan.months);
    if (!validDate(expiry)) throw new OpsError("Please enter a valid expiry date.");
    if (expiry < start) throw new OpsError("The expiry date cannot be before the start date.");

    const status = req.status === "inactive" ? "inactive" : "active";
    const before = {
      name: str(m.name),
      phone: str(m.phone),
      plan: str(m.plan_name),
      start: dateStr(m.start_date),
      expiry: dateStr(m.expiry_date),
      status: str(m.status),
    };
    const after = { name, phone, plan: planName, start, expiry, status };
    const changed = Object.keys(after).filter(
      (k) => String((before as any)[k]) !== String((after as any)[k]),
    );
    if (!changed.length) throw new OpsError("Nothing was changed.");

    await t`
      UPDATE ops_members
      SET name = ${name}, phone = ${phone}, plan_name = ${planName}, start_date = ${start},
          expiry_date = ${expiry}, status = ${status}, updated_at = now()
      WHERE id = ${m.id}
    `;
    await audit(
      t,
      user,
      "MEMBER_UPDATED",
      "Member",
      String(m.id),
      `${name}: ${changed.map((k) => `${k} ${(before as any)[k] || "—"} → ${(after as any)[k]}`).join(", ")}`,
      { before, after },
      reason,
    );
    return { memberId: String(m.id) };
  });
}

export async function getMemberRow(id: string, sql: Db = opsDb()): Promise<any | null> {
  const rows: any[] = await sql`SELECT * FROM ops_members WHERE id = ${id}`;
  return rows[0] || null;
}
