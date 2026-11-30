// Raw points -> typed rows (SPEC 11.3 steps 3 and 4). Validation V-01 to V-20 at the boundary.
// Every write is an upsert on a natural key, so ingesting a page twice changes nothing (INV-09).
import { civilDate, MIN_MS, floorMinute } from '@nerve/engine';
import { originRank, type RawBatch, type Interval } from '@nerve/sources';
import { insertMany, type Db, type Param } from './db';
import { getSetting, setSetting } from './settings';

const EARLIEST = Date.UTC(2015, 0, 1);

export interface IngestResult { dates: Set<string>; dropped: number }

/** Keep only the best origin per type, remembering the best ever seen, so a phone step counter never doubles the band. */
async function bestOrigin<T extends { origin: string }>(db: Db, type: string, rows: T[]): Promise<T[]> {
  if (rows.length === 0) return rows;
  const stored = await getSetting<number>(db, `origin.${type}`, 9);
  const best = Math.min(stored, ...rows.map((r) => originRank(r.origin)));
  if (best < stored) await setSetting(db, `origin.${type}`, best);
  return rows.filter((r) => originRank(r.origin) <= best);
}

/** Spread an interval's value evenly over the minutes it covers. */
function perMinute(iv: Interval, add: (minute: number, off: number, v: number) => void): void {
  const start = floorMinute(iv.start);
  const end = Math.max(start + MIN_MS, iv.end);
  const n = Math.max(1, Math.round((end - start) / MIN_MS));
  for (let i = 0; i < n; i++) add(start + i * MIN_MS, iv.off, iv.value / n);
}

export async function ingest(db: Db, batch: RawBatch, opts: { now: number; bmrPerMin?: number }): Promise<IngestResult> {
  const dates = new Set<string>();
  let dropped = 0;
  const okT = (t: number) => t >= EARLIEST && t <= opts.now + 10 * MIN_MS; // V-12
  const okOff = (o: number) => o >= -720 && o <= 840; // V-13

  // heart rate: one row per minute with min, mean, max (V-01, V-18)
  const hr = await bestOrigin(db, 'hr', batch.hr);
  const hrMin = new Map<number, { off: number; min: number; max: number; sum: number; n: number; src: string }>();
  for (const s of hr) {
    if (!okT(s.t) || s.bpm < 25 || s.bpm > 240 || !okOff(s.off)) { dropped++; continue; }
    const m = floorMinute(s.t);
    const a = hrMin.get(m);
    if (a) { a.min = Math.min(a.min, s.bpm); a.max = Math.max(a.max, s.bpm); a.sum += s.bpm; a.n++; }
    else hrMin.set(m, { off: s.off, min: s.bpm, max: s.bpm, sum: s.bpm, n: 1, src: s.origin });
  }
  const hrRows: Param[][] = [];
  for (const [m, a] of hrMin) {
    const d = civilDate(m, a.off);
    dates.add(d);
    hrRows.push([m, a.off, d, a.min, a.sum / a.n, a.max, a.n, a.src]);
  }

  const minuteRows = (ivs: Interval[], lo: number, hi: number) => {
    const acc = new Map<number, { off: number; v: number; src: string }>();
    for (const iv of ivs) {
      if (!okT(iv.start) || iv.end < iv.start || !okOff(iv.off)) { dropped++; continue; }
      perMinute(iv, (m, off, v) => {
        const a = acc.get(m);
        if (a) a.v += v; else acc.set(m, { off, v, src: iv.origin });
      });
    }
    const rows: Param[][] = [];
    for (const [m, a] of acc) {
      if (a.v < lo || a.v > hi) { dropped++; continue; }
      const d = civilDate(m, a.off);
      dates.add(d);
      rows.push([m, a.off, d, a.v, a.src]);
    }
    return rows;
  };
  const steps = minuteRows(await bestOrigin(db, 'steps', batch.steps), 0, 300); // V-07
  const dist = minuteRows(await bestOrigin(db, 'distance', batch.distance), 0, 1000);
  let active = await bestOrigin(db, 'kcal', batch.activeKcal);
  if (active.length === 0 && batch.totalKcal.length > 0 && opts.bmrPerMin) {
    // only total energy arrived: active = total minus the resting share of each interval
    const total = await bestOrigin(db, 'kcal', batch.totalKcal);
    active = total.map((iv) => ({ ...iv, value: Math.max(0, iv.value - (opts.bmrPerMin as number) * Math.max(1, (iv.end - iv.start) / MIN_MS)) }));
  }
  const kcal = minuteRows(active, 0, 40); // V-08

  const sleeps = (await bestOrigin(db, 'sleep', batch.sleeps)).filter((s) => {
    const len = (s.end - s.start) / MIN_MS;
    const ok = okT(s.start) && len >= 15 && len <= 18 * 60 && okOff(s.off); // V-09
    if (!ok) dropped++;
    return ok;
  });
  const workouts = (await bestOrigin(db, 'workout', batch.workouts)).filter((w) => {
    const len = (w.end - w.start) / MIN_MS;
    const ok = okT(w.start) && len >= 1 && len <= 24 * 60; // V-11
    if (!ok) dropped++;
    return ok;
  });
  const VR: Record<string, [number, number]> = { rhr: [25, 130], hrv: [3, 300], rr: [4, 40], spo2: [70, 100], temp: [-5, 5], vo2: [10, 90], weight: [20, 300], height: [100, 250], body_fat: [1, 70] };
  const vitals = (await bestOrigin(db, 'vital', batch.vitals)).filter((v) => {
    const r = VR[v.kind];
    const ok = okT(v.t) && Number.isFinite(v.value) && v.value >= r[0] && v.value <= r[1];
    if (!ok) dropped++;
    return ok;
  });

  await db.tx(async () => {
    await insertMany(db, 'hr_minute', ['minute_utc', 'offset_min', 'date', 'min', 'mean', 'max', 'n', 'source'], hrRows, 'minute_utc', ['offset_min', 'date', 'min', 'mean', 'max', 'n', 'source']);
    await insertMany(db, 'steps_minute', ['minute_utc', 'offset_min', 'date', 'steps', 'source'], steps, 'minute_utc', ['offset_min', 'date', 'steps', 'source']);
    await insertMany(db, 'steps_minute', ['minute_utc', 'offset_min', 'date', 'metres', 'source'], dist.map((r) => [r[0], r[1], r[2], r[3], r[4]]), 'minute_utc', ['metres']);
    await insertMany(db, 'energy_minute', ['minute_utc', 'offset_min', 'date', 'kcal', 'source'], kcal, 'minute_utc', ['offset_min', 'date', 'kcal', 'source']);
    for (const s of sleeps) {
      const endDate = civilDate(s.end, s.off);
      dates.add(endDate);
      dates.add(civilDate(s.start, s.off));
      const prev = await db.all<{ end_utc: number; start_utc: number }>('SELECT start_utc, end_utc FROM sleep_session WHERE id = ?', [s.id]);
      const revised = prev.length > 0 && (prev[0].end_utc !== s.end || prev[0].start_utc !== s.start) ? opts.now : null;
      await db.run(
        `INSERT INTO sleep_session (id, start_utc, end_utc, offset_min, end_date, source, revised_utc) VALUES (?,?,?,?,?,?,?)
         ON CONFLICT (id) DO UPDATE SET start_utc = excluded.start_utc, end_utc = excluded.end_utc, offset_min = excluded.offset_min, end_date = excluded.end_date, source = excluded.source, revised_utc = COALESCE(excluded.revised_utc, revised_utc)`,
        [s.id, s.start, s.end, s.off, endDate, s.origin, revised],
      );
      await db.run('DELETE FROM sleep_stage WHERE session_id = ?', [s.id]);
      // V-10: stages inside the session, overlaps cut at the later stage's start
      const st = s.stages.filter((x) => x.end > x.start).map((x) => ({ ...x, start: Math.max(x.start, s.start), end: Math.min(x.end, s.end) })).filter((x) => x.end > x.start);
      for (let i = 0; i + 1 < st.length; i++) if (st[i].end > st[i + 1].start) st[i].end = st[i + 1].start;
      await insertMany(db, 'sleep_stage', ['session_id', 'start_utc', 'end_utc', 'stage'], st.filter((x) => x.end > x.start).map((x) => [s.id, x.start, x.end, x.stage]), 'session_id, start_utc', ['end_utc', 'stage']);
    }
    await insertMany(db, 'workout', ['id', 'start_utc', 'end_utc', 'offset_min', 'date', 'type', 'title', 'source', 'metres', 'kcal'],
      workouts.map((w) => { const d = civilDate(w.start, w.off); dates.add(d); dates.add(civilDate(w.end, w.off)); return [w.id, w.start, w.end, w.off, d, w.type, w.title, w.origin, w.metres ?? null, w.kcal ?? null]; }),
      'id', ['start_utc', 'end_utc', 'offset_min', 'date', 'type', 'title', 'source', 'metres', 'kcal']);
    await insertMany(db, 'vital_point', ['id', 'kind', 't', 'offset_min', 'date', 'value', 'source'],
      vitals.map((v) => { const d = civilDate(v.t, v.off); dates.add(d); return [v.id, v.kind, v.t, v.off, d, v.value, v.origin]; }),
      'id', ['kind', 't', 'offset_min', 'date', 'value', 'source']);
    for (const id of batch.deleted) {
      const rows = await db.all<{ d: string }>(
        `SELECT end_date AS d FROM sleep_session WHERE id = ?1 UNION SELECT date AS d FROM workout WHERE id = ?1 UNION SELECT date AS d FROM vital_point WHERE id = ?1`, [id]);
      rows.forEach((r) => dates.add(r.d));
      await db.run('DELETE FROM sleep_session WHERE id = ? AND source != ?', [id, 'nerve']);
      await db.run('DELETE FROM sleep_stage WHERE session_id = ?', [id]);
      await db.run('DELETE FROM workout WHERE id = ? AND source != ?', [id, 'nerve']);
      await db.run('DELETE FROM vital_point WHERE id = ?', [id]);
    }
  });
  return { dates, dropped };
}
