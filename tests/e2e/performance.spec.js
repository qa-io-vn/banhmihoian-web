// Weight and pictures of a first visit. ISTQB: performance efficiency (a limit per page, measured as a phone with a
// sharp screen would load it), boundary values (the limit itself), equivalence classes of the screen (phone at 3x,
// tablet at 2x, computer at 1x): the browser must be offered a file that is sharp enough and not far too large.
import { test, expect, PAGES, isPhone } from './fixtures.js';

/** Loads a page and returns every file it asked for, with its size. */
async function visit(browser, baseURL, file, options) {
  const ctx = await browser.newContext({ baseURL, ...options });
  const page = await ctx.newPage();
  const files = [];
  page.on('response', async (r) => files.push({ url: new URL(r.url()).pathname, size: (await r.body().catch(() => Buffer.alloc(0))).length }));
  await page.goto(file, { waitUntil: 'networkidle' });
  return { ctx, page, files };
}
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

test.describe('first visit on a phone', () => {
  test.beforeEach(({}, testInfo) => test.skip(isPhone(testInfo), 'opens its own windows; runs once, in the desktop project'));

  test('the home page at 390 px stays under 900 kB in all, without compression', async ({ browser, baseURL }) => {
    const { ctx, files } = await visit(browser, baseURL, 'index.html', PHONE);
    const total = files.reduce((n, f) => n + f.size, 0);
    test.info().annotations.push({ type: 'bytes', description: `${total}` });
    console.log(`home at 390 px, 3x: ${files.length} files, ${total} bytes`);
    expect(files.length).toBeGreaterThan(8);
    expect(total).toBeLessThan(900_000);
    for (const f of files) expect(f.size, f.url).toBeLessThan(60_000);
    await ctx.close();
  });

  test('every other page stays under 900 kB too', async ({ browser, baseURL }) => {
    for (const p of PAGES) {
      const { ctx, files } = await visit(browser, baseURL, p.file, PHONE);
      expect(files.reduce((n, f) => n + f.size, 0), p.file).toBeLessThan(900_000);
      await ctx.close();
    }
  });

  test('nothing hidden is loaded: a phone asks for no bridge and for each stamp once', async ({ browser, baseURL }) => {
    const phone = await visit(browser, baseURL, 'thuc-don.html', PHONE);
    expect(phone.files.filter((f) => /\/cau-/.test(f.url))).toEqual([]);
    await phone.ctx.close();
    const home = await visit(browser, baseURL, 'index.html', PHONE);
    expect(home.files.filter((f) => /\/tem-/.test(f.url))).toHaveLength(5); // the large one stands twice in the page but is one file
    await home.ctx.close();
    const desk = await visit(browser, baseURL, 'index.html', { viewport: { width: 1440, height: 900 } });
    expect(desk.files.filter((f) => /\/tem-/.test(f.url)).length).toBeLessThanOrEqual(6);
    await desk.ctx.close();
  });
});

test.describe('pictures', () => {
  test.beforeEach(({}, testInfo) => test.skip(isPhone(testInfo), 'opens its own windows; runs once, in the desktop project'));

  for (const [name, options] of [['320 px, 2x', { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2 }], ['390 px, 3x', PHONE], ['768 px, 2x', { viewport: { width: 768, height: 1024 }, deviceScaleFactor: 2 }], ['1440 px, 1x', { viewport: { width: 1440, height: 900 } }], ['1920 px, 1x', { viewport: { width: 1920, height: 1080 } }], ['3840 px, 1x', { viewport: { width: 3840, height: 2160 } }]]) {
    test(`${name}: every drawing is sharp, keeps its shape and reserves its place`, async ({ browser, baseURL }) => {
      for (const file of ['index.html', 'en/menu.html', 've-quan.html']) {
        const { ctx, page } = await visit(browser, baseURL, file, { ...options, reducedMotion: 'reduce' }); // Pan's card must not turn while its map is measured
        for (const img of await page.locator('img').all()) {
          if (!(await img.isVisible())) continue;
          await img.scrollIntoViewIfNeeded();
          await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
          const m = await img.evaluate(async (i) => {
            const r = i.getBoundingClientRect();
            const real = new Image();
            real.src = i.currentSrc; // the file itself: naturalWidth of a srcset picture is already divided by its density
            await real.decode();
            return { src: i.currentSrc.split('/').pop(), css: r.width, ratio: r.width / r.height, file: real.naturalWidth, fileRatio: real.naturalWidth / real.naturalHeight, attr: Number(i.getAttribute('width')) / Number(i.getAttribute('height')), dpr: devicePixelRatio };
          });
          const at = `${file} ${name} ${m.src} ${Math.round(m.css)} px`;
          expect(Math.abs(m.ratio - m.fileRatio) / m.fileRatio, `${at}: stretched`).toBeLessThan(0.03);
          expect(Math.abs(m.ratio - m.attr) / m.attr, `${at}: width and height attributes`).toBeLessThan(0.03);
          if (m.src.endsWith('.webp')) expect(m.file, `${at}: blurred, the file is ${m.file} px`).toBeGreaterThanOrEqual(Math.min(m.css * m.dpr, m.css * 2) * 0.93);
        }
        await ctx.close();
      }
    });
  }
});
