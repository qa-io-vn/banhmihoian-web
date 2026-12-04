// Cuts the five sandwich photos (the ovals at the top of each card) out of the shop's menu board into src/photos/.
// usage: node scripts/crop-photos.mjs [board image]
//   With a path: first writes design/menu-board-no-qr.jpg, the board WITHOUT its right-hand payment panel (the bank QR
//   never enters this repository), then cuts the photos from it.
//   Without a path: cuts the photos from the committed design/menu-board-no-qr.jpg again.
// The board is 2560 x 1184 px; the boxes below are the inside of each oval frame (inset so the frame does not show).
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'design', 'menu-board-no-qr.jpg');
/** Everything right of this x is the payment panel (bank QR): never kept. */
const PANEL_X = 2000;

if (process.argv[2]) {
  const board = sharp(process.argv[2]);
  const { width, height } = await board.metadata();
  if (width !== 2560 || height !== 1184) throw new Error(`expected the 2560 x 1184 board, got ${width} x ${height}`);
  await mkdir(path.dirname(source), { recursive: true });
  await board.extract({ left: 0, top: 0, width: PANEL_X, height }).jpeg({ quality: 82, mozjpeg: true }).toFile(source);
  console.log(`wrote ${path.relative(root, source)} (the board without the payment panel)`);
}

const OVALS = {
  'dac-biet': { left: 133, top: 330, width: 276, height: 186 },
  'hoi-an': { left: 515, top: 337, width: 272, height: 182 },
  'ga-nuong': { left: 895, top: 337, width: 272, height: 182 },
  'pate-cha': { left: 1275, top: 335, width: 272, height: 184 },
  pate: { left: 1655, top: 335, width: 272, height: 184 },
};
/** Output width: twice the largest size the site shows them at (about 280 CSS px). */
export const PHOTO_W = 560;

const out = path.join(root, 'src', 'photos');
await mkdir(out, { recursive: true });
for (const [name, box] of Object.entries(OVALS)) {
  if (box.left + box.width > PANEL_X) throw new Error(`${name} reaches into the payment panel`);
  const h = Math.round((PHOTO_W * box.height) / box.width);
  const file = path.join(out, `${name}.webp`);
  // an oval mask a little inside the board's frame: the frame never shows, the site draws its own
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${PHOTO_W}" height="${h}"><ellipse cx="${PHOTO_W / 2}" cy="${h / 2}" rx="${PHOTO_W * 0.485}" ry="${h * 0.48}" fill="#fff"/></svg>`);
  const img = await sharp(source).extract(box).resize(PHOTO_W, h, { kernel: 'lanczos3' }).sharpen({ sigma: 0.6 }).png().toBuffer();
  await sharp(img).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(file);
  console.log(`${path.relative(root, file)} ${PHOTO_W} x ${h}`);
}
