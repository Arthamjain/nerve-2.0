// computeDay: raw minutes, sleep sessions, nightly values and history in; every score for one civil
// date out (SPEC 11.3 step 5, ST-06 order). Pure: "now" and every input arrive as arguments.
import * as K from './constants';
import { clamp, mean, median, rhu, rhu1, spread, sum } from './math';
import * as S from './scores';
import { addDays, ageOn, civilDate, hourOfDay, MIN_MS, minuteOfDay, weekday } from './time';

export type Stage = 'awake' | 'light' | 'deep' | 'rem' | 'asleep';

export interface Profile {
  sex: S.Sex;
  birth: string | null;
  heightCm: number | null;
  weightKg: number | null;
  maxHrUser: number | null;
  sleepBaseUser: number | null;
  wakeMin: number | null; // the user's set wake time, minutes after midnight
}

export interface MinuteIn { t: number; off: number; hr: number | null; steps: number; kcal: number; metres: number }
export interface SleepIn { id: string; start: number; end: number; off: number; stages: { start: number; end: number; stage: Stage }[] }
export interface NightlyIn { rhr: number | null; hrv: number | null; rr: number | null; temp: number | null; spo2: number | null; vo2: number | null }
export interface WorkoutIn { id: string; start: number; end: number; off: number; type: string; title: string | null; effort: number | null; source: string; metres: number | null; kcal: number | null }

/** What earlier dates left behind, oldest first. Built by the store from stored summaries. */
export interface History {
  nights: { date: string; valid: boolean; hrv: number | null; rhr: number | null; rr: number | null; temp: number | null; spo2: number | null }[];
  loads: number[]; // stored Load of earlier days
  trimps: number[]; // daily TRIMP of earlier days, up to 120
  sleep7: { asleep: number | null; need: number | null }[]; // the 7 nights before this one
  onsets: number[]; // signed minutes from midnight of the last 13 main-sleep onsets
  wakes: number[]; // minutes after midnight of recent wake times
  burnValid: number[]; // active kcal of the last valid days
  prevLoadShown: number | null;
  prevNapMin: number;
  prevPlanBedMin: number | null; // last night's planned bedtime, minutes from midnight (may exceed 1440)
  prevBand: S.ReadyBand | null;
  dayScores: number[];
  stillRef: [number, number][]; // [part of day, median hr] of still windows, last 14 days
  epochs: string[]; // asleep (1) or awake (0) per 10 minutes for the days before, newest last
}

export interface DayInput {
  date: string;
  now: number;
  nowOff: number;
  profile: Profile;
  observedMax: number | null;
  minutes: MinuteIn[]; // every minute of this civil date that has any row, oldest first
  sleepMinutes: { t: number; hr: number | null }[]; // heart rate during the main sleep (crosses midnight)
  sleeps: SleepIn[]; // every session that overlaps this date or ends on it
  nightly: NightlyIn;
  workouts: WorkoutIn[];
  history: History;
  goals: { burn: number | null; zone: number | null; hours: number | null };
  paused: boolean;
  heartSwitch: boolean; // J9: count Zone by pace as well
  breatheMin: number;
}

export interface Baseline { median: number; spread: number; n: number }

export interface WorkoutOut {
  id: string; type: string; title: string | null; start: number; end: number; off: number; minutes: number;
  trimp: number | null; load: number | null; avgHr: number | null; maxHr: number | null; metres: number | null; kcal: number | null;
  addon: number; waiting: boolean; source: string; effort: number | null; zones: number[];
}

export interface SleepOut {
  id: string; start: number; end: number; off: number; inBed: number; asleepRaw: number; asleep: number; efficiency: number;
  onsetMin: number; need: number; needParts: { base: number; debt: number; debtAdd: number; loadAdd: number; nap: number };
  perf: number; score: number; parts: { duration: number; consistency: number; continuity: number }; label: S.SleepLabel;
  stages: { awake: number; light: number; deep: number; rem: number };
  segments: { start: number; end: number; stage: Stage }[];
  sleepingHr: number | null; lowestHr: number | null; lowestAt: number | null; hrSeries: [number, number][];
}

export interface DaySummary {
  date: string;
  engine: string;
  state: 'fresh' | 'notworn' | 'partial' | 'paused';
  isToday: boolean;
  newest: number | null;
  age: number | null;
  hrMax: number;
  rest: number | null;
  readiness: { value: number | null; band: S.ReadyBand | null; confidence: S.Confidence; Z: number | null; reason: string | null; nights: number;
    terms: { hrv: number | null; rhr: number | null; sleep: number | null; rr: number | null; temp: number | null } };
  baselines: { hrv: Baseline | null; rhr: Baseline | null; rr: Baseline | null; temp: Baseline | null; spo2: Baseline | null };
  nightly: NightlyIn;
  sleep: SleepOut | null;
  naps: { start: number; end: number; minutes: number }[];
  napMin: number;
  load: { trimp: number; value: number; band: S.LoadBand; target: { low: number; high: number } | null; balance: number | null; balanceClass: S.BalanceClass | null; zoneMin: number[]; addon: number };
  workouts: WorkoutOut[];
  three: { burn: number; burnTarget: number; zone: number; zoneTarget: number; hours: number; hoursTarget: number; byPace: boolean };
  coverage: number | null;
  steps: number;
  metres: number;
  hourly: { zone: number[]; steps: number[]; kcal: number[] };
  hrSeries: [number, number][]; // [minute of day, mean hr] in 5-minute steps
  stress: { windows: [number, number][]; byLevel: { low: number; medium: number; high: number }; now: number | null; still: [number, number][]; enough: boolean };
  energy: { start: number; now: number; series: [number, number][]; awakeMin: number; parts: { awake: number; activity: number; stress: number; gain: number }; stressMin: number } | null;
  dayScore: number | null;
  momentum: { value: number; base: number; word: 'building' | 'holding' | 'easing' } | null;
  tonight: { need: number; debt: number; bedMin: number; wakeMin: number; base: number; debtAdd: number; loadAdd: number; nap: number };
  sri: number | null;
  brisk: number;
  longestSit: number;
  weekMinutesToday: number;
  epochs: string;
  validNight: boolean;
  validDay: boolean;
}

const minsOf = (a: number, b: number) => Math.max(0, (b - a) / MIN_MS);
const ASLEEP: Stage[] = ['light', 'deep', 'rem', 'asleep'];

/** Signed minutes from midnight: an onset at 11:10 pm is −50, at 1:40 am is 100. */
export function signedMinute(t: number, off: number): number {
  const m = minuteOfDay(t, off);
  return m >= 720 ? m - 1440 : m;
}

function asleepMinutes(s: SleepIn): number {
  if (s.stages.length === 0) return minsOf(s.start, s.end);
  return sum(s.stages.filter((x) => ASLEEP.includes(x.stage)).map((x) => minsOf(x.start, x.end)));
}

function isNapCandidate(s: SleepIn): boolean {
  const len = minsOf(s.start, s.end);
  const h = hourOfDay(s.start, s.off);
  return len < K.NAP.maxMin && h >= K.NAP.fromHour && h < K.NAP.toHour;
}

/** DF-02 and E-55: main sleep and naps of a date. */
export function pickSleep(date: string, sessions: SleepIn[]): { main: SleepIn | null; naps: SleepIn[] } {
  const ending = sessions.filter((s) => civilDate(s.end, s.off) === date);
  const nonNap = ending.filter((s) => !isNapCandidate(s)).sort((a, b) => minsOf(b.start, b.end) - minsOf(a.start, a.end));
  const main = nonNap[0] ?? null;
  const naps = ending.filter((s) => isNapCandidate(s) && s !== main && (!main || Math.abs(s.start - main.end) >= K.NAP.gapMin * MIN_MS));
  return { main, naps };
}

function baselineOf(values: (number | null)[], floor = 0): Baseline | null {
  const v = values.filter((x): x is number => x !== null);
  if (v.length === 0) return null;
  return { median: median(v), spread: Math.max(spread(v), 0) + 0 * floor, n: v.length };
}

const inRange = (v: number | null, lo: number, hi: number) => (v !== null && v >= lo && v <= hi ? v : null);

/** The last 30 valid nights before the date, per metric (E-05, DF-03, section 4). */
export function baselines(nights: History['nights']) {
  const valid = nights.filter((n) => n.valid);
  const last = (pick: (n: History['nights'][number]) => number | null) => valid.map(pick).filter((x): x is number => x !== null).slice(-K.BASELINE_NIGHTS);
  return {
    hrv: baselineOf(last((n) => (inRange(n.hrv, 3, 300) === null ? null : Math.log(n.hrv as number)))),
    rhr: baselineOf(last((n) => inRange(n.rhr, 25, 130))),
    rr: baselineOf(last((n) => inRange(n.rr, 4, 40))),
    temp: baselineOf(last((n) => inRange(n.temp, -5, 5))),
    spo2: baselineOf(last((n) => inRange(n.spo2, 70, 100))),
  };
}

/** Percentile rank of a value among references: share below plus half the ties. */
function rank(value: number, refs: number[]): number {
  let below = 0;
  let equal = 0;
  for (const r of refs) {
    if (r < value) below++;
    else if (r === value) equal++;
  }
  return (below + 0.5 * equal) / refs.length;
}

export function computeDay(inp: DayInput): DaySummary {
  const { date, profile, history: H } = inp;
  const age = profile.birth ? ageOn(profile.birth, date) : null;
  const isToday = civilDate(inp.now, inp.nowOff) === date;

  // ---- sleep sessions of the date ----
  const { main, naps } = pickSleep(date, inp.sleeps);
  const napMin = sum(naps.map((n) => asleepMinutes(n)));
  const inSleep = (t: number) => inp.sleeps.some((s) => t >= s.start && t < s.end);

  // ---- nightly values and baselines ----
  const nightly: NightlyIn = {
    rhr: inRange(inp.nightly.rhr, 25, 130), hrv: inRange(inp.nightly.hrv, 3, 300), rr: inRange(inp.nightly.rr, 4, 40),
    temp: inRange(inp.nightly.temp, -5, 5), spo2: inRange(inp.nightly.spo2, 70, 100), vo2: inRange(inp.nightly.vo2, 10, 90),
  };
  const B = baselines(H.nights);

  // resting heart rate: Google's daily value, else the lowest 30-minute mean during the main sleep (7.1)
  let rest = nightly.rhr;
  const sleepHrs = inp.sleepMinutes.filter((m) => m.hr !== null) as { t: number; hr: number }[];
  if (rest === null && sleepHrs.length >= 30) {
    let best = Infinity;
    for (let i = 0; i + 30 <= sleepHrs.length; i++) best = Math.min(best, mean(sleepHrs.slice(i, i + 30).map((m) => m.hr)));
    rest = best;
  }
  if (rest === null && B.rhr) rest = B.rhr.median;
  const hrMax = S.hrmax(profile.maxHrUser, inp.observedMax, age ?? 30);
  const rOf = (hr: number) => (rest === null ? 0 : S.reserve(hr, rest, hrMax));

  // ---- minutes of the day ----
  const mins = inp.minutes;
  const awake = mins.filter((m) => !inSleep(m.t));
  const newest = mins.length ? Math.max(...mins.filter((m) => m.hr !== null || m.steps > 0).map((m) => m.t), -Infinity) : null;
  const awakeWithHr = awake.filter((m) => m.hr !== null).length;
  // waking coverage counts awake minutes up to now on an open day, the whole date otherwise
  let awakeTotal: number;
  {
    const dayStartOff = mins[0]?.off ?? inp.nowOff;
    const dayStart = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) - dayStartOff * MIN_MS;
    // an open day counts up to the newest data, since the band syncs in batches (SPEC 5.1)
    const lastSeen = newest !== null && newest !== -Infinity ? newest + MIN_MS : inp.now;
    const dayEnd = isToday ? Math.min(inp.now, lastSeen, dayStart + 1440 * MIN_MS) : dayStart + 1440 * MIN_MS;
    let sleepInDay = 0;
    for (const s of inp.sleeps) sleepInDay += minsOf(Math.max(s.start, dayStart), Math.min(s.end, dayEnd));
    awakeTotal = Math.max(0, minsOf(dayStart, dayEnd) - sleepInDay);
  }
  const coverage = awakeTotal > 0 ? Math.min(1, awakeWithHr / awakeTotal) : null;
  const partial = coverage !== null && coverage < K.COVERAGE_PARTIAL;
  const notWorn = awakeWithHr === 0 && !(main && sleepHrs.length > 0);

  const workoutAt = (t: number) => inp.workouts.find((w) => t >= w.start && t < w.end);
  const byPace = inp.heartSwitch || partial;

  let trimp = 0;
  const zoneMin = [0, 0, 0, 0, 0];
  let zoneCount = 0;
  let moderate = 0;
  let vigorous = 0;
  let brisk = 0;
  const hourly = { zone: new Array(24).fill(0), steps: new Array(24).fill(0), kcal: new Array(24).fill(0) };
  for (const m of mins) {
    const h = hourOfDay(m.t, m.off);
    hourly.steps[h] += m.steps;
    hourly.kcal[h] += m.kcal;
    if (m.steps >= K.BRISK.steps) brisk++;
    if (inSleep(m.t)) continue;
    const r = m.hr !== null ? rOf(m.hr) : 0;
    if (m.hr !== null) {
      trimp += S.trimpMin(r, profile.sex);
      const zn = S.zone(r);
      if (zn > 0) zoneMin[zn - 1]++;
      if (r >= K.WEEK_MINUTES.vigorous) vigorous++;
      else if (r >= K.WEEK_MINUTES.moderate) moderate++;
    }
    if (r >= K.ZONE_R || (byPace && m.steps >= K.BRISK.steps)) {
      zoneCount++;
      hourly.zone[h]++;
    }
  }

  // ---- workouts ----
  let addonTotal = 0;
  const workouts: WorkoutOut[] = inp.workouts.map((w) => {
    const wm = mins.filter((m) => m.t >= w.start && m.t < w.end);
    const hrs = wm.filter((m) => m.hr !== null).map((m) => m.hr as number);
    const wt = sum(wm.map((m) => (m.hr !== null ? S.trimpMin(rOf(m.hr), profile.sex) : 0)));
    const zones = [0, 0, 0, 0, 0];
    for (const h of hrs) { const zn = S.zone(rOf(h)); if (zn > 0) zones[zn - 1]++; }
    const addon = w.type === 'strength' && w.effort ? S.strengthAddon(w.effort, minsOf(w.start, w.end), wt) : 0;
    addonTotal += addon;
    const metres = w.metres ?? (sum(wm.map((m) => m.metres)) || null);
    return {
      id: w.id, type: w.type, title: w.title, start: w.start, end: w.end, off: w.off, minutes: rhu(minsOf(w.start, w.end)),
      trimp: hrs.length ? wt + addon : null, load: hrs.length ? S.loadShown(wt + addon) : null,
      avgHr: hrs.length ? rhu(mean(hrs)) : null, maxHr: hrs.length ? rhu(Math.max(...hrs)) : null,
      metres, kcal: w.kcal ?? (sum(wm.map((m) => m.kcal)) || null), addon, waiting: hrs.length === 0, source: w.source, effort: w.effort, zones,
    };
  });
  const dayTrimp = trimp + addonTotal;
  const loadValue = S.loadShown(dayTrimp);
  const balanceRatio = S.balance([...H.trimps, dayTrimp].slice(-K.BALANCE_WINDOW));

  // ---- sleep ----
  const base = S.sleepBase(age, profile.sleepBaseUser);
  let sleep: SleepOut | null = null;
  if (main) {
    const asleepRaw = asleepMinutes(main);
    const asleep = Math.max(0, asleepRaw - K.ADJ_SLEEP_MIN);
    const inBed = minsOf(main.start, main.end);
    const known = H.sleep7.filter((n) => n.asleep !== null && n.need !== null) as { asleep: number; need: number }[];
    const { debt, need } = S.sleepNeed(base, known.map((n) => n.asleep), known.map((n) => n.need), H.prevLoadShown ?? 0, H.prevNapMin);
    const firstAsleep = main.stages.find((s) => ASLEEP.includes(s.stage));
    const onset = firstAsleep ? firstAsleep.start : main.start;
    const onsetSigned = signedMinute(onset, main.off);
    const onsetOff = H.onsets.length ? Math.abs(onsetSigned - median(H.onsets.slice(-K.SLEEP_SCORE.onsetNights))) : K.SLEEP_SCORE.freeMin;
    const eff = inBed > 0 ? asleepRaw / inBed : 0;
    const sc = S.sleepScore(asleep, need, onsetOff, eff);
    const st = { awake: 0, light: 0, deep: 0, rem: 0 };
    for (const s of main.stages) {
      const m = minsOf(s.start, s.end);
      if (s.stage === 'asleep') st.light += m;
      else st[s.stage] += m;
    }
    const asleepHr = sleepHrs.filter((m) => main.stages.length === 0 || main.stages.some((s) => ASLEEP.includes(s.stage) && m.t >= s.start && m.t < s.end));
    let lowest: { hr: number; t: number } | null = null;
    for (const m of asleepHr) if (!lowest || m.hr < lowest.hr) lowest = { hr: m.hr, t: m.t };
    const series: [number, number][] = [];
    for (let i = 0; i < sleepHrs.length; i += 5) {
      const chunk = sleepHrs.slice(i, i + 5);
      series.push([rhu((chunk[0].t - main.start) / MIN_MS), rhu1(mean(chunk.map((c) => c.hr)))]);
    }
    sleep = {
      id: main.id, start: main.start, end: main.end, off: main.off, inBed: rhu(inBed), asleepRaw: rhu(asleepRaw), asleep: rhu(asleep), efficiency: eff,
      onsetMin: onsetSigned, need,
      needParts: { base, debt: rhu(debt), debtAdd: rhu(Math.min(K.DEBT_SHARE * debt, K.DEBT_CAP)), loadAdd: S.loadAdd(H.prevLoadShown ?? 0), nap: Math.min(H.prevNapMin, K.NAP_CREDIT_CAP) },
      perf: Math.min(1, asleep / need), score: sc.score, parts: { duration: sc.duration, consistency: sc.consistency, continuity: sc.continuity }, label: sc.label,
      stages: { awake: rhu(st.awake), light: rhu(st.light), deep: rhu(st.deep), rem: rhu(st.rem) },
      segments: main.stages.length ? main.stages : [{ start: main.start, end: main.end, stage: 'asleep' }],
      sleepingHr: asleepHr.length ? rhu(mean(asleepHr.map((m) => m.hr))) : null, lowestHr: lowest ? rhu(lowest.hr) : null, lowestAt: lowest?.t ?? null, hrSeries: series,
    };
  }
  const validNight = !!sleep && sleep.inBed >= K.MAIN_SLEEP_VALID_MIN;

  // ---- Readiness (7.2) ----
  const nightsN = Math.min(B.hrv?.n ?? 0, B.rhr?.n ?? 0);
  const conf = S.confidence(nightsN);
  const terms = { hrv: null as number | null, rhr: null as number | null, sleep: null as number | null, rr: null as number | null, temp: null as number | null };
  let ready: DaySummary['readiness'] = { value: null, band: null, confidence: conf, Z: null, reason: null, nights: nightsN, terms };
  if (!sleep) ready.reason = 'no_sleep';
  else if (nightly.hrv === null) ready.reason = 'no_hrv';
  else if (nightly.rhr === null) ready.reason = 'no_rhr';
  else if (conf === 'calibrating') ready.reason = 'calibrating';
  else {
    terms.hrv = S.z(Math.log(nightly.hrv), B.hrv!.median, B.hrv!.spread, K.SPREAD_FLOORS.hrv);
    terms.rhr = -S.z(nightly.rhr, B.rhr!.median, B.rhr!.spread, K.SPREAD_FLOORS.rhr);
    terms.sleep = S.zSleep(sleep.perf);
    terms.rr = nightly.rr !== null && B.rr ? S.zRr(S.z(nightly.rr, B.rr.median, B.rr.spread, K.SPREAD_FLOORS.rr)) : null;
    terms.temp = nightly.temp !== null ? S.zTemp(nightly.temp) : null;
    const r = S.readiness([terms.hrv, terms.rhr, terms.sleep, terms.rr, terms.temp]);
    ready = { value: r.shown, band: r.band, confidence: conf, Z: r.Z, reason: null, nights: nightsN, terms };
  }

  // ---- Load target (7.4) ----
  const target = ready.reason === 'calibrating' || nightsN < K.CONFIDENCE_NIGHTS[0] ? null : S.loadTarget(H.loads, ready.band ?? 'steady', S.balance(H.trimps));

  // ---- daily three (7.7) ----
  const burn = rhu(sum(mins.map((m) => m.kcal)));
  const burnHist = H.burnValid.slice(-K.BURN_TARGET.days);
  const burnDefault = burnHist.length >= K.BURN_TARGET.minDays ? Math.max(K.BURN_TARGET.min, rhu(median(burnHist), K.BURN_TARGET.step)) : K.BURN_TARGET.fallback;
  const burnTarget = inp.goals.burn ?? burnDefault;
  const zoneTarget = inp.goals.zone ?? K.ZONE_TARGET;
  const hoursTarget = inp.goals.hours ?? K.HOURS_TARGET;
  const hours = hourly.steps.filter((s) => s >= K.HOUR_STEPS).length;
  const steps = sum(mins.map((m) => m.steps));
  const metres = sum(mins.map((m) => m.metres));

  // longest sit: consecutive awake 10-minute windows under 50 steps, between the first and last step of the day
  let longestSit = 0;
  {
    let run = 0;
    for (let w = 0; w < 144; w++) {
      const ws = sum(awake.filter((m) => Math.floor(minuteOfDay(m.t, m.off) / K.SIT.windowMin) === w).map((m) => m.steps));
      const anyData = awake.some((m) => Math.floor(minuteOfDay(m.t, m.off) / K.SIT.windowMin) === w && m.hr !== null);
      if (anyData && ws < K.SIT.steps) { run += K.SIT.windowMin; longestSit = Math.max(longestSit, run); } else run = 0;
    }
  }

  // ---- heart rate series for the chart: 5-minute means ----
  const hrSeries: [number, number][] = [];
  {
    const buckets = new Map<number, number[]>();
    for (const m of mins) if (m.hr !== null) {
      const k = Math.floor(minuteOfDay(m.t, m.off) / 5) * 5;
      (buckets.get(k) ?? buckets.set(k, []).get(k)!).push(m.hr);
    }
    for (const [k, v] of [...buckets.entries()].sort((a, b) => a[0] - b[0])) hrSeries.push([k, rhu1(mean(v))]);
  }

  // ---- stress (7.8) ----
  const winSteps = new Map<number, number>();
  const winHr = new Map<number, number[]>();
  const winOk = new Map<number, boolean>();
  for (const m of mins) {
    const w = Math.floor(minuteOfDay(m.t, m.off) / K.STRESS.windowMin);
    winSteps.set(w, (winSteps.get(w) ?? 0) + m.steps);
    const ok = !inSleep(m.t) && !workoutAt(m.t);
    winOk.set(w, (winOk.get(w) ?? true) && ok);
    if (m.hr !== null) (winHr.get(w) ?? winHr.set(w, []).get(w)!).push(m.hr);
  }
  const still: [number, number][] = [];
  const stillStart: number[] = [];
  for (const [w, hrs] of winHr) {
    if (!winOk.get(w) || hrs.length < 3) continue;
    if ((winSteps.get(w) ?? 0) >= K.STRESS.stillSteps || (winSteps.get(w - 1) ?? 0) >= K.STRESS.stillSteps) continue;
    const startMin = w * K.STRESS.windowMin;
    still.push([Math.floor(startMin / 60 / K.STRESS.partHours), median(hrs)]);
    stillStart.push(startMin);
  }
  const refByPart = new Map<number, number[]>();
  for (const [p, hr] of H.stillRef) (refByPart.get(p) ?? refByPart.set(p, []).get(p)!).push(hr);
  const windows: [number, number][] = [];
  const byLevel = { low: 0, medium: 0, high: 0 };
  let stressEnough = false;
  still.forEach(([part, hr], i) => {
    const refs = refByPart.get(part) ?? [];
    if (refs.length < K.STRESS.refMin) return;
    stressEnough = true;
    const sc = S.stressScore(rank(hr, refs));
    windows.push([stillStart[i], sc]);
    byLevel[S.stressLevel(sc)] += K.STRESS.windowMin;
  });
  windows.sort((a, b) => a[0] - b[0]);

  // ---- Energy (F-33, E-58 to E-61) ----
  let energy: DaySummary['energy'] = null;
  const eStart = sleep ? S.energyStart(ready.value, sleep.perf) : null;
  if (sleep && eStart !== null && newest !== null && newest >= sleep.end) {
    const wake = sleep.end;
    const series: [number, number][] = [];
    const scoreAt = new Map(windows.map(([s, v]) => [s, v]));
    const step = K.ENERGY_SLOT_MIN * MIN_MS;
    let last = { awake: 0, trimp: 0, stress: 0, nap: 0, stressMin: 0 };
    const stateAt = (until: number) => {
      let aw = 0; let tr = 0; let st = 0; let nap = 0; let stMin = 0;
      for (const m of mins) {
        if (m.t < wake || m.t >= until) continue;
        if (naps.some((n) => m.t >= n.start && m.t < n.end)) { nap++; continue; }
        if (inSleep(m.t)) continue;
        aw++;
        if (m.hr !== null) tr += S.trimpMin(rOf(m.hr), profile.sex);
        const sv = scoreAt.get(Math.floor(minuteOfDay(m.t, m.off) / K.STRESS.windowMin) * K.STRESS.windowMin);
        if (sv !== undefined && sv > 0) { st += sv; stMin++; }
      }
      // minutes without rows still count as awake time
      aw = Math.max(aw, minsOf(wake, until) - nap - sum(inp.sleeps.filter((s) => s.start >= wake && s.start < until).map((s) => minsOf(s.start, Math.min(s.end, until)))));
      return { awake: aw, trimp: tr, stress: st, nap, stressMin: stMin };
    };
    for (let t = wake; ; t += step) {
      const until = Math.min(t, newest + MIN_MS);
      const s = stateAt(until);
      const v = S.energyNow(eStart, s.awake, s.trimp, [[1, s.stress]], s.nap, 0);
      series.push([signedMinute(until, sleep.off) < 0 ? minuteOfDay(until, sleep.off) : minuteOfDay(until, sleep.off), rhu(v)]);
      last = s;
      if (until >= newest + MIN_MS) break;
    }
    const D = K.ENERGY_DRAIN;
    const nowV = S.energyNow(eStart, last.awake, last.trimp, [[1, last.stress]], last.nap, inp.breatheMin);
    energy = {
      start: eStart, now: rhu(nowV), series, awakeMin: rhu(last.awake), stressMin: last.stressMin,
      parts: { awake: D.awake * last.awake, activity: D.trimp * last.trimp, stress: D.stress * last.stress, gain: K.ENERGY_GAIN.nap * Math.min(last.nap, K.ENERGY_GAIN.napCap) + K.ENERGY_GAIN.breathe * inp.breatheMin },
    };
  }

  // ---- day score and Momentum (PSYCHOLOGY 3.3) ----
  const dayScoreV = notWorn || inp.paused ? null : S.dayScore(burn, burnTarget, zoneCount, zoneTarget, hours, hoursTarget, sleep ? sleep.perf : 0);
  const mom = S.momentum(dayScoreV === null ? H.dayScores : [...H.dayScores, dayScoreV]);

  // ---- tonight (E1) ----
  const nights7 = [...H.sleep7.slice(1), { asleep: sleep?.asleep ?? null, need: sleep?.need ?? null }].filter((n) => n.asleep !== null && n.need !== null) as { asleep: number; need: number }[];
  const tonightNeed = S.sleepNeed(base, nights7.map((n) => n.asleep), nights7.map((n) => n.need), loadValue, napMin);
  const wakeMin = profile.wakeMin ?? (H.wakes.length >= 3 ? rhu(median([...H.wakes, ...(sleep ? [minuteOfDay(sleep.end, sleep.off)] : [])].slice(-14)), 5) : 7 * 60);
  let bedMin = wakeMin + 1440 - tonightNeed.need; // minutes from this date's midnight
  if (H.prevPlanBedMin !== null && H.prevPlanBedMin - bedMin > 15) bedMin = H.prevPlanBedMin - 15;
  bedMin = rhu(bedMin, 5);

  // ---- sleep regularity (E-33): 10-minute epochs, asleep 1 ----
  const epochs = (() => {
    const off = mins[0]?.off ?? inp.nowOff;
    const d0 = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) - off * MIN_MS;
    let s = '';
    for (let e = 0; e < 144; e++) {
      const t = d0 + (e * 10 + 5) * MIN_MS;
      s += inp.sleeps.some((x) => t >= x.start && t < x.end) ? '1' : '0';
    }
    return s;
  })();
  const epochDays = [...H.epochs.slice(-6), epochs];
  const sriV = !isToday && epochDays.length >= K.SRI_MIN_DAYS ? rhu(S.sri(epochDays)) : epochDays.length - 1 >= K.SRI_MIN_DAYS ? rhu(S.sri(H.epochs.slice(-7))) : null;

  const state: DaySummary['state'] = inp.paused ? 'paused' : notWorn ? 'notworn' : partial ? 'partial' : 'fresh';
  const validDay = !inp.paused && coverage !== null && coverage >= K.COVERAGE_PARTIAL && !isToday;

  return {
    date, engine: K.ENGINE_VERSION, state, isToday, newest: newest === -Infinity ? null : newest, age, hrMax, rest,
    readiness: ready, baselines: B, nightly, sleep, naps: naps.map((n) => ({ start: n.start, end: n.end, minutes: rhu(asleepMinutes(n)) })), napMin: rhu(napMin),
    load: { trimp: dayTrimp, value: loadValue, band: S.loadBand(loadValue), target, balance: balanceRatio, balanceClass: balanceRatio === null ? null : S.balanceClass(balanceRatio), zoneMin, addon: addonTotal },
    workouts,
    three: { burn, burnTarget, zone: zoneCount, zoneTarget, hours, hoursTarget, byPace: byPace && inp.heartSwitch },
    coverage, steps, metres, hourly, hrSeries,
    stress: { windows, byLevel, now: windows.length ? windows[windows.length - 1][1] : null, still, enough: stressEnough },
    energy, dayScore: dayScoreV, momentum: mom ? { value: mom.value, base: mom.base, word: mom.word } : null,
    tonight: { need: tonightNeed.need, debt: rhu(tonightNeed.debt), bedMin, wakeMin, base, debtAdd: rhu(Math.min(K.DEBT_SHARE * tonightNeed.debt, K.DEBT_CAP)), loadAdd: S.loadAdd(loadValue), nap: Math.min(rhu(napMin), K.NAP_CREDIT_CAP) },
    sri: sriV, brisk, longestSit, weekMinutesToday: S.weekMinutes(moderate, vigorous), epochs, validNight, validDay,
  };
}

export const weekdayOf = weekday;
export const nextDate = (d: string) => addDays(d, 1);
export { clamp };
