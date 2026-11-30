// The database handle the store needs. expo-sqlite on the phone, sql.js on the web build and
// node:sqlite in tests all fit behind it.
export type Param = string | number | null;

export interface Db {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: Param[]): Promise<void>;
  all<T = Record<string, unknown>>(sql: string, params?: Param[]): Promise<T[]>;
  /** Runs fn inside one transaction (ST-02). */
  tx<T>(fn: () => Promise<T>): Promise<T>;
}

export async function first<T>(db: Db, sql: string, params?: Param[]): Promise<T | null> {
  const r = await db.all<T>(sql, params);
  return r[0] ?? null;
}

/** Multi-row upsert in chunks, inside the caller's transaction. */
export async function insertMany(db: Db, table: string, cols: string[], rows: Param[][], conflict: string, update: string[] | 'ignore'): Promise<void> {
  if (rows.length === 0) return;
  const per = Math.max(1, Math.floor(900 / cols.length));
  const tail = update === 'ignore'
    ? `ON CONFLICT (${conflict}) DO NOTHING`
    : `ON CONFLICT (${conflict}) DO UPDATE SET ${update.map((c) => `${c} = excluded.${c}`).join(', ')}`;
  for (let i = 0; i < rows.length; i += per) {
    const chunk = rows.slice(i, i + per);
    const ph = chunk.map(() => `(${cols.map(() => '?').join(',')})`).join(',');
    await db.run(`INSERT INTO ${table} (${cols.join(',')}) VALUES ${ph} ${tail}`, chunk.flat());
  }
}
