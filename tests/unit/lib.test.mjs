// Unit tests of the "is this fact given?" logic and the small helpers. ISTQB: equivalence partitions and boundary
// values per helper (not given / place-holder / place-holder inside a text / real value), decision table for known().
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { filled, text, textLang, tx, formatPrice, phoneDigits, mapsUrl, known, href, pageUrl, star, countWord, everyDay, madeIn, isLoafCat, keep, PLACEHOLDER, esc, safeJson, nbsp } from '../../src/templates/lib.mjs';
import { siteUrlFrom, basePathOf } from '../../src/templates/data.mjs';

const EMPTY_SHOP = { address: null, mapsLink: null, phone: null, zalo: null, facebook: null, parking: { vi: null, en: null }, legalName: null, hours: [], holidays: { vi: null, en: null }, ordering: { vi: null, en: null }, story: { vi: null, en: null } };
const EMPTY_MENU = { note: { vi: null, en: null }, categories: [] };

describe('filled(): what counts as "not given yet"', () => {
  const NOT_GIVEN = [null, undefined, '', '   ', '\n', '[SĐT]', '[ĐỊA CHỈ THẬT]', '[GIỜ MỞ CỬA]', '[MENU THẬT]', '[TÊN HỘ KD]', '[CÂU CHUYỆN THẬT]', '[ZALO]', '[FACEBOOK]', '[CHỖ ĐỂ XE]', '[NGÀY NGHỈ]', 'Gọi [SĐT]', 'Hộ kinh doanh [TÊN HỘ KD]', {}, []];
  const GIVEN = [0, 30000, 'a', '0900 000 000', 'Số 1 Đường Thử', 'Mở cửa 06:00 [sáng]', '[x]'];
  for (const v of NOT_GIVEN) test(`${JSON.stringify(v)} is not given`, () => assert.equal(filled(v), false));
  for (const v of GIVEN) test(`${JSON.stringify(v)} is given`, () => assert.equal(filled(v), true));
  test('the place-holder rule needs capitals in brackets (lower case notes stay text)', () => {
    assert.equal(PLACEHOLDER.test('[ĐỊA CHỈ THẬT]'), true);
    assert.equal(PLACEHOLDER.test('[2]'), true);
    assert.equal(PLACEHOLDER.test('[ghi chú]'), false);
  });
});

describe('text() and tx(): a { vi, en } pair', () => {
  test('the page language first', () => assert.equal(text({ vi: 'Xin chào', en: 'Hello' }, 'en'), 'Hello'));
  test('English missing: the Vietnamese text, marked lang="vi"', () => {
    assert.equal(text({ vi: 'Xin chào', en: null }, 'en'), 'Xin chào');
    assert.equal(textLang({ vi: 'Xin chào', en: null }, 'en'), 'vi');
    assert.equal(tx({ vi: 'Xin chào', en: '' }, 'en', 'p'), '<p lang="vi">Xin chào</p>');
  });
  test('both missing or place-holders: empty, and tx() prints nothing', () => {
    assert.equal(text({ vi: null, en: null }, 'vi'), '');
    assert.equal(text({ vi: '[CÂU CHUYỆN THẬT]', en: '[REAL STORY]' }, 'en'), '');
    assert.equal(tx({ vi: null, en: null }, 'vi', 'p'), '');
    assert.equal(text(null, 'vi'), '');
    assert.equal(text(undefined, 'en'), '');
  });
  test('a plain string counts for both languages', () => assert.equal(text('Bánh mì', 'en'), 'Bánh mì'));
  test('tx() escapes', () => assert.equal(tx({ vi: '<b>x</b>' }, 'vi'), '<span>&lt;b&gt;x&lt;/b&gt;</span>'));
});

describe('formatPrice()', () => {
  for (const [p, out] of [[30000, '30.000đ'], [5000, '5.000đ'], [1500, '1.500đ'], [120000, '120.000đ'], [null, ''], [undefined, ''], [0, ''], [-5000, ''], [25.5, ''], ['30k', ''], ['[GIÁ]', '']]) {
    test(`${JSON.stringify(p)} -> "${out}"`, () => assert.equal(formatPrice(p), out));
  }
});

describe('phoneDigits(), nbsp()', () => {
  for (const [p, out] of [['0900 000 000', '+84900000000'], ['0977 287 042', '+84977287042'], ['+84 900 000 000', '+84900000000'], ['0900.000.000', '+84900000000'], ['02400000000', '+842400000000'], [null, null], ['', null], ['[SĐT]', null], ['gọi quán', null], ['0123456', null], ['84900000000', null]]) {
    test(`${JSON.stringify(p)} -> ${out}`, () => assert.equal(phoneDigits(p), out));
  }
  test('nbsp keeps a number on one line', () => assert.equal(nbsp('0900 000 000'), '0900&nbsp;000&nbsp;000'));
});

describe('mapsUrl(): directions only from a real address or link', () => {
  test('no address, no link: null (no button)', () => assert.equal(mapsUrl(EMPTY_SHOP), null));
  test('a place-holder address: null', () => assert.equal(mapsUrl({ ...EMPTY_SHOP, address: '[ĐỊA CHỈ THẬT]' }), null));
  test('an address: a Maps search for it', () => assert.equal(mapsUrl({ ...EMPTY_SHOP, address: 'Số 1 Đường Thử' }), 'https://www.google.com/maps/search/?api=1&query=S%E1%BB%91%201%20%C4%90%C6%B0%E1%BB%9Dng%20Th%E1%BB%AD'));
  test('an address pair: the search uses the Vietnamese one', () => assert.equal(mapsUrl({ ...EMPTY_SHOP, address: { vi: 'Số 1', en: 'No. 1' } }), 'https://www.google.com/maps/search/?api=1&query=S%E1%BB%91%201'));
  test("the shop's own link wins", () => assert.equal(mapsUrl({ ...EMPTY_SHOP, address: 'x', mapsLink: 'https://maps.app.goo.gl/a' }), 'https://maps.app.goo.gl/a'));
});

describe('known(): decision table of the blocks', () => {
  test('empty data: nothing is known', () => {
    for (const [k, v] of Object.entries(known(EMPTY_SHOP, EMPTY_MENU))) assert.equal(v, false, k);
  });
  test('each fact switches only its own block', () => {
    const cases = [
      [{ address: 'x' }, ['address', 'maps']],
      [{ mapsLink: 'https://maps.app.goo.gl/a' }, ['maps']],
      [{ phone: '0900 000 000' }, ['phone']],
      [{ phone: '[SĐT]' }, []],
      [{ zalo: 'https://zalo.me/1' }, ['zalo']],
      [{ facebook: 'https://www.facebook.com/a' }, ['facebook']],
      [{ parking: { vi: 'Trước cửa', en: null } }, ['parking']],
      [{ legalName: 'Hộ kinh doanh A' }, ['legalName']],
      [{ hours: [{ days: [1], vi: 'T2', en: 'Mon', open: '06:00', close: '20:00' }] }, ['hours']],
      [{ holidays: { vi: 'Tết', en: null } }, ['holidays']],
      [{ ordering: { vi: 'Tại quầy', en: 'At the counter' } }, ['ordering']],
      [{ story: { vi: 'Chuyện', en: null } }, ['story']],
      [{ address: { vi: 'Số 1', en: 'No. 1' } }, ['address', 'maps']],
      [{ address: { vi: null, en: null } }, []],
      [{ services: ['takeaway'] }, ['services']],
      [{ services: [] }, []],
      [{ payment: { vi: 'Quét mã QR', en: null } }, ['payment']],
    ];
    for (const [change, on] of cases) {
      const k = known({ ...EMPTY_SHOP, ...change }, EMPTY_MENU);
      assert.deepEqual(Object.keys(k).filter((x) => k[x]).sort(), on.sort(), JSON.stringify(change));
    }
  });
  test('a menu with dishes: menu known; the star is the first featured dish, or none', () => {
    const items = [{ vi: 'Món 1' }, { vi: 'Món 2', featured: true }, { vi: 'Món 3', featured: true }];
    const menu = { categories: [{ id: 'a', vi: 'A', items }] };
    assert.equal(known(EMPTY_SHOP, menu).menu, true);
    assert.equal(known(EMPTY_SHOP, menu).star, true);
    assert.equal(star(menu).vi, 'Món 2');
    const plain = { categories: [{ id: 'a', vi: 'A', items: [{ vi: 'Món' }] }] };
    assert.equal(known(EMPTY_SHOP, plain).star, false);
    assert.equal(star(plain), null);
  });
});

describe('sentences that follow the data', () => {
  test('countWord(): words from zero to ten, figures above (boundary 10 / 11)', () => {
    for (const [n, vi, en] of [[0, 'không', 'no'], [1, 'một', 'one'], [5, 'năm', 'five'], [10, 'mười', 'ten'], [11, '11', '11']]) {
      assert.equal(countWord(n, 'vi'), vi);
      assert.equal(countWord(n, 'en'), en);
    }
  });
  test('everyDay(): only one row that covers all seven days may say "every day"', () => {
    const row = (days) => ({ days, vi: 'x', en: 'x', open: '06:30', close: '16:00' });
    assert.equal(everyDay({ hours: [row([0, 1, 2, 3, 4, 5, 6])] }), '06:30 – 16:00');
    assert.equal(everyDay({ hours: [row([1, 2, 3, 4, 5, 6])] }), '');
    assert.equal(everyDay({ hours: [row([1, 2, 3, 4, 5]), row([6, 0])] }), '');
    assert.equal(everyDay({ hours: [] }), '');
  });
  test('madeIn(): the place name only from the address', () => {
    assert.equal(madeIn({ address: { vi: '189A Marina, Khu đô thị Ecopark', en: null } }), 'Ecopark');
    assert.equal(madeIn({ address: 'Số 1 Đường Thử' }), '');
    assert.equal(madeIn({ address: null }), '');
  });
  test('isLoafCat(): a stamp or a list of ingredients makes a group of loaves; glasses and bare names do not', () => {
    assert.equal(isLoafCat({ items: [{ vi: 'A' }, { vi: 'B', photo: 'pate' }] }), true);
    assert.equal(isLoafCat({ items: [{ vi: 'A', ingredients: [{ vi: 'Pate' }] }] }), true);
    assert.equal(isLoafCat({ items: [{ vi: 'A', photo: 'tra-quat' }] }), false);
    assert.equal(isLoafCat({ items: [{ vi: 'A', ingredients: [] }] }), false);
    assert.equal(isLoafCat({ items: [] }), false);
  });
  test('keep(): names of places and things are not torn apart at the end of a line', () => {
    assert.equal(keep('Ecopark, Phụng Công, Hưng Yên'), 'Ecopark, Phụng&nbsp;Công, Hưng&nbsp;Yên');
    assert.equal(keep('ớt chưng, sốt Hội An'), 'ớt&nbsp;chưng, sốt&nbsp;Hội&nbsp;An');
  });
});

describe('links and the base path', () => {
  test('relative links between pages, never root-absolute', () => {
    assert.equal(href('menu', 'vi'), 'thuc-don.html');
    assert.equal(href('menu', 'en'), 'menu.html');
    assert.equal(href('home', 'en', 'vi'), '../index.html');
    assert.equal(href('find', 'vi', 'en'), 'en/find-us.html');
    assert.equal(href('home', 'en'), 'index.html');
  });
  test('public page addresses drop index.html', () => {
    assert.equal(pageUrl('https://a.github.io/r/', 'index.html'), 'https://a.github.io/r/');
    assert.equal(pageUrl('https://a.github.io/r/', 'en/index.html'), 'https://a.github.io/r/en/');
    assert.equal(pageUrl('https://banhmihoian.ap.vn/', 'thuc-don.html'), 'https://banhmihoian.ap.vn/thuc-don.html');
  });
  test('site URL: data/site.json, SITE_URL wins, a slash is added, the base path follows', () => {
    assert.equal(siteUrlFrom({ url: 'https://a.github.io/banhmihoian-web/' }, {}), 'https://a.github.io/banhmihoian-web/');
    assert.equal(siteUrlFrom({ url: 'https://a.github.io/banhmihoian-web/' }, { SITE_URL: 'https://banhmihoian.ap.vn' }), 'https://banhmihoian.ap.vn/');
    assert.equal(basePathOf('https://a.github.io/banhmihoian-web/'), '/banhmihoian-web/');
    assert.equal(basePathOf('https://banhmihoian.ap.vn/'), '/');
  });
  test('site URL: http, no URL or a query is refused', () => {
    for (const u of ['http://banhmihoian.ap.vn/', '', 'banhmihoian.ap.vn', 'https://x.vn/?a=1']) assert.throws(() => siteUrlFrom({ url: u }, {}), /url must be an https address/, u);
  });
});

describe('escaping', () => {
  test('esc() covers the five HTML characters', () => assert.equal(esc(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;'));
  test('safeJson() cannot close a script block', () => assert.doesNotMatch(safeJson({ a: '</script><script>alert(1)</script>' }), /<\/script>/));
});
