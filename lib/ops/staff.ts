import { OpsError } from "./errors";
import type { Db } from "./db";
import { opsDb } from "./db";
import { audit } from "./core";
import { id_, str } from "./dates";
import { hashPassword } from "./password";
import type { OpsUser, Role } from "./types";

function roleOf(a: any): Role {
  return a.role === "owner" || a.role === "coach" ? a.role : "attendant";
}

export async function listStaff(sql: Db = opsDb()) {
  const rows: any[] = await sql`SELECT * FROM ops_staff ORDER BY created_at, id`;
  return rows
    .filter((a) => str(a.id))
    .map((a) => ({
      id: str(a.id),
      name: str(a.name),
      username: str(a.username),
      role: roleOf(a),
      active: !!a.active,
      lastLogin: a.last_login,
      createdAt: a.created_at,
    }));
}

// The owner can add attendants and coaches; the owner account itself keeps its role.
export async function saveStaff(user: OpsUser, req: any) {
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const all: any[] = await t`SELECT * FROM ops_staff`;
    const name = str(req.name);
    const username = str(req.username);
    const role = str(req.role);
    const password = String(req.password || "");
    const taken = (n: string) =>
      all.some(
        (a) =>
          String(a.id) !== str(req.id) &&
          [str(a.name), str(a.username)].some((x) => x && x.toLowerCase() === n.toLowerCase()),
      );
    if (role && ["attendant", "coach"].indexOf(role) === -1) throw new OpsError("Please choose Attendant or Coach.");
    if (username && !/^[A-Za-z0-9._-]{3,30}$/.test(username)) {
      throw new OpsError("Username must be 3-30 letters or numbers, without spaces.");
    }
    if (username && taken(username)) throw new OpsError(`The username "${username}" is already used.`);

    if (!str(req.id)) {
      if (!name) throw new OpsError("Please enter a name.");
      if (taken(name)) throw new OpsError(`Someone is already called "${name}". Add a last name or initial.`);
      if (password.length < 4) throw new OpsError("Password must be at least 4 characters.");
      const id = id_("ATT");
      const r = role || "attendant";
      await t`
        INSERT INTO ops_staff (id, name, username, phone, password_hash, role, active, created_at)
        VALUES (${id}, ${name}, ${username}, '', ${hashPassword(password)}, ${r}, TRUE, now())
      `;
      await audit(
        t,
        user,
        "STAFF_ADDED",
        "Staff",
        id,
        `Added ${r === "coach" ? "coach " : "staff "}${name}${username ? ` (username ${username})` : ""}`,
      );
      return { name };
    }

    const a = all.find((x) => String(x.id) === str(req.id));
    if (!a) throw new OpsError("Staff member not found.");
    const changes: string[] = [];
    let nextName = str(a.name);
    let nextUsername = str(a.username);
    let nextRole = roleOf(a);
    let nextActive = !!a.active;
    let nextHash = str(a.password_hash);

    if (name && name !== str(a.name)) {
      if (taken(name)) throw new OpsError(`Someone is already called "${name}".`);
      changes.push(`name ${a.name} → ${name}`);
      nextName = name;
    }
    if (req.username !== undefined && username !== str(a.username)) {
      changes.push(`username ${str(a.username) || "none"} → ${username || "none"}`);
      nextUsername = username;
    }
    if (role && role !== roleOf(a)) {
      if (roleOf(a) === "owner") throw new OpsError("The owner account's role cannot be changed.");
      changes.push(`role ${roleOf(a)} → ${role}`);
      nextRole = role as Role;
    }
    if (password) {
      if (password.length < 4) throw new OpsError("Password must be at least 4 characters.");
      nextHash = hashPassword(password);
      changes.push("password reset");
    }
    if (req.active !== undefined && !!req.active !== !!a.active) {
      if (!req.active && String(a.id) === user.id) throw new OpsError("You cannot deactivate your own account.");
      nextActive = !!req.active;
      changes.push(req.active ? "reactivated" : "deactivated");
    }
    if (!changes.length) throw new OpsError("Nothing was changed.");

    await t`
      UPDATE ops_staff
      SET name = ${nextName}, username = ${nextUsername}, role = ${nextRole}, active = ${nextActive},
          password_hash = ${nextHash}
      WHERE id = ${a.id}
    `;
    if (String(a.id) !== user.id) {
      await t`DELETE FROM ops_sessions WHERE staff_id = ${a.id}`;
    }
    await audit(t, user, "STAFF_UPDATED", "Staff", String(a.id), `Staff ${nextName}: ${changes.join(", ")}`);
    return { name: nextName };
  });
}
