"use client";

import { useState } from "react";
import { expiryFor, renewalStart, validDate } from "@/lib/ops/dates";
import { addMemberAction, renewMemberAction } from "@/lib/ops/actions";
import { peso, shortDate } from "@/lib/ops/ui";
import SubmitButton from "@/components/ops/SubmitButton";

export type MembershipPlanOption = {
  name: string;
  months: number;
  price: number;
  coaching?: number;
};

export function AddMemberForm({
  plans,
  today,
  payMethods,
  allowNone,
  returnTo,
  showEmail = true,
}: {
  plans: MembershipPlanOption[];
  today: string;
  payMethods: string[];
  allowNone: boolean;
  returnTo: string;
  showEmail?: boolean;
}) {
  const [planName, setPlanName] = useState(plans[0]?.name ?? "");
  const [start, setStart] = useState(today);
  const plan = plans.find((p) => p.name === planName);
  const end = plan && validDate(start) ? expiryFor(start, plan.months) : "";

  if (!plans.length) {
    return <p className="ops-empty">No membership plans with a price yet. Ask the owner to set plan prices in Settings.</p>;
  }

  return (
    <form action={addMemberAction}>
      <input type="hidden" name="_return" value={returnTo} />
      <div className="ops-form-row">
        <label className="ops-field">
          <span className="ops-label">Full name</span>
          <input className="ops-input" name="name" required autoComplete="off" />
        </label>
        <label className="ops-field">
          <span className="ops-label">Phone</span>
          <input className="ops-input" name="phone" required inputMode="tel" autoComplete="off" />
        </label>
        {showEmail ? (
          <label className="ops-field">
            <span className="ops-label">Email (optional)</span>
            <input className="ops-input" name="email" type="email" autoComplete="off" />
          </label>
        ) : null}
        <label className="ops-field">
          <span className="ops-label">Plan</span>
          <select
            className="ops-select"
            name="plan"
            required
            value={planName}
            onChange={(e) => setPlanName(e.target.value)}
          >
            {plans.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name} — {peso(p.price)}
                {p.coaching ? ` · +${p.coaching} coaching` : ""}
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
            onChange={(e) => setStart(e.target.value)}
            required
          />
        </label>
        <label className="ops-field">
          <span className="ops-label">Payment</span>
          <select className="ops-select" name="method" defaultValue="Cash" required>
            {payMethods.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
            {allowNone ? <option value="none">None (already paid)</option> : null}
          </select>
        </label>
        <label className="ops-field">
          <span className="ops-label">Voucher code (optional)</span>
          <input
            className="ops-input"
            name="voucher"
            maxLength={5}
            placeholder="e.g. 7K2PQ"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </label>
      </div>
      <p className="ops-form-note">
        Membership ends <b>{end ? shortDate(end) : "—"}</b>
        {end ? ` (${end})` : ""}
        {plan ? ` · ${peso(plan.price)}` : ""}
        {plan?.coaching ? ` · +${plan.coaching} coaching sessions` : ""}
      </p>
      <SubmitButton className="ops-btn ops-btn-primary ops-btn-block mt-3" pendingText="Adding member…">
        Add member
      </SubmitButton>
    </form>
  );
}

export function RenewMemberForm({
  member,
  plans,
  payMethods,
  allowNone,
  returnTo,
}: {
  member: { id: string; plan: string; renewFrom: string };
  plans: MembershipPlanOption[];
  payMethods: string[];
  allowNone: boolean;
  returnTo: string;
}) {
  const defaultPlan = plans.some((p) => p.name === member.plan) ? member.plan : (plans[0]?.name ?? "");
  const [planName, setPlanName] = useState(defaultPlan);
  const [start, setStart] = useState(member.renewFrom);
  const plan = plans.find((p) => p.name === planName);
  const end = plan && validDate(start) ? expiryFor(start, plan.months) : "";

  return (
    <form action={renewMemberAction} className="ops-form-row mt-2">
      <input type="hidden" name="_return" value={returnTo} />
      <input type="hidden" name="memberId" value={member.id} />
      <label className="ops-field">
        <span className="ops-label">Renew plan</span>
        <select
          className="ops-select"
          name="plan"
          required
          value={planName}
          onChange={(e) => setPlanName(e.target.value)}
        >
          {plans.map((p) => (
            <option key={p.name} value={p.name}>
              {p.name} — {peso(p.price)}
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
          onChange={(e) => setStart(e.target.value)}
          required
        />
      </label>
      <label className="ops-field">
        <span className="ops-label">Payment</span>
        <select className="ops-select" name="method" defaultValue="Cash" required>
          {payMethods.map((x) => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
          {allowNone ? <option value="none">None (already paid)</option> : null}
        </select>
      </label>
      <label className="ops-field">
        <span className="ops-label">Voucher code (optional)</span>
        <input
          className="ops-input"
          name="voucher"
          maxLength={5}
          placeholder="e.g. 7K2PQ"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
        />
      </label>
      <div className="ops-field flex flex-col justify-end">
        <span className="ops-form-note mb-1">
          Ends <b>{end ? shortDate(end) : "—"}</b>
          {plan ? ` · ${peso(plan.price)}` : ""}
        </span>
        <SubmitButton className="ops-btn ops-btn-primary ops-btn-block" pendingText="Renewing…">
          Renew
        </SubmitButton>
      </div>
    </form>
  );
}

export function renewStartDate(expiry: string, today: string): string {
  return renewalStart(expiry, today);
}
