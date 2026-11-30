// Vitality Age (SC-09, FLOWS G3, SPEC 7.11): age and pace, each input with its years, and the caveat
// line, always visible. Hidden under 18; explains what is needed before 90 days of data.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { addDays } from '@nerve/engine';
import { getProfile, DEFAULT_PROFILE, type ProfileSettings } from '@nerve/store';
import { space as S } from '@nerve/tokens';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { getDb } from '../../src/data/app';
import { useDays, useSelectedDate } from '../../src/data/hooks';
import { Card, DetailHeader, Empty, Gap, Row, Screen, SectionLabel, T } from '../../src/components/ui';
import { Hero } from '../../src/components/detail';
import { vitalityView } from '../../src/features/vitality';

const yrs = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v * 10) / 10).toFixed(1)}`;

export default function Vitality() {
  const date = useSelectedDate();
  const [p, setP] = useState<ProfileSettings>(DEFAULT_PROFILE);
  useEffect(() => { void getDb().then(getProfile).then(setP); }, []);
  const { data: days } = useDays(addDays(date, -212), date);
  const header = <DetailHeader title={t('vitality.title')} subtitle={F.dateShort(date)} />;
  const caveat = <T role="label" color="text.low">{t('vitality.caveat')}</T>;
  if (!days) return <Screen header={header}><View /></Screen>;
  const v = vitalityView(days, date, p.birth, p.sex);
  if (v.state !== 'ready') {
    const body = v.state === 'noage' ? t('vitality.noage') : v.state === 'young' ? t('vitality.young') : t('vitality.needdays', { n: v.have, m: 90 });
    return (
      <Screen header={header}>
        <Empty title={t('vitality.title')} body={body} icon="pulse" action={v.state === 'noage' ? t('vitality.setage') : undefined} onPress={v.state === 'noage' ? () => router.push('/you/settings') : undefined} />
        <Gap n={3} />
        {caveat}
      </Screen>
    );
  }
  const diff = v.years - v.age;
  const value = (k: string, x: number) => (k === 'vo2' ? F.oneDecimal(x) : k === 'rhr' ? F.bpm(x) : F.duration(x));
  return (
    <Screen header={header}>
      <Hero value={F.oneDecimal(v.years)} color="text.high" chip={t('estimate')}
        line1={t(diff <= 0 ? 'vitality.younger' : 'vitality.older', { x: F.oneDecimal(Math.abs(diff)), age: v.age })}
        line2={v.pace === null ? t('vitality.pace.none') : t('vitality.pace', { x: yrs(v.pace) })} />
      <Gap n={3} />
      {caveat}
      <SectionLabel>{t('vitality.inputs')}</SectionLabel>
      <Card style={{ paddingVertical: S[1] }}>
        {v.parts.map((it, i) => (
          <Row key={it.key} title={t(`vitality.in.${it.key}`)} detail={t('vitality.ref', { x: value(it.key, it.value), ref: value(it.key, it.reference) })}
            value={t('vitality.years', { x: yrs(it.years * 0.5) })} last={i === v.parts.length - 1} />
        ))}
      </Card>
      <SectionLabel>{t('vitality.move')}</SectionLabel>
      <Card style={{ gap: S[2] }}>
        {v.parts.map((it) => <T key={it.key} role="body" color="text.mid">{t(`vitality.habit.${it.key}`)}</T>)}
      </Card>
      <Gap n={3} />
      <T role="micro" color="text.low">{t('vitality.sources')}</T>
      <Gap n={5} />
    </Screen>
  );
}
