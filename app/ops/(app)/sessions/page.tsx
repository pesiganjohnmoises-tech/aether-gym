import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill, Stat } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { activeCoaching, listCoachingSessions } from "@/lib/ops/coaching";
import { getConfig } from "@/lib/ops/core";
import { todayManila } from "@/lib/ops/dates";
import { first, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import { addCoachingSessionAction, completeCoachingSessionAction } from "@/lib/ops/actions";

export const instant = false;

export default async function SessionsPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const today = todayManila();
  const from = first(sp.from) || today;
  const to = first(sp.to) || today;
  const coach = first(sp.coach);
  const status = first(sp.status).toUpperCase();

  const [data, active, cfg] = await Promise.all([
    listCoachingSessions({ from, to, coach, status }),
    activeCoaching(),
    getConfig(),
  ]);

  const params = new URLSearchParams();
  if (first(sp.from)) params.set("from", from);
  if (first(sp.to)) params.set("to", to);
  if (coach) params.set("coach", coach);
  if (status) params.set("status", status);
  const returnPath = `/ops/sessions${params.toString() ? `?${params.toString()}` : ""}`;
  const coachOptions = Array.from(new Set([...data.coaches, ...cfg.coachList]));

  return (
    <OpsShell user={user} active="sessions" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Coaching Sessions</h1>
          <p className="ops-sub">
            {data.range.label} · {data.totals.total} sessions · {data.totals.completed} completed · {data.totals.pending} pending
          </p>
        </div>
      </div>

      <div className="ops-grid mb-3">
        <Stat label="Total" value={data.totals.total} />
        <Stat label="Completed" value={data.totals.completed} />
        <Stat label="Pending" value={data.totals.pending} />
      </div>

      <form method="get" action="/ops/sessions" className="ops-card mb-3">
        <div className="ops-form-row">
          <label className="ops-field">
            <span className="ops-label">From</span>
            <input className="ops-input" type="date" name="from" defaultValue={from} />
          </label>
          <label className="ops-field">
            <span className="ops-label">To</span>
            <input className="ops-input" type="date" name="to" defaultValue={to} />
          </label>
          <label className="ops-field">
            <span className="ops-label">Coach</span>
            <select className="ops-select" name="coach" defaultValue={coach}>
              <option value="">All coaches</option>
              {coachOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="ops-field">
            <span className="ops-label">Status</span>
            <select className="ops-select" name="status" defaultValue={status}>
              <option value="">All</option>
              <option value="COMPLETED">Completed</option>
              <option value="PENDING">Pending</option>
            </select>
          </label>
          <div className="ops-field flex items-end">
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block">
              Filter
            </button>
          </div>
        </div>
      </form>

      <details className="ops-card ops-details mb-3">
        <summary>Record coaching session</summary>
        <form action={addCoachingSessionAction} className="ops-details-body">
          <input type="hidden" name="_return" value={returnPath} />
          <div className="ops-form-row">
            <label className="ops-field">
              <span className="ops-label">Client package</span>
              <select className="ops-select" name="packageId" required>
                <option value="">Choose active package…</option>
                {active.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.client} — {c.packageName} ({c.remaining} left)
                  </option>
                ))}
              </select>
            </label>
            <label className="ops-field">
              <span className="ops-label">Coach</span>
              <select className="ops-select" name="coach" required defaultValue={coachOptions[0] || ""}>
                {coachOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="ops-field">
              <span className="ops-label">Date</span>
              <input className="ops-input" type="date" name="date" defaultValue={today} />
            </label>
            <label className="ops-field">
              <span className="ops-label">Status</span>
              <select className="ops-select" name="status" defaultValue="COMPLETED">
                <option value="COMPLETED">Completed (deduct 1 session)</option>
                <option value="PENDING">Pending</option>
              </select>
            </label>
            <label className="ops-field">
              <span className="ops-label">Notes</span>
              <input className="ops-input" name="notes" />
            </label>
          </div>
          <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3" disabled={!active.length}>
            Record session
          </button>
          {!active.length ? <Empty>No active coaching packages with sessions left.</Empty> : null}
        </form>
      </details>

      <div className="ops-card">
        <div className="ops-card-title">
          <h2>Sessions</h2>
          <Link href="/ops/sessions" className="ops-btn ops-btn-sm">
            Today
          </Link>
        </div>
        {data.sessions.length ? (
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Client</th>
                  <th>Package</th>
                  <th>Coach</th>
                  <th className="ops-num">Used</th>
                  <th className="ops-num">Left</th>
                  <th>Status</th>
                  <th>Recorded by</th>
                  <th>Notes</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.sessions.map((s) => (
                  <tr key={s.id}>
                    <td className="ops-nowrap">
                      {shortDate(s.date)} {s.time}
                    </td>
                    <td>{s.client}</td>
                    <td>{s.packageName || "—"}</td>
                    <td>{s.coach || "—"}</td>
                    <td className="ops-num">
                      {s.usedAfter !== null ? `${s.usedAfter}${s.total ? ` of ${s.total}` : ""}` : "—"}
                    </td>
                    <td className="ops-num">
                      <b>{s.remainingAfter !== null ? s.remainingAfter : s.remaining}</b>
                    </td>
                    <td>
                      <Pill tone={s.status === "PENDING" ? "warn" : "ok"}>
                        {s.status === "PENDING" ? "PENDING" : "DONE"}
                      </Pill>
                    </td>
                    <td>{s.staff || "—"}</td>
                    <td>{s.notes || "—"}</td>
                    <td className="ops-num">
                      <div className="ops-actions justify-end">
                        {s.status === "PENDING" ? (
                          <form action={completeCoachingSessionAction}>
                            <input type="hidden" name="_return" value={returnPath} />
                            <input type="hidden" name="sessionId" value={s.id} />
                            <button type="submit" className="ops-btn ops-btn-sm ops-btn-primary">
                              Complete
                            </button>
                          </form>
                        ) : null}
                        {s.packageId ? (
                          <Link href={`/ops/coaching?package=${encodeURIComponent(s.packageId)}`} className="ops-btn ops-btn-sm">
                            Open
                          </Link>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No coaching sessions in this range.</Empty>
        )}
      </div>
    </OpsShell>
  );
}
