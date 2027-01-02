import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Db } from "./db";
import { opsDb } from "./db";
import { hashPassword, verifyPassword } from "./password";
import type { OpsUser, Plan, Role } from "./types";
import { OpsError } from "./errors";
import { str } from "./dates";

export const OPS_COOKIE = "aether_ops";
const SESSION_HOURS = 12;
const SESSION_MS = SESSION_HOURS * 3600 * 1000;
const MAX_FAILS = 5;
const FAIL_WINDOW_MS = 5 * 60 * 1000;

function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export type LoginResult = { ok: true } | { ok: false; error: string };

export async function login(usernameInput: string, password: string): Promise<LoginResult> {
  const name = str(usernameInput);
  if (!name || !password) return { ok: false, error: "Please enter your username and password." };

  const sql = opsDb();
  const key = name.toLowerCase();

  const [attempt] = await sql`
    SELECT fails, updated_at FROM ops_login_attempts WHERE username = ${key}
  `;
  let fails = 0;
  if (attempt) {
    const fresh = Date.now() - new Date(attempt.updated_at).getTime() < FAIL_WINDOW_MS;
    fails = fresh ? Number(attempt.fails) : 0;
    if (fails >= MAX_FAILS) {
      return { ok: false, error: "Too many attempts. Please wait 5 minutes and try again." };
    }
  }

  const staff: any[] = await sql`
    SELECT id, name, username, phone, password_hash, role, active
    FROM ops_staff
    WHERE lower(name) = ${key} OR lower(username) = ${key} OR phone = ${name}
  `;
  let match: any = null;
  for (const row of staff) {
    const check = verifyPassword(password, String(row.password_hash || ""));
    if (check.ok) {
      match = { row, check };
      break;
    }
  }

  if (!match) {
    await sql`
      INSERT INTO ops_login_attempts (username, fails, updated_at)
      VALUES (${key}, ${fails + 1}, now())
      ON CONFLICT (username) DO UPDATE SET fails = ${fails + 1}, updated_at = now()
    `;
    return { ok: false, error: "Wrong username or password." };
  }

  const row = match.row;
  if (!row.active) return { ok: false, error: "This account is inactive. Please contact the owner." };

  await sql`DELETE FROM ops_login_attempts WHERE username = ${key}`;

  if (match.check.needsUpgrade) {
    await sql`UPDATE ops_staff SET password_hash = ${hashPassword(password)} WHERE id = ${row.id}`;
  }
  await sql`UPDATE ops_staff SET last_login = now() WHERE id = ${row.id}`;

  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_MS);
  await sql`
    INSERT INTO ops_sessions (token_hash, staff_id, expires_at)
    VALUES (${tokenHash(token)}, ${row.id}, ${expires})
  `;

  const store = await cookies();
  store.set(OPS_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // The DB session expires after 12h without activity; the cookie may live
    // longer so an active user's sliding session actually keeps working.
    maxAge: 7 * 24 * 3600,
  });
  return { ok: true };
}

export const getSessionUser = cache(async (): Promise<OpsUser | null> => {
  const store = await cookies();
  const token = store.get(OPS_COOKIE)?.value;
  if (!token) return null;

  const sql = opsDb();
  const hash = tokenHash(token);
  const rows: any[] = await sql`
    SELECT s.staff_id, st.name, st.role, st.active, s.last_seen_at
    FROM ops_sessions s
    JOIN ops_staff st ON st.id = s.staff_id
    WHERE s.token_hash = ${hash} AND s.expires_at > now()
  `;
  const row = rows[0];
  if (!row || !row.active) return null;

  // Keep active users logged in; refresh at most every 30 minutes.
  if (Date.now() - new Date(row.last_seen_at).getTime() > 30 * 60 * 1000) {
    await sql`
      UPDATE ops_sessions
      SET last_seen_at = now(), expires_at = now() + interval '12 hours'
      WHERE token_hash = ${hash}
    `;
  }

  const role: Role = row.role === "owner" || row.role === "coach" ? row.role : "attendant";
  return { id: String(row.staff_id), name: str(row.name), role };
});

export async function requireUser(): Promise<OpsUser> {
  const user = await getSessionUser();
  if (!user) redirect("/ops/login");
  return user;
}

export async function requireRole(...roles: Role[]): Promise<OpsUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    redirect("/ops?error=" + encodeURIComponent("You do not have access to that page."));
  }
  return user;
}

export async function revokeStaffSessions(staffId: string, sql: Db = opsDb()): Promise<void> {
  await sql`DELETE FROM ops_sessions WHERE staff_id = ${staffId}`;
}

export async function logout(): Promise<void> {
  const store = await cookies();
  const token = store.get(OPS_COOKIE)?.value;
  if (token) {
    const sql = opsDb();
    await sql`DELETE FROM ops_sessions WHERE token_hash = ${tokenHash(token)}`;
  }
  store.delete(OPS_COOKIE);
  redirect("/ops/login");
}

export function throwIf(condition: unknown, message: string, code?: string): void {
  if (condition) throw new OpsError(message, code);
}

export type { Plan };
