import { defineConfig, devices } from '@playwright/test';

// E2E runs against the real stack: the vite dev server (with its /api proxy)
// and the live acore-api on 127.0.0.1:8090 with the seeded testdb.
// Prerequisite: `make run` in ../acore-api. webServer below starts vite itself.
// globalSetup signs in once as TESTUSER and every test starts with that
// session in localStorage — e2e/auth.spec.ts opts out to test the sign-in.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? 'dot' : 'list',
  globalSetup: './e2e/global-setup.ts',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    storageState: '.auth/storageState.json',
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
