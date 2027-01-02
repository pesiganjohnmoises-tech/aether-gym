import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import DeskNav from "@/components/ops/DeskNav";
import DeleteWalkInButton from "@/components/ops/DeleteWalkInButton";
import SubmitButton from "@/components/ops/SubmitButton";
import { Empty, Pill, Stat } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { openShiftFor } from "@/lib/ops/core";
import { getDeskHomeData, listShifts, shiftDetail } from "@/lib/ops/shifts";
import { first, peso, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import { staffExpenseAction, startShiftAction, walkInAction } from "@/lib/ops/actions";

export default async function DeskPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner", "attendant");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);

  const openShift = await openShiftFor(user);
  const submittedId = first(sp.submitted);

  if (!openShift) {
    const recent = (await listShifts({ period: "week", staffId: user.id, status: "CLOSED" })).shifts.slice(0, 5);
    const last = recent[0];
    let submitted: Awaited<ReturnType<typeof shiftDetail>> | null = null;
    if (submittedId) {
      try {
        const d = await shiftDetail(submittedId);
        if (d.staffId === user.id) submitted = d;
      } catch {
        submitted = null;
      }
    }
    return (
      <OpsShell user={user} active="desk" msg={msg} error={error}>
        {submitted ? (
          <div className="ops-card mb-3">
            <div className="ops-card-title">
              <h2>
                Shift submitted · {submitted.staff} · {shortDate(submitted.date)}
              </h2>
              <Pill tone="ok">DONE</Pill>
            </div>
            <p className="ops-muted mb-2">
              {submitted.start.slice(11, 16)}–{submitted.end.slice(11, 16)} · your shift has been submitted and locked.
            </p>
            <div className="ops-kv">
              <span>Walk-ins</span>
              <b>{submitted.walkIns}</b>
            </div>
            <div className="ops-kv">
              <span>Products sold</span>
              <b>{submitted.itemsSold}</b>
            </div>
            <div className="ops-kv">
              <span>Cash sales</span>
              <b>{peso(submitted.live.totalSales)}</b>
            </div>
            {submitted.live.cashExpenses ? (
              <div className="ops-kv">
                <span>Cash expenses</span>
                <b>−{peso(submitted.live.cashExpenses)}</b>
              </div>
            ) : null}
            <div className="ops-kv">
              <span>Expected cash</span>
              <b>{peso(submitted.live.expectedCash)}</b>
            </div>
            <div className="ops-kv">
              <span>Actual cash counted</span>
              <b>{submitted.actual == null ? "—" : peso(submitted.actual)}</b>
            </div>
            <div className="ops-kv total">
              <span>Difference</span>
              <b>{submitted.difference == null ? "—" : `${submitted.difference > 0 ? "+" : ""}${peso(submitted.difference)}`}</b>
            </div>
            {submitted.live.payments.length ? (
              <div className="ops-subsection">
                <p className="ops-label">Payments</p>
                <div className="ops-list">
                  {submitted.live.payments.map((p, i) => (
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
              </div>
            ) : null}
            <Link href="/ops/desk" className="ops-btn ops-btn-primary ops-btn-block mt-3">
              Done
            </Link>
          </div>
        ) : null}
        <div className="ops-head">
          <div>
            <h1 className="ops-h1">Front Desk</h1>
            <p className="ops-sub">Start a shift to record walk-ins, product sales, memberships and expenses.</p>
          </div>
        </div>
        <div className="ops-card">
          <form action={startShiftAction}>
            <input type="hidden" name="_return" value="/ops/desk" />
            <SubmitButton className="ops-btn ops-btn-primary ops-btn-block" pendingText="Starting…">
              Start shift
            </SubmitButton>
          </form>
          {last ? (
            <p className="ops-sub mt-3">
              Last shift: {shortDate(last.date)} · {last.start.slice(11, 16)}–{last.end.slice(11, 16)} · sales{" "}
              {peso(last.sales)} · cash difference {last.difference == null ? "—" : peso(last.difference)}
            </p>
          ) : null}
        </div>
        {recent.length ? (
          <div className="ops-card mt-3">
            <div className="ops-card-title">
              <h2>Recent closed shifts</h2>
            </div>
            <div className="ops-table-wrap">
              <table className="ops-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time</th>
                    <th className="ops-num">Sales</th>
                    <th className="ops-num">Expected</th>
                    <th className="ops-num">Counted</th>
                    <th className="ops-num">Diff</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((s) => (
                    <tr key={s.id}>
                      <td className="ops-nowrap">{shortDate(s.date)}</td>
                      <td className="ops-nowrap">
                        {s.start.slice(11, 16)}–{s.end.slice(11, 16)}
                      </td>
                      <td className="ops-num">{peso(s.sales)}</td>
                      <td className="ops-num">{peso(s.expected)}</td>
                      <td className="ops-num">{s.actual == null ? "—" : peso(s.actual)}</td>
                      <td className="ops-num">
                        {s.difference == null ? "—" : Math.abs(s.difference) >= 1 ? <Pill tone="err">{peso(s.difference)}</Pill> : peso(0)}
                      </td>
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

  const data = await getDeskHomeData(user, openShift);
  const shift = data.shift;
  const expenseOpen = first(sp.open) === "expense";

  return (
    <OpsShell user={user} active="desk" msg={msg} error={error}>
      <div className="ops-desk">
        <div className="ops-head">
          <div>
            <h1 className="ops-h1">Front Desk</h1>
            <p className="ops-sub">Shift started {shift.start}</p>
          </div>
        </div>

        <div className="ops-grid">
          <Stat label="Walk-ins" value={shift.walkIns} sub={peso(shift.walkInSales)} />
          <Stat label="Product sales" value={peso(shift.productSales)} sub={`${shift.itemsSold} items`} />
          <Stat label="Cash sales" value={peso(shift.cashSales)} />
          <Stat label="Expected cash" value={peso(shift.expectedCash)} />
        </div>

        <div id="walkins" className="ops-card mt-3">
          <div className="ops-card-title">
            <h2>Walk-ins</h2>
            <span className="ops-muted">
              {shift.walkIns} this shift · {peso(data.walkInFee)} each
            </span>
          </div>
          <form action={walkInAction}>
            <input type="hidden" name="_return" value="/ops/desk#walkins" />
            <fieldset className="desk-choice">
              <legend className="ops-label">Payment</legend>
              <label>
                <input type="radio" name="method" value="Cash" defaultChecked />
                Cash
              </label>
              <label>
                <input type="radio" name="method" value="GCash" />
                GCash
              </label>
            </fieldset>
            <label className="ops-field mt-2">
              <span className="ops-label">Voucher code (optional)</span>
              <input
                className="ops-input"
                name="voucher"
                maxLength={5}
                placeholder="e.g. 7K2PQ"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
              />
            </label>
            <SubmitButton className="ops-btn ops-btn-primary ops-btn-block mt-3" pendingText="Adding walk-in…">
              +1 Walk-in
            </SubmitButton>
          </form>
          <div className="ops-list mt-3">
            {shift.walkInPayments.length ? (
              shift.walkInPayments.map((w) => (
                <div className="ops-item" key={w.id}>
                  <span>
                    {w.time} · {w.method} · <b>{peso(w.amount)}</b>
                  </span>
                  <DeleteWalkInButton attendanceId={w.id} time={w.time} returnTo="/ops/desk#walkins" />
                </div>
              ))
            ) : (
              <Empty>No walk-ins this shift.</Empty>
            )}
          </div>
        </div>

        <div id="expiring" className="ops-card mt-3">
          <div className="ops-card-title">
            <h2>Expiring in next 7 days</h2>
            <span className="ops-muted">
              {data.upcomingExpiring.length} member{data.upcomingExpiring.length === 1 ? "" : "s"}
            </span>
          </div>
          {data.upcomingExpiring.length ? (
            <div className="ops-list">
              {data.upcomingExpiring.map((m) => (
                <div className="ops-item" key={m.id}>
                  <div className="ops-item-main">
                    <b>{m.name}</b>
                    <small>
                      {m.phone} · {m.plan || "no plan"} · expires {shortDate(m.expiry)}
                      {m.days != null
                        ? ` (${m.days === 0 ? "today" : `${m.days} day${m.days === 1 ? "" : "s"} left`})`
                        : ""}
                    </small>
                  </div>
                  {m.days != null ? <Pill tone="warn">{m.days === 0 ? "TODAY" : `${m.days}D`}</Pill> : null}
                </div>
              ))}
            </div>
          ) : (
            <Empty>No members expiring in the next 7 days.</Empty>
          )}
        </div>

        {shift.payments.length ? (
          <div className="ops-card mt-3">
            <div className="ops-card-title">
              <h2>Recent payments</h2>
            </div>
            <div className="ops-list">
              {shift.payments.slice(0, 8).map((p, i) => (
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
          </div>
        ) : null}

        <details id="expense" className="ops-card mt-3" open={expenseOpen}>
          <summary>
            Staff expense{shift.expenses.length ? ` (${shift.expenses.length})` : ""}
          </summary>
          <div className="ops-details-body">
            <p className="ops-muted mb-2">Recorded under this shift</p>
            <form action={staffExpenseAction}>
              <input type="hidden" name="_return" value="/ops/desk?open=expense#expense" />
              <div className="ops-form-stack">
                <label className="ops-field">
                  <span className="ops-label">Category</span>
                  <select className="ops-select" name="categoryId" required>
                    {data.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="ops-field">
                  <span className="ops-label">Description</span>
                  <input className="ops-input" name="description" required placeholder="e.g. Tissue, alcohol" />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Amount</span>
                  <input className="ops-input" type="number" name="amount" min="0.01" step="0.01" required inputMode="decimal" />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Paid with</span>
                  <select className="ops-select" name="method" defaultValue="Cash">
                    {data.expenseMethods.map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="ops-field">
                  <span className="ops-label">Notes</span>
                  <input className="ops-input" name="notes" />
                </label>
              </div>
              <SubmitButton className="ops-btn ops-btn-primary ops-btn-block mt-3" pendingText="Recording expense…">
                Record expense
              </SubmitButton>
            </form>
            {shift.expenses.length ? (
              <div className="ops-list mt-3">
                {shift.expenses.map((e, i) => (
                  <div className="ops-item" key={i}>
                    <span>{e.description}</span>
                    <span>
                      {e.method} · <b>{peso(e.amount)}</b>
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </details>

        <DeskNav active="home" />
      </div>
    </OpsShell>
  );
}
