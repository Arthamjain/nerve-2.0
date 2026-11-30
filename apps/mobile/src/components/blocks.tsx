// Today's blocks and their parts: pillars, day strip, freshness chip, tiles, Today's one, Tonight,
// workout rows, contributor rows and seals. Each shows what it is given; no health arithmetic here.
import { Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { alpha, layout as L, radius as R, size as SZ, space as S, stroke, withAlpha, type ColorName } from '@nerve/tokens';
import { useTheme } from '../theme';
import { t } from '../i18n';
import { tap } from '../haptics';
import * as F from '../format';
import { Card, Num, T } from './ui';
import { CentreBar, Sparkline } from './charts';
import { Icon, type IconName } from './Icon';

/** One pillar (C-06 to C-08): a capsule filling from the bottom; past 100% a lighter second fill. */
export function Pillar({ share, w, h, paused }: { share: number; w: number; h: number; paused?: boolean }) {
  const { c } = useTheme();
  const col = c.burn;
  const first = Math.max(0, Math.min(1, share));
  const second = share > 1 ? Math.min(1, share - 1) : 0;
  const fill = (s: number) => (s <= 0 ? 0 : Math.max(w, s * h));
  return (
    <View style={{ width: w, height: h, borderRadius: R.full, backgroundColor: withAlpha(col, alpha.trackTint), overflow: 'hidden', justifyContent: 'flex-end' }}>
      <View style={{ height: fill(first), borderRadius: R.full, backgroundColor: paused ? withAlpha(c['text.low'], alpha.disabled) : col }} />
      {second > 0 ? <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: fill(second), borderRadius: R.full, backgroundColor: withAlpha(c.ground, 1 - alpha.overfill) }} /> : null}
    </View>
  );
}

export interface Three { burn: number; burnTarget: number; zone: number; zoneTarget: number; hours: number; hoursTarget: number; byPace: boolean }

/** C-06 / C-07: the daily three, full or slim. */
export function DailyThree({ three, slim, paused, partial, onPress, quiet }: { three: Three; slim?: boolean; paused?: boolean; partial?: boolean; onPress?: () => void; quiet?: boolean }) {
  const items = [
    { k: 'burn', v: three.burn, tg: three.burnTarget, unit: t('unit.kcal') },
    { k: 'zone', v: three.zone, tg: three.zoneTarget, unit: t('unit.min') },
    { k: 'hours', v: three.hours, tg: three.hoursTarget, unit: '' },
  ];
  return (
    <Card onPress={onPress} label={t('goals.title')} style={{ flexDirection: 'row', gap: S[2], paddingVertical: slim ? S[3] : S[5] }}>
      {items.map((it) => {
        const share = it.tg > 0 ? it.v / it.tg : 0;
        const met = share >= 1;
        return (
          <View key={it.k} accessible accessibilityLabel={t('goals.pill.a11y', { goal: t(`goal.${it.k}`), value: it.v, target: it.tg, pct: Math.floor(share * 100) })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: S[2], minWidth: 0 }}>
            <Pillar share={share} w={slim ? SZ.pillarSlimW : SZ.pillarW} h={slim ? SZ.pillarSlimH : SZ.pillarH} paused={paused} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <T role="label" color="text.mid" lines={1}>{t(`goal.${it.k}`)}</T>
              <T role={slim ? 'statSmall' : 'display'} lines={1} fit>{quiet ? F.DASH : F.count(it.v)}</T>
              <T role={slim ? 'micro' : 'label'} color="text.mid" lines={slim ? 1 : 2}>
                {paused ? t('goal.paused') : share >= 2 ? t('goal.twice') : it.unit && !slim ? t('goal.ofunit', { x: F.count(it.tg), unit: it.unit }) : t('goal.of', { x: F.count(it.tg) })}
                {partial && it.k !== 'hours' && !slim ? ` · ${t('state.partial')}` : ''}
              </T>
              {met || it.k !== 'zone' || !three.byPace ? null : <T role="micro" color="text.low" lines={1}>{t('goal.bypace')}</T>}
            </View>
          </View>
        );
      })}
    </Card>
  );
}

/** C-05: freshness chip. */
export function FreshnessChip({ label, onPress }: { label: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${t('chip.sync.hint')}`} hitSlop={S[2]} onPress={() => { tap('light'); onPress(); }}>
      <View style={{ minHeight: SZ.freshnessChip + S[2], paddingHorizontal: S[3], borderRadius: R.full, backgroundColor: c['surface.1'], flexDirection: 'row', alignItems: 'center', gap: S[1] }}>
        <Icon name="clock" color={c['text.mid']} size={SZ.icon - 8} />
        <T role="label" color="text.mid" lines={1}>{label}</T>
      </View>
    </Pressable>
  );
}

export interface StripDay { date: string; band: 'high' | 'steady' | 'low' | null; shares: [number, number, number] | null; paused: boolean }

/** C-04: seven day cells with compact pillars and a band underline. Never offers a future day. */
export function DayStrip({ days, selected, onPick }: { days: StripDay[]; selected: string; onPick: (d: string) => void }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: S[0] }}>
      {days.map((d) => {
        const sel = d.date === selected;
        const under = d.band === 'high' ? c['ready.high'] : d.band === 'low' ? c['ready.low'] : d.band === 'steady' ? c['ready.steady'] : 'transparent';
        const met = d.shares ? d.shares.filter((x) => x >= 1).length : 0;
        return (
          <Pressable key={d.date} accessibilityRole="button" accessibilityState={{ selected: sel }}
            accessibilityLabel={t('strip.a11y', { day: F.weekdayName(d.date), band: d.band ? t(`band.${d.band}`) : F.DASH, met })}
            onPress={() => { tap('selection'); onPick(d.date); }}
            style={{ flex: 1, minHeight: SZ.dayCellH + S[2], borderRadius: R.daySelected, backgroundColor: sel ? c['surface.1'] : 'transparent', alignItems: 'center', justifyContent: 'center', gap: S[0], paddingVertical: S[1] }}>
            <T role="micro" color={sel ? 'text.high' : 'text.low'}>{F.weekdayLetter(d.date)}</T>
            <T role={sel ? 'bodyStrong' : 'body'} color={sel ? 'text.high' : 'text.mid'}>{String(Number(d.date.slice(8, 10)))}</T>
            <View style={{ flexDirection: 'row', gap: S[0], height: SZ.pillarStripH, alignItems: 'flex-end' }}>
              {d.paused ? <Icon name="pause" color={c['text.low']} size={SZ.pillarStripH} /> : d.shares ? d.shares.map((s, i) => <Pillar key={i} share={s} w={SZ.pillarStripW} h={SZ.pillarStripH} />) : null}
            </View>
            <View style={{ width: 22, height: 2.5, borderRadius: R.full, backgroundColor: under }} />
          </Pressable>
        );
      })}
    </View>
  );
}

/** C-11: a metric tile. */
export function MetricTile({ label, value, unit, usual, spark, color, dir, onPress, quietValue }: {
  label: string; value: string; unit?: string; usual: string; spark: (number | null)[]; color: string; dir: 'up' | 'down' | 'flat' | null; onPress?: () => void; quietValue?: boolean;
}) {
  const { c } = useTheme();
  return (
    <Card onPress={onPress} label={`${label} ${value} ${unit ?? ''}. ${usual}`} style={{ minHeight: SZ.tileH + S[5], paddingVertical: S[3], gap: S[0] }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: S[1] }}>
        <View style={{ flex: 1, minWidth: 0 }}><T role="label" color="text.mid" lines={1}>{label}</T></View>
        {dir ? <Icon name={dir} color={c['text.mid']} size={SZ.icon - 6} /> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S[1] }}>
        <View style={{ flex: 1, minWidth: 0 }}>{quietValue ? <T role="stat">{F.DASH}</T> : <Num value={value} unit={unit} />}</View>
        <Sparkline values={spark} color={color} />
      </View>
      <T role="micro" color="text.low" lines={1}>{usual}</T>
    </Card>
  );
}

/** C-09: Today's one. */
export function TodaysOneCard({ action, reason, state, onTick, onPress }: { action: string; reason: string | null; state: 'open' | 'done' | 'none'; onTick: () => void; onPress?: () => void }) {
  const { c } = useTheme();
  return (
    <Card onPress={onPress} label={`${t('one.title')}. ${action}`} style={{ flexDirection: 'row', alignItems: 'center', gap: S[3] }}>
      <View style={{ flex: 1, minWidth: 0, gap: S[0] }}>
        <T role="label" color="text.low">{t('one.title')}</T>
        <T role="bodyStrong" color={state === 'none' ? 'text.low' : 'text.high'}>{action}</T>
        {reason ? <T role="label" color="text.mid">{reason}</T> : null}
      </View>
      {state === 'none' ? null : (
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: state === 'done' }} accessibilityLabel={state === 'done' ? t('one.a11y.done') : t('one.a11y.notdone')} onPress={() => { tap('success'); onTick(); }}
          style={{ width: SZ.control, height: SZ.control, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 30, height: 30, borderRadius: R.full, borderWidth: state === 'done' ? 0 : 2, borderColor: c.line, backgroundColor: state === 'done' ? c['text.high'] : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            {state === 'done' ? <Icon name="check" color={c.ground} size={18} strokeWidth={2.5} /> : null}
          </View>
        </Pressable>
      )}
    </Card>
  );
}

/** C-10: Tonight. */
export function TonightCard({ bedtime, need, countdown, past, onPress }: { bedtime: string; need: string; countdown: string | null; past: boolean; onPress?: () => void }) {
  return (
    <Card onPress={onPress} label={`${t('tonight.title')}. ${t('tonight.bedby')} ${bedtime}. ${need}`} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: S[3] }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T role="label" color="text.low">{t('tonight.title')}</T>
        <T role="stat" color="sleep">{bedtime}</T>
        <T role="label" color="text.mid">{past ? t('tonight.past') : countdown ?? ''}</T>
      </View>
      <View style={{ flexShrink: 1, alignItems: 'flex-end' }}>
        <T role="label" color="text.low">{t('tonight.bedby')}</T>
        <T role="label" color="text.mid" right>{need}</T>
      </View>
    </Card>
  );
}

const WORKOUT_ICON: Record<string, IconName> = { run: 'run', walk: 'walk', hike: 'walk', strength: 'strength', cycle: 'move', hiit: 'pulse' };

/** C-22: a workout row. */
export function WorkoutRow({ type, details, load, waiting, onPress }: { type: string; details: string; load: string | null; waiting: boolean; onPress?: () => void }) {
  const { c } = useTheme();
  return (
    <Card onPress={onPress} label={`${t(`workout.${type}`)}, ${details}`} style={{ flexDirection: 'row', alignItems: 'center', gap: S[3] }}>
      <View style={{ width: 44, height: 44, borderRadius: R.full, backgroundColor: c['surface.2'], alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={WORKOUT_ICON[type] ?? 'pulse'} color={c.load} size={SZ.icon - 2} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T role="heading" lines={1}>{t(`workout.${type}`)}</T>
        <T role="label" color="text.mid" lines={2}>{details}</T>
      </View>
      <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>
        {waiting ? <T role="micro" color="text.low" right>{t('load.waiting')}</T> : (
          <>
            <T role="stat" color="load">{load ?? F.DASH}</T>
            <T role="micro" color="text.low">{t('load.loadlabel')}</T>
          </>
        )}
      </View>
    </Card>
  );
}

/** C-12: a contributor row. */
export function ContributorRow({ name, value, usual, z, raises }: { name: string; value: string; usual: string; z: number | null; raises: boolean }) {
  const { c } = useTheme();
  return (
    <View accessible accessibilityLabel={t(raises ? 'ready.contrib.a11y.up' : 'ready.contrib.a11y.down', { name, value, usual })}
      style={{ flexDirection: 'row', alignItems: 'center', gap: S[3], paddingVertical: S[2], borderBottomWidth: stroke.hairline, borderBottomColor: c.line }}>
      <View style={{ flex: 1.15, minWidth: 0 }}>
        <T role="body" lines={2}>{name}</T>
        <T role="micro" color="text.low" lines={1}>{usual}</T>
      </View>
      <View style={{ flex: 0.8, minWidth: 0 }}><T role="heading" right lines={1} fit>{value}</T></View>
      <View style={{ flex: 1 }}><CentreBar z={z} up={raises} /></View>
    </View>
  );
}

const MOTIF: Record<string, string> = {
  sun: 'M24 34 H48 M28 34 A8 8 0 0 1 44 34 M36 18 V22 M24 22 L27 25 M48 22 L45 25 M19 30 H22 M50 30 H53',
  moon: 'M44 40 A12 12 0 1 1 33 22 A9 9 0 0 0 44 40 Z',
  wave: 'M20 36 Q26 26 32 36 T44 36 T56 36 M20 30 Q26 20 32 30 T44 30 T56 30',
  seven: 'M28 22 H44 L34 50',
  bars: 'M27 46 V38 M36 46 V30 M45 46 V22',
  flame: 'M36 20 C36 28 46 30 46 40 A10 10 0 0 1 26 40 C26 34 30 32 31 28 C33 32 36 32 36 20 Z',
  pulse: 'M20 36 H28 L32 26 L40 46 L44 36 H52',
  three: 'M26 46 V30 M36 46 V26 M46 46 V30',
  star: 'M36 22 L39 32 L49 32 L41 38 L44 48 L36 42 L28 48 L31 38 L23 32 L33 32 Z',
};

/** C-20: a seal as an ink stamp with a scalloped rim; locked seals are a dashed outline. */
export function Seal({ family, motif, earned, sizePx = SZ.sealGrid }: { family: ColorName; motif: string; earned: boolean; sizePx?: number }) {
  const { c } = useTheme();
  const n = 28;
  let d = '';
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const r = i % 2 ? 33 : 35.5;
    d += `${i ? 'L' : 'M'}${(36 + r * Math.cos(a)).toFixed(2)} ${(36 + r * Math.sin(a)).toFixed(2)} `;
  }
  return (
    <Svg width={sizePx} height={sizePx} viewBox="0 0 72 72">
      {earned ? (
        <>
          <Path d={`${d}Z`} fill={c[family]} />
          <Circle cx={36} cy={36} r={25} stroke={c.ground} strokeWidth={2.2} fill="none" />
          <Path d={MOTIF[motif] ?? MOTIF.star} stroke={c.ground} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill={motif === 'moon' || motif === 'flame' || motif === 'star' ? c.ground : 'none'} />
        </>
      ) : (
        <Circle cx={36} cy={36} r={33} stroke={c['text.low']} strokeWidth={stroke.sealLocked} strokeDasharray="4 4" fill="none" />
      )}
    </Svg>
  );
}

export const gridColumn = (w: number) => (w - L.screenMargin * 2 - L.gridGap) / 2;
