const TZ = "Africa/Lagos";

/** "13 Nov 2026, 3:30 pm" in Lagos time. */
export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: TZ });
}

/** "13 Nov 2026" in Lagos time. */
export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
}

/** ISO timestamp -> value for <input type="datetime-local">, shown in Lagos time (UTC+1, no daylight saving). */
export function toLagosInput(value: string | null | undefined) {
  if (!value) return "";
  return new Date(new Date(value).getTime() + 60 * 60 * 1000).toISOString().slice(0, 16);
}

/** Value from <input type="datetime-local">, read as Lagos time -> ISO timestamp. */
export function fromLagosInput(value: string) {
  return value ? new Date(`${value}:00+01:00`).toISOString() : null;
}
