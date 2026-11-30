// Charts (C-13 to C-17, C-41): drawn on the ground with no container, against the user's own usual.
// Each chart is one accessibility element with a one-sentence summary (AX-03).
import { useState, type ReactNode } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { alpha, radius as R, size as SZ, space as S, stroke, withAlpha, fonts, typeRoles } from '@nerve/tokens';
import { useTheme } from '../theme';
import { T } from './ui';

/** Measures its own width so charts fill the column. */
export function Sized({ height, children, label }: { height: number; children: (w: number) => ReactNode; label?: string }) {
  const [w, setW] = useState(0);
  return (
    <View accessible={!!label} accessibilityLabel={label} style={{ height, width: '100%' }} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
      {w > 0 ? children(w) : null}
    </View>
  );
}

export function Sparkline({ values, color, width = 52, height = 22 }: { values: (number | null)[]; color: string; width?: number; height?: number }) {
  const v = values.map((x, i) => [i, x] as const).filter((p): p is readonly [number, number] => p[1] !== null);
  if (v.length < 2) return <View style={{ width, height }} />;
  const ys = v.map((p) => p[1]);
  const lo = Math.min(...ys);
  const hi = Math.max(...ys);
  const pad = 3;
  const X = (i: number) => pad + (i / (values.length - 1)) * (width - pad * 2);
  const Y = (y: number) => (hi === lo ? height / 2 : pad + (1 - (y - lo) / (hi - lo)) * (height - pad * 2));
  const d = v.map((p, k) => `${k ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join(' ');
  const last = v[v.length - 1];
  return (
    <Svg width={width} height={height}>
      <Path d={d} stroke={color} strokeWidth={stroke.sparkline} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={X(last[0])} cy={Y(last[1])} r={2.4} fill={color} />
    </Svg>
  );
}

/** C-13: bars rise above or hang below the usual line; today's bar in text.high. */
export function BaselineChart({ values, usual, color, height = SZ.baselineChartH, lowerBetter = false, label }: {
  values: (number | null)[]; usual: number | null; color: string; height?: number; lowerBetter?: boolean; label: string;
}) {
  const { c } = useTheme();
  return (
    <Sized height={height} label={label}>
      {(w) => {
        const nums = values.filter((x): x is number => x !== null);
        if (nums.length === 0 || usual === null) return null;
        const dev = Math.max(1, ...nums.map((x) => Math.abs(x - usual)));
        const mid = height / 2;
        const scale = (mid - 6) / dev;
        const bw = Math.max(2, w / values.length - 3);
        return (
          <Svg width={w} height={height}>
            <Rect x={0} y={mid - (mid - 6) / 2} width={w} height={mid - 6} fill={withAlpha(c['text.low'], alpha.rangeBand)} />
            {values.map((x, i) => {
              if (x === null) return null;
              const d = (x - usual) * (lowerBetter ? -1 : 1);
              const h = Math.max(2, Math.abs(d) * scale);
              const today = i === values.length - 1;
              const fill = today ? c['text.high'] : d >= 0 ? color : withAlpha(c['text.low'], alpha.barBelow);
              return <Rect key={i} x={i * (w / values.length) + 1.5} y={d >= 0 ? mid - h : mid} width={bw} height={h} rx={R.bar} fill={fill} />;
            })}
            <Line x1={0} x2={w} y1={mid} y2={mid} stroke={c['text.mid']} strokeWidth={stroke.baseline} />
          </Svg>
        );
      }}
    </Sized>
  );
}

export interface Seg { start: number; end: number; stage: 'awake' | 'light' | 'deep' | 'rem' | 'asleep' }

/** C-14: stages hang from the line; deeper hangs lower and darker. */
export function NightStrip({ segments, label, height = SZ.nightStripH }: { segments: Seg[]; label: string; height?: number }) {
  const { c } = useTheme();
  if (segments.length === 0) return null;
  const t0 = segments[0].start;
  const t1 = segments[segments.length - 1].end;
  const depth = { awake: 0.2, light: 0.4, asleep: 0.4, rem: 0.6, deep: 0.8 } as const;
  const op = { awake: alpha.stageAwake, light: alpha.stageLight, asleep: alpha.stageLight, rem: alpha.stageRem, deep: alpha.stageDeep } as const;
  return (
    <Sized height={height} label={label}>
      {(w) => (
        <Svg width={w} height={height}>
          {segments.map((s, i) => {
            const x = ((s.start - t0) / (t1 - t0)) * w;
            const ww = Math.max(1, ((s.end - s.start) / (t1 - t0)) * w - 1.5);
            const col = s.stage === 'awake' ? withAlpha(c['text.low'], op.awake) : withAlpha(c.sleep, op[s.stage]);
            return <Rect key={i} x={x} y={4} width={ww} height={(height - 6) * depth[s.stage]} rx={R.bar} fill={col} />;
          })}
          <Line x1={0} x2={w} y1={2} y2={2} stroke={c['text.mid']} strokeWidth={stroke.hairline} />
        </Svg>
      )}
    </Sized>
  );
}

/**
 * A line over time: x in minutes of the day from `x0` to `x1`. Ends at the newest point with a
 * dashed marker; never draws past it (C-15). Optional zone bands and marks under the axis.
 */
export function TimeLine({ points: allPoints, x0, x1, height, label, color, yMin, yMax, nowLabel, bands, marks, area, gridLabels }: {
  points: [number, number][]; x0: number; x1: number; height: number; label: string; color?: string; yMin?: number; yMax?: number;
  nowLabel?: string; bands?: { from: number; to: number; color: string }[]; marks?: { from: number; to: number; color: string }[]; area?: boolean; gridLabels?: number[];
}) {
  const { c } = useTheme();
  const lineCol = color ?? c['text.high'];
  const markH = marks && marks.length ? 10 : 0;
  return (
    <Sized height={height + markH} label={label}>
      {(w) => {
        let points = allPoints;
        if (points.length === 0) return null;
        const ys = points.map((p) => p[1]);
        const lo = yMin ?? Math.min(...ys) - 4;
        const hi = yMax ?? Math.max(...ys) + 4;
        const X = (m: number) => ((m - x0) / (x1 - x0)) * w;
        const top = gridLabels || nowLabel ? 18 : 4;
        const Y = (v: number) => height - ((v - lo) / Math.max(1, hi - lo)) * (height - top - 4) - 4;
        let d = '';
        points = points.filter((p) => p[0] >= x0 && p[0] <= x1);
        if (points.length === 0) return null;
        for (let i = 0; i < points.length; i++) {
          const gap = i > 0 && points[i][0] - points[i - 1][0] > 20;
          d += `${i === 0 || gap ? 'M' : 'L'}${X(points[i][0]).toFixed(1)} ${Y(points[i][1]).toFixed(1)} `;
        }
        const last = points[points.length - 1];
        const fs = typeRoles.micro.size;
        return (
          <Svg width={w} height={height + markH}>
            {bands?.map((b, i) => <Rect key={i} x={0} y={Y(b.to)} width={w} height={Math.max(0, Y(b.from) - Y(b.to))} fill={b.color} />)}
            {gridLabels?.map((g) => (
              <Line key={g} x1={0} x2={w} y1={Y(g)} y2={Y(g)} stroke={c.line} strokeWidth={stroke.hairline} />
            ))}
            {gridLabels?.map((g) => (
              <SvgText key={`t${g}`} x={w - 2} y={Y(g) - 3} fontSize={fs} fontFamily={fonts.textMedium} fill={c['text.low']} textAnchor="end">{String(g)}</SvgText>
            ))}
            {area ? <Path d={`${d} L${X(last[0]).toFixed(1)} ${height} L${X(points[0][0]).toFixed(1)} ${height} Z`} fill={withAlpha(c['text.low'], alpha.rangeBand)} /> : null}
            <Path d={d} stroke={lineCol} strokeWidth={stroke.chartLine} fill="none" strokeLinejoin="round" />
            {nowLabel ? (
              <>
                <Line x1={X(last[0])} x2={X(last[0])} y1={fs + 6} y2={height} stroke={c['text.mid']} strokeWidth={stroke.hairline} strokeDasharray="3 3" />
                <Circle cx={X(last[0])} cy={Y(last[1])} r={2.8} fill={lineCol} />
                <SvgText x={X(last[0]) > w - 70 ? X(last[0]) - 6 : X(last[0]) + 6} y={fs + 2} fontSize={fs} fontFamily={fonts.textMedium} fill={c['text.mid']} textAnchor={X(last[0]) > w - 70 ? 'end' : 'start'}>{nowLabel}</SvgText>
              </>
            ) : null}
            {marks?.map((m, i) => <Rect key={`m${i}`} x={X(m.from)} y={height + 4} width={Math.max(6, X(m.to) - X(m.from))} height={4} rx={2} fill={m.color} />)}
          </Svg>
        );
      }}
    </Sized>
  );
}

/** Axis labels under a time chart, spaced evenly and never overlapping. */
export function Axis({ labels }: { labels: string[] }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: S[1] }}>
      {labels.map((l, i) => <T key={i} role="micro" color="text.low">{l}</T>)}
    </View>
  );
}

/** C-17: 24 hourly columns; empty hours are small stubs, future hours are not drawn. */
export function HourlyBars({ values, color, upToHour, label, height = 80 }: { values: number[]; color: string; upToHour: number; label: string; height?: number }) {
  const { c } = useTheme();
  const max = Math.max(1, ...values);
  return (
    <Sized height={height} label={label}>
      {(w) => {
        const cw = w / 24;
        return (
          <Svg width={w} height={height}>
            {values.map((v, h) => {
              if (h > upToHour) return null;
              const bh = v > 0 ? Math.max(6, (v / max) * (height - 6)) : 4;
              return <Rect key={h} x={h * cw + cw * 0.22} y={height - bh} width={cw * 0.56} height={bh} rx={Math.min(cw * 0.28, 6)} fill={v > 0 ? color : c['surface.2']} />;
            })}
          </Svg>
        );
      }}
    </Sized>
  );
}

/** A horizontal track with a fill, for zone rows, score parts and nutrient bars. */
export function Bar({ share, color, track, height = 8 }: { share: number; color: string; track?: string; height?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ height, borderRadius: R.full, backgroundColor: track ?? c['surface.2'], overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%`, height, borderRadius: R.full, backgroundColor: color }} />
    </View>
  );
}

/** C-12: a bar that grows from the centre: right raises Readiness, left lowers it. */
export function CentreBar({ z, up }: { z: number | null; up: boolean }) {
  const { c } = useTheme();
  const share = z === null ? 0 : Math.min(1, Math.abs(z) / 3) / 2;
  return (
    <View style={{ height: 12, justifyContent: 'center' }}>
      <View style={{ height: 4, borderRadius: R.full, backgroundColor: c['surface.2'] }} />
      <View style={{ position: 'absolute', left: up ? '50%' : `${(0.5 - share) * 100}%`, width: `${share * 100}%`, height: 6, top: 3, borderRadius: R.full, backgroundColor: up ? c['ready.high'] : c['text.low'] }} />
      <View style={{ position: 'absolute', left: '50%', width: 1, height: 12, backgroundColor: c['text.mid'] }} />
    </View>
  );
}

/** C-39: a countdown ring. */
export function Ring({ share, sizePx, children }: { share: number; sizePx: number; children?: ReactNode }) {
  const { c } = useTheme();
  const r = sizePx / 2 - 4;
  const circ = 2 * Math.PI * r;
  return (
    <View style={{ width: sizePx, height: sizePx, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={sizePx} height={sizePx} style={{ position: 'absolute' }}>
        <Circle cx={sizePx / 2} cy={sizePx / 2} r={r} stroke={c['surface.2']} strokeWidth={6} fill="none" />
        <Circle cx={sizePx / 2} cy={sizePx / 2} r={r} stroke={c['text.high']} strokeWidth={6} fill="none" strokeDasharray={`${circ}`} strokeDashoffset={circ * (1 - Math.max(0, Math.min(1, share)))} strokeLinecap="round" transform={`rotate(-90 ${sizePx / 2} ${sizePx / 2})`} />
      </Svg>
      {children}
    </View>
  );
}
