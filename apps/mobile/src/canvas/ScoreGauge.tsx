// One score gauge for the "Scores" header: an open 270-degree arc that fills from the lower left,
// with an optional target bracket outside it. Three sit side by side (Readiness, Load, Sleep), the
// way the reference apps put the day's scores in one row. Own art: open arcs with a gap at the
// bottom, never closed concentric rings. Motion runs on the UI thread (MB-01).
import { useEffect, useMemo } from 'react';
import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import { Easing, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { alpha, motion as M, stroke, withAlpha } from '@nerve/tokens';

const rise = Easing.bezier(...(M.ease.rise as [number, number, number, number]));
const START = 135;
const SWEEP = 270;

export interface GaugeProps {
  side: number;
  /** 0..1 share of the arc, or null for no value */
  share: number | null;
  color: string;
  track: string;
  /** optional bracket, as shares 0..1 */
  bracket?: { low: number; high: number } | null;
  bracketColor?: string;
  motion: 'full' | 'reduced' | 'none';
  delay?: number;
  playKey?: string;
}

export function ScoreGauge({ side, share, color, track, bracket, bracketColor, motion, delay = 0, playKey }: GaugeProps) {
  const w = Math.max(stroke.nightArc, side * 0.075);
  const r = side / 2 - w * 1.6;
  const c = side / 2;
  const target = share === null ? 0 : Math.max(0, Math.min(1, share));
  const p = useSharedValue(motion === 'full' ? 0 : target);
  useEffect(() => {
    const d = motion === 'full' ? M.dur.slow : motion === 'reduced' ? M.dur.reduced : 0;
    p.value = withDelay(motion === 'full' ? delay : 0, withTiming(target, { duration: d, easing: rise }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, motion, playKey]);

  const paths = useMemo(() => {
    const arc = Skia.PathBuilder.Make().addArc({ x: c - r, y: c - r, width: r * 2, height: r * 2 }, START, SWEEP).build();
    let br = null;
    if (bracket) {
      const rb = r + w * 1.15;
      const a0 = START + SWEEP * Math.max(0, Math.min(1, bracket.low));
      const a1 = START + SWEEP * Math.max(0, Math.min(1, bracket.high));
      br = Skia.PathBuilder.Make().addArc({ x: c - rb, y: c - rb, width: rb * 2, height: rb * 2 }, a0, Math.max(1, a1 - a0)).build();
    }
    return { arc, br };
  }, [c, r, w, bracket?.low, bracket?.high]);

  return (
    <Canvas style={{ width: side, height: side }}>
      <Path path={paths.arc} style="stroke" strokeWidth={w} strokeCap="round" color={withAlpha(track, alpha.trackTint)} />
      {paths.br ? <Path path={paths.br} style="stroke" strokeWidth={stroke.bracket} strokeCap="round" color={bracketColor ?? track} /> : null}
      {share !== null ? <Path path={paths.arc} style="stroke" strokeWidth={w} strokeCap="round" start={0} end={p} color={color} /> : null}
    </Canvas>
  );
}
