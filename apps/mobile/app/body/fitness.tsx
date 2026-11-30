// Cardio fitness (SC-08, SPEC 7.10): Google's VO2 max, else the estimate from maximum and resting heart
// rate, labelled as an estimate. No percentile without the published table (T-019).
import { View } from 'react-native';
import { addDays, vo2Fallback, rhu1 } from '@nerve/engine';
import { space as S } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { useSeries, useDay, useSelectedDate } from '../../src/data/hooks';
import { DetailHeader, Gap, Screen, SectionLabel, T } from '../../src/components/ui';
import { BaselineChart } from '../../src/components/charts';
import { Hero } from '../../src/components/detail';

export default function Fitness() {
  const { c } = useTheme();
  const date = useSelectedDate();
  const { data: s } = useDay(date);
  const { data: pts } = useSeries('vo2', addDays(date, -365), date);
  const header = <DetailHeader title={t('fitness.title')} subtitle={F.dateShort(date)} />;
  if (!s) return <Screen header={header}><View /></Screen>;
  const vals = (pts ?? []).filter((p) => p.value !== null);
  const latest = vals.length ? vals[vals.length - 1].value : null;
  const est = latest === null && s.baselines.rhr ? rhu1(vo2Fallback(s.hrMax, s.baselines.rhr.median)) : null;
  // monthly means for the 12-month trend
  const months = new Map<string, number[]>();
  for (const p of vals) (months.get(p.date.slice(0, 7)) ?? months.set(p.date.slice(0, 7), []).get(p.date.slice(0, 7))!).push(p.value as number);
  const series = [...months.values()].map((v) => v.reduce((a, b) => a + b, 0) / v.length);
  const usual = series.length ? series.reduce((a, b) => a + b, 0) / series.length : null;
  return (
    <Screen header={header}>
      <Hero value={F.oneDecimal(latest ?? est)} color="load" chip={latest === null ? t('estimate') : undefined} line1={t('fitness.vo2')} line2={latest === null ? t('fitness.fallback') : t('fitness.unit')} />
      {latest === null && est === null ? <T role="body" color="text.mid">{t('fitness.none')}</T> : null}
      {series.length > 1 ? (
        <View>
          <SectionLabel>{t('fitness.trend')}</SectionLabel>
          <BaselineChart values={series} usual={usual} color={c.load} label={t('fitness.trend')} />
        </View>
      ) : null}
      <Gap n={4} />
      <T role="label" color="text.low" style={{ marginTop: S[2] }}>{t('safety.wellness')}</T>
    </Screen>
  );
}
