// recompute(from, to): the only writer of day_score, baseline, sleep_plan and day_state (ST-05).
// Dates run oldest first, because each reads the one before (ST-06). A score that throws is stored
// as null with reason engine_error and the other days still compute (ERR-13).
import {
  addDays, civilDate, computeDay, dateRange, ENGINE_VERSION, MIN_MS, weekday,
  type DayInput, type DaySummary, type History, type MinuteIn, type SleepIn, type Stage, type WorkoutIn,
} from '@nerve/engine';
import { insertMany, type Db, type Param } from './db';
import { getProfile, getSetting } from './settings';

/** The small slice of a day the following days read. Stored as day_score key 'carry'. */
export interface Carry {
  date: string;
  night: History['nights'][number];
  load: number | null;
  trimp: number;
  asleep: number | null;
  need: number | null;
  onset: number | null;
  wake: number | null;
  burn: number | null;
  napMin: number;
  bedMin: number;
  band: DaySummary['readiness']['band'];
  dayScore: number | null;
  still: [number, number][];
  epochs: string;
}

const HISTORY_DAYS = 120;

export function toCarry(s: DaySummary): Carry {
  return {
    date: s.date,
    night: { date: s.date, valid: s.validNight, hrv: s.nightly.hrv, rhr: s.nightly.rhr, rr: s.nightly.rr, temp: s.nightly.temp, spo2: s.nightly.spo2 },
    load: s.state === 'notworn' ? null : s.load.value,
    trimp: s.load.trimp,
    asleep: s.sleep?.asleep ?? null,
    need: s.sleep?.need ?? null,
    onset: s.sleep?.onsetMin ?? null,
    wake: s.sleep ? Math.floor(((s.sleep.end + s.sleep.off * MIN_MS) % 86_400_000) / MIN_MS) : null,
    burn: s.validDay ? s.three.burn : null,
    napMin: s.napMin,
    bedMin: s.tonight.bedMin,
    band: s.readiness.band,
    dayScore: s.dayScore,
    still: s.stress.still,
    epochs: s.epochs,
  };
}

export function historyFrom(carries: Carry[], date: string): History {
  const before = carries.filter((c) => c.date < date).slice(-HISTORY_DAYS);
  const last = before[before.length - 1];
  const yesterday = last && last.date === addDays(date, -1) ? last : null;
  const recent14 = before.filter((c) => c.date >= addDays(date, -14));
  const sleep7: History['sleep7'] = [];
  for (let i = 7; i >= 1; i--) {
    const c = before.find((x) => x.date === addDays(date, -i));
    sleep7.push({ asleep: c?.asleep ?? null, need: c?.need ?? null });
  }
  return {
    nights: before.map((c) => c.night),
    loads: before.map((c) => c.load).filter((x): x is number => x !== null),
    trimps: before.map((c) => c.trimp),
    sleep7,
    onsets: before.map((c) => c.onset).filter((x): x is number => x !== null).slice(-13),
    wakes: before.map((c) => c.wake).filter((x): x is number => x !== null).slice(-14),
    burnValid: before.map((c) => c.burn).filter((x): x is number => x !== null),
    prevLoadShown: yesterday?.load ?? null,
    prevNapMin: yesterday?.napMin ?? 0,
    prevPlanBedMin: yesterday ? yesterday.bedMin - 1440 : null,
    prevBand: yesterday?.band ?? null,
    dayScores: before.map((c) => c.dayScore).filter((x): x is number => x !== null),
    stillRef: recent14.flatMap((c) => c.still),
    epochs: before.filter((c) => c.date >= addDays(date, -6)).map((c) => c.epochs),
  };
}

async function loadCarries(db: Db, from: string): Promise<Carry[]> {
  const rows = await db.all<{ inputs: string }>(`SELECT inputs FROM day_score WHERE key = 'carry' AND date < ? AND date >= ? ORDER BY date`, [from, addDays(from, -HISTORY_DAYS)]);
  return rows.map((r) => JSON.parse(r.inputs) as Carry);
}

async function dayOffset(db: Db, date: string, fallback: number): Promise<number> {
  const r = await db.all<{ o: number }>('SELECT offset_min AS o FROM hr_minute WHERE date = ? LIMIT 1', [date]);
  if (r.length) return r[0].o;
  const s = await db.all<{ o: number }>('SELECT offset_min AS o FROM steps_minute WHERE date = ? LIMIT 1', [date]);
  return s.length ? s[0].o : fallback;
}

async function goalFor(db: Db, goal: string, date: string): Promise<number | null> {
  const r = await db.all<{ target: number }>('SELECT target FROM goal WHERE goal = ? AND weekday = ? AND from_date <= ? ORDER BY from_date DESC LIMIT 1', [goal, weekday(date), date]);
  return r.length ? r[0].target : null;
}

export async function buildInput(db: Db, date: string, history: History, now: number, nowOff: number, observedMax?: number | null): Promise<DayInput> {
  const profile = await getProfile(db);
  const off = await dayOffset(db, date, nowOff);
  const dayStart = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) - off * MIN_MS;
  const dayEnd = dayStart + 86_400_000;

  const hr = await db.all<{ m: number; o: number; v: number }>('SELECT minute_utc AS m, offset_min AS o, mean AS v FROM hr_minute WHERE date = ? ORDER BY minute_utc', [date]);
  const st = await db.all<{ m: number; o: number; s: number; d: number }>('SELECT minute_utc AS m, offset_min AS o, steps AS s, metres AS d FROM steps_minute WHERE date = ?', [date]);
  const en = await db.all<{ m: number; o: number; k: number }>('SELECT minute_utc AS m, offset_min AS o, kcal AS k FROM energy_minute WHERE date = ?', [date]);
  const map = new Map<number, MinuteIn>();
  const get = (m: number, o: number) => map.get(m) ?? map.set(m, { t: m, off: o, hr: null, steps: 0, kcal: 0, metres: 0 }).get(m)!;
  for (const r of hr) get(r.m, r.o).hr = r.v;
  for (const r of st) { const x = get(r.m, r.o); x.steps = r.s; x.metres = r.d; }
  for (const r of en) get(r.m, r.o).kcal = r.k;
  const minutes = [...map.values()].sort((a, b) => a.t - b.t);

  const ses = await db.all<{ id: string; s: number; e: number; o: number; su: number | null; eu: number | null }>(
    `SELECT id, start_utc AS s, end_utc AS e, offset_min AS o, start_user AS su, end_user AS eu FROM sleep_session
     WHERE deleted_utc IS NULL AND COALESCE(end_user, end_utc) > ? AND COALESCE(start_user, start_utc) < ? ORDER BY start_utc`, [dayStart - 18 * 3_600_000, dayEnd]);
  const sleeps: SleepIn[] = [];
  for (const s of ses) {
    const stages = await db.all<{ s: number; e: number; st: Stage }>('SELECT start_utc AS s, end_utc AS e, stage AS st FROM sleep_stage WHERE session_id = ? ORDER BY start_utc', [s.id]);
    const start = s.su ?? s.s;
    const end = s.eu ?? s.e;
    // a user edit wins at read time (ST-04); stages are trimmed to the edited times
    sleeps.push({ id: s.id, start, end, off: s.o, stages: stages.map((x) => ({ start: Math.max(start, x.s), end: Math.min(end, x.e), stage: x.st })).filter((x) => x.end > x.start) });
  }
  // the main sleep's heart rate crosses midnight, so it is read by time, not by date
  const ending = sleeps.filter((s) => civilDate(s.end, s.off) === date).sort((a, b) => (b.end - b.start) - (a.end - a.start));
  const mainGuess = ending[0];
  const sleepMinutes = mainGuess
    ? (await db.all<{ t: number; hr: number }>('SELECT minute_utc AS t, mean AS hr FROM hr_minute WHERE minute_utc >= ? AND minute_utc < ? ORDER BY minute_utc', [mainGuess.start, mainGuess.end]))
    : [];

  const vit = await db.all<{ kind: string; v: number; t: number }>(`SELECT kind, value AS v, t FROM vital_point WHERE date = ? AND kind IN ('rhr','hrv','rr','spo2','temp','vo2') ORDER BY t`, [date]);
  const pick = (k: string, how: 'last' | 'mean') => {
    const v = vit.filter((x) => x.kind === k).map((x) => x.v);
    if (v.length === 0) return null;
    return how === 'last' ? v[v.length - 1] : v.reduce((a, b) => a + b, 0) / v.length;
  };
  const nightly = { rhr: pick('rhr', 'last'), hrv: pick('hrv', 'mean'), rr: pick('rr', 'mean'), spo2: pick('spo2', 'mean'), temp: pick('temp', 'last'), vo2: pick('vo2', 'last') };

  const wk = await db.all<{ id: string; s: number; e: number; o: number; type: string; tu: string | null; title: string | null; effort: number | null; source: string; metres: number | null; kcal: number | null }>(
    'SELECT id, start_utc AS s, end_utc AS e, offset_min AS o, type, type_user AS tu, title, effort, source, metres, kcal FROM workout WHERE date = ? AND deleted_utc IS NULL ORDER BY start_utc', [date]);
  const workouts: WorkoutIn[] = wk.map((w) => ({ id: w.id, start: w.s, end: w.e, off: w.o, type: w.tu ?? w.type, title: w.title, effort: w.effort, source: w.source, metres: w.metres, kcal: w.kcal }));

  const obs = observedMax !== undefined ? [{ m: observedMax }] : await db.all<{ m: number | null }>('SELECT MAX(mean) AS m FROM hr_minute WHERE minute_utc >= ?', [dayStart - 180 * 86_400_000]);
  const paused = (await db.all('SELECT 1 FROM goal_pause WHERE date = ?', [date])).length > 0;
  const br = await db.all<{ m: number | null }>('SELECT SUM(minutes) AS m FROM breathe_session WHERE date = ?', [date]);

  return {
    date, now, nowOff, profile, observedMax: obs[0]?.m ?? null, minutes, sleepMinutes, sleeps, nightly, workouts, history,
    goals: { burn: await goalFor(db, 'burn', date), zone: await goalFor(db, 'zone', date), hours: await goalFor(db, 'hours', date) },
    paused, heartSwitch: await getSetting(db, 'heartSwitch', false), breatheMin: br[0]?.m ?? 0,
  };
}

/** Numeric keys kept as rows so charts and history read one column. */
function numericRows(s: DaySummary): [string, number | null, string | null][] {
  const r = s.readiness;
  return [
    ['readiness', r.value, r.band], ['load', s.state === 'notworn' ? null : s.load.value, s.load.band], ['trimp', s.load.trimp, null],
    ['sleep_score', s.sleep?.score ?? null, s.sleep?.label ?? null], ['sleep_perf', s.sleep ? s.sleep.perf : null, null],
    ['asleep', s.sleep?.asleep ?? null, null], ['need', s.sleep?.need ?? null, null], ['debt', s.tonight.debt, null],
    ['hrv', s.nightly.hrv, null], ['rhr', s.nightly.rhr, null], ['rr', s.nightly.rr, null], ['temp', s.nightly.temp, null], ['spo2', s.nightly.spo2, null], ['vo2', s.nightly.vo2, null],
    ['burn', s.state === 'notworn' ? null : s.three.burn, null], ['zone', s.state === 'notworn' ? null : s.three.zone, null], ['hours', s.state === 'notworn' ? null : s.three.hours, null],
    ['steps', s.state === 'notworn' && s.steps === 0 ? null : s.steps, null], ['metres', s.metres, null],
    ['day_score', s.dayScore, null], ['momentum', s.momentum?.value ?? null, s.momentum?.word ?? null], ['sri', s.sri, null], ['coverage', s.coverage, null],
    ['energy', s.energy?.now ?? null, null], ['stress', s.stress.now, null], ['sleeping_hr', s.sleep?.sleepingHr ?? null, null],
    ['brisk', s.brisk, null], ['longest_sit', s.longestSit, null], ['week_minutes', s.weekMinutesToday, null], ['balance', s.load.balance, s.load.balanceClass],
  ];
}

async function writeDay(db: Db, s: DaySummary): Promise<void> {
  const v = ENGINE_VERSION;
  const rows: Param[][] = numericRows(s).map(([k, val, band]) => [s.date, k, val === null || !Number.isFinite(val) ? null : val, band, k === 'readiness' ? s.readiness.confidence : null, null, val === null && k === 'readiness' ? s.readiness.reason : null, v]);
  rows.push([s.date, 'summary', null, null, null, JSON.stringify(s), null, v]);
  rows.push([s.date, 'carry', null, null, null, JSON.stringify(toCarry(s)), null, v]);
  await insertMany(db, 'day_score', ['date', 'key', 'value', 'band', 'confidence', 'inputs', 'reason', 'engine_version'], rows, 'date, key', ['value', 'band', 'confidence', 'inputs', 'reason', 'engine_version']);
  await db.run('INSERT INTO nightly (date, rhr, hrv, rr, spo2, temp, vo2) VALUES (?,?,?,?,?,?,?) ON CONFLICT (date) DO UPDATE SET rhr = excluded.rhr, hrv = excluded.hrv, rr = excluded.rr, spo2 = excluded.spo2, temp = excluded.temp, vo2 = excluded.vo2',
    [s.date, s.nightly.rhr, s.nightly.hrv, s.nightly.rr, s.nightly.spo2, s.nightly.temp, s.nightly.vo2]);
  const b = s.baselines;
  await insertMany(db, 'baseline', ['date', 'metric', 'median', 'spread', 'nights'],
    (['hrv', 'rhr', 'rr', 'temp', 'spo2'] as const).filter((k) => b[k]).map((k) => [s.date, k, b[k]!.median, b[k]!.spread, b[k]!.n]), 'date, metric', ['median', 'spread', 'nights']);
  const t = s.tonight;
  await db.run('INSERT INTO sleep_plan (date, need, parts, bed_min, wake_min) VALUES (?,?,?,?,?) ON CONFLICT (date) DO UPDATE SET need = excluded.need, parts = excluded.parts, bed_min = excluded.bed_min, wake_min = excluded.wake_min',
    [s.date, t.need, JSON.stringify({ base: t.base, debt: t.debtAdd, load: t.loadAdd, nap: t.nap }), t.bedMin, t.wakeMin]);
  await db.run('INSERT INTO day_state (date, state) VALUES (?, ?) ON CONFLICT (date) DO UPDATE SET state = excluded.state', [s.date, s.state]);
}

export interface RecomputeOptions { now: number; nowOff: number; onDay?: (s: DaySummary) => void }

/** Recompute every date from `from` to `to`, oldest first. Returns the summaries written. */
export async function recompute(db: Db, from: string, to: string, opts: RecomputeOptions): Promise<DaySummary[]> {
  const carries = await loadCarries(db, from);
  const out: DaySummary[] = [];
  // the highest minute in the 180 days before the range, read once (E-02); each date adds its own
  const fromMs = Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8, 10));
  let observed = (await db.all<{ m: number | null }>('SELECT MAX(mean) AS m FROM hr_minute WHERE minute_utc >= ? AND minute_utc < ?', [fromMs - 180 * 86_400_000, fromMs]))[0]?.m ?? null;
  for (const date of dateRange(from, to)) {
    const history = historyFrom(carries, date);
    let s: DaySummary;
    try {
      const dayMax = (await db.all<{ m: number | null }>('SELECT MAX(mean) AS m FROM hr_minute WHERE date = ?', [date]))[0]?.m ?? null;
      if (dayMax !== null) observed = observed === null ? dayMax : Math.max(observed, dayMax);
      s = computeDay(await buildInput(db, date, history, opts.now, opts.nowOff, observed));
    } catch (e) {
      console.warn('engine_error', date, e);
      continue;
    }
    await db.tx(() => writeDay(db, s));
    carries.push(toCarry(s));
    out.push(s);
    opts.onDay?.(s);
  }
  return out;
}

/** The first date with any stored data. */
export async function firstDataDate(db: Db): Promise<string | null> {
  const r = await db.all<{ d: string | null }>('SELECT MIN(date) AS d FROM (SELECT MIN(date) AS date FROM hr_minute UNION ALL SELECT MIN(end_date) FROM sleep_session UNION ALL SELECT MIN(date) FROM steps_minute)');
  return r[0]?.d ?? null;
}
