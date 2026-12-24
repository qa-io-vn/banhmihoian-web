// Maintenance helper: turns the drawings of the brand book into the files the pages use.
// usage: node scripts/make-art.mjs      (run again when a drawing in design/hinh/ or the logo changes, then commit the files)
//   design/hinh/*.svg            -> src/hinh/<name>-<width>.webp   every width of src/templates/art.mjs
//   src/logo/bieu-tuong.svg      -> src/static/favicon.svg, favicon-48.png
//   design/hinh/bieu-tuong-vuong.svg -> src/static/apple-touch-icon.png   (square: the phone rounds the corners itself)
// The drawings have few flat colours: a palette of 16 without dithering, packed lossless, is sharper and four times smaller
// than an ordinary webp. src/static/og.png (the share picture, 1200 x 630) comes finished from the brand book.
import sharp from 'sharp';
import { copyFile, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SETS } from '../src/templates/art.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const from = path.join(root, 'design', 'hinh');
const to = path.join(root, 'src', 'hinh');
const stat = path.join(root, 'src', 'static');

/** An svg as png of this width, drawn at twice the size first so that thin cuts stay clean. */
async function raster(file, width) {
  const m = await sharp(file).metadata();
  return sharp(file, { density: Math.min(2400, (72 * width * 2) / m.width) }).resize({ width }).png().toBuffer();
}

await mkdir(to, { recursive: true });
for (const f of await readdir(to)) if (f.endsWith('.webp')) await rm(path.join(to, f));
let bytes = 0;
for (const [name, { widths }] of Object.entries(SETS)) {
  for (const w of widths) {
    const flat = await sharp(await raster(path.join(from, `${name}.svg`), w)).png({ palette: true, colours: 16, dither: 0, effort: 10 }).toBuffer();
    bytes += (await sharp(flat).webp({ lossless: true, effort: 6 }).toFile(path.join(to, `${name}-${w}.webp`))).size;
  }
}
const mark = path.join(root, 'src', 'logo', 'bieu-tuong.svg');
await copyFile(mark, path.join(stat, 'favicon.svg'));
await sharp(await raster(mark, 48)).png({ compressionLevel: 9 }).toFile(path.join(stat, 'favicon-48.png'));
await sharp(await raster(path.join(from, 'bieu-tuong-vuong.svg'), 180)).flatten({ background: '#A8432F' }).png({ compressionLevel: 9 }).toFile(path.join(stat, 'apple-touch-icon.png'));
console.log(`wrote ${Object.values(SETS).reduce((n, s) => n + s.widths.length, 0)} drawings (${Math.round(bytes / 1024)} kB) into src/hinh/ and the icons into src/static/`);
