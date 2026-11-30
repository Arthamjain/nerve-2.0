// Stress and Breathe (SC-07, FLOWS E3, C-38): today's three-level timeline, minutes in each, the
// one-line caveat, and paced breathing with a disc that rises on the inhale.
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { civilDate } from '@nerve/engine';
import { radius as R, size as SZ, space as S, stroke, withAlpha } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { getDb, nowOffset, recomputeFrom } from '../../src/data/app';
import { useDay, useSelectedDate } from '../../src/data/hooks';
import { tap } from '../../src/haptics';
import { Button, Card, Chip, DetailHeader, Gap, Screen, SectionLabel, T } from '../../src/components/ui';
import { Axis } from '../../src/components/charts';

const BREATH_S = 5.5; // about 5.5 breaths a minute

export default function Stress() {
  const { c } = useTheme();
  const date = useSelectedDate();
  const { data: s } = useDay(date);
  const [len, setLen] = useState(3);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  const [left, setLeft] = useState(0);
  const [saved, setSaved] = useState<string | null>(null);
  const start = useRef(0);
  const y = useSharedValue(0);
  const disc = useAnimatedStyle(() => ({ transform: [{ translateY: -y.value }] }));

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const el = (Date.now() - start.current) / 1000;
      const ph = Math.floor(el / BREATH_S) % 2 === 0 ? 'in' : 'out';
      setPhase((p) => { if (p !== ph) tap(ph === 'in' ? 'light' : 'selection'); return ph; });
      const rem = len * 60 - el;
      setLeft(Math.max(0, Math.ceil(rem)));
      if (rem <= 0) void stop(true);
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, len]);

  const begin = () => {
    start.current = Date.now();
    setSaved(null);
    setRunning(true);
    y.value = 0;
    y.value = withRepeat(withSequence(withTiming(80, { duration: BREATH_S * 1000, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: BREATH_S * 1000, easing: Easing.inOut(Easing.sin) })), -1);
  };
  const stop = async (finished: boolean) => {
    setRunning(false);
    cancelAnimation(y);
    y.value = withTiming(0, { duration: 320 });
    const minutes = finished ? len : (Date.now() - start.current) / 60000;
    if (minutes < 0.5) return;
    const db = await getDb();
    const d = civilDate(start.current, nowOffset());
    await db.run('INSERT INTO breathe_session (start_utc, minutes, date) VALUES (?,?,?) ON CONFLICT DO NOTHING', [start.current, minutes, d]);
    setSaved(t('stress.saved', { x: F.duration(minutes) }));
    await recomputeFrom(d, { silent: true });
  };

  const header = <DetailHeader title={t('stress.title')} subtitle={F.dateShort(date)} />;
  if (!s) return <Screen header={header}><View /></Screen>;
  const st = s.stress;
  const levelColor = (v: number) => (v < 1 ? withAlpha(c['text.low'], 0.5) : v < 2 ? c['text.mid'] : c['text.high']);
  return (
    <Screen header={header}>
      <SectionLabel>{t('stress.today')}</SectionLabel>
      {st.enough ? (
        <View>
          <View accessible accessibilityLabel={`${t('stresslevel.low')} ${F.duration(st.byLevel.low)}, ${t('stresslevel.medium')} ${F.duration(st.byLevel.medium)}, ${t('stresslevel.high')} ${F.duration(st.byLevel.high)}`} style={{ height: 60, flexDirection: 'row', alignItems: 'flex-end' }}>
            {Array.from({ length: 96 }, (_, k) => {
              const w = st.windows.filter((x) => Math.floor(x[0] / 15) === k);
              const v = w.length ? Math.max(...w.map((x) => x[1])) : null;
              return <View key={k} style={{ flex: 1, marginHorizontal: 0.5, height: v === null ? 2 : 10 + (v / 3) * 50, borderRadius: R.bar, backgroundColor: v === null ? c['surface.2'] : levelColor(v) }} />;
            })}
          </View>
          <Axis labels={[F.hourLabel(0, true), F.hourLabel(6, false), F.hourLabel(12, true), F.hourLabel(18, false), F.hourLabel(24, false)]} />
          <Gap n={4} />
          <View style={{ flexDirection: 'row', gap: S[3] }}>
            {(['low', 'medium', 'high'] as const).map((k) => (
              <Card key={k} style={{ flex: 1 }}>
                <T role="label" color="text.mid">{t(`stresslevel.${k}`)}</T>
                <T role="stat" lines={1} fit>{F.durationShort(st.byLevel[k])}</T>
              </Card>
            ))}
          </View>
        </View>
      ) : <T role="body" color="text.mid">{t('stress.notenough')}</T>}
      <Gap n={3} />
      <T role="label" color="text.mid">{t('stress.caveat')}</T>
      <SectionLabel>{t('stress.breathe')}</SectionLabel>
      <T role="body" color="text.mid">{t('stress.breathe.body')}</T>
      <View style={{ height: SZ.breatheDisc + 100, justifyContent: 'flex-end', alignItems: 'center', marginTop: S[3] }}>
        <Animated.View accessibilityLiveRegion="polite" accessibilityLabel={running ? t(phase === 'in' ? 'stress.in' : 'stress.out') : undefined}
          style={[{ width: SZ.breatheDisc, height: SZ.breatheDisc, borderRadius: R.full, backgroundColor: withAlpha(c.sleep, 0.8) }, disc]} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: stroke.hairline, backgroundColor: c.line }} />
      </View>
      <Gap n={5} />
      {running ? (
        <View style={{ gap: S[3], alignItems: 'center' }}>
          <T role="heading" center>{t(phase === 'in' ? 'stress.in' : 'stress.out')}</T>
          <T role="label" color="text.mid">{F.duration(left / 60)}</T>
          <Button label={t('stress.stop')} onPress={() => void stop(false)} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : (
        <View style={{ gap: S[3] }}>
          <View style={{ flexDirection: 'row', gap: S[2], justifyContent: 'center' }}>
            {[1, 3, 5].map((m) => <Chip key={m} label={t('stress.length', { n: m })} selected={len === m} onPress={() => setLen(m)} />)}
          </View>
          <Button kind="primary" label={t('stress.start')} onPress={begin} />
          {saved ? <T role="label" color="text.mid" center>{saved}</T> : null}
        </View>
      )}
    </Screen>
  );
}
