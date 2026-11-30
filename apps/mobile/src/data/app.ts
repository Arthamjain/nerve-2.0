// The app's one database handle, settings mirror, and query hook (ST-07, ST-11).
import { useEffect, useRef, useState } from 'react';
import { awardSeals, firstScoredDate, getSetting, migrate, recompute, setSetting, type Db } from '@nerve/store';
import { addDays, civilDate, type DaySummary } from '@nerve/engine';
import { useUi } from '../state/ui';
import { openDb } from './db';

let db: Db | null = null;
let opening: Promise<Db> | null = null;

export function getDb(): Promise<Db> {
  if (db) return Promise.resolve(db);
  opening ??= (async () => {
    const r = await openDb();
    await migrate(r.db);
    db = r.db;
    return r.db;
  })();
  return opening;
}

export const nowOffset = () => -new Date().getTimezoneOffset();
export const todayStr = () => civilDate(Date.now(), nowOffset());

/** Settings the interface mirrors. */
const MIRRORED = ['onboarded', 'source', 'theme', 'quiet', 'haptics', 'heartSwitch', 'lastSync'] as const;
type Mirrored = (typeof MIRRORED)[number];

export async function initApp(): Promise<void> {
  const d = await getDb();
  const patch: Record<string, unknown> = {};
  const defaults = useUi.getState();
  for (const k of MIRRORED) patch[k] = await getSetting(d, `ui.${k}`, defaults[k]);
  useUi.getState().set({ ...(patch as object), ready: true });
}

export async function saveUi<K extends Mirrored>(key: K, value: ReturnType<typeof useUi.getState>[K]): Promise<void> {
  useUi.getState().set({ [key]: value } as never);
  await setSetting(await getDb(), `ui.${key}`, value);
}

/** Runs a read and runs it again whenever a write raised the version. */
export function useQuery<T>(fn: (db: Db) => Promise<T>, deps: unknown[]): { data: T | undefined; error: unknown; loading: boolean } { // lint-tokens-ok: TypeScript generics, not JSX
  const version = useUi((s) => s.version);
  const ready = useUi((s) => s.ready);
  const [state, setState] = useState<{ data: T | undefined; error: unknown; loading: boolean }>({ data: undefined, error: null, loading: true });
  const seq = useRef(0);
  useEffect(() => {
    if (!ready) return;
    const n = ++seq.current;
    getDb()
      .then(fn)
      .then((data) => { if (n === seq.current) setState({ data, error: null, loading: false }); })
      .catch((error) => { if (n === seq.current) setState((s) => ({ data: s.data, error, loading: false })); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, ready, ...deps]);
  return state;
}

/** Recompute from the earliest touched date to today, then seals; one version bump at the end. */
export async function recomputeFrom(from: string | null, opts: { silent: boolean; onDay?: (s: DaySummary) => void } = { silent: false }): Promise<void> {
  const d = await getDb();
  const today = todayStr();
  const first = await firstScoredDate(d);
  let start = from ?? first ?? today;
  if (start > today) start = today;
  // never recompute more than the stored span needs
  if (start < addDays(today, -400)) start = addDays(today, -400);
  await recompute(d, start, today, { now: Date.now(), nowOff: nowOffset(), onDay: opts.onDay });
  await awardSeals(d, Date.now(), opts.silent);
  useUi.getState().bump();
}
