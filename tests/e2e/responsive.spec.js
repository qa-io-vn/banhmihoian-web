// Layout at every width a visitor may bring, from a small phone to a 4K monitor.
// ISTQB: boundary value analysis on each breakpoint of main.css (480/481, 700/701, 1023/1024, 1100/1101, 1279/1280,
// 1599/1600 and the big-screen steps), equivalence classes in between (390 phone, 768 tablet, 1440 laptop, 2560 QHD),
// and a checklist per page: nothing scrolls sideways, the header is one row or the phone menu, every text of a stamp
// stays inside the stamp's inner line, the menu's stamps leave no empty slot, the footer reaches the bottom.
import { test, expect, PAGES, isPhone } from './fixtures.js';

const WIDTHS = [360, 390, 480, 481, 600, 700, 701, 768, 900, 1023, 1024, 1100, 1101, 1279, 1280, 1440, 1599, 1600, 1920, 2560, 3840];
/** The width up to which the header shows the menu button and the hero stacks (main.css "tablets"). */
const TABLET = 1023;

/** Everything measured in the page, in on-screen pixels (getBoundingClientRect includes CSS zoom). */
function measure() {
  const de = document.documentElement;
  const zoom = parseFloat(getComputedStyle(document.querySelector('main')).zoom) || 1;
  const box = (el) => el.getBoundingClientRect();
  const textBox = (el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    return r.getBoundingClientRect();
  };
  const lines = (el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size;
  };
  const shown = (el) => !!el && getComputedStyle(el).display !== 'none' && box(el).width > 0;

  // header: the menu button, or every link, the language switch and the button on one row inside the window
  const btn = document.querySelector('.menu-btn');
  const navLinks = [...document.querySelectorAll('.nav-panel ul a')];
  const right = [...document.querySelectorAll('.nav-panel .lang, .nav-panel .r .btn')];
  const header = {
    burger: shown(btn),
    linesPerLink: shown(btn) ? 1 : Math.max(...navLinks.map(lines)),
    rowSpread: shown(btn) ? 0 : (() => {
      const mids = [...navLinks, ...right].map((e) => box(e).top + box(e).height / 2);
      return Math.max(...mids) - Math.min(...mids);
    })(),
    clipped: shown(btn) ? [] : right.filter((e) => e.scrollWidth > e.clientWidth + 1 || box(e).right > de.clientWidth + 0.5).map((e) => e.className),
  };

  // stamps: the text of every part stays within the inner line (outline-offset inside the stamp's edge)
  const outside = [];
  for (const card of document.querySelectorAll('.sheet .dish')) {
    const c = box(card);
    const inset = Math.max(0, -parseFloat(getComputedStyle(card).outlineOffset) * zoom) - 0.5;
    for (const el of card.querySelectorAll('.dn, .alt, .badge, .mainline, .amt, .ing li > span')) {
      const t = el.classList.contains('badge') ? box(el) : textBox(el);
      if (!t.width) continue;
      if (t.left < c.left + inset || t.right > c.right - inset) outside.push(`${card.querySelector('.nm')?.textContent}: ${el.className || el.textContent} ${Math.round(t.left - c.left)}..${Math.round(c.right - t.right)} (line ${Math.round(inset)})`);
    }
  }

  // the menu page's stamp sheet: every row of stamps spans the whole sheet (no empty slot)
  const gaps = [];
  for (const grid of document.querySelectorAll('.sheet .cards.full')) {
    const g = box(grid);
    const rows = new Map();
    for (const card of grid.children) {
      const r = box(card);
      const k = Math.round(r.top);
      const row = rows.get(k) || { l: Infinity, r: -Infinity };
      rows.set(k, { l: Math.min(row.l, r.left), r: Math.max(row.r, r.right) });
    }
    for (const [top, row] of rows) if (row.r - row.l < g.width - 2) gaps.push(`row at ${top}: ${Math.round(row.r - row.l)} of ${Math.round(g.width)}`);
  }

  // the hero: names beside the stamp sheet on wide screens, above it from the tablet width down
  const text = document.querySelector('.hero-text');
  const sheet = document.querySelector('.hero .sheet');
  const hero = text && sheet ? { stacked: box(sheet).top >= box(text).bottom - 1 } : null;

  const tagline = document.querySelector('.tagline .o');
  const hours = [...document.querySelectorAll('.hours td')].map(lines);
  const footer = document.querySelector('footer').getBoundingClientRect().bottom + window.scrollY;
  return {
    overflow: de.scrollWidth - de.clientWidth,
    header,
    outside,
    gaps,
    hero,
    taglineLines: tagline ? lines(tagline) : 1,
    hoursLines: Math.max(1, ...hours),
    containerShare: box(document.querySelector('main .w')).width / de.clientWidth,
    footerGap: Math.abs(footer - Math.max(window.innerHeight, de.scrollHeight)),
  };
}

test.describe('responsive layout', () => {
  test.beforeEach(({}, testInfo) => test.skip(isPhone(testInfo), 'sets its own window sizes; runs once, in the desktop project'));

  for (const w of WIDTHS) {
    test(`${w} px wide: every page`, async ({ page, problems }) => {
      await page.setViewportSize({ width: w, height: 900 });
      for (const p of PAGES) {
        await page.goto(p.file);
        await page.waitForLoadState('networkidle');
        const m = await page.evaluate(measure);
        const at = `${p.file} at ${w} px`;
        expect(m.overflow, `${at}: sideways overflow`).toBeLessThanOrEqual(0);
        expect(m.header.burger, `${at}: menu button shown only up to ${TABLET} px`).toBe(w <= TABLET);
        expect(m.header.linesPerLink, `${at}: a header link wraps`).toBe(1);
        expect(m.header.rowSpread, `${at}: the header is not one row`).toBeLessThanOrEqual(8);
        expect(m.header.clipped, `${at}: header items cut off`).toEqual([]);
        expect(m.outside, `${at}: text over a stamp's inner line`).toEqual([]);
        expect(m.gaps, `${at}: an empty slot in the menu's stamp sheet`).toEqual([]);
        if (m.hero) expect(m.hero.stacked, `${at}: hero stacked only up to ${TABLET} px`).toBe(w <= TABLET);
        if (w > 700) expect(m.taglineLines, `${at}: the second tagline breaks inside`).toBe(1);
        expect(m.hoursLines, `${at}: opening hours wrap`).toBe(1);
        expect(m.footerGap, `${at}: the footer does not reach the bottom`).toBeLessThanOrEqual(1);
        // a wide monitor: the page grows with it instead of sitting small in the middle
        if (w >= 1920) expect(m.containerShare, `${at}: content too narrow for the screen`).toBeGreaterThanOrEqual(0.6);
      }
      expect(problems).toEqual([]);
    });
  }

  test('1280 px keeps the design size (no zoom below 1600 px)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('index.html');
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('main')).zoom)).toBe('1');
    expect(await page.locator('main .w').first().evaluate((e) => e.getBoundingClientRect().width)).toBe(1200);
  });
});
