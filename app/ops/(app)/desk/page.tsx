import { connection } from "next/server";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill, Stat, memberStatusTone, stockTone } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { openShiftFor } from "@/lib/ops/core";
import { getDeskData, listShifts } from "@/lib/ops/shifts";
import { checkMembership } from "@/lib/ops/members";
import { todayManila } from "@/lib/ops/dates";
import { first, peso, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import {
  addMemberAction,
  endShiftAction,
  renewMemberAction,
  sellAction,
  staffExpenseAction,
  startShiftAction,
  walkInAction,
} from "@/lib/ops/actions";

export const instant = false;

export default async function DeskPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner", "attendant");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const q = first(sp.q).trim();

  const openShift = await openShiftFor(user);

  if (!openShift) {
    const recent = (await listShifts({ period: "week", staffId: user.id, status: "CLOSED" })).shifts.slice(0, 5);
    const last = recent[0];
    return (
      <OpsShell user={user} active="desk" msg={msg} error={error}>
        <div className="ops-head">
          <div>
            <h1 className="ops-h1">Front Desk</h1>
            <p className="ops-sub">Start a shift to record walk-ins, product sales, memberships and expenses.</p>
          </div>
        </div>
        <div className="ops-card">
          <form action={startShiftAction}>
            <input type="hidden" name="_return" value="/ops/desk" />
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block">
              Start shift
            </button>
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

  const data = await getDeskData(user);
  const shift = data.shift;
  const today = todayManila();
  const results = q ? await checkMembership(q, user) : [];
  const pricedPlans = data.plans.filter((p) => p.price > 0);
  const isOwner = user.role === "owner";
  const returnToSearch = q ? `/ops/desk?q=${encodeURIComponent(q)}` : "/ops/desk";

  return (
    <OpsShell user={user} active="desk" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Front Desk</h1>
          <p className="ops-sub">
            Shift started {shift.start} · {data.activeMembers} active members · walk-in fee {peso(data.walkInFee)}
          </p>
        </div>
        <div className="ops-actions">
          <a href="#sell" className="ops-btn ops-btn-sm">Sell</a>
          <a href="#membership" className="ops-btn ops-btn-sm">Membership</a>
          <a href="#expense" className="ops-btn ops-btn-sm">Expense</a>
          <a href="#end-shift" className="ops-btn ops-btn-sm ops-btn-danger">End shift</a>
        </div>
      </div>

      <div className="ops-grid">
        <Stat label="Walk-ins" value={shift.walkIns} sub={`${peso(shift.walkInSales)}`} />
        <Stat label="Product sales" value={peso(shift.productSales)} sub={`${shift.itemsSold} items`} />
        <Stat label="Membership" value={peso(shift.membershipSales)} sub="cash" />
        <Stat label="Coaching" value={peso(shift.coachingSales)} sub="cash" />
        <Stat label="Non-cash" value={peso(shift.nonCashSales)} sub={`GCash ${peso(shift.gcashSales)}`} />
        <Stat label="Cash sales" value={peso(shift.cashSales)} sub={`Gross ${peso(shift.grossSales)}`} />
        <Stat label="Cash expenses" value={peso(shift.cashExpenses)} />
        <Stat label="Expected cash" value={peso(shift.expectedCash)} />
      </div>

      {/* Walk-ins */}
      <div className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>Walk-ins</h2>
          <span className="ops-muted">
            {shift.walkIns} this shift · {peso(data.walkInFee)} each
          </span>
        </div>
        <form action={walkInAction} className="ops-inline">
          <input type="hidden" name="_return" value="/ops/desk" />
          <input type="hidden" name="delta" value="1" />
          <label className="ops-field">
            <span className="ops-label">Payment</span>
            <select name="method" className="ops-select" defaultValue="Cash">
              <option value="Cash">Cash</option>
              <option value="GCash">GCash</option>
            </select>
          </label>
          <button type="submit" className="ops-btn ops-btn-primary">
            +1 Walk-in
          </button>
        </form>
        <form action={walkInAction} className="mt-2">
          <input type="hidden" name="_return" value="/ops/desk" />
          <input type="hidden" name="delta" value="-1" />
          <input type="hidden" name="method" value="Cash" />
          <button type="submit" className="ops-btn ops-btn-sm ops-btn-danger">
            Remove last walk-in
          </button>
        </form>
        {shift.walkInPayments.length ? (
          <div className="ops-list mt-3">
            {shift.walkInPayments.slice(0, 6).map((w, i) => (
              <div className="ops-item" key={i}>
                <span>{w.time}</span>
                <span>
                  {w.method} · <b>{peso(w.amount)}</b>
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Sell */}
      <div id="sell" className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>Products</h2>
          <span className="ops-muted">Enter quantities and charge</span>
        </div>
        {data.products.length ? (
          <form action={sellAction}>
            <input type="hidden" name="_return" value="/ops/desk" />
            <div className="ops-table-wrap">
              <table className="ops-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="ops-num">Price</th>
                    <th className="ops-num">Stock</th>
                    <th className="ops-num">Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {data.products.map((p) => (
                    <tr key={p.sku}>
                      <td>
                        <b>{p.name}</b> <Pill tone={stockTone(p.status)}>{p.status}</Pill>
                      </td>
                      <td className="ops-num">{peso(p.price)}</td>
                      <td className="ops-num">{p.qty}</td>
                      <td className="ops-num">
                        <input
                          className="ops-input ops-qty"
                          type="number"
                          name={`qty_${p.sku}`}
                          min="0"
                          step="1"
                          inputMode="numeric"
                          placeholder="0"
                          aria-label={`Quantity for ${p.name}`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="ops-inline mt-3">
              <label className="ops-field">
                <span className="ops-label">Payment</span>
                <select name="method" className="ops-select" defaultValue="Cash">
                  <option value="Cash">Cash</option>
                  <option value="GCash">GCash</option>
                </select>
              </label>
              <button type="submit" className="ops-btn ops-btn-primary">
                Charge
              </button>
            </div>
          </form>
        ) : (
          <Empty>No active products. Ask the owner to add products.</Empty>
        )}
        {shift.byProduct.length ? (
          <div className="ops-subsection">
            <p className="ops-label">Sold this shift</p>
            <div className="ops-list">
              {shift.byProduct.map((p) => (
                <div className="ops-item" key={p.name}>
                  <span>
                    {p.name} × {p.qty}
                  </span>
                  <b>{peso(p.amount)}</b>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Membership */}
      <div id="membership" className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>Check membership</h2>
        </div>
        <form method="get" action="/ops/desk" className="ops-inline">
          <label className="ops-field">
            <span className="ops-label">Name, phone or member ID</span>
            <input className="ops-input" name="q" defaultValue={q} placeholder="Search member" autoComplete="off" />
          </label>
          <button type="submit" className="ops-btn">
            Search
          </button>
        </form>
        {q && !results.length ? <Empty>No member found for “{q}”.</Empty> : null}
        {results.map((m) => (
          <div key={m.id} className="ops-subsection">
            <div className="ops-row">
              <div>
                <b>{m.name}</b> <Pill tone={memberStatusTone(m.status)}>{m.status.replace("_", " ")}</Pill>
                <div className="ops-muted">
                  {m.phone} · {m.plan || "no plan"} · {shortDate(m.start)} → {shortDate(m.expiry) || "—"}
                  {m.days != null ? ` (${m.days < 0 ? `${Math.abs(m.days)}d ago` : `${m.days}d left`})` : ""}
                  {"coachingLeft" in m ? ` · coaching left ${m.coachingLeft}` : ""}
                </div>
              </div>
            </div>
            <form action={renewMemberAction} className="ops-form-row mt-2">
              <input type="hidden" name="_return" value={returnToSearch} />
              <input type="hidden" name="memberId" value={m.id} />
              <label className="ops-field">
                <span className="ops-label">Renew plan</span>
                <select className="ops-select" name="plan" defaultValue={m.plan || pricedPlans[0]?.name || ""} required>
                  {pricedPlans.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name} — {peso(p.price)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ops-field">
                <span className="ops-label">Start date</span>
                <input className="ops-input" type="date" name="startDate" defaultValue={m.renewFrom} />
              </label>
              <label className="ops-field">
                <span className="ops-label">Payment</span>
                <select className="ops-select" name="method" defaultValue="Cash" required>
                  {data.memberPayMethods.map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                  {isOwner ? <option value="none">None (already paid)</option> : null}
                </select>
              </label>
              <div className="ops-field flex items-end">
                <button type="submit" className="ops-btn ops-btn-primary ops-btn-block">
                  Renew
                </button>
              </div>
            </form>
          </div>
        ))}
      </div>

      <div className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>New member</h2>
        </div>
        {pricedPlans.length ? (
          <form action={addMemberAction}>
            <input type="hidden" name="_return" value={returnToSearch} />
            <div className="ops-form-row">
              <label className="ops-field">
                <span className="ops-label">Full name</span>
                <input className="ops-input" name="name" required autoComplete="off" />
              </label>
              <label className="ops-field">
                <span className="ops-label">Phone</span>
                <input className="ops-input" name="phone" required inputMode="tel" autoComplete="off" />
              </label>
              <label className="ops-field">
                <span className="ops-label">Email (optional)</span>
                <input className="ops-input" name="email" type="email" autoComplete="off" />
              </label>
              <label className="ops-field">
                <span className="ops-label">Plan</span>
                <select className="ops-select" name="plan" required>
                  {pricedPlans.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name} — {peso(p.price)} {p.coaching ? `· +${p.coaching} coaching` : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ops-field">
                <span className="ops-label">Start date</span>
                <input className="ops-input" type="date" name="startDate" defaultValue={today} />
              </label>
              <label className="ops-field">
                <span className="ops-label">Payment</span>
                <select className="ops-select" name="method" defaultValue="Cash" required>
                  {data.memberPayMethods.map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                  {isOwner ? <option value="none">None (already paid)</option> : null}
                </select>
              </label>
            </div>
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
              Add member
            </button>
          </form>
        ) : (
          <Empty>No membership plans with a price yet. Ask the owner to set plan prices in Settings.</Empty>
        )}
      </div>

      {/* Expiring */}
      {data.expiringSoon.length || data.expiredMembers.length ? (
        <div className="ops-card mt-3">
          <div className="ops-card-title">
            <h2>Membership attention</h2>
          </div>
          <div className="ops-grid-2">
            <div>
              <p className="ops-label">Expiring soon</p>
              {data.expiringSoon.length ? (
                data.expiringSoon.map((m) => (
                  <div className="ops-item" key={m.id}>
                    <div className="ops-item-main">
                      <b>{m.name}</b>
                      <small>
                        {m.phone} · {m.days != null ? `${m.days}d left` : ""} · {shortDate(m.expiry)}
                      </small>
                    </div>
                  </div>
                ))
              ) : (
                <Empty>None.</Empty>
              )}
            </div>
            <div>
              <p className="ops-label">Expired in last 7 days</p>
              {data.expiredMembers.length ? (
                data.expiredMembers.map((m) => (
                  <div className="ops-item" key={m.id}>
                    <div className="ops-item-main">
                      <b>{m.name}</b>
                      <small>
                        {m.phone} · {m.days != null ? `${Math.abs(m.days)}d ago` : ""} · {shortDate(m.expiry)}
                      </small>
                    </div>
                  </div>
                ))
              ) : (
                <Empty>None.</Empty>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Staff expense */}
      <div id="expense" className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>Staff expense</h2>
          <span className="ops-muted">Recorded under this shift</span>
        </div>
        <form action={staffExpenseAction}>
          <input type="hidden" name="_return" value="/ops/desk" />
          <div className="ops-form-row">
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
          <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
            Record expense
          </button>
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

      {/* Payments + end shift */}
      <div id="end-shift" className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>Shift payments &amp; end shift</h2>
        </div>
        {shift.payments.length ? (
          <div className="ops-list mb-3">
            {shift.payments.map((p, i) => (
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
          <Empty>No membership or coaching payments in this shift.</Empty>
        )}
        <div className="ops-kv">
          <span>Cash sales</span>
          <b>{peso(shift.cashSales)}</b>
        </div>
        <div className="ops-kv">
          <span>Cash expenses</span>
          <b>−{peso(shift.cashExpenses)}</b>
        </div>
        <div className="ops-kv total">
          <span>Expected cash in drawer</span>
          <b>{peso(shift.expectedCash)}</b>
        </div>
        <form action={endShiftAction}>
          <input type="hidden" name="_return" value="/ops/desk" />
          <input type="hidden" name="shiftId" value={shift.id} />
          <div className="ops-form-row">
            <label className="ops-field">
              <span className="ops-label">Actual cash counted</span>
              <input className="ops-input" type="number" name="actualCash" min="0" step="0.01" required inputMode="decimal" />
            </label>
            <label className="ops-field">
              <span className="ops-label">Notes (optional)</span>
              <input className="ops-input" name="notes" />
            </label>
          </div>
          <button type="submit" className="ops-btn ops-btn-danger ops-btn-block mt-3">
            Submit shift
          </button>
        </form>
      </div>
    </OpsShell>
  );
}
