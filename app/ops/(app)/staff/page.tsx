import { connection } from "next/server";
import Link from "next/link";
import OpsShell from "@/components/ops/OpsShell";
import { Empty, Pill } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { listStaff } from "@/lib/ops/staff";
import { formatManilaDateTime } from "@/lib/ops/dates";
import { first, type OpsPageProps } from "@/lib/ops/ui";
import { saveStaffAction } from "@/lib/ops/actions";

export const instant = false;

export default async function StaffPage({ searchParams }: OpsPageProps) {
  await connection();
  const user = await requireRole("owner");
  const sp = await searchParams;
  const msg = first(sp.msg);
  const error = first(sp.error);
  const editId = first(sp.edit);
  const staff = await listStaff();
  const edit = editId ? staff.find((s) => s.id === editId) || null : null;

  return (
    <OpsShell user={user} active="staff" msg={msg} error={error}>
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">Staff</h1>
          <p className="ops-sub">{staff.length} accounts · owner, attendants and coaches</p>
        </div>
      </div>

      {edit ? (
        <div className="ops-card mb-3">
          <div className="ops-card-title">
            <h2>Edit staff · {edit.name}</h2>
            <Link href="/ops/staff" className="ops-btn ops-btn-sm">
              Close
            </Link>
          </div>
          <form action={saveStaffAction}>
            <input type="hidden" name="_return" value="/ops/staff" />
            <input type="hidden" name="id" value={edit.id} />
            <div className="ops-form-row">
              <label className="ops-field">
                <span className="ops-label">Name</span>
                <input className="ops-input" name="name" defaultValue={edit.name} required />
              </label>
              <label className="ops-field">
                <span className="ops-label">Username (optional)</span>
                <input className="ops-input" name="username" defaultValue={edit.username} autoCapitalize="none" />
              </label>
              {edit.role === "owner" ? (
                <div className="ops-field">
                  <span className="ops-label">Role</span>
                  <p className="ops-input flex items-center">Owner (fixed)</p>
                </div>
              ) : (
                <label className="ops-field">
                  <span className="ops-label">Role</span>
                  <select className="ops-select" name="role" defaultValue={edit.role}>
                    <option value="attendant">Attendant</option>
                    <option value="coach">Coach</option>
                  </select>
                </label>
              )}
              <label className="ops-field">
                <span className="ops-label">New password (optional)</span>
                <input className="ops-input" type="password" name="password" autoComplete="new-password" placeholder="Leave blank to keep" />
              </label>
              {edit.role !== "owner" ? (
                <label className="ops-field">
                  <span className="ops-label">Status</span>
                  <select className="ops-select" name="active" defaultValue={edit.active ? "true" : "false"}>
                    <option value="true">Active</option>
                    <option value="false">Inactive (cannot log in)</option>
                  </select>
                </label>
              ) : null}
            </div>
            <p className="ops-form-note">
              Changing the name, username, role, password or status logs that staff member out of their devices.
            </p>
            <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
              Save staff
            </button>
          </form>
        </div>
      ) : null}

      <details className="ops-card ops-details mb-3">
        <summary>Add staff or coach</summary>
        <form action={saveStaffAction} className="ops-details-body">
          <input type="hidden" name="_return" value="/ops/staff" />
          <div className="ops-form-row">
            <label className="ops-field">
              <span className="ops-label">Name</span>
              <input className="ops-input" name="name" required autoComplete="off" />
            </label>
            <label className="ops-field">
              <span className="ops-label">Username (optional)</span>
              <input className="ops-input" name="username" autoCapitalize="none" autoComplete="off" placeholder="3-30 letters, numbers, . _ -" />
            </label>
            <label className="ops-field">
              <span className="ops-label">Role</span>
              <select className="ops-select" name="role" defaultValue="attendant">
                <option value="attendant">Attendant (front desk)</option>
                <option value="coach">Coach (coaching sessions only)</option>
              </select>
            </label>
            <label className="ops-field">
              <span className="ops-label">Password</span>
              <input className="ops-input" type="password" name="password" required minLength={4} autoComplete="new-password" />
            </label>
          </div>
          <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
            Add account
          </button>
        </form>
      </details>

      <div className="ops-card">
        <div className="ops-card-title">
          <h2>Staff accounts</h2>
        </div>
        <div className="ops-table-wrap">
          <table className="ops-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last login</th>
                <th>Created</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id}>
                  <td>
                    <b>{s.name}</b>
                    <div className="ops-muted">{s.id}</div>
                  </td>
                  <td>{s.username || "—"}</td>
                  <td>
                    <Pill tone={s.role === "owner" ? "gold" : s.role === "coach" ? "warn" : "muted"}>{s.role}</Pill>
                  </td>
                  <td>
                    <Pill tone={s.active ? "ok" : "muted"}>{s.active ? "Active" : "Inactive"}</Pill>
                  </td>
                  <td className="ops-nowrap">{s.lastLogin ? formatManilaDateTime(s.lastLogin) : "Never"}</td>
                  <td className="ops-nowrap">{formatManilaDateTime(s.createdAt)}</td>
                  <td className="ops-num">
                    <Link href={`/ops/staff?edit=${encodeURIComponent(s.id)}`} className="ops-btn ops-btn-sm">
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!staff.length ? <Empty>No staff accounts yet.</Empty> : null}
      </div>
    </OpsShell>
  );
}
