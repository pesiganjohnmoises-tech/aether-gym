import { connection } from "next/server";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Stat } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { getReport } from "@/lib/ops/reports";
import { first, peso, shortDate, type OpsPageProps } from "@/lib/ops/ui";

export const instant = false;

export default async function ReportsPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const period = first(sp.period) || "month";
  const from = first(sp.from);
  const to = first(sp.to);

  const report = await getReport({ period, from, to });
  const t = report.totals;

  return (
    <OpsShell user={user} active="reports" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Reports</h1>
          <p className="ops-sub">
            {report.range.label} · net {peso(t.net)}
          </p>
        </div>
      </div>

      <form method="get" action="/ops/reports" className="ops-card mb-3">
        <div className="ops-form-row">
          <label className="ops-field">
            <span className="ops-label">Period</span>
            <select className="ops-select" name="period" defaultValue={period}>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">This week</option>
              <option value="month">This month</option>
              <option value="all">All time</option>
              <option value="custom">Custom dates</option>
            </select>
          </label>
          <label className="ops-field">
            <span className="ops-label">From</span>
            <input className="ops-input" type="date" name="from" defaultValue={from} />
          </label>
          <label className="ops-field">
            <span className="ops-label">To</span>
            <input className="ops-input" type="date" name="to" defaultValue={to} />
          </label>
          <div className="ops-field flex items-end">
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block">
              Run report
            </button>
          </div>
        </div>
      </form>

      <div className="ops-grid mb-3">
        <Stat label="Total sales" value={peso(t.sales)} sub={`Cash ${peso(t.cashSales)} · Non-cash ${peso(t.nonCashSales)}`} />
        <Stat label="Recorded expenses" value={peso(t.expenses)} />
        <Stat label="Net" value={peso(t.net)} />
        <Stat label="Walk-in sales" value={peso(t.walkInSales)} sub={`${t.walkIns} walk-ins`} />
        <Stat label="Product sales" value={peso(t.productSales)} sub={`${t.unitsSold} units`} />
        <Stat label="Membership sales" value={peso(t.membershipSales)} />
        <Stat label="Coaching sales" value={peso(t.coachingSales)} />
        <Stat label="Member visits" value={t.memberVisits} />
        <Stat label="New members" value={t.newMembers} />
      </div>
      <p className="ops-form-note mb-3">
        Net = total sales − expenses recorded in this app. It is not full accounting profit.
      </p>

      <div className="ops-grid-2 mb-3">
        <div className="ops-card">
          <div className="ops-card-title">
            <h2>Members at a glance</h2>
          </div>
          <div className="ops-kv">
            <span>Active</span>
            <b>{report.members.active}</b>
          </div>
          <div className="ops-kv">
            <span>Expiring soon</span>
            <b>{report.members.expiringSoon}</b>
          </div>
          <div className="ops-kv">
            <span>Expired</span>
            <b>{report.members.expired}</b>
          </div>
          <div className="ops-kv">
            <span>Inactive</span>
            <b>{report.members.inactive}</b>
          </div>
          <div className="ops-kv">
            <span>New in range</span>
            <b>{report.members.newInRange}</b>
          </div>
          <div className="ops-kv">
            <span>Expired in range</span>
            <b>{report.members.expiredInRange}</b>
          </div>
        </div>

        <div className="ops-card">
          <div className="ops-card-title">
            <h2>Expenses by category</h2>
          </div>
          {report.byCategory.length ? (
            report.byCategory.map((c) => (
              <div className="ops-kv" key={c.category}>
                <span>{c.category}</span>
                <b>{peso(c.amount)}</b>
              </div>
            ))
          ) : (
            <Empty>No expenses in this range.</Empty>
          )}
        </div>
      </div>

      <div className="ops-grid-2 mb-3">
        <div className="ops-card">
          <div className="ops-card-title">
            <h2>By product</h2>
          </div>
          {report.byProduct.length ? (
            <div className="ops-table-wrap">
              <table className="ops-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="ops-num">Qty</th>
                    <th className="ops-num">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byProduct.map((p) => (
                    <tr key={p.name}>
                      <td>{p.name}</td>
                      <td className="ops-num">{p.qty}</td>
                      <td className="ops-num">{peso(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No product sales in this range.</Empty>
          )}
          <div className="ops-subsection">
            <div className="ops-kv">
              <span>Walk-in fees</span>
              <b>{peso(t.walkInSales)}</b>
            </div>
            <div className="ops-kv">
              <span>Memberships</span>
              <b>{peso(t.membershipSales)}</b>
            </div>
            <div className="ops-kv">
              <span>Coaching</span>
              <b>{peso(t.coachingSales)}</b>
            </div>
            <div className="ops-kv total">
              <span>Total sales</span>
              <b>{peso(t.sales)}</b>
            </div>
            <div className="ops-kv">
              <span>of which cash</span>
              <b>{peso(t.cashSales)}</b>
            </div>
            <div className="ops-kv">
              <span>of which GCash / Bank / non-cash</span>
              <b>{peso(t.nonCashSales)}</b>
            </div>
          </div>
        </div>

        <div className="ops-card">
          <div className="ops-card-title">
            <h2>By staff</h2>
          </div>
          {report.byStaff.length ? (
            <div className="ops-table-wrap">
              <table className="ops-table">
                <thead>
                  <tr>
                    <th>Staff</th>
                    <th className="ops-num">Walk-ins</th>
                    <th className="ops-num">Products</th>
                    <th className="ops-num">Payments</th>
                    <th className="ops-num">Non-cash</th>
                    <th className="ops-num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byStaff.map((s) => (
                    <tr key={s.name}>
                      <td>{s.name}</td>
                      <td className="ops-num">
                        {s.walkIns} · {peso(s.walkInSales)}
                      </td>
                      <td className="ops-num">{peso(s.productSales)}</td>
                      <td className="ops-num">{peso(s.paymentSales)}</td>
                      <td className="ops-num">{peso(s.nonCash)}</td>
                      <td className="ops-num">
                        <b>{peso(s.total)}</b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No staff activity in this range.</Empty>
          )}
        </div>
      </div>

      {report.daily.length > 1 ? (
        <div className="ops-card">
          <div className="ops-card-title">
            <h2>Day by day</h2>
          </div>
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th className="ops-num">Walk-ins</th>
                  <th className="ops-num">Sales</th>
                  <th className="ops-num">Expenses</th>
                  <th className="ops-num">Net</th>
                </tr>
              </thead>
              <tbody>
                {report.daily
                  .slice()
                  .reverse()
                  .map((d) => (
                  <tr key={d.date}>
                    <td className="ops-nowrap">{shortDate(d.date)}</td>
                    <td className="ops-num">{d.walkIns}</td>
                    <td className="ops-num">{peso(d.sales)}</td>
                    <td className="ops-num">{peso(d.expenses)}</td>
                    <td className="ops-num">{peso(d.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </OpsShell>
  );
}
