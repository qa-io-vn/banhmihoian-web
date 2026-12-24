// Smoke and structure of every page, at 1280 px and 390 px (the two Playwright projects).
// ISTQB: smoke test per page, checklist of structure and metadata, boundary of the viewport (no sideways overflow).
import { test, expect, PAGES, SITE_URL, atPage } from './fixtures.js';

test.describe('every page loads cleanly', () => {
  for (const p of PAGES) {
    test(`${p.file}`, async ({ page, problems }) => {
      const res = await page.goto(p.file);
      expect(res.status()).toBe(200);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('html')).toHaveAttribute('lang', p.lang);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('header.site-header')).toHaveCount(1);
      await expect(page.locator('main#main')).toHaveCount(1);
      await expect(page.locator('footer.site-footer')).toHaveCount(1);
      expect(await page.title()).toContain('Bánh Mì Hội An');
      const desc = await page.locator('meta[name="description"]').getAttribute('content');
      expect(desc.length).toBeGreaterThan(50);
      expect(desc.length).toBeLessThan(170);
      for (const prop of ['og:title', 'og:description', 'og:image', 'og:url', 'og:type']) await expect(page.locator(`meta[property="${prop}"]`)).toHaveCount(1);
      expect(await page.locator('meta[property="og:image"]').getAttribute('content')).toBe(`${SITE_URL}assets/og.png`);
      expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(SITE_URL + p.file.replace(/(^|\/)index\.html$/, '$1'));
      await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(3);
      await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveCount(1);
      // cream paper in the light theme
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(247, 238, 220)');
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, 'sideways overflow').toBeLessThanOrEqual(0);
      expect(problems).toEqual([]);
    });
  }

  test('titles and descriptions are unique', async ({ page }) => {
    const titles = new Set();
    const descs = new Set();
    for (const p of PAGES) {
      await page.goto(p.file);
      titles.add(await page.title());
      descs.add(await page.locator('meta[name="description"]').getAttribute('content'));
    }
    expect(titles.size).toBe(PAGES.length);
    expect(descs.size).toBe(PAGES.length);
  });

  test('the footer reaches the bottom of the window on a short page (no empty band under it)', async ({ page }) => {
    for (const f of ['thuc-don.html', 'tim-quan.html', 'en/menu.html']) {
      await page.goto(f);
      const { bottom, h } = await page.evaluate(() => ({ bottom: document.querySelector('footer').getBoundingClientRect().bottom + window.scrollY, h: Math.max(window.innerHeight, document.documentElement.scrollHeight) }));
      expect(Math.abs(bottom - h), f).toBeLessThanOrEqual(1);
    }
  });
});

// The 404 document itself makes Chromium log one generic console line.
const only404Document = (problems) => problems.filter((x) => !x.startsWith('console.error: Failed to load resource: the server responded with a status of 404'));

test.describe('404 page', () => {
  test('an unknown address shows the brand 404 with working assets and links', async ({ page, problems }) => {
    const res = await page.goto('khong-co-trang-nay.html');
    expect(res.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText('Không có trang này');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('header .hieu')).toBeVisible();
    await expect(page.locator('main .page-h')).toBeVisible();
    await expect(page.locator('main [lang="en"]').first()).toContainText('Page not found');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(247, 238, 220)');
    expect(await page.locator('h1').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Playfair Display/);
    expect(only404Document(problems)).toEqual([]);
    await page.locator('main').getByRole('link', { name: 'Xem thực đơn' }).click();
    await expect(page).toHaveURL(atPage('thuc-don.html'));
  });

  test('works from a deeper address too (the <base> keeps the links right)', async ({ page, problems }) => {
    const res = await page.goto('en/a/b/khong-co.html');
    expect(res.status()).toBe(404);
    expect(only404Document(problems)).toEqual([]);
    await page.locator('main').getByRole('link', { name: 'English' }).click();
    await expect(page).toHaveURL(atPage('en/index.html'));
  });
});
