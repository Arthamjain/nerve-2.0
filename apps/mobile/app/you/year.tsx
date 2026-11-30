// Year ribbon and month recap (SC-27, image 13): one column a day, Load above the horizon, sleep below,
// the Readiness band on the line. Days with no data stay blank.
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { G, Line, Rect } from 'react-native-svg';
import { addDays, rhu } from '@nerve/engine';
import { space as S, stroke } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { todayStr } from '../../src/data/app';
import { avg, useDays } from '../../src/data/hooks';
import { Card, Chip, DetailHeader, Row, Screen, SectionLabel } from '../../src/components/ui';
import { Sized } from '../../src/components/charts';

export default function Year() {
  const { c } = useTheme();
  const today = todayStr();
  const [scale, setScale] = useState<'year' | 'month'>('year');
  const from = scale === 'year' ? addDays(today, -364) : addDays(today, -29);
  const { data: days } = useDays(from, today);
  const byDate = new Map((days ?? []).map((d) => [d.date, d]));
  const n = scale === 'year' ? 365 : 30;
  const H = scale === 'year' ? 150 : 190;
  const hy = H * 0.5;
  const month = today.slice(0, 7);
  const prevMonth = (() => { const [y, m] = month.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; })();
  const recap = (days ?? []).filter((d) => d.date.startsWith(scale === 'year' ? prevMonth : month));
  return (
    <Screen header={<DetailHeader title={t('year.title')} subtitle={today.slice(0, 4)} />}>
      <View style={{ flexDirection: 'row', gap: S[2], marginVertical: S[3] }}>
        <Chip label={t('year.title')} selected={scale === 'year'} onPress={() => setScale('year')} />
        <Chip label={t('year.month')} selected={scale === 'month'} onPress={() => setScale('month')} />
      </View>
      <Sized height={H} label={t('year.a11y', { year: today.slice(0, 4) })}>
        {(w) => (
          <Svg width={w} height={H}>
            {Array.from({ length: n }, (_, i) => {
              const d = byDate.get(addDays(today, i - n + 1));
              if (!d) return null;
              const x = (i / n) * w;
              const cw = Math.max(1, w / n - (scale === 'year' ? 0.4 : 2));
              const lh = d.state === 'notworn' ? 0 : (d.load.value / 21) * (hy - 4);
              const sh = d.sleep ? Math.min(1, d.sleep.perf) * (H - hy - 4) : 0;
              const band = d.readiness.band === 'high' ? c['ready.high'] : d.readiness.band === 'low' ? c['ready.low'] : d.readiness.band ? c['ready.steady'] : null;
              return (
                <G key={i}>
                  {lh > 0 ? <Rect x={x} y={hy - lh - 1.5} width={cw} height={lh} fill={c.load} opacity={0.85} /> : null}
                  {sh > 0 ? <Rect x={x} y={hy + 1.5} width={cw} height={sh} fill={c.sleep} opacity={0.7} /> : null}
                  {band ? <Rect x={x} y={hy - 1.2} width={cw} height={2.4} fill={band} /> : null}
                </G>
              );
            })}
            <Line x1={0} x2={w} y1={hy} y2={hy} stroke={c.line} strokeWidth={stroke.hairline} />
          </Svg>
        )}
      </Sized>
      <SectionLabel>{t('year.recap', { month: F.monthName(Number((scale === 'year' ? prevMonth : month).slice(5))) })}</SectionLabel>
      <Card style={{ paddingVertical: S[1] }}>
        <Row title={t('year.days')} value={String(recap.filter((d) => d.state !== 'notworn').length)} />
        <Row title={t('year.avgready')} value={F.whole(avg(recap.map((d) => d.readiness.value)))} />
        <Row title={t('year.avgload')} value={F.load(avg(recap.map((d) => (d.state === 'notworn' ? null : d.load.value))))} />
        <Row title={t('year.avgsleep')} value={F.duration(avg(recap.map((d) => d.sleep?.asleep ?? null)))} last />
      </Card>
      <View style={{ height: rhu(S[4]) }} />
    </Screen>
  );
}
