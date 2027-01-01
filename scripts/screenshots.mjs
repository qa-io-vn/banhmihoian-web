// Full-page screenshots of every page for a visual check: node scripts/screenshots.mjs [out folder] [dist folder]
//   <page>-390.png (phone, 2x), <page>-390-dark.png, <page>-1440.png, and the home page at 768 and 1920 px;
//   home...-ecopark.png: the other side of Pan's map, that part of the page alone.
// The clock is set to a morning when the shop is open; lazy pictures are loaded, animations are finished.
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { startServer, PREFIX } from './serve.mjs';

const out = path.resolve(process.argv[2] || 'test-results/shots');
const PORT = 4175;
const ALL = ['index', 'thuc-don', 've-quan', 'tim-quan', '404', 'en/index', 'en/menu', 'en/about', 'en/find-us'];
const nameOf = (p) => p.replace(/^index$/, 'home').replace('en/index', 'en-home').replace('/', '-');
await mkdir(out, { recursive: true });
const server = await startServer(PORT, process.argv[3]);
const browser = await chromium.launch();
try {
  for (const [w, h, scale, scheme, pages] of [[390, 844, 2, 'light', ALL], [390, 844, 2, 'dark', ALL], [768, 1024, 1, 'light', ['index']], [1440, 900, 1, 'light', ALL], [1920, 1080, 1, 'light', ['index']]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, colorScheme: scheme, reducedMotion: 'reduce', locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date('2026-12-24T06:45:00+07:00'));
    for (const p of pages) {
      await page.goto(`http://localhost:${PORT}${PREFIX}${p}.html`);
      await page.evaluate(async () => {
        for (const i of document.images) i.loading = 'eager';
        await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
        await document.fonts.ready;
      });
      await page.waitForTimeout(150);
      const file = path.join(out, `${nameOf(p)}-${w}${scheme === 'dark' ? '-dark' : ''}`);
      await page.screenshot({ path: `${file}.png`, fullPage: true, animations: 'disabled' });
      if (await page.locator('[data-pan]').count()) {
        await page.click('[data-mat="ep"]');
        await page.locator('.pan').screenshot({ path: `${file}-ecopark.png`, animations: 'disabled' });
      }
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`screenshots in ${out}`);
