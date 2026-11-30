// Move (SC-12): the month calendar with compact pillars and band underlines, this week's workouts,
// Training balance and the strength session.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { addDays, weekday } from '@nerve/engine';
import { layout as L, radius as R, size as SZ, space as S } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { todayStr } from '../../src/data/app';
import { useDays } from '../../src/data/hooks';
import { useUi } from '../../src/state/ui';
import { tap } from '../../src/haptics';
import { Button, Card, Screen, SectionLabel, T } from '../../src/components/ui';
import { Pillar, WorkoutRow } from '../../src/components/blocks';
import { Icon } from '../../src/components/Icon';
import { workoutDetails } from '../../src/features/workouts';

export default function Move() {
  const { c } = useTheme();
  const today = todayStr();
  const [month, setMonth] = useState(today.slice(0, 7));
  const first = `${month}-01`;
  const [yy, mm] = month.split('-').map(Number);
  const last = addDays(mm === 12 ? `${yy + 1}-01-01` : `${yy}-${String(mm + 1).padStart(2, '0')}-01`, -1);
  const { data: days } = useDays(addDays(first, -7), last < today ? last : today);
  const byDate = new Map((days ?? []).map((d) => [d.date, d]));
  const lead = weekday(first);
  const cells: (string | null)[] = [...Array(lead).fill(null)];
  for (let d = first; d <= last; d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const weekStart = addDays(today, -weekday(today));
  const weekWorkouts = (days ?? []).filter((d) => d.date >= weekStart).flatMap((d) => d.workouts.map((w) => ({ w, date: d.date }))).reverse();
  const latest = byDate.get(today) ?? (days ?? [])[(days ?? []).length - 1];
  const shift = (n: number) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    const next = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    if (next <= today.slice(0, 7)) setMonth(next);
  };
  return (
    <Screen header={<View style={{ height: L.todayHeader + S[2], justifyContent: 'center', paddingHorizontal: L.screenMargin }}><T role="title">{t('move.title')}</T></View>}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('detail.back')} onPress={() => shift(-1)} style={{ width: SZ.control, height: SZ.control, alignItems: 'center', justifyContent: 'center' }}><Icon name="back" color={c['text.mid']} /></Pressable>
          <T role="heading">{`${F.monthName(Number(month.slice(5)))} ${month.slice(0, 4)}`}</T>
          <Pressable accessibilityRole="button" accessibilityLabel={t('session.next')} onPress={() => shift(1)} style={{ width: SZ.control, height: SZ.control, alignItems: 'center', justifyContent: 'center', opacity: month >= today.slice(0, 7) ? 0.3 : 1 }}><Icon name="chevron" color={c['text.mid']} /></Pressable>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {[0, 1, 2, 3, 4, 5, 6].map((k) => <View key={k} style={{ flex: 1, alignItems: 'center' }}><T role="micro" color="text.low">{t(`fmt.letter.${k}`)}</T></View>)}
        </View>
        {Array.from({ length: cells.length / 7 }, (_, row) => (
          <View key={row} style={{ flexDirection: 'row' }}>
            {cells.slice(row * 7, row * 7 + 7).map((d, k) => {
              if (!d) return <View key={k} style={{ flex: 1, height: SZ.calendarCellH }} />;
              const x = byDate.get(d);
              const th = x?.three;
              const under = x?.readiness.band === 'high' ? c['ready.high'] : x?.readiness.band === 'low' ? c['ready.low'] : x?.readiness.band === 'steady' ? c['ready.steady'] : 'transparent';
              const future = d > today;
              return (
                <Pressable key={k} disabled={future || !x} accessibilityRole="button" accessibilityLabel={F.dayMonth(d)} onPress={() => { tap('selection'); useUi.getState().set({ date: d === today ? null : d }); router.navigate('/'); }}
                  style={{ flex: 1, height: SZ.calendarCellH, alignItems: 'center', justifyContent: 'center', gap: 2, opacity: future ? 0.3 : 1 }}>
                  <T role="label" color={d === today ? 'text.high' : 'text.mid'}>{String(Number(d.slice(8)))}</T>
                  <View style={{ flexDirection: 'row', gap: 2, height: SZ.pillarCellH / 1.6, alignItems: 'flex-end' }}>
                    {th && x?.state !== 'notworn' ? [th.burn / th.burnTarget, th.zone / th.zoneTarget, th.hours / th.hoursTarget].map((v, i) => <Pillar key={i} share={v} w={SZ.pillarStripW} h={SZ.pillarCellH / 1.6} />) : null}
                  </View>
                  <View style={{ width: 16, height: 2, borderRadius: R.full, backgroundColor: under }} />
                </Pressable>
              );
            })}
          </View>
        ))}
      </Card>
      <View style={{ flexDirection: 'row', gap: L.gridGap, marginTop: L.blockGap }}>
        <Button flex label={t('move.goals')} onPress={() => router.push('/move/goals')} />
        <Button flex label={t('move.load')} onPress={() => router.push('/move/load')} />
      </View>
      <SectionLabel>{t('move.thisweek')}</SectionLabel>
      <View style={{ gap: L.blockGap }}>
        {weekWorkouts.length === 0 ? <T role="body" color="text.low">{t('workout.none')}</T> : weekWorkouts.map(({ w, date }) => (
          <WorkoutRow key={w.id} type={w.type} details={`${F.relativeDay(date, today)} · ${workoutDetails(w)}`} load={w.load === null ? null : F.load(w.load)} waiting={w.waiting} onPress={() => router.push(`/move/workout/${encodeURIComponent(w.id)}?date=${date}` as never)} />
        ))}
      </View>
      <SectionLabel>{t('move.balance')}</SectionLabel>
      <Card onPress={() => router.push('/move/balance')} label={t('move.balance')}>
        <T role="body">{latest?.load.balanceClass ? t('move.balance.line', { x: t(`balance.${latest.load.balanceClass}`) }) : t('move.balance.need')}</T>
        <T role="label" color="text.mid">{t('move.balance.context')}</T>
      </Card>
      <SectionLabel>{t('move.strength')}</SectionLabel>
      <Card onPress={() => router.push('/move/session')} label={t('move.strength')} style={{ flexDirection: 'row', alignItems: 'center', gap: S[3] }}>
        <Icon name="strength" color={c['text.mid']} />
        <View style={{ flex: 1 }}><T role="body" color="text.mid">{t('move.strength.body')}</T></View>
        <Icon name="chevron" color={c['text.low']} size={18} />
      </Card>
    </Screen>
  );
}
