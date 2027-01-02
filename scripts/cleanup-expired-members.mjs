// Removes active-status members whose membership expiry is more than N days
// before today in Asia/Manila. Dry-run by default; pass --confirm to delete.
//
// Usage:
//   node --env-file=.env.local scripts/cleanup-expired-members.mjs
//   node --env-file=.env.local scripts/cleanup-expired-members.mjs --confirm
//   node --env-file=.env.local scripts/cleanup-expired-members.mjs --days=30 --confirm
import postgres from "postgres";

const args = process.argv.slice(2);
const daysArg = args.find((a) => a.startsWith("--days="));
const days = daysArg ? Number(daysArg.slice("--days=".length)) : 30;
const confirm = args.includes("--confirm");
const reasonArg = args.find((a) => a.startsWith("--reason="));
const reason = reasonArg ? reasonArg.slice("--reason=".length) : `Expired over ${days} days cleanup`;

function isoDate(value) {
  if (!value) return "";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

if (!Number.isInteger(days) || days < 1) {
  console.error("--days must be a whole number of at least 1.");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set (run with --env-file=.env.local).");
  process.exit(1);
}
const sql = postgres(url, {
  ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require",
  max: 1,
});

try {
  const result = await sql.begin(async (tx) => {
    const [clock] = await tx`
      SELECT (now() AT TIME ZONE 'Asia/Manila')::date::text AS today,
             ((now() AT TIME ZONE 'Asia/Manila')::date - ${days}::int)::text AS cutoff
    `;
    const rows = await tx`
      SELECT *, (${clock.today}::date - expiry_date)::int AS days_expired
      FROM ops_members
      WHERE lower(status) = 'active'
        AND expiry_date IS NOT NULL
        AND expiry_date < ${clock.cutoff}::date
      ORDER BY expiry_date, name
      FOR UPDATE
    `;
    if (!confirm || !rows.length) return { clock, rows, deleted: 0 };

    let deleted = 0;
    for (const row of rows) {
      const { days_expired: _daysExpired, ...member } = row;
      await tx`DELETE FROM ops_members WHERE id = ${row.id}`;
      const summary = `Deleted member ${row.name} (${row.plan_name || "no plan"}, expiry ${isoDate(row.expiry_date) || "—"}) · expired cleanup >${days}d`;
      await tx`
        INSERT INTO ops_audit_log (created_at, action, entity_type, entity_id, details, notes, user_name)
        VALUES (now(), 'MEMBER_DELETED', 'Member', ${row.id},
          ${tx.json({ summary, member, cleanup: { days, cutoff: clock.cutoff, today: clock.today } })},
          ${reason}, 'CLI cleanup')
      `;
      deleted++;
    }
    return { clock, rows, deleted };
  });

  console.log(`${confirm ? "CLEANUP" : "DRY RUN"} — expired members (more than ${days} days)`);
  console.log(`Today ${result.clock.today} · delete expiries before ${result.clock.cutoff}`);
  if (!result.rows.length) console.log("No matching members.");
  for (const row of result.rows) {
    console.log(
      `- ${row.id} · ${row.name} · ${row.plan_name || "no plan"} · expired ${isoDate(row.expiry_date)} (${row.days_expired} days ago)`,
    );
  }
  if (confirm) {
    console.log(`Deleted ${result.deleted} member(s) and wrote ${result.deleted} audit entr${result.deleted === 1 ? "y" : "ies"}.`);
  } else if (result.rows.length) {
    console.log(`Dry run only: ${result.rows.length} member(s) would be deleted. Re-run with --confirm to delete.`);
  }
} finally {
  await sql.end();
}
