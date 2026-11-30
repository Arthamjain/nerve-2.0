// Workout detail (SC-15): headline stats, Load, time in zones, effort for strength, delete from Nerve.
import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { alpha, space as S, withAlpha } from '@nerve/tokens';
import { useTheme } from '../../../src/theme';
import { t } from '../../../src/i18n';
import * as F from '../../../src/format';
import { getDb, recomputeFrom } from '../../../src/data/app';
import { useDay } from '../../../src/data/hooks';
import { Button, Card, Chip, DetailHeader, Gap, Row, Screen, SectionLabel, T } from '../../../src/components/ui';
import { Bar } from '../../../src/components/charts';
import { Hero } from '../../../src/components/detail';

export default function Workout() {
  const { c } = useTheme();
  const { id, date } = useLocalSearchParams<{ id: string; date: string }>();
  const { data: s } = useDay(date ?? '');
  const [confirm, setConfirm] = useState(false);
  const w = s?.workouts.find((x) => x.id === id);
  const header = <DetailHeader title={w ? t(`workout.${w.type}`) : ''} subtitle={date ? F.dateShort(date) : undefined} />;
  if (!s || !w) return <Screen header={header}><View /></Screen>;
  const setEffort = async (e: number) => {
    await (await getDb()).run('UPDATE workout SET effort = ? WHERE id = ?', [e, w.id]);
    await recomputeFrom(s.date, { silent: true });
  };
  const remove = async () => {
    await (await getDb()).run('UPDATE workout SET deleted_utc = ? WHERE id = ?', [Date.now(), w.id]);
    await recomputeFrom(s.date, { silent: true });
    router.back();
  };
  const maxZ = Math.max(1, ...w.zones);
  return (
    <Screen header={header}>
      <Hero value={w.waiting ? F.DASH : F.load(w.load)} color="load" chip={t('load.loadlabel')} line1={`${F.clock(w.start, w.off)} · ${F.duration(w.minutes)}`} line2={w.waiting ? t('load.waiting') : undefined} />
      <Gap n={4} />
      <Card style={{ paddingVertical: S[1] }}>
        {w.metres ? <Row title={t('goals.distance')} value={F.km(w.metres)} /> : null}
        <Row title={t('workout.avg')} value={F.bpm(w.avgHr)} />
        <Row title={t('workout.max')} value={F.bpm(w.maxHr)} last={!w.kcal} />
        {w.kcal ? <Row title={t('tile.kcal')} value={F.kcal(w.kcal)} last /> : null}
      </Card>
      {!w.waiting ? (
        <View>
          <SectionLabel>{t('workout.zones')}</SectionLabel>
          <View style={{ gap: S[3] }}>
            {w.zones.map((m, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: S[3] }}>
                <View style={{ width: S[6] }}><T role="label">{t('load.zone', { n: i + 1 })}</T></View>
                <View style={{ flex: 1 }}><Bar share={m / maxZ} color={withAlpha(c.load, alpha.zoneRamp[i])} /></View>
                <View style={{ width: S[7] + S[3] }}><T role="label" right>{F.duration(m)}</T></View>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {w.type === 'strength' ? (
        <View>
          <SectionLabel>{t('workout.effort')}</SectionLabel>
          <T role="label" color="text.mid">{t('workout.effort.body')}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S[2], marginTop: S[2] }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((e) => <Chip key={e} label={String(e)} selected={w.effort === e} onPress={() => void setEffort(e)} />)}
          </View>
        </View>
      ) : null}
      <Gap n={6} />
      {confirm ? (
        <Card style={{ gap: S[3] }}>
          <T role="body">{t('workout.delete.body')}</T>
          <View style={{ flexDirection: 'row', gap: S[3] }}>
            <Button flex label={t('settings.cancel')} onPress={() => setConfirm(false)} />
            <Button flex kind="primary" label={t('workout.delete')} onPress={() => void remove()} />
          </View>
        </Card>
      ) : <Button kind="text" label={t('workout.delete')} onPress={() => setConfirm(true)} />}
    </Screen>
  );
}
