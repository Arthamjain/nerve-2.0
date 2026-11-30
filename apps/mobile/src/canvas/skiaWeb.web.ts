// Web: Skia needs CanvasKit (WebAssembly) loaded before anything draws.
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

export function loadSkiaWeb(): Promise<void> {
  return LoadSkiaWeb({ locateFile: () => '/canvaskit.wasm' });
}
