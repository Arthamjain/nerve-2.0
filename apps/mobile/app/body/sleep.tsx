// Sleep detail (SC-05, image 04): score and its three parts, the night strip, stage totals, overnight
// heart rate, regularity and debt.
import { View } from 'react-native';
import { addDays, rhu } from '@nerve/engine';
import { layout as L, space as S } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { useDays, useSelectedDate } from '../../src/data/hooks';
import { Card, DetailHeader, Gap, Screen, SectionLabel, T } from '../../src/components/ui';
import { Bar, NightStrip, TimeLine } from '../../src/components/charts';
import { ExplainButton, Hero, Pair, Stat } from '../../src/components/detail';

export default function Sleep() {
  const { c } = useTheme();
  const date = useSelectedDate();
  const { data: days } = useDays(addDays(date, -1), date);
  const s = days?.find((d) => d.date === date);
  const sl = s?.sleep;
  const header = <DetailHeader title={t('sleep.title')} subtitle={t('sleep.nightof', { date: F.dayMonth(addDays(date, -1)) })} />;
  if (!s || !sl) return <Screen header={header}><Gap n={5} /><T role="body" color="text.mid">{t('sleep.none')}</T></Screen>;
  const parts = [
    { k: 'duration', v: sl.parts.duration, max: 50 },
    { k: 'consistency', v: sl.parts.consistency, max: 30 },
    { k: 'continuity', v: sl.parts.continuity, max: 20 },
  ];
  const stages = [
    { k: 'awake', v: sl.stages.awake, col: c['text.low'] },
    { k: 'light', v: sl.stages.light, col: c.sleep },
    { k: 'rem', v: sl.stages.rem, col: c.sleep },
    { k: 'deep', v: sl.stages.deep, col: c.sleep },
  ];
  const off = sl.off;
  return (
    <Screen header={header}>
      <Hero value={String(sl.score)} color="sleep" chip={t(`sleeplabel.${sl.label}`)} line1={t('sleep.asleep', { x: F.duration(sl.asleep) })} line2={t('sleep.needwas', { x: F.duration(sl.need) })} />
      <Gap n={5} />
      <View style={{ flexDirection: 'row', gap: S[4] }}>
        {parts.map((p) => (
          <View key={p.k} style={{ flex: 1, minWidth: 0, gap: S[1] }}>
            <T role="label" color="text.mid" lines={1}>{t(`sleep.${p.k}`)}</T>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: S[1] }}>
              <T role="stat">{String(rhu(p.v))}</T>
              <T role="label" color="text.mid">{t('goal.of', { x: p.max })}</T>
            </View>
            <Bar share={p.v / p.max} color={c.sleep} />
          </View>
        ))}
      </View>
      <SectionLabel>{t('sleep.thenight')}</SectionLabel>
      <NightStrip segments={sl.segments} label={t('sleep.strip.a11y', { from: F.clock(sl.start, off), to: F.clock(sl.end, off), deep: F.duration(sl.stages.deep), rem: F.duration(sl.stages.rem), light: F.duration(sl.stages.light), awake: F.duration(sl.stages.awake) })} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: S[1] }}>
        <T role="micro" color="text.low">{F.clock(sl.start, off)}</T>
        <T role="micro" color="text.low">{F.clock(sl.end, off)}</T>
      </View>
      <Gap n={4} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: S[3] }}>
        {stages.map((x) => (
          <View key={x.k} style={{ width: '50%', paddingRight: S[2] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S[1] }}>
              <View style={{ width: S[3], height: S[3], borderRadius: S[0], backgroundColor: x.col, opacity: x.k === 'light' ? 0.45 : x.k === 'rem' ? 0.7 : 1 }} />
              <T role="label" color="text.mid">{t(`sleep.${x.k}`)}</T>
            </View>
            <T role="heading">{F.duration(x.v)}</T>
          </View>
        ))}
      </View>
      {sl.hrSeries.length > 3 ? (
        <View>
          <SectionLabel right={sl.lowestHr ? <T role="label" color="text.mid">{t('sleep.lowest', { x: sl.lowestHr })}</T> : undefined}>{t('sleep.hrnight')}</SectionLabel>
          <TimeLine points={sl.hrSeries} x0={0} x1={Math.max(1, (sl.end - sl.start) / 60000)} height={110} color={c.sleep} label={t('sleep.hrnight')} />
        </View>
      ) : null}
      <Gap n={5} />
      <Pair>
        <Card style={{ flex: 1 }}><Stat label={t('sleep.regularity')} value={F.whole(s.sri)} unit={t('sleep.of100')} /></Card>
        <Card style={{ flex: 1 }}><Stat label={t('sleep.debt7')} value={F.durationShort(s.tonight.debt)} /></Card>
      </Pair>
      <Gap n={3} />
      <Card><Stat label={t('sleep.sleepinghr')} value={F.whole(sl.sleepingHr)} unit={t('unit.bpm')} /></Card>
      <View style={{ height: L.blockGap }} />
      <ExplainButton score="sleep" />
    </Screen>
  );
}
