// node:sqlite behind the Db interface, for tests on the Mac.
import { DatabaseSync } from 'node:sqlite';
import type { Db, Param } from '../src/db';

export function nodeDb(): Db {
  const d = new DatabaseSync(':memory:');
  let depth = 0;
  const db: Db = {
    async exec(sql) { d.exec(sql); },
    async run(sql, params: Param[] = []) { d.prepare(sql).run(...params); },
    async all<T>(sql: string, params: Param[] = []) { return d.prepare(sql).all(...params) as T[]; },
    async tx<T>(fn: () => Promise<T>) {
      if (depth > 0) return fn();
      depth++;
      d.exec('BEGIN');
      try { const r = await fn(); d.exec('COMMIT'); return r; } catch (e) { d.exec('ROLLBACK'); throw e; } finally { depth--; }
    },
  };
  return db;
}
