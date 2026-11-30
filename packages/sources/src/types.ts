// The shape every source hands to the store (SPEC 11.4). Health Connect and the demo both produce it,
// so validation, corrections and recompute run the same way on both.
import type { Stage } from '@nerve/engine';

export type SourceId = 'healthconnect' | 'demo';

export interface HrSample { t: number; bpm: number; off: number; origin: string }
export interface Interval { id: string; start: number; end: number; off: number; value: number; origin: string }
export interface SleepRaw { id: string; start: number; end: number; off: number; origin: string; stages: { start: number; end: number; stage: Stage }[] }
export interface WorkoutRaw { id: string; start: number; end: number; off: number; type: string; title: string | null; origin: string; metres?: number | null; kcal?: number | null }
export type VitalKind = 'rhr' | 'hrv' | 'rr' | 'spo2' | 'temp' | 'vo2' | 'weight' | 'height' | 'body_fat';
export interface VitalRaw { id: string; kind: VitalKind; t: number; off: number; value: number; origin: string }

export interface RawBatch {
  hr: HrSample[];
  steps: Interval[];
  distance: Interval[];
  activeKcal: Interval[];
  totalKcal: Interval[];
  sleeps: SleepRaw[];
  workouts: WorkoutRaw[];
  vitals: VitalRaw[];
  deleted: string[];
}

export const emptyBatch = (): RawBatch => ({ hr: [], steps: [], distance: [], activeKcal: [], totalKcal: [], sleeps: [], workouts: [], vitals: [], deleted: [] });

export function mergeBatch(into: RawBatch, b: RawBatch): RawBatch {
  for (const k of Object.keys(into) as (keyof RawBatch)[]) (into[k] as unknown[]).push(...(b[k] as unknown[]));
  return into;
}

export const batchSize = (b: RawBatch) =>
  b.hr.length + b.steps.length + b.distance.length + b.activeKcal.length + b.totalKcal.length + b.sleeps.length + b.workouts.length + b.vitals.length;
