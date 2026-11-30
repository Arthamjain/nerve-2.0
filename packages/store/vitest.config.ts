import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { include: ['test/**/*.test.ts'], testTimeout: 120000, hookTimeout: 180000, pool: 'forks', poolOptions: { forks: { execArgv: ['--experimental-sqlite', '--no-warnings'] } } } });
