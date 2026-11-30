// Seals (SPEC 8.4, FLOWS F1). Each rule reads stored days and returns the date it was first met.
// Counts are cumulative, so a missed day never resets one (PSYCHOLOGY 3.5). Awards are never taken back.
import { CONSISTENT_WEEK } from './constants';
import { isoWeek } from './time';

export interface SealDay {
  date: string; data: boolean; paused: boolean;
  burnMet: boolean; zoneMet: boolean; hoursMet: boolean;
  readiness: number | null; sri: number | null; validNight: boolean;
}

export type SealFamily = 'load' | 'sleep' | 'ready.high' | 'burn';
export interface SealDef { id: string; family: SealFamily; motif: 'sun' | 'moon' | 'wave' | 'seven' | 'bars' | 'flame' | 'pulse' | 'three' | 'star'; total: number }

export const SEALS: SealDef[] = [
  { id: 'first_sync', family: 'ready.high', motif: 'star', total: 1 },
  { id: 'baseline', family: 'ready.high', motif: 'wave', total: 14 },
  { id: 'first_light', family: 'load', motif: 'sun', total: 7 },
  { id: 'steady_nights', family: 'sleep', motif: 'moon', total: 85 },
  { id: 'zone_week', family: 'burn', motif: 'seven', total: 7 },
  { id: 'up_and_about', family: 'burn', motif: 'bars', total: 5 },
  { id: 'all_three_week', family: 'burn', motif: 'three', total: 7 },
  { id: 'burn_30', family: 'burn', motif: 'flame', total: 30 },
  { id: 'zone_30', family: 'burn', motif: 'pulse', total: 30 },
  { id: 'hours_30', family: 'burn', motif: 'bars', total: 30 },
  { id: 'burn_100', family: 'burn', motif: 'flame', total: 100 },
  { id: 'zone_100', family: 'burn', motif: 'pulse', total: 100 },
  { id: 'hours_100', family: 'burn', motif: 'bars', total: 100 },
  { id: 'weeks_4', family: 'load', motif: 'sun', total: 4 },
  { id: 'weeks_12', family: 'load', motif: 'sun', total: 12 },
  { id: 'all_three_month', family: 'burn', motif: 'three', total: 30 },
];

export interface SealResult { id: string; earned: string | null; n: number; total: number; evidence: string }

function cumulative(days: SealDay[], pred: (d: SealDay) => boolean, total: number): { earned: string | null; n: number } {
  let n = 0;
  let earned: string | null = null;
  for (const d of days) {
    if (d.paused || !d.data) continue;
    if (pred(d)) {
      n++;
      if (n === total && !earned) earned = d.date;
    }
  }
  return { earned, n: Math.min(n, total) };
}

function run(days: SealDay[], pred: (d: SealDay) => boolean, total: number): { earned: string | null; n: number } {
  let best = 0;
  let cur = 0;
  let earned: string | null = null;
  for (const d of days) {
    if (d.paused) continue; // a paused day leaves the count, it does not break it
    cur = d.data && pred(d) ? cur + 1 : 0;
    best = Math.max(best, cur);
    if (cur >= total && !earned) earned = d.date;
  }
  return { earned, n: Math.min(Math.max(best, cur), total) };
}

/** Consistent weeks: a goal met on 5 of 7 days (E-47), any goal. */
function weeks(days: SealDay[], total: number): { earned: string | null; n: number } {
  const byWeek = new Map<string, SealDay[]>();
  for (const d of days) (byWeek.get(isoWeek(d.date)) ?? byWeek.set(isoWeek(d.date), []).get(isoWeek(d.date))!).push(d);
  let n = 0;
  let earned: string | null = null;
  for (const [, ds] of [...byWeek.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const met = ds.filter((d) => d.data && !d.paused && (d.burnMet || d.zoneMet || d.hoursMet)).length;
    if (met >= CONSISTENT_WEEK) {
      n++;
      if (n === total && !earned) earned = ds[ds.length - 1].date;
    }
  }
  return { earned, n: Math.min(n, total) };
}

export function evaluateSeals(days: SealDay[]): SealResult[] {
  const all3 = (d: SealDay) => d.burnMet && d.zoneMet && d.hoursMet;
  const out: SealResult[] = [];
  for (const s of SEALS) {
    let r: { earned: string | null; n: number };
    switch (s.id) {
      case 'first_sync': r = cumulative(days, () => true, 1); break;
      case 'baseline': r = cumulative(days, (d) => d.validNight, 14); break;
      case 'first_light': r = cumulative(days, (d) => (d.readiness ?? 0) >= 67, 7); break;
      case 'steady_nights': {
        const best = days.reduce((a, d) => Math.max(a, d.sri ?? -100), -100);
        const hit = days.find((d) => (d.sri ?? -100) >= 85);
        r = { earned: hit?.date ?? null, n: Math.max(0, Math.min(85, Math.floor(best))) };
        break;
      }
      case 'zone_week': r = run(days, (d) => d.zoneMet, 7); break;
      case 'up_and_about': r = cumulative(days, (d) => d.hoursMet, 5); break;
      case 'all_three_week': r = run(days, all3, 7); break;
      case 'all_three_month': r = cumulative(days, all3, 30); break;
      case 'weeks_4': r = weeks(days, 4); break;
      case 'weeks_12': r = weeks(days, 12); break;
      default: {
        const [goal] = s.id.split('_');
        r = cumulative(days, (d) => (goal === 'burn' ? d.burnMet : goal === 'zone' ? d.zoneMet : d.hoursMet), s.total);
      }
    }
    out.push({ id: s.id, earned: r.earned, n: r.n, total: s.total, evidence: `${r.n}/${s.total}` });
  }
  return out;
}
