import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['test/**/*.test.ts'] },
  resolve: { alias: { 'expo-localization': fileURLToPath(new URL('./test/stubs/localization.ts', import.meta.url)) } },
});
