import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { coachingDetail, coachingMember, listCoaching } from "@/lib/ops/coaching";
import { listMemberViews } from "@/lib/ops/members";
import { todayManila } from "@/lib/ops/dates";
import { first, peso, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import {
  addCoachingPackageAction,
  coachingPaymentAction,
  updateCoachingPackageAction,
} from "@/lib/ops/actions";
import type { CoachingView } from "@/lib/ops/types";

export const instant = false;

const STATUS_FILTERS = [
  { id: "", label: "All" },
  { id: "ACTIVE", label: "Active" },
  { id: "BALANCE", label: "Balance" },
  { id: "DONE", label: "Done" },
  { id: "EXPIRED", label: "Expired" },
];

function statusTone(status: string) {
  if (status === "ACTIVE") return "ok" as const;
  if (status === "EXPIRED") return "err" as const;
  return "muted" as const;
}

export default async function CoachingPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const status = first(sp.status).toUpperCase();
  const packageId = first(sp.package);
  const memberId = first(sp.member);
  const today = todayManila();

  const [data, members] = await Promise.all([listCoaching({ status }), listMemberViews()]);
  const sortedMembers = members.slice().sort((a, b) => a.name.localeCompare(b.name));

  let detail: (CoachingView & {
    staff: string;
    sessions: { date: string; time: string; coach: string; staff: string; notes: string; status: string; packageName: string }[];
    payments: { date: string; time: string; amount: number; method: string; item: string; staff: string; notes: string; packageName: string }[];
    notes: string;
    coaches: string[];
    payMethods: string[];
  }) | null = null;
  let detailError = "";
  if (packageId) {
    try {
      detail = await coachingDetail(packageId);
    } catch {
      detailError = "Coaching package not found.";
    }
  }

  let memberView: Awaited<ReturnType<typeof coachingMember>> | null = null;
  let memberError = "";
  if (memberId) {
    try {
      memberView = await coachingMember(memberId);
    } catch {
      memberError = "No coaching packages found for this member.";
    }
  }

  const basePath = `/ops/coaching${status ? `?status=${encodeURIComponent(status)}` : ""}`;
  const withQuery = (params: Record<string, string>) => {
    const p = new URLSearchParams();
    if (status) p.set("status", status);
    for (const [k, v] of Object.entries(params)) if (v) p.set(k, v);
    const s = p.toString();
    return `/ops/coaching${s ? `?${s}` : ""}`;
  };
  const returnPath = packageId ? withQuery({ package: packageId }) : basePath;
  const coachOptions = detail ? Array.from(new Set([...detail.coaches, detail.coach].filter(Boolean))) : data.coaches;

  return (
    <OpsShell user={user} active="coaching" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Coaching</h1>
          <p className="ops-sub">{data.packages.length} packages shown · balances updated live</p>
        </div>
      </div>

      <div className="ops-tabs">
        {STATUS_FILTERS.map((f) => (
          <Link
            key={f.id}
            href={f.id ? `/ops/coaching?status=${f.id}` : "/ops/coaching"}
            aria-current={(status || "") === f.id ? "page" : undefined}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {error === "" && detailError ? <p className="ops-notice ops-notice-err">{detailError}</p> : null}
      {error === "" && memberError ? <p className="ops-notice ops-notice-err">{memberError}</p> : null}

      {detail ? (
        <div className="ops-card mb-3">
          <div className="ops-card-title">
            <h2>
              {detail.client} · {detail.packageName}
            </h2>
            <Link href={basePath} className="ops-btn ops-btn-sm">
              Close
            </Link>
          </div>
          <div className="ops-grid">
            <div className="ops-kv">
              <span>Status</span>
              <b>
                <Pill tone={statusTone(detail.status)}>{detail.status}</Pill>
              </b>
            </div>
            <div className="ops-kv">
              <span>Sessions</span>
              <b>
                {detail.used}/{detail.total} used · {detail.remaining} left
              </b>
            </div>
            <div className="ops-kv">
              <span>Price</span>
              <b>{peso(detail.price)}</b>
            </div>
            <div className="ops-kv">
              <span>Paid</span>
              <b>{peso(detail.paid)}</b>
            </div>
            <div className="ops-kv total">
              <span>Balance</span>
              <b>{peso(detail.balance)}</b>
            </div>
            <div className="ops-kv">
              <span>Purchased</span>
              <b>
                {shortDate(detail.date)} {detail.time}
              </b>
            </div>
            <div className="ops-kv">
              <span>Expiry</span>
              <b>{detail.expiry ? shortDate(detail.expiry) : "none"}</b>
            </div>
            <div className="ops-kv">
              <span>Coach</span>
              <b>{detail.coach || "—"}</b>
            </div>
            <div className="ops-kv">
              <span>Recorded by</span>
              <b>{detail.staff || "—"}</b>
            </div>
          </div>
          {detail.notes ? <p className="ops-muted mt-2">Notes: {detail.notes}</p> : null}

          {detail.balance > 0 ? (
            <form action={coachingPaymentAction} className="ops-subsection">
              <p className="ops-label">Record balance payment</p>
              <input type="hidden" name="_return" value={returnPath} />
              <input type="hidden" name="packageId" value={detail.id} />
              <div className="ops-form-row">
                <label className="ops-field">
                  <span className="ops-label">Amount</span>
                  <input
                    className="ops-input"
                    type="number"
                    name="amount"
                    min="0.01"
                    max={detail.balance}
                    step="0.01"
                    required
                    inputMode="decimal"
                  />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Method</span>
                  <select className="ops-select" name="method" required>
                    {detail.payMethods.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="ops-field">
                  <span className="ops-label">Notes</span>
                  <input className="ops-input" name="notes" />
                </label>
              </div>
              <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
                Record payment
              </button>
            </form>
          ) : null}

          <details className="ops-details ops-subsection">
            <summary>Edit package</summary>
            <form action={updateCoachingPackageAction} className="ops-details-body">
              <input type="hidden" name="_return" value={returnPath} />
              <input type="hidden" name="packageId" value={detail.id} />
              <div className="ops-form-row">
                <label className="ops-field">
                  <span className="ops-label">Package name</span>
                  <input className="ops-input" name="packageName" defaultValue={detail.packageName} required />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Total sessions</span>
                  <input className="ops-input" type="number" name="total" min="1" max="500" defaultValue={detail.total} required />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Sessions used</span>
                  <input className="ops-input" type="number" name="used" min="0" max="500" defaultValue={detail.used} required />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Price</span>
                  <input className="ops-input" type="number" name="price" min="0" step="0.01" defaultValue={detail.price} required />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Coach</span>
                  <select className="ops-select" name="coach" defaultValue={detail.coach}>
                    {coachOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="ops-field">
                  <span className="ops-label">Expiry date</span>
                  <input className="ops-input" type="date" name="expiryDate" defaultValue={detail.expiry} />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Notes</span>
                  <input className="ops-input" name="notes" defaultValue={detail.notes} />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Reason for change</span>
                  <input className="ops-input" name="reason" required />
                </label>
              </div>
              <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
                Save package changes
              </button>
            </form>
          </details>

          <div className="ops-subsection">
            <p className="ops-label">Sessions ({detail.sessions.length})</p>
            {detail.sessions.length ? (
              <div className="ops-list">
                {detail.sessions.map((s, i) => (
                  <div className="ops-item" key={i}>
                    <div className="ops-item-main">
                      <b>
                        {shortDate(s.date)} {s.time}
                      </b>
                      <small>
                        {s.coach || "—"} · recorded by {s.staff || "—"}
                        {s.notes ? ` · ${s.notes}` : ""}
                      </small>
                    </div>
                    <Pill tone={s.status === "PENDING" ? "warn" : "ok"}>{s.status}</Pill>
                  </div>
                ))}
              </div>
            ) : (
              <Empty>No coaching sessions yet.</Empty>
            )}
          </div>

          <div className="ops-subsection">
            <p className="ops-label">Payments ({detail.payments.length})</p>
            {detail.payments.length ? (
              <div className="ops-list">
                {detail.payments.map((p, i) => (
                  <div className="ops-item" key={i}>
                    <div className="ops-item-main">
                      <b>
                        {shortDate(p.date)} {p.time} · {p.item}
                      </b>
                      <small>
                        {p.method} · recorded by {p.staff || "—"}
                        {p.notes ? ` · ${p.notes}` : ""}
                      </small>
                    </div>
                    <b>{peso(p.amount)}</b>
                  </div>
                ))}
              </div>
            ) : (
              <Empty>No payments recorded for this package.</Empty>
            )}
          </div>
        </div>
      ) : null}

      {memberView ? (
        <div className="ops-card mb-3">
          <div className="ops-card-title">
            <h2>Member history · {memberView.member}</h2>
            <Link href={basePath} className="ops-btn ops-btn-sm">
              Close
            </Link>
          </div>
          <div className="ops-grid">
            <div className="ops-kv">
              <span>Sessions left</span>
              <b>{memberView.totals.remaining}</b>
            </div>
            <div className="ops-kv">
              <span>Total price</span>
              <b>{peso(memberView.totals.price)}</b>
            </div>
            <div className="ops-kv">
              <span>Paid</span>
              <b>{peso(memberView.totals.paid)}</b>
            </div>
            <div className="ops-kv total">
              <span>Balance</span>
              <b>{peso(memberView.totals.balance)}</b>
            </div>
          </div>
          <p className="ops-label mt-3">Packages ({memberView.packages.length})</p>
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Package</th>
                  <th className="ops-num">Used</th>
                  <th className="ops-num">Price</th>
                  <th className="ops-num">Paid</th>
                  <th className="ops-num">Balance</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {memberView.packages.map((p) => (
                  <tr key={p.id}>
                    <td className="ops-nowrap">{shortDate(p.date)}</td>
                    <td>{p.packageName}</td>
                    <td className="ops-num">
                      {p.used}/{p.total}
                    </td>
                    <td className="ops-num">{peso(p.price)}</td>
                    <td className="ops-num">{peso(p.paid)}</td>
                    <td className="ops-num">{peso(p.balance)}</td>
                    <td>
                      <Pill tone={statusTone(p.status)}>{p.status}</Pill>
                    </td>
                    <td className="ops-num">
                      <Link href={withQuery({ package: p.id })} className="ops-btn ops-btn-sm">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="ops-label mt-3">Sessions ({memberView.sessions.length})</p>
          {memberView.sessions.length ? (
            <div className="ops-list">
              {memberView.sessions.map((s, i) => (
                <div className="ops-item" key={i}>
                  <div className="ops-item-main">
                    <b>
                      {shortDate(s.date)} {s.time} · {s.packageName}
                    </b>
                    <small>
                      {s.coach || "—"} · {s.notes || ""}
                    </small>
                  </div>
                  <Pill tone={s.status === "PENDING" ? "warn" : "ok"}>{s.status}</Pill>
                </div>
              ))}
            </div>
          ) : (
            <Empty>No sessions yet.</Empty>
          )}
          <p className="ops-label mt-3">Payments ({memberView.payments.length})</p>
          {memberView.payments.length ? (
            <div className="ops-list">
              {memberView.payments.map((p, i) => (
                <div className="ops-item" key={i}>
                  <div className="ops-item-main">
                    <b>
                      {shortDate(p.date)} {p.time} · {p.item}
                    </b>
                    <small>
                      {p.packageName} · {p.method} · {p.staff || "—"}
                    </small>
                  </div>
                  <b>{peso(p.amount)}</b>
                </div>
              ))}
            </div>
          ) : (
            <Empty>No payments yet.</Empty>
          )}
        </div>
      ) : null}

      <div className="ops-grid-2">
        <div className="ops-card">
          <div className="ops-card-title">
            <h2>Balances</h2>
            <span className="ops-muted">{data.balances.length} clients</span>
          </div>
          {data.balances.length ? (
            <div className="ops-list">
              {data.balances.map((b) => (
                <div className="ops-item" key={b.memberId || b.member}>
                  <div className="ops-item-main">
                    <b>
                      {b.member}{" "}
                      {b.balance > 0 ? <Pill tone="warn">balance {peso(b.balance)}</Pill> : null}
                    </b>
                    <small>
                      {b.remaining} sessions left of {b.total} · {b.packages} active package
                      {b.packages === 1 ? "" : "s"}
                    </small>
                  </div>
                  {b.memberId ? (
                    <Link href={withQuery({ member: b.memberId })} className="ops-btn ops-btn-sm">
                      History
                    </Link>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <Empty>No active packages or balances.</Empty>
          )}
        </div>

        <details className="ops-card ops-details">
          <summary>Add coaching package</summary>
          <form action={addCoachingPackageAction} className="ops-details-body">
            <input type="hidden" name="_return" value={basePath} />
            <div className="ops-form-row">
              <label className="ops-field">
                <span className="ops-label">Member</span>
                <select className="ops-select" name="memberId" required>
                  <option value="">Choose member…</option>
                  {sortedMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} · {m.phone}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ops-field">
                <span className="ops-label">Package name</span>
                <input className="ops-input" name="packageName" placeholder="e.g. 8 sessions" />
              </label>
              <label className="ops-field">
                <span className="ops-label">Sessions</span>
                <input className="ops-input" type="number" name="sessions" min="1" max="500" defaultValue="8" required />
              </label>
              <label className="ops-field">
                <span className="ops-label">Total price</span>
                <input className="ops-input" type="number" name="price" min="0" step="0.01" required inputMode="decimal" />
              </label>
              <label className="ops-field">
                <span className="ops-label">Paid now</span>
                <input className="ops-input" type="number" name="paid" min="0" step="0.01" defaultValue="0" inputMode="decimal" />
              </label>
              <label className="ops-field">
                <span className="ops-label">Payment method</span>
                <select className="ops-select" name="method" defaultValue="Cash">
                  {data.payMethods.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                  <option value="none">None (already paid)</option>
                </select>
              </label>
              <label className="ops-field">
                <span className="ops-label">Purchase date</span>
                <input className="ops-input" type="date" name="date" defaultValue={today} />
              </label>
              <label className="ops-field">
                <span className="ops-label">Expiry (optional)</span>
                <input className="ops-input" type="date" name="expiryDate" />
              </label>
              <label className="ops-field">
                <span className="ops-label">Coach (optional)</span>
                <select className="ops-select" name="coach" defaultValue="">
                  <option value="">Unassigned</option>
                  {data.coaches.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ops-field">
                <span className="ops-label">Notes</span>
                <input className="ops-input" name="notes" />
              </label>
            </div>
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
              Add package
            </button>
          </form>
        </details>
      </div>

      <div className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>Coaching packages</h2>
          <span className="ops-muted">{data.packages.length} shown</span>
        </div>
        {data.packages.length ? (
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Client</th>
                  <th>Package</th>
                  <th className="ops-num">Used</th>
                  <th className="ops-num">Left</th>
                  <th className="ops-num">Price</th>
                  <th className="ops-num">Paid</th>
                  <th className="ops-num">Balance</th>
                  <th>Expiry</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.packages.map((p) => (
                  <tr key={p.id}>
                    <td className="ops-nowrap">{shortDate(p.date)}</td>
                    <td>{p.client}</td>
                    <td>
                      {p.packageName}
                      {p.coach ? <div className="ops-muted">Coach {p.coach}</div> : null}
                    </td>
                    <td className="ops-num">
                      {p.used}/{p.total}
                    </td>
                    <td className="ops-num">{p.remaining}</td>
                    <td className="ops-num">{peso(p.price)}</td>
                    <td className="ops-num">{peso(p.paid)}</td>
                    <td className="ops-num">{p.balance > 0 ? <Pill tone="warn">{peso(p.balance)}</Pill> : "—"}</td>
                    <td className="ops-nowrap">{p.expiry ? shortDate(p.expiry) : "—"}</td>
                    <td>
                      <Pill tone={statusTone(p.status)}>{p.status}</Pill>
                    </td>
                    <td className="ops-num">
                      <div className="ops-actions justify-end">
                        <Link href={withQuery({ package: p.id })} className="ops-btn ops-btn-sm">
                          Open
                        </Link>
                        {p.memberId ? (
                          <Link href={withQuery({ member: p.memberId })} className="ops-btn ops-btn-sm">
                            History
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
          <Empty>No coaching packages match.</Empty>
        )}
      </div>
    </OpsShell>
  );
}
