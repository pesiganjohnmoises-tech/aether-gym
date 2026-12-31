import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill, memberStatusTone } from "@/components/ops/bits";
import EditMemberForm from "@/components/ops/EditMemberForm";
import { AddMemberForm } from "@/components/ops/MembershipForms";
import { requireRole } from "@/lib/ops/auth";
import { getPlans } from "@/lib/ops/core";
import { listMemberViews } from "@/lib/ops/members";
import { todayManila } from "@/lib/ops/dates";
import { first, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import type { MemberView } from "@/lib/ops/types";

export const instant = false;

const FILTERS = [
  { id: "active", label: "Active" },
  { id: "urgent", label: "Urgent" },
  { id: "expiring_soon", label: "Expiring soon" },
  { id: "expired", label: "Expired" },
  { id: "expired_over_7", label: "Expired over 7 days" },
  { id: "inactive", label: "Inactive" },
  { id: "all", label: "All" },
];

const SORTS = [
  { id: "expiry", label: "Expiration (earliest first)" },
  { id: "expiryDesc", label: "Expiration (latest first)" },
  { id: "name", label: "Name (A–Z)" },
  { id: "newest", label: "Newest" },
];

function matchesFilter(m: MemberView, filter: string, expiring7: boolean, expired7: boolean): boolean {
  const dated = m.status !== "INACTIVE" && m.days != null;
  if (expiring7 || expired7) {
    return (
      dated &&
      ((expiring7 && (m.days as number) >= 0 && (m.days as number) <= 7) ||
        (expired7 && (m.days as number) >= -7 && (m.days as number) < 0))
    );
  }
  switch (filter) {
    case "all":
      return true;
    case "urgent":
      return m.status === "EXPIRING_SOON" || m.status === "EXPIRED";
    case "expired_over_7":
      return dated && (m.days as number) < -7;
    case "expiring_soon":
    case "expired":
    case "inactive":
      return m.status === filter.toUpperCase();
    case "active":
    default:
      return m.status === "ACTIVE" || m.status === "EXPIRING_SOON";
  }
}

function filterCount(views: MemberView[], id: string): number {
  if (id === "all") return views.length;
  return views.filter((v) => matchesFilter(v, id, false, false)).length;
}

function sortMembers(list: MemberView[], sort: string): MemberView[] {
  const byName = (a: MemberView, b: MemberView) => a.name.localeCompare(b.name);
  const sorted = list.slice();
  if (sort === "name") sorted.sort(byName);
  else if (sort === "newest") sorted.sort((a, b) => b.joinDate.localeCompare(a.joinDate) || byName(a, b));
  else if (sort === "expiryDesc") {
    sorted.sort((a, b) => {
      if (!a.expiry || !b.expiry) return a.expiry ? -1 : b.expiry ? 1 : byName(a, b);
      return b.expiry.localeCompare(a.expiry) || byName(a, b);
    });
  } else {
    sorted.sort((a, b) => {
      if (!a.expiry || !b.expiry) return a.expiry ? -1 : b.expiry ? 1 : byName(a, b);
      return a.expiry.localeCompare(b.expiry) || byName(a, b);
    });
  }
  return sorted;
}

export default async function MembersPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const filter = first(sp.filter) || "active";
  const q = first(sp.q).trim();
  const qLower = q.toLowerCase();
  const sort = SORTS.some((s) => s.id === first(sp.sort)) ? first(sp.sort) : "expiry";
  const expiring7 = first(sp.expiring7) === "1";
  const expired7 = first(sp.expired7) === "1";
  const editId = first(sp.edit);

  const views = await listMemberViews();
  const plans = await getPlans(true);
  const activePlans = plans.filter((p) => p.active);
  const today = todayManila();

  const list = sortMembers(
    views
      .filter((v) => matchesFilter(v, filter, expiring7, expired7))
      .filter(
        (v) =>
          !qLower ||
          v.name.toLowerCase().includes(qLower) ||
          v.phone.toLowerCase().includes(qLower) ||
          v.id.toLowerCase().includes(qLower),
      ),
    sort,
  );

  const editMember = editId ? views.find((v) => v.id === editId) || null : null;
  const editPlanOptions: { name: string; months: number | null }[] = plans.map((p) => ({
    name: p.name,
    months: p.months,
  }));
  if (editMember && editMember.plan && !editPlanOptions.some((p) => p.name === editMember.plan)) {
    editPlanOptions.unshift({ name: editMember.plan, months: null });
  }

  const queryParams = (overrides: Record<string, string> = {}) => {
    const p = new URLSearchParams();
    const vals: Record<string, string> = {
      filter: filter === "active" ? "" : filter,
      q,
      sort: sort === "expiry" ? "" : sort,
      expiring7: expiring7 ? "1" : "",
      expired7: expired7 ? "1" : "",
      ...overrides,
    };
    for (const [k, v] of Object.entries(vals)) if (v) p.set(k, v);
    return p.toString();
  };
  const href = (overrides: Record<string, string> = {}) => {
    const s = queryParams(overrides);
    return `/ops/members${s ? `?${s}` : ""}`;
  };
  const returnTo = href();
  const editHref = (id: string) => href({ edit: id });

  const planOptionsForAdd = activePlans.map((p) => ({
    name: p.name,
    months: p.months,
    price: p.price,
    coaching: p.coaching,
  }));

  return (
    <OpsShell user={user} active="members" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Members</h1>
          <p className="ops-sub">
            Showing {list.length} of {views.length} members
          </p>
        </div>
        <a href={`/ops/members/print?${queryParams()}`} target="_blank" rel="noreferrer" className="ops-btn ops-btn-sm">
          Export / Print
        </a>
      </div>

      <div className="ops-tabs">
        {FILTERS.map((f) => (
          <Link key={f.id} href={href({ filter: f.id, expiring7: "", expired7: "" })} aria-current={filter === f.id ? "page" : undefined}>
            {f.label} ({filterCount(views, f.id)})
          </Link>
        ))}
      </div>

      <form method="get" action="/ops/members" className="ops-card mb-3">
        <input type="hidden" name="filter" value={filter} />
        <div className="ops-form-row">
          <label className="ops-field">
            <span className="ops-label">Search</span>
            <input className="ops-input" name="q" defaultValue={q} placeholder="Name, phone or member no." autoComplete="off" />
          </label>
          <label className="ops-field">
            <span className="ops-label">Sort</span>
            <select className="ops-select" name="sort" defaultValue={sort}>
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <div className="ops-field">
            <span className="ops-label">Expiration filters</span>
            <div className="flex flex-wrap gap-x-4 gap-y-2 min-h-[44px] items-center">
              <label className="flex items-center gap-2 text-[13px]">
                <input type="checkbox" name="expiring7" value="1" defaultChecked={expiring7} /> Expiring within 7 days
              </label>
              <label className="flex items-center gap-2 text-[13px]">
                <input type="checkbox" name="expired7" value="1" defaultChecked={expired7} /> Expired in last 7 days
              </label>
            </div>
          </div>
          <div className="ops-field flex items-end">
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block">
              Apply
            </button>
          </div>
        </div>
        {expiring7 || expired7 ? (
          <p className="ops-muted mt-2">
            Expiration filters are active and replace the status filter.{" "}
            <Link href={href({ expiring7: "", expired7: "" })} className="dash-link">
              Clear expiration filters
            </Link>
          </p>
        ) : null}
      </form>

      {editMember ? (
        <div className="ops-card mb-3">
          <div className="ops-card-title">
            <h2>
              Edit member · {editMember.name}{" "}
              <Pill tone={memberStatusTone(editMember.status)}>{editMember.status.replace("_", " ")}</Pill>
            </h2>
            <Link href={href({ edit: "" })} className="ops-btn ops-btn-sm">
              Close
            </Link>
          </div>
          <p className="ops-muted mb-2">
            {editMember.plan || "No plan"} ·{" "}
            {editMember.days != null
              ? editMember.days < 0
                ? `Expired ${Math.abs(editMember.days)} day${Math.abs(editMember.days) === 1 ? "" : "s"} ago`
                : `Expires in ${editMember.days} day${editMember.days === 1 ? "" : "s"}`
              : editMember.status === "INACTIVE"
                ? "Membership inactive"
                : "No expiry date set"}
            {editMember.expiry ? ` · ${shortDate(editMember.expiry)}` : ""}
          </p>
          <EditMemberForm
            member={editMember}
            planOptions={editPlanOptions}
            today={today}
            returnTo={href({ edit: "" })}
          />
        </div>
      ) : null}

      <details className="ops-card ops-details mb-3">
        <summary>Add member</summary>
        <div className="ops-details-body">
          <AddMemberForm
            plans={planOptionsForAdd}
            today={today}
            payMethods={["Cash", "GCash"]}
            allowNone
            returnTo={returnTo}
            showEmail={false}
          />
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
                    <td className="ops-nowrap">{m.expiry ? shortDate(m.expiry) : "Not set"}</td>
                    <td>
                      <Pill tone={memberStatusTone(m.status)}>{m.status.replace("_", " ")}</Pill>
                      {m.days != null ? (
                        <div className="ops-muted">{m.days < 0 ? `${Math.abs(m.days)}d ago` : `${m.days}d left`}</div>
                      ) : null}
                    </td>
                    <td className="ops-num">
                      <Link href={editHref(m.id)} className="ops-btn ops-btn-sm">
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
