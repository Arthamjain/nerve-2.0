// The dial at its three sizes (SPEC 8.6). Text never sits on an arc: Load is above the canvas,
// Sleep below it, and the numeral stands on the line inside the day arc.
import { Pressable, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import type { DaySummary } from '@nerve/engine';
import { dial as D, layout as L, motion as M, space as S, stroke, typeRoles } from '@nerve/tokens';
import { useTheme } from '../theme';
import { t } from '../i18n';
import * as F from '../format';
import { T } from '../components/ui';
import { HorizonDial, bandColor, dialGeometry } from '../canvas/HorizonDial';
import { ScoreGauge } from '../canvas/ScoreGauge';
import { tap } from '../haptics';

type Motion = 'full' | 'reduced' | 'none';

function numeralText(s: DaySummary, quiet: boolean): string {
  if (quiet) return '';
  if (s.readiness.reason === 'calibrating' || s.readiness.value === null) return F.DASH;
  return String(s.readiness.value);
}

function a11y(s: DaySummary): string {
  const sleep = F.duration(s.sleep?.asleep);
  const perf = s.sleep ? Math.round(s.sleep.perf * 100) : 0;
  if (s.readiness.value === null || !s.load.target) return t('today.dial.a11y.short', { load: F.load(s.load.value), sleep });
  return t('today.dial.a11y', { r: s.readiness.value, band: t(`band.${s.readiness.band}`), load: F.load(s.load.value), low: s.load.target.low, high: s.load.target.high, sleep, perf });
}

function bandLine(s: DaySummary): string {
  if (s.readiness.reason === 'calibrating') return t('state.calibrating.short', { n: s.readiness.nights });
  if (!s.readiness.band) return '';
  return t(`band.${s.readiness.band}.title`);
}

export function DialBlock({ s, size, quiet, motion, playKey }: { s: DaySummary; size: 'scores' | 'full' | 'compact' | 'bar'; quiet: boolean; motion: Motion; playKey: string }) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const content = Math.min(width - L.screenMargin * 2, L.maxContent - L.screenMargin * 2);
  const band = s.readiness.band;
  const numCol = band === 'high' ? 'ready.high' : band === 'low' ? 'ready.low' : 'ready.steady';
  const perf = s.sleep ? s.sleep.perf : null;
  const loadV = s.state === 'notworn' ? null : s.load.value;
  const open = (r: string) => () => { tap('selection'); router.push(r as never); };

  if (size === 'scores') {
    const gap = S[3];
    const side = Math.min((content - gap * 2) / 3, L.maxDial / 2.4);
    const ready = s.readiness.reason === 'calibrating' || s.readiness.value === null ? null : s.readiness.value;
    const items = [
      { key: 'ready', label: t('today.readiness'), value: quiet ? F.DASH : numeralText(s, quiet) || F.DASH, note: quiet ? '' : bandLine(s), share: ready === null ? null : ready / 100, color: c[numCol], track: c[numCol], bracket: null, route: '/body/readiness' },
      { key: 'load', label: t('today.load'), value: quiet ? F.DASH : F.load(loadV), note: s.load.target ? F.target(s.load.target) : t('load.notarget'), share: loadV === null ? null : loadV / 21, color: c.load, track: c.load, bracket: s.load.target ? { low: s.load.target.low / 21, high: s.load.target.high / 21 } : null, route: '/move/load' },
      { key: 'sleep', label: t('today.sleep'), value: quiet ? F.DASH : perf === null ? F.DASH : `${Math.round(perf * 100)}%`, note: s.sleep ? F.durationShort(s.sleep.asleep) : '', share: perf, color: c.sleep, track: c.sleep, bracket: null, route: '/body/sleep' },
    ];
    return (
      <View accessible={false} style={{ flexDirection: 'row', justifyContent: 'space-between', gap }}>
        {items.map((it, i) => (
          <Pressable key={it.key} accessibilityRole="button" accessibilityLabel={`${it.label} ${it.value} ${it.note}`} onPress={open(it.route)}
            style={({ pressed }) => ({ flex: 1, alignItems: 'center', transform: [{ scale: pressed ? M.pressScale : 1 }] })}>
            <View style={{ width: side, height: side }}>
              <ScoreGauge side={side} share={quiet ? null : it.share} color={it.color} track={it.track} bracket={it.bracket} bracketColor={c['text.mid']} motion={motion} delay={i * M.stagger * 2} playKey={playKey} />
              <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
                <T role="stat" color={it.key === 'ready' ? numCol : it.key === 'load' ? 'load' : 'sleep'} lines={1} fit>{it.value}</T>
              </View>
            </View>
            <T role="label" color="text.high" lines={1} center>{it.label}</T>
            <T role="micro" color="text.mid" lines={1} center>{it.note}</T>
          </Pressable>
        ))}
      </View>
    );
  }

  if (size === 'bar') {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={a11y(s)} onPress={open('/body/readiness')}
        style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingVertical: S[2], borderBottomWidth: stroke.hairline, borderBottomColor: c.line }}>
        <View style={{ flex: 1 }}><T role="label" color="text.mid">{t('today.load')}</T><T role="statSmall" color="load">{quiet ? F.DASH : F.load(loadV)}</T></View>
        <View style={{ flex: 1, alignItems: 'center' }}><T role="label" color="text.mid">{t('today.readiness')}</T><T role="statSmall" color={numCol}>{numeralText(s, quiet) || F.DASH}</T></View>
        <View style={{ flex: 1, alignItems: 'flex-end' }}><T role="label" color="text.mid">{t('today.sleep')}</T><T role="statSmall" color="sleep">{quiet ? F.DASH : F.durationShort(s.sleep?.asleep)}</T></View>
      </Pressable>
    );
  }

  if (size === 'compact') {
    const side = Math.min(D.compactScale * L.maxDial, content * 0.47);
    const g = dialGeometry(side);
    const numSize = side * 0.3;
    const rows = [
      { label: t('today.readiness'), note: band ? t(`band.${band === 'high' ? 'High' : band === 'low' ? 'Low' : 'Steady'}`) : '', value: numeralText(s, quiet) || F.DASH, color: numCol, route: '/body/readiness' },
      { label: t('today.load'), note: s.load.target ? F.target(s.load.target) : '', value: quiet ? F.DASH : F.load(loadV), color: 'load', route: '/move/load' },
      { label: t('today.sleep'), note: s.sleep ? t('today.ofneed', { x: Math.round(s.sleep.perf * 100) }) : '', value: quiet ? F.DASH : F.durationShort(s.sleep?.asleep), color: 'sleep', route: '/body/sleep' },
    ] as const;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S[4] }}>
        <Pressable accessibilityRole="button" accessibilityLabel={a11y(s)} onPress={open('/body/readiness')} style={{ width: side, height: side * 0.92 }}>
          <HorizonDial side={side} load={loadV} target={s.load.target} perf={perf} band={band} c={c} motion={motion} playKey={playKey} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: g.hy - numSize * 0.98, alignItems: 'center' }}>
            <T role="score" color={numCol} style={{ fontSize: numSize, lineHeight: numSize * 1.05 }} lines={1}>{numeralText(s, quiet)}</T>
          </View>
        </Pressable>
        <View style={{ flex: 1, minWidth: 0 }}>
          {rows.map((r, i) => (
            <Pressable key={r.label} accessibilityRole="button" accessibilityLabel={`${r.label} ${r.value} ${r.note}`} onPress={open(r.route)}
              style={{ paddingVertical: S[1], borderTopWidth: i ? stroke.hairline : 0, borderTopColor: c.line }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: S[1] }}>
                <T role="label" color="text.mid" lines={1}>{r.label}</T>
                <View style={{ flexShrink: 1 }}><T role="label" color="text.mid" lines={1} right>{r.note}</T></View>
              </View>
              <T role="stat" color={r.color} lines={1} fit>{r.value}</T>
            </Pressable>
          ))}
        </View>
      </View>
    );
  }

  // full
  const side = Math.min(content, L.maxDial);
  const g = dialGeometry(side);
  const numSize = typeRoles.score.size * (side / 350);
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: S[3] }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${t('today.load')} ${F.load(loadV)}`} onPress={open('/move/load')} style={{ flexShrink: 1 }}>
          <T role="label" color="text.mid">{t('today.load')}</T>
          <T role="display" color="load">{quiet ? F.DASH : F.load(loadV)}</T>
          {s.load.target ? <T role="label" color="text.high">{F.target(s.load.target)}</T> : <T role="label" color="text.low">{t('load.notarget')}</T>}
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={a11y(s)} onPress={open('/body/readiness')} style={{ width: side, height: side * 0.9, alignSelf: 'center', marginTop: -side * 0.1 }}>
        <HorizonDial side={side} load={loadV} target={s.load.target} perf={perf} band={band} c={c} motion={motion} playKey={playKey} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: g.hy - numSize * 0.98, alignItems: 'center' }}>
          <T role="score" color={numCol} style={{ fontSize: numSize, lineHeight: numSize * 1.05 }} lines={1}>{numeralText(s, quiet)}</T>
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: side * 0.25, right: side * 0.25, top: g.hy + D.bandLineBelow * (side / 350) - typeRoles.label.line / 2, alignItems: 'center' }}>
          <T role="body" color="text.mid" lines={1} fit center>{quiet ? '' : bandLine(s)}</T>
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`${t('today.sleep')} ${F.duration(s.sleep?.asleep)}`} onPress={open('/body/sleep')} style={{ alignSelf: 'flex-end', alignItems: 'flex-end', marginTop: -S[3] }}>
        <T role="label" color="text.mid">{t('today.sleep')}</T>
        <T role="display" color="sleep">{quiet ? F.DASH : F.durationShort(s.sleep?.asleep)}</T>
        {s.sleep ? <T role="label" color="text.high">{t('today.ofneed', { x: Math.round(s.sleep.perf * 100) })}</T> : null}
      </Pressable>
    </View>
  );
}

export { bandColor };
