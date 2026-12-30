// Calendar-day helpers. Everything uses the phone's own timezone:
// toISOString() is UTC, so in India it gives yesterday's date until 5:30 am.

const p2 = (n: number) => String(n).padStart(2, '0');

/** Date -> "YYYY-MM-DD" in local time. */
export function toYmd(d: Date): string {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

export const todayYmd = () => toYmd(new Date());

/** "YYYY-MM-DD" (or a full ISO string) -> local Date, or null when it is not a real date. */
export function parseYmd(v?: string | null): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || '');
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
}

/** "H:mm" / "HH:mm" -> hour 0-23 and minute, or null. */
export function parseHm(v?: string | null): { h: number; m: number } | null {
  const x = /^(\d{1,2}):(\d{2})/.exec(v || '');
  if (!x || +x[1] > 23 || +x[2] > 59) return null;
  return { h: +x[1], m: +x[2] };
}

export const toHm = (h: number, m: number) => `${p2(h)}:${p2(m)}`;

/** 24h "17:05" -> "5:05 PM". */
export function formatHm(v?: string | null): string {
  const t = parseHm(v);
  if (!t) return '';
  return `${t.h % 12 || 12}:${p2(t.m)} ${t.h < 12 ? 'AM' : 'PM'}`;
}

/** Weeks of a Sunday-first month grid, 7 cells each; null = blank. */
export function monthWeeks(year: number, month: number): (number | null)[][] {
  const blanks = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: Math.ceil((blanks + days) / 7) }, (_, w) =>
    Array.from({ length: 7 }, (__, d) => {
      const day = w * 7 + d - blanks + 1;
      return day >= 1 && day <= days ? day : null;
    }),
  );
}

/** Days from start to end, both included; null when either is missing or reversed. */
export function inclusiveDays(start: string, end: string): number | null {
  const a = parseYmd(start);
  const b = parseYmd(end);
  if (!a || !b || b < a) return null;
  return Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
}
