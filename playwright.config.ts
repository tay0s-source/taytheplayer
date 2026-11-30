import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  // Game timing is real-time; parallel browsers on slow machines starve each other.
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4183' },
  globalSetup: './e2e/server.ts',
});
