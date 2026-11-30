// Web build (local checks and screenshots): an in-memory SQLite through sql.js.
import initSqlJs from 'sql.js';
import type { Db, Param } from '@nerve/store';

export async function openDb(): Promise<{ db: Db; fresh: boolean }> {
  const SQL = await initSqlJs({ locateFile: () => '/sql-wasm.wasm' });
  const d = new SQL.Database();
  let depth = 0;
  const db: Db = {
    exec: async (sql) => { d.exec(sql); },
    run: async (sql, params: Param[] = []) => { d.run(sql, params); },
    all: async <T,>(sql: string, params: Param[] = []) => {
      const st = d.prepare(sql);
      st.bind(params);
      const out: T[] = [];
      while (st.step()) out.push(st.getAsObject() as T);
      st.free();
      return out;
    },
    tx: async <T,>(fn: () => Promise<T>) => { // lint-tokens-ok: TypeScript generics, not JSX
      if (depth > 0) return fn();
      depth++;
      d.exec('BEGIN');
      try { const r = await fn(); d.exec('COMMIT'); return r; } catch (e) { d.exec('ROLLBACK'); throw e; } finally { depth--; }
    },
  };
  return { db, fresh: true };
}

export async function deleteDb(): Promise<void> {}
