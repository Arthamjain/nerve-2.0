// The one module that owns date decisions (D-09, DF-01). No date library, no system clock.
export const MIN_MS = 60_000;
export const HOUR_MS = 3_600_000;
export const DAY_MS = 86_400_000;

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** Civil date (yyyy-mm-dd) of an instant at a given offset in minutes (DF-01). */
export function civilDate(utcMs: number, offsetMin: number): string {
  const d = new Date(utcMs + offsetMin * MIN_MS);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Minutes since local midnight of an instant at an offset. */
export function minuteOfDay(utcMs: number, offsetMin: number): number {
  const d = new Date(utcMs + offsetMin * MIN_MS);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

export const hourOfDay = (utcMs: number, offsetMin: number) => Math.floor(minuteOfDay(utcMs, offsetMin) / 60);

function parts(date: string): [number, number, number] {
  const [y, m, d] = date.split('-').map(Number);
  return [y, m, d];
}

/** UTC ms of local midnight that starts a civil date, at an offset. */
export function startOfDate(date: string, offsetMin: number): number {
  const [y, m, d] = parts(date);
  return Date.UTC(y, m - 1, d) - offsetMin * MIN_MS;
}

export const endOfDate = (date: string, offsetMin: number) => startOfDate(addDays(date, 1), offsetMin);

/** Start of a date when the offset changes during it: the offset in force at its start (EC-10). */
export function startOfDateIn(date: string, offsetAt: (utcMs: number) => number): number {
  let guess = startOfDate(date, offsetAt(startOfDate(date, 0)));
  // settle once: the offset at the guessed instant decides
  guess = startOfDate(date, offsetAt(guess));
  return guess;
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = parts(date);
  const t = new Date(Date.UTC(y, m - 1, d) + n * DAY_MS);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = parts(a);
  const [y2, m2, d2] = parts(b);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / DAY_MS);
}

/** 0 = Monday … 6 = Sunday (D-12). */
export function weekday(date: string): number {
  const [y, m, d] = parts(date);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

/** ISO week key, for example 2026-W48 (D-12). */
export function isoWeek(date: string): string {
  const [y, m, d] = parts(date);
  const t = new Date(Date.UTC(y, m - 1, d));
  const dow = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - dow + 3); // Thursday of this week
  const year = t.getUTCFullYear();
  const firstThu = new Date(Date.UTC(year, 0, 4));
  const week = 1 + Math.round((t.getTime() - firstThu.getTime()) / DAY_MS / 7 - ((firstThu.getUTCDay() + 6) % 7 - 3) / 7);
  return `${year}-W${pad(week)}`;
}

export const mondayOf = (date: string) => addDays(date, -weekday(date));

export function dateRange(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

export const minutesBetween = (a: number, b: number) => (b - a) / MIN_MS;

/** Floor an instant to its UTC minute. */
export const floorMinute = (t: number) => Math.floor(t / MIN_MS) * MIN_MS;

export const monthKey = (date: string) => date.slice(0, 7);
export const yearOf = (date: string) => Number(date.slice(0, 4));

/** Whole years between a birth date and a civil date. */
export function ageOn(birth: string, date: string): number {
  const [by, bm, bd] = parts(birth);
  const [y, m, d] = parts(date);
  let a = y - by;
  if (m < bm || (m === bm && d < bd)) a--;
  return a;
}
