import { defineConfig, devices } from '@playwright/test';

// E2E runs against the real stack: the vite dev server (with its /api proxy)
// and the live acore-api on 127.0.0.1:8090 with the seeded testdb.
// Prerequisite: `make run` in ../acore-api. webServer below starts vite itself.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? 'dot' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm dev',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
