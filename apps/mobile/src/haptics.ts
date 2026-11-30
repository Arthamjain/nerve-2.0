// Haptics H-01 to H-10 behind one function and the setting (T-026). Two calls within the minimum
// gap send one.
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { tokens } from '@nerve/tokens';
import { useUi } from './state/ui';

export type Kind = 'selection' | 'light' | 'medium' | 'heavy' | 'success';
let last = 0;

export function tap(kind: Kind): void {
  if (Platform.OS === 'web' || !useUi.getState().haptics) return;
  const now = Date.now();
  if (now - last < tokens.haptic.minGapMs) return;
  last = now;
  const run =
    kind === 'selection' ? Haptics.selectionAsync()
      : kind === 'success' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.impactAsync(kind === 'light' ? Haptics.ImpactFeedbackStyle.Light : kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Heavy);
  run.catch(() => {});
}
