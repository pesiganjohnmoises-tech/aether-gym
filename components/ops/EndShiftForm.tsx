"use client";

import { useState } from "react";
import { endShiftAction } from "@/lib/ops/actions";
import { peso } from "@/lib/ops/ui";
import SubmitButton from "@/components/ops/SubmitButton";

export default function EndShiftForm({
  shiftId,
  expectedCash,
  returnTo,
}: {
  shiftId: string;
  expectedCash: number;
  returnTo: string;
}) {
  const [cash, setCash] = useState("");
  const [notes, setNotes] = useState("");

  const trimmed = cash.trim();
  const parsed = trimmed === "" ? null : Number(trimmed);
  const diff = parsed != null && Number.isFinite(parsed) ? Math.round((parsed - expectedCash) * 100) / 100 : null;
  const diffClass = diff == null ? "" : diff === 0 ? "ok" : diff < 0 ? "short" : "over";
  const diffText =
    diff == null
      ? "Enter the cash you counted"
      : diff === 0
        ? "Cash matches the expected amount"
        : diff < 0
          ? `Short ${peso(diff)}`
          : `Over +${peso(diff)}`;

  return (
    <form action={endShiftAction}>
      <input type="hidden" name="_return" value={returnTo} />
      <input type="hidden" name="shiftId" value={shiftId} />
      <div className="ops-form-row">
        <label className="ops-field">
          <span className="ops-label">Actual cash in drawer</span>
          <input
            className="ops-input"
            type="number"
            name="actualCash"
            min="0"
            step="0.01"
            required
            inputMode="decimal"
            value={cash}
            onChange={(e) => setCash(e.target.value)}
            placeholder="Count the cash and enter the amount"
          />
        </label>
        <label className="ops-field">
          <span className="ops-label">Notes (optional)</span>
          <input
            className="ops-input"
            name="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything the owner should know"
          />
        </label>
      </div>
      <p className={`ops-diff ${diffClass}`} aria-live="polite">
        {diffText}
        {diff != null ? (
          <span className="ops-muted"> · expected {peso(expectedCash)}</span>
        ) : null}
      </p>
      <SubmitButton className="ops-btn ops-btn-danger ops-btn-block mt-3" pendingText="Submitting shift…">
        Submit shift
      </SubmitButton>
    </form>
  );
}
