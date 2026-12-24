// Layout at every width a visitor may bring, from a small phone to a 4K monitor, and phones held sideways.
// ISTQB: boundary value analysis on each breakpoint of main.css (339/340, 369/370, 379/380, 389/390, 479/480, 699/700, 899/900,
// 1099/1100, 1279/1280, 1599/1600 and the big-screen steps), equivalence classes in between (390 phone, 768 tablet,
// 1440 laptop, 2560 QHD), and a checklist per page: nothing scrolls sideways, nothing is cut or lies over something else,
// the header is one row or the phone menu, everything to tap is large enough, the footer reaches the bottom.
import { test, expect, PAGES, FILLED, isPhone } from './fixtures.js';

const WIDTHS = [320, 339, 340, 360, 369, 370, 379, 380, 389, 390, 479, 480, 600, 699, 700, 768, 899, 900, 1024, 1099, 1100, 1279, 1280, 1440, 1599, 1600, 1920, 2560, 3200, 3840];
/** The width up to which the header shows the menu button and the hero stacks (main.css "computers"). */
const TABLET = 1099;

/** Everything measured in the page, in on-screen pixels (getBoundingClientRect includes CSS zoom). */
function measure() {
  const de = document.documentElement;
  const W = de.clientWidth;
  const box = (el) => el.getBoundingClientRect();
  /** The pieces of an element's visible text (words for screen readers left out). */
  const rects = (el) => {
    const out = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      if (!walk.currentNode.data.trim() || walk.currentNode.parentElement.closest('.sr-only')) continue;
      const r = document.createRange();
      r.selectNodeContents(walk.currentNode);
      out.push(...[...r.getClientRects()].filter((x) => x.width > 1));
    }
    return out;
  };
  const textBox = (el) => {
    const all = rects(el);
    return { left: Math.min(...all.map((r) => r.left)), right: Math.max(...all.map((r) => r.right)), top: Math.min(...all.map((r) => r.top)), bottom: Math.max(...all.map((r) => r.bottom)) };
  };
  const lines = (el) => {
    let n = 0;
    let bottom = -Infinity;
    for (const r of rects(el).sort((a, b) => a.top - b.top)) {
      if (r.top + r.height / 2 > bottom) n++;
      bottom = Math.max(bottom, r.bottom);
    }
    return n;
  };
  const shown = (el) => !!el && el.checkVisibility() && box(el).width > 1;
  const name = (el) => `${el.tagName.toLowerCase()}.${el.className || ''} "${(el.textContent || el.alt || '').trim().slice(0, 30)}"`;
  const hit = (a, b, tol = 1) => a.left < b.right - tol && b.left < a.right - tol && a.top < b.bottom - tol && b.top < a.bottom - tol;

  // text: every line of every text stays inside the window, no box cuts its own text off
  const cut = [];
  for (const el of document.querySelectorAll('h1, h2, h3, p, li, a, .amt, .addr, .big')) {
    if (!shown(el) || el.closest('.sr-only, .skip')) continue;
    for (const r of rects(el)) if (r.left < -0.5 || r.right > W + 0.5) cut.push(`${name(el)} ${Math.round(r.left)}..${Math.round(r.right)}`);
    const over = getComputedStyle(el).overflow;
    if (over !== 'visible' && el.scrollWidth > el.clientWidth + 1) cut.push(`${name(el)} is cut off`);
  }

  // pairs that stand side by side never touch: name and price of a row, price and seal, neighbours in a row of prices, numbers and their column
  const clash = [];
  for (const row of document.querySelectorAll('.row')) {
    const price = row.querySelector('.amt');
    if (price) for (const r of rects(row.querySelector('h3'))) if (hit(r, box(price))) clash.push(`name and price of "${row.querySelector('h3').textContent}"`);
    const cells = [...row.children].filter(shown);
    if (row.querySelector('.cau8') && shown(row.querySelector('.cau8'))) for (const a of cells) for (const b of cells) if (a !== b && hit(box(a), box(b))) clash.push(`${name(a)} over ${name(b)}`);
  }
  for (const sel of ['.tems .o:not(.feat) .amt', '.ly h3', '.ly .alt', '.nav-panel ul a', '.foot-links a', '.side a', '.cta .btn', '.chips li']) {
    const all = [...document.querySelectorAll(sel)].filter(shown);
    for (let i = 1; i < all.length; i++) if (hit(textBox(all[i - 1]), textBox(all[i]))) clash.push(`${sel}: ${name(all[i - 1])} and ${name(all[i])}`);
  }
  for (const b of document.querySelectorAll('.big')) if (textBox(b).right > box(b.parentElement).right + 1) clash.push(`${name(b)} is wider than its column`);
  const seal = [...document.querySelectorAll('img.nen-thu')].find(shown);
  const feat = seal ? { beside: Math.abs((box(seal).top + box(seal).bottom) / 2 - (() => { const r = box(document.querySelector('.o.feat .amt')); return (r.top + r.bottom) / 2; })()) < 6, inside: box(seal).right <= box(document.querySelector('.o.feat')).right - 8 } : null;

  // header: the menu button, or every link, the language switch and the button on one row inside the window
  const btn = document.querySelector('.menu-btn');
  const navLinks = [...document.querySelectorAll('.nav-panel ul a')];
  const right = [...document.querySelectorAll('.nav-panel .lang, .nav-panel .r .btn')];
  const burger = shown(btn);
  const mids = [...navLinks, ...right].map((e) => box(e).top + box(e).height / 2);
  const header = { burger, linesPerLink: burger ? 1 : Math.max(...navLinks.map(lines)), rowSpread: burger ? 0 : Math.max(...mids) - Math.min(...mids) };

  // what a finger must hit: at least 44 px high and 44 px wide (the one-word link "Menu" of the English pages was 43 px wide)
  const small = [...document.querySelectorAll('a, button')].filter((e) => shown(e) && !e.closest('.skip')).filter((e) => box(e).height < 43.5 || box(e).width < 43.5).map((e) => `${name(e)} ${Math.round(box(e).width)}x${Math.round(box(e).height)}`);

  // the hero: names beside the stamps on computers, above them on smaller screens; the House Special exactly once (.lon on phones, the dark panel on wider screens)
  const text = document.querySelector('.hero .cta');
  const sheet = document.querySelector('.hero .tems');
  const hero = text && sheet ? { stacked: box(sheet).top >= box(text).bottom - 1, large: shown(document.querySelector('.lon')), panel: shown(document.querySelector('.tems .o.feat')), others: shown(document.querySelector('.tems .o:not(.feat)')) } : null;

  const footer = document.querySelector('footer').getBoundingClientRect().bottom + window.scrollY;
  return {
    overflow: de.scrollWidth - W,
    cut, clash, feat, header, small, hero,
    bigLines: Math.max(1, ...[...document.querySelectorAll('.big, .amt')].filter(shown).map(lines)),
    containerShare: box(document.querySelector('main .w')).width / W,
    footerGap: Math.abs(footer - Math.max(window.innerHeight, de.scrollHeight)),
  };
}

test.describe('responsive layout', () => {
  test.beforeEach(({}, testInfo) => test.skip(isPhone(testInfo), 'sets its own window sizes; runs once, in the desktop project'));

  for (const w of WIDTHS) {
    test(`${w} px wide: every page`, async ({ page, problems }) => {
      await page.setViewportSize({ width: w, height: 900 });
      for (const p of [...PAGES, { file: 'khong-co-trang-nay.html' }]) {
        await page.goto(p.file);
        await page.waitForLoadState('networkidle');
        await page.evaluate(() => document.fonts.ready);
        const m = await page.evaluate(measure);
        const at = `${p.file} at ${w} px`;
        expect(m.overflow, `${at}: sideways overflow`).toBeLessThanOrEqual(0);
        expect(m.cut, `${at}: text outside the window or cut off`).toEqual([]);
        expect(m.clash, `${at}: things lie over each other`).toEqual([]);
        expect(m.header.burger, `${at}: menu button shown only up to ${TABLET} px`).toBe(w <= TABLET);
        expect(m.header.linesPerLink, `${at}: a header link wraps`).toBe(1);
        expect(m.header.rowSpread, `${at}: the header is not one row`).toBeLessThanOrEqual(8);
        expect(m.small, `${at}: too small to tap`).toEqual([]);
        expect(m.bigLines, `${at}: hours, phone or a price wrap`).toBe(1);
        if (m.hero) expect(m.hero, `${at}: hero`).toEqual({ stacked: w <= TABLET, large: w < 700, panel: w >= 700, others: true });
        if (m.feat) expect(m.feat, `${at}: the seal stands right of the price, inside the panel`).toEqual({ beside: true, inside: true });
        expect(m.footerGap, `${at}: the footer does not reach the bottom`).toBeLessThanOrEqual(1);
        // a wide monitor: the page grows with it instead of sitting small in the middle
        if (w >= 1920) expect(m.containerShare, `${at}: content too narrow for the screen`).toBeGreaterThanOrEqual(0.6);
      }
      expect(problems.filter((x) => !x.includes('status of 404'))).toEqual([]);
    });
  }

  for (const [w, h] of [[568, 320], [667, 375], [844, 390], [932, 430]]) {
    test(`a phone held sideways, ${w} x ${h}: name and way to the menu in the first screen or just below it`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      for (const p of PAGES) {
        await page.goto(p.file);
        const m = await page.evaluate(measure);
        expect(m.overflow, p.file).toBeLessThanOrEqual(0);
        expect(m.cut, p.file).toEqual([]);
        expect(m.clash, p.file).toEqual([]);
        expect(m.small, p.file).toEqual([]);
      }
      await page.goto('index.html');
      const name = await page.locator('h1 .chu').boundingBox();
      expect(name.y + name.height).toBeLessThan(h);
      const way = await page.locator('.hero .cta a').first().boundingBox();
      expect(way.y).toBeLessThan(h);
    });
  }

  for (const w of [320, 390, 768, 1100, 1440]) {
    test(`other data (a loaf without artwork, two rows of hours, more links) at ${w} px: nothing cut, nothing over something else`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      for (const p of PAGES) {
        await page.goto(FILLED + p.file);
        await page.evaluate(() => document.fonts.ready);
        const m = await page.evaluate(measure);
        expect(m.overflow, p.file).toBeLessThanOrEqual(0);
        expect(m.cut, p.file).toEqual([]);
        expect(m.clash, p.file).toEqual([]);
      }
    });
  }

  test('the open menu at 320 and 768 px: the head stays where it was, every link, both languages and the directions fit under it', async ({ page }) => {
    for (const [w, f] of [[320, 'index.html'], [320, 'en/index.html'], [768, 'thuc-don.html']]) {
      await page.setViewportSize({ width: w, height: 568 });
      await page.goto(f);
      const tops = () => page.locator('.logo, .menu-btn').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
      const closed = await tops();
      expect(Math.min(...closed)).toBeGreaterThanOrEqual(12);
      await page.locator('.menu-btn').click();
      expect(await tops()).toEqual(closed);
      const btn = await page.locator('.menu-btn').boundingBox();
      expect((await page.locator('#site-nav').boundingBox()).y).toBeGreaterThanOrEqual(btn.y + btn.height + 8);
      const m = await page.evaluate(measure);
      expect(m.overflow).toBeLessThanOrEqual(0);
      expect(m.cut).toEqual([]);
      expect(m.small).toEqual([]);
    }
  });

  test('a 1280 px window at 200 % browser zoom: everything there, no scrolling sideways (WCAG 1.4.4; 320 px above covers 400 %, 1.4.10)', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 900 });
    for (const p of PAGES) {
      await page.goto(p.file);
      const m = await page.evaluate(measure);
      expect(m.overflow, p.file).toBeLessThanOrEqual(0);
      expect(m.cut, p.file).toEqual([]);
    }
  });

  test('1440 px keeps the design size of the mock-up (no zoom below 1600 px, 1120 px of content)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('index.html');
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('main')).zoom)).toBe('1');
    expect(await page.locator('main .w').first().evaluate((e) => [e.getBoundingClientRect().left, e.getBoundingClientRect().width])).toEqual([120, 1200]);
    // the places of the mock-up: name left, stamps right, the dark panel, the seal
    const at = async (sel) => page.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return [r.left, r.width].map(Math.round); });
    expect(await at('h1 .chu')).toEqual([160, 476]);
    expect((await at('.o.feat .tem'))[1]).toBe(204);
    expect((await at('.nen-thu'))[1]).toBe(54);
  });

  test('390 px, the calm first screen (version A, chosen by the owner 2026-12-24): name, one large stamp, one button, the rest two by two', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('index.html');
    await page.evaluate(() => document.fonts.ready);
    const box = (sel) => page.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top + window.scrollY, r.width].map(Math.round); });
    expect(await box('h1 .chu')).toEqual([20, 80, 350]);
    const near = ([, y], want) => expect(Math.abs(y - want)).toBeLessThanOrEqual(3);
    const lon = await box('.lon');
    near(lon, 279);
    expect(Math.abs(lon[0] + lon[2] / 2 - 195)).toBeLessThanOrEqual(1); // in the middle
    expect(lon[2]).toBeGreaterThanOrEqual(190);
    const [acc, line] = [await box('.cta .acc'), await box('.cta .line')];
    expect(acc[2]).toBe(350);
    expect(line[1]).toBeGreaterThan(acc[1]);
    const tops = await page.locator('.tems .o:not(.feat)').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(tops[0]).toBe(tops[1]);
    expect(tops[2]).toBe(tops[3]);
    expect(tops[2]).toBeGreaterThan(tops[0]);
  });

  test('the menu button stands whole in the first screen of common phones', async ({ page }) => {
    for (const [w, h] of [[320, 568], [375, 553], [390, 664], [393, 667], [430, 739]]) {
      await page.setViewportSize({ width: w, height: h });
      for (const f of ['index.html', 'en/index.html']) {
        await page.goto(f);
        const b = await page.locator('.hero .cta .acc').boundingBox();
        expect(b.y + b.height, `${f} at ${w} x ${h}`).toBeLessThanOrEqual(h);
      }
    }
  });
});
