import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  base: './',
  ...(mode === 'e2e' ? { cacheDir: 'node_modules/.vite-e2e', server: { watch: null } } : {}),
  test: { include: ['tests/**/*.test.ts'] },
}));
