// The keyboard focus ring, as it is painted. ISTQB: equivalence classes of the ground a control stands on (red field, cream or
// dark paper, dark-red panel), of the control (link, filled button, outlined button, the pills of the language switch and of the
// menu page, stamp links, the skip link) and of the theme (light, dark); decision: ring colour against the colour right next to it.
// WCAG 2.4.7 and 1.4.11: a ring is there and has 3:1 against its neighbourhood. Regression: a ring drawn in the text colour of a
// filled button was red on red and cream on cream, and the old test (outline-style solid, 2 px wide) could not see it.
import sharp from 'sharp';
import { test, expect } from './fixtures.js';

const lum = ([r, g, b]) => {
  const f = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);

/** The pixels over the top edge of the focused element: the colours of the ring and of the ground next to it, at three places along the edge. */
async function strip(page, box, from, to) {
  const x0 = Math.max(0, Math.floor(box.x));
  const y0 = Math.max(0, Math.floor(box.y + from));
  const w = Math.max(3, Math.min(Math.ceil(box.width), 600));
  const png = await page.screenshot({ clip: { x: x0, y: y0, width: w, height: Math.ceil(box.y + to) - y0 } });
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  return (y, share) => {
    const i = (Math.min(info.height - 1, Math.max(0, Math.round(y) - y0)) * info.width + Math.min(info.width - 1, Math.floor(info.width * share))) * info.channels;
    return [data[i], data[i + 1], data[i + 2]];
  };
}

/** Tab through a page and measure the ring of every stop; on a phone the menu button is opened with the keyboard when it is reached. Returns [{ name, ratio, painted }]. */
async function stops(page, max = 60) {
  const out = [];
  let first = null;
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    const el = page.locator(':focus');
    if ((await el.count()) !== 1) break;
    const info = await el.evaluate((e) => {
      e.scrollIntoView({ block: 'center', behavior: 'instant' });
      const s = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      return { closedMenu: e.matches('.menu-btn[aria-expanded="false"]'), name: `${e.tagName.toLowerCase()}.${e.className} "${(e.textContent || '').trim().slice(0, 24)}"`, box: { x: r.x, y: r.y, width: r.width, height: r.height }, style: s.outlineStyle, width: parseFloat(s.outlineWidth), offset: parseFloat(s.outlineOffset), color: s.outlineColor };
    });
    if (first === null) first = info.name;
    else if (info.name === first) break; // round again: the skip link
    if (info.box.width < 1 || info.style !== 'solid') {
      out.push({ name: info.name, ratio: 0, painted: false, note: `outline ${info.style}` });
      continue;
    }
    const band = { to: -info.offset, from: -info.offset - info.width }; // the ring lies between these two distances from the top edge (negative: above it)
    const at = await strip(page, info.box, band.from - 10, band.to + 10);
    const want = rgb(info.color);
    // text of the line above, or a thin rule, may touch the ring at one place: the best of three places along the edge and of two distances counts
    const tries = [0.5, 0.25, 0.75].map((share) => {
      const ring = at(info.box.y + (band.from + band.to) / 2, share);
      return { ratio: Math.max(...[2.5, 5].map((d) => contrast(ring, at(info.box.y + band.from - d, share)))), painted: ring.every((v, k) => Math.abs(v - want[k]) <= 10) };
    });
    const ok = tries.filter((t) => t.painted);
    out.push({ name: info.name, ratio: ok.length ? Math.max(...ok.map((t) => t.ratio)) : 0, painted: ok.length > 0 });
    if (info.closedMenu) await page.keyboard.press('Enter');
  }
  return out;
}

for (const scheme of ['light', 'dark']) {
  test.describe(`focus ring, ${scheme} theme`, () => {
    test.use({ colorScheme: scheme });
    for (const file of ['index.html', 'thuc-don.html', 've-quan.html', 'tim-quan.html', 'en/index.html', 'en/menu.html']) {
      test(`${file}: every stop has a ring that is painted and has 3:1 against its ground`, async ({ page }) => {
        // The Tab key scrolls the page smoothly to the next stop. On a slow machine that was still going on (2 to 6 px) when the
        // picture was taken, so the ring was looked for beside the place where it is. Without the movement the place is exact.
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(file);
        expect(await page.evaluate((s) => matchMedia(`(prefers-color-scheme: ${s})`).matches, scheme), 'the theme under test').toBe(true);
        const all = await stops(page);
        expect(all.length, 'stops visited').toBeGreaterThanOrEqual(10);
        const bad = all.filter((s) => !s.painted || s.ratio < 3).map((s) => `${s.name}: ${s.note || `${s.ratio.toFixed(2)}:1${s.painted ? '' : ', the ring is not painted'}`}`);
        expect(bad).toEqual([]);
      });
    }
  });
}

test('the contrast function itself: black on white 21:1, equal colours 1:1, red on red 1:1', () => {
  expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 0);
  expect(contrast([168, 67, 47], [168, 67, 47])).toBe(1);
  expect(contrast([247, 238, 220], [168, 67, 47])).toBeGreaterThan(4.5);
});
