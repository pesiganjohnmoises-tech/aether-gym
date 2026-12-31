import type { ReactNode } from "react";

export type PillTone = "ok" | "warn" | "err" | "muted" | "gold";

export function Pill({ tone = "muted", children }: { tone?: PillTone; children: ReactNode }) {
  return <span className={`ops-pill ops-pill-${tone}`}>{children}</span>;
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="ops-stat">
      <span>{label}</span>
      <b>{value}</b>
      {sub ? <small>{sub}</small> : null}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="ops-empty">{children}</p>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-[13px] font-bold uppercase tracking-[0.1em] text-gold">{children}</h2>;
}

export function memberStatusTone(status: string): PillTone {
  if (status === "ACTIVE") return "ok";
  if (status === "EXPIRING_SOON") return "warn";
  if (status === "EXPIRED") return "err";
  return "muted";
}

export function stockTone(status: string): PillTone {
  if (status === "GOOD") return "ok";
  if (status === "LOW") return "warn";
  return "err";
}
