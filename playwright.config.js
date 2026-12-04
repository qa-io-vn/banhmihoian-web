import { readFileSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

/** The sub-path the site is served under (data/site.json "url" or SITE_URL), "/" at a domain root. */
const site = JSON.parse(readFileSync(new URL('./data/site.json', import.meta.url), 'utf8'));
const BASE_PATH = new URL((process.env.SITE_URL || site.url).replace(/\/?$/, '/')).pathname;
export const PORT = 4175;
export const FILLED_PORT = 4176;
export const EMPTY_PORT = 4177;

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
  // 1. the committed data: builds dist/ and serves it under the base path, as GitHub Pages does.
  // 2. a filled fixture (tests/fixtures/filled: synthetic facts, none of them real): builds dist-filled/ and serves it,
  //    so the tests prove that every block appears once the owner fills data/shop.json and data/menu.json.
  // 3. an empty fixture (tests/fixtures/empty: no menu, no fact): builds dist-empty/ and serves it, so the tests prove
  //    that every block hides and the "posted soon" lines appear when the owner empties the menu again.
  webServer: [
    {
      command: `node scripts/build.mjs && node scripts/serve.mjs ${PORT}`,
      url: `http://localhost:${PORT}${BASE_PATH}index.html`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: `node scripts/build.mjs && node scripts/serve.mjs ${FILLED_PORT} dist-filled`,
      env: { DATA_DIR: 'tests/fixtures/filled', DIST_DIR: 'dist-filled' },
      url: `http://localhost:${FILLED_PORT}${BASE_PATH}index.html`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: `node scripts/build.mjs && node scripts/serve.mjs ${EMPTY_PORT} dist-empty`,
      env: { DATA_DIR: 'tests/fixtures/empty', DIST_DIR: 'dist-empty' },
      url: `http://localhost:${EMPTY_PORT}${BASE_PATH}index.html`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
});
