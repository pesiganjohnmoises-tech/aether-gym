import { connection } from "next/server";
import OpsShell from "@/components/ops/OpsShell";
import { Empty } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { activity } from "@/lib/ops/core";
import { first, type OpsPageProps } from "@/lib/ops/ui";

export const instant = false;

export default async function ActivityPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const rows = await activity(200);

  return (
    <OpsShell user={user} active="activity" msg={first(sp.msg)} error={first(sp.error)}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Activity</h1>
          <p className="ops-sub">Latest {rows.length} actions · newest first</p>
        </div>
      </div>
      <div className="ops-card">
        {rows.length ? (
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Action</th>
                  <th>Summary</th>
                  <th>User</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td className="ops-nowrap">{r.when}</td>
                    <td className="ops-nowrap">{r.action}</td>
                    <td>{r.summary}</td>
                    <td className="ops-nowrap">{r.user || "—"}</td>
                    <td>{r.reason || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No activity yet.</Empty>
        )}
      </div>
    </OpsShell>
  );
}
