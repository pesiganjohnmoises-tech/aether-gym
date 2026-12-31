import Link from "next/link";
import { connection } from "next/server";
import PrintButton from "@/components/ops/PrintButton";
import { requireRole } from "@/lib/ops/auth";
import { listMemberViews } from "@/lib/ops/members";
import { first, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import type { MemberView } from "@/lib/ops/types";

export const instant = false;

const FILTER_LABELS: Record<string, string> = {
  active: "Active (incl. expiring)",
  urgent: "Expiring & expired",
  expiring_soon: "Expiring soon",
  expired: "All expired",
  expired_over_7: "Expired over 7 days ago",
  inactive: "Inactive",
  all: "All members",
};

const SORT_LABELS: Record<string, string> = {
  expiry: "Expiration (earliest first)",
  expiryDesc: "Expiration (latest first)",
  name: "Name (A–Z)",
  newest: "Newest",
};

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

export default async function MembersPrintPage({ searchParams }: OpsPageProps) {
  await connection();
  await requireRole("owner");
  const sp = await searchParams;
  const filter = first(sp.filter) || "active";
  const q = first(sp.q).trim();
  const qLower = q.toLowerCase();
  const sort = SORT_LABELS[first(sp.sort)] ? first(sp.sort) : "expiry";
  const expiring7 = first(sp.expiring7) === "1";
  const expired7 = first(sp.expired7) === "1";

  const views = await listMemberViews();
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

  const groupLabel = expiring7 || expired7
    ? [expiring7 ? "Expiring within 7 days" : "", expired7 ? "Expired within the last 7 days" : ""].filter(Boolean).join(" or ")
    : FILTER_LABELS[filter] || FILTER_LABELS.active;
  const backParams = new URLSearchParams();
  if (first(sp.filter)) backParams.set("filter", first(sp.filter));
  if (q) backParams.set("q", q);
  if (first(sp.sort)) backParams.set("sort", first(sp.sort));
  if (expiring7) backParams.set("expiring7", "1");
  if (expired7) backParams.set("expired7", "1");

  return (
    <div className="mp-page">
      <div className="mp-toolbar no-print">
        <Link href={`/ops/members${backParams.toString() ? `?${backParams.toString()}` : ""}`} className="ops-btn ops-btn-sm">
          ← Back to members
        </Link>
        <PrintButton />
      </div>
      <h1>Monthly Members (30 days)</h1>
      <p className="mp-context">
        {groupLabel} · {SORT_LABELS[sort]}
        {q ? ` · Search: ${q}` : ""} · {list.length} members
      </p>
      <table className="mp-table">
        <colgroup>
          <col style={{ width: "45%" }} />
          <col style={{ width: "32%" }} />
          <col style={{ width: "23%" }} />
        </colgroup>
        <thead>
          <tr>
            <th>Name</th>
            <th>Membership Plan</th>
            <th>Expiration Date</th>
          </tr>
        </thead>
        <tbody>
          {list.length ? (
            list.map((m) => {
              const cls =
                m.status === "INACTIVE" || m.days == null ? "" : m.days < 0 ? "mp-expired" : m.days <= 7 ? "mp-expiring" : "";
              return (
                <tr key={m.id} className={cls}>
                  <td>{m.name}</td>
                  <td>{m.plan || "Not set"}</td>
                  <td>{m.expiry ? shortDate(m.expiry) : "Not set"}</td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={3}>No members match.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
