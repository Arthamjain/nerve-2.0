// Health Connect: the route the Fitbit Air takes to this phone (D-34 path 3).
// Air -> Google Health app -> Health Connect -> Nerve. Ported from the first Nerve, which ran on the
// owner's phone: quota-safe retries, one sync at a time, resumable backfill, the Changes API, and a
// 72-hour re-read of the types Google Health revises late (ADJ-07).
import {
  getSdkStatus, initialize, requestPermission, getGrantedPermissions, readRecords, getChanges,
  openHealthConnectSettings, SdkAvailabilityStatus,
} from 'react-native-health-connect';
import type { RecordType } from 'react-native-health-connect';
import { HC_REREAD, HC_TYPES, normalize, withRecordType, emptyBatch, mergeBatch, type HcRecord, type HcType, type RawBatch } from '@nerve/sources';
import { getSetting, setSetting, type Db } from '@nerve/store';
import { DAY_MS, HOUR_MS } from '@nerve/engine';

export type HcStatus = 'unavailable' | 'needs_update' | 'ready';
let initialised = false;

export async function status(): Promise<HcStatus> {
  const s = await getSdkStatus();
  if (s === SdkAvailabilityStatus.SDK_UNAVAILABLE) return 'unavailable';
  if (s === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) return 'needs_update';
  if (!initialised) initialised = await initialize();
  return initialised ? 'ready' : 'unavailable';
}

export async function requestAll(): Promise<Set<string>> {
  if ((await status()) !== 'ready') return new Set();
  await requestPermission([
    ...HC_TYPES.map((recordType) => ({ accessType: 'read' as const, recordType: recordType as RecordType })),
    { accessType: 'read', recordType: 'BackgroundAccessPermission' as RecordType },
    { accessType: 'read', recordType: 'ReadHealthDataHistory' as RecordType },
  ]);
  return granted();
}

export async function granted(): Promise<Set<string>> {
  if ((await status()) !== 'ready') return new Set();
  const g = await withRetry(() => getGrantedPermissions());
  return new Set(g.filter((p) => p.accessType === 'read').map((p) => p.recordType as string));
}

export const openSettings = () => openHealthConnectSettings();

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const isRateLimit = (e: unknown) => /rate.?limit|quota/i.test(e instanceof Error ? e.message : String(e));

async function withRetry<T>(f: () => Promise<T>, waits: readonly number[] = [2_000, 10_000, 30_000]): Promise<T> { // lint-tokens-ok: TypeScript generics, not JSX
  for (let attempt = 0; ; attempt++) {
    try {
      return await f();
    } catch (e) {
      if (!isRateLimit(e) || attempt >= waits.length) throw e;
      await wait(waits[attempt]);
    }
  }
}

let chain: Promise<unknown> = Promise.resolve();
function exclusive<T>(f: () => Promise<T>): Promise<T> { // lint-tokens-ok: TypeScript generics, not JSX
  const run = chain.then(f);
  chain = run.catch(() => {});
  return run;
}

const offsetAt = (t: number) => -new Date(t).getTimezoneOffset();

async function readRange(type: HcType, from: number, to: number): Promise<HcRecord[]> {
  const out: HcRecord[] = [];
  let pageToken: string | undefined;
  do {
    const res = await withRetry(() => readRecords(type as RecordType, {
      timeRangeFilter: { operator: 'between', startTime: new Date(from).toISOString(), endTime: new Date(to).toISOString() },
      pageSize: 1000, pageToken, ascendingOrder: true,
    }));
    out.push(...withRecordType(type, res.records as unknown as Record<string, unknown>[]));
    pageToken = res.pageToken || undefined;
  } while (pageToken);
  return out;
}

export type OnBatch = (b: RawBatch) => Promise<void>; // lint-tokens-ok: TypeScript generics, not JSX

/** Read the last `days` for every granted type, newest week first. Resumable after a kill. */
export function backfill(db: Db, days: number, onBatch: OnBatch, onProgress?: (done: number, total: number) => void): Promise<void> {
  return exclusive(() => backfillInner(db, days, onBatch, onProgress));
}

async function backfillInner(db: Db, days: number, onBatch: OnBatch, onProgress?: (done: number, total: number) => void): Promise<void> {
  const g = await granted();
  const types = HC_TYPES.filter((t) => g.has(t));
  if (types.length === 0) return;
  // a changes token taken first catches anything written while the backfill runs
  const token = (await withRetry(() => getChanges({ recordTypes: types as RecordType[] }))).nextChangesToken;
  const now = Date.now();
  const resumeTo = await getSetting<number | null>(db, 'hc.backfillTo', null);
  const windows: [number, number][] = [];
  for (let end = now; end > now - days * DAY_MS; end -= 7 * DAY_MS) windows.push([Math.max(now - days * DAY_MS, end - 7 * DAY_MS), end]);
  const todo = resumeTo ? windows.filter(([a]) => a < resumeTo) : windows;
  let done = 0;
  for (const [a, b] of todo) {
    const batch = emptyBatch();
    for (const t of types) {
      try {
        mergeBatch(batch, normalize(await readRange(t, a, b), offsetAt));
      } catch (e) {
        console.warn('Health Connect read failed', t, e); // one type failing never stops the rest (ERR-04)
      }
    }
    await onBatch(batch);
    await setSetting(db, 'hc.backfillTo', a);
    onProgress?.(++done, todo.length);
  }
  await setSetting(db, 'hc.changesToken', token);
  await setSetting(db, 'hc.changesTypes', types.join(','));
  await setSetting(db, 'hc.backfillTo', null);
}

/** Incremental sync with the Changes API, then a re-read of the last 72 hours. */
export function sync(db: Db, onBatch: OnBatch, background = false): Promise<void> {
  return exclusive(async () => {
    if ((await status()) !== 'ready') return;
    const g = await granted();
    if (background && !g.has('BackgroundAccessPermission')) return;
    const types = HC_TYPES.filter((t) => g.has(t));
    if (types.length === 0) return;
    let token = await getSetting<string | null>(db, 'hc.changesToken', null);
    if ((await getSetting<string>(db, 'hc.changesTypes', '')) !== types.join(',')) token = null;
    if (token) {
      let more = true;
      while (more) {
        let res;
        try {
          res = await withRetry(() => getChanges({ changesToken: token as string, recordTypes: types as RecordType[] }));
        } catch (e) {
          if (isRateLimit(e)) throw e;
          token = null; // an invalid token behaves like an expired one
          break;
        }
        if (res.changesTokenExpired) { token = null; break; }
        const recs = res.upsertionChanges.map((c) => c.record as unknown as HcRecord);
        const b = normalize(recs, offsetAt);
        b.deleted.push(...res.deletionChanges.map((c) => c.recordId));
        await onBatch(b);
        token = res.nextChangesToken;
        more = res.hasMore;
        await setSetting(db, 'hc.changesToken', token); // a killed sync resumes from the last page (ERR-10)
      }
    }
    if (!token) {
      if (background) return; // a full re-read waits for the foreground
      await backfillInner(db, 30, onBatch);
    }
    const now = Date.now();
    const recent = emptyBatch();
    for (const t of types.filter((x) => HC_REREAD.includes(x))) {
      try {
        mergeBatch(recent, normalize(await readRange(t, now - 72 * HOUR_MS, now), offsetAt));
      } catch (e) {
        console.warn('Health Connect re-read failed', t, e);
      }
    }
    await onBatch(recent);
  });
}
