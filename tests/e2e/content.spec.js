// "No invented facts": the committed data holds the shop's real menu board (5 bánh mì, 4 drinks, payment by bank QR at
// the counter) and the facts of its Google Maps listing (address, map link, hours, phone, services); Zalo, Facebook,
// business name and story are still unknown and hidden. The empty fixture (tests/fixtures/empty) proves
// that every block hides again without a menu; the filled fixture (tests/fixtures/filled, synthetic values) proves the
// blocks appear once the owner fills the data files.
// ISTQB: decision table per block (fact empty -> hidden, fact given -> shown), equivalence partitions of the data
// (all empty / menu only / all filled), error guessing (place-holder tokens, sample markers, "coming soon" spam,
// unconfirmed claims, broken links).
import { test, expect, PAGES, FILLED, EMPTY, ANY_TOKEN, FORBIDDEN, SITE_URL, shopTime } from './fixtures.js';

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

  test('the brand line and the tagline lead the home page in both languages', async ({ page }) => {
    await page.goto('index.html');
    await expect(page.locator('h1')).toContainText('HoiAn Bread');
    await expect(page.locator('h1')).toContainText('Bánh Mì Hội An');
    await expect(page.locator('.hero .tagline')).toContainText('Hương vị phố cổ');
    await expect(page.locator('.hero .tagline')).toContainText('The taste of the old town');
    await expect(page.locator('footer .foot-brand p')).toHaveText('Hương vị phố cổ');
    await page.goto('en/index.html');
    await expect(page.locator('footer .foot-brand p')).toHaveText('The taste of the old town');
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
    await expect(page.locator('.hours tr')).toHaveCount(1);
    await expect(page.locator('.hours')).toContainText('Thứ Hai – Chủ Nhật');
    await expect(page.locator('.hours')).toContainText('06:30 – 16:00');
    await expect(page.locator('[data-hours-status]')).toHaveText('Đang mở · đến 16:00'); // Friday 10:00
    await expect(page.locator('main a[href="tel:+84977287042"]')).toHaveText('Gọi quán: 0977 287 042');
    await expect(page.locator('.hero .chips li')).toHaveText(['Ăn tại chỗ', 'Mang đi', 'Giao hàng']);
    await expect(page.locator('main .order')).toHaveText('Gọi điện để đặt giao hàng.');
    await expect(page.locator('footer .legal')).toHaveText('189A Marina, Khu đô thị Ecopark, Phụng Công, Hưng Yên · 0977 287 042');
    await page.goto('en/find-us.html');
    await expect(page.locator('.find .addr')).toHaveText('189A Marina, Ecopark, Phung Cong, Hung Yen');
    await expect(page.locator('.find dt')).toHaveText(['Address', 'Opening hours', 'Phone']);
    await expect(page.locator('.find .chips li')).toHaveText(['Dine-in', 'Takeaway', 'Delivery']);
    await expect(page.locator('.find .order')).toHaveText('Call us for delivery.');
    await expect(page.locator('.find .btns a')).toHaveText([/Directions in Google Maps/, 'Call us: 0977 287 042']);
    await expect(page.locator('.find')).toContainText('Hoi An Bread | Bánh Mỳ Hội An');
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
    ['Pate Chả', 'Pate & Pork Roll Bread', '25.000đ'],
    ['Pate', 'Pate Bread', '20.000đ'],
  ];
  const DRINKS = [['Nước Mót', 'Hoi An Herbal Drink'], ['Trà Quất', 'Kumquat Tea'], ['Sữa Đậu Nành', 'Soy Milk'], ['Trà Chanh', 'Lime Iced Tea']];

  test('menu: the five bánh mì of the board with their ingredients and prices, then the four drinks at 15.000đ', async ({ page }) => {
    await page.goto('thuc-don.html');
    await expect(page.locator('.soon, .note')).toHaveCount(0);
    await expect(page.locator('.side a')).toHaveText(['Bánh mì', 'Đồ uống']);
    await expect(page.locator('#banh-mi .dish')).toHaveCount(5);
    await expect(page.locator('#banh-mi .dish .nm')).toHaveText(BREAD.map((b) => b[0]));
    await expect(page.locator('#banh-mi .dish .alt')).toHaveText(BREAD.map((b) => b[1]));
    await expect(page.locator('#banh-mi .dish .price')).toHaveText(BREAD.map((b) => b[2]));
    await expect(page.locator('#banh-mi .lbl').first()).toHaveText('Bánh mì');
    const special = page.locator('#banh-mi .dish.feat');
    await expect(special).toHaveCount(1);
    await expect(special.locator('.badge')).toHaveText('Nên thử · Must try');
    await expect(special.locator('.ing li')).toHaveCount(8);
    await expect(special.locator('.ing li.main > span:first-child')).toHaveText(['Thịt heo', 'Gà nướng', 'Chả']);
    await expect(special.locator('.ing li').last()).toHaveText(/Sốt Hội An\s*Hoi An sauce/);
    await expect(page.locator('#banh-mi .dish').nth(4).locator('.ing li')).toHaveText([/^Pate/, /Rau thơm\s*Herbs/, /Nộm\s*Pickled slaw/, /Ớt chưng\s*Chili jam/, /Sốt Hội An\s*Hoi An sauce/]);
    await expect(page.locator('#banh-mi .dish').nth(3).locator('.ing li.main')).toHaveText(/Chả\s*Pork roll/);
    // the main ingredients are bold in the accent colour
    const main = await special.locator('.ing li.main > span:first-child').first().evaluate((e) => getComputedStyle(e).fontWeight);
    expect(Number(main)).toBeGreaterThanOrEqual(700);
    await expect(page.locator('#do-uong .drink b')).toHaveText(DRINKS.map((x) => x[0]));
    await expect(page.locator('#do-uong .drink i')).toHaveText(DRINKS.map((x) => x[1]));
    await expect(page.locator('#do-uong .drink .price')).toHaveText(Array(4).fill('15.000đ'));
    await expect(page.locator('[data-item]')).toHaveCount(9);
    await expect(page.locator('.pay')).toHaveText('Thanh toán: Thanh toán tại quầy bằng mã QR ngân hàng.');
    await page.goto('en/menu.html');
    await expect(page.locator('#banh-mi .dish .nm')).toHaveText(BREAD.map((b) => b[1]));
    await expect(page.locator('#banh-mi .dish .alt')).toHaveText(BREAD.map((b) => b[0]));
    await expect(page.locator('#banh-mi .dish.feat .badge')).toHaveText('Must try · Nên thử');
    await expect(page.locator('.pay')).toHaveText('Payment: Pay at the counter by scanning the bank QR.');
  });

  test('home: the five bánh mì as a stamp sheet in the hero, the House Special the big one, then the drinks and the payment line', async ({ page }) => {
    await page.goto('index.html');
    await expect(page.locator('.sheet .dish.feat .badge')).toHaveText('Nên thử · Must try');
    await expect(page.locator('.sheet .dish.feat .dn')).toContainText('Đặc Biệt');
    await expect(page.locator('.sheet .dish.feat .amt')).toHaveText('45.000đ');
    await expect(page.locator('.cards .dish .nm')).toHaveText(BREAD.map((b) => b[0]));
    await expect(page.locator('.cards .dish .price')).toHaveText(BREAD.map((b) => b[2]));
    await expect(page.locator('.cards .dish.feat .mainline')).toHaveText('Thịt heo · Gà nướng · Chả');
    const edge = await page.locator('.cards .dish').nth(1).evaluate((e) => getComputedStyle(e).getPropertyValue('mask-image'));
    expect(edge, 'perforated stamp edge').toMatch(/radial-gradient/);
    await expect(page.locator('.drinks .drink')).toHaveCount(4);
    await expect(page.locator('.drinks .price')).toHaveText(Array(4).fill('15.000đ'));
    await expect(page.locator('.pay')).toHaveText('Thanh toán: Thanh toán tại quầy bằng mã QR ngân hàng.');
    await expect(page.locator('.hero .cta a').first()).toHaveText('Xem thực đơn');
    const order = await page.locator('main > section').evaluateAll((els) => els.map((e) => e.getAttribute('aria-labelledby')));
    expect(order).toEqual(['hero-title', 'do-uong-title', 'visit-title']);
    await expect(page.locator('.hero .sheet .dish')).toHaveCount(5);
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
  test('hidden while empty: no price, phone, map, hours, featured dishes, contact or legal line', async ({ page }) => {
    for (const p of PAGES) {
      await page.goto(EMPTY + p.file);
      await expect(page.locator('a[href^="tel:"]'), p.file).toHaveCount(0);
      await expect(page.locator('a[href*="google."], a[href*="goo.gl"], a[href*="zalo.me"], a[href*="facebook.com"]'), p.file).toHaveCount(0);
      await expect(page.locator('.price, .hours, [data-hours-status], #hours-data, .cards, .legal, [data-item], .side, .story, .pay, .chips'), p.file).toHaveCount(0);
      expect(await page.locator('body').innerText(), p.file).not.toMatch(/\d{1,3}\.\d{3}đ/);
    }
  });

  test('one calm line where a whole page would be empty: the menu and find-us pages only', async ({ page }) => {
    const soon = { 'thuc-don.html': 'Thực đơn và giá: quán sẽ đăng sớm.', 'en/menu.html': 'The menu and prices will be posted soon.', 'tim-quan.html': 'Địa chỉ và giờ mở cửa: quán sẽ đăng sớm.', 'en/find-us.html': 'The address and opening hours will be posted soon.' };
    for (const p of PAGES) {
      await page.goto(EMPTY + p.file);
      if (soon[p.file]) {
        await expect(page.locator('.soon')).toHaveCount(1);
        await expect(page.locator('.soon p')).toHaveText(soon[p.file]);
      } else await expect(page.locator('.soon')).toHaveCount(0);
    }
  });

  test('home without facts: hero and the two value cards only; no visit section, no directions button, no note', async ({ page }) => {
    await page.goto(`${EMPTY}index.html`);
    await expect(page.locator('.note')).toHaveCount(0);
    await expect(page.locator('main > section')).toHaveCount(2);
    await expect(page.locator('#visit-title, .sheet')).toHaveCount(0);
    await expect(page.locator('.hero-mark svg')).toHaveCount(1);
    await expect(page.getByRole('link', { name: /Chỉ đường/ })).toHaveCount(0);
    await expect(page.locator('.vals .card')).toHaveCount(2);
    await expect(page.locator('.order')).toHaveCount(0);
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
      for (const img of await page.locator('img').all()) {
        await img.scrollIntoViewIfNeeded();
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
  test('home: featured dishes with prices, directions, hours with the open line, address, contact, ordering, legal line', async ({ page }) => {
    await page.goto(`${FILLED}index.html`);
    await expect(page.locator('.cards .dish')).toHaveCount(3);
    await expect(page.locator('.cards .dish').first()).toContainText('Bánh mì thử một');
    await expect(page.locator('.cards .price').first()).toHaveText('30.000đ / ổ');
    await expect(page.locator('.cards .dish').nth(2).locator('.price')).toHaveCount(0);
    await expect(page.locator('.sheet .dish.feat .badge')).toHaveText('Thử trước · Try first');
    await expect(page.locator('.hero .chips li')).toHaveText(['Ăn tại chỗ', 'Mang đi']);
    await expect(page.locator('.pay')).toHaveText('Thanh toán: Trả tiền thử.');
    await expect(page.locator('.hero .cta a').first()).toHaveText('Xem thực đơn');
    await expect(page.locator('.hero a[href^="https://maps.app.goo.gl/"]')).toHaveCount(1);
    await expect(page.locator('header a[href^="https://maps.app.goo.gl/"]')).toBeAttached();
    await expect(page.locator('.hours tr')).toHaveCount(3);
    await expect(page.locator('.hours')).toContainText('06:00 – 20:00');
    await expect(page.locator('.hours')).toContainText('Nghỉ mùng 1 Tết');
    await expect(page.locator('[data-hours-status]')).toHaveText('Đang mở · đến 20:00'); // Friday 10:00
    await expect(page.locator('.addr')).toHaveText('Số 1 Đường Thử, Phường Thử, TP Thử');
    await expect(page.locator('main a[href="tel:+84900000000"]')).toHaveCount(1);
    await expect(page.locator('main a[href="https://zalo.me/0900000000"]')).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(page.locator('main .order')).toContainText('Mua tại quầy hoặc mang đi.');
    await expect(page.locator('footer .legal')).toHaveText('Hộ kinh doanh Thử · Số 1 Đường Thử, Phường Thử, TP Thử · 0900 000 000');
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
    await expect(page.locator('.page-h .sub')).toHaveText('Giá tính theo ổ.');
    await expect(page.locator('.side a')).toHaveText(['Bánh mì', 'Nước']);
    await expect(page.locator('.cat')).toHaveCount(2);
    await expect(page.locator('[data-item]')).toHaveCount(4);
    const three = page.locator('[data-item]').filter({ hasText: 'Bánh mì thử ba' });
    await expect(three.locator('.price')).toHaveCount(0);
    await expect(page.locator('[data-item]').filter({ hasText: 'Nước thử' }).locator('.price')).toHaveText('15.000đ');
    await page.locator('.side a', { hasText: 'Nước' }).click();
    await expect(page).toHaveURL(/#nuoc$/);
    await page.goto(`${FILLED}en/menu.html`);
    await expect(page.locator('[data-item] .nm').first()).toHaveText('Test sandwich one');
    await expect(page.locator('[data-item] .alt').first()).toHaveAttribute('lang', 'vi');
    await expect(page.locator('[data-item] .ing li').nth(1)).toHaveText('Rau thử');
    await expect(page.locator('[data-item] .price small').first()).toHaveText('/ loaf');
  });

  test('about: the story and the ordering card', async ({ page }) => {
    await page.goto(`${FILLED}ve-quan.html`);
    await expect(page.locator('.story p')).toHaveText('Câu chuyện thử của quán.');
    await expect(page.locator('.vals .card')).toHaveCount(3);
    await page.goto(`${FILLED}en/about.html`);
    await expect(page.locator('.story p')).toHaveText('A test story of the shop.');
  });

  test('find us: address, hours, phone, parking and the buttons; no "coming soon" line', async ({ page }) => {
    await page.goto(`${FILLED}tim-quan.html`);
    await expect(page.locator('.soon')).toHaveCount(0);
    await expect(page.locator('.find dt')).toHaveText(['Địa chỉ', 'Giờ mở cửa', 'Điện thoại', 'Gửi xe']);
    await expect(page.locator('.find dd').last()).toHaveText('Gửi xe máy trước cửa');
    await expect(page.locator('.find .btns a')).toHaveText([/Chỉ đường Google Maps/, 'Gọi quán: 0900 000 000', /Nhắn Zalo/, /Facebook/]);
    await page.goto(`${FILLED}en/find-us.html`);
    await expect(page.locator('.find dd').last()).toHaveText('Motorbikes park at the door');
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
