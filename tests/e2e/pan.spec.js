// Home: Pan and the stamp that turns over. ISTQB: state transitions (turning, stopped, a side chosen, off the screen, hidden tab, focus
// on the card) with the page's clock in our hands; boundary values (the last millisecond before a turn, each side of every step of
// pan.css, letters at 200 %); equivalence classes (both languages, both sides, day and night, with and without script or motion).
// It opens its own sizes and themes, so it runs once, in the desktop project. Order of the parts: content.spec.js. CSP and the one
// new outside address: security.spec.js. Sharpness of the pictures: performance.spec.js. Vietnamese side on every width: responsive.spec.js too.
import AxeBuilder from '@axe-core/playwright';
import { test, expect, PAGES, FILLED, EMPTY, shopTime, isPhone } from './fixtures.js';

const HOMES = ['index.html', 'en/index.html'];
const WORDS = {
  'index.html': { stop: 'Dừng lật bản đồ', go: 'Cho bản đồ tự lật', vn: /^Bản đồ Việt Nam/, ep: /^Bản đồ Ecopark/ },
  'en/index.html': { stop: 'Stop turning the map', go: 'Let the map turn by itself', vn: /^Map of Vietnam/, ep: /^Map of Ecopark/ },
};
const LONG = 55_000; // eleven turns, an odd number: a card that had gone on turning would show the other side

test.beforeEach(({}, testInfo) => test.skip(isPhone(testInfo), 'opens its own windows; runs once, in the desktop project'));

const shown = (page) => page.locator('[data-mat][aria-pressed="true"]').getAttribute('data-mat');
const turning = (page) => expect(page.locator('[data-pan]')).toHaveClass(/is-chay/);
const resting = (page) => expect(page.locator('[data-pan]')).not.toHaveClass(/is-chay/);
const link = (page) => page.getByRole('link', { name: /OpenStreetMap/ });
/** Puts the card in the middle of the window, or the top of the page. */
const look = (page) => page.locator('.pan-the').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
const leave = (page) => page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

/** Home with a clock that stands still until the test moves it. */
async function open(page, file = 'index.html') {
  await page.clock.install({ time: shopTime('10:00') });
  await page.goto(file);
  await page.clock.pauseAt(shopTime('10:30'));
}

test('the block is on the two home pages and nowhere else; its styles and its script come with it', async ({ page }) => {
  for (const p of [...PAGES, { file: 'khong-co-trang-nay.html' }]) {
    await page.goto(p.file);
    const n = p.key === 'home' ? 1 : 0;
    await expect(page.locator('[data-pan]'), p.file).toHaveCount(n);
    await expect(page.locator('link[href$="pan.css"]'), p.file).toHaveCount(n);
    await expect(page.locator('script[src$="pan.js"]'), p.file).toHaveCount(n);
  }
  // an address that is not in Ecopark, or none at all: the map would be wrong, so there is no block
  for (const base of [FILLED, EMPTY]) {
    await page.goto(`${base}index.html`);
    await expect(page.locator('[data-pan], link[href$="pan.css"], script[src$="pan.js"]'), base).toHaveCount(0);
  }
});

test.describe('turning', () => {
  test('five seconds for each side, only while the card is on the screen', async ({ page, problems }) => {
    await open(page);
    await resting(page); // the card is further down
    await page.clock.runFor(LONG);
    expect(await shown(page)).toBe('vn');
    await look(page);
    await turning(page);
    await page.clock.runFor(4_999);
    expect(await shown(page)).toBe('vn');
    await page.clock.runFor(1);
    expect(await shown(page)).toBe('ep');
    await page.clock.runFor(4_999);
    expect(await shown(page)).toBe('ep');
    await page.clock.runFor(1);
    expect(await shown(page)).toBe('vn');
    await leave(page);
    await resting(page);
    await page.clock.runFor(LONG);
    expect(await shown(page)).toBe('vn');
    await look(page);
    await turning(page);
    await page.clock.runFor(5_000); // the time starts again from the beginning
    expect(await shown(page)).toBe('ep');
    expect(problems).toEqual([]);
  });

  for (const file of HOMES) {
    test(`a side that is chosen stays; the button lets it turn again and stops it (${file})`, async ({ page }) => {
      const t = WORDS[file];
      await open(page, file);
      await look(page);
      await turning(page);
      const button = page.locator('.pan-dung');
      await expect(button).toHaveAccessibleName(t.stop);
      await page.click('[data-mat="ep"]');
      await page.clock.runFor(LONG);
      expect(await shown(page)).toBe('ep');
      await expect(button).toHaveAccessibleName(t.go);
      await button.click();
      await expect(button).toHaveAccessibleName(t.stop);
      await page.clock.runFor(5_000);
      expect(await shown(page)).toBe('vn');
      await page.clock.runFor(4_000);
      await button.click();
      await expect(button).toHaveAccessibleName(t.go);
      await page.clock.runFor(LONG);
      expect(await shown(page)).toBe('vn');
      await page.click('[data-mat="vn"]'); // the side that already shows: nothing turns
      expect(await shown(page)).toBe('vn');
    });
  }

  test('a tab in the background does not turn', async ({ page }) => {
    await open(page);
    await look(page);
    await turning(page);
    const hide = (yes) => page.evaluate((h) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
      document.dispatchEvent(new Event('visibilitychange'));
    }, yes);
    await hide(true);
    await page.clock.runFor(LONG);
    expect(await shown(page)).toBe('vn');
    await hide(false);
    await page.clock.runFor(5_000);
    expect(await shown(page)).toBe('ep');
  });

  test('the link on the card: reached with the keyboard, a ring in ink on paper, and the card waits while it has the focus', async ({ page }) => {
    await open(page);
    await look(page);
    await page.click('[data-mat="ep"]');
    await page.click('.pan-dung'); // turning again, from Ecopark
    await expect(link(page)).toBeVisible(); // half-way through the turn
    await page.focus('[data-mat="vn"]');
    await page.keyboard.press('Shift+Tab');
    await expect(link(page)).toBeFocused();
    const ring = await link(page).evaluate((e) => { const s = getComputedStyle(e); return [s.outlineStyle, s.outlineWidth, s.outlineColor]; });
    expect(ring).toEqual(['solid', '3px', 'rgb(59, 34, 21)']);
    await page.clock.runFor(LONG);
    expect(await shown(page)).toBe('ep');
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-mat="vn"]')).toBeFocused();
    await page.clock.runFor(1); // the script looks where the focus went
    await turning(page);
    await page.clock.runFor(5_000);
    expect(await shown(page)).toBe('vn');
  });
});

test.describe('less motion, no script', () => {
  test('with "reduce motion" nothing turns and nothing is animated; the buttons work; setting it later stops the card', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await look(page);
    await expect(page.locator('.pan-dung')).toHaveAccessibleName(WORDS['index.html'].go);
    await page.clock.runFor(LONG);
    expect(await shown(page)).toBe('vn');
    await page.click('[data-mat="ep"]');
    expect(await shown(page)).toBe('ep');
    const moving = await page.locator('[data-pan], [data-pan] *').evaluateAll((els) => els.filter((e) => { const s = getComputedStyle(e); return s.animationName !== 'none' || parseFloat(s.transitionDuration) > 0; }).length);
    expect(moving).toBe(0);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.click('.pan-dung');
    await turning(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await resting(page);
  });

  for (const file of HOMES) {
    test(`without JavaScript the map of Việt Nam shows, the buttons do not (${file})`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false });
      const page = await ctx.newPage();
      await page.goto(file);
      await expect(page.getByRole('img', { name: WORDS[file].vn })).toBeVisible();
      for (const name of ['Hoàng Sa', 'Trường Sa']) await expect(page.getByText(name, { exact: true })).toBeVisible();
      await expect(page.locator('.pan-mat.ep')).toBeHidden();
      await expect(page.locator('.pan-nut')).toBeHidden();
      await ctx.close();
    });
  }
});

for (const file of HOMES) {
  test(`both sides for a screen reader and the keyboard: only the one that shows, no axe violation by day and by night (${file})`, async ({ page }) => {
    const t = WORDS[file];
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(file);
    for (const side of ['vn', 'ep']) {
      await page.click(`[data-mat="${side}"]`);
      const ep = side === 'ep';
      await expect(page.getByRole('img', { name: t.vn })).toHaveCount(ep ? 0 : 1);
      await expect(page.getByRole('img', { name: t.ep })).toHaveCount(ep ? 1 : 0);
      await expect(link(page)).toHaveCount(ep ? 1 : 0);
      await page.keyboard.press('Shift+Tab'); // from the button just pressed, back to what stands before the buttons
      if (ep) await page.keyboard.press('Shift+Tab');
      expect(await page.evaluate(() => !!document.activeElement.closest('.pan-mat')), `${side}: the keyboard stops on the card`).toBe(ep);
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        const { violations } = await new AxeBuilder({ page }).include('.pan').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), `${side}, ${colorScheme}`).toEqual([]);
      }
    }
    await expect(link(page)).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
    await expect(link(page)).toHaveAttribute('target', '_blank');
    await expect(link(page)).toHaveAttribute('rel', 'noopener noreferrer');
  });
}

/** What is wrong with the side that shows: a list of sentences, empty when all is well. Pan is measured by her pixels, not by her box. */
async function faults() {
  const out = [];
  const pan = document.querySelector('.pan');
  const box = (e) => e.getBoundingClientRect();
  const on = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  const inside = (a, b) => a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && a.top >= b.top - 0.5 && a.bottom <= b.bottom + 0.5;
  const W = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > W) out.push('the page scrolls sideways');

  // every line of every word: [{ text, element, rect }]
  const words = [];
  const walk = document.createTreeWalker(pan, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const e = walk.currentNode.parentElement;
    const text = walk.currentNode.data.trim();
    if (!text || e.closest('.sr-only') || !on(e)) continue;
    const r = document.createRange();
    r.selectNodeContents(walk.currentNode);
    for (const rect of r.getClientRects()) if (rect.width > 1) words.push({ text, e, rect });
  }
  const frame = box([...pan.querySelectorAll('.pan-o')].find(on));
  const legend = [...pan.querySelectorAll('.pan-cg')].find(on);
  const bubble = pan.querySelector('.pan-loi');
  if (!inside(box(legend), frame)) out.push('the legend leaves the frame');
  for (const { text, e, rect } of words) {
    if (rect.left < 0 || rect.right > W) out.push(`"${text}" leaves the window`);
    const around = e.closest('button, .pan-cg, .pan-loi, .pan-o');
    const column = box(pan.querySelector('.pan-chu'));
    if (around ? !inside(rect, box(around)) : e.closest('.pan-mat') ? !inside(rect, frame) : rect.left < column.left - 0.5 || rect.right > column.right + 0.5) out.push(`"${text}" is cut`);
  }
  for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) if (words[i].e !== words[j].e && hit(words[i].rect, words[j].rect)) out.push(`"${words[i].text}" over "${words[j].text}"`);

  // nothing lies over a word or over the legend: pins, the bubble, the dotted line, Pan herself
  const clear = [...words.filter((w) => !w.e.closest('.pan-loi')), { text: 'the legend', e: legend, rect: box(legend) }];
  const cover = [...[...pan.querySelectorAll('.pan-ghim path')].filter(on).map((e) => ['a pin', box(e)]), ['the bubble', box(bubble)]];
  for (const [what, r] of cover) for (const w of clear) if (hit(r, w.rect)) out.push(`${what} over "${w.text}"`);
  const dots = [...pan.querySelectorAll('.pan-net g path')].find((e) => e.getClientRects().length);
  for (let s = 0; s <= dots.getTotalLength(); s += 2) {
    const p = dots.getPointAtLength(s).matrixTransform(dots.getScreenCTM());
    for (const w of clear) if (p.x > w.rect.left - 1 && p.x < w.rect.right + 1 && p.y > w.rect.top - 1 && p.y < w.rect.bottom + 1) out.push(`the dotted line over "${w.text}"`);
  }
  const img = [...pan.querySelectorAll('.pan-nguoi img')].find(on);
  await img.decode();
  const c = document.createElement('canvas');
  c.width = 190; c.height = 194;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, c.width, c.height);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  const b = box(img);
  const over = new Set();
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    if (data[(y * c.width + x) * 4 + 3] < 128) continue;
    const px = b.left + ((x + 0.5) * b.width) / c.width;
    const py = b.top + ((y + 0.5) * b.height) / c.height;
    if (px < 0 || px > W) over.add('Pan leaves the window');
    for (const w of [...clear, ...words]) if (px > w.rect.left && px < w.rect.right && py > w.rect.top && py < w.rect.bottom) over.add(`Pan over "${w.text}"`);
  }
  out.push(...over);

  // Hoàng Sa and Trường Sa
  const isles = [...pan.querySelectorAll('.pan-dao b')].filter(on);
  if (!pan.classList.contains('is-ep')) {
    if (isles.map((e) => e.textContent).join() !== 'Hoàng Sa,Trường Sa') out.push('an archipelago is missing');
    for (const e of isles) if (parseFloat(getComputedStyle(e).fontSize) < 11) out.push(`"${e.textContent}" is too small to read`);
  }
  return [...new Set(out)];
}

for (const file of HOMES) {
  for (const letters of [16, 32]) {
    test(`nothing sticks out, no word is cut or covered, Hoàng Sa and Trường Sa are there: ${file}, letters at ${letters * 6.25} %`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      // the letter size a visitor sets in the browser
      await (await page.context().newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: letters } });
      await page.goto(file);
      expect(await page.locator('.pan').evaluate((e) => getComputedStyle(e).fontSize)).toBe(`${letters}px`);
      await page.evaluate(() => document.fonts.ready);
      const bad = [];
      for (const width of [320, 360, 390, 767, 768, 1099, 1100, 1280, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        for (const side of ['vn', 'ep']) {
          await page.click(`[data-mat="${side}"]`);
          bad.push(...(await page.evaluate(faults)).map((f) => `${width} px, ${side}: ${f}`));
        }
      }
      expect(bad).toEqual([]);
    });
  }
}

test('a phone that reads the whole block asks for one pose of Pan, and for less than 120 kB in all', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const files = [];
  page.on('response', async (r) => { if (/\/pan/.test(r.url())) files.push({ name: r.url().split('/').pop(), size: (await r.body()).length }); });
  await page.goto('index.html');
  await look(page);
  await page.click('[data-mat="ep"]');
  await expect.poll(() => page.locator('.pan img:visible').evaluateAll((els) => els.every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
  await page.waitForLoadState('networkidle');
  const names = files.map((f) => f.name);
  expect(names.filter((n) => /^pan-(len|phai)/.test(n))).toEqual(['pan-len-570.webp']);
  expect(names).toEqual(expect.arrayContaining(['ban-do-viet-nam.svg', 'ban-do-ecopark.svg']));
  const total = files.reduce((n, f) => n + f.size, 0);
  console.log(`Pan's block at 390 px, 3x: ${files.length} files, ${total} bytes`);
  expect(total).toBeLessThan(120_000);
  await ctx.close();
});
