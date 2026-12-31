import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { coachHome, coachMember } from "@/lib/ops/coaching";
import { getConfig } from "@/lib/ops/core";
import { todayManila } from "@/lib/ops/dates";
import { first, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import { addCoachingSessionAction, completeCoachingSessionAction } from "@/lib/ops/actions";

export const instant = false;

export default async function CoachPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner", "coach");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const selected = first(sp.member);
  const q = first(sp.q).trim();
  const qLower = q.toLowerCase();

  const home = await coachHome();
  const cfg = await getConfig();
  const today = todayManila();
  const members = qLower ? home.members.filter((m) => m.member.toLowerCase().includes(qLower)) : home.members;
  const isCoach = user.role === "coach";
  let detail: Awaited<ReturnType<typeof coachMember>> | null = null;
  let detailError = "";
  if (selected) {
    try {
      detail = await coachMember(selected);
    } catch {
      detailError = "No coaching packages found for this member.";
    }
  }
  const isOwner = user.role === "owner";

  return (
    <OpsShell user={user} active="coach" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Coaching</h1>
          <p className="ops-sub">
            {home.members.length} clients with sessions · {today}
          </p>
        </div>
      </div>

      <div className="ops-card">
        <div className="ops-card-title">
          <h2>Record coaching session</h2>
        </div>
        {home.members.length ? (
          <form action={addCoachingSessionAction}>
            <input type="hidden" name="_return" value="/ops/coach" />
            <div className="ops-form-row">
              <label className="ops-field">
                <span className="ops-label">Client</span>
                <select className="ops-select" name="memberId" required defaultValue={selected || ""}>
                  <option value="">Choose client…</option>
                  {home.members.map((m) => (
                    <option key={m.memberId || m.member} value={m.memberId}>
                      {m.member} ({m.remaining} left)
                    </option>
                  ))}
                </select>
              </label>
              {isOwner ? (
                <>
                  <label className="ops-field">
                    <span className="ops-label">Coach</span>
                    <select className="ops-select" name="coach" required defaultValue={cfg.coachList[0] || ""}>
                      {cfg.coachList.map((c) => (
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
                </>
              ) : null}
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
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
              Record session
            </button>
          </form>
        ) : (
          <Empty>No clients with active coaching sessions.</Empty>
        )}
      </div>

      <div className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>Today &amp; pending sessions</h2>
          <span className="ops-muted">{home.today.length}</span>
        </div>
        {home.today.length ? (
          <div className="ops-list">
            {home.today.map((s) => (
              <div className="ops-item" key={s.id}>
                <div className="ops-item-main">
                  <b>
                    {s.client} · {s.packageName || "coaching"}
                  </b>
                  <small>
                    {shortDate(s.date)} {s.time} · {s.coach || "—"} · {s.status === "PENDING" ? "Pending" : "Completed"}
                    {s.notes ? ` · ${s.notes}` : ""}
                  </small>
                </div>
                <div className="ops-actions">
                  <Pill tone={s.status === "PENDING" ? "warn" : "ok"}>{s.status}</Pill>
                  {s.status === "PENDING" ? (
                    <form action={completeCoachingSessionAction}>
                      <input type="hidden" name="_return" value="/ops/coach" />
                      <input type="hidden" name="sessionId" value={s.id} />
                      <button type="submit" className="ops-btn ops-btn-sm ops-btn-primary">
                        Complete
                      </button>
                    </form>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty>No sessions today or pending.</Empty>
        )}
      </div>

      <div className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>Clients with sessions left</h2>
          <span className="ops-muted">{home.members.reduce((s, m) => s + m.remaining, 0)} sessions total</span>
        </div>
        <form method="get" action="/ops/coach" className="ops-inline mb-3">
          <label className="ops-field">
            <span className="ops-label">Search member</span>
            <input className="ops-input" type="search" name="q" defaultValue={q} placeholder="Search member" autoComplete="off" />
          </label>
          <button type="submit" className="ops-btn">
            Search
          </button>
          {q ? (
            <Link href="/ops/coach" className="ops-btn">
              Clear
            </Link>
          ) : null}
        </form>
        {members.length ? (
          <div className="ops-list">
            {members.map((m) => (
              <div className="ops-item" key={m.memberId || m.member}>
                <div className="ops-item-main">
                  <b>
                    {m.member} <Pill tone="gold">{m.remaining} left</Pill>{" "}
                    {m.balanceDue ? <Pill tone="warn">balance due</Pill> : null}
                  </b>
                  <small>
                    {m.remaining} of {m.total} sessions remaining{m.lastUsed ? ` · last used ${m.lastUsed}` : ""}
                  </small>
                </div>
                <div className="ops-actions">
                  {m.memberId ? (
                    <Link href={`/ops/coach?member=${encodeURIComponent(m.memberId)}`} className="ops-btn ops-btn-sm">
                      View
                    </Link>
                  ) : null}
                  {isCoach ? (
                    <form action={addCoachingSessionAction}>
                      <input type="hidden" name="_return" value="/ops/coach" />
                      <input type="hidden" name="memberId" value={m.memberId} />
                      <input type="hidden" name="status" value="COMPLETED" />
                      <button type="submit" className="ops-btn ops-btn-sm ops-btn-primary">
                        Use session
                      </button>
                    </form>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty>{q ? "No member found." : "No clients with active packages."}</Empty>
        )}
      </div>

      {detail ? (
        <div className="ops-card mt-3">
          <div className="ops-card-title">
            <h2>
              {detail.member} · {detail.remaining} sessions left
            </h2>
            <div className="ops-actions">
              {isCoach && detail.memberId && detail.remaining > 0 ? (
                <form action={addCoachingSessionAction}>
                  <input type="hidden" name="_return" value={`/ops/coach?member=${encodeURIComponent(detail.memberId)}`} />
                  <input type="hidden" name="memberId" value={detail.memberId} />
                  <input type="hidden" name="status" value="COMPLETED" />
                  <button type="submit" className="ops-btn ops-btn-sm ops-btn-primary">
                    Use session
                  </button>
                </form>
              ) : null}
              <Link href="/ops/coach" className="ops-btn ops-btn-sm">
                Close
              </Link>
            </div>
          </div>
          {detail.balanceDue ? <p className="ops-muted mb-2">Balance due on account — see the owner.</p> : null}
          <p className="ops-label">Packages</p>
          <div className="ops-list">
            {detail.packages.map((p) => (
              <div className="ops-item" key={p.id}>
                <div className="ops-item-main">
                  <b>{p.packageName}</b>
                  <small>
                    Bought {shortDate(p.date)} · {p.used}/{p.total} used · coach {p.coach || "—"}
                    {p.expiry ? ` · expires ${shortDate(p.expiry)}` : ""} · {p.paid ? "paid" : "balance due"}
                  </small>
                </div>
                <Pill tone={p.status === "ACTIVE" ? "ok" : p.status === "EXPIRED" ? "err" : "muted"}>{p.status}</Pill>
              </div>
            ))}
          </div>
          <p className="ops-label mt-3">Sessions</p>
          {detail.sessions.length ? (
            <div className="ops-list">
              {detail.sessions.map((s, i) => (
                <div className="ops-item" key={i}>
                  <div className="ops-item-main">
                    <b>
                      {shortDate(s.date)} {s.time}
                    </b>
                    <small>
                      {s.coach || "—"} · {s.packageName || "coaching"}
                      {s.notes ? ` · ${s.notes}` : ""}
                    </small>
                  </div>
                  <Pill tone={s.status === "PENDING" ? "warn" : "ok"}>{s.status}</Pill>
                </div>
              ))}
            </div>
          ) : (
            <Empty>No sessions recorded yet.</Empty>
          )}
        </div>
      ) : detailError ? (
        <p className="ops-notice ops-notice-err mt-3">{detailError}</p>
      ) : null}
    </OpsShell>
  );
}
