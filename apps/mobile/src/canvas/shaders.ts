// The three shipped shaders compiled once (SH-02). A null effect means the device cannot compile it,
// and every user falls back to the flat form (SH-03).
import { Skia, type SkRuntimeEffect } from '@shopify/react-native-skia';
import { shaders } from '@nerve/tokens';

function make(src: string): SkRuntimeEffect | null {
  try {
    return Skia.RuntimeEffect.Make(src);
  } catch {
    return null;
  }
}

let cache: { arc: SkRuntimeEffect | null; skywash: SkRuntimeEffect | null } | null = null;
export function effects() {
  cache ??= { arc: make(shaders.arc), skywash: make(shaders.skywash) };
  return cache;
}
