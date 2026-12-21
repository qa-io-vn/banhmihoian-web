// Accessibility with axe-core (WCAG 2.2 AA + best practice, no violation of any impact) on every page, in the light
// and the dark theme, at 1280 px and 390 px (the two projects), with the committed data, the filled fixture and the empty fixture.
import AxeBuilder from '@axe-core/playwright';
import { test, expect, PAGES, FILLED, EMPTY, openNav, isPhone } from './fixtures.js';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
async function scan(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const report = violations.map((v) => `${v.id} [${v.impact}]: ${v.help}\n   ${v.nodes.slice(0, 4).map((n) => `${n.target.join(' ')}  ${n.any[0]?.message || n.failureSummary || ''}`).join('\n   ')}`).join('\n');
  return { violations, report };
}

for (const scheme of ['light', 'dark']) {
  test.describe(`axe: no violations, ${scheme} theme`, () => {
    test.use({ colorScheme: scheme });
    for (const p of [...PAGES, { file: 'khong-co-trang.html' }]) {
      test(`${p.file}`, async ({ page }) => {
        await page.goto(p.file);
        const { violations, report } = await scan(page);
        expect(violations, report).toEqual([]);
      });
    }
    for (const p of PAGES.filter((x) => x.lang === 'vi' || x.key === 'home')) {
      test(`filled fixture: ${p.file}`, async ({ page }) => {
        await page.goto(FILLED + p.file);
        const { violations, report } = await scan(page);
        expect(violations, report).toEqual([]);
      });
    }
    for (const f of ['index.html', 'thuc-don.html']) {
      test(`empty fixture: ${f}`, async ({ page }) => {
        await page.goto(EMPTY + f);
        const { violations, report } = await scan(page);
        expect(violations, report).toEqual([]);
      });
    }
  });
}

test('the open phone menu passes axe', async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo), 'phone only');
  await page.goto(`${FILLED}index.html`);
  await openNav(page);
  const { violations, report } = await scan(page);
  expect(violations, report).toEqual([]);
});

test.describe('dark theme', () => {
  test.use({ colorScheme: 'dark' });
  test('follows the device: deep brick-brown ground, cream ink; the House Special stays son red with a gold price', async ({ page }) => {
    for (const f of ['index.html', 'en/menu.html', 'tim-quan.html']) {
      await page.goto(f);
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), f).toBe('rgb(36, 20, 15)');
      expect(await page.evaluate(() => getComputedStyle(document.body).color), f).toBe('rgb(247, 238, 220)');
    }
    await page.goto('index.html');
    expect(await page.locator('.sheet .dish.feat').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(126, 44, 30)');
    expect(await page.locator('.cards .dish.feat .price').evaluate((e) => getComputedStyle(e).color)).toBe('rgb(242, 190, 88)');
  });
});

test.describe('light theme', () => {
  test.use({ colorScheme: 'light' });
  test('the brand colours: cream paper, son-red headings and featured card, serif headings with Vietnamese marks', async ({ page }) => {
    await page.goto('index.html');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(247, 238, 220)');
    expect(await page.locator('.hero h1').evaluate((e) => getComputedStyle(e).color)).toBe('rgb(126, 44, 30)');
    expect(await page.locator('.cards .dish.feat').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(126, 44, 30)');
    expect(await page.locator('.hero h1').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/^"?Playfair Display"?/);
    // the self-hosted Playfair Display (Vietnamese subset included) is really used for "Ộ", "Ố", "Ặ", "ồ"
    await page.evaluate(() => document.fonts.ready);
    const ok = await page.evaluate(() => ['Ộ', 'Ố', 'Ặ', 'ồ'].every((ch) => document.fonts.check('700 40px "Playfair Display"', ch)));
    expect(ok).toBe(true);
    const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.family.replace(/"/g, '') === 'Playfair Display' && f.status === 'loaded').length);
    expect(loaded).toBeGreaterThanOrEqual(2); // latin + vietnamese
  });
});
