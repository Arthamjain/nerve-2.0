// Readiness detail (SC-04, image 03 and 11): score and band, guidance, morning feel, what was
// different, what moved it, 30 days against the usual, and the Explain sheet.
import { View } from 'react-native';
import { router } from 'expo-router';
import { addDays, guidance, rhu } from '@nerve/engine';
import { space as S } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { todayStr } from '../../src/data/app';
import { setMorningFeel, useDays, useMorningFeel, useSelectedDate } from '../../src/data/hooks';
import { useUi } from '../../src/state/ui';
import { Card, Chip, DetailHeader, Divider, Gap, Row, Screen, SectionLabel, T } from '../../src/components/ui';
import { ContributorRow } from '../../src/components/blocks';
import { BaselineChart } from '../../src/components/charts';
import { ExplainButton, Hero } from '../../src/components/detail';

export default function Readiness() {
  const { c } = useTheme();
  const date = useSelectedDate();
  const { data: days } = useDays(addDays(date, -30), date);
  const { data: feel } = useMorningFeel(date);
  const quiet = useUi((s) => s.quiet);
  const s = days?.find((d) => d.date === date);
  if (!s) return <Screen header={<DetailHeader title={t('ready.title')} subtitle={F.dateShort(date)} />}><View /></Screen>;
  const prev = days?.find((d) => d.date === addDays(date, -1)) ?? null;
  const r = s.readiness;
  const band = r.band;
  const color = band === 'high' ? 'ready.high' : band === 'low' ? 'ready.low' : 'ready.steady';
  const guide = guidance(s, { quiet, bigDay: false, travel: false, lowYesterday: prev?.readiness.band === 'low' && band === 'low', bedtime: F.clockMin(s.tonight.bedMin) });
  const guideText = t(guide.key, guide.values as Record<string, string | number>);
  const [g1, ...rest] = guideText.split('. ');
  const B = s.baselines;
  const n = s.nightly;
  const usualPerf = (() => {
    const v = (days ?? []).filter((d) => d.date < date && d.sleep).map((d) => d.sleep!.perf);
    return v.length ? rhu((v.reduce((a, b) => a + b, 0) / v.length) * 100) : null;
  })();
  const contrib = [
    { key: 'hrv', value: F.ms(n.hrv), usual: B.hrv ? F.ms(Math.exp(B.hrv.median)) : F.DASH, z: r.terms.hrv },
    { key: 'rhr', value: F.bpm(n.rhr), usual: B.rhr ? F.bpm(B.rhr.median) : F.DASH, z: r.terms.rhr },
    { key: 'sleep', value: s.sleep ? F.pct(s.sleep.perf * 100) : F.DASH, usual: usualPerf === null ? F.DASH : F.pct(usualPerf), z: r.terms.sleep },
    { key: 'rr', value: F.breaths(n.rr), usual: B.rr ? F.breaths(B.rr.median) : F.DASH, z: r.terms.rr },
    { key: 'temp', value: F.tempDev(n.temp), usual: F.tempDev(0), z: r.terms.temp },
  ];
  // What was different (F-05): stored facts against the user's own reference, at most three, no causes
  const diffs: { fact: string; ref: string; route: string }[] = [];
  if (band === 'low' || band === 'steady') {
    if (s.sleep && s.sleep.perf < 0.85) diffs.push({ fact: t('diff.short', { x: F.duration(s.sleep.asleep) }), ref: t('diff.short.ref', { x: F.duration(s.sleep.need) }), route: '/body/sleep' });
    const onsets = (days ?? []).filter((d) => d.date < date && d.sleep).map((d) => d.sleep!.onsetMin);
    if (s.sleep && onsets.length >= 5) {
      const med = [...onsets].sort((a, b) => a - b)[Math.floor(onsets.length / 2)];
      if (s.sleep.onsetMin - med >= 45) diffs.push({ fact: t('diff.bedtime', { x: F.clockMin(s.sleep.onsetMin) }), ref: t('diff.bedtime.ref', { x: F.clockMin(med) }), route: '/body/sleep' });
    }
    if (prev && prev.load.target && prev.load.value > prev.load.target.high) diffs.push({ fact: t('diff.load', { x: F.load(prev.load.value) }), ref: t('diff.load.ref', { low: prev.load.target.low, high: prev.load.target.high }), route: '/move/load' });
  }
  const chart = (days ?? []).map((d) => d.readiness.value);
  const usualReady = (() => { const v = chart.slice(0, -1).filter((x): x is number => x !== null); return v.length ? rhu(v.reduce((a, b) => a + b, 0) / v.length) : null; })();
  return (
    <Screen header={<DetailHeader title={t('ready.title')} subtitle={F.dateShort(date)} />}>
      <Hero value={quiet ? F.DASH : r.value === null ? F.DASH : String(r.value)} color={color} chip={band ? t(`band.${band === 'high' ? 'High' : band === 'low' ? 'Low' : 'Steady'}`) : undefined} dot={band ? color : undefined}
        line1={r.value === null ? t(r.reason === 'calibrating' ? 'state.calibrating' : r.reason === 'no_sleep' ? 'guide.nosleep' : 'state.nodata', { n: r.nights }) : `${g1}${rest.length ? '.' : ''}`}
        line2={r.value === null ? undefined : rest.join('. ')} />
      {r.confidence === 'provisional' && r.value !== null ? <T role="label" color="text.low">{t('state.provisional')}</T> : null}
      {date === todayStr() ? (
        <View>
          <SectionLabel>{t('ready.feel')}</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S[2] }}>
            {[1, 2, 3, 4, 5].map((k) => <Chip key={k} label={t(`ready.feel.${k}`)} selected={feel === k} onPress={() => void setMorningFeel(date, k)} />)}
          </View>
        </View>
      ) : null}
      {band === 'low' || band === 'steady' ? (
        <View>
          <SectionLabel>{t('diff.title')}</SectionLabel>
          <Card style={{ paddingVertical: S[1] }}>
            {diffs.length === 0 ? <Row title={t('diff.none')} last /> : diffs.slice(0, 3).map((d, i, a) => <Row key={i} title={d.fact} detail={d.ref} onPress={() => router.push(d.route as never)} last={i === a.length - 1} />)}
          </Card>
        </View>
      ) : null}
      <SectionLabel right={<View style={{ flexDirection: 'row', gap: S[6] }}><T role="micro" color="text.low">{t('detail.lower')}</T><T role="micro" color="text.low">{t('detail.higher')}</T></View>}>{t('detail.whatmoved')}</SectionLabel>
      {contrib.map((x) => (
        <ContributorRow key={x.key} name={t(`ready.contrib.${x.key}`)} value={x.value} usual={x.value === F.DASH ? t('ready.notrecorded') : t('usual', { x: x.usual })} z={x.z} raises={(x.z ?? 0) >= 0} />
      ))}
      <SectionLabel>{t('detail.last30')}</SectionLabel>
      <BaselineChart values={chart} usual={usualReady} color={c['ready.high']} label={t('ready.chart.a11y', { v: r.value ?? F.DASH, u: usualReady ?? F.DASH })} />
      {usualReady === null ? null : <T role="label" color="text.mid" right>{t('detail.lineusual', { x: usualReady })}</T>}
      <Gap n={2} />
      <Divider />
      <ExplainButton score="readiness" />
    </Screen>
  );
}
