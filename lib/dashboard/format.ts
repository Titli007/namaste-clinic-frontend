// Date helpers. The backend sends clinic local times without a timezone,
// e.g. "2026-12-21T10:20:00", so we read them as plain text, not as UTC.

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return toISODate(new Date(y, m - 1, d + days));
}

/** "2026-12-21" -> "Mon, 21 Dec 2026" */
export function formatDay(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** "2026-12-21T10:20:00" or "10:20:00" -> "10:20 AM" */
export function formatTime(value: string): string {
  const time = value.includes("T") ? value.split("T")[1] : value;
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** "2026-12-21T10:20:00" -> "Mon, 21 Dec 2026 · 10:20 AM" */
export function formatDateTime(value: string): string {
  return `${formatDay(value)} · ${formatTime(value)}`;
}

export function dayOf(dateTime: string): string {
  return dateTime.slice(0, 10);
}

/** "10:00:00" -> "10:00" */
export function hhmm(time: string): string {
  return time.slice(0, 5);
}
