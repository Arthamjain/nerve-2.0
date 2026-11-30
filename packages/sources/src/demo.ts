// Demo source (T-006, PARAMS_ENGINE section 8): 180 days from seed 42, ending on the day it is opened.
// It emits raw points through the same path as Health Connect. The last day is fixed, not random, and
// reproduces the sample day: Readiness 76, Load 8.2 against 11 to 14, sleep 7 h 00 at 88%, Burn 412
// of 520, Zone 22 of 30, Hours 7 of 12, day score 0.75, Energy 81 at waking and 52 at 1:15 pm.
import {
  addDays, civilDate, DAY_MS, loadShown, mulberry32, sleepNeed, trimpMin, weekday, MIN_MS, rhu, type Stage,
} from '@nerve/engine';
import { emptyBatch, type RawBatch, type SleepRaw } from './types';

export const DEMO_SEED = 42;
export const DEMO_DAYS = 180;
const ORIGIN = 'demo';
const MAX_HR = 186;
const SEX = 'female' as const;
const BASE_NEED = 465;

export function demoProfile(today: string) {
  return { sex: SEX, birth: `${Number(today.slice(0, 4)) - 32}-12-31`, heightCm: 166, weightKg: 62, maxHrUser: MAX_HR, sleepBaseUser: null, wakeMin: null, reason: '' };
}

/** Local midnight of a civil date at an offset. */
const midnight = (date: string, off: number) => Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) - off * MIN_MS;

/** Minimal r for a TRIMP per minute: bisection on the increasing curve (r ≥ 0.30). */
function rFor(perMin: number): number {
  let lo = 0.3;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (trimpMin(mid, SEX) < perMin) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
const trimpForLoad = (L: number) => -110 * Math.log(1 - L / 21);

interface DayPlan {
  i: number; date: string; off: number; kind: 'run' | 'strength' | 'walk' | 'easy';
  load: number; burn: number; rhr: number; hrv: number; rr: number; temp: number; spo2: number;
  bandOff: boolean; coverage: number; ill: boolean;
}

/** 30 values around a centre whose median is the centre and whose spread is exactly `spr`. */
function symmetric(centre: number, spr: number, rnd: () => number, log = false): number[] {
  const m8 = spr / 1.4826;
  const mags: number[] = [];
  for (let k = 0; k < 15; k++) mags.push(k < 7 ? m8 * (0.1 + 0.8 * (k / 7)) : k === 7 ? m8 : m8 * (1.1 + 0.15 * (k - 8) + 0.2 * rnd()));
  mags.sort((a, b) => a - b);
  mags[7] = m8;
  const vals = mags.flatMap((m) => [centre + m, centre - m]);
  // deterministic shuffle
  for (let k = vals.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [vals[k], vals[j]] = [vals[j], vals[k]]; }
  return log ? vals.map((v) => Math.exp(v)) : vals;
}

export interface DemoOptions { now: number; off: number }

/** The demo's own clock: the sample day is fixed at 1:15 pm. */
export function demoNow(now: number, off: number): number {
  const today = civilDate(now, off);
  return Math.max(now, midnight(today, off) + (13 * 60 + 15) * MIN_MS);
}

export function demoPlans(o: DemoOptions): DayPlan[] {
  const rnd = mulberry32(DEMO_SEED);
  const today = civilDate(o.now, o.off);
  const plans: DayPlan[] = [];
  // crafted windows that the last day's numbers rest on
  const hrv30 = symmetric(Math.log(48), 0.18, rnd, true);
  const rhr30 = symmetric(56, 2.5, rnd);
  const rr30 = symmetric(14.8, 0.6, rnd);
  const loads28 = [4.1, 5.0, 5.6, 6.2, 6.8, 7.3, 7.9, 8.4, 8.8, 9.1, 9.4, 9.6, 9.8, 10.0, 10.0, 10.6, 11.2, 11.9, 12.4, 12.9, 13.5, 14.0, 14.6, 15.2, 15.8, 16.3, 17.0, 17.6];
  for (let k = loads28.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [loads28[k], loads28[j]] = [loads28[j], loads28[k]]; }
  const y = loads28.findIndex((l) => l < 9.5);
  [loads28[0], loads28[y]] = [loads28[y], loads28[0]]; // yesterday stays light, so last night's need has no load add-on
  const burns30 = [430, 445, 452, 460, 468, 474, 480, 488, 494, 500, 505, 509, 512, 515, 518, 522, 526, 531, 536, 542, 548, 556, 563, 571, 580, 590, 602, 615, 630, 648];
  for (let k = burns30.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [burns30[k], burns30[j]] = [burns30[j], burns30[k]]; }

  let burnIdx = 0;
  for (let i = DEMO_DAYS - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    const wd = weekday(date);
    const kind = (['run', 'strength', 'run', 'easy', 'run', 'walk', 'easy'] as const)[wd];
    const trip = i >= 93 && i <= 100;
    const ill = i >= 56 && i <= 60;
    const noise = () => (rnd() - 0.5) * 2;
    let load = kind === 'run' ? 11 + 4 * rnd() : kind === 'strength' ? 9 + 3 * rnd() : kind === 'walk' ? 8 + 3 * rnd() : 4 + 3 * rnd();
    if (ill) load = 2 + rnd();
    if (i >= 1 && i <= 28) load = loads28[i - 1];
    let burn = rhu(470 + 120 * rnd() + (kind === 'run' ? 60 : 0));
    const validWindow = i >= 1 && i <= 31 && i !== 22;
    if (validWindow) burn = burns30[burnIdx++];
    const rhr = i >= 1 && i <= 30 ? rhr30[i - 1] : 56 + 1.6 * noise() + (ill ? 7 : 0);
    const hrv = i >= 1 && i <= 30 ? hrv30[i - 1] : 48 * Math.exp(0.14 * noise()) * (ill ? 0.72 : 1);
    const rr = i >= 1 && i <= 30 ? rr30[i - 1] : 14.8 + 0.35 * noise() + (ill ? 2.2 : 0);
    const temp = i >= 1 && i <= 30 ? 0.1 * noise() : 0.12 * noise() + (ill ? 0.9 : 0);
    plans.push({
      i, date, off: o.off + (trip ? 330 : 0), kind: ill ? 'easy' : kind, load: rhu(load * 10) / 10, burn, rhr, hrv, rr, temp, spo2: 96 + 2 * rnd(),
      bandOff: i === 40 || i === 41, coverage: i === 22 ? 0.4 : 1, ill,
    });
  }
  // the last day
  const last = plans[plans.length - 1];
  Object.assign(last, { kind: 'run', load: 8.2, burn: 412, rhr: 54, hrv: 55, rr: 14.8, temp: 0, coverage: 1, bandOff: false, ill: false });
  return plans;
}

const STAGE_CYCLE: [Stage, number][] = [['light', 0.42], ['deep', 0.26], ['light', 0.1], ['rem', 0.22]];

function sleepSession(id: string, start: number, asleepMin: number, awakeMin: number, off: number, fixed?: [Stage, number][]): SleepRaw {
  const stages: { start: number; end: number; stage: Stage }[] = [];
  let t = start;
  const push = (stage: Stage, m: number) => { if (m <= 0) return; stages.push({ start: t, end: t + m * MIN_MS, stage }); t += m * MIN_MS; };
  if (fixed) {
    for (const [s, m] of fixed) push(s, m);
  } else {
    const cycles = Math.max(3, Math.round(asleepMin / 90));
    let left = asleepMin;
    let awakeLeft = awakeMin;
    push('awake', Math.min(4, awakeLeft)); awakeLeft -= Math.min(4, awakeLeft);
    for (let c = 0; c < cycles; c++) {
      const len = c === cycles - 1 ? left : Math.round(asleepMin / cycles);
      let used = 0;
      STAGE_CYCLE.forEach(([s, share], k) => {
        const m = k === STAGE_CYCLE.length - 1 ? len - used : Math.round(len * (c < 2 && s === 'deep' ? share * 1.3 : c >= 2 && s === 'deep' ? share * 0.6 : share));
        push(s, m); used += m;
      });
      left -= len;
      const aw = c === cycles - 1 ? awakeLeft : Math.min(awakeLeft, 3 + (c % 3));
      push('awake', aw); awakeLeft -= aw;
    }
  }
  return { id, start, end: t, off, origin: ORIGIN, stages };
}

/** Raw points for one planned day. `night` is the main sleep that ends that morning. */
function dayBatch(p: DayPlan, rnd: () => number, asleepMin: number, nowCap: number, prev: DayPlan | null): RawBatch {
  const b = emptyBatch();
  const isLast = p.i === 0;
  const m0 = midnight(p.date, p.off);
  const rest = p.rhr;
  const hrAt = (r: number) => rest + r * (MAX_HR - rest);
  const awakeNight = isLast ? 22 : 15 + Math.floor(12 * rnd());

  // ---- the night that ends this morning ----
  let wake: number;
  let night: SleepRaw | null = null;
  if (!p.bandOff && !(prev?.bandOff && p.i === 40)) {
    if (isLast) {
      wake = m0 + (6 * 60 + 40) * MIN_MS;
      const start = wake - 452 * MIN_MS;
      night = sleepSession(`demo-sleep-${p.date}`, start, 430, 22, p.off, [
        ['awake', 3], ['light', 40], ['deep', 55], ['light', 18], ['rem', 14], ['awake', 4], ['light', 52], ['deep', 30], ['light', 20], ['rem', 28],
        ['awake', 6], ['light', 45], ['deep', 20], ['rem', 26], ['light', 36], ['awake', 5], ['rem', 26], ['light', 20], ['awake', 4],
      ]);
    } else {
      const free = [5, 6].includes(weekday(addDays(p.date, -1)));
      const onsetMin = (free ? 24 * 60 + 20 : 23 * 60 + 10) + Math.round(30 * (rnd() - 0.5)) - 1440;
      const start = m0 + onsetMin * MIN_MS;
      night = sleepSession(`demo-sleep-${p.date}`, start, asleepMin + 10, awakeNight, p.off);
      wake = night.end;
    }
    b.sleeps.push(night);
    // nightly values land on the morning they belong to
    const vt = wake - 30 * MIN_MS;
    b.vitals.push({ id: `demo-rhr-${p.date}`, kind: 'rhr', t: vt, off: p.off, value: p.rhr, origin: ORIGIN });
    b.vitals.push({ id: `demo-hrv-${p.date}`, kind: 'hrv', t: vt, off: p.off, value: p.hrv, origin: ORIGIN });
    b.vitals.push({ id: `demo-rr-${p.date}`, kind: 'rr', t: vt, off: p.off, value: p.rr, origin: ORIGIN });
    b.vitals.push({ id: `demo-temp-${p.date}`, kind: 'temp', t: vt, off: p.off, value: p.temp, origin: ORIGIN });
    b.vitals.push({ id: `demo-spo2-${p.date}`, kind: 'spo2', t: vt, off: p.off, value: p.spo2, origin: ORIGIN });
    if (p.i % 7 === 0) b.vitals.push({ id: `demo-vo2-${p.date}`, kind: 'vo2', t: vt, off: p.off, value: 41 + 0.02 * (180 - p.i) + rnd(), origin: ORIGIN });
    // heart rate through the night, falling to its lowest in the small hours
    for (let t = Math.max(night.start, m0 - 2 * 3_600_000); t < night.end; t += MIN_MS) {
      if (t < m0) continue; // the minutes before midnight belong to the evening of the day before
      const frac = (t - night.start) / (night.end - night.start);
      b.hr.push({ t, bpm: rest - 2 + 6 * Math.abs(frac - 0.55) + 1.2 * (rnd() - 0.5), off: p.off, origin: ORIGIN });
    }
  } else {
    wake = m0 + 7 * 3_600_000;
  }
  if (p.bandOff) return b;

  // ---- the day ----
  const end = isLast ? Math.min(nowCap, m0 + (13 * 60 + 15) * MIN_MS) : m0 + 23 * 3_600_000 + (p.i % 2 ? 10 : 25) * MIN_MS;
  const work: { start: number; minutes: number; r: number; kind: string; spm: number; kcal: number }[] = [];
  if (isLast) {
    const run = m0 + (7 * 60 + 10) * MIN_MS;
    work.push({ start: run, minutes: 3, r: 0.35, kind: 'run', spm: 120, kcal: 6 });
    work.push({ start: run + 3 * MIN_MS, minutes: 22, r: 0.685, kind: 'run', spm: 165, kcal: 9 });
    work.push({ start: m0 + (10 * 60 + 30) * MIN_MS, minutes: 25, r: 0.33, kind: 'walk', spm: 110, kcal: 4 });
  } else if (!p.ill || p.load > 0) {
    // one session sized to land the planned Load exactly
    const base = p.kind === 'run' ? 30 + Math.floor(25 * rnd()) : p.kind === 'strength' ? 45 : p.kind === 'walk' ? 70 : 32;
    const minutes = Math.max(base, Math.ceil(trimpForLoad(p.load) / 3.2)); // hard days run longer, not faster than the heart allows
    const r = rFor(trimpForLoad(p.load) / minutes);
    const startH = p.kind === 'strength' ? 18 : p.kind === 'walk' ? 9 : 7;
    const planned = m0 + (startH * 60 + Math.floor(20 * rnd())) * MIN_MS;
    work.push({ start: Math.max(planned, Math.ceil(wake / MIN_MS) * MIN_MS + 40 * MIN_MS), minutes, r, kind: p.kind === 'easy' ? 'walk' : p.kind, spm: p.kind === 'run' ? 160 : p.kind === 'strength' ? 8 : 112, kcal: p.kind === 'run' ? 9 : p.kind === 'strength' ? 6 : 4.5 });
  }
  const inWork = (t: number) => work.find((w) => t >= w.start && t < w.start + w.minutes * MIN_MS);
  const workMin = new Set<number>();
  for (const w of work) for (let k = 0; k < w.minutes; k++) workMin.add(w.start + k * MIN_MS);

  // short walks on the hour make the Hours goal and keep the rest still
  const walkHours = new Set<number>();
  const wakeH = Math.floor((wake - m0) / 3_600_000);
  const endH = Math.floor((end - m0) / 3_600_000);
  if (isLast) [6, 7, 8, 9, 10, 11, 12].forEach((h) => walkHours.add(h));
  else for (let h = wakeH; h <= endH; h++) if (rnd() < 0.62) walkHours.add(h);

  const steps: { t: number; v: number }[] = [];
  const kcal: { t: number; v: number }[] = [];
  const stressMinutes = new Set<number>();
  if (isLast) for (let k = 0; k < 40; k++) stressMinutes.add(m0 + (11 * 60 + 10 + k) * MIN_MS); // 8 still windows at stress 2
  // on the sample day the hourly walks sit at the top of each hour (6:45 for the first, after waking)
  const walkMinute = (h: number, mm: number) => (isLast ? (h === 6 ? mm >= 45 && mm < 49 : h !== 7 && h !== 10 && mm < 5) : mm >= 30 && mm < 35);
  for (let t = Math.ceil(wake / MIN_MS) * MIN_MS; t < end; t += MIN_MS) {
    const h = Math.floor((t - m0) / 3_600_000);
    const mm = Math.floor((t - m0) / MIN_MS) % 60;
    const w = inWork(t);
    let r: number;
    let st = 0;
    let kc = 0.35;
    if (w) {
      r = w.r; st = w.spm; kc = w.kcal;
    } else if (walkHours.has(h) && walkMinute(h, mm)) {
      r = 0.2; st = isLast && h === 6 ? 80 : 75 + Math.floor(10 * rnd()); kc = 3;
    } else {
      // still minutes: mostly calm, one window in five raised, so stress has a reference
      const win = Math.floor((t - m0) / (5 * MIN_MS));
      const raisedWin = mulberry32(win * 7919 + p.i)() < 0.2;
      const bump = isLast ? (stressMinutes.has(t) ? 18 : 4) : raisedWin ? 26 : 6;
      r = Math.min(0.28, (bump + 1.5 * (rnd() - 0.5)) / (MAX_HR - rest));
      st = rnd() < 0.08 ? Math.floor(4 * rnd()) : 0;
    }
    if (p.coverage < 1 && rnd() > p.coverage) { /* band loose: no heart rate this minute */ } else b.hr.push({ t, bpm: hrAt(r), off: p.off, origin: ORIGIN });
    if (st > 0) steps.push({ t, v: st });
    kcal.push({ t, v: kc });
  }
  // the evening before the next night's sleep (it ends tomorrow): still minutes until bed
  // scale energy so the day's active kcal equals the plan
  const total = kcal.reduce((a, k) => a + k.v, 0);
  const f = p.burn / total;
  kcal.forEach((k) => b.activeKcal.push({ id: `k${k.t}`, start: k.t, end: k.t + MIN_MS, off: p.off, value: k.v * f, origin: ORIGIN }));
  if (isLast && steps.length) {
    // the sample day shows 8,412 steps: scale, then put the rounding remainder on the busiest minute
    const sumS = steps.reduce((a, s) => a + s.v, 0);
    steps.forEach((s) => { s.v = Math.floor((s.v * 8412) / sumS); });
    const busiest = steps.reduce((a, s) => (s.v > a.v ? s : a), steps[0]);
    busiest.v += 8412 - steps.reduce((a, s) => a + s.v, 0);
  }
  steps.forEach((s) => {
    b.steps.push({ id: `s${s.t}`, start: s.t, end: s.t + MIN_MS, off: p.off, value: s.v, origin: ORIGIN });
    b.distance.push({ id: `d${s.t}`, start: s.t, end: s.t + MIN_MS, off: p.off, value: s.v * (isLast ? 6100 / 8412 : 0.74), origin: ORIGIN });
  });
  for (const w of work.filter((x) => x.kind !== 'walk' || !isLast)) {
    if (isLast && w.minutes === 3) continue;
    const start = isLast ? w.start - 3 * MIN_MS : w.start;
    const minutes = isLast ? 25 : w.minutes;
    b.workouts.push({ id: `demo-w-${p.date}`, start, end: start + minutes * MIN_MS, off: p.off, type: w.kind === 'walk' ? 'walk' : w.kind, title: null, origin: ORIGIN, metres: w.kind === 'strength' ? null : isLast ? 3900 : minutes * (w.kind === 'run' ? 170 : 85) });
  }
  return b;
}

/** Yields the demo in chunks of days, oldest first, so the app can show progress. */
export function* demoBatches(o: DemoOptions, chunk = 10): Generator<{ batch: RawBatch; done: number; total: number }> {
  const plans = demoPlans(o);
  const rnd = mulberry32(DEMO_SEED + 1);
  const nowCap = demoNow(o.now, o.off);
  // sleep: mirror the engine's need chain so last night's need is exactly 480 (base 465 + 15 from a 60-minute debt)
  const asleep = new Map<string, number | null>();
  const need = new Map<string, number | null>();
  const loadOf = new Map<string, number | null>();
  let batch = emptyBatch();
  let n = 0;
  let shortfall = 0;
  for (let k = 0; k < plans.length; k++) {
    const p = plans[k];
    const prev = k > 0 ? plans[k - 1] : null;
    const hasNight = !p.bandOff && !(prev?.bandOff && p.i === 40);
    let a: number | null = null;
    let nd: number | null = null;
    if (hasNight) {
      const known: { asleep: number; need: number }[] = [];
      for (let j = 7; j >= 1; j--) {
        const d = addDays(p.date, -j);
        const x = asleep.get(d);
        const y = need.get(d);
        if (x !== undefined && x !== null && y !== undefined && y !== null) known.push({ asleep: x, need: y });
      }
      nd = sleepNeed(BASE_NEED, known.map((q) => q.asleep), known.map((q) => q.need), loadOf.get(addDays(p.date, -1)) ?? 0, 0).need;
      if (p.i === 0) a = 420;
      else if (p.i >= 2 && p.i <= 7) {
        const short = p.i === 5 ? 20 : p.i === 3 ? 25 : 0;
        a = nd - short + (short ? 0 : 5 + Math.floor(15 * rnd()));
        shortfall += short;
      } else if (p.i === 1) a = nd - (60 - shortfall);
      else a = Math.max(300, nd - 60 + Math.floor(80 * rnd()));
    }
    asleep.set(p.date, a);
    need.set(p.date, nd);
    loadOf.set(p.date, p.bandOff ? null : p.load);
    const day = dayBatch(p, rnd, a ?? 0, nowCap, prev);
    for (const key of Object.keys(batch) as (keyof RawBatch)[]) (batch[key] as unknown[]).push(...(day[key] as unknown[]));
    n++;
    if (n % chunk === 0 || k === plans.length - 1) {
      yield { batch, done: n, total: plans.length };
      batch = emptyBatch();
    }
  }
}

export { DAY_MS, loadShown };
