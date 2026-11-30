// The Horizon dial (C-01, C-02, SPEC 9.5): Load rises above the line, Sleep hangs below it, and
// Readiness stands on the line. One Skia canvas; motion runs on the UI thread (MB-01).
import { useEffect, useMemo } from 'react';
import { Canvas, Circle, Fill, Group, Line, Path, Shader, Skia, BlurMask, vec } from '@shopify/react-native-skia';
import { Easing, useDerivedValue, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { alpha, dial as D, light, motion as M, rgb01, size as SZ, stroke, withAlpha, type Palette } from '@nerve/tokens';
import { effects } from './shaders';

export interface DialProps {
  side: number;
  load: number | null;
  target: { low: number; high: number } | null;
  perf: number | null; // sleep performance 0..1
  band: 'high' | 'steady' | 'low' | null;
  c: Palette;
  motion: 'full' | 'reduced' | 'none';
  /** the day strip and pull-to-sync reveal again from zero when this changes */
  playKey?: string;
}

const rise = Easing.bezier(...(M.ease.rise as [number, number, number, number]));

export function bandColor(c: Palette, band: DialProps['band']): string {
  return band === 'high' ? c['ready.high'] : band === 'low' ? c['ready.low'] : c['ready.steady'];
}

export function dialGeometry(side: number) {
  const hy = side * D.horizonY;
  const cx = side / 2;
  const rd = side * D.dayRadius;
  const rn = side * D.nightRadius;
  const scale = side / 350; // strokes are given at the 350-point Full dial (390 wide)
  return { hy, cx, rd, rn, dayCy: hy - D.dayEndsAbove * scale, nightCy: hy + D.nightEndsBelow * scale, scale };
}

export function HorizonDial({ side, load, target, perf, band, c, motion, playKey }: DialProps) {
  const g = dialGeometry(side);
  const fx = effects();
  const dayW = stroke.dayArc * g.scale;
  const nightW = stroke.nightArc * g.scale;
  const loadF = load === null ? 0 : Math.max(0, Math.min(1, load / 21));
  const perfF = perf === null ? 0 : Math.max(0, Math.min(1, perf));

  const dayP = useSharedValue(motion === 'full' ? 0 : loadF);
  const nightP = useSharedValue(motion === 'full' ? 0 : perfF);
  const wash = useSharedValue(motion === 'full' ? 0 : 1);
  useEffect(() => {
    const d = motion === 'full' ? M.dur.slow : motion === 'reduced' ? M.dur.reduced : 0;
    nightP.value = withDelay(motion === 'full' ? 150 : 0, withTiming(perfF, { duration: d, easing: rise }));
    dayP.value = withDelay(motion === 'full' ? 450 : 0, withTiming(loadF, { duration: d, easing: rise }));
    wash.value = withTiming(1, { duration: d, easing: rise });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadF, perfF, motion, playKey]);

  const paths = useMemo(() => {
    const day = Skia.PathBuilder.Make().addArc({ x: g.cx - g.rd, y: g.dayCy - g.rd, width: g.rd * 2, height: g.rd * 2 }, 180, 180).build();
    const night = Skia.PathBuilder.Make().addArc({ x: g.cx - g.rn, y: g.nightCy - g.rn, width: g.rn * 2, height: g.rn * 2 }, 180, -180).build();
    let bracket = null;
    if (target) {
      const rb = g.rd + D.bracketOffset * g.scale;
      const a0 = 180 + (180 * Math.max(0, Math.min(21, target.low))) / 21;
      const a1 = 180 + (180 * Math.max(0, Math.min(21, target.high))) / 21;
      bracket = Skia.PathBuilder.Make().addArc({ x: g.cx - rb, y: g.dayCy - rb, width: rb * 2, height: rb * 2 }, a0, a1 - a0).build();
    }
    return { day, night, bracket };
  }, [g.cx, g.rd, g.rn, g.dayCy, g.nightCy, g.scale, target?.low, target?.high]);


  // everything a worklet reads is computed here as plain numbers (worklets cannot call JS helpers)
  const bandRgb = rgb01(bandColor(c, band));
  const loadRgb = rgb01(c.load);
  const sleepRgb = rgb01(c.sleep);
  const cx = g.cx; const hy = g.hy; const rd = g.rd; const rn = g.rn; const dayCy = g.dayCy; const nightCy = g.nightCy;
  const washMax = alpha.skyWash;
  const gl = light.arcGleam; const lx = light.arcRest[0]; const ly = light.arcRest[1];
  const washU = useDerivedValue(() => ({ center: [cx, hy], radius: rd, horizonY: hy, color: bandRgb, strength: washMax * wash.value }));
  const dayU = useDerivedValue(() => ({ center: [cx, dayCy], radius: rd, width: dayW, color: loadRgb, up: 1, lit: dayP.value, light: [cx + lx * rd, dayCy + ly * rd], gleam: gl }));
  const nightU = useDerivedValue(() => ({ center: [cx, nightCy], radius: rn, width: nightW, color: sleepRgb, up: -1, lit: nightP.value, light: [cx + lx * rn, nightCy - ly * rn], gleam: gl }));
  const sunX = useDerivedValue(() => cx + rd * Math.cos(Math.PI + Math.PI * dayP.value));
  const sunY = useDerivedValue(() => dayCy + rd * Math.sin(Math.PI + Math.PI * dayP.value));
  const moonX = useDerivedValue(() => cx + rn * Math.cos(Math.PI - Math.PI * nightP.value));
  const moonY = useDerivedValue(() => nightCy + rn * Math.sin(Math.PI - Math.PI * nightP.value));
  const sunR = (SZ.sun / 2) * g.scale;
  const moonR = (SZ.moon / 2) * g.scale;

  return (
    <Canvas style={{ width: side, height: side }}>
      {fx.skywash && band ? (
        <Fill><Shader source={fx.skywash} uniforms={washU} /></Fill>
      ) : null}
      {/* tracks, tinted by what fills them (CL-15) */}
      <Path path={paths.day} style="stroke" strokeWidth={dayW} strokeCap="round" color={withAlpha(c.load, alpha.trackTint)} />
      <Path path={paths.night} style="stroke" strokeWidth={nightW} strokeCap="round" color={withAlpha(c.sleep, alpha.trackTint)} />
      {paths.bracket ? <Path path={paths.bracket} style="stroke" strokeWidth={stroke.bracket * g.scale} strokeCap="round" color={c['text.mid']} /> : null}
      <Line p1={vec(-D.horizonOverhang, g.hy)} p2={vec(side + D.horizonOverhang, g.hy)} color={c.line} strokeWidth={stroke.hairline} />
      {load !== null ? (
        <Path path={paths.day} style="stroke" strokeWidth={dayW} strokeCap="round" start={0} end={dayP} color={c.load}>
          {fx.arc ? <Shader source={fx.arc} uniforms={dayU} /> : null}
        </Path>
      ) : null}
      {perf !== null ? (
        <Path path={paths.night} style="stroke" strokeWidth={nightW} strokeCap="round" start={0} end={nightP} color={c.sleep}>
          {fx.arc ? <Shader source={fx.arc} uniforms={nightU} /> : null}
        </Path>
      ) : null}
      {load !== null ? (
        <Group>
          <Circle cx={sunX} cy={sunY} r={light.sunGlowRadius * g.scale} color={withAlpha(c.load, alpha.glow)}>
            <BlurMask blur={light.glowBlur * g.scale} style="normal" />
          </Circle>
          <Circle cx={sunX} cy={sunY} r={sunR + D.sunRing * g.scale} color={c.ground} />
          <Circle cx={sunX} cy={sunY} r={sunR} color={c.load} />
        </Group>
      ) : null}
      {perf !== null ? (
        <Group>
          <Circle cx={moonX} cy={moonY} r={light.moonGlowRadius * g.scale} color={withAlpha(c.sleep, alpha.glow)}>
            <BlurMask blur={light.glowBlur * g.scale} style="normal" />
          </Circle>
          <Circle cx={moonX} cy={moonY} r={moonR + D.moonRing * g.scale} color={c.ground} />
          <Circle cx={moonX} cy={moonY} r={moonR} color={c.sleep} />
        </Group>
      ) : null}
    </Canvas>
  );
}
