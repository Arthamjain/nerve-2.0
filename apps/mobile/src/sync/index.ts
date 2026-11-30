// Sync orchestration (FLOWS H1): a source hands raw pages to ingest, touched dates are recomputed,
// seals are evaluated, and one version bump tells every screen to read again.
import { bmr, civilDate, type DaySummary } from '@nerve/engine';
import { demoBatches, demoNow, demoProfile, type RawBatch } from '@nerve/sources';
import { daySummary, firstDataDate, getProfile, ingest, setSetting, type Db } from '@nerve/store';
import { getDb, nowOffset, recomputeFrom, saveUi, todayStr } from '../data/app';
import { useUi } from '../state/ui';
import * as hc from './hc';
import { afterSync } from '../notify';

let running: Promise<void> | null = null;

async function ingestAll(db: Db, b: RawBatch, touched: Set<string>, now = Date.now()): Promise<void> {
  const p = await getProfile(db);
  const age = p.birth ? Number(todayStr().slice(0, 4)) - Number(p.birth.slice(0, 4)) : 30;
  const perMin = p.weightKg && p.heightCm ? bmr(p.weightKg, p.heightCm, age, p.sex) / 1440 : 1.1;
  const r = await ingest(db, b, { now, bmrPerMin: perMin });
  r.dates.forEach((d) => touched.add(d));
}

const minDate = (s: Set<string>) => (s.size ? [...s].sort()[0] : null);

/** Pull to sync and sync on open. A second request joins the running one (ST-10). */
export function syncNow(background = false): Promise<void> {
  if (running) return running;
  running = (async () => {
    const ui = useUi.getState();
    if (ui.source !== 'healthconnect') return;
    ui.set({ sync: 'syncing' });
    try {
      const db = await getDb();
      const touched = new Set<string>();
      await hc.sync(db, (b) => ingestAll(db, b, touched), background);
      // today is always rescored: its open hours and the clock move on even with no new points
      touched.add(todayStr());
      await recomputeFrom(minDate(touched), { silent: false });
      await saveUi('lastSync', Date.now());
      await afterSync(db, await daySummary(db, todayStr()), nowOffset());
      useUi.getState().set({ sync: 'idle' });
    } catch (e) {
      console.warn('sync failed', e);
      useUi.getState().set({ sync: 'error' });
    }
  })().finally(() => { running = null; });
  return running;
}

/** First run with Health Connect: 180 days of history, then score oldest first (EC-24: no celebrations). */
export async function firstBackfill(onProgress: (done: number, total: number, label: string) => void): Promise<void> {
  const db = await getDb();
  const touched = new Set<string>();
  await hc.backfill(db, 180, (b) => ingestAll(db, b, touched), (d, t) => onProgress(d, t, 'read'));
  const from = (await firstDataDate(db)) ?? todayStr();
  let n = 0;
  const total = Math.max(1, Math.round((Date.parse(todayStr()) - Date.parse(from)) / 86_400_000) + 1);
  await recomputeFrom(from, { silent: true, onDay: (s: DaySummary) => onProgress(++n, total, s.date) });
  await saveUi('lastSync', Date.now());
}

/** The demo, through the same ingest and recompute path as real data (T-006). */
export async function loadDemo(onProgress: (done: number, total: number, label: string) => void): Promise<void> {
  const db = await getDb();
  const off = nowOffset();
  const now = demoNow(Date.now(), off);
  await setSetting(db, 'profile', demoProfile(civilDate(now, off)));
  for (const { batch, done, total } of demoBatches({ now, off })) {
    await ingest(db, batch, { now });
    onProgress(done, total * 2, 'demo');
    await new Promise((r) => setTimeout(r, 0)); // let the progress paint
  }
  const from = (await firstDataDate(db)) ?? todayStr();
  let n = 0;
  await recomputeFrom(from, { silent: true, onDay: () => { n++; if (n % 5 === 0) onProgress(180 + n, 360, 'score'); } });
  await saveUi('source', 'demo');
  await saveUi('lastSync', now);
}

/** Demo data is deleted in one transaction before real data arrives (EC-35). */
export async function clearHealthData(): Promise<void> {
  const db = await getDb();
  await db.tx(async () => {
    for (const t of ['hr_minute', 'steps_minute', 'energy_minute', 'sleep_session', 'sleep_stage', 'vital_point', 'nightly', 'workout', 'strength_set', 'baseline', 'day_score',
      'goal_event', 'sleep_plan', 'seal_award', 'celebration_queue', 'seal_progress', 'record', 'day_state', 'daily_focus', 'notification_log']) {
      await db.run(`DELETE FROM ${t}`);
    }
    await db.run(`DELETE FROM settings WHERE key LIKE 'hc.%' OR key LIKE 'origin.%'`);
  });
  useUi.getState().bump();
}

export async function deleteEverything(): Promise<void> {
  const db = await getDb();
  await db.tx(async () => {
    const rows = await db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' AND name != 'schema_version'");
    for (const r of rows) await db.run(`DELETE FROM ${r.name}`);
  });
  useUi.getState().set({ onboarded: false, source: null, lastSync: null, date: null });
  useUi.getState().bump();
}

export { hc };
