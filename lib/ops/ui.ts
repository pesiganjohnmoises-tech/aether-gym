export function first(v: string | string[] | undefined): string {
  return typeof v === "string" ? v : Array.isArray(v) ? (v[0] ?? "") : "";
}

export function peso(n: number): string {
  const v = Number.isFinite(n) ? n : 0;
  return "₱" + v.toLocaleString("en-PH", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });
}

export function shortDate(s: string): string {
  if (!s) return "—";
  const [y, m, d] = s.slice(0, 10).split("-");
  if (!y || !m || !d) return s;
  return `${m}/${d}/${y.slice(2)}`;
}

export type OpsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
