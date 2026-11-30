// Today's goals (SC-14, image 06): three full pillars, Zone by hour, steps and distance, and the two
// actions: change targets (from tomorrow, EC-21) and pause today (FLOWS C3).
import { useState } from 'react';
import { View } from 'react-native';
import { addDays, minuteOfDay } from '@nerve/engine';
import { size as SZ, space as S } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { nowOffset, recomputeFrom, todayStr } from '../../src/data/app';
import { setTargets, togglePause, useDay, useSelectedDate } from '../../src/data/hooks';
import { Button, Card, DetailHeader, Field, Gap, Row, Screen, SectionLabel, T } from '../../src/components/ui';
import { Axis, HourlyBars } from '../../src/components/charts';
import { Pillar } from '../../src/components/blocks';
import { Pair, Stat } from '../../src/components/detail';

export default function Goals() {
  const { c } = useTheme();
  const date = useSelectedDate();
  const { data: s } = useDay(date);
  const [editing, setEditing] = useState(false);
  const [vals, setVals] = useState({ burn: '', zone: '', hours: '' });
  const header = <DetailHeader title={t('goals.title')} subtitle={F.dateShort(date)} />;
  if (!s) return <Screen header={header}><View /></Screen>;
  const th = s.three;
  const items = [
    { k: 'burn', v: th.burn, tg: th.burnTarget, unit: t('unit.kcal') },
    { k: 'zone', v: th.zone, tg: th.zoneTarget, unit: t('unit.min') },
    { k: 'hours', v: th.hours, tg: th.hoursTarget, unit: '' },
  ];
  const upTo = s.isToday ? Math.floor(minuteOfDay(Date.now(), nowOffset()) / 60) : 23;
  const paused = s.state === 'paused';
  const save = async () => {
    const n = (x: string, d: number) => (Number.isFinite(Number(x)) && Number(x) > 0 ? Number(x) : d);
    await setTargets(addDays(todayStr(), 1), { burn: n(vals.burn, th.burnTarget), zone: n(vals.zone, th.zoneTarget), hours: Math.min(24, n(vals.hours, th.hoursTarget)) });
    setEditing(false);
    await recomputeFrom(addDays(todayStr(), 1), { silent: true });
  };
  return (
    <Screen header={header}>
      <Gap n={4} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        {items.map((it) => (
          <View key={it.k} accessible accessibilityLabel={t('goals.pill.a11y', { goal: t(`goal.${it.k}`), value: it.v, target: it.tg, pct: Math.floor((it.v / it.tg) * 100) })} style={{ alignItems: 'center', gap: S[2], flex: 1 }}>
            <Pillar share={it.v / it.tg} w={SZ.pillarW * 1.6} h={SZ.pillarH * 1.8} paused={paused} />
            <T role="label" color="text.mid">{t(`goal.${it.k}`)}</T>
            <T role="display" lines={1} fit>{F.count(it.v)}</T>
            <T role="label" color="text.mid" center>{paused ? t('goal.paused') : it.unit ? t('goal.ofunit', { x: F.count(it.tg), unit: it.unit }) : t('goal.of', { x: it.tg })}</T>
          </View>
        ))}
      </View>
      <SectionLabel>{t('goals.zonebyhour')}</SectionLabel>
      <HourlyBars values={s.hourly.zone} color={c.zone} upToHour={upTo} label={t('goals.zonebyhour')} />
      <Axis labels={[F.hourLabel(0, true), F.hourLabel(6, false), F.hourLabel(12, true), F.hourLabel(18, false), F.hourLabel(24, false)]} />
      <Gap n={5} />
      <Pair>
        <Card style={{ flex: 1 }}><Stat label={t('goals.steps')} value={F.count(s.steps)} /></Card>
        <Card style={{ flex: 1 }}><Stat label={t('goals.distance')} value={F.km(s.metres)} /></Card>
      </Pair>
      <Gap n={3} />
      <Card style={{ paddingVertical: S[1] }}>
        <Row title={t('goals.brisk')} value={F.duration(s.brisk)} />
        <Row title={t('goals.sit')} value={F.duration(s.longestSit)} last />
      </Card>
      <Gap n={4} />
      {editing ? (
        <Card style={{ gap: S[3] }}>
          <T role="heading">{t('goals.targets.title')}</T>
          <T role="label" color="text.mid">{t('goals.targets.body')}</T>
          <Field label={`${t('goal.burn')}, ${t('unit.kcal')}`} keyboardType="number-pad" placeholder={String(th.burnTarget)} value={vals.burn} onChangeText={(v) => setVals({ ...vals, burn: v })} />
          <Field label={`${t('goal.zone')}, ${t('unit.min')}`} keyboardType="number-pad" placeholder={String(th.zoneTarget)} value={vals.zone} onChangeText={(v) => setVals({ ...vals, zone: v })} />
          <Field label={t('goal.hours')} keyboardType="number-pad" placeholder={String(th.hoursTarget)} value={vals.hours} onChangeText={(v) => setVals({ ...vals, hours: v })} />
          <Button kind="primary" label={t('goals.save')} onPress={() => void save()} />
        </Card>
      ) : (
        <Pair>
          <Button flex label={t('goals.change')} onPress={() => setEditing(true)} />
          {s.isToday ? <Button flex label={paused ? t('goals.resume') : t('goals.pause')} onPress={() => void togglePause(date, !paused).then(() => recomputeFrom(date, { silent: true }))} /> : null}
        </Pair>
      )}
    </Screen>
  );
}
