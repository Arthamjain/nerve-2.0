// Key and value settings, stored as JSON in the settings table.
import type { Db } from './db';

export async function getSetting<T>(db: Db, key: string, fallback: T): Promise<T> {
  const r = await db.all<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
  if (r.length === 0) return fallback;
  try {
    return JSON.parse(r[0].value) as T;
  } catch {
    return fallback;
  }
}

export async function setSetting(db: Db, key: string, value: unknown): Promise<void> {
  await db.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', [key, JSON.stringify(value)]);
}

export interface ProfileSettings {
  sex: 'male' | 'female' | 'none';
  birth: string | null;
  heightCm: number | null;
  weightKg: number | null;
  maxHrUser: number | null;
  sleepBaseUser: number | null;
  wakeMin: number | null;
  reason: string;
}

export const DEFAULT_PROFILE: ProfileSettings = { sex: 'none', birth: null, heightCm: null, weightKg: null, maxHrUser: null, sleepBaseUser: null, wakeMin: null, reason: '' };

export const getProfile = (db: Db) => getSetting<ProfileSettings>(db, 'profile', DEFAULT_PROFILE).then((p) => ({ ...DEFAULT_PROFILE, ...p }));
