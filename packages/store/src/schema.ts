// Migration 0001 (T-005). Tables from SPEC 11.5, 16.7 and 17.5 that this build uses.
// Natural keys by ST-01, indexes by ST-03. Every timestamp is UTC ms plus its offset in minutes.
import type { Db } from './db';

export const SCHEMA_VERSION = 1;

export const MIGRATIONS: string[] = [
  `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sync_cursor (type TEXT PRIMARY KEY, cursor TEXT, last_run INTEGER, status TEXT, last_error TEXT);
CREATE TABLE IF NOT EXISTS hr_minute (minute_utc INTEGER PRIMARY KEY, offset_min INTEGER NOT NULL, date TEXT NOT NULL, min REAL, mean REAL NOT NULL, max REAL, n INTEGER NOT NULL, source TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS hr_minute_date ON hr_minute (date);
CREATE TABLE IF NOT EXISTS steps_minute (minute_utc INTEGER PRIMARY KEY, offset_min INTEGER NOT NULL, date TEXT NOT NULL, steps REAL NOT NULL DEFAULT 0, metres REAL NOT NULL DEFAULT 0, source TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS steps_minute_date ON steps_minute (date);
CREATE TABLE IF NOT EXISTS energy_minute (minute_utc INTEGER PRIMARY KEY, offset_min INTEGER NOT NULL, date TEXT NOT NULL, kcal REAL NOT NULL, source TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS energy_minute_date ON energy_minute (date);
CREATE TABLE IF NOT EXISTS sleep_session (id TEXT PRIMARY KEY, start_utc INTEGER NOT NULL, end_utc INTEGER NOT NULL, offset_min INTEGER NOT NULL, end_date TEXT NOT NULL, source TEXT NOT NULL, start_user INTEGER, end_user INTEGER, deleted_utc INTEGER, revised_utc INTEGER);
CREATE INDEX IF NOT EXISTS sleep_session_end ON sleep_session (end_utc);
CREATE TABLE IF NOT EXISTS sleep_stage (session_id TEXT NOT NULL, start_utc INTEGER NOT NULL, end_utc INTEGER NOT NULL, stage TEXT NOT NULL, PRIMARY KEY (session_id, start_utc));
CREATE TABLE IF NOT EXISTS vital_point (id TEXT PRIMARY KEY, kind TEXT NOT NULL, t INTEGER NOT NULL, offset_min INTEGER NOT NULL, date TEXT NOT NULL, value REAL NOT NULL, source TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS vital_point_date ON vital_point (kind, date);
CREATE TABLE IF NOT EXISTS nightly (date TEXT PRIMARY KEY, rhr REAL, hrv REAL, rr REAL, spo2 REAL, temp REAL, vo2 REAL);
CREATE TABLE IF NOT EXISTS workout (id TEXT PRIMARY KEY, start_utc INTEGER NOT NULL, end_utc INTEGER NOT NULL, offset_min INTEGER NOT NULL, date TEXT NOT NULL, type TEXT NOT NULL, title TEXT, source TEXT NOT NULL, effort INTEGER, metres REAL, kcal REAL, type_user TEXT, deleted_utc INTEGER);
CREATE INDEX IF NOT EXISTS workout_start ON workout (start_utc);
CREATE INDEX IF NOT EXISTS workout_date ON workout (date);
CREATE TABLE IF NOT EXISTS strength_set (id TEXT PRIMARY KEY, workout_id TEXT NOT NULL, exercise_id TEXT NOT NULL, set_no INTEGER NOT NULL, kg REAL, reps INTEGER, done_utc INTEGER, rep_low INTEGER, rep_high INTEGER);
CREATE INDEX IF NOT EXISTS strength_set_workout ON strength_set (workout_id);
CREATE TABLE IF NOT EXISTS baseline (date TEXT NOT NULL, metric TEXT NOT NULL, median REAL, spread REAL, nights INTEGER, PRIMARY KEY (date, metric));
CREATE TABLE IF NOT EXISTS day_score (date TEXT NOT NULL, key TEXT NOT NULL, value REAL, band TEXT, confidence TEXT, inputs TEXT, reason TEXT, engine_version TEXT NOT NULL, PRIMARY KEY (date, key));
CREATE INDEX IF NOT EXISTS day_score_key ON day_score (key, date);
CREATE TABLE IF NOT EXISTS goal (goal TEXT NOT NULL, weekday INTEGER NOT NULL, target REAL NOT NULL, from_date TEXT NOT NULL, PRIMARY KEY (goal, weekday, from_date));
CREATE TABLE IF NOT EXISTS goal_pause (date TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS behaviour (id TEXT PRIMARY KEY, tracked INTEGER NOT NULL, sort INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS journal_entry (date TEXT NOT NULL, behaviour_id TEXT NOT NULL, answer INTEGER NOT NULL, PRIMARY KEY (date, behaviour_id));
CREATE TABLE IF NOT EXISTS daily_focus (date TEXT PRIMARY KEY, kind TEXT NOT NULL, params TEXT NOT NULL, anchor TEXT, state TEXT NOT NULL, done_utc INTEGER, backup_anchor TEXT);
CREATE TABLE IF NOT EXISTS goal_event (date TEXT NOT NULL, goal TEXT NOT NULL, reached_utc INTEGER NOT NULL, celebrated_utc INTEGER, PRIMARY KEY (date, goal));
CREATE TABLE IF NOT EXISTS sleep_plan (date TEXT PRIMARY KEY, need INTEGER NOT NULL, parts TEXT NOT NULL, bed_min INTEGER NOT NULL, wake_min INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS seal_award (seal_id TEXT NOT NULL, period_key TEXT NOT NULL, earned_utc INTEGER NOT NULL, earned_date TEXT NOT NULL, evidence TEXT, PRIMARY KEY (seal_id, period_key));
CREATE INDEX IF NOT EXISTS seal_award_earned ON seal_award (earned_utc);
CREATE TABLE IF NOT EXISTS celebration_queue (seal_id TEXT NOT NULL, period_key TEXT NOT NULL, queued_utc INTEGER NOT NULL, played_utc INTEGER, PRIMARY KEY (seal_id, period_key));
CREATE TABLE IF NOT EXISTS seal_progress (seal_id TEXT PRIMARY KEY, n INTEGER NOT NULL, total INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS record (id TEXT PRIMARY KEY, value REAL NOT NULL, date TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS breathe_session (start_utc INTEGER PRIMARY KEY, minutes REAL NOT NULL, date TEXT NOT NULL, hr_before REAL, hr_end REAL);
CREATE TABLE IF NOT EXISTS notification_log (kind TEXT NOT NULL, date TEXT NOT NULL, sent_utc INTEGER NOT NULL, PRIMARY KEY (kind, date));
CREATE TABLE IF NOT EXISTS day_state (date TEXT PRIMARY KEY, state TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS home_layout (id INTEGER PRIMARY KEY CHECK (id = 1), layout TEXT NOT NULL, version INTEGER NOT NULL, changed_utc INTEGER NOT NULL, origin TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS layout_history (changed_utc INTEGER PRIMARY KEY, layout TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ui_state (key TEXT PRIMARY KEY, value TEXT NOT NULL, expires_utc INTEGER);
CREATE TABLE IF NOT EXISTS morning_feel (date TEXT PRIMARY KEY, answer INTEGER NOT NULL, given_utc INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS day_note (date TEXT PRIMARY KEY, text TEXT NOT NULL, tag TEXT);
CREATE TABLE IF NOT EXISTS experiment (id TEXT PRIMARY KEY, change TEXT NOT NULL, outcome TEXT NOT NULL, start_date TEXT NOT NULL, end_date TEXT NOT NULL, state TEXT NOT NULL, result TEXT);
CREATE TABLE IF NOT EXISTS experiment_day (experiment_id TEXT NOT NULL, date TEXT NOT NULL, kept INTEGER NOT NULL, PRIMARY KEY (experiment_id, date));
CREATE TABLE IF NOT EXISTS body_log (id TEXT PRIMARY KEY, kind TEXT NOT NULL, t INTEGER NOT NULL, date TEXT NOT NULL, value REAL NOT NULL, value2 REAL, source TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS big_day (date TEXT PRIMARY KEY, name TEXT NOT NULL, start_min INTEGER);
CREATE TABLE IF NOT EXISTS challenge (month TEXT PRIMARY KEY, metric TEXT NOT NULL, target INTEGER NOT NULL, answer TEXT, result INTEGER);
CREATE TABLE IF NOT EXISTS routine (id TEXT PRIMARY KEY, name TEXT NOT NULL, items TEXT NOT NULL, built INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS session_draft (id TEXT PRIMARY KEY, routine_id TEXT, started_utc INTEGER NOT NULL, state TEXT NOT NULL);
`,
];

export const TABLES = [
  'settings', 'sync_cursor', 'hr_minute', 'steps_minute', 'energy_minute', 'sleep_session', 'sleep_stage', 'vital_point', 'nightly', 'workout',
  'strength_set', 'baseline', 'day_score', 'goal', 'goal_pause', 'behaviour', 'journal_entry', 'daily_focus', 'goal_event', 'sleep_plan',
  'seal_award', 'celebration_queue', 'seal_progress', 'record', 'breathe_session', 'notification_log', 'day_state', 'home_layout',
  'layout_history', 'ui_state', 'morning_feel', 'day_note', 'experiment', 'experiment_day', 'body_log', 'big_day', 'challenge', 'routine', 'session_draft',
] as const;
export type Table = (typeof TABLES)[number];

export async function migrate(db: Db): Promise<void> {
  await db.exec('CREATE TABLE IF NOT EXISTS schema_version (v INTEGER NOT NULL)');
  const rows = await db.all<{ v: number }>('SELECT v FROM schema_version');
  const at = rows[0]?.v ?? 0;
  for (let i = at; i < MIGRATIONS.length; i++) {
    await db.exec(MIGRATIONS[i]);
  }
  if (rows.length === 0) await db.run('INSERT INTO schema_version (v) VALUES (?)', [MIGRATIONS.length]);
  else if (at < MIGRATIONS.length) await db.run('UPDATE schema_version SET v = ?', [MIGRATIONS.length]);
}
