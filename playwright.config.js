import { readFileSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

/** The sub-path the site is served under (data/site.json "url" or SITE_URL), "/" at a domain root. */
const site = JSON.parse(readFileSync(new URL('./data/site.json', import.meta.url), 'utf8'));
const BASE_PATH = new URL((process.env.SITE_URL || site.url).replace(/\/?$/, '/')).pathname;
const PORT = 4175;

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results/artifacts',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${PORT}${BASE_PATH}`,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop-1280', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } },
    { name: 'phone-390', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  // Serves dist/ under the base path, as GitHub Pages does. Run "pnpm build" first.
  webServer: {
    command: `node scripts/serve.mjs ${PORT}`,
    url: `http://localhost:${PORT}${BASE_PATH}index.html`,
    reuseExistingServer: !process.env.CI,
    timeout: 20_000,
  },
});
