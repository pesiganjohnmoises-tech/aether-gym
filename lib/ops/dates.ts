// Pure date, money and formatting helpers for the staff ops app.
// Business dates are plain YYYY-MM-DD strings in Asia/Manila; instant fields
// (timestamps) are JS Dates and are formatted in Asia/Manila for display.

export const TZ = "Asia/Manila";

export type Range = { from: string; to: string; label: string };

export function str(v: unknown): string {
  return v == null ? "" : String(v).trim();
}

export function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function money(n: unknown): number {
  return Math.round(num(n) * 100) / 100;
}

const partsFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Manila calendar date and clock time for an instant (defaults to now). */
export function manilaParts(now: Date = new Date()): { date: string; time: string; dateTime: string } {
  const p: Record<string, string> = {};
  for (const part of partsFmt.formatToParts(now)) {
    if (part.type !== "literal") p[part.type] = part.value;
  }
  const date = `${p.year}-${p.month}-${p.day}`;
  const time = `${p.hour === "24" ? "00" : p.hour}:${p.minute}:${p.second}`;
  return { date, time, dateTime: `${date} ${time}` };
}

export function todayManila(now: Date = new Date()): string {
  return manilaParts(now).date;
}

/** YYYY-MM-DD for a Postgres `date` value (Date at UTC midnight) or string. */
export function dateStr(v: Date | string | null | undefined): string {
  if (v == null) return "";
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? "" : v.toISOString().slice(0, 10);
  return String(v).slice(0, 10);
}

/** YYYY-MM-DD HH:MM:SS in Manila for a timestamp (Date) or passthrough string. */
export function formatManilaDateTime(v: Date | string | null | undefined): string {
  if (v == null) return "";
  if (typeof v === "string") return v.slice(0, 19);
  return Number.isNaN(v.getTime()) ? "" : manilaParts(v).dateTime;
}

export function formatManilaDate(v: Date | string | null | undefined): string {
  if (v == null) return "";
  if (typeof v === "string") return v.slice(0, 10);
  return Number.isNaN(v.getTime()) ? "" : manilaParts(v).date;
}

export function formatManilaTime(v: Date | string | null | undefined, withSeconds = false): string {
  if (v == null) return "";
  if (typeof v === "string") return withSeconds ? v.slice(0, 8) : v.slice(0, 5);
  if (Number.isNaN(v.getTime())) return "";
  const t = manilaParts(v).time;
  return withSeconds ? t : t.slice(0, 5);
}

/** Current moment as an ISO-ish local string (mostly for messages/debug). */
export function nowManilaString(now: Date = new Date()): string {
  return manilaParts(now).dateTime;
}

// ---------- Calendar dates (plain yyyy-MM-dd strings, computed in UTC) ----------

export function ymd(s: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str(s).slice(0, 10));
  return m ? [+m[1], +m[2], +m[3]] : null;
}

export function validDate(s: unknown): boolean {
  const raw = str(s);
  const p = ymd(raw);
  if (!p || raw.length !== 10) return false;
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  return d.getUTCMonth() === p[1] - 1 && d.getUTCDate() === p[2];
}

function utcMs(s: string): number {
  const p = ymd(s);
  if (!p) return 0;
  return Date.UTC(p[0], p[1] - 1, p[2]);
}

function isoUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(s: string, n: number): string {
  return isoUtc(utcMs(s) + n * 86400000);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((utcMs(b) - utcMs(a)) / 86400000);
}

/** Adds whole calendar months, clamped to the last valid day of the target month. */
export function addMonths(s: string, months: number): string {
  const p = ymd(s);
  const n = Number(months);
  if (!p || !(n > 0)) return "";
  const target = new Date(Date.UTC(p[0], p[1] - 1 + n, 1));
  const y = target.getUTCFullYear();
  const mo = target.getUTCMonth();
  const lastDay = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
  return isoUtc(Date.UTC(y, mo, Math.min(p[2], lastDay)));
}

/** A plan period ends the day before the same calendar date N months later. */
export function expiryFor(start: string, months: number): string {
  const renewal = addMonths(start, months);
  return renewal ? addDays(renewal, -1) : "";
}

/** Continues from the current expiry if it has not lapsed; otherwise starts today. */
export function renewalStart(expiry: string, today: string): string {
  const exp = str(expiry).slice(0, 10);
  return validDate(exp) && exp >= addDays(today, -1) ? addDays(exp, 1) : today;
}

export function rangeFor(period: string, from?: string, to?: string, today: string = todayManila()): Range {
  const t = today;
  switch (period) {
    case "today":
      return { from: t, to: t, label: "Today" };
    case "yesterday": {
      const y = addDays(t, -1);
      return { from: y, to: y, label: "Yesterday" };
    }
    case "week": {
      const sinceMonday = (new Date(utcMs(t)).getUTCDay() + 6) % 7;
      return { from: addDays(t, -sinceMonday), to: t, label: "This week" };
    }
    case "month":
      return { from: t.slice(0, 8) + "01", to: t, label: "This month" };
    case "all":
      // Postgres has no year 0; 0001-01-01 works for "all time" date filters.
      return { from: "0001-01-01", to: "9999-12-31", label: "All time" };
    default: {
      let f = str(from);
      let tt = str(to);
      if (!validDate(f) || !validDate(tt)) throw new Error("Please choose a valid date range.");
      if (f > tt) [f, tt] = [tt, f];
      return { from: f, to: tt, label: f === tt ? f : `${f} to ${tt}` };
    }
  }
}

export function inRange(date: unknown, r: { from: string; to: string }): boolean {
  const d = str(date).slice(0, 10);
  return d >= r.from && d <= r.to;
}

export function id_(prefix: string): string {
  // Client-safe (no node:crypto) so this module can be imported by small client forms.
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${rand}`;
}

export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

export function pad2(n: number): string {
  return pad(n);
}
