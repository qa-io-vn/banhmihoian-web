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
const photo = await b64('src/photos/dac-biet.webp');
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${faces}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;background:${theme.surface};font-family:'Segoe UI',system-ui,sans-serif;color:${theme.ink};position:relative}
.cau{position:absolute;left:30px;top:14px;width:1140px;height:110px;color:${theme.accent}}
.tr{position:absolute;left:70px;top:170px;width:150px;height:150px}
.txt{position:absolute;left:70px;top:340px;width:620px}
h1{font-family:P,serif;font-weight:700;color:${theme.accent_strong};font-size:58px;line-height:1.08}
h1 .vi{color:${theme.accent};display:block}.dia{display:inline-block;width:18px;height:18px;background:${theme.gold};transform:rotate(45deg);margin:0 18px 10px}
p{margin-top:16px;font-size:25px;font-weight:700;letter-spacing:.06em}p span{color:${theme.ink_muted}}
.card{position:absolute;right:70px;top:150px;width:420px;height:440px;background:${theme.panel};display:flex;flex-direction:column;align-items:center;padding-top:44px;outline:2px solid ${theme.panel_gold};outline-offset:-18px;-webkit-mask:radial-gradient(circle at 50% 0,#0000 7px,#000 7.5px) top/20px 10px round no-repeat,radial-gradient(circle at 50% 100%,#0000 7px,#000 7.5px) bottom/20px 10px round no-repeat,radial-gradient(circle at 0 50%,#0000 7px,#000 7.5px) left/10px 20px no-repeat round,radial-gradient(circle at 100% 50%,#0000 7px,#000 7.5px) right/10px 20px no-repeat round,linear-gradient(#000 0 0) center/calc(100% - 20px) calc(100% - 20px) no-repeat}
.fr{width:350px;aspect-ratio:560/377;border-radius:50%;overflow:hidden;border:8px solid ${theme.gold};background:${theme.gold}}.fr img{width:100%;height:100%;object-fit:cover;display:block}
.badge{margin-top:-18px;position:relative;background:${theme.gold};color:${theme.gold_ink};font-weight:800;font-size:18px;letter-spacing:.08em;padding:5px 18px;border-radius:99px;border:2px solid ${theme.gold_ink}}
.nm{margin-top:16px;color:${theme.panel_ink};font-weight:800;font-size:34px}.lb{color:${theme.panel_gold};font-size:16px;letter-spacing:.2em;font-weight:800;margin-top:12px}
</style></head><body>${CAU}<svg class="tr" viewBox="0 0 220 220">${TRIEN_BODY}</svg>
<div class="txt"><h1>HoiAn Bread<span class="dia"></span><span class="vi">Bánh Mì Hội An</span></h1><p>Hương vị phố cổ<br><span>The taste of the old town</span></p></div>
<div class="card"><div class="fr"><img src="data:image/webp;base64,${photo}" alt=""></div><div class="badge">NÊN THỬ · MUST TRY</div><div class="lb">BÁNH MÌ</div><div class="nm">Đặc Biệt</div></div>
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
