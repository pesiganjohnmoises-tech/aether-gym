"use client";

import { useState } from "react";
import { addCoachingPackageAction } from "@/lib/ops/actions";
import { peso } from "@/lib/ops/ui";

type MemberOption = { id: string; name: string; phone: string };

export default function AddPackageForm({
  members,
  coaches,
  payMethods,
  today,
  returnTo,
}: {
  members: MemberOption[];
  coaches: string[];
  payMethods: string[];
  today: string;
  returnTo: string;
}) {
  const [query, setQuery] = useState("");
  const [memberId, setMemberId] = useState("");
  const [sessions, setSessions] = useState("8");
  const [packageName, setPackageName] = useState("");
  const [price, setPrice] = useState("");
  const [paid, setPaid] = useState("0");

  const q = query.trim().toLowerCase();
  const selected = members.find((m) => m.id === memberId);
  const found = q
    ? members.filter((m) => m.name.toLowerCase().includes(q) || m.phone.toLowerCase().includes(q))
    : members;
  const options = selected && !found.some((m) => m.id === selected.id) ? [selected, ...found] : found;

  const n = Math.floor(Number(sessions)) || 0;
  const priceNum = Number(price) || 0;
  const paidNum = Number(paid) || 0;
  const balance = Math.max(0, Math.round((priceNum - paidNum) * 100) / 100);

  return (
    <form action={addCoachingPackageAction}>
      <input type="hidden" name="_return" value={returnTo} />
      <label className="ops-field block">
        <span className="ops-label">Find member</span>
        <input
          className="ops-input"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a name or phone"
          autoComplete="off"
        />
      </label>
      <label className="ops-field block">
        <span className="ops-label">Member</span>
        <select
          className="ops-select"
          name="memberId"
          required
          value={memberId}
          onChange={(e) => setMemberId(e.target.value)}
        >
          <option value="">{options.length ? "Choose member…" : "No member found"}</option>
          {options.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
              {m.phone ? ` · ${m.phone}` : ""}
            </option>
          ))}
        </select>
      </label>
      <div className="ops-form-row">
        <label className="ops-field">
          <span className="ops-label">Number of sessions</span>
          <input
            className="ops-input"
            type="number"
            name="sessions"
            min="1"
            max="500"
            step="1"
            required
            value={sessions}
            onChange={(e) => setSessions(e.target.value)}
          />
        </label>
        <label className="ops-field">
          <span className="ops-label">Package name (optional)</span>
          <input
            className="ops-input"
            name="packageName"
            value={packageName}
            placeholder={n > 0 ? `${n} session${n === 1 ? "" : "s"}` : "e.g. 15 sessions"}
            onChange={(e) => setPackageName(e.target.value)}
          />
        </label>
        <label className="ops-field">
          <span className="ops-label">Total price</span>
          <input
            className="ops-input"
            type="number"
            name="price"
            min="0"
            step="0.01"
            required
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <label className="ops-field">
          <span className="ops-label">Paid now</span>
          <input
            className="ops-input"
            type="number"
            name="paid"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={paid}
            onChange={(e) => setPaid(e.target.value)}
          />
        </label>
        <label className="ops-field">
          <span className="ops-label">Payment method</span>
          <select className="ops-select" name="method" defaultValue="Cash">
            {payMethods.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
            <option value="none">None (already paid)</option>
          </select>
        </label>
        <label className="ops-field">
          <span className="ops-label">Purchase date</span>
          <input className="ops-input" type="date" name="date" defaultValue={today} max={today} />
        </label>
        <label className="ops-field">
          <span className="ops-label">Expiry (optional)</span>
          <input className="ops-input" type="date" name="expiryDate" />
        </label>
        <label className="ops-field">
          <span className="ops-label">Coach (optional)</span>
          <select className="ops-select" name="coach" defaultValue="">
            <option value="">No coach yet</option>
            {coaches.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="ops-field">
          <span className="ops-label">Notes</span>
          <input className="ops-input" name="notes" />
        </label>
      </div>
      <div className="ops-form-note">
        Sessions remaining <b>{n > 0 ? n : "—"}</b> · Remaining balance <b>{price === "" ? "—" : peso(balance)}</b>
      </div>
      <button type="submit" className="ops-btn ops-btn-primary ops-btn-block mt-3">
        Add package
      </button>
    </form>
  );
}
