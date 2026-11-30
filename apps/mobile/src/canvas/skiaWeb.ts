// Native: Skia is linked into the app, nothing to load.
export function loadSkiaWeb(): Promise<void> {
  return Promise.resolve();
}
