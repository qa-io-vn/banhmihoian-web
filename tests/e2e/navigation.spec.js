// Navigation and the language toggle, at 1280 px and 390 px. ISTQB: state transitions (page -> page through the
// header, VI <-> EN on every page, phone menu closed -> open -> closed), use cases (a visitor reads every page).
import { test, expect, PAGES, EMPTY, atPage, openNav, isPhone } from './fixtures.js';

test.describe('header navigation', () => {
  for (const lang of ['vi', 'en']) {
    test(`every header link leads to its page (${lang})`, async ({ page }) => {
      const pages = PAGES.filter((p) => p.lang === lang);
      for (const from of pages) {
        for (const to of pages) {
          await page.goto(from.file);
          await openNav(page);
          await page.locator('.nav-panel nav').getByRole('link', { name: to.nav, exact: true }).click();
          await expect(page).toHaveURL(atPage(to.file));
          await expect(page.locator('.nav-panel nav a[aria-current="page"]')).toHaveText(to.nav);
        }
      }
    });
  }

  test('the logo leads home and the footer links work', async ({ page }) => {
    await page.goto('ve-quan.html');
    await page.locator('a.logo').click();
    await expect(page).toHaveURL(atPage('index.html'));
    await page.locator('footer').getByRole('link', { name: 'Tìm tiệm' }).click();
    await expect(page).toHaveURL(atPage('tim-quan.html'));
    await page.goto('en/find-us.html');
    await page.locator('footer').getByRole('link', { name: 'Menu' }).click();
    await expect(page).toHaveURL(atPage('en/menu.html'));
  });

  test('the home call to action leads to a page of the site', async ({ page }) => {
    await page.goto('index.html');
    await page.locator('.hero .cta a').first().click();
    await expect(page).toHaveURL(atPage('thuc-don.html')); // the menu is given: the hero points to it
    await page.goto(`${EMPTY}index.html`);
    await page.locator('.hero .cta a').first().click();
    await expect(page).toHaveURL(atPage('ve-quan.html')); // without a menu the hero points to the about page
  });
});

test.describe('language toggle (VI / EN)', () => {
  for (const p of PAGES) {
    test(`${p.file} -> ${p.twin} and back`, async ({ page }) => {
      await page.goto(p.file);
      await openNav(page);
      const other = p.lang === 'vi' ? 'en' : 'vi';
      const current = page.locator('.lang a[aria-current="true"]');
      await expect(current).toHaveAttribute('hreflang', p.lang);
      await page.locator(`.lang a[hreflang="${other}"]`).click();
      await expect(page).toHaveURL(atPage(p.twin));
      await expect(page.locator('html')).toHaveAttribute('lang', other);
      await openNav(page);
      await page.locator(`.lang a[hreflang="${p.lang}"]`).click();
      await expect(page).toHaveURL(atPage(p.file));
      await expect(page.locator('html')).toHaveAttribute('lang', p.lang);
    });
  }

  test('each language link names its language in that language', async ({ page }) => {
    await page.goto('index.html');
    await expect(page.locator('.lang a[hreflang="en"]')).toHaveAttribute('lang', 'en');
    await expect(page.locator('.lang a[hreflang="en"] .sr-only')).toHaveText('English');
    await expect(page.locator('.lang a[hreflang="vi"] .sr-only')).toHaveText('Tiếng Việt');
  });
});

test.describe('phone menu', () => {
  test('opens and closes with the button and with Escape; hidden by default on a phone', async ({ page }, testInfo) => {
    await page.goto('index.html');
    const btn = page.locator('.menu-btn');
    const panel = page.locator('#site-nav');
    if (!isPhone(testInfo)) {
      await expect(btn).toBeHidden();
      await expect(panel).toBeVisible();
      return;
    }
    await expect(panel).toBeHidden();
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await btn.click();
    await expect(panel).toBeVisible();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    await expect(btn.locator('.sr-only')).toHaveText('Đóng danh mục');
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(btn).toBeFocused();
    await btn.click();
    await btn.click();
    await expect(panel).toBeHidden();
  });
});

test.describe('keyboard', () => {
  test('the skip link is the first stop and moves focus to the content', async ({ page }) => {
    await page.goto('thuc-don.html');
    await page.keyboard.press('Tab');
    const skip = page.locator('a.skip');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#main')).toBeFocused();
  });

  test('header links show a visible focus ring', async ({ page }) => {
    await page.goto('index.html');
    await openNav(page);
    let seen = 0;
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const el = document.activeElement;
        return { inHeader: !!el.closest('header'), outline: getComputedStyle(el).outlineStyle, width: parseFloat(getComputedStyle(el).outlineWidth) };
      });
      if (!info.inHeader) continue;
      seen++;
      expect(info.outline).toBe('solid');
      expect(info.width).toBeGreaterThanOrEqual(2);
    }
    expect(seen).toBeGreaterThanOrEqual(5);
  });

  test('touch targets in the header and the foot are at least 44 px high and 44 px wide, in both languages', async ({ page }) => {
    for (const f of ['index.html', 'en/index.html']) {
      await page.goto(f);
      await openNav(page);
      for (const sel of ['.lang a', '.nav-panel ul a', '.logo', '.menu-btn', '.foot-links a']) {
        for (const r of await page.locator(sel).evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => { const b = e.getBoundingClientRect(); return { w: b.width, h: b.height }; }))) {
          expect(r.h, `${f} ${sel} height`).toBeGreaterThanOrEqual(44);
          expect(r.w, `${f} ${sel} width`).toBeGreaterThanOrEqual(44);
        }
      }
    }
  });
});
