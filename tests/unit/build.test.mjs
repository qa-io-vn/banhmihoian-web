// The build as a whole, driven through DATA_DIR / DIST_DIR / SITE_URL. ISTQB: equivalence partitions of the data
// (committed data: the real menu board and the Maps listing facts; the empty fixture; the filled fixture; place-holder tokens), decision table of the data checks (each wrong value
// refused with a clear message), boundary values (hours 00:00 / 23:59, phone forms), and the base-path setting.
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJson = (f) => JSON.parse(readFileSync(path.join(root, f), 'utf8'));
const SHOP = readJson('data/shop.json');
const MENU = readJson('data/menu.json');
const EMENU = readJson('tests/fixtures/empty/menu.json');
const ESHOP = readJson('tests/fixtures/empty/shop.json');
const FSHOP = readJson('tests/fixtures/filled/shop.json');
const FMENU = readJson('tests/fixtures/filled/menu.json');
const tmp = mkdtempSync(path.join(tmpdir(), 'bmha-build-'));
let n = 0;

/** Builds with this shop and menu data; returns { ok, out, dist }. */
function build(shop, menu, env = {}) {
  const dir = path.join(tmp, `data-${++n}`);
  mkdirSync(dir);
  writeFileSync(path.join(dir, 'shop.json'), JSON.stringify(shop));
  writeFileSync(path.join(dir, 'menu.json'), JSON.stringify(menu));
  const dist = path.join(tmp, `dist-${n}`);
  try {
    const out = execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root, env: { ...process.env, SITE_URL: '', DATA_DIR: dir, DIST_DIR: dist, ...env }, stdio: 'pipe' }).toString();
    return { ok: true, out, dist };
  } catch (e) {
    return { ok: false, out: e.stderr.toString(), dist };
  }
}
const page = (dist, f) => readFileSync(path.join(dist, f), 'utf8');
const htmlFiles = (dist) => readdirSync(dist, { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
const links = (dist) => execFileSync(process.execPath, ['scripts/check-links.mjs', dist], { cwd: root, env: { ...process.env, SITE_URL: '' }, stdio: 'pipe' }).toString();
const OTHER_NAMES = JSON.parse(Buffer.from('WyJ4b2ZhIiwieMO0IGNhZmUiLCJ4w7QgxJHDonkiLCJxdeG7s25oIG1haSJd', 'base64').toString('utf8'));
const ANY_TOKEN = /\[[\p{Lu}\d][\p{Lu}\d\s.…]*\]/u;

describe('the committed data (the real menu board, the Maps listing facts; Zalo, Facebook, business name, story unknown)', () => {
  let r;
  before(() => {
    r = build(SHOP, MENU);
  });
  test('builds 9 pages and passes the link check', () => {
    assert.equal(r.ok, true, r.out);
    assert.match(r.out, /Built 9 pages for https:\/\/banhmihoian\.ap\.vn\//);
    assert.match(links(r.dist), /Link check OK/);
  });
  test('the menu page: five bánh mì with their ingredients and prices, four drinks at 15.000đ, the payment line, no note', () => {
    const vi = page(r.dist, 'thuc-don.html');
    assert.equal((vi.match(/data-item/g) || []).length, 9);
    assert.deepEqual([...vi.matchAll(/<span class="nm">([^<]+)<\/span>/g)].map((m) => m[1]), ['Đặc Biệt', 'Hội An', 'Gà Nướng', 'Pate Chả', 'Pate']);
    assert.deepEqual([...vi.matchAll(/class="price"><span class="amt">([^<]+)<\/span>/g)].map((m) => m[1]), ['45.000đ', '35.000đ', '35.000đ', '25.000đ', '20.000đ', '15.000đ', '15.000đ', '15.000đ', '15.000đ']);
    assert.match(vi, /<p class="badge"><span>Nên thử<\/span> · <span lang="en">Must try<\/span><\/p>/);
    assert.match(vi, /<li class="main"><span>Thịt heo<\/span><span class="o" lang="en">Pork<\/span><\/li>/);
    assert.match(vi, /<li><span>Sốt Hội An<\/span><span class="o" lang="en">Hoi An sauce<\/span><\/li>/);
    assert.match(vi, /<b>Nước Mót<\/b><i lang="en">Hoi An Herbal Drink<\/i>/);
    assert.match(vi, /Thanh toán tại quầy bằng mã QR ngân hàng\./);
    assert.doesNotMatch(vi, /Giá tham khảo|class="soon"|class="[^"]*note/);
    const en = page(r.dist, 'en/menu.html');
    assert.match(en, /<span class="nm">House Special<\/span>/);
    assert.match(en, /Pay at the counter by scanning the bank QR\./);
  });
  test('every dish photo is a 560 px webp from src/photos with alt text, and only the used photos ship', () => {
    const vi = page(r.dist, 'thuc-don.html');
    const imgs = [...vi.matchAll(/<img class="ph" src="assets\/photos\/([a-z-]+)\.webp" width="560" height="376" alt="([^"]+)"/g)];
    assert.deepEqual(imgs.map((m) => m[1]), ['dac-biet', 'hoi-an', 'ga-nuong', 'pate-cha', 'pate']);
    assert.equal(imgs[0][2], 'Ảnh bánh mì Đặc Biệt');
    assert.deepEqual(readdirSync(path.join(r.dist, 'assets', 'photos')).sort(), ['dac-biet.webp', 'ga-nuong.webp', 'hoi-an.webp', 'pate-cha.webp', 'pate.webp']);
    assert.match(page(r.dist, 'en/menu.html'), /alt="Photo of the House Special bánh mì"/);
  });
  test('home: brand line, tagline, the House Special in the hero, the five cards, the drinks, then the visit block', () => {
    const home = page(r.dist, 'index.html');
    assert.match(home, /<h1 id="hero-title"><span class="h-en" lang="en">HoiAn Bread<\/span><span class="dia" aria-hidden="true"><\/span><span class="h-vi" lang="vi">Bánh Mì Hội An<\/span><\/h1>/);
    assert.match(home, /<p class="tagline">Hương vị phố cổ<span aria-hidden="true"> · <\/span><span class="o" lang="en">The taste of the old town<\/span><\/p>/);
    assert.match(home, /<figure class="hero-star">/);
    assert.equal((home.match(/<li class="dish/g) || []).length, 5);
    assert.equal((home.match(/<li class="drink"/g) || []).length, 4);
    assert.ok(home.indexOf('hero-title') < home.indexOf('banh-mi-title') && home.indexOf('banh-mi-title') < home.indexOf('do-uong-title') && home.indexOf('do-uong-title') < home.indexOf('visit-title'));
  });
  test('the shop facts appear: address, map link, hours, phone, services, delivery by phone; still no Zalo, Facebook, business name, story', () => {
    const home = page(r.dist, 'index.html');
    assert.match(home, /<p class="addr">189A Marina, Khu đô thị Ecopark, Phụng Công, Hưng Yên<\/p>/);
    assert.match(home, /href="https:\/\/maps\.app\.goo\.gl\/v6Z9WyjMhbYTJ1m97" target="_blank" rel="noopener noreferrer"/);
    assert.match(home, /<th scope="row">Thứ Hai – Chủ Nhật<\/th><td>06:30 – 16:00<\/td>/);
    assert.match(home, /href="tel:\+84977287042"/);
    assert.match(home, /<li>Ăn tại chỗ<\/li><li>Mang đi<\/li><li>Giao hàng<\/li>/);
    assert.match(home, /Gọi điện để đặt giao hàng\./);
    assert.match(page(r.dist, 'en/find-us.html'), /189A Marina, Ecopark, Phung Cong, Hung Yen/);
    for (const f of htmlFiles(r.dist)) {
      const html = page(r.dist, f);
      assert.doesNotMatch(html, /zalo\.me|facebook\.com|class="story"|Hộ kinh doanh|g_st=|<iframe/, `${f}: an unknown fact or a tracking link`);
      assert.doesNotMatch(html, ANY_TOKEN, `${f}: a place-holder token`);
      for (const name of OTHER_NAMES) assert.equal(html.toLowerCase().includes(name), false, `${f}: another business's name`);
      assert.doesNotMatch(html, /\bmẫu\b|sample|đang cập nhật|coming soon|kẹp ngay|nướng lại|nhân đầy|homemade|tự làm|Giá tham khảo/i, `${f}: filler or claim`);
    }
  });
  test('the structured data: address parts, telephone, hours, map, menu', () => {
    const ld = JSON.parse(/<script type="application\/ld\+json">([^<]+)<\/script>/.exec(page(r.dist, 'index.html'))[1]);
    assert.equal(ld.name, 'Bánh Mì Hội An');
    assert.equal(ld.alternateName, 'HoiAn Bread');
    assert.equal(ld.slogan, 'Hương vị phố cổ');
    assert.equal(ld.hasMenu, 'https://banhmihoian.ap.vn/thuc-don.html');
    assert.deepEqual(ld.address, { '@type': 'PostalAddress', streetAddress: '189A Marina, Khu đô thị Ecopark', addressLocality: 'Phụng Công', addressRegion: 'Hưng Yên', addressCountry: 'VN' });
    assert.equal(ld.telephone, '+84977287042');
    assert.equal(ld.hasMap, 'https://maps.app.goo.gl/v6Z9WyjMhbYTJ1m97');
    assert.equal(ld.openingHoursSpecification.length, 1);
    assert.equal(ld.openingHoursSpecification[0].dayOfWeek.length, 7);
    assert.equal(ld.openingHoursSpecification[0].opens, '06:30');
    assert.equal(ld.openingHoursSpecification[0].closes, '16:00');
    assert.equal(ld.sameAs, undefined);
    assert.equal(ld.aggregateRating, undefined);
  });
});

describe('the empty fixture (no menu, every fact empty)', () => {
  let r;
  before(() => {
    r = build(ESHOP, EMENU);
  });
  test('builds 9 pages and passes the link check', () => {
    assert.equal(r.ok, true, r.out);
    assert.match(r.out, /Built 9 pages/);
    for (const f of ['index.html', 'thuc-don.html', 've-quan.html', 'tim-quan.html', 'en/index.html', 'en/menu.html', 'en/about.html', 'en/find-us.html', '404.html', 'sitemap.xml', 'robots.txt', '.nojekyll', 'favicon.svg', 'assets/og.png', 'CNAME']) assert.ok(existsSync(path.join(r.dist, f)), f);
    assert.deepEqual(readdirSync(path.join(r.dist, 'assets', 'photos')), []);
    assert.match(links(r.dist), /Link check OK/);
  });
  test('no page shows a price, a phone, a map, hours, a contact link or a legal line', () => {
    for (const f of htmlFiles(r.dist)) {
      const html = page(r.dist, f);
      assert.doesNotMatch(html, /\d{1,3}(\.\d{3})+đ/, `${f}: a price`);
      assert.doesNotMatch(html, /href="tel:|google\.com\/maps|goo\.gl|zalo\.me|facebook\.com/, `${f}: a contact link`);
      assert.doesNotMatch(html, /class="(hours|price|legal|cards|status|story|pay|chips)"|id="hours-data"/, `${f}: a block that needs a fact`);
      assert.doesNotMatch(html, ANY_TOKEN, `${f}: a place-holder token`);
      for (const name of OTHER_NAMES) assert.equal(html.toLowerCase().includes(name), false, `${f}: another business's name`);
      assert.doesNotMatch(html, /\bmẫu\b|sample|đang cập nhật|coming soon/i, `${f}: filler`);
    }
  });
  test('the "will be posted soon" line appears only on the menu and find-us pages', () => {
    for (const f of htmlFiles(r.dist)) {
      const has = /class="soon"/.test(page(r.dist, f));
      assert.equal(has, ['thuc-don.html', 'tim-quan.html', 'en/menu.html', 'en/find-us.html'].includes(f.split(path.sep).join('/')), f);
    }
  });
  test('the structured data says only what is known', () => {
    const ld = JSON.parse(/<script type="application\/ld\+json">([^<]+)<\/script>/.exec(page(r.dist, 'index.html'))[1]);
    assert.equal(ld['@type'], 'Restaurant');
    assert.equal(ld.name, 'Bánh Mì Hội An');
    for (const k of ['address', 'telephone', 'openingHoursSpecification', 'hasMenu', 'hasMap', 'sameAs', 'priceRange', 'paymentAccepted']) assert.equal(ld[k], undefined, k);
  });
});

describe('the filled fixture (synthetic facts)', () => {
  let r;
  before(() => {
    r = build(FSHOP, FMENU);
  });
  test('builds and passes the link check', () => {
    assert.equal(r.ok, true, r.out);
    assert.match(links(r.dist), /Link check OK/);
  });
  test('prices, phone, map, Zalo, Facebook, hours and the legal line appear', () => {
    const home = page(r.dist, 'index.html');
    assert.match(home, /30\.000đ<\/span> <small>\/ ổ<\/small>/);
    assert.match(home, /href="tel:\+84900000000"/);
    assert.match(home, /href="https:\/\/maps\.app\.goo\.gl\/thu123" target="_blank" rel="noopener noreferrer"/);
    assert.match(home, /href="https:\/\/zalo\.me\/0900000000"/);
    assert.match(home, /href="https:\/\/www\.facebook\.com\/trang-thu"/);
    assert.match(home, /<th scope="row">Thứ Hai – Thứ Sáu<\/th><td>06:00 – 20:00<\/td>/);
    assert.match(home, /id="hours-data">\[\{"days":\[1,2,3,4,5\],"open":"06:00","close":"20:00"\}/);
    assert.match(home, /<p class="legal">Hộ kinh doanh Thử · /);
    assert.match(page(r.dist, 'thuc-don.html'), /<nav class="side"/);
  });
  test('the structured data gains address, phone, map, links, hours and menu', () => {
    const ld = JSON.parse(/<script type="application\/ld\+json">([^<]+)<\/script>/.exec(page(r.dist, 'en/index.html'))[1]);
    assert.equal(ld.address.streetAddress, FSHOP.address);
    assert.equal(ld.telephone, '+84900000000');
    assert.equal(ld.openingHoursSpecification.length, 2);
    assert.deepEqual(ld.sameAs, [FSHOP.facebook, FSHOP.zalo]);
    assert.equal(ld.hasMenu, 'https://banhmihoian.ap.vn/en/menu.html');
  });
  test('no "will be posted soon" line once everything is filled', () => {
    for (const f of htmlFiles(r.dist)) assert.doesNotMatch(page(r.dist, f), /class="soon"|posted soon|sẽ đăng sớm/, f);
  });
  test('text from the data is escaped everywhere, JSON-LD included', () => {
    const shop = structuredClone(FSHOP);
    shop.address = '"><img src=x onerror=alert(1)>';
    shop.story = { vi: '<script>alert(1)</script>', en: null };
    const menu = structuredClone(FMENU);
    menu.categories[0].items[0].vi = '<b onmouseover=alert(1)>Bánh</b>';
    const rr = build(shop, menu);
    assert.equal(rr.ok, true, rr.out);
    for (const f of htmlFiles(rr.dist)) {
      const html = page(rr.dist, f);
      assert.doesNotMatch(html, /<script>alert|<img src=x|<b onmouseover/, f);
    }
    assert.match(page(rr.dist, 've-quan.html'), /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  });
});

describe('place-holder tokens in the data count as empty', () => {
  test('a data file full of the kit\'s tokens builds exactly like the empty one', () => {
    const shop = { ...ESHOP, address: '[ĐỊA CHỈ THẬT]', legalName: '[TÊN HỘ KD]', parking: { vi: '[CHỖ ĐỂ XE]', en: '[PARKING]' }, story: { vi: '[CÂU CHUYỆN THẬT]', en: '[REAL STORY]' }, ordering: { vi: '[CÁCH ĐẶT MÓN]', en: null } };
    const menu = { note: { vi: '[MENU THẬT]', en: null }, categories: [] };
    const r = build(shop, menu);
    assert.equal(r.ok, true, r.out);
    const empty = build(ESHOP, EMENU);
    for (const f of htmlFiles(r.dist)) assert.equal(page(r.dist, f), page(empty.dist, f), f);
  });
  test('a dish whose price is a token shows no price', () => {
    const menu = { note: null, categories: [{ id: 'a', vi: 'Bánh mì', items: [{ vi: 'Bánh mì thử', price: null, desc: { vi: '[NHÂN]', en: null } }] }] };
    const r = build(SHOP, menu);
    assert.equal(r.ok, true, r.out);
    const html = page(r.dist, 'thuc-don.html');
    assert.match(html, /Bánh mì thử/);
    assert.doesNotMatch(html, /class="price"|\[NHÂN\]/);
  });
});

describe('the base path (the domain banhmihoian.ap.vn at "/"; a sub-path still works)', () => {
  test('the default build: canonical, sitemap, robots, og and the 404 base at the domain root', () => {
    const r = build(SHOP, MENU);
    assert.equal(r.ok, true, r.out);
    assert.match(page(r.dist, 'sitemap.xml'), /<loc>https:\/\/banhmihoian\.ap\.vn\/<\/loc>/);
    assert.match(page(r.dist, 'robots.txt'), /Sitemap: https:\/\/banhmihoian\.ap\.vn\/sitemap\.xml/);
    assert.match(page(r.dist, 'en/menu.html'), /<link rel="canonical" href="https:\/\/banhmihoian\.ap\.vn\/en\/menu\.html">/);
    assert.match(page(r.dist, 'index.html'), /<meta property="og:image" content="https:\/\/banhmihoian\.ap\.vn\/assets\/og\.png">/);
    assert.match(page(r.dist, '404.html'), /<base href="\/">/);
    assert.doesNotMatch(page(r.dist, 'index.html'), /github\.io/);
  });
  test('SITE_URL=https://qa-io-vn.github.io/banhmihoian-web/ serves from the sub-path and every link stays relative', () => {
    const r = build(SHOP, MENU, { SITE_URL: 'https://qa-io-vn.github.io/banhmihoian-web/' });
    assert.match(page(r.dist, '404.html'), /<base href="\/banhmihoian-web\/">/);
    for (const f of htmlFiles(r.dist)) {
      for (const m of page(r.dist, f).matchAll(/\s(?:href|src|srcset)="([^"]+)"/g)) {
        if (f === '404.html' && m[1] === '/banhmihoian-web/') continue;
        assert.doesNotMatch(m[1], /^\//, `${f}: ${m[1]}`);
      }
    }
  });
  test('the CNAME file holds exactly the domain', () => assert.equal(readFileSync(path.join(build(SHOP, MENU).dist, 'CNAME'), 'utf8'), 'banhmihoian.ap.vn'));
});

describe('the build refuses wrong data (decision table)', () => {
  const shopCases = [
    ['a phone that is not a number', { phone: 'gọi quán' }, /phone must look like/],
    ['a phone too short', { phone: '0123456' }, /phone must look like/],
    ['a map link that is not Google Maps', { mapsLink: 'https://example.com/map' }, /mapsLink/],
    ['an http map link', { mapsLink: 'http://maps.app.goo.gl/x' }, /mapsLink/],
    ['a Zalo link elsewhere', { zalo: 'https://zalo.example/x' }, /zalo must be/],
    ['a Facebook link elsewhere', { facebook: 'https://fb.example/x' }, /facebook must be/],
    ['a number as the address', { address: 12 }, /"address" must be a text/],
    ['hours as an object', { hours: {} }, /hours must be a list/],
    ['hours at 24:00', { hours: [{ days: [1], vi: 'T2', en: 'Mon', open: '06:00', close: '24:00' }] }, /HH:MM/],
    ['hours on day 7', { hours: [{ days: [7], vi: 'x', en: 'x', open: '06:00', close: '20:00' }] }, /days 0/],
    ['a day in two rows', { hours: [{ days: [1], vi: 'a', en: 'a', open: '06:00', close: '20:00' }, { days: [1, 2], vi: 'b', en: 'b', open: '06:00', close: '12:00' }] }, /two rows/],
    ['opening and closing at the same time', { hours: [{ days: [1], vi: 'a', en: 'a', open: '06:00', close: '06:00' }] }, /same time/],
    ['an hours row without an English label', { hours: [{ days: [1], vi: 'a', open: '06:00', close: '20:00' }] }, /labels/],
    ['a story as a list', { story: ['x'] }, /"story" must be/],
    ['a map link with a tracking part', { mapsLink: 'https://maps.app.goo.gl/v6Z9WyjMhbYTJ1m97?g_st=ic' }, /tracking/],
    ['an unknown service', { services: ['drive-through'] }, /services must list/],
    ['a service twice', { services: ['takeaway', 'takeaway'] }, /services must list/],
    ['address parts with a stray key', { addressParts: { city: 'x' } }, /addressParts/],
    ['a payment line as a number', { payment: 5 }, /"payment" must be/],
  ];
  for (const [name, change, msg] of shopCases) {
    test(`shop: ${name}`, () => {
      const r = build({ ...SHOP, ...change }, MENU);
      assert.equal(r.ok, false);
      assert.match(r.out, msg);
      assert.match(r.out, /Build refused: data\/shop\.json/);
    });
  }
  test('shop: a missing field', () => {
    const shop = { ...SHOP };
    delete shop.phone;
    const r = build(shop, MENU);
    assert.equal(r.ok, false);
    assert.match(r.out, /"phone" must be present/);
  });
  const dish = (o) => ({ note: null, categories: [{ id: 'banh-mi', vi: 'Bánh mì', items: [{ vi: 'Bánh mì thử', ...o }] }] });
  const menuCases = [
    ['a price as text', dish({ price: '30k' }), /whole number of đồng/],
    ['a price of 0', dish({ price: 0 }), /whole number of đồng/],
    ['a price in thousands by mistake', dish({ price: 30.5 }), /whole number of đồng/],
    ['an unknown photo', dish({ photo: 'pizza' }), /photo must be one of/],
    ['an old drawing field', dish({ art: 'banh-mi' }), /unknown field "art"/],
    ['a badge as a list', dish({ badge: ['x'] }), /badge must be/],
    ['an ingredient without a name', dish({ ingredients: [{ en: 'Pork' }] }), /ingredients must be a list/],
    ['main as text', dish({ ingredients: [{ vi: 'Thịt', main: 'yes' }] }), /ingredients must be a list/],
    ['featured as text', dish({ featured: 'yes' }), /featured must be true or false/],
    ['a dish without a name', dish({ vi: '' }), /needs a Vietnamese name/],
    ['a category id with capitals', { note: null, categories: [{ id: 'Banh', vi: 'B', items: [] }] }, /needs an "id"/],
    ['two categories with one id', { note: null, categories: [{ id: 'a', vi: 'A', items: [] }, { id: 'a', vi: 'B', items: [] }] }, /used twice/],
    ['categories as an object', { note: null, categories: {} }, /categories must be a list/],
  ];
  for (const [name, menu, msg] of menuCases) {
    test(`menu: ${name}`, () => {
      const r = build(SHOP, menu);
      assert.equal(r.ok, false);
      assert.match(r.out, msg);
    });
  }
  test('broken JSON is refused with a message, not a crash', () => {
    const dir = path.join(tmp, 'broken');
    mkdirSync(dir);
    writeFileSync(path.join(dir, 'shop.json'), '{ "address": ');
    writeFileSync(path.join(dir, 'menu.json'), JSON.stringify(MENU));
    try {
      execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root, env: { ...process.env, DATA_DIR: dir, DIST_DIR: path.join(tmp, 'broken-dist') }, stdio: 'pipe' });
      assert.fail('should refuse');
    } catch (e) {
      assert.match(e.stderr.toString(), /Build refused/);
    }
  });
  test('boundary: phones with 0 and +84, spaces and dots; hours 00:00 to 23:59 and overnight', () => {
    for (const phone of ['0900 000 000', '+84 900 000 000', '0900.000.000', '02400000000']) assert.equal(build({ ...SHOP, phone }, MENU).ok, true, phone);
    const hours = [{ days: [1], vi: 'a', en: 'a', open: '00:00', close: '23:59' }, { days: [2], vi: 'b', en: 'b', open: '16:00', close: '01:00' }];
    assert.equal(build({ ...SHOP, hours }, MENU).ok, true);
  });
});
