// "No invented facts": the committed data holds the shop's real menu board (5 bánh mì, 4 drinks, payment by bank QR at
// the counter) and the facts of its Google Maps listing (address, map link, hours, phone, services); Zalo, Facebook,
// business name and story are still unknown and hidden. The empty fixture (tests/fixtures/empty) proves
// that every block hides again without a menu; the filled fixture (tests/fixtures/filled, synthetic values) proves the
// blocks appear once the owner fills the data files.
// ISTQB: decision table per block (fact empty -> hidden, fact given -> shown), equivalence partitions of the data
// (all empty / menu only / all filled), error guessing (place-holder tokens, sample markers, "coming soon" spam,
// unconfirmed claims, broken links).
import { test, expect, PAGES, FILLED, EMPTY, ANY_TOKEN, FORBIDDEN, SITE_URL, shopTime, isPhone } from './fixtures.js';

const NOT_FOUND = { file: 'khong-co-trang-nay.html' };

test.describe('nothing made up on any page (committed data)', () => {
  for (const p of [...PAGES, NOT_FOUND]) {
    test(`${p.file}: no place-holder token, no sample marker, no filler`, async ({ page }) => {
      await page.goto(p.file);
      const text = await page.locator('body').innerText();
      expect(text.match(ANY_TOKEN)).toBeNull();
      for (const re of FORBIDDEN) expect(text, String(re)).not.toMatch(re);
      const html = await page.content();
      expect(html.match(ANY_TOKEN)).toBeNull();
      for (const re of FORBIDDEN) expect(html, String(re)).not.toMatch(re);
    });
  }

  test('claims the shop has not made stay out (the board ingredients are real now)', async ({ page }) => {
    const claims = [/kẹp ngay khi (bạn )?gọi/i, /made when you order/i, /nướng lại/i, /warmed through/i, /nhân đầy/i, /full filling/i, /gia truyền/i, /ngon nhất/i, /số 1\b/i, /nướng củi/i, /homemade/i, /tự làm/i];
    for (const p of PAGES) {
      await page.goto(p.file);
      const html = await page.content();
      for (const re of claims) expect(html, `${p.file} ${re}`).not.toMatch(re);
    }
  });

  test('the name is the lettering of the logo, with the tagline under it, in both languages', async ({ page }) => {
    await page.goto('index.html');
    await expect(page.locator('h1')).toHaveText('Bánh Mì Hội An');
    await expect(page.locator('h1 img')).toHaveAttribute('src', 'assets/logo/chu.svg');
    await expect(page.locator('.hero .tagline')).toHaveText('HoiAn Bread · Hương vị phố cổ');
    await expect(page.locator('.sheet h2')).toHaveText('Mỗi ổ một con tem.');
    await expect(page.locator('.sheet .sub')).toHaveText('Nhìn tem là biết ổ.');
    await expect(page.locator('footer .foot-brand img')).toHaveAttribute('alt', 'Bánh Mì Hội An');
    await page.goto('en/index.html');
    await expect(page.locator('.hero .tagline')).toHaveText(/^HoiAn Bread · The taste of the old town\s*Hương vị phố cổ$/);
    await expect(page.locator('.sheet h2')).toHaveText('Every loaf has its stamp.');
    for (const p of PAGES) {
      await page.goto(p.file);
      expect(await page.content(), p.file).not.toMatch(/Vỏ giòn, gói giấy|A crisp crust, wrapped in paper/);
    }
  });

  test('the shop facts from its Maps listing show: address, directions, hours, phone, services, delivery by phone', async ({ page }) => {
    await page.goto('index.html');
    await expect(page.locator('.addr')).toHaveText('189A Marina, Khu đô thị Ecopark, Phụng Công, Hưng Yên');
    const maps = page.locator('main a[href^="https://maps.app.goo.gl/"]');
    await expect(maps.first()).toHaveAttribute('href', 'https://maps.app.goo.gl/v6Z9WyjMhbYTJ1m97');
    for (const a of await page.locator('a[href*="maps.app.goo.gl"]').all()) {
      expect(await a.getAttribute('href')).not.toMatch(/[?#]/); // no ?g_st=ic tracking
      await expect(a).toHaveAttribute('rel', 'noopener noreferrer');
      await expect(a).toHaveAttribute('target', '_blank');
    }
    await expect(page.locator('.gio')).toHaveText(/^Giờ mở cửa\s*06:30 – 16:00\s*Thứ Hai – Chủ Nhật$/);
    await expect(page.locator('[data-hours-status]')).toHaveText('Đang mở · đến 16:00'); // Friday 10:00
    await expect(page.locator('main a[href="tel:+84977287042"]')).toHaveText('0977 287 042');
    await expect(page.locator('.goi .order')).toHaveText('Gọi điện để đặt giao hàng.');
    await expect(page.locator('.more .chips li')).toHaveText(['Ăn tại chỗ', 'Mang đi', 'Giao hàng']);
    await expect(page.locator('footer .legal')).toHaveText('189A Marina, Khu đô thị Ecopark, Phụng Công, Hưng Yên · 0977 287 042');
    await page.goto('en/find-us.html');
    await expect(page.locator('.addr')).toHaveText('189A Marina, Ecopark, Phung Cong, Hung Yen');
    await expect(page.locator('.info h2')).toHaveText(['Opening hours', 'Address', 'Call us']);
    await expect(page.locator('.more .chips li')).toHaveText(['Dine-in', 'Takeaway', 'Delivery']);
    await expect(page.locator('.order')).toHaveText('Call us for delivery.');
    await expect(page.locator('.info .btns a')).toHaveText([/^Directions in Google Maps/]);
    await expect(page.locator('iframe')).toHaveCount(0);
  });

  test('still unknown and hidden: Zalo, Facebook, business name, story, rating', async ({ page }) => {
    for (const p of PAGES) {
      await page.goto(p.file);
      await expect(page.locator('a[href*="zalo.me"], a[href*="facebook.com"], .story'), p.file).toHaveCount(0);
      const text = await page.locator('body').innerText();
      expect(text, p.file).not.toMatch(/Hộ kinh doanh|Household business|4,8|4\.8|đánh giá|reviews/i);
    }
  });

  const BREAD = [
    ['Đặc Biệt', 'House Special', '45.000đ'],
    ['Hội An', 'Hoi An Classic Bread', '35.000đ'],
    ['Gà Nướng', 'Grilled Chicken Bread', '35.000đ'],
    ['Pate Chả', 'Pate & Pork Roll Bread', '30.000đ'],
    ['Pate', 'Pate Bread', '20.000đ'],
  ];
  const DRINKS = [['Nước Mót', 'Hoi An Herbal Drink'], ['Trà Quất', 'Kumquat Tea'], ['Sữa Đậu Nành', 'Soy Milk'], ['Trà Chanh', 'Lime Iced Tea']];
  const STAMPS = ['dac-biet', 'hoi-an', 'ga-nuong', 'pate-cha', 'pate'];

  test('menu: the five bánh mì with stamp, ingredients and price, then the four drinks at 15.000đ, how to pay and the tax line', async ({ page }) => {
    await page.goto('thuc-don.html');
    await expect(page.locator('.soon, .note')).toHaveCount(0);
    await expect(page.locator('.side a')).toHaveText(['Bánh mì', 'Đồ uống']);
    await expect(page.locator('#banh-mi .row h3')).toHaveText(BREAD.map((b) => b[0]));
    await expect(page.locator('#banh-mi .row .alt')).toHaveText(BREAD.map((b) => b[1]));
    await expect(page.locator('#banh-mi .row .price')).toHaveText(BREAD.map((b) => b[2]));
    expect(await page.locator('#banh-mi .row img.tem').evaluateAll((els) => els.map((e) => e.getAttribute('src').replace(/^.*\/tem-(.*)-\d+\.webp$/, '$1')))).toEqual(STAMPS);
    await expect(page.locator('#banh-mi .ing')).toHaveText([
      'Thịt heo, gà nướng, chả, pate, rau thơm, nộm, ớt chưng, sốt Hội An',
      'Thịt heo, pate, rau thơm, nộm, ớt chưng, sốt Hội An',
      'Gà nướng, pate, rau thơm, nộm, ớt chưng, sốt Hội An',
      'Chả, pate, rau thơm, nộm, ớt chưng, sốt Hội An',
      'Pate, rau thơm, nộm, ớt chưng, sốt Hội An',
    ]);
    await expect(page.locator('#banh-mi .row.feat')).toHaveCount(1);
    await expect(page.locator('#banh-mi .row.feat h3')).toHaveText('Đặc Biệt');
    await expect(page.locator('#do-uong .ly h3')).toHaveText(DRINKS.map((x) => x[0]));
    await expect(page.locator('#do-uong .ly .alt')).toHaveText(DRINKS.map((x) => x[1]));
    await expect(page.locator('#do-uong .ly .price')).toHaveText(Array(4).fill('15.000đ'));
    await expect(page.locator('#do-uong .ly img')).toHaveCount(4);
    await expect(page.locator('[data-item]')).toHaveCount(9);
    await expect(page.locator('.pay')).toHaveText('Trả tiền ở quầy, quét mã QR ngân hàng.');
    await expect(page.locator('.tax')).toHaveText('Giá đã gồm thuế.');
    await page.goto('en/menu.html');
    await expect(page.locator('#banh-mi .row h3')).toHaveText(BREAD.map((b) => b[1]));
    await expect(page.locator('#banh-mi .row .alt')).toHaveText(BREAD.map((b) => b[0]));
    await expect(page.locator('#banh-mi .ing').first()).toHaveText('Pork, grilled chicken, pork roll, pate, herbs, pickled slaw, chili jam, Hoi An sauce');
    await expect(page.locator('.pay')).toHaveText('Pay at the counter by scanning the bank QR.');
    await expect(page.locator('.tax')).toHaveText('Prices include tax.');
  });

  test('menu: the bridges explain what is in each loaf on a computer, and stay away on a phone', async ({ page }, testInfo) => {
    for (const [f, name] of [['thuc-don.html', 'cau-tam-nhip-'], ['en/menu.html', 'cau-tam-nhip-en-']]) {
      await page.goto(f);
      await expect(page.locator('.cau8')).toHaveCount(5);
      const big = page.locator('.cau-chu img');
      expect(await big.getAttribute('src')).toContain(`assets/hinh/${name}`);
      expect((await big.getAttribute('alt')).split(', ')).toHaveLength(8);
      if (isPhone(testInfo)) for (const b of await page.locator('.cau8, .cau-chu').all()) await expect(b).toBeHidden();
      else for (const b of await page.locator('.cau8, .cau-chu').all()) await expect(b).toBeVisible();
    }
  });

  test('home: every loaf as a stamp with its price, the House Special large with its seal, then the drinks, Pan and the map, and the visit block', async ({ page }, testInfo) => {
    await page.goto('index.html');
    const phone = isPhone(testInfo);
    // on a phone the House Special stands alone as one large stamp and the other four follow below; the words about the
    // stamps, the dark panel and the second name of the shop are for wider screens
    await expect(page.locator('.lon')).toHaveCount(1);
    await expect(page.locator('.lon')).toBeVisible({ visible: phone });
    await expect(page.locator('.lon .price')).toHaveText(BREAD[0][2]);
    await expect(page.locator('.tems .o:not(.feat):visible')).toHaveCount(4);
    for (const sel of ['.tems .o.feat', '.sheet .sub', '.tagline .nhan']) await expect(page.locator(sel), sel).toBeVisible({ visible: !phone });
    await expect(page.locator('.tems h3')).toHaveText(BREAD.map((b) => b[0]));
    await expect(page.locator('.tems .price')).toHaveText(BREAD.map((b) => b[2]));
    const feat = page.locator('.tems .o.feat');
    await expect(feat).toHaveCount(1);
    await expect(feat.locator('.line')).toHaveText('Tám thứ trong một ổ.');
    await expect(feat.locator('.nen-thu')).toHaveAttribute('alt', 'Nên thử');
    await expect(page.locator('.drinks .ly')).toHaveCount(4);
    await expect(page.locator('.drinks .price')).toHaveText(Array(4).fill('15.000đ'));
    await expect(page.locator('.pay')).toHaveText('Trả tiền ở quầy, quét mã QR ngân hàng.');
    await expect(page.locator('.hero .cta a')).toHaveText(['Xem thực đơn', /^Chỉ đường/]);
    const order = () => page.locator('main > section').evaluateAll((els) => els.map((e) => e.getAttribute('aria-labelledby')));
    expect(await order()).toEqual(['hero-title', 'do-uong-title', 'pan-title', 'visit-title']);
    await expect(page.locator('#pan-title')).toHaveText('Chủ tiệm là Pan');
    await page.goto('en/index.html');
    expect(await order()).toEqual(['hero-title', 'do-uong-title', 'pan-title', 'visit-title']);
    await expect(page.locator('#pan-title')).toHaveText('Our owner is Pan');
    await expect(page.locator('.o.feat .line')).toHaveText('Eight things in one loaf.');
    await expect(page.locator('.o.feat .nen-thu')).toHaveAttribute('alt', 'Try this');
  });

  test('phone: a tap on the large stamp opens the loaves of the menu', async ({ page }, testInfo) => {
    test.skip(!isPhone(testInfo), 'the large stamp is on phones only');
    await page.goto('index.html');
    await page.locator('.lon').click();
    await expect(page).toHaveURL(/thuc-don\.html#banh-mi$/);
    await expect(page.locator('#banh-mi')).toBeInViewport();
  });

  test('about: the idea in one picture and two sentences, no word about real stamps while none are printed; the counts come from the menu', async ({ page }) => {
    await page.goto('ve-quan.html');
    await expect(page.locator('.nam-o img')).toHaveAttribute('alt', 'Hình vẽ năm ổ bánh mì đã gói, mỗi ổ một con tem');
    await expect(page.locator('.about h2')).toHaveText('Mỗi ổ một con tem.Nhìn tem là biết ổ.');
    await expect(page.locator('.about .lead')).toHaveText(['Trên trang này, mỗi loại bánh mang một con tem riêng.', 'Bánh Mì Hội An bán năm loại bánh mì kiểu Hội An và bốn món nước, làm tại Ecopark.']);
    await expect(page.locator('.viec')).toHaveCount(0);
    await page.goto('en/about.html');
    await expect(page.locator('.about .lead').last()).toHaveText('Bánh Mì Hội An serves five kinds of Hội An style bánh mì and four drinks, made in Ecopark.');
    await expect(page.locator('.viec')).toHaveCount(0);
    for (const p of [...PAGES, NOT_FOUND]) {
      await page.goto(p.file);
      expect(await page.locator('body').innerText(), p.file).not.toMatch(/dán tem|đóng ngày|tiệm dán|stamped|dated\b/i);
    }
  });

  test('no order is taken on the site: no form, no field, no basket, no word that promises one', async ({ page }) => {
    for (const p of [...PAGES, NOT_FOUND]) {
      await page.goto(p.file);
      await expect(page.locator('form, input, select, textarea'), p.file).toHaveCount(0);
      expect(await page.locator('body').innerText(), p.file).not.toMatch(/giỏ hàng|đặt hàng ngay|đặt online|thanh toán online|add to cart|checkout|order online|order now/i);
    }
  });

  test('no indicative-price note, no sample marker, no QR image and no bank details on any page', async ({ page }) => {
    for (const p of [...PAGES, NOT_FOUND]) {
      await page.goto(p.file);
      const html = await page.content();
      expect(html, p.file).not.toMatch(/Giá tham khảo|Indicative prices/i);
      expect(html, p.file).not.toMatch(/số tài khoản|account (number|no)|\bSTK\b|vietqr|napas|ngân hàng (TMCP|Vietcombank|Techcombank|MB|BIDV|ACB|VPBank|TPBank|Agribank)/i);
      for (const src of await page.locator('img').evaluateAll((els) => els.map((e) => e.getAttribute('src')))) expect(src, p.file).not.toMatch(/qr|board|bang|menu-board/i);
    }
  });
});

test.describe('empty fixture: every block hides without a menu (tests/fixtures/empty)', () => {
  test('hidden while empty: no price, phone, map, hours, stamps, contact or legal line', async ({ page }) => {
    for (const p of PAGES) {
      await page.goto(EMPTY + p.file);
      await expect(page.locator('a[href^="tel:"]'), p.file).toHaveCount(0);
      await expect(page.locator('a[href*="google."], a[href*="goo.gl"], a[href*="zalo.me"], a[href*="facebook.com"]'), p.file).toHaveCount(0);
      await expect(page.locator('.price, .info, .more, .visit, [data-hours-status], #hours-data, .sheet, .lon, .legal, [data-item], .side, .story, .pay, .tax, .chips, .cau-chu'), p.file).toHaveCount(0);
      expect(await page.locator('body').innerText(), p.file).not.toMatch(/\d{1,3}\.\d{3}đ|Ecopark|năm loại|five kinds/i);
      expect(await page.locator('meta[name="description"]').getAttribute('content'), p.file).not.toMatch(/\d|Ecopark|năm loại|five kinds/i);
    }
  });

  test('one calm line where a whole page would be empty: the menu and find-us pages only', async ({ page }) => {
    const soon = { 'thuc-don.html': 'Thực đơn và giá: tiệm sẽ đăng sớm.', 'en/menu.html': 'The menu and prices will be posted soon.', 'tim-quan.html': 'Địa chỉ và giờ mở cửa: tiệm sẽ đăng sớm.', 'en/find-us.html': 'The address and opening hours will be posted soon.' };
    for (const p of PAGES) {
      await page.goto(EMPTY + p.file);
      if (soon[p.file]) {
        await expect(page.locator('.soon')).toHaveCount(1);
        await expect(page.locator('.soon p')).toHaveText(soon[p.file]);
      } else await expect(page.locator('.soon')).toHaveCount(0);
    }
  });

  test('home without facts: only the name, the tagline and the way to the about page', async ({ page }) => {
    await page.goto(`${EMPTY}index.html`);
    await expect(page.locator('main > section')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Bánh Mì Hội An');
    await expect(page.locator('.hero .cta a')).toHaveText(['Về tiệm']);
    await expect(page.getByRole('link', { name: /Chỉ đường/ })).toHaveCount(0);
  });

  test('no place-holder, sample marker or filler in the empty build either', async ({ page }) => {
    for (const p of PAGES) {
      await page.goto(EMPTY + p.file);
      const html = await page.content();
      expect(html.match(ANY_TOKEN), p.file).toBeNull();
      for (const re of FORBIDDEN) expect(html, `${p.file} ${re}`).not.toMatch(re);
    }
  });
});

test.describe('no broken links or images', () => {
  test('every image on every page loads (naturalWidth > 0) and has alt text', async ({ page }) => {
    for (const p of [...PAGES, NOT_FOUND]) {
      await page.goto(p.file);
      await page.waitForLoadState('networkidle');
      await page.locator('img').evaluateAll((els) => els.forEach((i) => { i.loading = 'eager'; })); // the ones below, and the ones this screen hides
      for (const img of await page.locator('img').all()) {
        await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth), { message: `${p.file} ${await img.getAttribute('src')}` }).toBeGreaterThan(0);
        expect(await img.getAttribute('alt'), p.file).not.toBeNull();
      }
    }
  });

  test('every internal link answers 200 (all three builds)', async ({ page, request, baseURL }) => {
    for (const base of [baseURL, FILLED, EMPTY]) {
      const seen = new Set();
      for (const p of PAGES) {
        await page.goto(base + p.file);
        const hrefs = await page.locator('a[href], link[href]').evaluateAll((els) => els.map((e) => e.href));
        for (const h of hrefs) {
          const u = new URL(h);
          if (u.hostname !== 'localhost') continue;
          u.hash = '';
          if (seen.has(u.href)) continue;
          seen.add(u.href);
          expect((await request.get(u.href)).status(), `${p.file} -> ${u.href}`).toBe(200);
        }
      }
      expect(seen.size).toBeGreaterThan(10);
    }
  });

  test('sitemap.xml and robots.txt use the site URL', async ({ request, baseURL }) => {
    const sm = await (await request.get(`${baseURL}sitemap.xml`)).text();
    expect([...sm.matchAll(/<loc>/g)]).toHaveLength(8);
    expect(sm).toContain(`<loc>${SITE_URL}</loc>`);
    expect(sm).toContain(`<loc>${SITE_URL}en/find-us.html</loc>`);
    const robots = await (await request.get(`${baseURL}robots.txt`)).text();
    expect(robots).toContain(`Sitemap: ${SITE_URL}sitemap.xml`);
  });
});

test.describe('filled data: every block appears (synthetic fixture)', () => {
  test('home: stamps with prices, directions, hours with the open line, address, contact, ordering, legal line', async ({ page }) => {
    await page.goto(`${FILLED}index.html`);
    await expect(page.locator('.tems .o')).toHaveCount(3);
    await expect(page.locator('.tems .o.feat')).toHaveCount(1); // two dishes are marked "featured": the first one is the large one
    const feat = page.locator('.tems .o.feat');
    await expect(feat.locator('h3')).toHaveText('Bánh mì thử một');
    await expect(feat.locator('.price')).toHaveText('30.000đ / ổ');
    await expect(feat.locator('.line')).toHaveText('Hai thứ trong một ổ.');
    await expect(feat.locator('.nen-thu')).toHaveText('Thử trước'); // other words than the two drawn seals: set as text
    // a loaf without artwork and without a price: a plain stamp with its name, no price
    const plain = page.locator('.tems .o').nth(2);
    await expect(plain.locator('.tem.trong')).toHaveText('Bánh mì thử ba');
    await expect(plain.locator('.price, img')).toHaveCount(0);
    await expect(page.locator('.more .chips li')).toHaveText(['Ăn tại chỗ', 'Mang đi']);
    await expect(page.locator('.pay')).toHaveText('Trả tiền thử.');
    await expect(page.locator('.hero .cta a').first()).toHaveText('Xem thực đơn');
    await expect(page.locator('.hero a[href^="https://maps.app.goo.gl/"]')).toHaveCount(1);
    await expect(page.locator('header a[href^="https://maps.app.goo.gl/"]')).toBeAttached();
    await expect(page.locator('.gio .big')).toHaveText(['06:00 – 20:00', '06:30 – 21:00']);
    await expect(page.locator('.gio')).toContainText('Ngày nghỉ: Nghỉ mùng 1 Tết');
    await expect(page.locator('[data-hours-status]')).toHaveText('Đang mở · đến 20:00'); // Friday 10:00
    await expect(page.locator('.addr')).toHaveText('Số 1 Đường Thử, Phường Thử, TP Thử');
    await expect(page.locator('.noi')).toContainText('Gửi xe: Gửi xe máy trước cửa');
    await expect(page.locator('main a[href="tel:+84900000000"]')).toHaveCount(1);
    await expect(page.locator('main a[href="https://zalo.me/0900000000"]')).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(page.locator('main a[href="https://www.facebook.com/trang-thu"]')).toHaveCount(1);
    await expect(page.locator('main .order')).toContainText('Mua tại quầy hoặc mang đi.');
    await expect(page.locator('footer .legal')).toHaveText('Hộ kinh doanh Thử · Số 1 Đường Thử, Phường Thử, TP Thử · 0900 000 000');
    // counts and hours that differ by day never reach a sentence that says "every day"
    expect(await page.locator('meta[name="description"]').getAttribute('content')).toBe('Ba loại bánh mì kiểu Hội An, từ 25.000đ.');
  });

  test('the open line follows the shop clock (closed early morning, closed late Saturday)', async ({ page }) => {
    await page.clock.setFixedTime(shopTime('05:30'));
    await page.goto(`${FILLED}index.html`);
    await expect(page.locator('[data-hours-status]')).toHaveText('Đang nghỉ · mở lại lúc 06:00');
    await page.clock.setFixedTime(shopTime('22:00', 1)); // Saturday 22:00
    await page.goto(`${FILLED}en/index.html`);
    await expect(page.locator('[data-hours-status]')).toHaveText('Closed · opens at 06:30, Sunday');
  });

  test('menu: sections, names in both languages, prices, a dish without a price shows no price', async ({ page }) => {
    await page.goto(`${FILLED}thuc-don.html`);
    await expect(page.locator('.soon')).toHaveCount(0);
    await expect(page.locator('.page-h .note')).toHaveText('Giá tính theo ổ.');
    await expect(page.locator('.side a')).toHaveText(['Bánh mì', 'Nước']);
    await expect(page.locator('.cat')).toHaveCount(2);
    await expect(page.locator('[data-item]')).toHaveCount(4);
    const three = page.locator('[data-item]').filter({ hasText: 'Bánh mì thử ba' });
    await expect(three.locator('.price')).toHaveCount(0);
    const drink = page.locator('[data-item]').filter({ hasText: 'Nước thử' });
    await expect(drink.locator('.price')).toHaveText('15.000đ');
    await expect(drink.locator('img')).toHaveCount(0); // a drink without a drawing
    // the drawings no longer say what the data says: no bridge, neither small nor large; the tax line only when the shop says so
    await expect(page.locator('.cau8, .cau-chu, .tax')).toHaveCount(0);
    await page.locator('.side a', { hasText: 'Nước' }).click();
    await expect(page).toHaveURL(/#nuoc$/);
    await page.goto(`${FILLED}en/menu.html`);
    await expect(page.locator('[data-item] h3').first()).toHaveText('Test sandwich one');
    await expect(page.locator('[data-item] .alt').first()).toHaveAttribute('lang', 'vi');
    await expect(page.locator('[data-item] .ing').first()).toHaveText('Test filling, rau thử');
    await expect(page.locator('[data-item] .ing [lang="vi"]')).toHaveText('rau thử');
    await expect(page.locator('[data-item] .price small').first()).toHaveText('/ loaf');
  });

  test('about: the story, and the sentence without a place name that the address does not give', async ({ page }) => {
    await page.goto(`${FILLED}ve-quan.html`);
    // the synthetic shop does put stamps on its loaves (stampsOnLoaves: true)
    await expect(page.locator('.viec li')).toHaveText(['Gói lại.', 'Dán tem.', 'Đóng ngày.', 'Của bạn.']);
    await expect(page.locator('.about .lead').first()).toHaveText('Gói xong, ổ nào cũng giống ổ nào. Nên tiệm dán cho mỗi loại một con tem.');
    await expect(page.locator('.story p')).toHaveText('Câu chuyện thử của quán.');
    await expect(page.locator('.about .lead').last()).toHaveText('Bánh Mì Hội An bán ba loại bánh mì kiểu Hội An và một món nước.');
    await page.goto(`${FILLED}en/about.html`);
    await expect(page.locator('.story p')).toHaveText('A test story of the shop.');
    await expect(page.locator('.about .lead').last()).toHaveText('Bánh Mì Hội An serves three kinds of Hội An style bánh mì and one drink.');
  });

  test('find us: hours, address, phone, parking and the buttons; no "coming soon" line', async ({ page }) => {
    await page.goto(`${FILLED}tim-quan.html`);
    await expect(page.locator('.soon')).toHaveCount(0);
    await expect(page.locator('.info h2')).toHaveText(['Giờ mở cửa', 'Địa chỉ', 'Gọi tiệm']);
    await expect(page.locator('.noi')).toContainText('Gửi xe máy trước cửa');
    await expect(page.locator('.info .btns a')).toHaveText([/Chỉ đường Google Maps/, /Nhắn Zalo/, /Facebook/]);
    await page.goto(`${FILLED}en/find-us.html`);
    await expect(page.locator('.noi')).toContainText('Motorbikes park at the door');
  });

  test('the filled build also has no place-holder, no sample marker and no filler', async ({ page }) => {
    for (const p of PAGES) {
      await page.goto(FILLED + p.file);
      const html = await page.content();
      expect(html.match(ANY_TOKEN), p.file).toBeNull();
      for (const re of FORBIDDEN) expect(html, `${p.file} ${re}`).not.toMatch(re);
    }
  });
});
