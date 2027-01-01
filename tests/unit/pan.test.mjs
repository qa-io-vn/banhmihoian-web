// Pan's block on the home page, without a browser. ISTQB: decision table (an address in Ecopark or not -> block or no block),
// consistency between the files that share a number (pan.mjs, pan.css, pan.js), completeness of the words and the pictures.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadData } from '../../src/templates/data.mjs';
import { known } from '../../src/templates/lib.mjs';
import { PAGE_LIST } from '../../src/templates/pages.mjs';
import { panBlock, CARD } from '../../src/templates/pan.mjs';
import { S, SHOPS } from '../../src/templates/strings.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (f) => readFileSync(path.join(root, f), 'utf8');
const css = read('src/css/pan.css');
const data = loadData({});
/** A page of the site with this address. */
function render(key, lang, address = data.shop.address) {
  const d = { ...data, shop: { ...data.shop, address } };
  d.known = known(d.shop, d.menu);
  return PAGE_LIST.find((p) => p.key === key && p.lang === lang).render(d);
}

describe('where the block stands', () => {
  const table = [
    ['the address of the shop', undefined, true],
    ['an address in Ecopark as one text', '12 Đường Thử, Ecopark', true],
    ['an address elsewhere', 'Số 1 Đường Thử, TP Thử', false],
    ['no address', null, false],
    ['a place-holder', '[ĐỊA CHỈ ECOPARK]', false],
  ];
  for (const [name, address, want] of table) test(`${name}: ${want ? 'the map' : 'no map'}`, () => {
    for (const lang of ['vi', 'en']) assert.equal(render('home', lang, address).includes('data-pan'), want, lang);
  });
  test('the names of the two other shops stand in the block and on no other page', () => {
    for (const p of PAGE_LIST) {
      const html = render(p.key, p.lang).replace(/<section class="pan [\s\S]*?<\/section>/, '');
      for (const [key, name] of SHOPS) if (key !== 'banhmi') assert.equal(html.includes(name), false, `${p.file}: ${name}`);
    }
    assert.deepEqual(SHOPS.map(([, name]) => name), ['Xô Đây', 'Oola Ecopark', 'Bánh Mì Hội An']);
  });
});

describe('words and pictures', () => {
  test('both languages have the same words, none empty', () => {
    const flat = (o, at = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? flat(v, `${at}${k}.`) : [[at + k, v]]));
    assert.deepEqual(flat(S.en.pan).map(([k]) => k), flat(S.vi.pan).map(([k]) => k));
    for (const l of ['vi', 'en']) for (const [k, v] of flat(S[l].pan)) assert.ok(v.trim(), `${l}.${k}`);
  });
  test('Hoàng Sa and Trường Sa stand on the map in both languages, and are read as Vietnamese on the English page', () => {
    for (const name of ['Hoàng Sa', 'Trường Sa']) {
      assert.match(panBlock('vi'), new RegExp(`<span class="pan-dao [a-z-]+"><b>${name}</b></span>`));
      assert.match(panBlock('en'), new RegExp(`<span class="pan-dao [a-z-]+" lang="vi"><b>${name}</b></span>`));
    }
  });
  test('every picture of src/hinh/pan/ is used, none is missing, none is over 60 kB', () => {
    const used = [...new Set([...panBlock('vi').matchAll(/hinh\/pan\/([a-z0-9-]+\.(?:svg|webp))/g)].map((m) => m[1]))].sort();
    assert.deepEqual(used, readdirSync(path.join(root, 'src', 'hinh', 'pan')).sort());
    for (const f of used) assert.ok(statSync(path.join(root, 'src', 'hinh', 'pan', f)).size < 60_000, f);
  });
});

describe('numbers that stand in two files', () => {
  const px = (rules, name) => Math.round(parseFloat(new RegExp(`--${name}: (-?[\\d.]*)em`).exec(rules)[1]) * 10000) / 1000; // em -> tenths of an em
  const rule = (selector, from = 0) => css.slice(css.indexOf(`${selector} {`, from)).split('}')[0];
  test('the 0,0 and the scale of both maps: pan.css and pan.mjs (the dotted line must end at the place)', () => {
    const map = (r, frame) => [px(r, 'x') + frame, px(r, 'y') + frame, px(r, 'k')].map((n) => Math.round(n * 1000) / 1000);
    const phone = rule('.pan-mat');
    const wide = css.indexOf('@media (min-width: 48em)');
    const frame = px(rule('.pan-mat', wide), 'khung');
    assert.deepEqual(map(phone, px(phone, 'khung')), CARD.narrow.vn.map);
    assert.deepEqual(CARD.narrow.ep.map, CARD.narrow.vn.map);
    assert.deepEqual(map(rule('.pan-mat.vn', wide), frame), CARD.wide.vn.map);
    assert.deepEqual(map(rule('.pan-mat.ep', wide), frame), CARD.wide.ep.map);
  });
  test('the bar under the button fills in the time of one side', () => {
    const each = Number(/var EACH = (\d+);/.exec(read('src/js/pan.js'))[1]);
    assert.equal(each, 5000);
    assert.match(css, new RegExp(`animation: pan-vach ${each / 1000}s linear`));
  });
});
