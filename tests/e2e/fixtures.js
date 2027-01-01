import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';
import { FILLED_PORT, EMPTY_PORT } from '../../playwright.config.js';

const site = JSON.parse(readFileSync(new URL('../../data/site.json', import.meta.url), 'utf8'));
export const SITE_URL = (process.env.SITE_URL || site.url).replace(/\/?$/, '/');
export const BASE_PATH = new URL(SITE_URL).pathname;
/** The build of tests/fixtures/filled (synthetic facts), served beside the real one. */
export const FILLED = `http://localhost:${FILLED_PORT}${BASE_PATH}`;
/** The build of tests/fixtures/empty (no menu, no fact), served beside the real one. */
export const EMPTY = `http://localhost:${EMPTY_PORT}${BASE_PATH}`;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A URL that ends at this page of the site, wherever the site is served from. */
export const atPage = (file) => new RegExp(`${escapeRe(BASE_PATH + file)}$`);

export const PAGES = [
  { file: 'index.html', key: 'home', lang: 'vi', nav: 'Trang chủ', twin: 'en/index.html' },
  { file: 'thuc-don.html', key: 'menu', lang: 'vi', nav: 'Thực đơn', twin: 'en/menu.html' },
  { file: 've-quan.html', key: 'about', lang: 'vi', nav: 'Về tiệm', twin: 'en/about.html' },
  { file: 'tim-quan.html', key: 'find', lang: 'vi', nav: 'Tìm tiệm', twin: 'en/find-us.html' },
  { file: 'en/index.html', key: 'home', lang: 'en', nav: 'Home', twin: 'index.html' },
  { file: 'en/menu.html', key: 'menu', lang: 'en', nav: 'Menu', twin: 'thuc-don.html' },
  { file: 'en/about.html', key: 'about', lang: 'en', nav: 'About', twin: 've-quan.html' },
  { file: 'en/find-us.html', key: 'find', lang: 'en', nav: 'Find us', twin: 'tim-quan.html' },
];

/** Any capitalised word or words in square brackets, as a design writes its place-holders ([SĐT], [TÊN HỘ KINH DOANH]). */
export const ANY_TOKEN = /\[[\p{Lu}\d][\p{Lu}\d\s.…]*\]/gu;
/** Names of other businesses, and older names, that must never appear here; encoded so that they are not in this repository either. (The two shops beside this one stand in Pan's block and nowhere else: tests/unit/build.test.mjs.) */
export const OTHER_NAMES = JSON.parse(Buffer.from('WyJ4b2ZhIiwieMO0IGNhZmUiLCJxdeG7s25oIG1haSJd', 'base64').toString('utf8'));
/** One drink's word is registered by others: the owner keeps it as the dish name (2027-01-01), so it may only follow "Nước ", never stand alone as a brand. */
export const TAKEN_DRINK = new RegExp(`(?<!Nước )(?<!\\p{L})${JSON.parse(Buffer.from('WyJtw7N0Il0=', 'base64').toString('utf8'))[0]}([^\\p{L}]|$)`, 'iu');
/** Words that must never reach a page: sample markers, "coming soon" fillers, other brands. */
export const FORBIDDEN = [/\bmẫu\b/iu, /\bsample\b/i, /đang cập nhật/i, /coming soon/i, ...OTHER_NAMES.map((n) => new RegExp(n, 'iu')), TAKEN_DRINK, /\bTBD\b|lorem/i];

/** Shop times (Asia/Ho_Chi_Minh is UTC+7). Friday 2026-12-04. */
export const shopTime = (hhmm, dayOffset = 0) => new Date(Date.parse(`2026-12-04T${hhmm}:00+07:00`) + dayOffset * 86_400_000);

/** True on the 390 px project. */
export const isPhone = (testInfo) => testInfo.project.name.startsWith('phone');

/**
 * problems: console errors and warnings, page errors, failed requests, HTTP >= 400 and any request off localhost.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.clock.setFixedTime(shopTime('10:00'));
    await use(page);
  },
  problems: async ({ page }, use) => {
    const problems = [];
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') problems.push(`console.${m.type()}: ${m.text()}`);
    });
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    page.on('requestfailed', (r) => {
      // a picture with several widths: Chromium first asks for the larger file it knows from the page before, then drops
      // that request for the right one. Whether every picture really loads is tested in content.spec.js.
      if (r.resourceType() === 'image' && r.failure()?.errorText === 'net::ERR_ABORTED') return;
      problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`);
    });
    page.on('response', (r) => {
      if (r.status() >= 400 && !r.request().isNavigationRequest()) problems.push(`http ${r.status()}: ${r.url()}`);
    });
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (u.hostname !== 'localhost' && u.protocol !== 'data:') problems.push(`unexpected host: ${r.url()}`);
    });
    await use(problems);
  },
});

/** Opens the phone menu when the page is on a phone and the nav panel is closed. */
export async function openNav(page) {
  const btn = page.locator('.menu-btn');
  if (await btn.isVisible()) {
    if ((await btn.getAttribute('aria-expanded')) !== 'true') await btn.click();
    await expect(page.locator('#site-nav')).toBeVisible();
  }
}

export { expect };
