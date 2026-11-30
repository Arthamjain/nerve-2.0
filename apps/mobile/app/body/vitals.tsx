// Vitals (SC-06, SPEC 7.9): five overnight signals, each a dot on its usual range (median ± 2 spreads),
// outliers first. Two outliers on one night raise a notice, which names no illness and ends with the care line.
import { View } from 'react-native';
import { addDays } from '@nerve/engine';
import { radius as R, space as S, stroke } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { useDays, useSelectedDate } from '../../src/data/hooks';
import { Card, DetailHeader, Gap, Screen, SectionLabel, T } from '../../src/components/ui';
import { BaselineChart } from '../../src/components/charts';

export default function Vitals() {
  const { c } = useTheme();
  const date = useSelectedDate();
  const { data: days } = useDays(addDays(date, -30), date);
  const s = days?.find((d) => d.date === date);
  const header = <DetailHeader title={t('vitals.title')} subtitle={F.dateShort(date)} />;
  if (!s) return <Screen header={header}><View /></Screen>;
  const B = s.baselines;
  const sig = [
    { k: 'rhr', name: t('tile.rhr'), v: s.nightly.rhr, b: B.rhr, fmt: F.bpm, ln: false, lowerBetter: true },
    { k: 'hrv', name: t('tile.hrv'), v: s.nightly.hrv, b: B.hrv, fmt: F.ms, ln: true, lowerBetter: false },
    { k: 'rr', name: t('tile.rr'), v: s.nightly.rr, b: B.rr, fmt: F.breaths, ln: false, lowerBetter: true },
    { k: 'temp', name: t('tile.temp'), v: s.nightly.temp, b: B.temp, fmt: F.tempDev, ln: false, lowerBetter: false },
    { k: 'spo2', name: t('tile.spo2'), v: s.nightly.spo2, b: B.spo2, fmt: (x: number | null) => (x === null ? F.DASH : `${F.whole(x)}%`), ln: false, lowerBetter: false },
  ].map((x) => {
    const val = x.v === null ? null : x.ln ? Math.log(x.v) : x.v;
    const lo = x.b ? x.b.median - 2 * Math.max(x.b.spread, 1e-9) : null;
    const hi = x.b ? x.b.median + 2 * Math.max(x.b.spread, 1e-9) : null;
    const out = val !== null && lo !== null && hi !== null && (val < lo || val > hi);
    const show = (y: number) => (x.ln ? Math.exp(y) : y);
    return { ...x, val, lo, hi, out, show };
  });
  const outs = sig.filter((x) => x.out).length;
  const sorted = [...sig].sort((a, b) => Number(b.out) - Number(a.out));
  return (
    <Screen header={header}>
      {outs >= 2 ? (
        <Card style={{ borderLeftWidth: 2, borderLeftColor: c['text.mid'], gap: S[2], marginTop: S[2] }}>
          <T role="heading">{t('vitals.notice.title')}</T>
          <T role="body">{t('vitals.notice.body')}</T>
          <T role="label" color="text.mid">{t('safety.care')}</T>
        </Card>
      ) : null}
      {sorted.map((x) => {
        const series = (days ?? []).map((d) => (x.k === 'rhr' ? d.nightly.rhr : x.k === 'hrv' ? d.nightly.hrv : x.k === 'rr' ? d.nightly.rr : x.k === 'temp' ? d.nightly.temp : d.nightly.spo2));
        const pos = x.val === null || x.lo === null || x.hi === null ? null : Math.max(0, Math.min(1, (x.val - (x.lo - (x.hi - x.lo) * 0.25)) / ((x.hi - x.lo) * 1.5)));
        return (
          <View key={x.k}>
            <SectionLabel right={<T role="heading">{x.fmt(x.v)}</T>}>{x.name}</SectionLabel>
            <View accessible accessibilityLabel={`${x.name} ${x.fmt(x.v)}. ${x.out ? t('vitals.outside') : t('vitals.inrange')}`} style={{ height: S[5], justifyContent: 'center' }}>
              <View style={{ height: 6, borderRadius: R.full, backgroundColor: c['surface.2'] }} />
              <View style={{ position: 'absolute', left: '16.7%', right: '16.7%', height: 6, borderRadius: R.full, backgroundColor: c['text.low'], opacity: 0.5 }} />
              {pos !== null ? <View style={{ position: 'absolute', left: `${pos * 100}%`, marginLeft: -7, width: 14, height: 14, borderRadius: R.full, backgroundColor: x.out ? c['text.high'] : c.sleep, borderWidth: stroke.focusRing, borderColor: c.ground }} /> : null}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: S[2] }}>
              <T role="label" color="text.mid">{x.v === null ? t('vitals.none') : x.out ? t('vitals.outside') : t('vitals.inrange')}</T>
              {x.lo !== null && x.hi !== null ? <T role="label" color="text.low" right>{t('vitals.range', { lo: x.fmt(x.show(x.lo)), hi: x.fmt(x.show(x.hi)) })}</T> : null}
            </View>
            <Gap n={2} />
            <BaselineChart values={series} usual={x.b ? x.show(x.b.median) : null} color={c.sleep} height={70} lowerBetter={x.lowerBetter} label={x.name} />
          </View>
        );
      })}
      <Gap n={4} />
      <T role="label" color="text.low">{t('vitals.spo2.note')}</T>
    </Screen>
  );
}
