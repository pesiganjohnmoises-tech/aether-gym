import { connection } from "next/server";
import { redirect } from "next/navigation";
import OpsShell from "@/components/ops/OpsShell";
import DeskNav from "@/components/ops/DeskNav";
import { Empty, Pill, memberStatusTone } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { openShiftFor } from "@/lib/ops/core";
import { getDeskMembersData } from "@/lib/ops/shifts";
import { checkMembership } from "@/lib/ops/members";
import { todayManila } from "@/lib/ops/dates";
import { first, shortDate, type OpsPageProps } from "@/lib/ops/ui";
import { AddMemberForm, RenewMemberForm } from "@/components/ops/MembershipForms";

const DESK_HIDDEN_PLANS = new Set(["monthly 8 coaching", "monthly 12 coaching", "monthly 15 coaching"]);

export default async function DeskMembersPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner", "attendant");
  const sp = await searchParams;
  const open = await openShiftFor(user);
  if (!open) redirect("/ops/desk");

  const q = first(sp.q).trim();
  const msg = first(sp.msg);
  const error = first(sp.error);

  const [data, results] = await Promise.all([
    getDeskMembersData(),
    q ? checkMembership(q, user) : Promise.resolve([]),
  ]);
  const pricedPlans = data.plans.filter(
    (p) => p.price > 0 && !DESK_HIDDEN_PLANS.has(p.name.trim().toLowerCase().replace(/\s+/g, " ")),
  );
  const isOwner = user.role === "owner";
  const returnToSearch = q
    ? `/ops/desk/members?q=${encodeURIComponent(q)}#results`
    : "/ops/desk/members#results";

  return (
    <OpsShell user={user} active="desk" msg={msg} error={error}>
      <div className="ops-desk">
        <div className="ops-head">
          <div>
            <h1 className="ops-h1">Members</h1>
            <p className="ops-sub">{data.activeMembers} active members · search, renew, or add</p>
          </div>
        </div>

        <div className="ops-card">
          <div className="ops-card-title">
            <h2>Check membership</h2>
          </div>
          <form method="get" action="/ops/desk/members" className="ops-inline">
            <label className="ops-field">
              <span className="ops-label">Name, phone or member ID</span>
              <input className="ops-input" name="q" defaultValue={q} placeholder="Search member" autoComplete="off" />
            </label>
            <button type="submit" className="ops-btn">
              Search
            </button>
          </form>
        </div>

        <div id="results">
          {q && q.length < 2 ? <Empty>Type at least 2 characters to search.</Empty> : null}
          {q && q.length >= 2 && !results.length ? <Empty>No member found for “{q}”.</Empty> : null}
          {results.map((m) => (
            <div key={m.id} className="ops-card mt-3">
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
              <RenewMemberForm
                member={{ id: m.id, plan: m.plan, renewFrom: m.renewFrom }}
                plans={pricedPlans}
                payMethods={data.memberPayMethods}
                allowNone={isOwner}
                returnTo={returnToSearch}
              />
            </div>
          ))}
        </div>

        <details className="ops-card mt-3" id="new-member">
          <summary>New member</summary>
          <div className="mt-2">
            <AddMemberForm
              plans={pricedPlans}
              today={todayManila()}
              payMethods={data.memberPayMethods}
              allowNone={isOwner}
              returnTo="/ops/desk/members#new-member"
              showEmail
            />
          </div>
        </details>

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

        <DeskNav active="members" />
      </div>
    </OpsShell>
  );
}
