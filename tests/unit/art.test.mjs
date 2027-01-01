// The drawings: files, sizes, and that they tell the same story as the data. ISTQB: decision table (which drawing may be
// shown for which data), consistency between the list in art.mjs, the files in src/hinh/ and the steps in main.css.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { STAMPS, THINGS, GLASSES, DRAWINGS, SETS, ZOOM, sizes, drawnRight } from '../../src/templates/art.mjs';
import { wrongStamps } from '../../src/templates/data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (f) => readFileSync(path.join(root, f), 'utf8');
const menu = JSON.parse(read('data/menu.json'));
const items = menu.categories.flatMap((c) => c.items);

describe('every drawing of the list exists, in every width, and nothing else lies in src/hinh/', () => {
  test('webp files', async () => {
    for (const [name, { w, h, widths }] of Object.entries(SETS)) {
      assert.ok(existsSync(path.join(root, 'design', 'hinh', `${name}.svg`)), `design/hinh/${name}.svg`);
      for (const x of widths) {
        const m = await sharp(path.join(root, 'src', 'hinh', `${name}-${x}.webp`)).metadata();
        assert.equal(m.width, x, name);
        assert.ok(Math.abs(m.width / m.height - w / h) < 0.02, `${name}-${x}: shape`);
        assert.equal(m.hasAlpha, true, `${name}-${x}: transparent ground`);
      }
    }
  });
  test('glasses by day and by night, small svg files', () => {
    for (const g of GLASSES) for (const t of ['', '-nen-toi']) assert.ok(readFileSync(path.join(root, 'src', 'hinh', `${g}${t}.svg`)).length < 60_000, g + t);
  });
  test('no left-over file, neither among the drawings nor among their sources', () => {
    const want = new Set([...Object.entries(SETS).flatMap(([n, s]) => s.widths.map((w) => `${n}-${w}.webp`)), ...GLASSES.flatMap((g) => [`${g}.svg`, `${g}-nen-toi.svg`]), 'pan']); // the folder pan/: pan.test.mjs
    assert.deepEqual(readdirSync(path.join(root, 'src', 'hinh')).filter((f) => !want.has(f)), []);
    const sources = new Set([...Object.keys(SETS).map((n) => `${n}.svg`), 'bieu-tuong-vuong.svg']);
    assert.deepEqual(readdirSync(path.join(root, 'design', 'hinh')).filter((f) => !sources.has(f)), []);
  });
  test('the red of the wrapped loaves is exactly the red field they stand on', async () => {
    const { data, info } = await sharp(path.join(root, 'src', 'hinh', 'nam-o-nho-700.webp')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const seen = new Map();
    for (let i = 0; i < data.length; i += info.channels) if (data[i + 3] === 255) { const k = `${data[i]},${data[i + 1]},${data[i + 2]}`; seen.set(k, (seen.get(k) || 0) + 1); }
    const top = [...seen].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k);
    assert.ok(top.includes('168,67,47'), top.join(' | '));
  });
  test('the share picture is 1200 x 630, the icons have their sizes', async () => {
    for (const [f, w, h] of [['og.png', 1200, 630], ['favicon-48.png', 48, 48], ['apple-touch-icon.png', 180, 180]]) {
      const m = await sharp(path.join(root, 'src', 'static', f)).metadata();
      assert.deepEqual([m.width, m.height], [w, h], f);
    }
    assert.equal(read('src/static/favicon.svg'), read('src/logo/bieu-tuong.svg'), 'the favicon is the shop\'s sign');
  });
});

describe('the drawings tell what the data tells', () => {
  test('each stamp and bridge shows exactly the ingredients of its loaf in data/menu.json', () => {
    for (const it of items.filter((i) => STAMPS[i.photo])) assert.equal(drawnRight(it), true, it.vi);
    assert.deepEqual(wrongStamps(menu), []);
  });
  test('the figure on each stamp: 8, 6, 6, 6, 5 things', () => assert.deepEqual(Object.values(STAMPS).map((x) => x.length), [8, 6, 6, 6, 5]));
  test('every dish of the menu has its drawing, and no drawing is used twice', () => {
    assert.deepEqual(items.map((i) => i.photo).sort(), [...DRAWINGS].sort());
  });
  const table = [
    ['the same things in another order', { photo: 'pate', ingredients: [...STAMPS.pate].reverse().map((vi) => ({ vi })) }, true],
    ['one thing less', { photo: 'pate', ingredients: STAMPS.pate.slice(1).map((vi) => ({ vi })) }, false],
    ['one thing more', { photo: 'pate', ingredients: THINGS.map((vi) => ({ vi })) }, false],
    ['one thing swapped', { photo: 'hoi-an', ingredients: STAMPS['ga-nuong'].map((vi) => ({ vi })) }, false],
    ['no ingredients', { photo: 'pate' }, false],
    ['a drink', { photo: 'tra-quat', ingredients: [{ vi: 'Trà' }] }, false],
    ['no drawing', { ingredients: [{ vi: 'Pate' }] }, false],
  ];
  for (const [name, it, want] of table) test(`drawnRight: ${name} -> ${want}`, () => assert.equal(drawnRight(it), want));
  test('wrongStamps names a loaf whose ingredients changed, and leaves a loaf without a list alone', () => {
    const c = structuredClone(menu);
    c.categories[0].items[1].ingredients.pop();
    delete c.categories[0].items[2].ingredients;
    assert.deepEqual(wrongStamps(c), ['Hội An']);
  });
});

describe('sizes and zoom', () => {
  test('the zoom steps of art.mjs are the ones of main.css', () => {
    const css = [...read('src/css/main.css').matchAll(/@media \(min-width: (\d+)px\) \{ \.site-header, main, \.site-footer \{ zoom: ([\d.]+); \} \}/g)].map((m) => [Number(m[1]), Number(m[2])]);
    assert.deepEqual(css.sort((a, b) => b[0] - a[0]), ZOOM);
  });
  test('sizes() grows with the page and ends with the small screens', () => {
    assert.equal(sizes(100, '50vw'), '(min-width: 3600px) 200px, (min-width: 3200px) 175px, (min-width: 2400px) 140px, (min-width: 1920px) 125px, (min-width: 1600px) 112px, (min-width: 1100px) 100px, 50vw');
  });
});
