// The Explain sheet (C-19, FLOWS B6): score and band, inputs with today and usual, the rule in words,
// the accuracy line, sources, engine version and data time. Ends with the wellness line (VO-08).
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ENGINE_VERSION, rhu } from '@nerve/engine';
import { space as S } from '@nerve/tokens';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { nowOffset } from '../../src/data/app';
import { useDay, useSelectedDate } from '../../src/data/hooks';
import { Card, DetailHeader, Gap, Row, Screen, SectionLabel, T } from '../../src/components/ui';

export default function Explain() {
  const { score } = useLocalSearchParams<{ score: 'readiness' | 'load' | 'sleep' | 'energy' }>();
  const date = useSelectedDate();
  const { data: s } = useDay(date);
  const key = score ?? 'readiness';
  const rows: { name: string; today: string; usual: string }[] = [];
  if (s && key === 'readiness') {
    const B = s.baselines;
    rows.push({ name: t('ready.contrib.hrv'), today: F.ms(s.nightly.hrv), usual: B.hrv ? F.ms(Math.exp(B.hrv.median)) : F.DASH });
    rows.push({ name: t('ready.contrib.rhr'), today: F.bpm(s.nightly.rhr), usual: B.rhr ? F.bpm(B.rhr.median) : F.DASH });
    rows.push({ name: t('ready.contrib.sleep'), today: s.sleep ? F.pct(s.sleep.perf * 100) : F.DASH, usual: F.pct(85) });
    rows.push({ name: t('ready.contrib.rr'), today: F.breaths(s.nightly.rr), usual: B.rr ? F.breaths(B.rr.median) : F.DASH });
    rows.push({ name: t('ready.contrib.temp'), today: F.tempDev(s.nightly.temp), usual: F.tempDev(0) });
  } else if (s && key === 'load') {
    rows.push({ name: t('load.title'), today: F.load(s.load.value), usual: F.target(s.load.target) || F.DASH });
    s.load.zoneMin.forEach((m, i) => rows.push({ name: t('load.zone', { n: i + 1 }), today: F.duration(m), usual: F.DASH }));
  } else if (s && key === 'sleep' && s.sleep) {
    rows.push({ name: t('sleep.duration'), today: String(rhu(s.sleep.parts.duration)), usual: '50' });
    rows.push({ name: t('sleep.consistency'), today: String(rhu(s.sleep.parts.consistency)), usual: '30' });
    rows.push({ name: t('sleep.continuity'), today: String(rhu(s.sleep.parts.continuity)), usual: '20' });
  } else if (s && key === 'energy' && s.energy) {
    rows.push({ name: t('energy.start'), today: String(s.energy.start), usual: F.DASH });
    rows.push({ name: t('energy.awake', { x: F.duration(s.energy.awakeMin) }), today: F.signed1(s.energy.parts.awake), usual: F.DASH });
    rows.push({ name: t('energy.activity', { x: F.load(s.load.value) }), today: F.signed1(s.energy.parts.activity), usual: F.DASH });
  }
  return (
    <Screen header={<DetailHeader title={t('explain.title')} />} tabs={false}>
      {rows.length ? (
        <View>
          <SectionLabel>{t('explain.inputs')}</SectionLabel>
          <Card style={{ paddingVertical: S[1] }}>
            {rows.map((r, i) => <Row key={i} title={r.name} detail={r.usual !== F.DASH ? `${t('explain.usual')}: ${r.usual}` : undefined} value={r.today} last={i === rows.length - 1} />)}
          </Card>
        </View>
      ) : null}
      <SectionLabel>{t('explain.formula')}</SectionLabel>
      <T role="body">{t(`explain.${key}.formula`)}</T>
      <Gap n={3} />
      <T role="body" color="text.mid">{t(`explain.${key}.accuracy`)}</T>
      <SectionLabel>{t('explain.sources')}</SectionLabel>
      <T role="label" color="text.mid">{t(`explain.${key}.sources`)}</T>
      <Gap n={4} />
      <T role="micro" color="text.low">{t('explain.engine', { v: ENGINE_VERSION, time: F.clock(s?.newest ?? null, nowOffset()) })}</T>
      <Gap n={3} />
      <T role="label" color="text.mid">{t('safety.wellness')}</T>
    </Screen>
  );
}
