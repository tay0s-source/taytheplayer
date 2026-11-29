import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  // Game timing is real-time; parallel browsers on slow machines starve each other.
  workers: 1,
  use: { baseURL: 'http://localhost:5173' },
  webServer: {
    command: 'npm run dev -- --port 5173 --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
});
