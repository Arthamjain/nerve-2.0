// Body (SC-11): cards to each recovery and health screen, each with its headline number.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { layout as L, space as S, type ColorName } from '@nerve/tokens';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { useDay, useDays, useSelectedDate } from '../../src/data/hooks';
import { addDays } from '@nerve/engine';
import { getProfile, DEFAULT_PROFILE, type ProfileSettings } from '@nerve/store';
import { getDb } from '../../src/data/app';
import { vitalityView } from '../../src/features/vitality';
import { useUi } from '../../src/state/ui';
import { Card, Screen, T } from '../../src/components/ui';
import { Icon, type IconName } from '../../src/components/Icon';
import { useTheme } from '../../src/theme';

export default function Body() {
  const { c } = useTheme();
  const date = useSelectedDate();
  const { data: s } = useDay(date);
  const quiet = useUi((x) => x.quiet);
  const [p, setP] = useState<ProfileSettings>(DEFAULT_PROFILE);
  useEffect(() => { void getDb().then(getProfile).then(setP); }, []);
  const { data: long } = useDays(addDays(date, -212), date);
  const vit = long ? vitalityView(long, date, p.birth, p.sex) : null;
  const band = s?.readiness.band;
  const items: { title: string; value: string; note: string; color: ColorName; icon: IconName; route: string }[] = [
    { title: t('ready.title'), value: quiet ? F.DASH : F.whole(s?.readiness.value), note: band ? t(`band.${band}.title`) : s?.readiness.reason === 'calibrating' ? t('state.calibrating.short', { n: s.readiness.nights }) : '', color: band === 'high' ? 'ready.high' : band === 'low' ? 'ready.low' : 'ready.steady', icon: 'today', route: '/body/readiness' },
    { title: t('sleep.title'), value: quiet ? F.DASH : F.durationShort(s?.sleep?.asleep), note: s?.sleep ? `${t('sleep.title')} ${s.sleep.score} · ${t(`sleeplabel.${s.sleep.label}`)}` : '', color: 'sleep', icon: 'moon', route: '/body/sleep' },
    { title: t('body.energy'), value: quiet ? F.DASH : F.whole(s?.energy?.now), note: t('estimate'), color: 'text.high', icon: 'sun', route: '/body/energy' },
    { title: t('body.vitals'), value: F.bpm(s?.nightly.rhr), note: t('tile.rhr'), color: 'text.high', icon: 'heart', route: '/body/vitals' },
    { title: t('body.stress'), value: s?.stress.now !== null && s?.stress.now !== undefined ? F.oneDecimal(s.stress.now) : F.DASH, note: t('stress.breathe'), color: 'text.high', icon: 'breathe', route: '/body/stress' },
    { title: t('body.vitality'), value: quiet || vit?.state !== 'ready' ? F.DASH : F.oneDecimal(vit.years), note: vit?.state === 'ready' ? t('vitality.inyears') : t('vitality.short'), color: 'text.high', icon: 'year', route: '/body/vitality' },
    { title: t('body.fitness'), value: F.oneDecimal(s?.nightly.vo2), note: t('fitness.vo2'), color: 'load', icon: 'pulse', route: '/body/fitness' },
  ];
  return (
    <Screen header={<View style={{ height: L.todayHeader + S[2], justifyContent: 'center', paddingHorizontal: L.screenMargin }}><T role="title">{t('body.title')}</T></View>}>
      <View style={{ gap: L.blockGap }}>
        {items.map((it) => (
          <Card key={it.route} onPress={() => router.push(it.route as never)} label={`${it.title} ${it.value}`} style={{ flexDirection: 'row', alignItems: 'center', gap: S[3] }}>
            <Icon name={it.icon} color={c['text.mid']} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <T role="heading" lines={1}>{it.title}</T>
              {it.note ? <T role="label" color="text.mid" lines={1}>{it.note}</T> : null}
            </View>
            <View style={{ flexShrink: 0, maxWidth: '40%' }}><T role="stat" color={it.color} right lines={1} fit>{it.value}</T></View>
            <Icon name="chevron" color={c['text.low']} size={18} />
          </Card>
        ))}
      </View>
    </Screen>
  );
}
