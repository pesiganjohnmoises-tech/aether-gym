import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { listSales } from "@/lib/ops/sales";
import { first, peso, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import { editSaleAction } from "@/lib/ops/actions";

export const instant = false;

export default async function SalesPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const editId = first(sp.edit);

  const period = first(sp.period) || "custom";
  const from = first(sp.from);
  const to = first(sp.to);
  const sku = first(sp.sku);
  const staffId = first(sp.staffId);
  const category = first(sp.category);
  const showVoid = first(sp.showVoid) === "1";

  const data = await listSales({ period, from, to, sku, staffId, category, showVoid });

  const params = new URLSearchParams();
  if (period) params.set("period", period);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (sku) params.set("sku", sku);
  if (staffId) params.set("staffId", staffId);
  if (category) params.set("category", category);
  if (showVoid) params.set("showVoid", "1");
  const filterQuery = params.toString();
  const returnPath = `/ops/sales${filterQuery ? `?${filterQuery}` : ""}`;
  const editLink = (id: number) => {
    const p = new URLSearchParams(filterQuery);
    p.set("edit", String(id));
    return `/ops/sales?${p.toString()}`;
  };
  const editLine = editId ? data.sales.find((l) => String(l.id) === editId) || null : null;

  return (
    <OpsShell user={user} active="sales" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Sales</h1>
          <p className="ops-sub">
            {data.range.label} · {data.totals.lines} lines · {data.totals.units} units · {peso(data.totals.amount)}
          </p>
        </div>
      </div>

      <form method="get" action="/ops/sales" className="ops-card mb-3">
        <div className="ops-form-row">
          <label className="ops-field">
            <span className="ops-label">Period</span>
            <select className="ops-select" name="period" defaultValue={period}>
              <option value="custom">Custom dates</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">This week</option>
              <option value="month">This month</option>
              <option value="all">All time</option>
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
            <span className="ops-label">Product</span>
            <select className="ops-select" name="sku" defaultValue={sku}>
              <option value="">All products</option>
              {data.products.map((p) => (
                <option key={p.sku} value={p.sku}>
                  {p.name}
                  {p.active ? "" : " (inactive)"}
                </option>
              ))}
            </select>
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
            <span className="ops-label">Category</span>
            <select className="ops-select" name="category" defaultValue={category}>
              <option value="">All categories</option>
              {data.categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="ops-field">
            <span className="ops-label">Voided lines</span>
            <select className="ops-select" name="showVoid" defaultValue={showVoid ? "1" : ""}>
              <option value="">Hide</option>
              <option value="1">Show</option>
            </select>
          </label>
          <div className="ops-field flex items-end">
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block">
              Apply
            </button>
          </div>
        </div>
      </form>

      {editLine ? (
        <div className="ops-card mb-3">
          <div className="ops-card-title">
            <h2>Correct sale · {editLine.product}</h2>
            <Link href={returnPath} className="ops-btn ops-btn-sm">
              Close
            </Link>
          </div>
          <p className="ops-muted mb-2">
            {shortDate(editLine.date)} {editLine.time} · qty {editLine.qty} · {peso(editLine.amount)} · staff{" "}
            {editLine.staff || "—"}. The original line is marked VOID and a corrected line is added.
          </p>
          <form action={editSaleAction}>
            <input type="hidden" name="_return" value={returnPath} />
            <input type="hidden" name="id" value={editLine.id} />
            <div className="ops-form-row">
              <label className="ops-field">
                <span className="ops-label">Product</span>
                <select className="ops-select" name="sku" defaultValue={editLine.sku}>
                  {data.products
                    .filter((p) => p.active || p.sku === editLine.sku)
                    .map((p) => (
                      <option key={p.sku} value={p.sku}>
                        {p.name} — {peso(p.price)} ({p.qty} in stock)
                      </option>
                    ))}
                </select>
              </label>
              <label className="ops-field">
                <span className="ops-label">Correct quantity (0 removes)</span>
                <input
                  className="ops-input"
                  type="number"
                  name="qty"
                  min="0"
                  step="1"
                  required
                  defaultValue={editLine.qty}
                  inputMode="numeric"
                />
              </label>
              <label className="ops-field">
                <span className="ops-label">Reason</span>
                <input className="ops-input" name="reason" required />
              </label>
            </div>
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
              Save correction
            </button>
          </form>
        </div>
      ) : null}

      <div className="ops-card mb-3">
        <div className="ops-card-title">
          <h2>Product sales</h2>
          <span className="ops-muted">
            {data.truncated ? "Showing latest 1000 lines · " : ""}
            Cash {peso(data.paymentTotals.cash)} · Non-cash {peso(data.paymentTotals.nonCash)}
          </span>
        </div>
        {data.sales.length ? (
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th className="ops-num">Qty</th>
                  <th className="ops-num">Price</th>
                  <th className="ops-num">Amount</th>
                  <th>Staff</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.sales.map((l) => (
                  <tr key={l.id} className={l.status === "VOID" ? "ops-row-void" : undefined}>
                    <td className="ops-nowrap">
                      {shortDate(l.date)} {l.time}
                    </td>
                    <td>
                      {l.product}
                      {l.notes ? <div className="ops-muted">{l.notes}</div> : null}
                    </td>
                    <td>{l.category || "—"}</td>
                    <td className="ops-num">{l.qty}</td>
                    <td className="ops-num">{peso(l.price)}</td>
                    <td className="ops-num">{peso(l.amount)}</td>
                    <td>{l.staff || "—"}</td>
                    <td>{l.method}</td>
                    <td>
                      <Pill tone={l.status === "VOID" ? "muted" : l.status === "CORRECTED" ? "gold" : "ok"}>
                        {l.status}
                      </Pill>
                    </td>
                    <td className="ops-num">
                      {l.status !== "VOID" ? (
                        <Link href={editLink(l.id)} className="ops-btn ops-btn-sm">
                          Edit
                        </Link>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No sales in this range.</Empty>
        )}
        <p className="ops-note">
          Walk-in fees are not listed here. They appear in Shifts, Dashboard and Reports.
        </p>
      </div>

      <div className="ops-card">
        <div className="ops-card-title">
          <h2>Membership &amp; coaching payments</h2>
          <span className="ops-muted">{data.payments.length} shown</span>
        </div>
        {data.payments.length ? (
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Member</th>
                  <th>Item</th>
                  <th className="ops-num">Amount</th>
                  <th>Method</th>
                  <th>Staff</th>
                </tr>
              </thead>
              <tbody>
                {data.payments.map((p, i) => (
                  <tr key={i}>
                    <td className="ops-nowrap">
                      {shortDate(p.date)} {p.time}
                    </td>
                    <td>
                      <Pill tone="gold">{p.type}</Pill>
                    </td>
                    <td>{p.name || "—"}</td>
                    <td>{p.item}</td>
                    <td className="ops-num">{peso(p.amount)}</td>
                    <td>{p.method}</td>
                    <td>{p.staff || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No payments in this range.</Empty>
        )}
      </div>
    </OpsShell>
  );
}
