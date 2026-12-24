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
  test('follows the device: brown-black paper, cream ink; the red field and the House Special stay as by day', async ({ page }) => {
    for (const f of ['index.html', 'en/menu.html', 'tim-quan.html', 've-quan.html']) {
      await page.goto(f);
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), f).toBe('rgb(36, 21, 13)');
      expect(await page.evaluate(() => getComputedStyle(document.body).color), f).toBe('rgb(247, 238, 220)');
      expect(await page.locator('header').evaluate((e) => getComputedStyle(e).backgroundColor), f).toBe('rgb(168, 67, 47)');
    }
    await page.goto('index.html');
    expect(await page.locator('.o.feat').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(126, 44, 30)');
    expect(await page.locator('.o.feat .price').evaluate((e) => getComputedStyle(e).color)).toBe('rgb(242, 190, 88)');
  });
  test('every line drawing on the paper is the one drawn for dark grounds', async ({ page }) => {
    for (const f of ['index.html', 'thuc-don.html', 'en/menu.html']) {
      await page.goto(f);
      const imgs = page.locator('.ly img, .row:not(.feat) .cau8 img, .cau-chu img');
      expect(await imgs.count(), f).toBeGreaterThanOrEqual(4);
      for (const img of await imgs.all()) {
        if (!(await img.isVisible())) continue;
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((i) => i.currentSrc), { message: f }).toMatch(/-nen-toi/);
      }
    }
  });
});

test.describe('light theme', () => {
  test.use({ colorScheme: 'light' });
  test('the brand colours: cream paper, one red field, dark red under the House Special, gold only on its price', async ({ page }) => {
    await page.goto('index.html');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(247, 238, 220)');
    for (const sel of ['header', '.hero', 'footer']) expect(await page.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor), sel).toBe('rgb(168, 67, 47)');
    expect(await page.locator('.o.feat').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(126, 44, 30)');
    expect(await page.locator('.o.feat .price').evaluate((e) => getComputedStyle(e).color)).toBe('rgb(242, 190, 88)');
    expect(await page.locator('.ly .price').first().evaluate((e) => getComputedStyle(e).color)).toBe('rgb(168, 67, 47)');
    await page.locator('.ly img').first().scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator('.ly img').first().evaluate((i) => i.currentSrc)).toMatch(/nuoc-thao-moc\.svg$/);
  });
  test('the self-hosted faces are used, Vietnamese marks included', async ({ page }) => {
    await page.goto('index.html');
    expect(await page.locator('.sheet h2').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Playfair Display/);
    expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toMatch(/^"?Be Vietnam Pro"?/);
    await page.evaluate(() => document.fonts.ready);
    const ok = await page.evaluate(() => ['Ỗ', 'ổ', 'ệ', 'Đ', 'ư'].every((ch) => document.fonts.check('900 40px "Playfair Display"', ch) && document.fonts.check('600 16px "Be Vietnam Pro"', ch)));
    expect(ok).toBe(true);
    const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/"/g, '')} ${f.weight}`));
    expect(loaded.filter((x) => x === 'Playfair Display 900').length).toBeGreaterThanOrEqual(2); // latin + vietnamese
    expect(loaded.filter((x) => x.startsWith('Be Vietnam Pro')).length).toBeGreaterThanOrEqual(4);
  });
});

test('reduced motion: no smooth scrolling, no animation or transition at all', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('thuc-don.html');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
  expect(await page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => getComputedStyle(e).animationName !== 'none').length)).toBe(0);
});
