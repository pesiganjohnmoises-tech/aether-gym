import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill, memberStatusTone } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { getPlans } from "@/lib/ops/core";
import { listMemberViews } from "@/lib/ops/members";
import { todayManila } from "@/lib/ops/dates";
import { first, peso, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import { addMemberAction, deleteMemberAction, updateMemberAction } from "@/lib/ops/actions";

export const instant = false;

const FILTERS = [
  { id: "", label: "All" },
  { id: "active", label: "Active" },
  { id: "expiring_soon", label: "Expiring soon" },
  { id: "expired", label: "Expired" },
  { id: "inactive", label: "Inactive" },
];

export default async function MembersPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const filter = first(sp.filter);
  const q = first(sp.q).trim().toLowerCase();
  const editId = first(sp.edit);

  const views = await listMemberViews();
  const plans = await getPlans(true);
  const activePlans = plans.filter((p) => p.active);
  const today = todayManila();

  const counts = {
    all: views.length,
    active: views.filter((v) => v.status === "ACTIVE" || v.status === "EXPIRING_SOON").length,
    expiring_soon: views.filter((v) => v.status === "EXPIRING_SOON").length,
    expired: views.filter((v) => v.status === "EXPIRED").length,
    inactive: views.filter((v) => v.status === "INACTIVE").length,
  };

  const list = views
    .filter((v) => {
      if (filter === "active") return v.status === "ACTIVE" || v.status === "EXPIRING_SOON";
      if (filter === "expiring_soon") return v.status === "EXPIRING_SOON";
      if (filter === "expired") return v.status === "EXPIRED";
      if (filter === "inactive") return v.status === "INACTIVE";
      return true;
    })
    .filter((v) => !q || v.name.toLowerCase().includes(q) || v.phone.includes(q) || v.id.toLowerCase().includes(q));

  const editMember = editId ? views.find((v) => v.id === editId) || null : null;
  const editPlanOptions = editMember && !plans.some((p) => p.name === editMember.plan) && editMember.plan
    ? [editMember.plan, ...plans.map((p) => p.name)]
    : plans.map((p) => p.name);
  const filterQuery = (id: string) =>
    `/ops/members?${new URLSearchParams({ ...(id ? { filter: id } : {}), ...(q ? { q } : {}) }).toString()}`;

  return (
    <OpsShell user={user} active="members" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Members</h1>
          <p className="ops-sub">
            {counts.active} active · {counts.expiring_soon} expiring soon · {counts.expired} expired · {counts.inactive} inactive
          </p>
        </div>
      </div>

      <div className="ops-tabs">
        {FILTERS.map((f) => (
          <Link key={f.id} href={filterQuery(f.id)} aria-current={(filter || "") === f.id ? "page" : undefined}>
            {f.label} ({counts[(f.id || "all") as keyof typeof counts]})
          </Link>
        ))}
      </div>

      <form method="get" action="/ops/members" className="ops-inline mb-3">
        {filter ? <input type="hidden" name="filter" value={filter} /> : null}
        <label className="ops-field">
          <span className="ops-label">Search members</span>
          <input className="ops-input" name="q" defaultValue={q} placeholder="Name, phone or ID" autoComplete="off" />
        </label>
        <button type="submit" className="ops-btn">
          Search
        </button>
        {q || filter ? (
          <Link href="/ops/members" className="ops-btn">
            Clear
          </Link>
        ) : null}
      </form>

      {editMember ? (
        <div className="ops-card mb-3">
          <div className="ops-card-title">
            <h2>Edit member · {editMember.name}</h2>
            <Link href="/ops/members" className="ops-btn ops-btn-sm">
              Close
            </Link>
          </div>
          <form action={updateMemberAction}>
            <input type="hidden" name="_return" value="/ops/members" />
            <input type="hidden" name="id" value={editMember.id} />
            <div className="ops-form-row">
              <label className="ops-field">
                <span className="ops-label">Name</span>
                <input className="ops-input" name="name" defaultValue={editMember.name} required />
              </label>
              <label className="ops-field">
                <span className="ops-label">Phone</span>
                <input className="ops-input" name="phone" defaultValue={editMember.phone} required inputMode="tel" />
              </label>
              <label className="ops-field">
                <span className="ops-label">Plan</span>
                <select className="ops-select" name="plan" defaultValue={editMember.plan}>
                  {editPlanOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ops-field">
                <span className="ops-label">Start date</span>
                <input className="ops-input" type="date" name="startDate" defaultValue={editMember.start} required />
              </label>
              <label className="ops-field">
                <span className="ops-label">Expiry date</span>
                <input className="ops-input" type="date" name="expiryDate" defaultValue={editMember.expiry} required />
              </label>
              <label className="ops-field">
                <span className="ops-label">Status</span>
                <select className="ops-select" name="status" defaultValue={editMember.status === "INACTIVE" ? "inactive" : "active"}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
              <label className="ops-field">
                <span className="ops-label">Reason for change</span>
                <input className="ops-input" name="reason" required placeholder="e.g. Corrected expiry" />
              </label>
            </div>
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
              Save member
            </button>
          </form>
          <form action={deleteMemberAction} className="ops-inline mt-3">
            <input type="hidden" name="_return" value="/ops/members" />
            <input type="hidden" name="id" value={editMember.id} />
            <label className="ops-field">
              <span className="ops-label">Reason for deleting</span>
              <input className="ops-input" name="reason" required placeholder="Deleting removes the member row only" />
            </label>
            <button type="submit" className="ops-btn ops-btn-danger">
              Delete member
            </button>
          </form>
        </div>
      ) : null}

      <details className="ops-card mb-3">
        <summary>Add member</summary>
        <div className="ops-details-body">
          <form action={addMemberAction}>
            <input type="hidden" name="_return" value="/ops/members" />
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
                <input className="ops-input" name="email" type="email" />
              </label>
              <label className="ops-field">
                <span className="ops-label">Plan</span>
                <select className="ops-select" name="plan" required>
                  {activePlans.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name} — {peso(p.price)}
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
                <select className="ops-select" name="method" defaultValue="Cash">
                  <option value="Cash">Cash</option>
                  <option value="GCash">GCash</option>
                  <option value="none">None (already paid)</option>
                </select>
              </label>
            </div>
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
              Add member
            </button>
          </form>
        </div>
      </details>

      <div className="ops-card">
        <div className="ops-card-title">
          <h2>Member list</h2>
          <span className="ops-muted">{list.length} shown</span>
        </div>
        {list.length ? (
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Plan</th>
                  <th>Start</th>
                  <th>Expiry</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <b>{m.name}</b>
                      <div className="ops-muted">
                        {m.phone} · {m.id}
                      </div>
                    </td>
                    <td>{m.plan || "—"}</td>
                    <td className="ops-nowrap">{shortDate(m.start)}</td>
                    <td className="ops-nowrap">{shortDate(m.expiry)}</td>
                    <td>
                      <Pill tone={memberStatusTone(m.status)}>{m.status.replace("_", " ")}</Pill>
                      {m.days != null ? (
                        <div className="ops-muted">{m.days < 0 ? `${Math.abs(m.days)}d ago` : `${m.days}d left`}</div>
                      ) : null}
                    </td>
                    <td className="ops-num">
                      <Link
                        href={`/ops/members?${new URLSearchParams({
                          ...(filter ? { filter } : {}),
                          ...(q ? { q } : {}),
                          edit: m.id,
                        }).toString()}`}
                        className="ops-btn ops-btn-sm"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No members match.</Empty>
        )}
      </div>
    </OpsShell>
  );
}
