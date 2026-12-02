import { defineConfig, devices } from '@playwright/test';

const PORT = 4322;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // The suite runs against the production build: Astro allows a single dev server per
  // project, and `--ignore-lock` keeps the local dev session untouched.
  webServer: {
    command: `pnpm build && pnpm astro preview --host 127.0.0.1 --port ${PORT} --ignore-lock`,
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 300_000,
  },
});
