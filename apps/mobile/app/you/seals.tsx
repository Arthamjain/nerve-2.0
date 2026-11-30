// Seals (SC-22, image 07): the newest seal featured, the collection, locked seals with progress, records.
import { View } from 'react-native';
import { daysBetween, SEALS } from '@nerve/engine';
import { layout as L, size as SZ, space as S } from '@nerve/tokens';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { todayStr } from '../../src/data/app';
import { useSeals } from '../../src/data/hooks';
import { Card, DetailHeader, Row, Screen, SectionLabel, T } from '../../src/components/ui';
import { Seal } from '../../src/components/blocks';

export default function Seals() {
  const { data } = useSeals();
  const today = todayStr();
  const awards = data?.awards ?? [];
  const earned = new Map(awards.map((a) => [a.seal_id, a]));
  const prog = new Map((data?.progress ?? []).map((p) => [p.seal_id, p]));
  const newest = awards[0];
  const def = (id: string) => SEALS.find((s) => s.id === id)!;
  const order = [...SEALS].sort((a, b) => Number(earned.has(b.id)) - Number(earned.has(a.id)));
  const recs = data?.records ?? [];
  const recVal = (id: string, v: number) => (id === 'steps' ? F.count(v) : id === 'load' ? F.load(v) : F.durationShort(v));
  return (
    <Screen header={<DetailHeader title={t('seal.title')} subtitle={t('seal.earnedcount', { n: awards.length })} />}>
      {newest ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: S[4], marginTop: S[2] }}>
          <Seal family={def(newest.seal_id).family} motif={def(newest.seal_id).motif} earned sizePx={SZ.sealGrid * 1.4} />
          <View style={{ flex: 1, minWidth: 0, gap: S[0] }}>
            {daysBetween(newest.earned_date, today) <= 7 ? <T role="label" color="load">{t('seal.new')}</T> : null}
            <T role="title">{t(`seal.${newest.seal_id}.name`)}</T>
            <T role="body" color="text.mid">{t(`seal.${newest.seal_id}.rule`)}</T>
            <T role="label" color="text.low">{t('seal.earned', { date: F.dayMonthYear(newest.earned_date) })}</T>
          </View>
        </Card>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: S[5], rowGap: S[5] }}>
        {order.map((s) => {
          const a = earned.get(s.id);
          const p = prog.get(s.id);
          return (
            <View key={s.id} accessible accessibilityLabel={`${t(`seal.${s.id}.name`)}. ${a ? t('seal.earned', { date: F.dayMonthYear(a.earned_date) }) : t('seal.locked', { n: p?.n ?? 0, total: s.total })}`}
              style={{ width: '33.33%', alignItems: 'center', gap: S[1], paddingHorizontal: S[0] }}>
              <Seal family={s.family} motif={s.motif} earned={!!a} />
              <T role="label" center lines={2}>{t(`seal.${s.id}.name`)}</T>
              <T role="micro" color="text.low" center lines={2}>{a ? F.dayMonth(a.earned_date, today) : t('seal.locked', { n: p?.n ?? 0, total: s.total })}</T>
            </View>
          );
        })}
      </View>
      {recs.length ? (
        <View>
          <SectionLabel>{t('seal.records')}</SectionLabel>
          <Card style={{ paddingVertical: S[1] }}>
            {recs.map((r, i) => <Row key={r.id} title={t(`seal.rec.${r.id}`)} detail={F.dayMonth(r.date, today)} value={recVal(r.id, r.value)} last={i === recs.length - 1} />)}
          </Card>
        </View>
      ) : null}
      <View style={{ height: L.blockGap }} />
    </Screen>
  );
}
