// Load detail (SC-13, image 05): hero Load with band and target, heart rate through the day with the
// zone bands and workouts marked, minutes by zone, and the day's workouts.
import { View } from 'react-native';
import { router } from 'expo-router';
import { alpha, layout as L, space as S, withAlpha } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { useDay, useSelectedDate } from '../../src/data/hooks';
import { DetailHeader, Gap, Screen, SectionLabel, T } from '../../src/components/ui';
import { Axis, Bar, TimeLine } from '../../src/components/charts';
import { WorkoutRow } from '../../src/components/blocks';
import { ExplainButton, Hero } from '../../src/components/detail';
import { workoutDetails } from '../../src/features/workouts';
import { minuteOfDay } from '@nerve/engine';

export default function Load() {
  const { c } = useTheme();
  const date = useSelectedDate();
  const { data: s } = useDay(date);
  const header = <DetailHeader title={t('load.title')} subtitle={F.dateShort(date)} />;
  if (!s) return <Screen header={header}><View /></Screen>;
  const l = s.load;
  const tg = l.target;
  const where = !tg ? t('load.notarget') : l.value < tg.low ? t('load.roomformore') : l.value <= tg.high ? t('load.inrange') : t('load.pastrange');
  const rest = s.rest ?? 60;
  const zoneHr = (f: number) => rest + f * (s.hrMax - rest);
  const bands = [0.5, 0.6, 0.7, 0.8, 0.9].map((f, i) => ({ from: zoneHr(f), to: zoneHr(i === 4 ? 1 : f + 0.1), color: withAlpha(c.load, alpha.zoneBand[i]) }));
  const marks = s.workouts.map((w) => ({ from: minuteOfDay(w.start, w.off), to: minuteOfDay(w.end, w.off), color: c.load }));
  const awakeStart = s.sleep ? minuteOfDay(s.sleep.end, s.sleep.off) : 360;
  const x0 = Math.min(6 * 60, Math.floor(Math.min(awakeStart, ...marks.map((m) => m.from)) / 60) * 60);
  const maxZ = Math.max(1, ...l.zoneMin);
  const lastMin = s.hrSeries[s.hrSeries.length - 1]?.[0] ?? null;
  return (
    <Screen header={header}>
      <Hero value={F.load(s.state === 'notworn' ? null : l.value)} color="load" chip={t(`loadband.${l.band}`)} line1={F.target(tg) || undefined} line2={where} />
      <SectionLabel>{t('load.hrtoday')}</SectionLabel>
      {s.hrSeries.length ? (
        <View>
          <TimeLine points={s.hrSeries} x0={x0} x1={Math.max(22 * 60, x0 + 16 * 60)} height={200} bands={bands} marks={marks} yMin={Math.min(rest - 5, ...s.hrSeries.map((p) => p[1]))} yMax={s.hrMax}
            nowLabel={s.isToday && lastMin !== null ? F.clockMin(lastMin) : undefined} label={t('load.chart.a11y', { time: lastMin !== null ? F.clockMin(lastMin) : F.DASH, max: Math.round(Math.max(...s.hrSeries.map((p) => p[1]))) })} />
          <Axis labels={[0, 4, 8, 12, 16].map((h, i) => F.hourLabel(x0 / 60 + h, i === 0 || (x0 / 60 + h) % 12 === 2))} />
        </View>
      ) : <T role="body" color="text.mid">{t('state.notworn')}</T>}
      <SectionLabel>{t('load.byzone')}</SectionLabel>
      <View style={{ gap: S[3] }}>
        {l.zoneMin.map((m, i) => (
          <View key={i} accessible accessibilityLabel={`${t('load.zone', { n: i + 1 })}, ${F.duration(m)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: S[3] }}>
            <View style={{ width: S[6] }}><T role="label">{t('load.zone', { n: i + 1 })}</T></View>
            <View style={{ flex: 1 }}><Bar share={m / maxZ} color={withAlpha(c.load, alpha.zoneRamp[i])} /></View>
            <View style={{ width: S[7] + S[3] }}><T role="label" right>{F.duration(m)}</T></View>
          </View>
        ))}
      </View>
      {l.addon > 0 ? <T role="label" color="text.mid" style={{ marginTop: S[2] }}>{t('load.addon', { x: F.oneDecimal(l.addon) })}</T> : null}
      {s.workouts.length ? <SectionLabel>{t('today.workouts')}</SectionLabel> : null}
      <View style={{ gap: L.blockGap }}>
        {s.workouts.map((w) => (
          <WorkoutRow key={w.id} type={w.type} details={workoutDetails(w)} load={w.load === null ? null : F.load(w.load)} waiting={w.waiting} onPress={() => router.push(`/move/workout/${encodeURIComponent(w.id)}?date=${s.date}` as never)} />
        ))}
      </View>
      <Gap n={2} />
      <ExplainButton score="load" />
    </Screen>
  );
}
