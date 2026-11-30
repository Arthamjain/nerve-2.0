// T-006 and T-023: the demo through the real store path reproduces the sample day.
import { describe, expect, it, beforeAll } from 'vitest';
import { addDays, civilDate, rhu, type DaySummary } from '@nerve/engine';
import { demoBatches, demoNow, demoProfile } from '@nerve/sources';
import { ingest, migrate, recompute, setSetting, TABLES, firstDataDate } from '../src';
import { nodeDb } from './nodeDb';

const OFF = 330; // India
const NOW = Date.UTC(2026, 10, 28, 7, 45); // 1:15 pm in India, 28 Nov 2026
const TODAY = civilDate(NOW, OFF);

let last: DaySummary;
let all: DaySummary[];
const db = nodeDb();

beforeAll(async () => {
  await migrate(db);
  await setSetting(db, 'profile', demoProfile(TODAY));
  const now = demoNow(NOW, OFF);
  for (const { batch } of demoBatches({ now, off: OFF })) await ingest(db, batch, { now });
  const from = (await firstDataDate(db)) as string;
  all = await recompute(db, from, TODAY, { now, nowOff: OFF });
  last = all[all.length - 1];
}, 120_000);

describe('store', () => {
  it('creates exactly the listed tables', async () => {
    const t = await db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' AND name != 'schema_version' ORDER BY name");
    expect(t.map((x) => x.name).sort()).toEqual([...TABLES].sort());
  });
  it('writing a row twice leaves one row', async () => {
    const before = await db.all<{ n: number }>('SELECT COUNT(*) AS n FROM hr_minute');
    const now = demoNow(NOW, OFF);
    const first = demoBatches({ now, off: OFF }).next().value!;
    await ingest(db, first.batch, { now });
    const after = await db.all<{ n: number }>('SELECT COUNT(*) AS n FROM hr_minute');
    expect(after[0].n).toBe(before[0].n);
  });
});

describe('demo sample day', () => {
  it('is the last of 180 days', () => {
    expect(last.date).toBe(TODAY);
    expect(all[0].date <= addDays(TODAY, -170)).toBe(true);
  });
  it('Readiness 76, high, trusted', () => {
    expect(last.readiness.value).toBe(76);
    expect(last.readiness.band).toBe('high');
    expect(last.readiness.confidence).toBe('trusted');
  });
  it('Load 8.2 against a target of 11 to 14', () => {
    expect(last.load.value).toBe(8.2);
    expect(last.load.target).toEqual({ low: 11, high: 14 });
    expect(last.workouts[0].load).toBe(6.7);
  });
  it('sleep 7 h 00 against a need of 8 h, 88%', () => {
    expect(last.sleep?.asleep).toBe(420);
    expect(last.sleep?.asleepRaw).toBe(430);
    expect(last.sleep?.need).toBe(480);
    expect(rhu(100 * (last.sleep?.perf ?? 0))).toBe(88);
  });
  it('Burn 412 of 520, Zone 22 of 30, Hours 7 of 12, 8,412 steps', () => {
    expect(last.three).toMatchObject({ burn: 412, burnTarget: 520, zone: 22, zoneTarget: 30, hours: 7, hoursTarget: 12 });
    expect(last.steps).toBe(8412);
  });
  it('day score 0.75', () => {
    expect(rhu((last.dayScore ?? 0) * 100) / 100).toBe(0.75);
  });
  it('Energy 81 at waking and 52 at 1:15 pm', () => {
    expect(last.energy?.start).toBe(81);
    expect(last.energy?.now).toBe(52);
  });
  it('recomputing gives identical results', async () => {
    const again = await recompute(db, addDays(TODAY, -3), TODAY, { now: demoNow(NOW, OFF), nowOff: OFF });
    expect(JSON.stringify(again[again.length - 1])).toBe(JSON.stringify(last));
  });
});
