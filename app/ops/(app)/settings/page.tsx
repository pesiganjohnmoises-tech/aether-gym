import { connection } from "next/server";
import OpsShell from "@/components/ops/OpsShell";
import { requireRole } from "@/lib/ops/auth";
import { getSettings } from "@/lib/ops/core";
import { first, type OpsPageProps } from "@/lib/ops/ui";
import { saveSettingsAction } from "@/lib/ops/actions";

export const instant = false;

export default async function SettingsPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const settings = await getSettings();
  const rows = [
    ...settings.plans,
    ...Array.from({ length: 2 }, () => ({
      id: null as string | null,
      name: "",
      months: 1,
      price: 0,
      active: true,
      coaching: 0,
    })),
  ];

  return (
    <OpsShell user={user} active="settings" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Settings</h1>
          <p className="ops-sub">Walk-in fee, expiring window, plans, expense categories and coaches</p>
        </div>
      </div>

      <form action={saveSettingsAction}>
        <input type="hidden" name="_return" value="/ops/settings" />

        <div className="ops-card">
          <div className="ops-card-title">
            <h2>General</h2>
          </div>
          <div className="ops-form-row">
            <label className="ops-field">
              <span className="ops-label">Walk-in fee (₱)</span>
              <input
                className="ops-input"
                type="number"
                name="walkInFee"
                min="0"
                step="0.01"
                defaultValue={settings.walkInFee}
                required
              />
            </label>
            <label className="ops-field">
              <span className="ops-label">&ldquo;Expiring soon&rdquo; window (days)</span>
              <input
                className="ops-input"
                type="number"
                name="expiringDays"
                min="1"
                max="60"
                step="1"
                defaultValue={settings.expiringDays}
                required
              />
            </label>
            <label className="ops-field">
              <span className="ops-label">Coaches (comma or new line separated)</span>
              <textarea className="ops-textarea" name="coaches" defaultValue={settings.coaches.join(", ")} />
            </label>
            <label className="ops-field">
              <span className="ops-label">Owner expense categories (comma or new line separated)</span>
              <textarea className="ops-textarea" name="categories" defaultValue={settings.categories.join(", ")} />
            </label>
          </div>
          <p className="ops-muted mt-2">
            Payment methods (fixed): {settings.paymentMethods.join(", ")}. Staff expense categories are managed in
            Expenses → Staff categories.
          </p>
        </div>

        <div className="ops-card mt-3">
          <div className="ops-card-title">
            <h2>Membership plans</h2>
            <span className="ops-muted">Rename, reprice, add or deactivate</span>
          </div>
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Plan name</th>
                  <th>Months</th>
                  <th>Price</th>
                  <th>Coaching sessions</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p, i) => (
                  <tr key={p.id || `new-${i}`}>
                    <td>
                      <input type="hidden" name="plan_id" value={p.id || ""} />
                      <input
                        className="ops-input"
                        name="plan_name"
                        defaultValue={p.name}
                        placeholder={p.id ? "" : "New plan name"}
                        aria-label={`Plan ${i + 1} name`}
                      />
                    </td>
                    <td>
                      <input
                        className="ops-input ops-qty"
                        type="number"
                        name="plan_months"
                        min="1"
                        max="60"
                        defaultValue={p.months}
                        aria-label={`Plan ${i + 1} months`}
                      />
                    </td>
                    <td>
                      <input
                        className="ops-input ops-qty"
                        type="number"
                        name="plan_price"
                        min="0"
                        step="0.01"
                        defaultValue={p.price}
                        aria-label={`Plan ${i + 1} price`}
                      />
                    </td>
                    <td>
                      <input
                        className="ops-input ops-qty"
                        type="number"
                        name="plan_coaching"
                        min="0"
                        max="100"
                        defaultValue={p.coaching}
                        aria-label={`Plan ${i + 1} coaching sessions`}
                      />
                    </td>
                    <td>
                      <select
                        className="ops-select"
                        name="plan_active"
                        defaultValue={p.active ? "true" : "false"}
                        aria-label={`Plan ${i + 1} status`}
                      >
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="ops-muted mt-2">
            Blank rows are ignored. A plan with coaching sessions adds a coaching package when a member joins or renews.
          </p>
        </div>

        <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
          Save settings
        </button>
      </form>
    </OpsShell>
  );
}
