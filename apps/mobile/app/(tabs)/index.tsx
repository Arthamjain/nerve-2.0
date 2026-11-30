// Today (SC-02, FLOWS B1): header, day strip, the dial, then the user's blocks in their order.
import { useEffect, useMemo } from 'react';
import { RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { addDays, guidance, minuteOfDay, todaysOne } from '@nerve/engine';
import { layout as L, space as S } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { useUi } from '../../src/state/ui';
import { nowOffset, todayStr } from '../../src/data/app';
import { setDailyFocus, useDailyFocus, useDays, useLayout, useSelectedDate, type BlockId } from '../../src/data/hooks';
import { syncNow } from '../../src/sync';
import { Banner, BlockBoundary, Button, Card, Empty, Gap, Screen, SectionLabel, T } from '../../src/components/ui';
import { DailyThree, DayStrip, FreshnessChip, MetricTile, TodaysOneCard, TonightCard, WorkoutRow, type StripDay } from '../../src/components/blocks';
import { NightStrip, TimeLine, Axis } from '../../src/components/charts';
import { DialBlock } from '../../src/features/DialBlock';
import { tileView } from '../../src/features/tiles';
import { workoutDetails } from '../../src/features/workouts';
import { useCelebrations } from '../../src/features/celebrate';

const played = new Set<string>();

export default function Today() {
  const { c } = useTheme();
  const date = useSelectedDate();
  const today = todayStr();
  const ui = useUi();
  const { data: days, loading } = useDays(addDays(date, -7), today);
  const { data: layout } = useLayout();
  const { data: focus } = useDailyFocus(date);
  useCelebrations();

  const s = days?.find((d) => d.date === date) ?? null;
  const week = useMemo(() => (days ?? []).filter((d) => d.date < date && d.date >= addDays(date, -7)), [days, date]);
  const motion = s && !played.has(s.date) ? 'full' : 'none';
  useEffect(() => { if (s) played.add(s.date); }, [s]);

  // swipe between days; never into the future (FLOWS B4)
  const go = (n: number) => {
    const next = addDays(date, n);
    if (next > today) return;
    useUi.getState().set({ date: next === today ? null : next });
  };
  const swipe = Gesture.Pan().activeOffsetX([-30, 30]).failOffsetY([-14, 14]).onEnd((e) => {
    if (e.translationX < -60) runOnJS(go)(1);
    else if (e.translationX > 60) runOnJS(go)(-1);
  });

  const strip: StripDay[] = Array.from({ length: 7 }, (_, i) => addDays(date > addDays(today, -3) ? today : addDays(date, 3), i - 6)).map((d) => {
    const x = days?.find((y) => y.date === d);
    const th = x?.three;
    return { date: d, band: x?.readiness.band ?? null, shares: x && x.state !== 'notworn' && th ? [th.burn / th.burnTarget, th.zone / th.zoneTarget, th.hours / th.hoursTarget] : null, paused: x?.state === 'paused' };
  });

  const chip = (() => {
    if (ui.sync === 'syncing') return t('chip.syncing');
    if (!s?.newest) return t('chip.nodata');
    const stale = Date.now() - s.newest > 6 * 3_600_000 && date === today;
    const time = F.clock(s.newest, nowOffset());
    return stale ? t('chip.lastdata', { time }) : t('chip.synced', { time: F.clock(ui.lastSync ?? s.newest, nowOffset()) });
  })();

  const header = (
    <View style={{ height: L.todayHeader + S[2], flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: L.screenMargin, gap: S[2], width: '100%', maxWidth: L.maxContent, alignSelf: 'center' }}>
      <View style={{ flexShrink: 1 }}><T role="title" lines={1} fit>{F.dateShort(date)}</T></View>
      <FreshnessChip label={chip} onPress={() => void syncNow()} />
    </View>
  );

  if (!s && !loading) {
    return (
      <Screen header={header}>
        <Empty title={t('state.empty.title')} body={date === today ? t('state.empty.today') : t('state.nodata')} action={t('add.sync')} onPress={() => void syncNow()} />
      </Screen>
    );
  }
  if (!s || !layout) return <Screen header={header}><View /></Screen>;

  const bedtime = F.clockMin(s.tonight.bedMin);
  const guide = guidance(s, { quiet: ui.quiet, bigDay: false, travel: false, lowYesterday: week[week.length - 1]?.readiness.band === 'low' && s.readiness.band === 'low', bedtime });
  const nowMin = date === today ? minuteOfDay(Date.now(), nowOffset()) : 22 * 60;
  const one = todaysOne({ today: s, last7: week, nowMin, bedtime, skip: focus?.state === 'swapped' ? [focus.kind as never] : [], focus: null });
  const anchorVal = typeof one.values.anchor === 'string' ? t(String(one.values.anchor)) : '';
  const oneText = t(one.key, { ...one.values, anchor: anchorVal, time: typeof one.values.time === 'number' ? F.clockMin(one.values.time) : '', bedtime });
  const oneReason = one.reasonKey ? t(one.reasonKey, { x: F.duration(Number(one.reasonValues.x ?? 0)) }) : null;
  const oneState = one.kind === 'none' || focus?.state === 'declined' ? 'none' : focus?.state === 'done' && focus.kind === one.kind ? 'done' : 'open';

  const block = (b: BlockId) => {
    switch (b) {
      case 'dailythree':
        return <DailyThree three={s.three} slim={layout.dial === 'compact' && layout.blocks.includes('metrics')} paused={s.state === 'paused'} partial={s.state === 'partial'} quiet={ui.quiet} onPress={() => router.push('/move/goals')} />;
      case 'todaysone':
        if (date !== today) return null;
        return <TodaysOneCard action={focus?.state === 'declined' ? t('one.none') : oneText} reason={focus?.state === 'declined' ? null : oneReason} state={oneState}
          onTick={() => void setDailyFocus(date, one.kind, oneState === 'done' ? 'open' : 'done', one.values)} />;
      case 'metrics':
        return (
          <View>
            <SectionLabel right={<Button label={t('today.edit')} icon="sliders" onPress={() => router.push('/today/edit')} style={{ minHeight: S[7] + S[1] }} />}>{t('today.mymetrics')}</SectionLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: L.gridGap }}>
              {layout.tiles.map((id) => {
                const v = tileView(id, s, week, c);
                return (
                  <View key={id} style={{ width: `${(100 - 4) / 2}%`, flexGrow: 1 }}>
                    <MetricTile {...v} quietValue={ui.quiet && v.quietHides} onPress={() => router.push(v.route as never)} />
                  </View>
                );
              })}
            </View>
          </View>
        );
      case 'tonight': {
        if (date !== today) return null;
        const mins = s.tonight.bedMin - nowMin;
        const past = mins < 0 && nowMin > 18 * 60;
        return <TonightCard bedtime={bedtime} need={t('tonight.need', { x: F.duration(s.tonight.need) })} countdown={mins > 0 ? F.countdown(mins) : null} past={past} onPress={() => router.push('/body/sleep')} />;
      }
      case 'workouts':
        return (
          <View style={{ gap: L.blockGap }}>
            <SectionLabel>{t('today.workouts')}</SectionLabel>
            {s.workouts.length === 0 ? <T role="body" color="text.low">{t('today.noworkouts')}</T> : s.workouts.map((w) => (
              <WorkoutRow key={w.id} type={w.type} details={workoutDetails(w)} load={w.load === null ? null : F.load(w.load)} waiting={w.waiting} onPress={() => router.push(`/move/workout/${encodeURIComponent(w.id)}?date=${s.date}` as never)} />
            ))}
          </View>
        );
      case 'energy':
        if (!s.energy) return null;
        return (
          <Card onPress={() => router.push('/body/energy')} label={t('energy.label')}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: S[2] }}>
              <T role="label" color="text.mid">{t('energy.label')}</T>
              <T role="micro" color="text.low">{t('estimate')}</T>
            </View>
            <T role="stat">{ui.quiet ? F.DASH : String(s.energy.now)}</T>
            <T role="label" color="text.mid">{t('energy.started', { x: s.energy.start })}</T>
          </Card>
        );
      case 'hrtoday':
        if (!s.hrSeries.length) return null;
        return (
          <Card onPress={() => router.push('/move/load')} label={t('load.hrtoday')}>
            <T role="label" color="text.mid">{t('load.hrtoday')}</T>
            <Gap n={1} />
            <TimeLine points={s.hrSeries} x0={0} x1={1440} height={80} label={t('load.hrtoday')} />
            <Axis labels={[F.hourLabel(0, true), F.hourLabel(6, false), F.hourLabel(12, true), F.hourLabel(18, false), F.hourLabel(24, false)]} />
          </Card>
        );
      case 'sleeplast':
        if (!s.sleep) return null;
        return (
          <Card onPress={() => router.push('/body/sleep')} label={t('sleep.title')}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: S[2] }}>
              <T role="label" color="text.mid">{t('sleep.title')}</T>
              <T role="label" color="text.mid">{F.duration(s.sleep.asleep)}</T>
            </View>
            <Gap n={1} />
            <NightStrip segments={s.sleep.segments} label={t('sleep.title')} height={60} />
          </Card>
        );
      case 'stress':
        return (
          <Card onPress={() => router.push('/body/stress')} label={t('stress.title')}>
            <T role="label" color="text.mid">{t('stress.title')}</T>
            <T role="body">{s.stress.enough ? `${t('stresslevel.low')} ${F.duration(s.stress.byLevel.low)} · ${t('stresslevel.medium')} ${F.duration(s.stress.byLevel.medium)} · ${t('stresslevel.high')} ${F.duration(s.stress.byLevel.high)}` : t('stress.notenough')}</T>
          </Card>
        );
      case 'balance':
        return (
          <Card onPress={() => router.push('/move/balance')} label={t('move.balance')}>
            <T role="label" color="text.mid">{t('move.balance')}</T>
            <T role="body">{s.load.balanceClass ? t('move.balance.line', { x: t(`balance.${s.load.balanceClass}`) }) : t('move.balance.need')}</T>
          </Card>
        );
    }
  };

  return (
    <GestureDetector gesture={swipe}>
      <View style={{ flex: 1 }}>
        <Screen header={header} refresh={<RefreshControl refreshing={ui.sync === 'syncing'} onRefresh={() => void syncNow()} tintColor={c['text.mid']} colors={[c['text.high']]} progressBackgroundColor={c['surface.1']} />}>
          {ui.source === 'demo' ? <Banner text={t('banner.demo')} action={t('banner.demo.action')} onPress={() => router.push('/you/settings')} /> : null}
          <DayStrip days={strip} selected={date} onPick={(d) => useUi.getState().set({ date: d === today ? null : d })} />
          <Gap n={4} />
          <BlockBoundary>
            <DialBlock s={s} size={layout.dial} quiet={ui.quiet} motion={motion} playKey={s.date} />
          </BlockBoundary>
          {s.state === 'notworn' ? <T role="body" color="text.mid" center>{t('state.notworn')}</T> : (
            <View style={{ paddingTop: S[2] }}>
              <T role="body" color="text.mid" center={layout.dial === 'full' || layout.dial === 'scores'}>{t(guide.key, guide.values as Record<string, string | number>)}</T>
              {s.readiness.confidence === 'provisional' && s.readiness.value !== null ? <T role="label" color="text.low" center={layout.dial === 'full' || layout.dial === 'scores'}>{t('state.provisional')}</T> : null}
            </View>
          )}
          {layout.blocks.map((b) => {
            const el = block(b);
            return el ? <View key={b} style={{ marginTop: L.blockGap }}><BlockBoundary>{el}</BlockBoundary></View> : null;
          })}
          <Gap n={5} />
        </Screen>
      </View>
    </GestureDetector>
  );
}

