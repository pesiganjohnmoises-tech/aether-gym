import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { staffExpenseCategories } from "@/lib/ops/core";
import { listExpenses, staffCategoryExpenses } from "@/lib/ops/expenses";
import { todayManila } from "@/lib/ops/dates";
import { first, peso, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import { saveExpenseAction, saveStaffExpenseCategoryAction } from "@/lib/ops/actions";

export const instant = false;

export default async function ExpensesPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const tab = first(sp.tab) === "categories" ? "categories" : "expenses";
  const today = todayManila();

  const period = first(sp.period) || "month";
  const from = first(sp.from);
  const to = first(sp.to);
  const category = first(sp.category);
  const showVoid = first(sp.showVoid) === "1";
  const editId = first(sp.edit);

  const cats = await staffExpenseCategories();
  const data = await listExpenses({ period, from, to, category, showVoid });

  const params = new URLSearchParams();
  if (first(sp.period)) params.set("period", period);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (category) params.set("category", category);
  if (showVoid) params.set("showVoid", "1");
  if (tab === "categories") params.set("tab", "categories");
  const filterQuery = params.toString();
  const basePath = `/ops/expenses${filterQuery ? `?${filterQuery}` : ""}`;
  const catReturn = "/ops/expenses?tab=categories";

  const catView = first(sp.cat);
  let catData: Awaited<ReturnType<typeof staffCategoryExpenses>> | null = null;
  let catError = "";
  if (tab === "categories" && catView) {
    try {
      catData = await staffCategoryExpenses({ id: catView });
    } catch {
      catError = "Staff expense category not found.";
    }
  }
  const catViewPath = catData
    ? `/ops/expenses?tab=categories&cat=${encodeURIComponent(catData.category.id)}`
    : catReturn;

  // Resolve the edit target from whichever list is on screen (category view uses all dates).
  let editExpense = editId ? data.expenses.find((e) => e.id === editId) || null : null;
  if (!editExpense && editId && catData) {
    editExpense = catData.data.expenses.find((e) => e.id === editId) || null;
  }
  const editReturn = tab === "categories" ? catViewPath : basePath;
  const editLink = (id: string) => {
    const p = new URLSearchParams(filterQuery || (tab === "categories" ? "tab=categories" : ""));
    if (!p.has("period") && !p.has("from") && tab === "expenses") p.set("showVoid", "1");
    if (tab === "categories" && catView) p.set("cat", catView);
    p.set("edit", id);
    return `/ops/expenses?${p.toString()}`;
  };

  const editCatId = first(sp.editcat);
  const editCat = editCatId ? cats.find((c) => c.id === editCatId) || null : null;

  const editCard = editExpense ? (
    <div className="ops-card mb-3">
      <div className="ops-card-title">
        <h2>Edit expense · {editExpense.description}</h2>
        <Link href={editReturn} className="ops-btn ops-btn-sm">
          Close
        </Link>
      </div>
      <p className="ops-muted mb-2">
        Added by {editExpense.createdBy || "—"}
        {editExpense.updatedBy ? ` · last changed by ${editExpense.updatedBy}` : ""}
        {editExpense.updatedAt ? ` (${editExpense.updatedAt})` : ""}
      </p>
      <form action={saveExpenseAction}>
        <input type="hidden" name="_return" value={editReturn} />
        <input type="hidden" name="id" value={editExpense.id} />
        <div className="ops-form-row">
          <label className="ops-field">
            <span className="ops-label">Date</span>
            <input className="ops-input" type="date" name="date" defaultValue={editExpense.date} required />
          </label>
          <label className="ops-field">
            <span className="ops-label">Category</span>
            <select className="ops-select" name="category" defaultValue={editExpense.category} required>
              {Array.from(new Set([editExpense.category, ...data.categories])).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="ops-field">
            <span className="ops-label">Description</span>
            <input className="ops-input" name="description" defaultValue={editExpense.description} required />
          </label>
          <label className="ops-field">
            <span className="ops-label">Amount</span>
            <input
              className="ops-input"
              type="number"
              name="amount"
              min="0"
              step="0.01"
              defaultValue={editExpense.amount}
              required
            />
          </label>
          <label className="ops-field">
            <span className="ops-label">Method</span>
            <select className="ops-select" name="method" defaultValue={editExpense.method}>
              {data.paymentMethods.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="ops-field">
            <span className="ops-label">Notes</span>
            <input className="ops-input" name="notes" defaultValue={editExpense.notes} />
          </label>
          <label className="ops-field">
            <span className="ops-label">Reason for change</span>
            <input className="ops-input" name="reason" required />
          </label>
        </div>
        <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
          Save changes
        </button>
      </form>
      {editExpense.status !== "VOID" ? (
        <form action={saveExpenseAction} className="ops-inline ops-subsection">
          <input type="hidden" name="_return" value={editReturn} />
          <input type="hidden" name="id" value={editExpense.id} />
          <input type="hidden" name="void" value="true" />
          <label className="ops-field">
            <span className="ops-label">Reason for voiding</span>
            <input className="ops-input" name="reason" required />
          </label>
          <button type="submit" className="ops-btn ops-btn-danger">
            Void expense
          </button>
        </form>
      ) : null}
    </div>
  ) : null;

  return (
    <OpsShell user={user} active="expenses" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Expenses</h1>
          <p className="ops-sub">
            {tab === "expenses"
              ? `${data.range.label} · total ${peso(data.total)} · ${data.expenses.length} entries`
              : `${cats.length} staff expense categories`}
          </p>
        </div>
      </div>

      <div className="ops-tabs">
        <Link href="/ops/expenses" aria-current={tab === "expenses" ? "page" : undefined}>
          Expenses
        </Link>
        <Link href="/ops/expenses?tab=categories" aria-current={tab === "categories" ? "page" : undefined}>
          Staff categories
        </Link>
      </div>

      {tab === "expenses" ? (
        <>
          <form method="get" action="/ops/expenses" className="ops-card mb-3">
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
                <span className="ops-label">Voided</span>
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

          {editCard}

          <details className="ops-card ops-details mb-3">
            <summary>Add expense</summary>
            <form action={saveExpenseAction} className="ops-details-body">
              <input type="hidden" name="_return" value={basePath} />
              <div className="ops-form-row">
                <label className="ops-field">
                  <span className="ops-label">Date</span>
                  <input className="ops-input" type="date" name="date" defaultValue={today} required />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Category</span>
                  <select className="ops-select" name="category" required>
                    {data.categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="ops-field">
                  <span className="ops-label">Description</span>
                  <input className="ops-input" name="description" required />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Amount</span>
                  <input className="ops-input" type="number" name="amount" min="0" step="0.01" required inputMode="decimal" />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Method</span>
                  <select className="ops-select" name="method" defaultValue="Cash">
                    {data.paymentMethods.map((m) => (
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
                Save expense
              </button>
            </form>
          </details>

          {data.byCategory.length ? (
            <div className="ops-card mb-3">
              <div className="ops-card-title">
                <h2>By category</h2>
              </div>
              <div className="ops-grid">
                {data.byCategory.map((c) => (
                  <div className="ops-stat" key={c.category}>
                    <span>{c.category}</span>
                    <b>{peso(c.amount)}</b>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="ops-card">
            <div className="ops-card-title">
              <h2>Expense list</h2>
              <span className="ops-muted">Total {peso(data.total)}</span>
            </div>
            {data.expenses.length ? (
              <div className="ops-table-wrap">
                <table className="ops-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Category</th>
                      <th>Description</th>
                      <th className="ops-num">Amount</th>
                      <th>Method</th>
                      <th>Status</th>
                      <th>Recorded by</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {data.expenses.map((e) => (
                      <tr key={e.id} className={e.status === "VOID" ? "ops-row-void" : undefined}>
                        <td className="ops-nowrap">{shortDate(e.date)}</td>
                        <td>{e.category}</td>
                        <td>
                          {e.description}
                          {e.notes ? <div className="ops-muted">{e.notes}</div> : null}
                        </td>
                        <td className="ops-num">{peso(e.amount)}</td>
                        <td>{e.method}</td>
                        <td>
                          <Pill tone={e.status === "VOID" ? "muted" : "ok"}>{e.status}</Pill>
                        </td>
                        <td>{e.createdBy || "—"}</td>
                        <td className="ops-num">
                          {e.status !== "VOID" ? (
                            <Link href={editLink(e.id)} className="ops-btn ops-btn-sm">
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
              <Empty>No expenses in this range.</Empty>
            )}
          </div>
        </>
      ) : (
        <>
          {catError ? <p className="ops-notice ops-notice-err">{catError}</p> : null}
          {editCard}
          {catData ? (
            <div className="ops-card mb-3">
              <div className="ops-card-title">
                <h2>
                  {catData.category.name} · {peso(catData.data.total)}{" "}
                  <Pill tone={catData.category.active ? "ok" : "muted"}>
                    {catData.category.active ? "Active" : "Inactive"}
                  </Pill>
                </h2>
                <div className="ops-actions">
                  <Link href={`/ops/expenses?tab=categories&editcat=${encodeURIComponent(catData.category.id)}`} className="ops-btn ops-btn-sm">
                    Edit category
                  </Link>
                  <Link href={catReturn} className="ops-btn ops-btn-sm">
                    Back to categories
                  </Link>
                </div>
              </div>
              <p className="ops-muted mb-2">Total expenses (all dates, excluding void)</p>
              {catData.data.expenses.length ? (
                <div className="ops-table-wrap">
                  <table className="ops-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th className="ops-num">Amount</th>
                        <th>Method</th>
                        <th>Status</th>
                        <th>Recorded by</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {catData.data.expenses.map((e) => (
                        <tr key={e.id} className={e.status === "VOID" ? "ops-row-void" : undefined}>
                          <td className="ops-nowrap">{shortDate(e.date)}</td>
                          <td>
                            {e.description}
                            {e.notes ? <div className="ops-muted">{e.notes}</div> : null}
                          </td>
                          <td className="ops-num">{peso(e.amount)}</td>
                          <td>{e.method}</td>
                          <td>{e.status}</td>
                          <td>{e.createdBy || "—"}</td>
                          <td className="ops-num">
                            {e.status !== "VOID" ? (
                              <Link href={editLink(e.id)} className="ops-btn ops-btn-sm">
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
                <Empty>No expenses under this category yet.</Empty>
              )}
              {catData.category.active ? (
                <details className="ops-details ops-subsection">
                  <summary>Add expense under {catData.category.name}</summary>
                  <form action={saveExpenseAction} className="ops-details-body">
                    <input type="hidden" name="_return" value={catViewPath} />
                    <input type="hidden" name="category" value={catData.category.name} />
                    <div className="ops-form-row">
                      <label className="ops-field">
                        <span className="ops-label">Date</span>
                        <input className="ops-input" type="date" name="date" defaultValue={today} required />
                      </label>
                      <label className="ops-field">
                        <span className="ops-label">Description</span>
                        <input className="ops-input" name="description" required />
                      </label>
                      <label className="ops-field">
                        <span className="ops-label">Amount</span>
                        <input className="ops-input" type="number" name="amount" min="0" step="0.01" required inputMode="decimal" />
                      </label>
                      <label className="ops-field">
                        <span className="ops-label">Method</span>
                        <select className="ops-select" name="method" defaultValue="Cash">
                          {data.paymentMethods.map((m) => (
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
                      Save expense
                    </button>
                  </form>
                </details>
              ) : null}
            </div>
          ) : null}

          <div className="ops-card mb-3">
            <div className="ops-card-title">
              <h2>{editCat ? `Edit category · ${editCat.name}` : "Add staff expense category"}</h2>
              {editCat ? (
                <Link href={`/ops/expenses?tab=categories&cat=${encodeURIComponent(editCat.id)}`} className="ops-btn ops-btn-sm">
                  Cancel edit
                </Link>
              ) : null}
            </div>
            <form action={saveStaffExpenseCategoryAction}>
              <input
                type="hidden"
                name="_return"
                value={editCat ? `/ops/expenses?tab=categories&cat=${encodeURIComponent(editCat.id)}` : catReturn}
              />
              {editCat ? <input type="hidden" name="id" value={editCat.id} /> : null}
              <div className="ops-form-row">
                <label className="ops-field">
                  <span className="ops-label">Category name</span>
                  <input className="ops-input" name="name" defaultValue={editCat?.name || ""} required maxLength={80} />
                </label>
                <label className="ops-field">
                  <span className="ops-label">Status</span>
                  <select className="ops-select" name="active" defaultValue={editCat ? (editCat.active ? "true" : "false") : "true"}>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </label>
              </div>
              <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
                {editCat ? "Save category" : "Add category"}
              </button>
            </form>
          </div>

          <div className="ops-card">
            <div className="ops-card-title">
              <h2>Categories</h2>
              <span className="ops-muted">{cats.length}</span>
            </div>
            <div className="ops-list">
              {cats.map((c) => (
                <div className="ops-item" key={c.id}>
                  <div className="ops-item-main">
                    <b>
                      {c.name} <Pill tone={c.active ? "ok" : "muted"}>{c.active ? "Active" : "Inactive"}</Pill>
                    </b>
                    <small>{c.id}</small>
                  </div>
                  <div className="ops-actions">
                    <Link href={`/ops/expenses?tab=categories&cat=${encodeURIComponent(c.id)}`} className="ops-btn ops-btn-sm">
                      View / add
                    </Link>
                    <Link href={`/ops/expenses?tab=categories&editcat=${encodeURIComponent(c.id)}`} className="ops-btn ops-btn-sm">
                      Edit
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </OpsShell>
  );
}
