// Every number, time and date the user reads is formatted here (COPY section 3, NF-01 to NF-20).
import { civilDate, rhu, rhu1, weekday, daysBetween, MIN_MS } from '@nerve/engine';
import { t } from './i18n';

export const DASH = '–'; // NF-18

const isNum = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isFinite(v);

/** NF-01: whole number. */
export const whole = (v: number | null | undefined) => (isNum(v) ? String(rhu(v)) : DASH);
/** NF-01: percent with no space, capped at 999 (NF-19). */
export const pct = (v: number | null | undefined) => (isNum(v) ? `${Math.min(999, rhu(v))}%` : DASH);
export const pctOf = (share: number | null | undefined) => (isNum(share) ? pct(share * 100) : DASH);
/** NF-02: Load, always one decimal, at most 21.0. */
export const load = (v: number | null | undefined) => (isNum(v) ? Math.min(21, rhu1(v)).toFixed(1) : DASH);
/** NF-03: Load target. */
export const target = (t0: { low: number; high: number } | null) => (t0 ? t('today.target', { low: t0.low, high: t0.high }) : '');
/** NF-04: counts grouped. */
export function count(v: number | null | undefined): string {
  if (!isNum(v)) return DASH;
  const s = String(Math.abs(rhu(v)));
  const g = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return v < 0 ? `-${g}` : g;
}
/** NF-05, NF-06: durations from minutes. */
export function duration(min: number | null | undefined): string {
  if (!isNum(min)) return DASH;
  const m = rhu(Math.max(0, min));
  if (m < 60) return t('dur.m', { m });
  return t('dur.hm', { h: Math.floor(m / 60), m: String(m % 60).padStart(2, '0') });
}
/** Duration without the trailing unit, for big numerals: 7 h 00. */
export function durationShort(min: number | null | undefined): string {
  if (!isNum(min)) return DASH;
  const m = rhu(Math.max(0, min));
  if (m < 60) return t('dur.m', { m });
  return t('dur.hmShort', { h: Math.floor(m / 60), m: String(m % 60).padStart(2, '0') });
}
/** NF-07. */
export const countdown = (min: number) => t('dur.in', { x: duration(min) });

/** NF-08: clock time from minutes after midnight, 12-hour lower case. */
export function clockMin(minOfDay: number): string {
  const m = ((rhu(minOfDay) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, '0');
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mm} ${h < 12 ? t('fmt.am') : t('fmt.pm')}`;
}
/** NF-08 from an instant and its offset. */
export function clock(utc: number | null | undefined, off: number): string {
  if (!isNum(utc)) return DASH;
  const d = new Date(utc + off * MIN_MS);
  return clockMin(d.getUTCHours() * 60 + d.getUTCMinutes());
}
/** Hour label for chart axes: 6 am, 10, 2 pm. */
export function hourLabel(h: number, withSuffix: boolean): string {
  const hh = ((h % 24) + 24) % 24;
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return withSuffix ? `${h12} ${hh < 12 ? t('fmt.am') : t('fmt.pm')}` : String(h12);
}

const ymd = (date: string) => [Number(date.slice(0, 4)), Number(date.slice(5, 7)), Number(date.slice(8, 10))] as const;

/** NF-09 short form used on headers: Sat 28 Nov. */
export function dateShort(date: string): string {
  const [, m, d] = ymd(date);
  return `${t(`fmt.wd.${weekday(date)}`)} ${d} ${t(`fmt.month.${m}`)}`;
}
/** Day and month: 28 Nov. Year only when it is not this year. */
export function dayMonth(date: string, today?: string): string {
  const [y, m, d] = ymd(date);
  const withYear = today && Number(today.slice(0, 4)) !== y;
  return `${d} ${t(`fmt.month.${m}`)}${withYear ? ` ${y}` : ''}`;
}
export function dayMonthYear(date: string): string {
  const [y, m, d] = ymd(date);
  return `${d} ${t(`fmt.monthlong.${m}`)} ${y}`;
}
export const monthName = (month: number) => t(`fmt.monthlong.${month}`);
export const weekdayLetter = (date: string) => t(`fmt.letter.${weekday(date)}`);
export const weekdayName = (date: string) => t(`fmt.weekday.${weekday(date)}`);
/** NF-10. */
export function relativeDay(date: string, today: string): string {
  const n = daysBetween(date, today);
  if (n === 0) return t('fmt.today');
  if (n === 1) return t('fmt.yesterday');
  if (n > 1 && n < 7) return weekdayName(date);
  return dayMonth(date, today);
}

/** NF-11. */
export const bpm = (v: number | null | undefined) => (isNum(v) ? `${rhu(v)} ${t('unit.bpm')}` : DASH);
export const ms = (v: number | null | undefined) => (isNum(v) ? `${rhu(v)} ${t('unit.ms')}` : DASH);
export const breaths = (v: number | null | undefined) => (isNum(v) ? `${rhu1(v).toFixed(1)} ${t('unit.perMin')}` : DASH);
/** NF-12. */
export function tempDev(v: number | null | undefined): string {
  if (!isNum(v)) return DASH;
  const r = rhu1(v);
  return `${r > 0 ? '+' : r < 0 ? '−' : ''}${Math.abs(r).toFixed(1)} ${t('unit.celsius')}`;
}
/** NF-13: km, one decimal under 100. */
export function km(metres: number | null | undefined): string {
  if (!isNum(metres)) return DASH;
  const k = metres / 1000;
  return `${k < 100 ? rhu1(k).toFixed(1) : rhu(k)} ${t('unit.km')}`;
}
/** NF-15. */
export const kcal = (v: number | null | undefined) => (isNum(v) ? `${count(v)} ${t('unit.kcal')}` : DASH);
export const oneDecimal = (v: number | null | undefined) => (isNum(v) ? rhu1(v).toFixed(1) : DASH);
export const signed1 = (v: number) => `${v > 0 ? '−' : '+'} ${Math.abs(rhu1(v)).toFixed(1)}`;

export const todayOf = (now: number, off: number) => civilDate(now, off);
export const phoneOffset = (at = Date.now()) => -new Date(at).getTimezoneOffset();
