// Energy (SC-31, image 14): an estimate with no band and no colour of its own, the line from waking
// to the newest data, and the arithmetic that moved it. The honesty line is always on screen.
import { View } from 'react-native';
import { rhu } from '@nerve/engine';
import { space as S } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { useDay, useSelectedDate } from '../../src/data/hooks';
import { Card, DetailHeader, Gap, Row, Screen, SectionLabel, T } from '../../src/components/ui';
import { Axis, TimeLine } from '../../src/components/charts';
import { ExplainButton, Hero } from '../../src/components/detail';
import { minuteOfDay } from '@nerve/engine';

export default function Energy() {
  const { c } = useTheme();
  const date = useSelectedDate();
  const { data: s } = useDay(date);
  const header = <DetailHeader title={t('energy.label')} subtitle={F.dateShort(date)} />;
  if (!s) return <Screen header={header}><View /></Screen>;
  const e = s.energy;
  if (!e || !s.sleep) return <Screen header={header}><Gap n={5} /><T role="body" color="text.mid">{t('energy.nosleep')}</T></Screen>;
  const wake = minuteOfDay(s.sleep.end, s.sleep.off);
  const last = e.series[e.series.length - 1];
  const x1 = Math.max(wake + 16 * 60, 22 * 60);
  const marks = [
    ...s.workouts.map((w) => ({ from: minuteOfDay(w.start, w.off), to: minuteOfDay(w.end, w.off), color: c.load })),
    ...s.stress.windows.filter((w) => w[1] >= 2).map((w) => ({ from: w[0], to: w[0] + 5, color: c['text.mid'] })),
  ];
  return (
    <Screen header={header}>
      <Hero value={String(e.now)} chip={t('estimate')} line1={t('energy.asof', { time: F.clockMin(last[0]) })} line2={t('energy.started', { x: e.start })} />
      <Gap n={5} />
      <TimeLine points={e.series} x0={wake} x1={x1} height={160} yMin={0} yMax={100} area nowLabel={F.clockMin(last[0])} marks={marks} gridLabels={[0, 50, 100]} label={t('energy.asof', { time: F.clockMin(last[0]) })} />
      <Axis labels={[F.clockMin(wake), F.hourLabel(Math.ceil((wake + 4 * 60) / 60), false), F.hourLabel(Math.ceil((wake + 8 * 60) / 60), true), F.hourLabel(Math.ceil((wake + 12 * 60) / 60), false), F.hourLabel(Math.round(x1 / 60), true)]} />
      <View style={{ flexDirection: 'row', gap: S[4], marginTop: S[2], flexWrap: 'wrap' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S[1] }}><View style={{ width: S[2], height: S[2], borderRadius: S[1], backgroundColor: c.load }} /><T role="label" color="text.mid">{t('energy.mark.run')}</T></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S[1] }}><View style={{ width: S[2], height: S[2], borderRadius: S[1], backgroundColor: c['text.mid'] }} /><T role="label" color="text.mid">{t('energy.mark.stress')}</T></View>
      </View>
      <SectionLabel>{t('detail.whatmoved')}</SectionLabel>
      <Card style={{ paddingVertical: S[1] }}>
        <Row title={t('energy.start')} value={String(e.start)} />
        <Row title={t('energy.awake', { x: F.duration(e.awakeMin) })} value={F.signed1(e.parts.awake)} />
        <Row title={t('energy.activity', { x: F.load(s.load.value) })} value={F.signed1(e.parts.activity)} />
        <Row title={t('energy.stress', { x: rhu(e.stressMin) })} value={F.signed1(e.parts.stress)} last={e.parts.gain <= 0} />
        {e.parts.gain > 0 ? <Row title={t('energy.gain')} value={F.signed1(-e.parts.gain)} last /> : null}
      </Card>
      <Gap n={3} />
      <T role="label" color="text.mid">{t('energy.explain')}</T>
      <ExplainButton score="energy" />
    </Screen>
  );
}
