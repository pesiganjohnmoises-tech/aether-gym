// Clears coaching records. Dry-run by default; pass --confirm to delete.
// Default deletes all coaching sessions and packages; --sessions-only leaves
// packages in place.
//
// Usage:
//   node --env-file=.env.local scripts/clear-coaching.mjs
//   node --env-file=.env.local scripts/clear-coaching.mjs --confirm
//   node --env-file=.env.local scripts/clear-coaching.mjs --sessions-only --confirm
import postgres from "postgres";

const args = process.argv.slice(2);
const confirm = args.includes("--confirm");
const sessionsOnly = args.includes("--sessions-only");
const reasonArg = args.find((a) => a.startsWith("--reason="));
const reason = reasonArg
  ? reasonArg.slice("--reason=".length)
  : sessionsOnly
    ? "Delete all coaching sessions"
    : "Delete all coaching records";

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
    const sessions = await tx`SELECT id FROM ops_coaching_sessions ORDER BY id FOR UPDATE`;
    const packages = sessionsOnly
      ? []
      : await tx`SELECT * FROM ops_coaching_packages ORDER BY date, id FOR UPDATE`;
    if (!confirm || (sessions.length === 0 && packages.length === 0)) {
      return { sessions, packages, deletedSessions: 0, deletedPackages: 0 };
    }

    let deletedSessions = 0;
    let deletedPackages = 0;
    if (sessions.length) {
      const deleted = await tx`DELETE FROM ops_coaching_sessions RETURNING id`;
      deletedSessions = deleted.length;
    }
    if (!sessionsOnly && packages.length) {
      const deleted = await tx`DELETE FROM ops_coaching_packages RETURNING id`;
      deletedPackages = deleted.length;
    }
    const packageList = packages.map((p) => ({
      id: p.id,
      client: p.client_name,
      packageName: p.package_name,
      status: p.status,
      remaining: Math.max(0, Number(p.sessions_total) - Number(p.sessions_used)),
    }));
    const summary = sessionsOnly
      ? `Deleted ${deletedSessions} coaching session(s)`
      : `Deleted ${deletedPackages} coaching package(s) and ${deletedSessions} coaching session(s)`;
    await tx`
      INSERT INTO ops_audit_log (created_at, action, entity_type, entity_id, details, notes, user_name)
      VALUES (now(), ${sessionsOnly ? "COACHING_SESSIONS_CLEARED" : "COACHING_CLEARED"},
        'Coaching', ${sessionsOnly ? "sessions" : "all"},
        ${tx.json({ summary, sessions: deletedSessions, packages: deletedPackages, packageList, sessionsOnly })},
        ${reason}, 'CLI cleanup')
    `;
    return { sessions, packages, deletedSessions, deletedPackages };
  });

  console.log(`${confirm ? "CLEAR" : "DRY RUN"} — coaching ${sessionsOnly ? "sessions" : "sessions + packages"}`);
  console.log(`Sessions: ${result.sessions.length} · Packages: ${result.packages.length}`);
  for (const p of result.packages) {
    const remaining = Math.max(0, Number(p.sessions_total) - Number(p.sessions_used));
    console.log(
      `- ${p.id} · ${p.client_name} · ${p.package_name || "no package"} · ${p.status} · ${p.sessions_used}/${p.sessions_total} used (${remaining} left)`,
    );
  }
  if (confirm) {
    console.log(`Deleted ${result.deletedSessions} session(s) and ${result.deletedPackages} package(s).`);
  } else if (result.sessions.length || result.packages.length) {
    console.log("Dry run only: nothing deleted. Re-run with --confirm to delete.");
  } else {
    console.log("Nothing to delete.");
  }
} finally {
  await sql.end();
}
