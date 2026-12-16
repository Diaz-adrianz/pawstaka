import { defineConfig } from '@playwright/test';
import { E2E_API_URL, E2E_WEB_URL } from './e2e/support/env';

/**
 * The suite knows the backend only as E2E_API_URL (see e2e/support/env.ts).
 * The webServer below starts ONLY the web app, wired to that URL; the
 * backend and its services are owned by the environment, never the suite.
 */
export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  // Deliberately no retries: a flaky E2E must be fixed, not re-run (plan §6).
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  // Workers share one dev backend; 10s tolerates slow responses without
  // masking real failures (still zero retries). NOTE: top-level `expect`,
  // not inside `use` — nesting it there silently does nothing.
  expect: { timeout: 10_000 },
  use: {
    baseURL: E2E_WEB_URL,
    // Zero retries means 'on-first-retry' would never fire; keep traces
    // for every failure instead.
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
    reducedMotion: 'reduce',
    timezoneId: 'Asia/Jakarta',
    locale: 'en-US',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'public',
      testMatch: /public\.spec\.ts/,
      dependencies: ['setup'],
    },
    {
      name: 'member',
      testMatch: /member-loans\.spec\.ts/,
      dependencies: ['setup'],
      use: { storageState: 'e2e/.auth/member.json' },
    },
    {
      name: 'officer',
      testMatch: /officer-.*\.spec\.ts/,
      dependencies: ['setup'],
      use: { storageState: 'e2e/.auth/officer.json' },
    },
  ],
  webServer: {
    command: 'npm run dev -- --port 5173 --strictPort',
    url: E2E_WEB_URL,
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
    env: { VITE_API_URL: E2E_API_URL },
  },
});
