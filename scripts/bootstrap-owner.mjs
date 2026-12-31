// Creates the first owner account for a fresh /ops database (e.g. a new Neon
// branch or preview environment). Refuses to run if any staff account exists.
//
// Usage:
//   node --env-file=.env.local scripts/bootstrap-owner.mjs [name] [username] [password]
//   (password can also come from OPS_OWNER_PASSWORD; min 4 characters)
import postgres from "postgres";
import { randomBytes, scryptSync } from "node:crypto";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set (run with --env-file=.env.local).");
  process.exit(1);
}
const sql = postgres(url, {
  ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require",
  max: 1,
});

const [nameArg, usernameArg, passwordArg] = process.argv.slice(2);
const name = (nameArg || process.env.OPS_OWNER_NAME || "Owner").trim();
const username = (usernameArg || process.env.OPS_OWNER_USERNAME || "owner").trim().toLowerCase();
const password = passwordArg || process.env.OPS_OWNER_PASSWORD || "";
if (!/^[A-Za-z0-9._-]{3,30}$/.test(username)) {
  console.error("Username must be 3-30 letters, numbers, dots, underscores or dashes.");
  process.exit(1);
}
if (password.length < 4) {
  console.error("Set a password of at least 4 characters (3rd argument or OPS_OWNER_PASSWORD).");
  process.exit(1);
}

const [existing] = await sql`SELECT count(*)::int AS n FROM ops_staff`;
if (existing.n > 0) {
  console.error(`ops_staff already has ${existing.n} account(s); bootstrap only runs on an empty database.`);
  await sql.end();
  process.exit(1);
}

const salt = randomBytes(16).toString("hex");
const hash = `scrypt$${salt}$${scryptSync(password, salt, 32).toString("hex")}`;
const id = `ATT-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

await sql`
  INSERT INTO ops_staff (id, name, phone, username, password_hash, role, active, created_at)
  VALUES (${id}, ${name}, '', ${username}, ${hash}, 'owner', TRUE, now())
`;
console.log(`Owner account created. Log in at /ops/login with username "${username}".`);
console.log("Change the password from /ops/staff after your first login.");

await sql.end();
