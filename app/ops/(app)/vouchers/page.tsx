import { connection } from "next/server";
import OpsShell from "@/components/ops/OpsShell";
import CopyCodeButton from "@/components/ops/CopyCodeButton";
import SubmitButton from "@/components/ops/SubmitButton";
import { Empty, Pill, type PillTone } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { listVouchers } from "@/lib/ops/vouchers";
import type { VoucherStatus } from "@/lib/ops/vouchers-calc";
import { addDays, todayManila } from "@/lib/ops/dates";
import { first, peso, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import { generateVouchersAction, setVoucherActiveAction } from "@/lib/ops/actions";

const STATUS_META: Record<VoucherStatus, { label: string; tone: PillTone }> = {
  active: { label: "Active", tone: "ok" },
  upcoming: { label: "Upcoming", tone: "gold" },
  expired: { label: "Expired", tone: "muted" },
  used_up: { label: "Used up", tone: "warn" },
  disabled: { label: "Disabled", tone: "err" },
};

export default async function VouchersPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const today = todayManila();
  const defaultUntil = addDays(today, 30);
  const vouchers = await listVouchers();

  return (
    <OpsShell user={user} active="vouchers" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Vouchers</h1>
          <p className="ops-sub">Generate random 5-character seasonal voucher codes</p>
        </div>
      </div>

      <div className="ops-card">
        <div className="ops-card-title">
          <h2>Generate voucher codes</h2>
          <span className="ops-muted">5 characters: A–Z and 0–9</span>
        </div>
        <form action={generateVouchersAction}>
          <input type="hidden" name="_return" value="/ops/vouchers" />
          <div className="ops-form-row">
            <label className="ops-field">
              <span className="ops-label">Discount type</span>
              <select className="ops-select" name="discountType" defaultValue="amount">
                <option value="amount">Fixed ₱ off</option>
                <option value="percent">Percent % off</option>
              </select>
            </label>
            <label className="ops-field">
              <span className="ops-label">Discount value</span>
              <input
                className="ops-input"
                type="number"
                name="discountValue"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                required
              />
            </label>
            <label className="ops-field">
              <span className="ops-label">Valid from</span>
              <input className="ops-input" type="date" name="validFrom" defaultValue={today} required />
            </label>
            <label className="ops-field">
              <span className="ops-label">Valid until</span>
              <input className="ops-input" type="date" name="validUntil" defaultValue={defaultUntil} required />
            </label>
            <label className="ops-field">
              <span className="ops-label">Max uses per code (optional)</span>
              <input className="ops-input" type="number" name="maxUses" min="1" step="1" inputMode="numeric" placeholder="Unlimited" />
            </label>
            <label className="ops-field">
              <span className="ops-label">How many codes?</span>
              <input
                className="ops-input"
                type="number"
                name="quantity"
                min="1"
                max="100"
                step="1"
                inputMode="numeric"
                defaultValue="5"
                required
              />
            </label>
            <div className="ops-field">
              <span className="ops-label">Applies to</span>
              <div className="flex flex-wrap gap-x-4 gap-y-2 min-h-[44px] items-center">
                <label className="flex items-center gap-2 text-[13px]">
                  <input type="checkbox" name="appliesWalkin" value="true" defaultChecked /> Walk-in
                </label>
                <label className="flex items-center gap-2 text-[13px]">
                  <input type="checkbox" name="appliesMembership" value="true" defaultChecked /> Membership (new +
                  renewal)
                </label>
              </div>
            </div>
            <label className="ops-field">
              <span className="ops-label">Notes (optional)</span>
              <input className="ops-input" name="notes" placeholder="e.g. December promo" />
            </label>
          </div>
          <SubmitButton className="ops-btn ops-btn-primary mt-3" pendingText="Generating codes…">
            Generate codes
          </SubmitButton>
        </form>
      </div>

      <div className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>Voucher codes</h2>
          <span className="ops-muted">
            {vouchers.length} code{vouchers.length === 1 ? "" : "s"}
          </span>
        </div>
        {vouchers.length ? (
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Discount</th>
                  <th>Applies to</th>
                  <th>Validity</th>
                  <th className="ops-num">Uses</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {vouchers.map((v) => {
                  const meta = STATUS_META[v.status];
                  return (
                    <tr key={v.id}>
                      <td className="ops-nowrap">
                        <span className="voucher-code">{v.code}</span>{" "}
                        <CopyCodeButton code={v.code} />
                      </td>
                      <td className="ops-nowrap">
                        {v.discountType === "percent" ? `${v.discountValue}%` : peso(v.discountValue)} off
                      </td>
                      <td>
                        {v.appliesWalkin && v.appliesMembership
                          ? "Walk-in + Membership"
                          : v.appliesWalkin
                            ? "Walk-in"
                            : "Membership"}
                      </td>
                      <td className="ops-nowrap">
                        {shortDate(v.validFrom)} – {shortDate(v.validUntil)}
                      </td>
                      <td className="ops-num">
                        {v.uses} / {v.maxUses == null ? "∞" : v.maxUses}
                      </td>
                      <td>
                        <Pill tone={meta.tone}>{meta.label}</Pill>
                        {v.notes ? <div className="ops-muted">{v.notes}</div> : null}
                      </td>
                      <td className="ops-num">
                        <form action={setVoucherActiveAction}>
                          <input type="hidden" name="_return" value="/ops/vouchers" />
                          <input type="hidden" name="id" value={v.id} />
                          <input type="hidden" name="active" value={v.active ? "false" : "true"} />
                          <SubmitButton
                            className={`ops-btn ops-btn-sm${v.active ? " ops-btn-danger" : ""}`}
                            pendingText={v.active ? "Disabling…" : "Enabling…"}
                          >
                            {v.active ? "Disable" : "Enable"}
                          </SubmitButton>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No voucher codes yet. Generate your first batch above.</Empty>
        )}
      </div>
    </OpsShell>
  );
}
