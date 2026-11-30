// Workout lines for rows and headers (C-22).
import type { WorkoutOut } from '@nerve/engine';
import { t } from '../i18n';
import * as F from '../format';

export function workoutDetails(w: WorkoutOut): string {
  const dur = F.duration(w.minutes);
  if (w.avgHr === null) return t('workout.details.nohr', { dur });
  if (w.metres && w.metres > 0) return t('workout.details', { dur, dist: F.km(w.metres), hr: w.avgHr });
  return t('workout.details.nodist', { dur, hr: w.avgHr });
}
