// The encrypted database on the phone: expo-sqlite with SQLCipher, key in the Android Keystore (D-23).
import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import type { Db, Param } from '@nerve/store';

const NAME = 'nerve2.db';
const KEY = 'nerve2.db.key';

async function key(): Promise<string> {
  let k: string | null = null;
  try { k = await SecureStore.getItemAsync(KEY); } catch { k = null; }
  if (k) return k;
  const bytes = Crypto.getRandomBytes(32);
  k = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  await SecureStore.setItemAsync(KEY, k, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY });
  return k;
}

async function openWith(k: string): Promise<SQLite.SQLiteDatabase> {
  const d = await SQLite.openDatabaseAsync(NAME);
  try {
    await d.execAsync(`PRAGMA key = "x'${k}'";`);
    await d.getFirstAsync('SELECT count(*) AS n FROM sqlite_master'); // proves the key fits the file
    await d.execAsync('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    return d;
  } catch (e) {
    await d.closeAsync().catch(() => {});
    throw e;
  }
}

/** Writes run through one queue so two syncs never interleave (ST-10). */
function wrap(d: SQLite.SQLiteDatabase): Db {
  let depth = 0;
  let chain: Promise<unknown> = Promise.resolve();
  const db: Db = {
    exec: (sql) => d.execAsync(sql),
    run: async (sql, params: Param[] = []) => { await d.runAsync(sql, params); },
    all: <T,>(sql: string, params: Param[] = []) => d.getAllAsync<T>(sql, params), // lint-tokens-ok: TypeScript generics, not JSX
    tx: <T,>(fn: () => Promise<T>) => { // lint-tokens-ok: TypeScript generics, not JSX
      if (depth > 0) return fn();
      const run = chain.then(async () => {
        depth++;
        await d.execAsync('BEGIN');
        try { const r = await fn(); await d.execAsync('COMMIT'); return r; } catch (e) { await d.execAsync('ROLLBACK').catch(() => {}); throw e; } finally { depth--; }
      });
      chain = run.catch(() => {});
      return run as Promise<T>;
    },
  };
  return db;
}

export async function openDb(): Promise<{ db: Db; fresh: boolean }> {
  const k = await key();
  try {
    return { db: wrap(await openWith(k)), fresh: false };
  } catch (e) {
    // ERR-12: a file the key cannot open is set aside and a new one starts; everything re-syncs
    console.warn('database could not be opened, starting a new one', e);
    await SQLite.deleteDatabaseAsync(NAME).catch(() => {});
    return { db: wrap(await openWith(k)), fresh: true };
  }
}

export async function deleteDb(): Promise<void> {
  await SQLite.deleteDatabaseAsync(NAME).catch(() => {});
}
