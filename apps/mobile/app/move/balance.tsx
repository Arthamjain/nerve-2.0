// Training balance (SC-18, SPEC 7.5): the 7-day against 28-day ratio, daily effort for 28 days, and the
// line that it predicts nothing.
import { View } from 'react-native';
import { addDays } from '@nerve/engine';
import { space as S } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { todayStr } from '../../src/data/app';
import { avg, useDays } from '../../src/data/hooks';
import { DetailHeader, Gap, Screen, SectionLabel, T } from '../../src/components/ui';
import { BaselineChart } from '../../src/components/charts';
import { Hero } from '../../src/components/detail';

export default function Balance() {
  const { c } = useTheme();
  const today = todayStr();
  const { data: days } = useDays(addDays(today, -27), today);
  const s = days?.[days.length - 1];
  const loads = (days ?? []).map((d) => (d.state === 'notworn' ? null : d.load.value));
  const usual = avg(loads);
  return (
    <Screen header={<DetailHeader title={t('move.balance')} />}>
      {s?.load.balance !== null && s?.load.balance !== undefined ? (
        <Hero value={s.load.balance.toFixed(2)} chip={s.load.balanceClass ? t(`balance.${s.load.balanceClass}`) : undefined} line1={t('move.balance.line', { x: s.load.balanceClass ? t(`balance.${s.load.balanceClass}`) : F.DASH })} />
      ) : <T role="body" color="text.mid">{t('move.balance.need')}</T>}
      <SectionLabel>{t('detail.last30')}</SectionLabel>
      <View><BaselineChart values={loads} usual={usual} color={c.load} label={t('move.balance')} /></View>
      <Gap n={4} />
      <T role="label" color="text.mid" style={{ marginTop: S[2] }}>{t('move.balance.context')}</T>
    </Screen>
  );
}
