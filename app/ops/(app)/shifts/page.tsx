import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill, Stat } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { listShifts, shiftDetail } from "@/lib/ops/shifts";
import { first, peso, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import { closeShiftByOwnerAction } from "@/lib/ops/actions";

export const instant = false;

export default async function ShiftsPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const period = first(sp.period) || "week";
  const from = first(sp.from);
  const to = first(sp.to);
  const staffId = first(sp.staffId);
  const status = first(sp.status).toUpperCase();
  const shiftId = first(sp.shift);

  const data = await listShifts({ period, from, to, staffId, status });

  const params = new URLSearchParams();
  if (first(sp.period)) params.set("period", period);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (staffId) params.set("staffId", staffId);
  if (status) params.set("status", status);
  const returnPath = `/ops/shifts${params.toString() ? `?${params.toString()}` : ""}`;
  const detailLink = (id: string) => {
    const p = new URLSearchParams(params);
    p.set("shift", id);
    return `/ops/shifts?${p.toString()}`;
  };

  let detail: Awaited<ReturnType<typeof shiftDetail>> | null = null;
  let detailError = "";
  if (shiftId) {
    try {
      detail = await shiftDetail(shiftId);
    } catch {
      detailError = "Shift not found.";
    }
  }

  return (
    <OpsShell user={user} active="shifts" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Shifts</h1>
          <p className="ops-sub">
            {data.range.label} · {data.shifts.length} shifts · {data.shifts.filter((s) => s.status === "OPEN").length} open
          </p>
        </div>
      </div>

      <form method="get" action="/ops/shifts" className="ops-card mb-3">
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
          <label className="ops-field">
            <span className="ops-label">Staff</span>
            <select className="ops-select" name="staffId" defaultValue={staffId}>
              <option value="">All staff</option>
              {data.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="ops-field">
            <span className="ops-label">Status</span>
            <select className="ops-select" name="status" defaultValue={status}>
              <option value="">All</option>
              <option value="OPEN">Open</option>
              <option value="CLOSED">Closed</option>
            </select>
          </label>
          <div className="ops-field flex items-end">
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block">
              Apply
            </button>
          </div>
        </div>
      </form>

      {detailError ? <p className="ops-notice ops-notice-err">{detailError}</p> : null}

      {detail ? (
        <div className="ops-card mb-3">
          <div className="ops-card-title">
            <h2>
              Shift · {detail.staff} · {shortDate(detail.date)}
            </h2>
            <div className="ops-actions">
              <Pill tone={detail.status === "OPEN" ? (detail.long ? "err" : "warn") : "muted"}>
                {detail.status === "OPEN" ? (detail.long ? "OPEN · LONG SHIFT" : "OPEN") : "CLOSED"}
              </Pill>
              <Link href={returnPath} className="ops-btn ops-btn-sm">
                Close
              </Link>
            </div>
          </div>
          <p className="ops-muted mb-2">
            {detail.start} → {detail.end || "open"} · {detail.hoursOpen}h open
            {detail.notes ? ` · ${detail.notes}` : ""}
          </p>
          {detail.status === "CLOSED" && Math.abs(detail.live.expectedCash - detail.expected) >= 0.01 ? (
            <p className="ops-form-note mb-2">
              Figures changed after submission (owner corrections, or a shift from before this update). Expected at
              submission was {peso(detail.expected)}; live expected is {peso(detail.live.expectedCash)}.
            </p>
          ) : null}
          <div className="ops-grid">
            <Stat label="Walk-ins" value={detail.walkIns} sub={peso(detail.live.walkInSales)} />
            <Stat label="Product sales" value={peso(detail.live.productSales)} sub={`${detail.itemsSold} items`} />
            <Stat label="Membership (cash)" value={peso(detail.live.membershipSales)} />
            <Stat label="Coaching (cash)" value={peso(detail.live.coachingSales)} />
            <Stat label="Non-cash" value={peso(detail.live.nonCashSales)} />
            <Stat label="Sales (gross)" value={peso(detail.sales)} />
            <Stat label="Cash expenses" value={peso(detail.live.cashExpenses)} />
            <Stat label="Expected cash" value={peso(detail.live.expectedCash)} />
            <Stat label="Counted" value={detail.actual == null ? "—" : peso(detail.actual)} />
            <Stat
              label="Difference"
              value={
                detail.difference == null
                  ? "—"
                  : `${detail.difference > 0 ? "+" : ""}${peso(detail.difference)}`
              }
              sub={
                detail.difference != null && Math.abs(detail.difference) >= 1
                  ? detail.difference < 0
                    ? "short — check drawer"
                    : "over — check drawer"
                  : undefined
              }
            />
          </div>
          {detail.status === "OPEN" ? (
            <form action={closeShiftByOwnerAction} className="ops-inline ops-subsection">
              <input type="hidden" name="_return" value={returnPath} />
              <input type="hidden" name="shiftId" value={detail.id} />
              <label className="ops-field">
                <span className="ops-label">Actual cash counted</span>
                <input className="ops-input" type="number" name="actualCash" min="0" step="0.01" required inputMode="decimal" />
              </label>
              <label className="ops-field">
                <span className="ops-label">Notes</span>
                <input className="ops-input" name="notes" />
              </label>
              <button type="submit" className="ops-btn ops-btn-danger">
                Close shift
              </button>
            </form>
          ) : null}

          <div className="ops-subsection">
            <p className="ops-label">Payments ({detail.live.payments.length})</p>
            {detail.live.payments.length ? (
              <div className="ops-list">
                {detail.live.payments.map((p, i) => (
                  <div className="ops-item" key={i}>
                    <div className="ops-item-main">
                      <b>
                        {p.name || "—"} · {p.item}
                      </b>
                      <small>
                        {p.time} · {p.type} · {p.method}
                      </small>
                    </div>
                    <b>{peso(p.amount)}</b>
                  </div>
                ))}
              </div>
            ) : (
              <Empty>No payments in this shift.</Empty>
            )}
          </div>

          <div className="ops-subsection">
            <p className="ops-label">Walk-ins ({detail.live.walkInPayments.length})</p>
            {detail.live.walkInPayments.length ? (
              <div className="ops-list">
                {detail.live.walkInPayments.map((w, i) => (
                  <div className="ops-item" key={i}>
                    <span>
                      {w.time} · {w.method}
                    </span>
                    <b>{peso(w.amount)}</b>
                  </div>
                ))}
              </div>
            ) : (
              <Empty>No walk-ins.</Empty>
            )}
          </div>

          <div className="ops-subsection">
            <p className="ops-label">Expenses ({detail.live.expenses.length})</p>
            {detail.live.expenses.length ? (
              <div className="ops-list">
                {detail.live.expenses.map((e, i) => (
                  <div className="ops-item" key={i}>
                    <span>
                      {e.description} · {e.method}
                    </span>
                    <b>{peso(e.amount)}</b>
                  </div>
                ))}
              </div>
            ) : (
              <Empty>No expenses.</Empty>
            )}
          </div>

          <div className="ops-subsection">
            <p className="ops-label">Product lines ({detail.lines.length})</p>
            {detail.lines.length ? (
              <div className="ops-table-wrap">
                <table className="ops-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Product</th>
                      <th className="ops-num">Qty</th>
                      <th className="ops-num">Amount</th>
                      <th>Method</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.lines.map((l, i) => (
                      <tr key={i} className={l.status === "VOID" ? "ops-row-void" : undefined}>
                        <td className="ops-nowrap">{l.time}</td>
                        <td>{l.product}</td>
                        <td className="ops-num">{l.qty}</td>
                        <td className="ops-num">{peso(l.amount)}</td>
                        <td>{l.method}</td>
                        <td>
                          <Pill tone={l.status === "OK" ? "ok" : l.status === "CORRECTED" ? "gold" : "muted"}>{l.status}</Pill>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>No product sales in this shift.</Empty>
            )}
          </div>
        </div>
      ) : null}

      <div className="ops-card">
        <div className="ops-card-title">
          <h2>Shift list</h2>
          <span className="ops-muted">{data.shifts.length} shifts</span>
        </div>
        {data.shifts.length ? (
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Staff</th>
                  <th>Time</th>
                  <th className="ops-num">Walk-ins</th>
                  <th className="ops-num">Items</th>
                  <th className="ops-num">Sales</th>
                  <th className="ops-num">Expected</th>
                  <th className="ops-num">Counted</th>
                  <th className="ops-num">Diff</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.shifts.map((s) => (
                  <tr key={s.id}>
                    <td className="ops-nowrap">{shortDate(s.date)}</td>
                    <td>{s.staff}</td>
                    <td className="ops-nowrap">
                      {s.start.slice(11, 16)}–{s.end ? s.end.slice(11, 16) : "open"}
                    </td>
                    <td className="ops-num">{s.walkIns}</td>
                    <td className="ops-num">{s.itemsSold}</td>
                    <td className="ops-num">{peso(s.sales)}</td>
                    <td className="ops-num">{peso(s.expected)}</td>
                    <td className="ops-num">{s.actual == null ? "—" : peso(s.actual)}</td>
                    <td className="ops-num">
                      {s.difference == null ? (
                        "—"
                      ) : Math.abs(s.difference) < 1 ? (
                        peso(0)
                      ) : (
                        <Pill tone={s.difference < 0 ? "err" : "warn"}>
                          {s.difference > 0 ? `+${peso(s.difference)}` : peso(s.difference)}
                        </Pill>
                      )}
                    </td>
                    <td>
                      <Pill tone={s.status === "OPEN" ? (s.long ? "err" : "warn") : "muted"}>
                        {s.status === "OPEN" ? (s.long ? "OPEN LONG" : "OPEN") : "CLOSED"}
                      </Pill>
                    </td>
                    <td className="ops-num">
                      <Link href={detailLink(s.id)} className="ops-btn ops-btn-sm">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No shifts in this range.</Empty>
        )}
      </div>
    </OpsShell>
  );
}
