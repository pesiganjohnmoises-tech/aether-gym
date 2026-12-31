import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill, stockTone } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { allProducts, stockHistory } from "@/lib/ops/inventory";
import { first, peso, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import { adjustStockAction, restockAction, saveProductAction } from "@/lib/ops/actions";

export const instant = false;

export default async function InventoryPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const sku = first(sp.sku);
  const q = first(sp.q).trim();
  const qLower = q.toLowerCase();
  const showInactive = first(sp.showInactive) === "1";

  const all = await allProducts();
  const selected = sku ? all.find((p) => p.sku === sku) || null : null;
  const history = selected ? await stockHistory(selected.sku) : [];
  const returnPath = selected ? `/ops/inventory?sku=${encodeURIComponent(selected.sku)}` : "/ops/inventory";
  const statusOrder: Record<string, number> = { OUT: 0, CRITICAL: 1, LOW: 2, GOOD: 3 };
  const products = all
    .filter((p) => (showInactive || p.active) && (!qLower || p.name.toLowerCase().includes(qLower)))
    .sort(
      (a, b) =>
        (a.active === b.active ? 0 : a.active ? -1 : 1) ||
        (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9) ||
        a.name.localeCompare(b.name),
    );
  const categorySuggestions = Array.from(
    new Set([...all.map((p) => p.category).filter(Boolean), "Drinks", "Supplements", "Snacks", "Merchandise", "Other"]),
  ).sort();
  const filterQuery = new URLSearchParams({ ...(q ? { q } : {}), ...(showInactive ? { showInactive: "1" } : {}) }).toString();
  const listReturn = `/ops/inventory${filterQuery ? `?${filterQuery}` : ""}`;

  return (
    <OpsShell user={user} active="inventory" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Inventory</h1>
          <p className="ops-sub">
            {products.length} of {all.length} products shown ·{" "}
            {all.filter((p) => p.active && p.status !== "GOOD").length} active need restocking
          </p>
        </div>
      </div>

      <datalist id="invCats">
        {categorySuggestions.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>

      <form method="get" action="/ops/inventory" className="ops-inline mb-3">
        <label className="ops-field">
          <span className="ops-label">Search product</span>
          <input className="ops-input" name="q" defaultValue={q} placeholder="Product name" autoComplete="off" />
        </label>
        <label className="ops-field">
          <span className="ops-label">Inactive products</span>
          <select className="ops-select" name="showInactive" defaultValue={showInactive ? "1" : ""}>
            <option value="">Hide</option>
            <option value="1">Show</option>
          </select>
        </label>
        <button type="submit" className="ops-btn">
          Apply
        </button>
        {q || showInactive ? (
          <Link href="/ops/inventory" className="ops-btn">
            Clear
          </Link>
        ) : null}
      </form>

      {selected ? (
        <div className="ops-card mb-3">
          <div className="ops-card-title">
            <h2>
              {selected.name} · {selected.qty} in stock <Pill tone={stockTone(selected.status)}>{selected.status}</Pill>
            </h2>
            <Link href="/ops/inventory" className="ops-btn ops-btn-sm">
              Close
            </Link>
          </div>
          <p className="ops-muted mb-2">
            {selected.sku} · {selected.category} · price {peso(selected.price)} · alert at {selected.threshold} · last
            restock {selected.lastRestock ? shortDate(selected.lastRestock) : "—"}
          </p>

          <details className="ops-details" open>
            <summary>Edit product</summary>
            <form action={saveProductAction} className="ops-details-body">
              <input type="hidden" name="_return" value={returnPath} />
              <input type="hidden" name="sku" value={selected.sku} />
              <div className="ops-form-row">
                <label className="ops-field">
                  <span className="ops-label">Name</span>
                  <input className="ops-input" name="name" defaultValue={selected.name} required />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Category</span>
                  <input className="ops-input" name="category" list="invCats" defaultValue={selected.category} />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Price</span>
                  <input className="ops-input" type="number" name="price" min="0.01" step="0.01" defaultValue={selected.price} required />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Low-stock alert</span>
                  <input className="ops-input" type="number" name="threshold" min="0" step="1" defaultValue={selected.threshold} required />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Status</span>
                  <select className="ops-select" name="active" defaultValue={selected.active ? "true" : "false"}>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </label>
              </div>
              <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
                Save product
              </button>
            </form>
          </details>

          <div className="ops-grid-2 ops-subsection">
            <form action={restockAction}>
              <p className="ops-label">Restock</p>
              <input type="hidden" name="_return" value={returnPath} />
              <input type="hidden" name="sku" value={selected.sku} />
              <div className="ops-form-row">
                <label className="ops-field">
                  <span className="ops-label">Quantity to add</span>
                  <input className="ops-input" type="number" name="qty" min="1" step="1" required inputMode="numeric" />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Note</span>
                  <input className="ops-input" name="note" placeholder="e.g. Delivery" />
                </label>
              </div>
              <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
                Add stock
              </button>
            </form>

            <form action={adjustStockAction}>
              <p className="ops-label">Adjust stock count</p>
              <input type="hidden" name="_return" value={returnPath} />
              <input type="hidden" name="sku" value={selected.sku} />
              <div className="ops-form-row">
                <label className="ops-field">
                  <span className="ops-label">Actual count</span>
                  <input className="ops-input" type="number" name="count" min="0" step="1" defaultValue={selected.qty} required />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Reason</span>
                  <select className="ops-select" name="reason" required>
                    <option>Stock count correction</option>
                    <option>Damaged / expired</option>
                    <option>Used by gym</option>
                    <option>Missing</option>
                    <option>Other</option>
                  </select>
                </label>
                <label className="ops-field">
                  <span className="ops-label">Note (optional)</span>
                  <input className="ops-input" name="note" />
                </label>
              </div>
              <button type="submit" className="ops-btn ops-btn-block mt-3">
                Adjust stock
              </button>
            </form>
          </div>

          <div className="ops-subsection">
            <p className="ops-label">Stock history (latest 60)</p>
            {history.length ? (
              <div className="ops-table-wrap">
                <table className="ops-table">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Type</th>
                      <th className="ops-num">Change</th>
                      <th className="ops-num">Previous</th>
                      <th className="ops-num">New</th>
                      <th>Reason</th>
                      <th>By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((h, i) => (
                      <tr key={i}>
                        <td className="ops-nowrap">{h.when}</td>
                        <td>{h.type}</td>
                        <td className="ops-num">{h.change > 0 ? `+${h.change}` : h.change}</td>
                        <td className="ops-num">{h.prev}</td>
                        <td className="ops-num">{h.next}</td>
                        <td>{h.reason || "—"}</td>
                        <td>{h.user || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>No stock movements recorded yet.</Empty>
            )}
          </div>
        </div>
      ) : null}

      <details className="ops-card ops-details mb-3">
        <summary>Add product</summary>
        <form action={saveProductAction} className="ops-details-body">
          <input type="hidden" name="_return" value={listReturn} />
          <div className="ops-form-row">
            <label className="ops-field">
              <span className="ops-label">Product name</span>
              <input className="ops-input" name="name" required />
            </label>
            <label className="ops-field">
              <span className="ops-label">Category</span>
              <input className="ops-input" name="category" list="invCats" placeholder="Drinks" />
            </label>
            <label className="ops-field">
              <span className="ops-label">Sale price</span>
              <input className="ops-input" type="number" name="price" min="0.01" step="0.01" required inputMode="decimal" />
            </label>
            <label className="ops-field">
              <span className="ops-label">Low-stock alert</span>
              <input className="ops-input" type="number" name="threshold" min="0" step="1" defaultValue="5" required />
            </label>
            <label className="ops-field">
              <span className="ops-label">Starting stock</span>
              <input className="ops-input" type="number" name="qty" min="0" step="1" defaultValue="0" />
            </label>
          </div>
          <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
            Add product
          </button>
        </form>
      </details>

      <div className="ops-card">
        <div className="ops-card-title">
          <h2>Products</h2>
          <span className="ops-muted">{products.length} shown</span>
        </div>
        {products.length ? (
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th className="ops-num">Stock</th>
                  <th className="ops-num">Alert</th>
                  <th className="ops-num">Price</th>
                  <th>Status</th>
                  <th>Last restock</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.sku}>
                    <td>
                      <b>{p.name}</b>
                      <div className="ops-muted">{p.sku}</div>
                    </td>
                    <td>{p.category}</td>
                    <td className="ops-num">{p.qty}</td>
                    <td className="ops-num">{p.threshold}</td>
                    <td className="ops-num">{peso(p.price)}</td>
                    <td>
                      <Pill tone={stockTone(p.status)}>{p.status}</Pill>{" "}
                      {p.active ? null : <Pill tone="muted">INACTIVE</Pill>}
                    </td>
                    <td className="ops-nowrap">{p.lastRestock ? shortDate(p.lastRestock) : "—"}</td>
                    <td className="ops-num">
                      <Link href={`/ops/inventory?sku=${encodeURIComponent(p.sku)}`} className="ops-btn ops-btn-sm">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>{all.length ? "No products match." : "No products yet. Add your first product."}</Empty>
        )}
      </div>
    </OpsShell>
  );
}
