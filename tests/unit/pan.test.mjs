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
  test('the three shops, in the order of the list (that the two other names stand nowhere else: build.test.mjs)', () => {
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

describe('the legends', () => {
  const LEGENDS = {
    vi: [['v1 Miền Bắc', 'v2 Miền Trung', 'v3 Miền Nam', 'ghim Tụi mình ở đây'], ['k5 Khu có ba quán', 'nuoc Hồ Thiên Nga', 'k4 West Bay', 'v2 Aqua Bay', 'k1 Sân bóng Edison', 'v3 Trường Edison']],
    en: [['v1 North', 'v2 Central', 'v3 South', 'ghim We are here'], ['k5 Our three shops', 'nuoc Swan Lake', 'k4 West Bay', 'v2 Aqua Bay', 'k1 Edison football pitch', 'v3 Edison School']],
  };
  const legends = (lang) => panBlock(lang).match(/<div class="pan-cg">.*?<\/div>/g).map((l) => [...l.matchAll(/<i class="m-([a-z0-9]+)"><\/i><span>([^<]+)<\/span>/g)].map((m) => `${m[1]} ${m[2]}`));
  for (const lang of ['vi', 'en']) test(`the rows of both, in order, with the key of their colour (${lang})`, () => assert.deepEqual(legends(lang), LEGENDS[lang]));
  test('every colour is painted on its map, and no two rows have the same', () => {
    for (const [i, file] of ['ban-do-viet-nam.svg', 'ban-do-ecopark.svg'].entries()) {
      const svg = read(`src/hinh/pan/${file}`);
      const keys = LEGENDS.vi[i].map((row) => row.split(' ')[0]).filter((k) => k !== 'ghim'); // the pin is not a part of the picture
      const colours = keys.map((k) => new RegExp(`${new RegExp(`\\.m-${k} \\{ background: var\\((--[a-z0-9-]+)\\)`).exec(css)[1]}: (#[0-9a-f]{6});`).exec(css)[1]);
      assert.equal(new Set(colours).size, keys.length, file);
      for (const c of colours) assert.ok(svg.includes(`fill="${c}"`), `${file}: ${c}`);
    }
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
  test('the left and top edge of both pictures: their viewBox and pan.css', () => {
    for (const [file, left, selector] of [['ban-do-viet-nam.svg', -210, '\n.pan-bd'], ['ban-do-ecopark.svg', -420, '.ep .pan-bd']]) {
      assert.match(read(`src/hinh/pan/${file}`), new RegExp(`viewBox="${left} -40 1660 1480"`));
      assert.ok(rule(selector).includes(`left: calc(var(--x) - ${-left} * var(--k))`), file);
    }
    assert.ok(rule('\n.pan-bd').includes('top: calc(var(--y) - 40 * var(--k))'));
  });
  test('the pins: the drop of pan.mjs is drawn around the head that pan.css gives to the logo, and the dotted line ends at the pin of this shop', () => {
    const num = (r, name) => Number(new RegExp(`--${name}: (-?\\d+)`).exec(r)?.[1]);
    const radius = { vn: num(rule('.g-vn.minh'), 'gr'), xoday: num(rule('.pan-ghim'), 'gr'), oola: num(rule('.pan-ghim'), 'gr'), banhmi: num(rule('.pan-ghim.minh'), 'gr') };
    assert.deepEqual(radius, { vn: 60, xoday: 54, oola: 54, banhmi: 64 });
    const pins = [...panBlock('vi').matchAll(/<span class="pan-ghim g-([a-z]+)[^>]*>.*?<path d="M0 0L(-?\d+) (-?\d+)A(\d+) \d+ 0 1 1 (-?\d+) (-?\d+)Z"/g)];
    assert.deepEqual(pins.map((m) => m[1]), ['vn', 'xoday', 'oola', 'banhmi']);
    for (const [, place, x1, y1, r, x2, y2] of pins) {
      const at = rule(`.g-${place}`);
      assert.equal(Number(r), radius[place], place);
      for (const [x, y] of [[x1, y1], [x2, y2]]) assert.ok(Math.abs(Math.hypot(x - num(at, 'dx'), y - num(at, 'dy')) - r) < 1, `${place}: ${x} ${y}`);
    }
    const own = rule('.g-banhmi');
    for (const card of ['wide', 'narrow']) assert.deepEqual(CARD[card].ep.to, [num(own, 'gx'), num(own, 'gy')], card);
  });
  test('the bar under the button fills in the time of one side', () => {
    const each = Number(/var EACH = (\d+);/.exec(read('src/js/pan.js'))[1]);
    assert.equal(each, 5000);
    assert.match(css, new RegExp(`animation: pan-vach ${each / 1000}s linear`));
  });
});
