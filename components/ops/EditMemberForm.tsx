"use client";

import { useState } from "react";
import { expiryFor, renewalStart } from "@/lib/ops/dates";
import { deleteMemberAction, updateMemberAction } from "@/lib/ops/actions";
import type { MemberView } from "@/lib/ops/types";

const REASONS = [
  "Renewal",
  "Correction",
  "Complimentary extension",
  "Promotional extension",
  "Special arrangement",
  "Other",
];

export default function EditMemberForm({
  member,
  planOptions,
  today,
  returnTo,
}: {
  member: MemberView;
  planOptions: { name: string; months: number | null }[];
  today: string;
  returnTo: string;
}) {
  const monthsFor = (name: string) => planOptions.find((p) => p.name === name)?.months ?? null;
  const [planName, setPlanName] = useState(member.plan || planOptions[0]?.name || "");
  const [start, setStart] = useState(member.start);
  const [expiry, setExpiry] = useState(member.expiry);
  const [expiryTouched, setExpiryTouched] = useState(false);
  const [status, setStatus] = useState(member.status === "INACTIVE" ? "inactive" : "active");
  const [reason, setReason] = useState("Correction");

  const recalc = (nextPlan: string, nextStart: string) => {
    const m = monthsFor(nextPlan);
    if (m && nextStart) setExpiry(expiryFor(nextStart, m));
  };

  const onPlanChange = (value: string) => {
    setPlanName(value);
    if (!expiryTouched) recalc(value, start);
  };
  const onStartChange = (value: string) => {
    setStart(value);
    if (!expiryTouched) recalc(planName, value);
  };
  const onRenew = () => {
    const nextStart = renewalStart(member.expiry, today);
    setStart(nextStart);
    setStatus("active");
    setReason("Renewal");
    setExpiryTouched(false);
    const m = monthsFor(planName);
    if (m) setExpiry(expiryFor(nextStart, m));
  };

  return (
    <>
      <form action={updateMemberAction}>
        <input type="hidden" name="_return" value={returnTo} />
        <input type="hidden" name="id" value={member.id} />
        <div className="ops-form-row">
          <label className="ops-field">
            <span className="ops-label">Name</span>
            <input className="ops-input" name="name" defaultValue={member.name} required />
          </label>
          <label className="ops-field">
            <span className="ops-label">Phone</span>
            <input className="ops-input" name="phone" defaultValue={member.phone} required inputMode="tel" />
          </label>
          <label className="ops-field">
            <span className="ops-label">Plan</span>
            <select className="ops-select" name="plan" value={planName} onChange={(e) => onPlanChange(e.target.value)}>
              {planOptions.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="ops-field">
            <span className="ops-label">Start date</span>
            <input
              className="ops-input"
              type="date"
              name="startDate"
              value={start}
              onChange={(e) => onStartChange(e.target.value)}
              required
            />
          </label>
          <label className="ops-field">
            <span className="ops-label">Expiry date</span>
            <input
              className="ops-input"
              type="date"
              name="expiryDate"
              value={expiry}
              onChange={(e) => {
                setExpiry(e.target.value);
                setExpiryTouched(true);
              }}
              required
            />
          </label>
          <label className="ops-field">
            <span className="ops-label">Status</span>
            <select className="ops-select" name="status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
          <label className="ops-field">
            <span className="ops-label">Reason for change</span>
            <select className="ops-select" name="reason" value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label className="ops-field">
            <span className="ops-label">Note (optional)</span>
            <input className="ops-input" name="note" placeholder="Details for the activity log" />
          </label>
        </div>
        <p className="ops-form-note">
          Expiry is calculated from the plan and start date. You can still type a different expiry for special
          arrangements.{" "}
          <button type="button" className="ops-link-btn" onClick={onRenew}>
            Renew: start the next period
          </button>
        </p>
        <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
          Save member
        </button>
      </form>
      <form action={deleteMemberAction} className="ops-inline mt-3">
        <input type="hidden" name="_return" value="/ops/members" />
        <input type="hidden" name="id" value={member.id} />
        <label className="ops-field">
          <span className="ops-label">Reason for deleting</span>
          <input className="ops-input" name="reason" required placeholder="Deleting removes the member row only" />
        </label>
        <button type="submit" className="ops-btn ops-btn-danger">
          Delete member
        </button>
      </form>
    </>
  );
}
