// Health Connect records -> RawBatch. Pure: no React Native imports, so it is tested under node.
// Field names follow react-native-health-connect 4.x. The Fitbit Air reaches Health Connect through
// the Google Health app (formerly Fitbit), whose records keep the package com.fitbit.FitbitMobile.
import type { Stage } from '@nerve/engine';
import { emptyBatch, type RawBatch, type VitalKind } from './types';

interface Meta { id?: string; dataOrigin?: string; lastModifiedTime?: string }
interface ZoneOff { totalSeconds: number }
export type HcRecord =
  | { recordType: 'HeartRate'; startTime: string; endTime: string; samples: { time: string; beatsPerMinute: number }[]; metadata?: Meta; startZoneOffset?: ZoneOff }
  | { recordType: 'Steps'; startTime: string; endTime: string; count: number; metadata?: Meta; startZoneOffset?: ZoneOff }
  | { recordType: 'SleepSession'; startTime: string; endTime: string; stages?: { startTime: string; endTime: string; stage: number }[]; metadata?: Meta; startZoneOffset?: ZoneOff }
  | { recordType: 'ExerciseSession'; startTime: string; endTime: string; exerciseType: number; title?: string; metadata?: Meta; startZoneOffset?: ZoneOff }
  | { recordType: 'RestingHeartRate'; time: string; beatsPerMinute: number; metadata?: Meta; zoneOffset?: ZoneOff }
  | { recordType: 'HeartRateVariabilityRmssd'; time: string; heartRateVariabilityMillis: number; metadata?: Meta; zoneOffset?: ZoneOff }
  | { recordType: 'RespiratoryRate'; time: string; rate: number; metadata?: Meta; zoneOffset?: ZoneOff }
  | { recordType: 'OxygenSaturation'; time: string; percentage: number; metadata?: Meta; zoneOffset?: ZoneOff }
  | { recordType: 'Vo2Max'; time: string; vo2MillilitersPerMinuteKilogram: number; metadata?: Meta; zoneOffset?: ZoneOff }
  | { recordType: 'SkinTemperature'; startTime: string; endTime: string; deltas: { time: string; delta: { inCelsius: number } }[]; metadata?: Meta; startZoneOffset?: ZoneOff }
  | { recordType: 'TotalCaloriesBurned'; startTime: string; endTime: string; energy: { inKilocalories: number }; metadata?: Meta; startZoneOffset?: ZoneOff }
  | { recordType: 'ActiveCaloriesBurned'; startTime: string; endTime: string; energy: { inKilocalories: number }; metadata?: Meta; startZoneOffset?: ZoneOff }
  | { recordType: 'Distance'; startTime: string; endTime: string; distance: { inMeters: number }; metadata?: Meta; startZoneOffset?: ZoneOff }
  | { recordType: 'Weight'; time: string; weight: { inKilograms: number }; metadata?: Meta; zoneOffset?: ZoneOff }
  | { recordType: 'Height'; time: string; height: { inMeters: number }; metadata?: Meta; zoneOffset?: ZoneOff };

export const HC_TYPES = [
  'HeartRate', 'Steps', 'SleepSession', 'ExerciseSession', 'RestingHeartRate', 'HeartRateVariabilityRmssd', 'RespiratoryRate',
  'SkinTemperature', 'OxygenSaturation', 'Vo2Max', 'TotalCaloriesBurned', 'ActiveCaloriesBurned', 'Distance', 'Weight', 'Height',
] as const;
export type HcType = (typeof HC_TYPES)[number];

/** Types Google Health revises late (ADJ-07): re-read for the last 72 hours on every sync. */
export const HC_REREAD: HcType[] = ['SleepSession', 'ExerciseSession', 'RestingHeartRate', 'HeartRateVariabilityRmssd', 'RespiratoryRate', 'SkinTemperature', 'OxygenSaturation'];

export const FITBIT_ORIGINS = ['com.fitbit.FitbitMobile', 'com.google.android.apps.fitbit', 'com.google.android.apps.health'];

/** Lower is preferred: the Google Health (Fitbit) app first, then other wearables, then phone counters. */
export function originRank(origin: string): number {
  if (FITBIT_ORIGINS.includes(origin)) return 0;
  if (/oura|garmin|whoop|polar|withings|wearable|amazfit|huawei/i.test(origin)) return 1;
  if (origin === 'com.sec.android.app.shealth') return 2;
  if (origin === 'com.google.android.apps.fitness') return 3;
  return 4;
}

export function withRecordType(type: HcType, records: readonly Record<string, unknown>[]): HcRecord[] {
  return records.map((r) => ({ ...r, recordType: type }) as unknown as HcRecord);
}

/** Health Connect sleep stage constant -> stage (null = drop). */
export function mapStage(n: number): Stage | null {
  switch (n) {
    case 1: case 3: case 7: return 'awake';
    case 4: return 'light';
    case 5: return 'deep';
    case 6: return 'rem';
    case 2: return 'asleep';
    default: return null;
  }
}

export function mapExercise(n: number): string {
  if (n === 56 || n === 57) return 'run';
  if (n === 79) return 'walk';
  if (n === 37) return 'hike';
  if (n === 36) return 'hiit';
  if (n === 8 || n === 9) return 'cycle';
  if (n === 70 || n === 81 || n === 13) return 'strength';
  if (n === 73 || n === 74) return 'swim';
  if (n === 53 || n === 54) return 'row';
  if (n === 83) return 'yoga';
  if (n === 25) return 'elliptical';
  return 'other';
}

const ms = (iso: string) => Date.parse(iso);
export type OffsetAt = number | ((t: number) => number);
const offMin = (z: ZoneOff | null | undefined, fallback: OffsetAt, at: string) =>
  z && typeof z.totalSeconds === 'number' ? Math.trunc(z.totalSeconds / 60) : typeof fallback === 'number' ? fallback : fallback(ms(at));

export function normalize(records: readonly HcRecord[], fallbackOff: OffsetAt): RawBatch {
  const b = emptyBatch();
  for (const r of records) {
    const id = r.metadata?.id ?? `${r.recordType}:${'startTime' in r ? r.startTime : r.time}`;
    const origin = r.metadata?.dataOrigin ?? 'unknown';
    const vital = (kind: VitalKind, time: string, value: number, z?: ZoneOff) => b.vitals.push({ id, kind, t: ms(time), off: offMin(z, fallbackOff, time), value, origin });
    switch (r.recordType) {
      case 'HeartRate': {
        const off = offMin(r.startZoneOffset, fallbackOff, r.startTime);
        for (const s of r.samples) b.hr.push({ t: ms(s.time), bpm: s.beatsPerMinute, off, origin });
        break;
      }
      case 'Steps':
        if (r.count > 0) b.steps.push({ id, start: ms(r.startTime), end: ms(r.endTime), off: offMin(r.startZoneOffset, fallbackOff, r.startTime), value: r.count, origin });
        break;
      case 'Distance':
        b.distance.push({ id, start: ms(r.startTime), end: ms(r.endTime), off: offMin(r.startZoneOffset, fallbackOff, r.startTime), value: r.distance.inMeters, origin });
        break;
      case 'ActiveCaloriesBurned':
        b.activeKcal.push({ id, start: ms(r.startTime), end: ms(r.endTime), off: offMin(r.startZoneOffset, fallbackOff, r.startTime), value: r.energy.inKilocalories, origin });
        break;
      case 'TotalCaloriesBurned':
        b.totalKcal.push({ id, start: ms(r.startTime), end: ms(r.endTime), off: offMin(r.startZoneOffset, fallbackOff, r.startTime), value: r.energy.inKilocalories, origin });
        break;
      case 'SleepSession': {
        const stages = (r.stages ?? [])
          .map((s) => ({ start: ms(s.startTime), end: ms(s.endTime), stage: mapStage(s.stage) }))
          .filter((s): s is { start: number; end: number; stage: Stage } => s.stage !== null && s.end > s.start)
          .sort((x, y) => x.start - y.start);
        b.sleeps.push({ id, start: ms(r.startTime), end: ms(r.endTime), off: offMin(r.startZoneOffset, fallbackOff, r.startTime), origin, stages });
        break;
      }
      case 'ExerciseSession':
        b.workouts.push({ id, start: ms(r.startTime), end: ms(r.endTime), off: offMin(r.startZoneOffset, fallbackOff, r.startTime), type: mapExercise(r.exerciseType), title: r.title ?? null, origin });
        break;
      case 'RestingHeartRate': vital('rhr', r.time, r.beatsPerMinute, r.zoneOffset); break;
      case 'HeartRateVariabilityRmssd': vital('hrv', r.time, r.heartRateVariabilityMillis, r.zoneOffset); break;
      case 'RespiratoryRate': vital('rr', r.time, r.rate, r.zoneOffset); break;
      case 'OxygenSaturation': vital('spo2', r.time, r.percentage, r.zoneOffset); break;
      case 'Vo2Max': vital('vo2', r.time, r.vo2MillilitersPerMinuteKilogram, r.zoneOffset); break;
      case 'Weight': vital('weight', r.time, r.weight.inKilograms, r.zoneOffset); break;
      case 'Height': vital('height', r.time, r.height.inMeters * 100, r.zoneOffset); break;
      case 'SkinTemperature': {
        if (r.deltas.length === 0) break;
        const avg = r.deltas.reduce((a, d) => a + d.delta.inCelsius, 0) / r.deltas.length;
        b.vitals.push({ id, kind: 'temp', t: ms(r.endTime), off: offMin(r.startZoneOffset, fallbackOff, r.startTime), value: avg, origin });
        break;
      }
    }
  }
  return b;
}
