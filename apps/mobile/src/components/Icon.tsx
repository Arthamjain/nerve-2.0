// Line icons on a 24 grid, stroke 1.75, round caps (PARAMS_DESIGN section 6). Drawn here, so no icon
// package can fail the native build.
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { size as SZ, stroke } from '@nerve/tokens';

export type IconName =
  | 'back' | 'chevron' | 'plus' | 'minus' | 'check' | 'x' | 'clock' | 'sliders' | 'gear' | 'lock' | 'handle'
  | 'today' | 'body' | 'move' | 'you' | 'sun' | 'moon' | 'flame' | 'pulse' | 'hours' | 'run' | 'walk' | 'strength'
  | 'breathe' | 'note' | 'calendar' | 'up' | 'down' | 'flat' | 'play' | 'pause' | 'sync' | 'heart' | 'journal' | 'seal' | 'trend' | 'year';

const P: Record<IconName, string> = {
  back: 'M15 5 L8 12 L15 19',
  chevron: 'M9 5 L16 12 L9 19',
  plus: 'M12 5 V19 M5 12 H19',
  minus: 'M5 12 H19',
  check: 'M5 12.5 L10 17.5 L19 7',
  x: 'M6 6 L18 18 M18 6 L6 18',
  clock: 'M12 7 V12 L15 14',
  sliders: 'M4 8 H11 M15 8 H20 M4 16 H8 M12 16 H20',
  gear: 'M12 3 V5.5 M12 18.5 V21 M3 12 H5.5 M18.5 12 H21 M5.6 5.6 L7.4 7.4 M16.6 16.6 L18.4 18.4 M5.6 18.4 L7.4 16.6 M16.6 7.4 L18.4 5.6',
  lock: 'M8 11 V8 A4 4 0 0 1 16 8 V11',
  handle: 'M5 9 H19 M5 15 H19',
  today: 'M3 17 H21 M6 17 A6 6 0 0 1 18 17',
  body: 'M3 12 H7 L9.5 6 L13.5 18 L16 12 H21',
  move: 'M6 20 V14 M12 20 V8 M18 20 V4',
  you: 'M4.5 20 A7.5 7.5 0 0 1 19.5 20',
  sun: 'M12 2.5 V4.5 M12 19.5 V21.5 M2.5 12 H4.5 M19.5 12 H21.5 M5.3 5.3 L6.7 6.7 M17.3 17.3 L18.7 18.7 M5.3 18.7 L6.7 17.3 M17.3 6.7 L18.7 5.3',
  moon: 'M19 14.5 A7.5 7.5 0 1 1 9.5 5 A6 6 0 0 0 19 14.5 Z',
  flame: 'M12 3 C12 7 17 9 17 14 A5 5 0 0 1 7 14 C7 11 9 10 9.5 8 C10.5 10 12 10 12 3 Z',
  pulse: 'M3 12 H7 L9.5 6 L13.5 18 L16 12 H21',
  hours: 'M12 7 V12 L15.5 14',
  run: 'M4 18 L9 9 L13 13 L16 7 L20 18',
  walk: 'M13 4.5 A1.5 1.5 0 1 1 13 4.6 M11 9 L9 14 L6 20 M11 9 L14 13 L17 14 M11 9 L13 15 L15 20',
  strength: 'M3 9 V15 M6 7 V17 M18 7 V17 M21 9 V15 M6 12 H18',
  breathe: 'M4 9 H14 A3 3 0 1 0 11 6 M4 15 H17 A3 3 0 1 1 14 18',
  note: 'M6 4 H15 L19 8 V20 H6 Z M9 12 H16 M9 16 H14',
  calendar: 'M4 9 H20 M8 3 V6 M16 3 V6',
  up: 'M6 15 L12 9 L18 15',
  down: 'M6 9 L12 15 L18 9',
  flat: 'M6 12 H18',
  play: 'M8 5 L19 12 L8 19 Z',
  pause: 'M9 5 V19 M15 5 V19',
  sync: 'M19 8 A8 8 0 0 0 5 9 M5 16 A8 8 0 0 0 19 15 M19 4 V8 H15 M5 20 V16 H9',
  heart: 'M12 20 C5 15 3 11.5 3 8.5 A4.5 4.5 0 0 1 12 6.5 A4.5 4.5 0 0 1 21 8.5 C21 11.5 19 15 12 20 Z',
  journal: 'M6 4 H18 V20 H6 Z M9 8 H15 M9 12 H15',
  seal: 'M12 3 L14 5.5 L17.5 5 L17.5 8.5 L20.5 10.5 L18.5 13.5 L19.5 17 L16 17.5 L14 20.5 L12 18.5 L10 20.5 L8 17.5 L4.5 17 L5.5 13.5 L3.5 10.5 L6.5 8.5 L6.5 5 L10 5.5 Z',
  trend: 'M3 17 L9 11 L13 15 L21 7 M16 7 H21 V12',
  year: 'M4 12 H20 M6 12 V7 M9 12 V9 M12 12 V5 M15 12 V8 M18 12 V6 M6 12 V15 M9 12 V17 M12 12 V14 M15 12 V16 M18 12 V15',
};

export function Icon({ name, color, size = SZ.icon, strokeWidth = stroke.icon }: { name: IconName; color: string; size?: number; strokeWidth?: number }) {
  const filled = name === 'play';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {name === 'clock' || name === 'hours' ? <Circle cx={12} cy={12} r={8.5} stroke={color} strokeWidth={strokeWidth} /> : null}
      {name === 'sun' ? <Circle cx={12} cy={12} r={4.5} stroke={color} strokeWidth={strokeWidth} /> : null}
      {name === 'gear' ? <Circle cx={12} cy={12} r={4} stroke={color} strokeWidth={strokeWidth} /> : null}
      {name === 'you' ? <Circle cx={12} cy={8.5} r={4} stroke={color} strokeWidth={strokeWidth} /> : null}
      {name === 'sliders' ? (<><Circle cx={13} cy={8} r={2} stroke={color} strokeWidth={strokeWidth} /><Circle cx={10} cy={16} r={2} stroke={color} strokeWidth={strokeWidth} /></>) : null}
      {name === 'lock' ? <Rect x={6} y={11} width={12} height={9} rx={2} stroke={color} strokeWidth={strokeWidth} /> : null}
      {name === 'calendar' ? <Rect x={4} y={5} width={16} height={15} rx={2} stroke={color} strokeWidth={strokeWidth} /> : null}
      <Path d={P[name]} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" fill={filled ? color : 'none'} />
    </Svg>
  );
}
