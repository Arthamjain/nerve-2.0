// Screen reads, each named for what it returns (ST-07).
import { addDays, rhu, type DaySummary } from '@nerve/engine';
import { daySummary, getSetting, lastScoredDate, records, sealAwards, sealProgress, series, setSetting, summaries, type Db } from '@nerve/store';
import { getDb, todayStr, useQuery } from './app';
import { useUi } from '../state/ui';

export function useSelectedDate(): string {
  const d = useUi((s) => s.date);
  return d ?? todayStr();
}

export const useDay = (date: string) => useQuery((db) => daySummary(db, date), [date]);
export const useDays = (from: string, to: string) => useQuery((db) => summaries(db, from, to), [from, to]);
export const useSeries = (key: string, from: string, to: string) => useQuery((db) => series(db, key, from, to), [key, from, to]);
export const useLastDate = () => useQuery((db) => lastScoredDate(db), []);
export const useSeals = () => useQuery(async (db) => ({ awards: await sealAwards(db), progress: await sealProgress(db), records: await records(db) }), []);

/** The 7 days before a date plus the date, for tiles and Today's one. */
export function useWeek(date: string) {
  return useDays(addDays(date, -7), date);
}

// ---- layout (SPEC 8.6, FLOWS B9 and H10) ----

export type BlockId = 'dailythree' | 'todaysone' | 'metrics' | 'tonight' | 'workouts' | 'hrtoday' | 'sleeplast' | 'stress' | 'energy' | 'balance';
export type TileId = 'hrv' | 'rhr' | 'steps' | 'stress' | 'momentum' | 'debt' | 'sleepscore' | 'regularity' | 'needtonight' | 'rr' | 'temp' | 'spo2' | 'load' | 'vo2' | 'energy' | 'distance' | 'kcal' | 'sleepinghr' | 'brisk';
export interface Layout { dial: 'scores' | 'full' | 'compact' | 'bar'; blocks: BlockId[]; tiles: TileId[] }

export const ALL_BLOCKS: BlockId[] = ['dailythree', 'todaysone', 'metrics', 'tonight', 'workouts', 'energy', 'hrtoday', 'sleeplast', 'stress', 'balance'];
export const ALL_TILES: TileId[] = ['hrv', 'rhr', 'steps', 'stress', 'momentum', 'debt', 'sleepscore', 'regularity', 'needtonight', 'rr', 'temp', 'spo2', 'load', 'vo2', 'energy', 'distance', 'kcal', 'sleepinghr', 'brisk'];

export const PRESETS: Record<'essentials' | 'athlete' | 'sleep' | 'everything', Layout> = {
  essentials: { dial: 'scores', blocks: ['dailythree', 'todaysone', 'metrics', 'tonight', 'workouts'], tiles: ['hrv', 'rhr', 'steps', 'stress', 'momentum', 'debt'] },
  athlete: { dial: 'scores', blocks: ['workouts', 'balance', 'hrtoday', 'metrics'], tiles: ['load', 'hrv', 'rhr', 'vo2', 'energy', 'kcal'] },
  sleep: { dial: 'compact', blocks: ['sleeplast', 'tonight', 'metrics'], tiles: ['sleepscore', 'debt', 'regularity', 'needtonight', 'hrv', 'rr'] },
  everything: { dial: 'full', blocks: [...ALL_BLOCKS], tiles: ['hrv', 'rhr', 'steps', 'stress', 'momentum', 'debt', 'sleepscore', 'regularity', 'energy', 'load'] },
};

export async function readLayout(db: Db): Promise<Layout> {
  const r = await db.all<{ layout: string }>('SELECT layout FROM home_layout WHERE id = 1');
  if (!r.length) return PRESETS.essentials;
  try {
    const l = JSON.parse(r[0].layout) as Layout;
    return { dial: l.dial ?? 'scores', blocks: (l.blocks ?? []).filter((b) => ALL_BLOCKS.includes(b)), tiles: (l.tiles ?? []).filter((x) => ALL_TILES.includes(x)) };
  } catch {
    return PRESETS.essentials;
  }
}

export const useLayout = () => useQuery((db) => readLayout(db), []);

/** Every change saves at once; the ten previous layouts are kept for Restore (SPEC 8.6 rule 2). */
export async function writeLayout(next: Layout, origin: 'user' | 'preset'): Promise<void> {
  const db = await getDb();
  const prev = await readLayout(db);
  const now = Date.now();
  await db.tx(async () => {
    await db.run('INSERT INTO layout_history (changed_utc, layout) VALUES (?, ?)', [now, JSON.stringify(prev)]);
    await db.run('DELETE FROM layout_history WHERE changed_utc NOT IN (SELECT changed_utc FROM layout_history ORDER BY changed_utc DESC LIMIT 10)');
    await db.run('INSERT INTO home_layout (id, layout, version, changed_utc, origin) VALUES (1, ?, 1, ?, ?) ON CONFLICT (id) DO UPDATE SET layout = excluded.layout, changed_utc = excluded.changed_utc, origin = excluded.origin', [JSON.stringify(next), now, origin]);
  });
  useUi.getState().bump();
}

export async function restoreLayout(): Promise<void> {
  const db = await getDb();
  const r = await db.all<{ changed_utc: number; layout: string }>('SELECT changed_utc, layout FROM layout_history ORDER BY changed_utc DESC LIMIT 1');
  if (!r.length) return;
  await db.tx(async () => {
    await db.run('UPDATE home_layout SET layout = ?, changed_utc = ? WHERE id = 1', [r[0].layout, Date.now()]);
    await db.run('DELETE FROM layout_history WHERE changed_utc = ?', [r[0].changed_utc]);
  });
  useUi.getState().bump();
}

// ---- small stored answers ----

export async function setDailyFocus(date: string, kind: string, state: 'open' | 'done' | 'declined' | 'swapped', params: object): Promise<void> {
  const db = await getDb();
  await db.run(`INSERT INTO daily_focus (date, kind, params, state, done_utc) VALUES (?,?,?,?,?)
    ON CONFLICT (date) DO UPDATE SET kind = excluded.kind, params = excluded.params, state = excluded.state, done_utc = excluded.done_utc`, [date, kind, JSON.stringify(params), state, state === 'done' ? Date.now() : null]);
  useUi.getState().bump();
}
export const useDailyFocus = (date: string) => useQuery(async (db) => (await db.all<{ kind: string; state: string; params: string }>('SELECT kind, state, params FROM daily_focus WHERE date = ?', [date]))[0] ?? null, [date]);

export async function setMorningFeel(date: string, answer: number): Promise<void> {
  const db = await getDb();
  await db.run('INSERT INTO morning_feel (date, answer, given_utc) VALUES (?,?,?) ON CONFLICT (date) DO UPDATE SET answer = excluded.answer, given_utc = excluded.given_utc', [date, answer, Date.now()]);
  useUi.getState().bump();
}
export const useMorningFeel = (date: string) => useQuery(async (db) => (await db.all<{ answer: number }>('SELECT answer FROM morning_feel WHERE date = ?', [date]))[0]?.answer ?? null, [date]);

export async function togglePause(date: string, paused: boolean): Promise<void> {
  const db = await getDb();
  if (paused) await db.run('INSERT INTO goal_pause (date) VALUES (?) ON CONFLICT DO NOTHING', [date]);
  else await db.run('DELETE FROM goal_pause WHERE date = ?', [date]);
}

/** EC-21: a target change applies from the next date. */
export async function setTargets(from: string, targets: { burn: number; zone: number; hours: number }): Promise<void> {
  const db = await getDb();
  await db.tx(async () => {
    for (const [goal, v] of Object.entries(targets)) for (let wd = 0; wd < 7; wd++) {
      await db.run('INSERT INTO goal (goal, weekday, target, from_date) VALUES (?,?,?,?) ON CONFLICT (goal, weekday, from_date) DO UPDATE SET target = excluded.target', [goal, wd, v, from]);
    }
  });
}

export async function readSetting<T>(key: string, fallback: T): Promise<T> {
  return getSetting(await getDb(), key, fallback);
}
export async function writeSetting(key: string, value: unknown): Promise<void> {
  await setSetting(await getDb(), key, value);
  useUi.getState().bump();
}

export const avg = (v: (number | null | undefined)[]) => {
  const n = v.filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
  return n.length ? n.reduce((a, b) => a + b, 0) / n.length : null;
};
export const dirOf = (v: (number | null)[]): 'up' | 'down' | 'flat' | null => {
  const n = v.filter((x): x is number => x !== null);
  if (n.length < 3) return null;
  const half = Math.floor(n.length / 2);
  const a = avg(n.slice(0, half)) ?? 0;
  const b = avg(n.slice(half)) ?? 0;
  if (a === 0) return 'flat';
  const ch = (b - a) / Math.abs(a);
  return Math.abs(ch) < 0.03 ? 'flat' : ch > 0 ? 'up' : 'down';
};
export const pctOfNeed = (s: DaySummary) => (s.sleep ? rhu(s.sleep.perf * 100) : null);
