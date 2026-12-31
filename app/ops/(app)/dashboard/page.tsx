import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill, Stat, memberStatusTone, stockTone } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { getDashboard } from "@/lib/ops/reports";
import { first, peso, shortDate, type OpsPageProps } from "@/lib/ops/ui";

export const instant = false;

function RevenueCard({
  label,
  t,
}: {
  label: string;
  t: Record<string, number>;
}) {
  return (
    <div className="ops-card">
      <div className="ops-card-title">
        <h2>{label}</h2>
      </div>
      <div className="ops-kv">
        <span>Sales</span>
        <b>{peso(t.sales)}</b>
      </div>
      <div className="ops-kv">
        <span>Cash</span>
        <b>{peso(t.cashSales)}</b>
      </div>
      <div className="ops-kv">
        <span>Non-cash</span>
        <b>{peso(t.nonCashSales)}</b>
      </div>
      <div className="ops-kv">
        <span>Expenses</span>
        <b>{peso(t.expenses)}</b>
      </div>
      <div className="ops-kv total">
        <span>Net</span>
        <b>{peso(t.net)}</b>
      </div>
      <p className="ops-muted mt-2">
        Walk-ins {t.walkIns} · visits {t.memberVisits} · units {t.unitsSold}
      </p>
    </div>
  );
}

export default async function DashboardPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const d = await getDashboard();

  return (
    <OpsShell user={user} active="dashboard" msg={first(sp.msg)} error={first(sp.error)}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Dashboard</h1>
          <p className="ops-sub">
            {d.date} · {d.monthLabel}
          </p>
        </div>
        <div className="ops-actions">
          <Link href="/ops/desk" className="ops-btn ops-btn-sm ops-btn-primary">
            Open desk
          </Link>
          <Link href="/ops/members" className="ops-btn ops-btn-sm">
            Members
          </Link>
          <Link href="/ops/reports" className="ops-btn ops-btn-sm">
            Reports
          </Link>
        </div>
      </div>

      <div className="ops-grid">
        <Stat label="Members active" value={d.members.active} sub={`${d.members.total} total`} />
        <Stat label="Expiring soon" value={d.members.expiringSoon} sub={`in ${d.expiringTotal} needing attention`} />
        <Stat label="Expired" value={d.members.expired} sub="all time" />
        <Stat label="New last 7 days" value={d.newMembersLastWeek} />
        <Stat label="Coaching clients" value={d.coachingBalances.clients} sub={`${d.coachingBalances.sessionsLeft} sessions left`} />
        <Stat label="Coaching balance due" value={peso(d.coachingBalances.balanceDue)} />
        <Stat label="Open shifts" value={d.openShifts.length} sub={d.openShifts.map((s) => s.staff).join(", ") || "none"} />
        <Stat label="Inventory alerts" value={d.inventoryAlerts.length} sub="low / critical / out" />
      </div>

      <div className="ops-grid-2 mt-3">
        <RevenueCard label="Today" t={d.today} />
        <RevenueCard label="This week" t={d.week} />
        <RevenueCard label="This month" t={d.month} />
      </div>

      {d.openShifts.length ? (
        <div className="ops-card mt-3">
          <div className="ops-card-title">
            <h2>Open shifts</h2>
            <Link href="/ops/shifts" className="ops-btn ops-btn-sm">
              All shifts
            </Link>
          </div>
          <div className="ops-list">
            {d.openShifts.map((s) => (
              <div className="ops-item" key={s.id}>
                <div className="ops-item-main">
                  <b>
                    {s.staff} <Pill tone={s.long ? "err" : "warn"}>{s.long ? "LONG SHIFT" : "OPEN"}</Pill>
                  </b>
                  <small>
                    Started {s.start} · {s.hoursOpen}h open · sales {peso(s.sales)} · expected {peso(s.expected)}
                  </small>
                </div>
                <Link href={`/ops/shifts?shift=${encodeURIComponent(s.id)}`} className="ops-btn ops-btn-sm">
                  Open
                </Link>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="ops-grid-2 mt-3">
        <div className="ops-card">
          <div className="ops-card-title">
            <h2>Membership attention</h2>
            <Link href="/ops/members" className="ops-btn ops-btn-sm">
              Members
            </Link>
          </div>
          {d.membershipAttention.length ? (
            <div className="ops-list">
              {d.membershipAttention.slice(0, 12).map((m) => (
                <div className="ops-item" key={m.id}>
                  <div className="ops-item-main">
                    <b>{m.name}</b>
                    <small>
                      {m.phone} · {m.plan || "no plan"} · {shortDate(m.expiry)}
                    </small>
                  </div>
                  <Pill tone={memberStatusTone(m.status)}>
                    {m.days != null ? (m.days < 0 ? `${Math.abs(m.days)}d ago` : `${m.days}d left`) : m.status}
                  </Pill>
                </div>
              ))}
            </div>
          ) : (
            <Empty>No memberships expiring within a week.</Empty>
          )}
        </div>

        <div className="ops-card">
          <div className="ops-card-title">
            <h2>Cash issues</h2>
            <span className="ops-muted">Closed shifts, 7 days</span>
          </div>
          {d.cashIssues.length ? (
            <div className="ops-list">
              {d.cashIssues.map((s) => (
                <div className="ops-item" key={s.id}>
                  <div className="ops-item-main">
                    <b>
                      {s.staff} · {shortDate(s.date)}
                    </b>
                    <small>
                      Expected {peso(s.expected)} · counted {s.actual == null ? "—" : peso(s.actual)}
                    </small>
                  </div>
                  <Pill tone="err">{peso(s.difference ?? 0)}</Pill>
                </div>
              ))}
            </div>
          ) : (
            <Empty>No cash discrepancies.</Empty>
          )}
          <p className="ops-label mt-3">Coaching today / pending</p>
          {d.coachingToday.length ? (
            <div className="ops-list">
              {d.coachingToday.slice(0, 8).map((s) => (
                <div className="ops-item" key={s.id}>
                  <div className="ops-item-main">
                    <b>
                      {s.client} · {s.packageName || "coaching"}
                    </b>
                    <small>
                      {shortDate(s.date)} {s.time} · {s.coach || "—"}
                    </small>
                  </div>
                  <Pill tone={s.status === "PENDING" ? "warn" : "ok"}>{s.status}</Pill>
                </div>
              ))}
            </div>
          ) : (
            <Empty>No coaching sessions today.</Empty>
          )}
        </div>
      </div>

      <div className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>Today&apos;s sales</h2>
          <span className="ops-muted">{d.salesToday.length} lines</span>
        </div>
        {d.salesToday.length ? (
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Product</th>
                  <th className="ops-num">Qty</th>
                  <th className="ops-num">Amount</th>
                  <th className="ops-num">Stock left</th>
                </tr>
              </thead>
              <tbody>
                {d.salesToday.map((l, i) => (
                  <tr key={i}>
                    <td className="ops-nowrap">{l.time}</td>
                    <td>{l.product}</td>
                    <td className="ops-num">{l.qty}</td>
                    <td className="ops-num">{peso(l.amount)}</td>
                    <td className="ops-num">
                      {l.remaining == null ? "—" : l.remaining}{" "}
                      {l.remaining != null ? <Pill tone={stockTone(l.stockStatus)}>{l.stockStatus}</Pill> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No product sales yet today.</Empty>
        )}
      </div>

      <div className="ops-grid-2 mt-3">
        <div className="ops-card">
          <div className="ops-card-title">
            <h2>Inventory alerts</h2>
            <Link href="/ops/inventory" className="ops-btn ops-btn-sm">
              Inventory
            </Link>
          </div>
          {d.inventoryAlerts.length ? (
            <div className="ops-list">
              {d.inventoryAlerts.map((p) => (
                <div className="ops-item" key={p.sku}>
                  <div className="ops-item-main">
                    <b>{p.name}</b>
                    <small>
                      {p.qty} in stock · alert at {p.threshold}
                    </small>
                  </div>
                  <Pill tone={stockTone(p.status)}>{p.status}</Pill>
                </div>
              ))}
            </div>
          ) : (
            <Empty>Stock levels are healthy.</Empty>
          )}
        </div>

        <div className="ops-card">
          <div className="ops-card-title">
            <h2>Recent activity</h2>
            <Link href="/ops/activity" className="ops-btn ops-btn-sm">
              All activity
            </Link>
          </div>
          {d.recentActivity.length ? (
            <div className="ops-list">
              {d.recentActivity.map((a, i) => (
                <div className="ops-item" key={i}>
                  <div className="ops-item-main">
                    <b>{a.summary}</b>
                    <small>
                      {a.when} · {a.user || "system"}
                      {a.reason ? ` · ${a.reason}` : ""}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty>No activity yet.</Empty>
          )}
        </div>
      </div>

      <div className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>Remaining stocks</h2>
        </div>
        <div className="ops-table-wrap">
          <table className="ops-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th className="ops-num">Stock</th>
                <th className="ops-num">Alert at</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {d.remainingStocks.map((p) => (
                <tr key={p.sku}>
                  <td>{p.name}</td>
                  <td>{p.category}</td>
                  <td className="ops-num">{p.qty}</td>
                  <td className="ops-num">{p.threshold}</td>
                  <td>
                    <Pill tone={stockTone(p.status)}>{p.status}</Pill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>Recent sales</h2>
          <Link href="/ops/sales" className="ops-btn ops-btn-sm">
            All sales
          </Link>
        </div>
        {d.recentSales.length ? (
          <div className="ops-list">
            {d.recentSales.map((l, i) => (
              <div className="ops-item" key={i}>
                <div className="ops-item-main">
                  <b>
                    {l.product} × {l.qty}
                  </b>
                  <small>
                    {shortDate(l.date)} {l.time} · {l.staff || "—"}
                  </small>
                </div>
                <b>{peso(l.amount)}</b>
              </div>
            ))}
          </div>
        ) : (
          <Empty>No recent sales.</Empty>
        )}
      </div>
    </OpsShell>
  );
}
