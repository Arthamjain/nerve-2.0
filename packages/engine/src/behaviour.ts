// Behaviour rules: the guidance line under the dial (COPY "Guidance on the dial") and Today's one
// (PSYCHOLOGY 3.1 and 6.1). Pure: they choose a string key and its values; the app translates.
import { TODAYS_ONE } from './constants';
import { clamp, mean, rhu } from './math';
import type { DaySummary } from './day';

export interface Line { key: string; values: Record<string, string | number> }

export function guidance(s: DaySummary, opts: { quiet: boolean; bigDay: boolean; travel: boolean; lowYesterday: boolean; bedtime: string }): Line {
  if (opts.bigDay) return { key: 'guide.bigday', values: {} };
  if (opts.quiet) return { key: 'guide.quiet', values: {} };
  if (opts.travel) return { key: 'guide.travel', values: {} };
  const r = s.readiness;
  if (r.reason === 'no_sleep') return { key: 'guide.nosleep', values: {} };
  if (r.reason === 'calibrating') return { key: 'state.calibrating', values: { n: r.nights } };
  if (r.value === null) return { key: 'state.nodata', values: {} };
  const t = s.load.target;
  if (t && s.load.value > t.high) return { key: 'guide.over', values: {} };
  if (r.band === 'low') {
    if (opts.lowYesterday) return { key: 'guide.low.second', values: { bedtime: opts.bedtime } };
    return { key: 'guide.low', values: { high: t?.high ?? 8 } };
  }
  if (r.band === 'high') {
    if (t && s.load.value >= t.low) return { key: 'guide.high.inrange', values: {} };
    return { key: 'guide.high', values: { low: t?.low ?? 0, high: t?.high ?? 0 } };
  }
  return { key: 'guide.steady', values: { low: t?.low ?? 0, high: t?.high ?? 0 } };
}

export type OneKind = 'zone' | 'burn' | 'hours' | 'sleep' | 'recovery' | 'none';
export interface TodaysOne { kind: OneKind; key: string; values: Record<string, string | number>; reasonKey: string | null; reasonValues: Record<string, string | number>; n: number }

export interface OneInput {
  today: DaySummary;
  last7: DaySummary[]; // the 7 days before
  nowMin: number; // minutes after midnight, local
  bedtime: string; // formatted
  skip: OneKind[]; // kinds swapped away today
  focus: OneKind | null;
}

const anchorFor = (nowMin: number) => (nowMin < 11 * 60 ? 'anchor.lunch' : nowMin < 17 * 60 ? 'anchor.work' : 'anchor.bed');

/** One action per day, chosen by rule (PSYCHOLOGY 3.1, E-57). */
export function todaysOne(i: OneInput): TodaysOne {
  const s = i.today;
  const late = i.nowMin >= 20 * 60; // NR-03: no movement prompt after 8 pm
  const none: TodaysOne = { kind: 'none', key: 'one.none', values: {}, reasonKey: null, reasonValues: {}, n: 0 };
  const recovery = s.readiness.band === 'low';
  if (recovery && !i.skip.includes('recovery')) {
    return { kind: 'recovery', key: late ? 'one.sleep' : 'one.recovery', values: { n: 20, bedtime: i.bedtime }, reasonKey: null, reasonValues: {}, n: 20 };
  }
  const avg = (f: (d: DaySummary) => number | null) => {
    const v = i.last7.map(f).filter((x): x is number => x !== null);
    return v.length ? mean(v) : null;
  };
  const gaps: { kind: OneKind; gap: number }[] = [];
  const t = s.three;
  const push = (kind: OneKind, target: number, a: number | null) => {
    if (a === null || target <= 0) return;
    let g = (target - a) / target;
    if (i.focus === kind) g *= TODAYS_ONE.focusBoost;
    gaps.push({ kind, gap: g });
  };
  push('zone', t.zoneTarget, avg((d) => (d.state === 'notworn' ? null : d.three.zone)));
  push('burn', t.burnTarget, avg((d) => (d.state === 'notworn' ? null : d.three.burn)));
  push('hours', t.hoursTarget, avg((d) => (d.state === 'notworn' ? null : d.three.hours)));
  push('sleep', 1, avg((d) => d.sleep?.perf ?? null));
  const candidates = gaps.filter((g) => g.gap >= TODAYS_ONE.minGap && !i.skip.includes(g.kind) && !(late && g.kind !== 'sleep')).sort((a, b) => b.gap - a.gap);
  // a goal already met today is not offered
  const open = candidates.filter((g) => (g.kind === 'zone' ? t.zone < t.zoneTarget : g.kind === 'burn' ? t.burn < t.burnTarget : g.kind === 'hours' ? t.hours < t.hoursTarget : true));
  const pick = open[0];
  if (!pick) return none;
  const anchor = anchorFor(i.nowMin);
  switch (pick.kind) {
    case 'zone': {
      const left = t.zoneTarget - t.zone;
      const n = clamp(left <= 15 ? left : rhu(left * TODAYS_ONE.share, 5), 5, 30);
      return { kind: 'zone', key: 'one.zone', values: { n, anchor }, reasonKey: n >= left ? 'one.zone.finish' : 'one.zone.reason', reasonValues: {}, n };
    }
    case 'burn': {
      const left = t.burnTarget - t.burn;
      const n = clamp(rhu((left * TODAYS_ONE.share) / 5, 5), 10, 45); // about 5 active kcal a minute of brisk walking
      return { kind: 'burn', key: 'one.burn', values: { n, anchor }, reasonKey: null, reasonValues: {}, n };
    }
    case 'hours': {
      const until = Math.min(21 * 60, (Math.floor(i.nowMin / 60) + Math.max(1, t.hoursTarget - t.hours)) * 60);
      return { kind: 'hours', key: 'one.hours', values: { time: until }, reasonKey: null, reasonValues: {}, n: t.hoursTarget - t.hours };
    }
    case 'sleep': {
      const short = rhu(Math.max(0, s.tonight.debt));
      return { kind: 'sleep', key: 'one.sleep', values: { bedtime: i.bedtime }, reasonKey: short > 0 ? 'one.sleep.reason' : null, reasonValues: { x: short }, n: 0 };
    }
    default:
      return none;
  }
}
