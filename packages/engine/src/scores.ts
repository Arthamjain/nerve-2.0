// The score formulas of SPEC section 7, 16 and 17. Each mirrors tools/ref_engine.py and is judged
// by test/vectors.json. Pure functions: inputs in, outputs out.
import * as K from './constants';
import { clamp, ewma, mean, median, percentile, permutationP, phi, rhu, rhu1, spread } from './math';

export type Sex = 'male' | 'female' | 'none';
export type ReadyBand = 'high' | 'steady' | 'low';
export type LoadBand = 'light' | 'moderate' | 'high' | 'max';
export type Confidence = 'calibrating' | 'provisional' | 'trusted';
export type Intensity = 'none' | 'light' | 'moderate' | 'vigorous' | 'near_max';

// ---- heart rate, TRIMP and Load (7.1, 7.3) ----

export function hrmax(user: number | null, observed: number | null, age: number): number {
  const f = K.HRMAX_A - K.HRMAX_B * age;
  if (user) return user;
  return observed && observed > f ? observed : f;
}

/** Heart rate reserve fraction r, clamped 0..1. Max at or below rest gives 0 (EN-08, EC-19). */
export function reserve(hr: number, rest: number, max: number): number {
  return max > rest ? clamp((hr - rest) / (max - rest), 0, 1) : 0;
}

export function zone(r: number): number {
  const e = K.ZONE_EDGES;
  if (r < e[0]) return 0;
  return r < e[1] ? 1 : r < e[2] ? 2 : r < e[3] ? 3 : r < e[4] ? 4 : 5;
}

export function intensity(r: number): Intensity {
  const e = K.INTENSITY_EDGES;
  return r < e[0] ? 'none' : r < e[1] ? 'light' : r < e[2] ? 'moderate' : r < e[3] ? 'vigorous' : 'near_max';
}

export function trimpMin(r: number, sex: Sex): number {
  if (r < K.R_FLOOR) return 0;
  const [a, b] = K.TRIMP_COEF[sex];
  return r * a * Math.exp(b * r);
}

export const loadRaw = (trimp: number) => K.LOAD_MAX * (1 - Math.exp(-trimp / K.LOAD_K));
export const loadShown = (trimp: number) => rhu1(loadRaw(trimp));

export function loadBand(shown: number): LoadBand {
  const b = K.LOAD_BANDS;
  return shown < b.moderate ? 'light' : shown < b.high ? 'moderate' : shown < b.max ? 'high' : 'max';
}

export const strengthAddon = (effort: number, minutes: number, hrTrimp: number) => Math.max(0, K.STRENGTH_K * effort * minutes - hrTrimp);

// ---- baselines and Readiness (7.1, 7.2) ----

export const z = (today: number, med: number, spr: number, floor: number) => clamp((today - med) / Math.max(spr, floor), -K.Z_CLIP, K.Z_CLIP);
export const zSleep = (perf: number) => clamp((perf - K.SLEEP_Z.centre) / K.SLEEP_Z.scale, K.SLEEP_Z.min, K.SLEEP_Z.max);
export const zRr = (zv: number) => -Math.max(0, zv);
export const zTemp = (dev: number) => Math.max(K.TEMP_Z.floor, -Math.max(0, (Math.abs(dev) - K.TEMP_Z.free) / K.TEMP_Z.scale));

export function readyBand(shown: number): ReadyBand {
  return shown >= K.READY_BANDS.high ? 'high' : shown >= K.READY_BANDS.steady ? 'steady' : 'low';
}

/** terms: HRV, RHR, sleep, RR, temp; null where missing. Missing optional terms drop and the rest rescale. */
export function readiness(terms: readonly (number | null)[]): { Z: number; raw: number; shown: number; band: ReadyBand } {
  let wsum = 0;
  let acc = 0;
  terms.forEach((t, i) => {
    if (t === null || t === undefined) return;
    wsum += K.READY_WEIGHTS[i];
    acc += K.READY_WEIGHTS[i] * t;
  });
  const Z = acc / wsum;
  const raw = 100 * phi(K.READY_SHIFT + K.READY_GAIN * Z);
  const shown = clamp(rhu(raw), 1, 99);
  return { Z, raw, shown, band: readyBand(shown) };
}

export function readinessFromRaw(raw: number): { shown: number; band: ReadyBand } {
  const shown = clamp(rhu(raw), 1, 99);
  return { shown, band: readyBand(shown) };
}

export function confidence(nights: number): Confidence {
  const [a, b] = K.CONFIDENCE_NIGHTS;
  return nights < a ? 'calibrating' : nights < b ? 'provisional' : 'trusted';
}

export function baseline(values: readonly number[]): { median: number; spread: number } {
  return { median: median(values), spread: spread(values) };
}

// ---- Load target and Training balance (7.4, 7.5) ----

export function loadTarget(history: readonly number[], band: ReadyBand, balanceRatio: number | null): { low: number; high: number } {
  const base = history.length >= K.TARGET_BASE_MIN_DAYS ? median(history.slice(-K.TARGET_BASE_DAYS)) : K.TARGET_BASE_DEFAULT;
  const [dl, dh] = K.TARGET_OFFSETS[band];
  let lo = base + dl;
  let hi = base + dh;
  if (balanceRatio !== null && balanceRatio > K.BALANCE_TARGET_CUT.over) {
    lo -= K.BALANCE_TARGET_CUT.cut;
    hi -= K.BALANCE_TARGET_CUT.cut;
  }
  const [cmin, cmax] = K.TARGET_CLAMP;
  lo = rhu(clamp(lo, cmin, cmax));
  hi = rhu(clamp(hi, cmin, cmax));
  if (hi - lo < K.TARGET_MIN_WIDTH) {
    if (lo <= cmin) hi = lo + K.TARGET_MIN_WIDTH;
    else lo = hi - K.TARGET_MIN_WIDTH;
  }
  return { low: lo, high: hi };
}

export function balance(trimps: readonly number[]): number | null {
  if (trimps.length < K.BALANCE_MIN_DAYS) return null;
  const s = trimps.slice(-K.BALANCE_WINDOW);
  const chronic = ewma(s, K.BALANCE_LAMBDA.chronic);
  return chronic <= 0 ? null : ewma(s, K.BALANCE_LAMBDA.acute) / chronic;
}

export type BalanceClass = 'well_below' | 'below' | 'steady' | 'above' | 'well_above';
export function balanceClass(b: number): BalanceClass {
  const c = K.BALANCE_CLASSES;
  return b < c.wellBelow ? 'well_below' : b < c.below ? 'below' : b <= c.steady ? 'steady' : b <= c.above ? 'above' : 'well_above';
}

// ---- Sleep (7.6) ----

export function loadAdd(shown: number): number {
  const b = K.LOAD_BANDS;
  return shown < b.moderate ? K.LOAD_ADD[0] : shown < b.high ? K.LOAD_ADD[1] : shown < b.max ? K.LOAD_ADD[2] : K.LOAD_ADD[3];
}

export function sleepBase(age: number | null, user: number | null): number {
  if (user) return clamp(user, K.SLEEP_BASE.userMin, K.SLEEP_BASE.userMax);
  if (age !== null && age < K.SLEEP_BASE.adultAge) return K.SLEEP_BASE.minor;
  if (age !== null && age >= K.SLEEP_BASE.seniorAge) return K.SLEEP_BASE.senior;
  return K.SLEEP_BASE.adult;
}

/** asleep7 and need7 are the last 7 nights, paired. */
export function sleepNeed(base: number, asleep7: readonly number[], need7: readonly number[], loadShownToday: number, napMin: number): { debt: number; need: number } {
  let debt = 0;
  for (let i = 0; i < Math.min(asleep7.length, need7.length); i++) debt += Math.max(0, need7[i] - asleep7[i]);
  const need = base + Math.min(K.DEBT_SHARE * debt, K.DEBT_CAP) + loadAdd(loadShownToday) - Math.min(napMin, K.NAP_CREDIT_CAP);
  return { debt, need: rhu(clamp(need, base - K.NEED_LIMITS.below, base + K.NEED_LIMITS.above)) };
}

export type SleepLabel = 'poor' | 'fair' | 'good' | 'great';
export function sleepLabel(s: number): SleepLabel {
  const l = K.SLEEP_LABELS;
  return s < l.fair ? 'poor' : s < l.good ? 'fair' : s < l.great ? 'good' : 'great';
}

export function sleepScore(asleep: number, need: number, onsetOffMin: number, efficiency: number) {
  const S = K.SLEEP_SCORE;
  const perf = Math.min(1, asleep / need);
  const duration = S.duration * clamp((perf - S.perfFloor) / (1 - S.perfFloor), 0, 1);
  const consistency = S.consistency * clamp(1 - (onsetOffMin - S.freeMin) / (S.zeroMin - S.freeMin), 0, 1);
  const continuity = S.continuity * clamp((efficiency - S.effLow) / (S.effHigh - S.effLow), 0, 1);
  const score = rhu(duration + consistency + continuity);
  return { duration, consistency, continuity, score, label: sleepLabel(score) };
}

/** days: one string of '0'/'1' per day, one char per epoch, equal length. */
export function sri(days: readonly string[]): number {
  let same = 0;
  let total = 0;
  for (let d = 0; d + 1 < days.length; d++) {
    const a = days[d];
    const b = days[d + 1];
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      if (a[i] === b[i]) same++;
      total++;
    }
  }
  return total === 0 ? 0 : -100 + (200 * same) / total;
}

export const dip = (awakeMean: number, sleepingHr: number) => (100 * (awakeMean - sleepingHr)) / awakeMean;
export const socialJetLag = (workMidMin: number, freeMidMin: number) => Math.abs(freeMidMin - workMidMin) / 60;

// ---- stress (7.8) ----

export const stressScore = (p: number) => K.STRESS.max * clamp((p - K.STRESS.centre) / K.STRESS.scale, 0, 1);
export type StressLevel = 'low' | 'medium' | 'high';
export const stressLevel = (s: number): StressLevel => (s < K.STRESS.medium ? 'low' : s < K.STRESS.high ? 'medium' : 'high');

// ---- fitness and Vitality Age (7.10, 7.11) ----

export const vitality = (age: number, hazardRatios: readonly number[]) =>
  age + clamp(K.VITALITY_SHARE * hazardRatios.reduce((a, h) => a + Math.log(h) / K.GOMPERTZ, 0), -K.VITALITY_CAP, K.VITALITY_CAP);
export const vo2Fallback = (max: number, rest: number) => (K.VO2_FALLBACK * max) / rest;

/** Rockport walk test (F-19). */
export function walkTest(kg: number, age: number, male: number, minutes: number, finishHr: number) {
  const lpm = 6.9652 + 0.0091 * kg * 2.2046226 - 0.0257 * age + 0.5955 * male - 0.224 * minutes - 0.0115 * finishHr;
  const rel = (lpm * 1000) / kg;
  return { l_per_min: lpm, ml_kg_min: rel, shown: rhu1(rel) };
}

export const weekMinutes = (moderate: number, vigorous: number) => moderate + 2 * vigorous;
export const oneRepMax = (kg: number, reps: number) => rhu(kg * (1 + reps / K.ONE_REP.reps));

export function eventPlan(start: number, weeks = 8): number[] {
  const out: number[] = [];
  let build = start;
  const E = K.EVENT_PLAN;
  for (let w = 1; w <= weeks; w++) {
    if (w === weeks) out.push(rhu((build * E.taper2) / 100));
    else if (w === weeks - 1) out.push(rhu((build * E.taper1) / 100));
    else if (w % E.deloadEvery === 0) out.push(rhu((build * E.deload) / 100));
    else {
      build = rhu((build * E.grow) / 100);
      out.push(build);
    }
  }
  return out;
}

export const comeback = (usual: number) => ({ week1: rhu((usual * K.COMEBACK[0]) / 100, 10), week2: rhu((usual * K.COMEBACK[1]) / 100, 10) });

// ---- behaviour metrics (PSYCHOLOGY 3) ----

export function dayScore(burn: number, burnT: number, zoneM: number, zoneT: number, hours: number, hoursT: number, perf: number): number {
  const part = (v: number, t: number) => (t > 0 ? Math.min(1, v / t) : 0);
  return 0.25 * (part(burn, burnT) + part(zoneM, zoneT) + part(hours, hoursT) + Math.min(1, perf));
}

export function burnProposal(last9: readonly number[], current: number): { p60: number; proposal: number } {
  const p = percentile(last9, K.ADAPTIVE.pct);
  const lim = K.ADAPTIVE.limit;
  return { p60: rhu(p), proposal: Math.max(K.BURN_TARGET.min, rhu(clamp(p, (current * (100 - lim)) / 100, (current * (100 + lim)) / 100), 10)) };
}

export function trend(recent: number, long: number): { change: number; direction: 'steady' | 'up' | 'down' } {
  const ch = (recent - long) / long;
  return { change: ch, direction: Math.abs(ch) <= K.TREND.steady ? 'steady' : ch > 0 ? 'up' : 'down' };
}

export function momentum(dayScores: readonly number[]): { value: number; base: number; ratio: number; word: 'building' | 'holding' | 'easing' } | null {
  if (dayScores.length === 0) return null;
  const v = 100 * ewma(dayScores, K.MOMENTUM.lambda);
  const b = 100 * ewma(dayScores, K.MOMENTUM.baseLambda);
  const ratio = b > 0 ? v / b : 1;
  return { value: v, base: b, ratio, word: ratio > K.MOMENTUM.building ? 'building' : ratio < K.MOMENTUM.easing ? 'easing' : 'holding' };
}

// ---- understanding (7.12, F-13) ----

export function experiment(before: readonly number[], during: readonly number[], keptDays: number, baselineSpread: number, seed: number) {
  if (before.length < K.EXPERIMENT.minValid || during.length < K.EXPERIMENT.minValid) return { verdict: 'not_enough_days' as const };
  const diff = median(during) - median(before);
  const p = permutationP(before, during, seed, median);
  const clear = Math.abs(diff) >= baselineSpread && p < K.EXPERIMENT.p && keptDays * 10 >= during.length * rhu(K.EXPERIMENT.kept * 10);
  return { median_before: median(before), median_during: median(during), difference: diff, p, verdict: clear ? ('clear_change' as const) : ('no_clear_change' as const) };
}

export function insight(yes: readonly number[], no: readonly number[], seed: number) {
  if (yes.length < K.INSIGHT.minDays || no.length < K.INSIGHT.minDays) return { show: false as const, reason: 'too_few_days' as const };
  const gap = mean(yes) - mean(no);
  const p = permutationP(yes, no, seed, mean);
  return { gap, gap_shown: rhu(gap), p, show: Math.abs(gap) >= K.INSIGHT.gap && p < K.INSIGHT.p };
}

// ---- version 5 parity pack (SPEC 17) ----

export const bmr = (kg: number, cm: number, age: number, sex: Sex) => K.RESTING_NEED.kg * kg + K.RESTING_NEED.cm * cm - K.RESTING_NEED.age * age + K.RESTING_NEED[sex];
export const energyFloor = (kg: number, cm: number, age: number, sex: Sex) => rhu(bmr(kg, cm, age, sex), 10);

export function energyGoalDefault(totalKcalDays: readonly number[], kg: number, cm: number, age: number, sex: Sex): number {
  const G = K.ENERGY_GOAL;
  if (totalKcalDays.length >= G.minDays) return Math.max(energyFloor(kg, cm, age, sex), rhu(median(totalKcalDays.slice(-G.days)), G.step));
  return rhu((bmr(kg, cm, age, sex) * G.factor) / 10, G.step);
}

export const macroKcal = (protein: number, carb: number, fat: number) => K.ATWATER.protein * protein + K.ATWATER.carb * carb + K.ATWATER.fat * fat;
export const portion = (per100: number, grams: number) => (per100 * grams) / 100;

export interface NutritionIn {
  kcal: number; goal_kcal: number; protein_g: number; goal_protein_g: number; fibre_g: number; goal_fibre_g: number;
  plants_g: number; goal_plants_g: number; sat_fat_g: number; sodium_mg: number; entries: number; floor: number; hide_energy?: boolean; day_open?: boolean;
}
export function nutritionScore(i: NutritionIn) {
  if (i.entries < 2 || i.kcal * 2 < i.floor) return null;
  let e = 25 * clamp(1 - Math.max(0, Math.abs(i.kcal - i.goal_kcal) / i.goal_kcal - 0.1) / 0.3, 0, 1);
  if (i.day_open && i.kcal <= (i.goal_kcal * 110) / 100) e = 25;
  const pr = 20 * clamp(i.protein_g / i.goal_protein_g, 0, 1);
  const fi = 15 * clamp(i.fibre_g / i.goal_fibre_g, 0, 1);
  const pl = 15 * clamp(i.plants_g / i.goal_plants_g, 0, 1);
  const satLimit = (i.goal_kcal * K.FOOD_GOALS.satFatShare) / 100 / 9;
  const lim = (v: number, limit: number) => 12.5 * clamp(1 - Math.max(0, v / limit - 1) / 0.5, 0, 1);
  const sf = lim(i.sat_fat_g, satLimit);
  const so = lim(i.sodium_mg, K.FOOD_GOALS.sodium);
  return {
    energy: e, protein: pr, fibre: fi, plants: pl, sat_fat: sf, sodium: so, sat_fat_limit_g: satLimit,
    score: i.hide_energy ? rhu(((pr + fi + pl + sf + so) * 100) / 75) : rhu(e + pr + fi + pl + sf + so),
  };
}

export function energyStart(readinessShown: number | null, perf: number | null): number | null {
  const S = K.ENERGY_START;
  if (perf === null) return null;
  if (readinessShown === null) return clamp(rhu(S.perfOnly * Math.min(1, perf)), S.min, S.max);
  return clamp(rhu(S.ready * readinessShown + S.perf * Math.min(1, perf)), S.min, S.max);
}

/** stressMinByLevel: pairs of [stress score, minutes]. */
export function energyNow(start: number, awakeMin: number, trimp: number, stressMinByLevel: readonly (readonly [number, number])[], napMin: number, breatheMin: number): number {
  const D = K.ENERGY_DRAIN;
  const G = K.ENERGY_GAIN;
  const drain = D.awake * awakeMin + D.trimp * trimp + D.stress * stressMinByLevel.reduce((a, [l, m]) => a + l * m, 0);
  const gain = G.nap * Math.min(napMin, G.napCap) + G.breathe * breatheMin;
  return clamp(start - drain + gain, K.ENERGY_START.min, K.ENERGY_START.max);
}

export function plates(target: number, bar: number, available: readonly number[], sides = 2): { per_side: number[]; reached: number } {
  let perSide = (target - bar) / sides;
  const out: number[] = [];
  if (perSide < 0) return { per_side: [], reached: bar };
  for (const pl of [...available].sort((a, b) => b - a)) {
    while (perSide - pl >= -1e-9) {
      out.push(pl);
      perSide -= pl;
    }
  }
  return { per_side: out, reached: bar + sides * out.reduce((a, b) => a + b, 0) };
}

export const effectiveSets = (primary: number, secondary: number) => primary + 0.5 * secondary;
export const fatigueAfter = (prev: number, hours: number, newSets: number) =>
  clamp(prev * 0.5 ** (hours / K.MUSCLE.halfLifeH) + Math.min(1, newSets / K.MUSCLE.setsFull), 0, K.MUSCLE.maxFatigue);
export function freshness(fatigue: number): { value: number; label: 'fresh' | 'recovering' | 'worked' } {
  const v = rhu(100 * (1 - clamp(fatigue, 0, 1)));
  return { value: v, label: v >= K.MUSCLE.fresh ? 'fresh' : v >= K.MUSCLE.recovering ? 'recovering' : 'worked' };
}

export const intervalTotal = (warm: number, work: number, rest: number, repeats: number, cool: number) => warm + repeats * work + (repeats - 1) * rest + cool;

export function pacer(goalM: number, goalS: number, doneM: number, elapsedS: number) {
  const pace = goalS / (goalM / 1000);
  const ahead = (doneM / 1000) * pace - elapsedS;
  const projected = doneM > 0 ? elapsedS + ((goalM - doneM) / 1000) * (elapsedS / (doneM / 1000)) : null;
  return { pace_s_per_km: pace, ahead_s: rhu(ahead), projected_s: projected !== null ? rhu(projected) : null };
}

export function routeGap(past: readonly (readonly [number, number])[], doneM: number, elapsedS: number): number {
  for (let i = 0; i + 1 < past.length; i++) {
    const [t0, d0] = past[i];
    const [t1, d1] = past[i + 1];
    if (t0 <= elapsedS && elapsedS <= t1) return rhu(doneM - (d0 + ((d1 - d0) * (elapsedS - t0)) / (t1 - t0)));
  }
  return rhu(doneM - past[past.length - 1][1]);
}

export const mmol = (mgdl: number) => rhu1(mgdl / K.GLUCOSE_DIV);

export function zoneByMethod(hr: number, method: 'reserve' | 'max' | 'threshold' | 'custom', rest: number, max: number, lthr: number | null, edges: readonly number[] | null): number {
  if (method === 'reserve') return zone(reserve(hr, rest, max));
  if (method === 'max') return zone(hr / max);
  if (method === 'threshold') {
    const f = hr / (lthr ?? 1);
    return f < 0.7 ? 0 : f < 0.85 ? 1 : f < 0.9 ? 2 : f < 0.95 ? 3 : f < 1 ? 4 : 5;
  }
  return (edges ?? []).filter((e) => hr >= e).length;
}

export { median, spread };

// ---- Vitality Age inputs (7.11). References are DECISIONS logged in docs/DEVIATIONS.md ----
export type VitalityKey = 'vo2' | 'rhr' | 'sleep';
export interface VitalityPart { key: VitalityKey; value: number; reference: number; hr: number; years: number }
/** VO2 reference for age and sex: the middle of the usual adult range, falling 0.3 per year after 20. */
export const vo2Reference = (age: number, sex: Sex) => rhu1((sex === 'female' ? 40 : sex === 'male' ? 47 : 43.5) - 0.3 * Math.max(0, age - 20));
export function vitalityParts(age: number, sex: Sex, avg: { vo2: number | null; rhr: number | null; sleepMin: number | null }): { age: number; parts: VitalityPart[] } | null {
  const parts: VitalityPart[] = [];
  const years = (hr: number) => Math.log(hr) / K.GOMPERTZ;
  if (avg.vo2 !== null) {
    const ref = vo2Reference(age, sex);
    const hr = Math.pow(0.87, (avg.vo2 - ref) / 3.5);
    parts.push({ key: 'vo2', value: avg.vo2, reference: ref, hr, years: years(hr) });
  }
  if (avg.rhr !== null) {
    const hr = Math.pow(1.09, (avg.rhr - 60) / 10);
    parts.push({ key: 'rhr', value: avg.rhr, reference: 60, hr, years: years(hr) });
  }
  if (avg.sleepMin !== null) {
    const hr = avg.sleepMin < 420 ? 1.12 : avg.sleepMin > 540 ? 1.3 : 1;
    parts.push({ key: 'sleep', value: avg.sleepMin, reference: 480, hr, years: years(hr) });
  }
  if (!parts.length) return null;
  return { age: vitality(age, parts.map((p) => p.hr)), parts };
}
