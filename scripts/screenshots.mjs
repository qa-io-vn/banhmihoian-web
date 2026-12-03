// Full-page screenshots of every page for a visual check: node scripts/screenshots.mjs <out folder> [dist folder] [prefix]
// 390 px and 1280 px, light theme, plus the phone in the dark theme.
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { startServer, PREFIX } from './serve.mjs';

const out = path.resolve(process.argv[2] || 'test-results/shots');
const dir = process.argv[3];
const prefix = process.argv[4] || '';
const pages = (process.env.SHOT_PAGES || 'index.html,thuc-don.html,ve-quan.html,tim-quan.html,en/index.html').split(',');
await mkdir(out, { recursive: true });
const server = await startServer(4179, dir);
const browser = await chromium.launch();
for (const [w, scheme] of [[1280, 'light'], [390, 'light'], [390, 'dark']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, colorScheme: scheme, locale: 'vi-VN' });
  const page = await ctx.newPage();
  for (const p of pages) {
    await page.goto(`http://localhost:4179${PREFIX}${p}`);
    await page.waitForLoadState('networkidle');
    const name = `${prefix}${p.replace(/\//g, '-').replace('.html', '')}-${w}${scheme === 'dark' ? '-dark' : ''}.png`;
    await page.screenshot({ path: path.join(out, name), fullPage: true });
  }
  await ctx.close();
}
await browser.close();
server.close();
console.log(`screenshots in ${out}`);
