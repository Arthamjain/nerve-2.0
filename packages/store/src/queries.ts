// Typed reads for screens (ST-07). No screen writes SQL.
import { evaluateSeals, type DaySummary, type SealDay } from '@nerve/engine';
import type { Db } from './db';

export async function daySummary(db: Db, date: string): Promise<DaySummary | null> {
  const r = await db.all<{ inputs: string }>(`SELECT inputs FROM day_score WHERE date = ? AND key = 'summary'`, [date]);
  return r.length ? (JSON.parse(r[0].inputs) as DaySummary) : null;
}

export async function summaries(db: Db, from: string, to: string): Promise<DaySummary[]> {
  const r = await db.all<{ inputs: string }>(`SELECT inputs FROM day_score WHERE key = 'summary' AND date >= ? AND date <= ? ORDER BY date`, [from, to]);
  return r.map((x) => JSON.parse(x.inputs) as DaySummary);
}

export interface Point { date: string; value: number | null; band: string | null }
export async function series(db: Db, key: string, from: string, to: string): Promise<Point[]> {
  return db.all<Point>('SELECT date, value, band FROM day_score WHERE key = ? AND date >= ? AND date <= ? ORDER BY date', [key, from, to]);
}

export async function lastScoredDate(db: Db): Promise<string | null> {
  const r = await db.all<{ d: string | null }>(`SELECT MAX(date) AS d FROM day_score WHERE key = 'summary'`);
  return r[0]?.d ?? null;
}

export async function firstScoredDate(db: Db): Promise<string | null> {
  const r = await db.all<{ d: string | null }>(`SELECT MIN(date) AS d FROM day_score WHERE key = 'summary'`);
  return r[0]?.d ?? null;
}

export interface WorkoutRow { id: string; date: string; start_utc: number; end_utc: number; offset_min: number; type: string; title: string | null; source: string; effort: number | null; metres: number | null }
export async function workoutsBetween(db: Db, from: string, to: string): Promise<WorkoutRow[]> {
  return db.all<WorkoutRow>('SELECT id, date, start_utc, end_utc, offset_min, COALESCE(type_user, type) AS type, title, source, effort, metres FROM workout WHERE deleted_utc IS NULL AND date >= ? AND date <= ? ORDER BY start_utc DESC', [from, to]);
}

export interface SealAward { seal_id: string; period_key: string; earned_utc: number; earned_date: string; evidence: string | null }
export const sealAwards = (db: Db) => db.all<SealAward>('SELECT seal_id, period_key, earned_utc, earned_date, evidence FROM seal_award ORDER BY earned_date DESC, seal_id');
export const sealProgress = (db: Db) => db.all<{ seal_id: string; n: number; total: number }>('SELECT seal_id, n, total FROM seal_progress');
export const records = (db: Db) => db.all<{ id: string; value: number; date: string }>('SELECT id, value, date FROM record');

/**
 * FLOWS F1: run every seal rule on stored days, insert new awards (never remove one), queue a
 * celebration for each new award unless `silent` (backfill: EC-24 awards past seals without playing).
 */
export async function awardSeals(db: Db, now: number, silent: boolean): Promise<string[]> {
  const rows = await db.all<{ inputs: string }>(`SELECT inputs FROM day_score WHERE key = 'summary' ORDER BY date`);
  const days: SealDay[] = [];
  let bestSteps = { v: 0, d: '' };
  let bestLoad = { v: 0, d: '' };
  let longest = { v: 0, d: '' };
  for (const r of rows) {
    const s = JSON.parse(r.inputs) as DaySummary;
    const data = s.state !== 'notworn';
    const t = s.three;
    days.push({
      date: s.date, data, paused: s.state === 'paused', burnMet: t.burn >= t.burnTarget, zoneMet: t.zone >= t.zoneTarget, hoursMet: t.hours >= t.hoursTarget,
      readiness: s.readiness.value, sri: s.sri, validNight: s.validNight,
    });
    if (s.steps > bestSteps.v) bestSteps = { v: s.steps, d: s.date };
    if (data && s.load.value > bestLoad.v) bestLoad = { v: s.load.value, d: s.date };
    for (const w of s.workouts) if (w.minutes > longest.v) longest = { v: w.minutes, d: s.date };
  }
  const results = evaluateSeals(days);
  const fresh: string[] = [];
  await db.tx(async () => {
    for (const r of results) {
      await db.run('INSERT INTO seal_progress (seal_id, n, total) VALUES (?,?,?) ON CONFLICT (seal_id) DO UPDATE SET n = MAX(n, excluded.n), total = excluded.total', [r.id, r.n, r.total]);
      if (!r.earned) continue;
      const exists = await db.all('SELECT 1 FROM seal_award WHERE seal_id = ? AND period_key = ?', [r.id, 'once']);
      if (exists.length) continue;
      await db.run('INSERT INTO seal_award (seal_id, period_key, earned_utc, earned_date, evidence) VALUES (?,?,?,?,?)', [r.id, 'once', now, r.earned, r.evidence]);
      if (!silent) {
        await db.run('INSERT INTO celebration_queue (seal_id, period_key, queued_utc) VALUES (?,?,?) ON CONFLICT DO NOTHING', [r.id, 'once', now]);
        fresh.push(r.id);
      }
    }
    for (const [id, rec] of [['steps', bestSteps], ['load', bestLoad], ['workout', longest]] as const) {
      if (rec.v > 0) await db.run('INSERT INTO record (id, value, date) VALUES (?,?,?) ON CONFLICT (id) DO UPDATE SET value = excluded.value, date = excluded.date WHERE excluded.value > record.value', [id, rec.v, rec.d]);
    }
  });
  return fresh;
}

export async function nextCelebration(db: Db): Promise<string | null> {
  const r = await db.all<{ seal_id: string }>('SELECT seal_id FROM celebration_queue WHERE played_utc IS NULL ORDER BY queued_utc LIMIT 1');
  return r[0]?.seal_id ?? null;
}
export const markCelebrated = (db: Db, id: string, now: number) => db.run('UPDATE celebration_queue SET played_utc = ? WHERE seal_id = ?', [now, id]);
