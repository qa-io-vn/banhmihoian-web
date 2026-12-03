// One-off helper: the share image (1200x630) from the kit's customer cover (zalo/BanhMiHoiAn-zalo-bia-khach-1920x1080.png:
// the wall, the wordmark, the neutral tagline, the door mark, the roof tiles), cropped to 1.91:1 into src/static/og.png.
// usage: node scripts/make-og.mjs [kit folder]
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const kit = path.resolve(process.argv[2] || path.join(root, '..', 'FNB', 'brands', 'banhmihoian', 'design', 'kit'));
const src = (await readFile(path.join(kit, 'zalo', 'BanhMiHoiAn-zalo-bia-khach-1920x1080.png'))).toString('base64');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
// 1920x1080 scaled to 1200x675, 45 px cut from the top (empty wall) so the roof tiles stay at the bottom
await page.setContent(`<body style="margin:0;overflow:hidden"><img src="data:image/png;base64,${src}" style="display:block;width:1200px;height:675px;margin-top:-45px"></body>`);
await page.waitForTimeout(200);
const png = await page.screenshot({ type: 'png' });
await writeFile(path.join(root, 'src', 'static', 'og.png'), png);
await browser.close();
console.log(`og.png written (${png.length} bytes)`);
