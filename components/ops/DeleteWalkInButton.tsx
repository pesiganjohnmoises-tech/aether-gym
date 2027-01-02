"use client";

import { voidWalkInAction } from "@/lib/ops/actions";

export default function DeleteWalkInButton({
  attendanceId,
  time,
  returnTo,
}: {
  attendanceId: string;
  time: string;
  returnTo: string;
}) {
  return (
    <form
      action={voidWalkInAction}
      onSubmit={(e) => {
        if (!window.confirm(`Delete the ${time} walk-in? This cannot be undone.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={attendanceId} />
      <input type="hidden" name="_return" value={returnTo} />
      <button type="submit" className="ops-btn ops-btn-sm ops-btn-danger">
        Delete
      </button>
    </form>
  );
}
