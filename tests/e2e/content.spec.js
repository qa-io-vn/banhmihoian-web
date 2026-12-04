// "No invented facts": the committed data gives the menu and its prices (decided by the owner) and no shop fact, so
// the menu shows and every block that needs a shop fact is hidden. The empty fixture (tests/fixtures/empty) proves
// that every block hides again without a menu; the filled fixture (tests/fixtures/filled, synthetic values) proves the
// blocks appear once the owner fills the data files.
// ISTQB: decision table per block (fact empty -> hidden, fact given -> shown), equivalence partitions of the data
// (all empty / menu only / all filled), error guessing (place-holder tokens, sample markers, "coming soon" spam,
// unconfirmed claims, broken links).
import { test, expect, PAGES, FILLED, EMPTY, ANY_TOKEN, FORBIDDEN, shopTime } from './fixtures.js';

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

  test('the unconfirmed product claims of the kit stay out', async ({ page }) => {
    const claims = [/kẹp ngay khi bạn gọi/i, /made when you order/i, /nướng lại/i, /warmed through/i, /nhân đầy/i, /full filling/i, /gia truyền/i, /ngon nhất/i, /số 1/i, /nướng củi/i, /bánh tự làm/i, /pa-tê (nhà|tự) làm|homemade pâté/i, /rau thơm|fresh herbs/i, /nước sốt|sauce/i];
    for (const p of PAGES) {
      await page.goto(p.file);
      const html = await page.content();
      for (const re of claims) expect(html, `${p.file} ${re}`).not.toMatch(re);
    }
  });

  test('the neutral tagline is the hero title in both languages', async ({ page }) => {
    await page.goto('index.html');
    await expect(page.locator('h1')).toHaveText('Vỏ giòn, gói giấy, kiểu phố Hội.');
    await page.goto('en/index.html');
    await expect(page.locator('h1')).toHaveText('A crisp crust, wrapped in paper, the Hội An way.');
  });

  test('shop facts stay hidden: no phone, map, hours, contact, legal line or story', async ({ page }) => {
    for (const p of PAGES) {
      await page.goto(p.file);
      await expect(page.locator('a[href^="tel:"]'), p.file).toHaveCount(0);
      await expect(page.locator('a[href*="google."], a[href*="goo.gl"], a[href*="zalo.me"], a[href*="facebook.com"]'), p.file).toHaveCount(0);
      await expect(page.locator('.hours, [data-hours-status], #hours-data, .legal, .story, .stampbox .order'), p.file).toHaveCount(0);
    }
    await page.goto('tim-quan.html');
    await expect(page.locator('.soon p')).toHaveText('Địa chỉ và giờ mở cửa: quán sẽ đăng sớm.');
  });

  test('menu: three groups, ten dishes with prices, the note as one small line, no "posted soon" line', async ({ page }) => {
    await page.goto('thuc-don.html');
    await expect(page.locator('.soon')).toHaveCount(0);
    await expect(page.locator('.page-h .note')).toHaveText('Giá tham khảo, có thể thay đổi.');
    const box = await page.locator('.page-h .note').boundingBox();
    expect(box.height).toBeLessThan(30); // one line
    await expect(page.locator('.side a')).toHaveText(['Bánh mì', 'Thêm', 'Nước']);
    await expect(page.locator('[data-item]')).toHaveCount(10);
    await expect(page.locator('[data-item] .price')).toHaveCount(10);
    await expect(page.locator('[data-item]').filter({ hasText: 'Bánh mì thập cẩm' }).locator('.price')).toHaveText('35.000đ / ổ');
    await expect(page.locator('[data-item]').filter({ hasText: 'Bánh mì pa-tê bơ' }).locator('.price')).toHaveText('20.000đ / ổ');
    await expect(page.locator('[data-item]').filter({ hasText: 'Nước mót' }).locator('.price')).toHaveText('15.000đ');
    await page.goto('en/menu.html');
    await expect(page.locator('.page-h .note')).toHaveText('Indicative prices; they may change.');
    await expect(page.locator('[data-item] b').first()).toHaveText('Bánh mì with mixed cold cuts');
    await expect(page.locator('[data-item]').filter({ hasText: 'Iced milk coffee' }).locator('.price')).toHaveText('20.000đ');
  });

  test('home: the three featured dishes, then the note; the hero leads to the menu', async ({ page }) => {
    await page.goto('index.html');
    await expect(page.locator('.sig .dish b')).toHaveText(['Bánh mì thập cẩm', 'Bánh mì thịt nướng', 'Bánh mì ốp la']);
    await expect(page.locator('.sig .price')).toHaveText(['35.000đ / ổ', '35.000đ / ổ', '25.000đ / ổ']);
    await expect(page.locator('.sig + .note')).toHaveText('Giá tham khảo, có thể thay đổi.');
    await expect(page.locator('.hero .cta a').first()).toHaveText('Xem thực đơn');
    await expect(page.locator('#visit-title')).toHaveCount(0);
    await page.goto('en/index.html');
    await expect(page.locator('.sig + .note')).toHaveText('Indicative prices; they may change.');
  });
});

test.describe('empty fixture: every block hides without a menu (tests/fixtures/empty)', () => {
  test('hidden while empty: no price, phone, map, hours, featured dishes, contact or legal line', async ({ page }) => {
    for (const p of PAGES) {
      await page.goto(EMPTY + p.file);
      await expect(page.locator('a[href^="tel:"]'), p.file).toHaveCount(0);
      await expect(page.locator('a[href*="google."], a[href*="goo.gl"], a[href*="zalo.me"], a[href*="facebook.com"]'), p.file).toHaveCount(0);
      await expect(page.locator('.price, .hours, [data-hours-status], #hours-data, .sig, .legal, .row, .side, .story'), p.file).toHaveCount(0);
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

  test('home without facts: hero, values and stamp only; no visit section, no directions button, no note', async ({ page }) => {
    await page.goto(`${EMPTY}index.html`);
    await expect(page.locator('.note')).toHaveCount(0);
    await expect(page.locator('main > section')).toHaveCount(2);
    await expect(page.locator('#visit-title, #sig-title')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Chỉ đường/ })).toHaveCount(0);
    await expect(page.locator('.facts li')).toHaveCount(2);
    await expect(page.locator('.stampbox .order')).toHaveCount(0);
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
    expect(sm).toContain('<loc>https://qa-io-vn.github.io/banhmihoian-web/</loc>');
    expect(sm).toContain('<loc>https://qa-io-vn.github.io/banhmihoian-web/en/find-us.html</loc>');
    const robots = await (await request.get(`${baseURL}robots.txt`)).text();
    expect(robots).toContain('Sitemap: https://qa-io-vn.github.io/banhmihoian-web/sitemap.xml');
  });
});

test.describe('filled data: every block appears (synthetic fixture)', () => {
  test('home: featured dishes with prices, directions, hours with the open line, address, contact, ordering, legal line', async ({ page }) => {
    await page.goto(`${FILLED}index.html`);
    await expect(page.locator('.sig .dish')).toHaveCount(2);
    await expect(page.locator('.sig .dish').first()).toContainText('Bánh mì thử một');
    await expect(page.locator('.sig .price').first()).toHaveText('30.000đ / ổ');
    await expect(page.locator('.hero .cta a').first()).toHaveText('Xem thực đơn');
    await expect(page.locator('.hero a[href^="https://maps.app.goo.gl/"]')).toHaveCount(1);
    await expect(page.locator('header a[href^="https://maps.app.goo.gl/"]')).toBeAttached();
    await expect(page.locator('.hours tr')).toHaveCount(3);
    await expect(page.locator('.hours')).toContainText('06:00 – 20:00');
    await expect(page.locator('.hours')).toContainText('Nghỉ mùng 1 Tết');
    await expect(page.locator('[data-hours-status]')).toHaveText('Đang mở · đến 20:00'); // Friday 10:00
    await expect(page.locator('.addr')).toHaveText('Số 1 Đường Thử, Phường Thử, TP Thử');
    await expect(page.locator('main a[href="tel:0900000000"]')).toHaveCount(1);
    await expect(page.locator('main a[href="https://zalo.me/0900000000"]')).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(page.locator('.stampbox .order')).toContainText('Mua tại quầy hoặc mang đi.');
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
    await expect(page.locator('[data-item] b').first()).toHaveText('Test sandwich one');
    await expect(page.locator('[data-item] i').first()).toHaveAttribute('lang', 'vi');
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
