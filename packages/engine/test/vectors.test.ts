// Runs every case in vectors.json against the engine (T-011). The file is never edited.
import { describe, expect, it } from 'vitest';
import vectors from './vectors.json';
import * as S from '../src/scores';
import { mulberry32, rhu, rhu1 } from '../src/math';

type Case = { fn: string; name: string; in: any; expect: any; phase?: string };
const TOL = vectors.tolerance;

const call: Record<string, (i: any) => unknown> = {
  hrmax: (i) => S.hrmax(i.user, i.observed, i.age),
  reserve: (i) => { const r = S.reserve(i.hr, i.rest, i.max); return { r, zone: S.zone(r), intensity: S.intensity(r) }; },
  classify: (i) => ({ zone: S.zone(i.r), intensity: S.intensity(i.r) }),
  trimp_min: (i) => S.trimpMin(i.r, i.sex),
  load_day: (i) => {
    const t = (i.blocks as [number, number][]).reduce((a, [m, r]) => a + m * S.trimpMin(r, i.sex), 0);
    return { trimp: t, load: S.loadRaw(t), shown: S.loadShown(t), band: S.loadBand(S.loadShown(t)) };
  },
  load: (i) => ({ load: S.loadRaw(i.trimp), shown: S.loadShown(i.trimp), band: S.loadBand(S.loadShown(i.trimp)) }),
  strength_addon: (i) => S.strengthAddon(i.effort, i.minutes, i.hr_trimp),
  readiness: (i) => S.readiness(i.terms),
  readiness_band: (i) => S.readinessFromRaw(i.raw),
  confidence: (i) => S.confidence(i.nights),
  z: (i) => S.z(i.today, i.median, i.spread, i.floor),
  baseline: (i) => S.baseline(i.values),
  load_target: (i) => S.loadTarget(i.history, i.band, i.balance),
  balance: (i) => { const b = S.balance(i.trimp); return { ratio: b, class: b === null ? null : S.balanceClass(b) }; },
  sleep_need: (i) => S.sleepNeed(i.base, i.asleep_7, i.need_7, i.load_shown, i.nap_min),
  sleep_score: (i) => S.sleepScore(i.asleep, i.need, i.onset_off_min, i.efficiency),
  stress: (i) => { const s = S.stressScore(i.p); return { score: s, level: S.stressLevel(s) }; },
  vitality: (i) => S.vitality(i.age, i.hazard_ratios),
  vo2_fallback: (i) => S.vo2Fallback(i.hrmax, i.hrrest),
  walk_test: (i) => S.walkTest(i.kg, i.age, i.male, i.minutes, i.finish_hr),
  week_minutes: (i) => S.weekMinutes(i.moderate, i.vigorous),
  one_rep_max: (i) => S.oneRepMax(i.kg, i.reps),
  event_plan: (i) => S.eventPlan(i.start, i.weeks),
  comeback: (i) => S.comeback(i.usual),
  day_score: (i) => S.dayScore(i.burn, i.burn_target, i.zone, i.zone_target, i.hours, i.hours_target, i.sleep_perf),
  burn_proposal: (i) => S.burnProposal(i.last9, i.current),
  trend: (i) => S.trend(i.recent, i.long),
  round: (i) => rhu(i.value, i.step),
  dip: (i) => { const d = S.dip(i.awake_mean, i.sleeping_hr); return { percent: d, shown: rhu1(d) }; },
  social_jet_lag: (i) => S.socialJetLag(i.work_mid_min, i.free_mid_min),
  sri: (i) => S.sri(i.days),
  mulberry32: (i) => { const g = mulberry32(i.seed); return [g(), g(), g(), g(), g()]; },
  experiment: (i) => S.experiment(i.before, i.during, i.kept_days, i.baseline_spread, i.seed),
  insight: (i) => S.insight(i.yes, i.no, i.seed),
  bmr: (i) => ({ bmr: S.bmr(i.kg, i.cm, i.age, i.sex), floor: S.energyFloor(i.kg, i.cm, i.age, i.sex) }),
  energy_goal_default: (i) => S.energyGoalDefault(i.total_kcal_days, i.kg, i.cm, i.age, i.sex),
  macro_kcal: (i) => S.macroKcal(i.protein_g, i.carb_g, i.fat_g),
  portion: (i) => S.portion(i.per100, i.grams),
  nutrition_score: (i) => S.nutritionScore(i),
  net_energy: (i) => i.intake - i.used,
  energy_start: (i) => S.energyStart(i.readiness, i.sleep_performance),
  energy_now: (i) => { const v = S.energyNow(i.start, i.awake_min, i.trimp, i.stress_min_by_level, i.nap_min, i.breathe_min); return { value: v, shown: rhu(v) }; },
  plates: (i) => S.plates(i.target, i.bar, i.available, i.sides),
  effective_sets: (i) => S.effectiveSets(i.primary, i.secondary),
  muscle_freshness: (i) => { const f = S.fatigueAfter(i.prev_fatigue, i.hours_since, i.new_effective_sets); const fr = S.freshness(f); return { fatigue: f, freshness: fr.value, label: fr.label }; },
  interval_total: (i) => S.intervalTotal(i.warm_s, i.work_s, i.rest_s, i.repeats, i.cool_s),
  pacer: (i) => S.pacer(i.goal_m, i.goal_s, i.done_m, i.elapsed_s),
  route_gap: (i) => S.routeGap(i.past, i.done_m, i.elapsed_s),
  mmol: (i) => S.mmol(i.mgdl),
  zone_by_method: (i) => S.zoneByMethod(i.hr, i.method, i.rest, i.max, i.lthr, i.edges),
};

function close(actual: unknown, expected: unknown, path: string): void {
  if (typeof expected === 'number') {
    expect(typeof actual, path).toBe('number');
    if (Number.isInteger(expected) && Number.isInteger(actual as number)) expect(actual, path).toBe(expected);
    else expect(Math.abs((actual as number) - expected), `${path}: ${actual} vs ${expected}`).toBeLessThanOrEqual(TOL * Math.max(1, Math.abs(expected)));
    return;
  }
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual), path).toBe(true);
    expect((actual as unknown[]).length, path).toBe(expected.length);
    expected.forEach((e, k) => close((actual as unknown[])[k], e, `${path}[${k}]`));
    return;
  }
  if (expected && typeof expected === 'object') {
    for (const [k, v] of Object.entries(expected)) close((actual as Record<string, unknown>)?.[k], v, `${path}.${k}`);
    return;
  }
  expect(actual, path).toEqual(expected);
}

describe('vectors', () => {
  const cases = vectors.cases as Case[];
  it('every function named in the file exists', () => {
    const missing = [...new Set(cases.map((c) => c.fn))].filter((f) => !call[f]);
    expect(missing).toEqual([]);
  });
  for (const c of cases) {
    it(`${c.fn}: ${c.name}`, () => close(call[c.fn](c.in), c.expect, c.fn));
  }
});
