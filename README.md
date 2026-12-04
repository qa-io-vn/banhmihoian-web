# Website Bánh mì Hội An

Website tĩnh của quán **Bánh mì Hội An**, làm theo bộ nhận diện đã duyệt, hướng A **“Tường Vàng, Cửa Xanh”** (`FNB/brands/banhmihoian/design/kit`: `website.html`, `theme.json`, `copy-vi.md`, `logo/`).

**Tình trạng:** chỉ có trên máy. Chưa có kho GitHub, chưa đăng ở đâu. Địa chỉ dự kiến: trước tiên là `https://qa-io-vn.github.io/banhmihoian-web/` (GitHub Pages miễn phí), sau đó là tên miền của quán `banhmihoian.ap.vn`.

Bốn trang, mỗi trang có bản tiếng Việt và tiếng Anh, cộng trang 404:

| Tiếng Việt | English | Nội dung |
|---|---|---|
| `index.html` | `en/index.html` | Băng tường vàng với khẩu hiệu, món ở quán, “Một ổ bánh mì kiểu phố Hội”, ghé quán (giờ, địa chỉ, liên hệ) |
| `thuc-don.html` | `en/menu.html` | Thực đơn theo nhóm, giá |
| `ve-quan.html` | `en/about.html` | Logo, giới thiệu, câu chuyện của quán |
| `tim-quan.html` | `en/find-us.html` | Địa chỉ, giờ mở cửa, điện thoại, gửi xe, nút chỉ đường và gọi quán |

## Không bịa thông tin

Thực đơn và giá trong `data/menu.json` do chủ quán chọn (10 món, kèm dòng “Giá tham khảo, có thể thay đổi.” hiện dưới tiêu đề trang Thực đơn và dưới các món ở trang chủ). Quán chưa đưa địa chỉ, giờ mở cửa, số điện thoại, Zalo, Facebook, tên hộ kinh doanh hay câu chuyện. Vì vậy mọi ô đó trong `data/` đang **để trống** (`null`, `""` hoặc `[]`), và trang web **ẩn hẳn** phần cần thông tin đó: không có “[ĐỊA CHỈ THẬT]”, không có giá mẫu, không có món “mẫu”. Chỉ trang Tìm quán (và trang Thực đơn nếu thực đơn bị xóa trống) có một dòng “quán sẽ đăng sớm” để trang không trống trơn.

Khi chủ quán điền vào `data/shop.json` và `data/menu.json`, phần tương ứng **tự hiện ra** ở lần dựng sau. Chữ trong ngoặc vuông kiểu `[SĐT]` được coi như còn trống, nên lỡ chép từ bộ thiết kế sang cũng không lọt lên trang.

Những câu bộ thiết kế ghi **[CHỦ QUÁN KIỂM TRA]** (“kẹp ngay khi bạn gọi”, “bánh nướng lại cho nóng”, “nhân đầy”, rau và nước sốt) **không** có trên trang. Khẩu hiệu là câu trung tính: “Vỏ giòn, gói giấy, kiểu phố Hội.”

## Điền thông tin của quán

Chỉ sửa ba tệp trong `data/`. Sửa xong chạy `pnpm build` (xem phần Lệnh). Nếu tệp có chỗ sai (số điện thoại không đúng dạng, giờ viết sai…), lệnh dựng **dừng lại và báo dòng nào sai**, không đăng trang sai.

### `data/shop.json`: địa chỉ, giờ mở cửa, điện thoại, Zalo, Facebook

```json
{
  "address": "Số nhà, đường, phường, thành phố",
  "mapsLink": "https://maps.app.goo.gl/...",
  "phone": "0901 234 567",
  "zalo": "https://zalo.me/0901234567",
  "facebook": "https://www.facebook.com/ten-trang-cua-quan",
  "parking": { "vi": "Gửi xe máy trước cửa quán", "en": "Motorbikes park at the door" },
  "legalName": "Hộ kinh doanh Tên chủ hộ",
  "hours": [
    { "days": [1, 2, 3, 4, 5], "vi": "Thứ Hai – Thứ Sáu", "en": "Mon – Fri", "open": "06:00", "close": "20:00" },
    { "days": [6, 0], "vi": "Thứ Bảy – Chủ Nhật", "en": "Sat – Sun", "open": "06:30", "close": "21:00" }
  ],
  "holidays": { "vi": "Nghỉ mùng 1 Tết", "en": "Closed on the first day of Tết" },
  "ordering": { "vi": "Mua tại quầy hoặc mang đi.", "en": "Buy at the counter or take away." },
  "story": { "vi": "Câu chuyện của quán…", "en": "Our story…" }
}
```

(Ví dụ trên là chữ minh họa, không phải thông tin thật của quán.)

| Ô | Hiện ở đâu khi điền | Ghi chú |
|---|---|---|
| `address` | Trang chủ (thẻ Địa chỉ), Tìm quán, chân trang; nút **Chỉ đường** ở đầu trang | Viết đầy đủ như trên Google Maps |
| `mapsLink` | Nút Chỉ đường | Không bắt buộc. Trong Google Maps bấm **Chia sẻ → Sao chép đường liên kết**. Để trống thì nút tìm theo `address` |
| `phone` | Nút **Gọi quán**, Tìm quán, chân trang | Dạng `0…` hoặc `+84…`, cho phép dấu cách và dấu chấm |
| `zalo` | Nút **Nhắn Zalo** | Phải bắt đầu bằng `https://zalo.me/` |
| `facebook` | Nút **Facebook** | Phải bắt đầu bằng `https://www.facebook.com/` |
| `parking` | Thẻ Địa chỉ, Tìm quán | Tiếng Anh có thể để `null`: trang tiếng Anh dùng câu tiếng Việt |
| `legalName` | Chân trang | Tên hộ kinh doanh như trên giấy phép |
| `hours` | Bảng giờ mở cửa và dòng “Đang mở · đến 20:00” | `days`: 0 = Chủ Nhật, 1 = Thứ Hai … 6 = Thứ Bảy; mỗi ngày chỉ ở một dòng; giờ dạng `HH:MM` (24 giờ). Giờ đóng sớm hơn giờ mở nghĩa là qua nửa đêm |
| `holidays` | Dòng “Ngày nghỉ” dưới bảng giờ | |
| `ordering` | Trang chủ (dưới con dấu), Về quán | Khi quán chọn cách bán: tại quầy, mang đi, giao hàng… |
| `story` | Trang Về quán | Cách đoạn bằng một dòng trống (`\n\n`) |

Ô nào chưa có thì để `null` (hoặc `[]` với `hours`).

### `data/menu.json`: thực đơn và giá

```json
{
  "note": { "vi": "Giá tính theo ổ.", "en": "Prices are per loaf." },
  "categories": [
    {
      "id": "banh-mi",
      "vi": "Bánh mì",
      "en": "Sandwiches",
      "items": [
        { "vi": "Tên món", "en": "English name", "desc": { "vi": "Nhân gồm…", "en": "Filled with…" }, "price": 30000, "unit": { "vi": "ổ", "en": "loaf" }, "art": "banh-mi", "featured": true }
      ]
    }
  ]
}
```

- `categories`: các nhóm món theo thứ tự hiện trên trang. `id` là chữ thường không dấu, nối bằng gạch ngang (`banh-mi`, `nuoc`).
- Mỗi món: `vi` (bắt buộc), `en`, `desc` (mô tả, không bắt buộc), `price` (số đồng, **viết đủ**: `30000`, không viết `30k`; để `null` thì món hiện không có giá), `unit` (đơn vị sau giá, không bắt buộc).
- `featured: true`: món hiện ở mục **Món ở quán** trên trang chủ (tối đa 3 món).
- `art`: hình vẽ của món, một trong: `banh-mi`, `banh-mi-nuong`, `banh-mi-ga`, `banh-mi-trung`, `banh-mi-chay`, `banh-mi-pate`, `o-banh`, `nuoc`, `ca-phe`, `rau`, `ot`, `pa-te`, `trung`. Bỏ trống thì dùng `banh-mi`.
- `note`: một dòng nhỏ dưới tiêu đề trang Thực đơn và dưới các món ở trang chủ; để `null` thì ẩn.
- Khi `categories` còn rỗng, trang Thực đơn chỉ có một dòng “Thực đơn và giá: quán sẽ đăng sớm.” và nút đầu trang chủ dẫn tới trang Về quán.

### `data/site.json`: địa chỉ website

`url` là địa chỉ công khai của trang (mặc định `https://qa-io-vn.github.io/banhmihoian-web/`). Từ nó trang tính ra đường dẫn gốc (`/banhmihoian-web/`), thẻ canonical, `sitemap.xml`, `robots.txt` và ảnh chia sẻ. Mọi liên kết trong trang là liên kết tương đối, nên cùng một bản dựng chạy được cả dưới `…github.io/banhmihoian-web/` lẫn ở gốc tên miền.

Không cần sửa tệp để đổi địa chỉ: đặt biến môi trường `SITE_URL` khi dựng, ví dụ `SITE_URL=https://banhmihoian.ap.vn/ pnpm build`. Trên GitHub đặt biến kho `SITE_URL` (Settings → Secrets and variables → Actions → Variables); quy trình đăng trang đã đọc biến này.

**Chuyển sang tên miền `banhmihoian.ap.vn` (sau này):** trỏ DNS về GitHub Pages, đặt `SITE_URL=https://banhmihoian.ap.vn/`, thêm tệp `src/static/CNAME` chứa một dòng `banhmihoian.ap.vn` (bản dựng sẽ chép vào `dist/`), và đặt Custom domain trong Settings → Pages. Hiện **chưa có** CNAME vì trang chạy ở địa chỉ github.io trước.

## Lệnh

```sh
pnpm install
pnpm build          # data/ + src/ -> dist/ (thư mục đăng lên GitHub Pages)
pnpm serve          # http://localhost:4173/banhmihoian-web/ (phục vụ dist/ dưới đường dẫn gốc, như GitHub Pages)
pnpm preview        # dựng rồi phục vụ
pnpm test           # dựng, kiểm tra liên kết, kiểm tra HTML, unit test, Playwright
```

Trên máy này (Node portable, pnpm qua npx):

```sh
export PATH="$(cygpath -u "$LOCALAPPDATA")/fnb-node/node-v22.23.5-win-x64:$PATH"
cd "D:/Working place/Projects/banhmihoian-web"
npx -y pnpm@9.15.3 install && npx -y pnpm@9.15.3 preview
```

| Kiểm tra | Lệnh | Chứng minh điều gì |
|---|---|---|
| Dựng | `pnpm build` | Dữ liệu sai bị từ chối kèm lời giải thích (số điện thoại, liên kết bản đồ/Zalo/Facebook, giờ, giá, hình món) |
| Liên kết | `pnpm check:links` | Mọi liên kết, ảnh, `#id`, `url()` trong CSS, canonical, hreflang, sitemap, Open Graph đều trỏ tới tệp có thật; không có liên kết bắt đầu bằng `/`; không tệp thừa; mọi ảnh có `alt`, `width`, `height` |
| HTML | `pnpm check:html` | `html-validate` trên mọi trang |
| Unit | `pnpm test:unit` | Logic “đã điền hay chưa” (`filled()`), cặp vi/en, giá, số điện thoại, bảng quyết định từng khối, đường dẫn gốc, bản dựng khi trống / khi có mã ngoặc vuông / khi điền đủ, thoát ký tự, các dữ liệu sai bị từ chối |
| End to end | `pnpm test:e2e` | Mọi trang ở 390 px và 1280 px: tải sạch, điều hướng, nút VI/EN hai chiều, menu điện thoại, bàn phím, không mã ngoặc vuông, không “mẫu”, không câu chưa xác nhận, mọi ảnh và liên kết nội bộ chạy, axe (WCAG 2.2 AA) ở theme sáng và tối, CSP, không gọi ra ngoài, không cookie. Máy chủ thứ hai dựng `tests/fixtures/filled/` (dữ liệu thử, không thật) để chứng minh các khối hiện ra khi đã điền; máy chủ thứ ba dựng `tests/fixtures/empty/` (không thực đơn, không thông tin) để chứng minh mọi khối ẩn đi khi trống |

Cài trình duyệt cho Playwright một lần: `pnpm exec playwright install chromium`. Ảnh chụp để xem bằng mắt: `node scripts/screenshots.mjs <thư mục> [dist]`.

## Kỹ thuật

- HTML tĩnh, một tệp CSS, một tệp JS nhỏ (`site.js`: menu điện thoại, dòng “đang mở”, nhóm món đang đọc). Không framework, không theo dõi, không phông tải về, không CDN; CSP `default-src 'none'`, không gọi mạng, không cookie.
- Phông chữ của máy (Android Roboto, iPhone SF, Windows Segoe UI); chữ logo “BÁNH MÌ / HỘI AN” là hình vẽ SVG lấy từ bộ thiết kế.
- Theme sáng và tối theo cài đặt của máy (`prefers-color-scheme`); màu lấy từ `data/theme.json` (bản sao `theme.json` của bộ thiết kế).
- Tiếng Việt trước; mỗi trang có bản tiếng Anh, nút VI / EN ở đầu trang, `lang` và `hreflang` đúng.
- Dữ liệu cấu trúc schema.org `Restaurant` chỉ ghi những gì đã có trong `data/`.
- `scripts/import-kit.mjs` chép hình vẽ, biểu tượng (favicon từ biểu tượng app khách) từ bộ thiết kế; `scripts/make-og.mjs` cắt ảnh chia sẻ 1200×630 từ ảnh bìa Zalo của khách. Chỉ chạy lại khi bộ thiết kế đổi.
- `.github/workflows/pages.yml` đăng trang khi bấm tay (Actions → Deploy to GitHub Pages); `test.yml` chạy toàn bộ kiểm tra.
