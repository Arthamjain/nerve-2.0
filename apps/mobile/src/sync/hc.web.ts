// Web build: Health Connect exists only on Android.
import type { Db } from '@nerve/store';
import type { RawBatch } from '@nerve/sources';
export type HcStatus = 'unavailable' | 'needs_update' | 'ready';
export const status = async (): Promise<HcStatus> => 'unavailable';
export const requestAll = async () => new Set<string>(); // lint-tokens-ok: TypeScript generics, not JSX
export const granted = async () => new Set<string>(); // lint-tokens-ok: TypeScript generics, not JSX
export const openSettings = () => undefined;
export const backfill = async (_db: Db, _days: number, _on: (b: RawBatch) => Promise<void>) => undefined; // lint-tokens-ok: TypeScript generics, not JSX
export const sync = async (_db: Db, _on: (b: RawBatch) => Promise<void>) => undefined; // lint-tokens-ok: TypeScript generics, not JSX
