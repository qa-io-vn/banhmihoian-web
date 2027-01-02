// Home: Pan and the stamp that turns over. ISTQB: state transitions (turning, stopped, a side chosen, off the screen, hidden tab, focus
// on the card) with the page's clock in our hands; boundary values (the last millisecond before a turn, each side of every step of
// pan.css, letters at 200 %); equivalence classes (both languages, both sides, day and night, with and without script or motion).
// It opens its own sizes and themes, so it runs once, in the desktop project. Order of the parts: content.spec.js. CSP and the one
// new outside address: security.spec.js. Sharpness of the pictures: performance.spec.js. Vietnamese side on every width: responsive.spec.js too.
import { existsSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import sharp from 'sharp';
import { test, expect, PAGES, FILLED, EMPTY, shopTime, isPhone } from './fixtures.js';

const HOMES = ['index.html', 'en/index.html'];
const WORDS = {
  'index.html': { stop: 'Dừng lật bản đồ', go: 'Cho bản đồ tự lật', vn: /^Bản đồ Việt Nam/, ep: 'Bản đồ khu có ba quán trong Ecopark: phía nam công viên hồ Thiên Nga, giữa West Bay và trường Edison' },
  'en/index.html': { stop: 'Stop turning the map', go: 'Let the map turn by itself', vn: /^Map of Vietnam/, ep: 'Map of the part of Ecopark with the three shops: south of Swan Lake park, between West Bay and Edison School' },
};
/** Where the pins stand, in the units of the maps: the quarter of the shops in Việt Nam, each shop in Ecopark. */
const PLACES = { vn: [446, 183], xoday: [801, 624], oola: [389, 838], banhmi: [362, 674] };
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

  test('a phone held sideways with letters at 200 %: 40 % of the card never fits on the screen, so half a screen full of it is enough', async ({ page }) => {
    await (await page.context().newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: 32 } });
    await page.setViewportSize({ width: 844, height: 390 });
    await open(page);
    /** Puts the top of the card at this share of the window's height. */
    const top = (share) => page.locator('.pan-the').evaluate((e, s) => window.scrollBy({ top: e.getBoundingClientRect().top - s * window.innerHeight, behavior: 'instant' }), share);
    expect(await page.locator('.pan-the').evaluate((e) => window.innerHeight / e.getBoundingClientRect().height)).toBeLessThan(0.4);
    await top(0.75); // a quarter of the screen
    await resting(page);
    await look(page);
    await turning(page);
    await page.clock.runFor(5_000);
    expect(await shown(page)).toBe('ep');
    await top(0.75);
    await resting(page);
    await leave(page);
    await resting(page);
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
    await expect(link(page)).toBeVisible();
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

/**
 * Goes through a turn 10 ms at a time, the page's animations held still at each step, and writes down which side lies under the middle
 * of the card ("nothing": only the red ground). Starts with a press on `first`; at `backAt` ms the other button is pressed.
 */
function filmTurn({ first, backAt }) {
  const pan = document.querySelector('.pan');
  const box = pan.querySelector('.pan-the').getBoundingClientRect();
  const seen = [];
  const reached = [];
  const onTop = [];
  const dotted = [];
  const line = [...pan.querySelectorAll('.pan-net')].find((e) => getComputedStyle(e).display !== 'none').querySelectorAll('mask path');
  const press = (side) => pan.querySelector(`[data-mat="${side}"]`).click();
  const film = (until) => {
    const moving = document.getAnimations().filter((a) => pan.contains(a.effect.target));
    for (const a of moving) a.pause();
    const from = new Map(moving.map((a) => [a, a.currentTime ?? 0]));
    for (let ms = 0; ms <= until; ms += 10) {
      for (const a of moving) a.currentTime = from.get(a) + ms;
      // the licence link must not take the focus on a side that is going
      const licence = pan.querySelector('.pan-nguon');
      licence.focus({ preventScroll: true });
      reached.push(document.activeElement === licence);
      document.activeElement.blur();
      // "inert" keeps the keyboard out, and the question below too: off for the moment of asking
      const inert = [...pan.querySelectorAll('.pan-mat')].filter((e) => e.inert);
      for (const e of inert) e.inert = false;
      // the side itself, not what stands on it: Chromium finds the map even from behind, where it draws nothing
      seen.push(document.elementsFromPoint(box.x + box.width / 2, box.y + box.height / 2).find((e) => e.matches('.pan-mat'))?.classList[1] ?? 'nothing');
      for (const e of inert) e.inert = true;
      onTop.push([...pan.querySelectorAll('.pan-mat')].sort((a, b) => getComputedStyle(b).zIndex - getComputedStyle(a).zIndex)[0].classList[1]);
      dotted.push([...line].some((e) => parseFloat(getComputedStyle(e).strokeDashoffset) < 1));
    }
  };
  press(first);
  film(backAt ?? 800);
  const turnsBack = seen.length;
  if (backAt) {
    press(first === 'ep' ? 'vn' : 'ep');
    film(800);
  }
  for (const a of document.getAnimations()) if (pan.contains(a.effect.target)) a.finish();
  const state = [...pan.querySelectorAll('.pan-mat')].map((e) => getComputedStyle(e).visibility);
  return { seen, onTop, dotted, reached, turnsBack, state };
}

test.describe('the turn itself', () => {
  for (const width of [390, 1280]) {
    test(`a side of the stamp is in front of the visitor at every moment, also when the turn is called back (${width} px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      await look(page);
      let front = 'vn';
      for (const backAt of [null, null, 100, 300, 340, 400, 600, 790]) {
        const first = front === 'vn' ? 'ep' : 'vn';
        const { seen, onTop, dotted, reached, turnsBack, state } = await page.evaluate(filmTurn, { first, backAt });
        const name = `${front} to ${first}${backAt ? `, called back at ${backAt} ms` : ''}`;
        expect(seen.length, name).toBeGreaterThan(80);
        expect(seen.filter((s) => s === 'nothing').length, `${name}: moments without a stamp`).toBe(0);
        if (!backAt) {
          expect(seen.filter((s, i) => s !== seen[i - 1]), name).toEqual([front, first]); // one change, no flicker
          expect(onTop, `${name}: the same side is on top, for a browser that draws backs too`).toEqual(seen);
        }
        for (const way of [dotted.slice(0, turnsBack), dotted.slice(turnsBack)]) expect(way.slice(0, 65).some(Boolean), `${name}: the dotted line waits for the map`).toBe(false);
        const last = backAt ? front : first;
        expect(seen.at(-1), name).toBe(last);
        // the licence link is there for the keyboard as soon as Ecopark begins to come (10 ms), and gone as soon as it is sent away (0 ms)
        expect(reached.slice(first === 'ep' ? 1 : 0, turnsBack).every((r) => r === (first === 'ep')), `${name}: the link`).toBe(true);
        expect(reached.slice(turnsBack).every((r) => r === (last === 'ep')), `${name}: the link, on the way back`).toBe(true);
        expect(state, `${name}: the side turned away is hidden in the end`).toEqual(last === 'ep' ? ['hidden', 'visible'] : ['visible', 'hidden']);
        front = last;
      }
    });
  }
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
async function faults(places) {
  const out = [];
  const pan = document.querySelector('.pan');
  const box = (e) => e.getBoundingClientRect();
  const on = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  const inside = (a, b) => a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && a.top >= b.top - 0.5 && a.bottom <= b.bottom + 0.5;
  const W = document.documentElement.clientWidth;
  const ep = pan.classList.contains('is-ep');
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
  const credit = pan.querySelector('.pan-nguon');
  const ground = box(credit.firstElementChild);
  if (ep) {
    // the words "© OpenStreetMap" lie on the map: on paper of their own, which is not the whole of what a finger can hit
    if (!inside(ground, frame)) out.push('the credit leaves the frame');
    if (hit(ground, box(legend))) out.push('the credit over the legend');
    if (getComputedStyle(credit.firstElementChild).backgroundColor !== 'rgb(255, 251, 243)' || getComputedStyle(credit).backgroundColor !== 'rgba(0, 0, 0, 0)') out.push('the credit has not its own small ground');
    if (parseFloat(getComputedStyle(credit.firstElementChild).fontSize) < 11) out.push('the credit is too small to read');
    if (box(credit).height < 44 || !inside(ground, box(credit))) out.push('the credit is too small for a finger');
  }

  // the pins: each tip on its place, each head (a circle; the logo in it is .8 of its width) whole and free
  const map = box([...pan.querySelectorAll('.pan-bd')].find(on));
  const pins = [...pan.querySelectorAll('.pan-ghim')].filter(on).map((e) => {
    const name = e.classList[1].slice(2);
    const drop = e.querySelector('path');
    const tip = new DOMPoint(0, 0).matrixTransform(drop.getScreenCTM());
    const logo = box(e.querySelector('img'));
    const u = map.width / 1660;
    if (Math.hypot(map.left + (places[name][0] + (ep ? 420 : 210)) * u - tip.x, map.top + (places[name][1] + 40) * u - tip.y) > 1) out.push(`the pin ${name} is not on its place`);
    const own = e.classList.contains('minh');
    if (getComputedStyle(drop).fill !== (!own ? 'rgb(255, 251, 243)' : ep ? 'rgb(240, 207, 134)' : 'rgb(168, 67, 47)')) out.push(`the pin ${name} has another colour`); // paper; this shop: gold on the red quarter, red on Việt Nam
    return { name, own, drop, tip, x: logo.x + logo.width / 2, y: logo.y + logo.height / 2, r: logo.width / 1.6 };
  });
  if (pins.map((p) => p.name).join() !== (ep ? 'xoday,oola,banhmi' : 'vn')) out.push('a pin is missing');
  for (const p of pins) {
    if (!inside({ left: p.x - p.r, right: p.x + p.r, top: p.y - p.r, bottom: p.y + p.r }, frame)) out.push(`the head of the pin ${p.name} is cut`);
    for (const [what, r] of [['the legend', box(legend)], ['the bubble', box(bubble)], ...(ep ? [['the credit', ground]] : [])]) {
      if (Math.hypot(Math.max(r.left - p.x, p.x - r.right, 0), Math.max(r.top - p.y, p.y - r.bottom, 0)) < p.r + 1) out.push(`${what} over the head of the pin ${p.name}`);
    }
    for (const q of pins) for (let a = 0; q !== p && a < 360; a += 10) {
      const at = new DOMPoint(p.x + p.r * Math.cos((a * Math.PI) / 180), p.y + p.r * Math.sin((a * Math.PI) / 180)).matrixTransform(q.drop.getScreenCTM().inverse());
      if (q.drop.isPointInFill(at) || q.drop.isPointInStroke(at)) out.push(`the pin ${q.name} over the head of the pin ${p.name}`);
    }
  }
  for (const { text, e, rect } of words) {
    if (rect.left < 0 || rect.right > W) out.push(`"${text}" leaves the window`);
    const around = e.closest('button, .pan-cg, .pan-loi, .pan-o');
    const column = box(pan.querySelector('.pan-chu'));
    if (around ? !inside(rect, box(around)) : e.closest('.pan-mat') ? !inside(rect, frame) : rect.left < column.left - 0.5 || rect.right > column.right + 0.5) out.push(`"${text}" is cut`);
  }
  for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) if (words[i].e !== words[j].e && hit(words[i].rect, words[j].rect)) out.push(`"${words[i].text}" over "${words[j].text}"`);

  // nothing lies over a word or over the legend: pins, the bubble, the dotted line, Pan herself
  const clear = [...words.filter((w) => !w.e.closest('.pan-loi')), { text: 'the legend', rect: box(legend) }, ...(ep ? [{ text: 'the ground of the credit', rect: ground }] : [])];
  const cover = [...[...pan.querySelectorAll('.pan-ghim path')].filter(on).map((e) => ['a pin', box(e)]), ['the bubble', box(bubble)]];
  for (const [what, r] of cover) for (const w of clear) if (hit(r, w.rect)) out.push(`${what} over "${w.text}"`);
  const dots = [...pan.querySelectorAll('.pan-net g path')].find((e) => e.getClientRects().length);
  for (let s = 0; s <= dots.getTotalLength(); s += 2) {
    const p = dots.getPointAtLength(s).matrixTransform(dots.getScreenCTM());
    for (const w of clear) if (p.x > w.rect.left - 1 && p.x < w.rect.right + 1 && p.y > w.rect.top - 1 && p.y < w.rect.bottom + 1) out.push(`the dotted line over "${w.text}"`);
    for (const q of pins) if (Math.hypot(p.x - q.x, p.y - q.y) < q.r) out.push(`the dotted line over the head of the pin ${q.name}`);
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
  const right = img.matches('.p-phai'); // she points to the right, or up with the hand on the right
  let finger = null;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    if (data[(y * c.width + x) * 4 + 3] < 128) continue;
    const px = b.left + ((x + 0.5) * b.width) / c.width;
    const py = b.top + ((y + 0.5) * b.height) / c.height;
    if (px < 0 || px > W) over.add('Pan leaves the window');
    if (right ? !finger || px > finger.x : !finger && x > 0.75 * c.width) finger = { x: px, y: py };
    for (const q of pins) if (Math.hypot(px - q.x, py - q.y) < q.r) over.add(`Pan over the head of the pin ${q.name}`);
    for (const w of [...clear, ...words]) if (px > w.rect.left && px < w.rect.right && py > w.rect.top && py < w.rect.bottom) over.add(`Pan over "${w.text}"`);
  }
  out.push(...over);

  // the dotted line starts just off the finger (a tenth of Pan's width) and ends just short of the pin of this shop (some tenths of the card's em)
  const [start, end] = [0, dots.getTotalLength()].map((s) => dots.getPointAtLength(s).matrixTransform(dots.getScreenCTM()));
  const gap = (a, c) => Math.hypot(a.x - c.x, a.y - c.y);
  const off = gap(start, finger) / b.width;
  const short = gap(end, pins.find((p) => p.own).tip) / dots.getScreenCTM().a;
  if (off < 0.02 || off > 0.1) out.push(`the dotted line starts ${off.toFixed(2)} of Pan's width from her finger`);
  if (short < 8 || short > (ep ? 11 : 16)) out.push(`the dotted line ends ${short.toFixed(1)} from the pin of this shop`);

  // Hoàng Sa and Trường Sa
  const isles = [...pan.querySelectorAll('.pan-dao b')].filter(on);
  if (!ep) {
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
          bad.push(...(await page.evaluate(faults, PLACES)).map((f) => `${width} px, ${side}: ${f}`));
        }
      }
      expect(bad).toEqual([]);
    });
  }
}

/** What the legends say, and for every row a spot in the middle of that part of the map, in the units of the map. */
const PARTS = {
  vn: { 'Miền Bắc|North': [383, 130], 'Miền Trung|Central': [577, 602], 'Miền Nam|South': [488, 726] },
  ep: { 'Khu có ba quán|Our three shops': [404, 599], 'Hồ Thiên Nga|Swan Lake': [486, 324], 'West Bay|West Bay': [301, 694], 'Aqua Bay|Aqua Bay': [771, 331], 'Sân bóng Edison|Edison football pitch': [942, 635], 'Trường Edison|Edison School': [870, 749] },
};
for (const [n, file] of HOMES.entries()) {
  test(`every row of a legend has the colour of the part of the map that it names (${file})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(file);
    for (const side of ['vn', 'ep']) {
      await page.click(`[data-mat="${side}"]`);
      const want = Object.entries(PARTS[side]).map(([words, spot]) => [words.split('|')[n], spot]);
      const { rows, painted } = await page.locator(`.pan-mat.${side}`).evaluate(async (e, { spots, left }) => {
        const map = e.querySelector('.pan-bd');
        await map.decode();
        const c = Object.assign(document.createElement('canvas'), { width: 1660, height: 1480 }); // one point for one unit
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(map, 0, 0, c.width, c.height);
        return {
          rows: [...e.querySelectorAll('.pan-cg li')].filter((li) => !li.querySelector('.m-ghim')).map((li) => [li.textContent, getComputedStyle(li.querySelector('i')).backgroundColor]), // the pin is not a part of the map
          painted: spots.map(([x, y]) => `rgb(${[...g.getImageData(x + left, y + 40, 1, 1).data].slice(0, 3).join(', ')})`),
        };
      }, { spots: want.map(([, spot]) => spot), left: side === 'ep' ? 420 : 210 });
      expect(rows, side).toEqual(want.map(([words], i) => [words, painted[i]]));
    }
  });
}

/** What is wrong with the teeth of the stamp, by its pixels: along a line just inside each edge, where does the ground show? `across` and `down`: the steps from corner to corner. */
async function teeth(page, r, across, down) {
  const card = await page.locator('.pan-the').evaluate((e) => {
    for (const over of document.querySelectorAll('.pan-nguoi, .pan-loi, .pan-net')) over.style.visibility = 'hidden';
    e.scrollIntoView({ block: 'center', behavior: 'instant' });
    window.scrollTo({ top: Math.round(window.scrollY), behavior: 'instant' });
    const b = e.getBoundingClientRect();
    return { x: b.x, y: b.y, width: b.width, height: b.height, dpr: window.devicePixelRatio };
  });
  const { data, info } = await sharp(await page.screenshot()).raw().toBuffer({ resolveWithObject: true });
  const ground = (x, y) => data[(y * info.width + x) * info.channels + 1] < 150; // green: paper 251, the red field 67
  const [left, top, right, bottom] = [card.x, card.y, card.x + card.width, card.y + card.height].map((v) => Math.round(v * card.dpr));
  const inside = Math.round(0.6 * card.dpr);
  const radius = r * card.width * card.dpr;
  const edges = {
    top: [across, right - left, (i) => ground(left + i, top + inside)], bottom: [across, right - left, (i) => ground(left + i, bottom - 1 - inside)],
    left: [down, bottom - top, (i) => ground(left + inside, top + i)], right: [down, bottom - top, (i) => ground(right - 1 - inside, top + i)],
  };
  const out = [];
  for (const [edge, [steps, length, open]] of Object.entries(edges)) {
    const holes = [];
    for (let i = 0; i < length; i++) if (open(i)) { if (i && open(i - 1)) holes.at(-1)[1] = i + 1; else holes.push([i, i + 1]); }
    if (holes.length !== steps + 1) { out.push(`${edge}: ${holes.length} holes, not ${steps + 1}`); continue; }
    holes.forEach(([from, to], i) => {
      const at = (i * length) / steps;
      const want = [Math.max(0, at - 0.97 * radius), Math.min(length, at + 0.97 * radius)]; // on a corner: the half of a hole that lies on the card
      if (Math.abs(from - want[0]) > 1.5 * card.dpr || Math.abs(to - want[1]) > 1.5 * card.dpr) out.push(`${edge}: hole ${i} from ${from} to ${to}, not ${want.map(Math.round).join(' to ')}`);
    });
  }
  return out;
}

/** The holes down the right edge, in a quarter of its height, while the card turns: held a moment after it stood on its edge. */
async function holesInTurn(page) {
  const card = await page.locator('.pan-the').evaluate((e) => {
    e.scrollIntoView({ block: 'center', behavior: 'instant' });
    const b = e.getBoundingClientRect();
    return { y: b.y, height: b.height, dpr: window.devicePixelRatio };
  });
  await page.click('[data-mat="ep"]');
  let png;
  for (const ms of [330, 440]) {
    await page.evaluate((t) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; } }, ms);
    png = await page.screenshot(); // the first one too: each moment must be painted
  }
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  const ground = (x, y) => data[(y * info.width + x) * info.channels + 1] < 150;
  const rows = Array.from({ length: Math.round((card.height * card.dpr) / 4) }, (_, i) => Math.round((card.y + card.height / 4) * card.dpr) + i);
  let x = info.width - 1;
  while (x > 0 && rows.filter((y) => !ground(x, y)).length < rows.length / 5) x--;
  return rows.filter((y) => ground(x - 3, y) && !ground(x - 3, y - 1)).length;
}

test('the teeth of the stamp: round holes at even steps along all four edges, one on every corner, on both sides, and still there during a turn', async ({ browser, baseURL, playwright }) => {
  test.setTimeout(90_000);
  // Safari, the browser of every iPhone, had closed the last edge: it rounds the tile of a repeated background to whole pixels. Its engine
  // is measured where it is installed (pnpm exec playwright install webkit); Chromium alone would not have seen it, so the paper may not be tiled at all, nor masked (below).
  const webkit = existsSync(playwright.webkit.executablePath()) ? await playwright.webkit.launch() : null;
  if (!webkit) test.info().annotations.push({ type: 'not measured', description: 'WebKit is not installed here' });
  const bad = [];
  for (const engine of [browser, webkit].filter(Boolean)) {
    for (const [width, height, deviceScaleFactor, r, across, down] of [[402, 874, 3, 0.6 / 35, 19, 28], [834, 1194, 2, 0.7 / 70, 33, 24], [1440, 900, 2, 0.7 / 70, 33, 24]]) {
      const ctx = await engine.newContext({ baseURL, viewport: { width, height }, deviceScaleFactor, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.goto('index.html');
      for (const side of ['vn', 'ep']) {
        await page.click(`[data-mat="${side}"]`);
        bad.push(...(await teeth(page, r, across, down)).map((f) => `${engine.browserType().name()}, ${width} px, ${side}, ${f}`));
        if (await page.locator(`.pan-mat.${side}`).evaluate((e) => getComputedStyle(e).backgroundImage !== 'none' || !!e.querySelector('.pan-rang mask'))) bad.push(`${side}: the paper is a background or has a mask again, it is no longer a plain outline (.pan-rang)`);
      }
      await ctx.close();
    }
    // in the same engine the sides of a stamp cut by a mask had no holes while the card turned, only at rest (seen with the site's own CSP, not with bypassCSP)
    const ctx = await engine.newContext({ baseURL, viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    await page.goto('index.html');
    const holes = await holesInTurn(page);
    if (holes < 6 || holes > 8) bad.push(`${engine.browserType().name()}, in the middle of a turn: ${holes} holes in a quarter of the right edge, not 7`);
    await ctx.close();
  }
  await webkit?.close();
  expect(bad).toEqual([]);
});

test('on paper: the colours of the legend are printed, the stamp is not cut by the end of a page, no buttons', async ({ page }) => {
  await page.goto('index.html');
  await page.emulateMedia({ media: 'print' });
  const keys = await page.locator('.pan-cg i').evaluateAll((els) => els.map((e) => getComputedStyle(e).printColorAdjust));
  expect(keys).toEqual(Array(10).fill('exact')); // browsers leave backgrounds out unless told
  expect(await page.locator('.pan-san').evaluate((e) => getComputedStyle(e).breakInside)).toBe('avoid');
  await expect(page.locator('.pan-nut')).toBeHidden();
});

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
