// Date helpers that use the viewer's own time zone.
// Only call these in the browser (see useIsClient), never while rendering on the server,
// because the server runs in UTC and would show the wrong local time.

const timeFmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });
const weekdayFmt = new Intl.DateTimeFormat("en-US", { weekday: "short" });

// "fri, jan 2 · 8:00 pm"
export function formatEventTime(iso: string): string {
  const d = new Date(iso);
  return `${dayFmt.format(d)} · ${timeFmt.format(d)}`.toLowerCase();
}

// "8:00 pm"
export function formatClock(iso: string): string {
  return timeFmt.format(new Date(iso)).toLowerCase();
}

// "fri"
export function formatWeekday(d: Date): string {
  return weekdayFmt.format(d).toLowerCase();
}

// "2026-01-02" for the calendar day in the viewer's time zone
export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Monday 00:00 of the week containing `d`
export function startOfWeek(d: Date): Date {
  const out = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const daysSinceMonday = (out.getDay() + 6) % 7;
  out.setDate(out.getDate() - daysSinceMonday);
  return out;
}

export function addDays(d: Date, days: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + days);
  return out;
}

// The viewer's time zone name, e.g. "Asia/Qatar"
export function localTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
