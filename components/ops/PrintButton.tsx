"use client";

export default function PrintButton() {
  return (
    <button type="button" className="ops-btn ops-btn-primary ops-btn-sm no-print" onClick={() => window.print()}>
      Print
    </button>
  );
}
