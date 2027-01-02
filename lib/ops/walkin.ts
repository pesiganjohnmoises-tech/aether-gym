export function parseAttendanceId(value: unknown): string | null {
  const raw =
    typeof value === "string"
      ? value.trim()
      : typeof value === "number" && Number.isInteger(value)
        ? String(value)
        : "";
  return /^\d+$/.test(raw) ? raw : null;
}
