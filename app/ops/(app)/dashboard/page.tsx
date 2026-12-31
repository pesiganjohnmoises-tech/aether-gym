import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill, memberStatusTone, stockTone } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { getDashboard } from "@/lib/ops/reports";
import { first, peso, shortDate, type OpsPageProps } from "@/lib/ops/ui";

export const instant = false;

function compactPeso(n: number): string {
  if (n >= 1000) return `₱${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return `₱${Math.round(n)}`;
}

function weekday(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
}

function clockLabel(when: string, today: string): string {
  const [date, time = ""] = when.split(" ");
  const hhmm = time.slice(0, 5);
  if (date === today) return hhmm || "today";
  const [, m, d] = date.split("-");
  return `${Number(m)}/${Number(d)} ${hhmm}`.trim();
}

type AttentionTone = "warn" | "err" | "gold";

export default async function DashboardPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const d = await getDashboard();
  const today = d.today;
  const yesterday = d.yesterday;
  const mix = [
    { label: "Walk-ins", value: today.walkInSales, css: "var(--dash-mix-1)" },
    { label: "Products", value: today.productSales, css: "var(--dash-mix-2)" },
    { label: "Memberships", value: today.membershipSales, css: "var(--dash-mix-3)" },
    { label: "Coaching", value: today.coachingSales, css: "var(--dash-mix-4)" },
  ];
  const mixTotal = mix.reduce((s, m) => s + m.value, 0);

  let deltaText = "No sales recorded yet today";
  let deltaClass = "";
  if (today.sales > 0 && yesterday.sales > 0) {
    const pct = Math.round(((today.sales - yesterday.sales) / yesterday.sales) * 100);
    if (pct === 0) {
      deltaText = `Same as yesterday (${peso(yesterday.sales)})`;
    } else {
      deltaText = `${pct > 0 ? "↑" : "↓"} ${Math.abs(pct)}% vs yesterday (${peso(yesterday.sales)})`;
      deltaClass = pct > 0 ? "dash-up" : "dash-down";
    }
  } else if (today.sales > 0) {
    deltaText = "No sales yesterday";
  } else if (today.expenses > 0) {
    deltaText = "Expenses recorded, no sales yet";
  }

  const attention: {
    key: string;
    title: string;
    count: string;
    detail: string;
    href: string;
    tone: AttentionTone;
  }[] = [];

  if (d.openShifts.length) {
    attention.push({
      key: "shifts",
      title: d.openShifts.length === 1 ? "Open shift" : "Open shifts",
      count: String(d.openShifts.length),
      detail: d.openShifts
        .slice(0, 2)
        .map((s) => `${s.staff} · ${s.hoursOpen}h${s.long ? " (long shift)" : ""}`)
        .join(" · "),
      href: "/ops/shifts?status=OPEN",
      tone: d.openShifts.some((s) => s.long) ? "err" : "warn",
    });
  }
  if (d.cashIssues.length) {
    attention.push({
      key: "cash",
      title: d.cashIssues.length === 1 ? "Cash discrepancy" : "Cash discrepancies",
      count: String(d.cashIssues.length),
      detail: d.cashIssues
        .slice(0, 2)
        .map((s) => `${s.staff} · ${shortDate(s.date)} · ${peso(s.difference ?? 0)}`)
        .join(" · "),
      href: "/ops/shifts",
      tone: "err",
    });
  }
  if (d.membershipAttention.length) {
    attention.push({
      key: "members",
      title: "Memberships needing renewal",
      count: String(d.membershipAttention.length),
      detail: `${d.members.expiringSoon} expiring soon · ${d.expiredRecent.length} expired in the last 7 days`,
      href: "/ops/members?filter=expiring_soon",
      tone: "warn",
    });
  }
  if (d.coachingToday.length) {
    attention.push({
      key: "coaching",
      title: "Coaching today or pending",
      count: String(d.coachingToday.length),
      detail: d.coachingToday
        .slice(0, 2)
        .map((s) => `${s.client} · ${s.status === "PENDING" ? "pending" : s.coach || "coach"}${s.time ? ` ${s.time}` : ""}`)
        .join(" · "),
      href: "/ops/sessions",
      tone: "warn",
    });
  }
  if (d.coachingBalances.balanceDue > 0) {
    attention.push({
      key: "balances",
      title: "Coaching balances due",
      count: peso(d.coachingBalances.balanceDue),
      detail: `${d.coachingBalances.clients} clients with sessions · ${d.coachingBalances.sessionsLeft} sessions left`,
      href: "/ops/coaching?status=BALANCE",
      tone: "gold",
    });
  }
  if (d.inventoryAlerts.length) {
    attention.push({
      key: "stock",
      title: "Stock alerts",
      count: String(d.inventoryAlerts.length),
      detail: d.inventoryAlerts
        .slice(0, 2)
        .map((p) => `${p.name} (${p.qty} left)`)
        .join(" · "),
      href: "/ops/inventory",
      tone: d.inventoryAlerts.some((p) => p.status === "OUT" || p.status === "CRITICAL") ? "err" : "warn",
    });
  }

  const trendMax = Math.max(1, ...d.last7.map((x) => x.sales));
  const trendTotal = d.last7.reduce((s, x) => s + x.sales, 0);

  return (
    <OpsShell user={user} active="dashboard" msg={first(sp.msg)} error={first(sp.error)}>
      <div className="dash-head">
        <div>
          <p className="dash-date">
            {d.date} · {d.monthLabel}
          </p>
          <h1 className="ops-h1">Dashboard</h1>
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

      {/* Row A: today + attention */}
      <div className="dash-row">
        <section className="ops-card dash-card">
          <div className="dash-today-body">
            <div>
              <p className="dash-label">Sales today</p>
              <p className="dash-big">{peso(today.sales)}</p>
              <p className="dash-note">
                Net {peso(today.net)} after {peso(today.expenses)} expenses
              </p>
              <p className={`dash-delta ${deltaClass}`}>{deltaText}</p>
            </div>
            <div className="dash-mix">
              <p className="dash-label">Where today&apos;s sales came from</p>
              {mixTotal > 0 ? (
                <div className="dash-mixbar" role="img" aria-label="Sales mix today">
                  {mix
                    .filter((m) => m.value > 0)
                    .map((m) => (
                      <span
                        key={m.label}
                        style={{ width: `${(m.value / mixTotal) * 100}%`, background: m.css }}
                        title={`${m.label}: ${peso(m.value)}`}
                      />
                    ))}
                </div>
              ) : (
                <div className="dash-mixbar" aria-hidden="true" />
              )}
              <div className="dash-legend">
                {mix.map((m) => (
                  <div className="dash-legend-row" key={m.label}>
                    <span className="dash-legend-name">
                      <span className="dash-dot" style={{ background: m.css }} />
                      {m.label}
                    </span>
                    <span className="dash-legend-value">
                      {peso(m.value)}
                      {mixTotal > 0 ? <small> · {Math.round((m.value / mixTotal) * 100)}%</small> : null}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="dash-kpis">
            <div className="dash-kpi">
              <span>Walk-ins</span>
              <b>{today.walkIns}</b>
              <small>{peso(today.walkInSales)}</small>
            </div>
            <div className="dash-kpi">
              <span>Member visits</span>
              <b>{today.memberVisits}</b>
              <small>{d.members.active} active members</small>
            </div>
            <div className="dash-kpi">
              <span>Items sold</span>
              <b>{today.unitsSold}</b>
              <small>{peso(today.productSales)}</small>
            </div>
            <div className="dash-kpi">
              <span>New members</span>
              <b>{today.newMembers}</b>
              <small>{d.newMembersLastWeek} in the last 7 days</small>
            </div>
          </div>

          <div className="dash-compare">
            <div className="dash-compare-row head">
              <span />
              <span className="ops-num">Sales</span>
              <span className="ops-num">Expenses</span>
              <span className="ops-num">Net</span>
            </div>
            <div className="dash-compare-row">
              <span>This week</span>
              <b>{peso(d.week.sales)}</b>
              <b>{peso(d.week.expenses)}</b>
              <b>{peso(d.week.net)}</b>
            </div>
            <div className="dash-compare-row">
              <span>This month</span>
              <b>{peso(d.month.sales)}</b>
              <b>{peso(d.month.expenses)}</b>
              <b>{peso(d.month.net)}</b>
            </div>
          </div>
        </section>

        <aside className="ops-card dash-card">
          <div className="dash-card-head">
            <h2>Needs attention</h2>
            {attention.length ? <span className="dash-count">{attention.length}</span> : null}
          </div>
          {attention.length ? (
            <div className="dash-attention-list">
              {attention.map((item) => (
                <Link key={item.key} href={item.href} className="dash-att-item">
                  <span className="dash-att-main">
                    <span className="dash-att-title">
                      {item.title}
                      <span className={`dash-att-count tone-${item.tone}`}>{item.count}</span>
                    </span>
                    <span className="dash-att-detail">{item.detail}</span>
                  </span>
                  <span className="dash-att-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <Empty>All clear — nothing needs your attention right now.</Empty>
          )}
        </aside>
      </div>

      {/* Row B: 7-day trend + today's sales */}
      <div className="dash-row dash-row-even">
        <section className="ops-card dash-card">
          <div className="dash-card-head">
            <h2>Last 7 days</h2>
            <span className="dash-card-meta">{peso(trendTotal)} in sales</span>
          </div>
          <div className="dash-trend-chart">
            {d.last7.map((day) => (
              <div
                key={day.date}
                className={`dash-trend-col${day.date === d.date ? " is-today" : ""}`}
                role="img"
                aria-label={`${day.date}: ${peso(day.sales)} sales, ${peso(day.expenses)} expenses`}
                title={`${day.date}: ${peso(day.sales)} sales, ${peso(day.expenses)} expenses`}
              >
                <span className="dash-trend-amt">{day.sales > 0 ? compactPeso(day.sales) : ""}</span>
                <span className="dash-trend-track">
                  <span
                    className="dash-trend-bar"
                    style={{ height: `${day.sales > 0 ? Math.max(4, Math.round((day.sales / trendMax) * 100)) : 2}%` }}
                  />
                </span>
                <span className="dash-trend-day">{day.date === d.date ? "Today" : weekday(day.date)}</span>
              </div>
            ))}
          </div>
          <p className="dash-chart-note">Daily sales, today highlighted. Hover a bar for expenses too.</p>
        </section>

        <section className="ops-card dash-card">
          <div className="dash-card-head">
            <h2>Sales today</h2>
            <Link href="/ops/sales" className="dash-link">
              All sales →
            </Link>
          </div>
          {d.salesToday.length ? (
            <>
              <div className="ops-table-wrap">
                <table className="ops-table">
                  <thead>
                    <tr>
                      <th className="ops-num">Time</th>
                      <th>Product</th>
                      <th className="ops-num">Qty</th>
                      <th className="ops-num">Amount</th>
                      <th className="ops-num">Stock left</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.salesToday.slice(0, 8).map((l, i) => (
                      <tr key={i}>
                        <td className="ops-num">{l.time}</td>
                        <td>{l.product}</td>
                        <td className="ops-num">{l.qty}</td>
                        <td className="ops-num">{peso(l.amount)}</td>
                        <td className="ops-num">
                          {l.remaining == null ? (
                            "—"
                          ) : (
                            <>
                              {l.remaining}
                              {l.stockStatus !== "GOOD" ? (
                                <>
                                  {" "}
                                  <Pill tone={stockTone(l.stockStatus)}>{l.stockStatus}</Pill>
                                </>
                              ) : null}
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {d.salesToday.length > 8 ? (
                <p className="dash-chart-note">Showing latest 8 of {d.salesToday.length} lines.</p>
              ) : null}
            </>
          ) : (
            <Empty>
              No product sales yet today.{" "}
              <Link href="/ops/desk" className="dash-link">
                Open the desk
              </Link>{" "}
              to record one.
            </Empty>
          )}
        </section>
      </div>

      {/* Row C: membership + inventory */}
      <div className="dash-row dash-row-even">
        <section className="ops-card dash-card">
          <div className="dash-card-head">
            <h2>Membership</h2>
            <Link href="/ops/members" className="dash-link">
              All members →
            </Link>
          </div>
          <div className="dash-mini-stats">
            <div>
              <span>Active</span>
              <b>{d.members.active}</b>
            </div>
            <div className={d.members.expiringSoon ? "is-warn" : undefined}>
              <span>Expiring soon</span>
              <b>{d.members.expiringSoon}</b>
            </div>
            <div className={d.members.expired ? "is-muted" : undefined}>
              <span>Expired</span>
              <b>{d.members.expired}</b>
            </div>
            <div className="is-muted">
              <span>Inactive</span>
              <b>{d.members.inactive}</b>
            </div>
          </div>
          {d.membershipAttention.length ? (
            <div className="ops-list">
              {d.membershipAttention.slice(0, 6).map((m) => (
                <div className="ops-item" key={m.id}>
                  <div className="ops-item-main">
                    <b>{m.name}</b>
                    <small>
                      {m.plan || "No plan"} · {m.expiry ? shortDate(m.expiry) : "no expiry"}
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
        </section>

        <section className="ops-card dash-card">
          <div className="dash-card-head">
            <h2>Inventory</h2>
            <Link href="/ops/inventory" className="dash-link">
              Inventory →
            </Link>
          </div>
          {d.inventoryAlerts.length ? (
            <div className="ops-list">
              {d.inventoryAlerts.slice(0, 6).map((p) => (
                <div className="ops-item" key={p.sku}>
                  <div className="ops-item-main">
                    <b>{p.name}</b>
                    <small>
                      {p.qty} in stock · alert at {p.threshold} · {p.category}
                    </small>
                  </div>
                  <Pill tone={stockTone(p.status)}>{p.status}</Pill>
                </div>
              ))}
            </div>
          ) : (
            <Empty>All stock levels are healthy.</Empty>
          )}
          {d.inventoryAlerts.length > 6 ? (
            <p className="dash-chart-note">{d.inventoryAlerts.length - 6} more products need restocking.</p>
          ) : null}
        </section>
      </div>

      {/* Row D: activity */}
      <section className="ops-card dash-card dash-row-single">
        <div className="dash-card-head">
          <h2>Recent activity</h2>
          <Link href="/ops/activity" className="dash-link">
            All activity →
          </Link>
        </div>
        {d.recentActivity.length ? (
          <div className="dash-activity">
            {d.recentActivity.map((a, i) => (
              <div className="dash-activity-row" key={i}>
                <span className="dash-activity-when">{clockLabel(a.when, d.date)}</span>
                <span className="dash-activity-main">
                  <b>{a.summary}</b>
                  <small>
                    {a.user || "system"}
                    {a.reason ? ` · ${a.reason}` : ""}
                  </small>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <Empty>No activity yet.</Empty>
        )}
      </section>
    </OpsShell>
  );
}
