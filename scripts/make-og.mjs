// Maintenance helper: the icons and the share image, in the menu board's style.
// usage: node scripts/make-og.mjs      (run again when the photos or the mark change, then commit the files)
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { cauMark, CAU, TRIEN_BODY } = await import(pathToFileURL(path.join(root, 'src', 'templates', 'motifs.mjs')).href);
const theme = JSON.parse(await readFile(path.join(root, 'data', 'theme.json'), 'utf8')).light;
const stat = path.join(root, 'src', 'static');

const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">${cauMark({ bg: theme.accent, fg: theme.accent_ink })}</svg>\n`;
await writeFile(path.join(stat, 'favicon.svg'), icon);
await sharp(Buffer.from(icon), { density: 300 }).resize(48, 48).png().toFile(path.join(stat, 'favicon-48.png'));
// the touch icon: no rounded corners (the phone rounds it), a little more room around the mark
const touch = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="-8 -8 80 80"><rect x="-8" y="-8" width="80" height="80" fill="${theme.accent}"/>${cauMark({ bg: null, fg: theme.accent_ink })}</svg>`;
await sharp(Buffer.from(touch), { density: 300 }).resize(180, 180).png().toFile(path.join(stat, 'apple-touch-icon.png'));

const b64 = async (f) => (await readFile(path.join(root, f))).toString('base64');
const fonts = ['latin', 'latin-ext', 'vietnamese'];
const faces = (await Promise.all(fonts.map(async (s) => `@font-face{font-family:P;font-weight:700;src:url(data:font/woff2;base64,${await b64(`src/fonts/playfair-display-${s}-700-normal.woff2`)}) format('woff2')}`))).join('');
const { formatPrice } = await import(pathToFileURL(path.join(root, 'src', 'templates', 'lib.mjs')).href);
const menu = JSON.parse(await readFile(path.join(root, 'data', 'menu.json'), 'utf8'));
const bread = menu.categories.find((c) => c.items.some((i) => i.photo));
const stamps = await Promise.all(
  bread.items.map(async (it) => {
    const feat = it.featured === true;
    const pic = it.photo ? `<div class="fr"><img src="data:image/webp;base64,${await b64(`src/photos/${it.photo}.webp`)}" alt=""></div>` : '';
    const badge = feat && it.badge ? `<div class="badge">${it.badge.vi}${it.badge.en ? ` · ${it.badge.en}` : ''}</div>` : '';
    return `<div class="dish${feat ? ' feat' : ''}">${pic}${badge}<div class="lb">${bread.label || ''}</div><div class="nm">${it.vi}</div>${it.en ? `<div class="alt">${it.en}</div>` : ''}<div class="pr">${formatPrice(it.price)}</div></div>`;
  }),
);
const perf = `-webkit-mask:radial-gradient(circle at 50% 0,#0000 3.6px,#000 4px) top/11px 7px round no-repeat,radial-gradient(circle at 50% 100%,#0000 3.6px,#000 4px) bottom/11px 7px round no-repeat,radial-gradient(circle at 0 50%,#0000 3.6px,#000 4px) left/7px 11px no-repeat round,radial-gradient(circle at 100% 50%,#0000 3.6px,#000 4px) right/7px 11px no-repeat round,linear-gradient(#000 0 0) center/calc(100% - 14px) calc(100% - 14px) no-repeat`;
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${faces}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;background:${theme.surface};font-family:'Segoe UI',system-ui,sans-serif;color:${theme.ink};position:relative}
.cau{position:absolute;left:30px;top:10px;width:1140px;height:104px;color:${theme.accent}}
.tr{position:absolute;left:70px;top:150px;width:132px;height:132px}
.txt{position:absolute;left:70px;top:306px;width:520px}
h1{font-family:P,serif;font-weight:700;color:${theme.accent_strong};font-size:52px;line-height:1.08}
h1 .vi{color:${theme.accent};display:block}.dia{display:inline-block;width:16px;height:16px;background:${theme.gold};transform:rotate(45deg);margin:0 16px 8px}
p{margin-top:16px;font-size:23px;font-weight:700;letter-spacing:.06em}p span{color:${theme.ink_muted}}
.sheet{position:absolute;right:60px;top:138px;width:560px;background:${theme.surface_sunken};padding:10px;box-shadow:0 0 0 1px ${theme.line};display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.dish{background:${theme.surface_raised};padding:16px 8px 12px;display:flex;flex-direction:column;align-items:center;text-align:center;outline:1.5px solid ${theme.line_strong};outline-offset:-11px;${perf}}
.dish.feat{grid-column:1/3;grid-row:1/3;background:${theme.panel};color:${theme.panel_ink};outline-color:${theme.panel_gold};outline-offset:-14px;padding:24px 18px 18px;justify-content:center}
.fr{width:68%;aspect-ratio:560/376;border-radius:50%;overflow:hidden;border:3px solid ${theme.accent};background:${theme.accent};margin:4px 0 8px}.feat .fr{width:66%;border:5px solid ${theme.gold};background:${theme.gold};margin:0 0 12px}.fr img{width:100%;height:100%;object-fit:cover;display:block}
.badge{background:${theme.gold};color:${theme.gold_ink};font-weight:800;font-size:12px;letter-spacing:.06em;text-transform:uppercase;padding:3px 12px;border-radius:99px;border:2px solid ${theme.gold_ink};margin:-14px 0 10px;position:relative}
.lb{font-size:9px;letter-spacing:.14em;font-weight:800;text-transform:uppercase;color:${theme.accent}}.feat .lb{font-size:12px;letter-spacing:.2em;color:${theme.panel_gold}}
.nm{font-weight:800;font-size:14px;line-height:1.15}.feat .nm{font-size:26px}
.alt{font-size:10.5px;font-weight:700;color:${theme.accent};margin-top:2px}.feat .alt{font-size:15px;color:${theme.panel_gold}}
.pr{margin-top:auto;padding-top:8px;font-weight:900;font-size:17px;color:${theme.accent_strong};text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px;text-decoration-color:${theme.gold}}.feat .pr{font-size:30px;color:${theme.panel_gold};margin-top:0;padding-top:14px;text-decoration-thickness:3px;text-underline-offset:6px}
</style></head><body>${CAU}<svg class="tr" viewBox="0 0 220 220">${TRIEN_BODY}</svg>
<div class="txt"><h1>HoiAn Bread<span class="dia"></span><span class="vi">Bánh Mì Hội An</span></h1><p>Hương vị phố cổ<br><span>The taste of the old town</span></p></div>
<div class="sheet">${stamps.join('')}</div>
</body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(200);
const png = await page.screenshot({ type: 'png' });
await browser.close();
await sharp(png).png({ compressionLevel: 9, palette: false }).toFile(path.join(stat, 'og.png'));
console.log('wrote favicon.svg, favicon-48.png, apple-touch-icon.png and og.png into src/static/');
