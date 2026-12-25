// Applies every db/migrations/*.sql file against DATABASE_URL, once.
// Tracks applied migrations in a `schema_migrations` table. Idempotent.
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const here = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(here, "..", "db", "migrations");

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

const sql = postgres(url, {
  ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require",
});

await sql`CREATE TABLE IF NOT EXISTS schema_migrations (
  name TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
)`;

const applied = new Set(
  (await sql`SELECT name FROM schema_migrations`).map((r) => r.name),
);

const files = readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
for (const file of files) {
  if (applied.has(file)) {
    console.log(`= ${file} (already applied)`);
    continue;
  }
  const statement = readFileSync(join(migrationsDir, file), "utf8");
  await sql.unsafe(statement);
  await sql`INSERT INTO schema_migrations (name) VALUES (${file})`;
  console.log(`+ ${file} applied`);
}

console.log("Migrations complete.");
await sql.end();
