import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { getTreasury } from "@/lib/ops/treasury";
import { todayManila } from "@/lib/ops/dates";
import { first, peso, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import {
  saveTreasurySettingsAction,
  saveTreasuryAdjustmentAction,
  voidTreasuryAdjustmentAction,
} from "@/lib/ops/actions";

export const instant = false;

function signedPeso(n: number): string {
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${peso(Math.abs(n))}`;
}

export default async function TreasuryPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const editOpening = first(sp.editOpening) === "1";
  const voidId = first(sp.void);

  const data = await getTreasury();
  const { settings, totals, movements, excluded } = data;
  const today = todayManila();
  const showSettingsForm = !settings.configured || editOpening;
  const voidTarget = voidId
    ? movements.find((m) => m.kind === "adjustment" && m.id === voidId && m.status === "ACTIVE") || null
    : null;

  return (
    <OpsShell user={user} active="treasury" msg={msg} error={error}>
      <div className="treasury-page">
        <div className="ops-head">
          <div>
            <h1 className="ops-h1">Treasury</h1>
            <p className="ops-sub">
              {settings.configured
                ? `Cash & GCash balances since ${shortDate(settings.openingDate)}`
                : "Set your opening Cash and GCash balances to start tracking."}
            </p>
          </div>
        </div>

        <div className="ops-card">
          <div className="ops-card-title">
            <h2>{settings.configured ? "Opening balances" : "Set opening balances"}</h2>
            {settings.configured ? (
              editOpening ? (
                <Link href="/ops/treasury" className="ops-btn ops-btn-sm">
                  Close
                </Link>
              ) : (
                <Link href="/ops/treasury?editOpening=1" className="ops-btn ops-btn-sm">
                  Edit
                </Link>
              )
            ) : null}
          </div>
          {showSettingsForm ? (
            <form action={saveTreasurySettingsAction}>
              <input type="hidden" name="_return" value="/ops/treasury" />
              <div className="ops-form-row">
                <label className="ops-field">
                  <span className="ops-label">Opening date</span>
                  <input
                    className="ops-input"
                    type="date"
                    name="openingDate"
                    defaultValue={settings.openingDate}
                    required
                  />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Opening cash</span>
                  <input
                    className="ops-input"
                    type="number"
                    name="openingCash"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    defaultValue={settings.openingCash}
                    required
                  />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Opening GCash</span>
                  <input
                    className="ops-input"
                    type="number"
                    name="openingGcash"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    defaultValue={settings.openingGcash}
                    required
                  />
                </label>
              </div>
              <p className="ops-form-note">
                Opening balances are the starting point <b>before</b> transactions dated on or after this date.
                Earlier records are ignored, and Cash/GCash income, expenses, and adjustments from this date onward
                update the balances automatically.
              </p>
              <button type="submit" className="ops-btn ops-btn-primary mt-3">
                Save opening balances
              </button>
            </form>
          ) : (
            <p className="ops-muted">
              As of the start of {shortDate(settings.openingDate)} · Cash {peso(settings.openingCash)} · GCash{" "}
              {peso(settings.openingGcash)}
              {settings.updatedAt ? ` · last updated ${settings.updatedAt}` : ""}
            </p>
          )}
        </div>

        {settings.configured ? (
          <>
            <div className="treasury-balances mt-3">
              <div className="treasury-card">
                <span>Cash on hand</span>
                <b>{peso(totals.cash)}</b>
                <small>
                  Opening {peso(settings.openingCash)} · Income {signedPeso(totals.cashIncome)} · Expenses{" "}
                  {signedPeso(totals.cashExpenses)} · Adjustments {signedPeso(totals.cashAdjustments)}
                </small>
              </div>
              <div className="treasury-card">
                <span>GCash</span>
                <b>{peso(totals.gcash)}</b>
                <small>
                  Opening {peso(settings.openingGcash)} · Income {signedPeso(totals.gcashIncome)} · Expenses{" "}
                  {signedPeso(totals.gcashExpenses)} · Adjustments {signedPeso(totals.gcashAdjustments)}
                </small>
              </div>
              <div className="treasury-card is-total">
                <span>Total cash + GCash</span>
                <b>{peso(totals.total)}</b>
                <small>
                  Opening {peso(settings.openingCash + settings.openingGcash)} · Net since opening{" "}
                  {signedPeso(totals.total - settings.openingCash - settings.openingGcash)}
                </small>
              </div>
            </div>

            {excluded.count ? (
              <p className="ops-muted mt-2">
                Not included in Cash/GCash balances: {excluded.count} record{excluded.count === 1 ? "" : "s"} totaling{" "}
                {peso(excluded.amount)} ({excluded.methods.join(", ")}).
              </p>
            ) : null}

            {voidTarget ? (
              <div id="void" className="ops-card mt-3">
                <div className="ops-card-title">
                  <h2>
                    Void adjustment · {voidTarget.account} {signedPeso(voidTarget.amount)}
                  </h2>
                  <Link href="/ops/treasury" className="ops-btn ops-btn-sm">
                    Close
                  </Link>
                </div>
                <p className="ops-muted mb-2">
                  {shortDate(voidTarget.date)} · {voidTarget.description}
                </p>
                <form action={voidTreasuryAdjustmentAction}>
                  <input type="hidden" name="_return" value="/ops/treasury" />
                  <input type="hidden" name="id" value={voidTarget.id} />
                  <label className="ops-field">
                    <span className="ops-label">Reason for voiding</span>
                    <input className="ops-input" name="reason" required placeholder="Why is this adjustment wrong?" />
                  </label>
                  <button type="submit" className="ops-btn ops-btn-danger mt-3">
                    Void adjustment
                  </button>
                </form>
              </div>
            ) : null}

            <div className="ops-card mt-3">
              <div className="ops-card-title">
                <h2>Adjust balance</h2>
                <span className="ops-muted">Cash / GCash adjustment</span>
              </div>
              <form action={saveTreasuryAdjustmentAction}>
                <input type="hidden" name="_return" value="/ops/treasury" />
                <div className="ops-form-row">
                  <label className="ops-field">
                    <span className="ops-label">Account</span>
                    <select className="ops-select" name="account" defaultValue="Cash">
                      <option value="Cash">Cash</option>
                      <option value="GCash">GCash</option>
                    </select>
                  </label>
                  <label className="ops-field">
                    <span className="ops-label">Direction</span>
                    <select className="ops-select" name="direction" defaultValue="add">
                      <option value="add">Add</option>
                      <option value="deduct">Deduct</option>
                    </select>
                  </label>
                  <label className="ops-field">
                    <span className="ops-label">Amount</span>
                    <input
                      className="ops-input"
                      type="number"
                      name="amount"
                      min="0.01"
                      step="0.01"
                      inputMode="decimal"
                      required
                    />
                  </label>
                  <label className="ops-field">
                    <span className="ops-label">Date</span>
                    <input
                      className="ops-input"
                      type="date"
                      name="date"
                      defaultValue={today}
                      min={settings.openingDate}
                      required
                    />
                  </label>
                  <label className="ops-field">
                    <span className="ops-label">Reason</span>
                    <input
                      className="ops-input"
                      name="reason"
                      required
                      placeholder="e.g. Owner withdrawal, bank deposit, correction"
                    />
                  </label>
                  <label className="ops-field">
                    <span className="ops-label">Note (optional)</span>
                    <input className="ops-input" name="notes" />
                  </label>
                </div>
                <button type="submit" className="ops-btn ops-btn-primary mt-3">
                  Save adjustment
                </button>
              </form>
            </div>

            <div className="ops-card mt-3">
              <div className="ops-card-title">
                <h2>Recent movements</h2>
                <span className="ops-muted">
                  {movements.length} since {shortDate(settings.openingDate)}
                </span>
              </div>
              {movements.length ? (
                <div className="ops-table-wrap">
                  <table className="ops-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Account</th>
                        <th>Source</th>
                        <th>Description</th>
                        <th className="ops-num">Amount</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {movements.slice(0, 100).map((m) => (
                        <tr key={m.id} className={m.status === "VOID" ? "ops-row-void" : undefined}>
                          <td className="ops-nowrap">
                            {shortDate(m.date)}
                            {m.time ? ` ${m.time}` : ""}
                          </td>
                          <td>{m.account}</td>
                          <td className="ops-nowrap">{m.source}</td>
                          <td>
                            {m.description}
                            {m.kind === "adjustment" && m.createdBy ? (
                              <div className="ops-muted">by {m.createdBy}</div>
                            ) : null}
                          </td>
                          <td
                            className={`ops-num treasury-movement-amount ${
                              m.amount >= 0 ? "treasury-in" : "treasury-out"
                            }`}
                          >
                            {signedPeso(m.amount)}
                          </td>
                          <td className="ops-num">
                            {m.kind === "adjustment" && m.status === "ACTIVE" ? (
                              <Link
                                href={`/ops/treasury?void=${encodeURIComponent(m.id)}#void`}
                                className="ops-btn ops-btn-sm ops-btn-danger"
                              >
                                Void
                              </Link>
                            ) : m.status === "VOID" ? (
                              <Pill tone="muted">VOID</Pill>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty>No movements since the opening date.</Empty>
              )}
              {movements.length > 100 ? (
                <p className="ops-muted mt-2">Showing the latest 100 of {movements.length} movements.</p>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
    </OpsShell>
  );
}
