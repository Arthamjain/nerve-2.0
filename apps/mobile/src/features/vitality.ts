// Vitality Age inputs (SPEC 7.11, FLOWS G3): 6-month averages of VO2 max, resting heart rate and
// sleep, read from stored day summaries, then the engine's vitalityParts. Pace compares with the
// same reading 30 days earlier.
import { addDays, ageOn, mean, vitalityParts, type DaySummary, type Sex } from '@nerve/engine';

export const VITALITY_MIN_DAYS = 90;

function averages(days: readonly DaySummary[], from: string, to: string) {
  const inside = days.filter((d) => d.date >= from && d.date <= to && d.state !== 'notworn');
  const pick = (f: (d: DaySummary) => number | null | undefined) => {
    const v = inside.map(f).filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
    return v.length ? mean(v) : null;
  };
  return { n: inside.length, vo2: pick((d) => d.nightly.vo2), rhr: pick((d) => d.nightly.rhr), sleepMin: pick((d) => d.sleep?.asleep) };
}

export type VitalityView =
  | { state: 'noage' }
  | { state: 'young' }
  | { state: 'needdays'; have: number }
  | { state: 'ready'; age: number; years: number; pace: number | null; parts: NonNullable<ReturnType<typeof vitalityParts>>['parts'] };

export function vitalityView(days: readonly DaySummary[], date: string, birth: string | null, sex: Sex): VitalityView {
  if (!birth) return { state: 'noage' };
  const age = ageOn(birth, date);
  if (age < 18) return { state: 'young' };
  const now = averages(days, addDays(date, -182), date);
  if (now.n < VITALITY_MIN_DAYS) return { state: 'needdays', have: now.n };
  const r = vitalityParts(age, sex, now);
  if (!r) return { state: 'needdays', have: now.n };
  const before = averages(days, addDays(date, -212), addDays(date, -30));
  const rb = before.n >= VITALITY_MIN_DAYS ? vitalityParts(ageOn(birth, addDays(date, -30)), sex, before) : null;
  return { state: 'ready', age, years: r.age, pace: rb ? r.age - rb.age : null, parts: r.parts };
}
