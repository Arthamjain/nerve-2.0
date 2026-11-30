// You (SC-20): the week card, then the long-run views and Settings.
import { View } from 'react-native';
import { router } from 'expo-router';
import { addDays, weekday } from '@nerve/engine';
import { layout as L, space as S } from '@nerve/tokens';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { todayStr } from '../../src/data/app';
import { useDays } from '../../src/data/hooks';
import { Card, Row, Screen, T } from '../../src/components/ui';
import { Pillar } from '../../src/components/blocks';

export default function You() {
  const today = todayStr();
  const start = addDays(today, -weekday(today));
  const { data: days } = useDays(start, today);
  const met = (days ?? []).filter((d) => d.three.burn >= d.three.burnTarget || d.three.zone >= d.three.zoneTarget || d.three.hours >= d.three.hoursTarget).length;
  const mom = (days ?? [])[(days ?? []).length - 1]?.momentum;
  return (
    <Screen header={<View style={{ height: L.todayHeader + S[2], justifyContent: 'center', paddingHorizontal: L.screenMargin }}><T role="title">{t('you.title')}</T></View>}>
      <Card style={{ gap: S[2] }}>
        <T role="label" color="text.mid">{t('you.week')}</T>
        <T role="heading">{t('you.week.line', { n: met, m: weekday(today) + 1 })}</T>
        <View style={{ flexDirection: 'row', gap: S[2], alignItems: 'flex-end', minHeight: 30 }}>
          {Array.from({ length: 7 }, (_, i) => {
            const d = (days ?? []).find((x) => x.date === addDays(start, i));
            const th = d?.three;
            return (
              <View key={i} style={{ flex: 1, alignItems: 'center', gap: S[0] }}>
                <View style={{ flexDirection: 'row', gap: 2 }}>
                  {th && d?.state !== 'notworn' ? [th.burn / th.burnTarget, th.zone / th.zoneTarget, th.hours / th.hoursTarget].map((v, k) => <Pillar key={k} share={v} w={5} h={18} />) : <View style={{ height: 18 }} />}
                </View>
                <T role="micro" color="text.low">{t(`fmt.letter.${i}`)}</T>
              </View>
            );
          })}
        </View>
        {mom ? <T role="label" color="text.mid">{t('you.momentum', { x: F.whole(mom.value), word: t(`tile.${mom.word}`) })}</T> : null}
      </Card>
      <Card style={{ paddingVertical: S[1], marginTop: L.blockGap }}>
        <Row icon="seal" title={t('you.seals')} onPress={() => router.push('/you/seals')} />
        <Row icon="trend" title={t('you.trends')} onPress={() => router.push('/you/trends')} />
        <Row icon="journal" title={t('you.journal')} onPress={() => router.push('/you/journal')} />
        <Row icon="year" title={t('you.year')} onPress={() => router.push('/you/year')} />
        <Row icon="gear" title={t('you.settings')} onPress={() => router.push('/you/settings')} last />
      </Card>
    </Screen>
  );
}
