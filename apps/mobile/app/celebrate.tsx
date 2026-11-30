// A seal is earned (FLOWS F2, M-17): the seal falls from 1.4× while turning, presses, and settles.
// Plays once; any tap closes it (AX-09).
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { SEALS } from '@nerve/engine';
import { markCelebrated } from '@nerve/store';
import { layout as L, size as SZ, space as S, motion as M } from '@nerve/tokens';
import { useTheme } from '../src/theme';
import { t } from '../src/i18n';
import { getDb } from '../src/data/app';
import { tap } from '../src/haptics';
import { T } from '../src/components/ui';
import { Seal } from '../src/components/blocks';

export default function Celebrate() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const def = SEALS.find((s) => s.id === id);
  const scale = useSharedValue(1.4);
  const rot = useSharedValue(-8);
  const op = useSharedValue(0);
  useEffect(() => {
    const set = Easing.bezier(...(M.ease.set as [number, number, number, number]));
    op.value = withTiming(1, { duration: M.dur.quick });
    rot.value = withTiming(0, { duration: 220, easing: set });
    scale.value = withSequence(withTiming(1, { duration: 220, easing: set }), withTiming(0.96, { duration: M.dur.instant }), withTiming(1, { duration: M.dur.quick }));
    const h = setTimeout(() => tap('heavy'), 220);
    if (id) void getDb().then((db) => markCelebrated(db, id, Date.now()));
    return () => clearTimeout(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const style = useAnimatedStyle(() => ({ opacity: op.value, transform: [{ scale: scale.value }, { rotate: `${rot.value}deg` }] }));
  if (!def) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('seal.tap')} onPress={() => router.back()} style={{ flex: 1, backgroundColor: c.ground, alignItems: 'center', justifyContent: 'center', padding: L.screenMargin }}>
      <T role="label" color="text.mid">{t('seal.celebrate')}</T>
      <View style={{ height: S[6] }} />
      <Animated.View style={style}><Seal family={def.family} motif={def.motif} earned sizePx={SZ.sealDetail} /></Animated.View>
      <View style={{ height: S[6] }} />
      <T role="title" center>{t(`seal.${def.id}.name`)}</T>
      <T role="body" color="text.mid" center>{t(`seal.${def.id}.rule`)}</T>
      <View style={{ height: S[7] }} />
      <T role="micro" color="text.low">{t('seal.tap')}</T>
    </Pressable>
  );
}
