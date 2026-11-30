// Typed access to horizon.json, the one file every visual value comes from (T-002).
import horizon from '../horizon.json';
export * as shaders from './shaders';

export type ColorName = keyof typeof horizon.color.dark;
export type Palette = Record<ColorName, string>;
export type TypeRole = keyof typeof horizon.type;

export const tokens = horizon;
export const palettes: { dark: Palette; light: Palette } = horizon.color;
export const space = horizon.space;
export const layout = horizon.layout;
export const radius = horizon.radius;
export const stroke = horizon.stroke;
export const size = horizon.size;
export const dial = horizon.dial;
export const motion = horizon.motion;
export const gesture = horizon.gesture;
export const alpha = horizon.alpha;
export const light = horizon.light;
export const fonts = horizon.font;
export const typeRoles = horizon.type;

/** '#RRGGBB' + alpha 0..1 -> '#RRGGBBAA'. */
export function withAlpha(hex: string, a: number): string {
  const v = Math.max(0, Math.min(255, Math.round(a * 255)));
  return `${hex}${v.toString(16).padStart(2, '0')}`;
}

/** '#RRGGBB' -> [r, g, b] in 0..1, for shader uniforms. */
export function rgb01(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1, 7), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
