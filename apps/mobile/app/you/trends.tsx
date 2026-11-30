// Trends (SC-21, SPEC 7.13): the recent mean against the longer one, steady within 3%.
import { View } from 'react-native';
import { addDays, daysBetween, trend, TREND, type DaySummary } from '@nerve/engine';
import { space as S } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { todayStr } from '../../src/data/app';
import { avg, useDays } from '../../src/data/hooks';
import { Card, DetailHeader, Screen, T } from '../../src/components/ui';
import { Icon } from '../../src/components/Icon';

const METRICS: { k: string; name: string; get: (d: DaySummary) => number | null; fmt: (v: number) => string }[] = [
  { k: 'readiness', name: 'ready.title', get: (d) => d.readiness.value, fmt: (v) => F.whole(v) },
  { k: 'hrv', name: 'tile.hrv', get: (d) => d.nightly.hrv, fmt: (v) => F.ms(v) },
  { k: 'rhr', name: 'tile.rhr', get: (d) => d.nightly.rhr, fmt: (v) => F.bpm(v) },
  { k: 'asleep', name: 'sleep.title', get: (d) => d.sleep?.asleep ?? null, fmt: (v) => F.duration(v) },
  { k: 'load', name: 'load.title', get: (d) => (d.state === 'notworn' ? null : d.load.value), fmt: (v) => F.load(v) },
  { k: 'steps', name: 'tile.steps', get: (d) => (d.state === 'notworn' ? null : d.steps), fmt: (v) => F.count(v) },
  { k: 'zone', name: 'goal.zone', get: (d) => (d.state === 'notworn' ? null : d.three.zone), fmt: (v) => F.duration(v) },
  { k: 'burn', name: 'goal.burn', get: (d) => (d.state === 'notworn' ? null : d.three.burn), fmt: (v) => F.kcal(v) },
];

export default function Trends() {
  const { c } = useTheme();
  const today = todayStr();
  const { data: days } = useDays(addDays(today, -365), today);
  const span = days?.length ? daysBetween(days[0].date, today) + 1 : 0;
  const long = span >= TREND.minHistory ? TREND.long : TREND.shortLong;
  const recent = span >= TREND.minHistory ? TREND.recent : TREND.shortRecent;
  const header = <DetailHeader title={t('trends.title')} />;
  if (!days || span < TREND.shortRecent) return <Screen header={header}><T role="body" color="text.mid">{t('trends.notenough')}</T></Screen>;
  return (
    <Screen header={header}>
      <T role="label" color="text.mid" style={{ marginBottom: S[3] }}>{t('trends.periods', { a: recent, b: long })}</T>
      <View style={{ gap: S[3] }}>
        {METRICS.map((m) => {
          const a = avg(days.filter((d) => d.date > addDays(today, -recent)).map(m.get));
          const b = avg(days.filter((d) => d.date > addDays(today, -long)).map(m.get));
          if (a === null || b === null || b === 0) return null;
          const tr = trend(a, b);
          return (
            <Card key={m.k} style={{ flexDirection: 'row', alignItems: 'center', gap: S[3] }}>
              <Icon name={tr.direction === 'up' ? 'up' : tr.direction === 'down' ? 'down' : 'flat'} color={c['text.mid']} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T role="heading" lines={1}>{t(m.name)}</T>
                <T role="label" color="text.mid">{t('trends.line', { recent: m.fmt(a), long: m.fmt(b) })}</T>
              </View>
              <T role="label" color="text.mid">{t(`trends.${tr.direction}`)}</T>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
