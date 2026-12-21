# Website Bánh Mì Hội An (HoiAn Bread)

Website tĩnh của quán **Bánh Mì Hội An** · HoiAn Bread · “Hương vị phố cổ”. Giao diện theo **bộ nhận diện Triện Chùa Cầu** (kho `fnb-brand-banhmihoian`, `design/identity/`): nền giấy kem, đỏ son, nâu mực, vàng đèn; dải Chùa Cầu nét mảnh trên đầu trang, logo triện ở trang chủ, thẻ món có mép tem răng cưa, ổ Đặc Biệt nền son đậm, giá in đậm gạch chân. Tiêu đề dùng phông **Playfair Display** (giấy phép SIL OFL 1.1, `src/fonts/OFL.txt`, có đủ dấu tiếng Việt), tải từ chính trang, không qua CDN.

**Địa chỉ:** `https://banhmihoian.ap.vn/` (GitHub Pages, tệp `CNAME`).

Bốn trang, mỗi trang có bản tiếng Việt và tiếng Anh, cộng trang 404:

| Tiếng Việt | English | Nội dung |
|---|---|---|
| `index.html` | `en/index.html` | Mái ngói, “HoiAn Bread · Bánh Mì Hội An”, khẩu hiệu, ổ Đặc Biệt; năm thẻ bánh mì; đồ uống; ghé quán (giờ, địa chỉ, gọi quán, thanh toán) |
| `thuc-don.html` | `en/menu.html` | Như bảng thực đơn: năm ổ với thành phần (nhân chính in đậm), giá; đồ uống; dòng thanh toán |
| `ve-quan.html` | `en/about.html` | Giới thiệu ngắn, dịch vụ, thanh toán |
| `tim-quan.html` | `en/find-us.html` | Địa chỉ, giờ mở cửa và dòng “Đang mở”, điện thoại, dịch vụ, nút Google Maps và gọi quán |

## Thông tin thật, không bịa

- **Thực đơn** (`data/menu.json`): chép đúng bảng thực đơn của quán. Bánh mì Đặc Biệt 45.000đ (Nên thử · Must try), Hội An 35.000đ, Gà Nướng 35.000đ, Pate Chả 25.000đ, Pate 20.000đ, mỗi ổ có danh sách thành phần Việt/Anh; đồ uống Nước Mót, Trà Quất, Sữa Đậu Nành, Trà Chanh, mỗi ly 15.000đ. Không còn dòng “Giá tham khảo”.
- **Thông tin quán** (`data/shop.json`): lấy từ trang Google Maps của quán (chủ quán đồng ý): địa chỉ 189A Marina, Khu đô thị Ecopark, Phụng Công, Hưng Yên; liên kết Maps (đã bỏ phần theo dõi `?g_st=ic`); mở cửa mỗi ngày 06:30–16:00; điện thoại 0977 287 042; ăn tại chỗ, mang đi, giao hàng (gọi điện để đặt). **Không** hiện điểm đánh giá Google (số này thay đổi).
- **Thanh toán:** bảng thực đơn cho khách quét mã QR ngân hàng tại quầy. Trang chỉ ghi “Thanh toán tại quầy bằng mã QR ngân hàng.”; **không** đăng ảnh mã QR hay số tài khoản. Bản sao bảng thực đơn trong kho (`design/menu-board-no-qr.jpg`) đã cắt bỏ cột thanh toán có mã QR.
- Zalo, Facebook, tên hộ kinh doanh, câu chuyện của quán: **chưa có**, để `null`, trang ẩn hẳn phần đó. Chữ trong ngoặc vuông kiểu `[SĐT]` được coi như còn trống.
- Không có câu quán chưa nói: “kẹp ngay khi gọi”, “nướng lại cho nóng”, “nhân đầy”, “tự làm”.

## Điền và sửa thông tin

Chỉ sửa tệp trong `data/`, rồi `pnpm build`. Tệp có chỗ sai thì lệnh dựng **dừng lại và báo dòng nào sai**.

### `data/shop.json`

| Ô | Ghi chú |
|---|---|
| `address` | Chữ, hoặc `{ "vi": ..., "en": ... }` |
| `addressParts` | Cho Google (schema.org): `streetAddress`, `addressLocality`, `addressRegion` |
| `mapsLink`, `mapsName` | Liên kết Google Maps (không có `?…`), tên quán trên Maps |
| `phone` | `0…` hoặc `+84…`; nút gọi dùng dạng `tel:+84…` |
| `hours` | `days`: 0 = Chủ Nhật … 6 = Thứ Bảy; `HH:MM` 24 giờ |
| `services` | Một số trong `dine-in`, `takeaway`, `delivery` |
| `ordering`, `payment` | Câu ngắn `{ "vi", "en" }`: cách đặt giao hàng, cách thanh toán |
| `zalo`, `facebook`, `legalName`, `parking`, `holidays`, `story` | Chưa có: `null` |

### `data/menu.json`

Mỗi nhóm: `id`, `vi`, `en`, `label` (chữ nhỏ trên tên món, ví dụ “Bánh mì”). Mỗi món: `vi`, `en`, `price` (đồng, viết đủ `35000`), `photo` (tên ảnh trong `src/photos/`), `badge`, `featured` (ổ hiện lớn ở đầu trang chủ), `ingredients` (`{ "vi", "en", "main": true }`, `main` là nhân chính, in đậm). Nhóm có ảnh hoặc thành phần hiện thành thẻ tem răng cưa; nhóm không có (đồ uống) hiện thành tem lớn nền son đậm có dòng chấm.

### Ảnh món

`scripts/crop-photos.mjs` (`pnpm photos`) cắt năm ảnh bánh mì (khung bầu dục) từ bảng thực đơn ra `src/photos/*.webp` (560 px, mặt nạ bầu dục). Chạy `node scripts/crop-photos.mjs <ảnh bảng thực đơn 2560×1184>` khi có bảng mới: script ghi lại `design/menu-board-no-qr.jpg` **không có cột mã QR** rồi cắt ảnh. Ảnh trên bảng nhỏ (khoảng 280 px), nên khi quán có ảnh gốc rõ hơn thì thay vào `src/photos/`. `scripts/make-og.mjs` (`pnpm og`) vẽ lại favicon, biểu tượng iPhone và ảnh chia sẻ 1200×630.

### `data/site.json`

`url` = `https://banhmihoian.ap.vn/` (đường dẫn gốc `/`). Đặt `SITE_URL` khi dựng để thử địa chỉ khác (ví dụ `SITE_URL=https://qa-io-vn.github.io/banhmihoian-web/ pnpm build`); mọi liên kết là tương đối, máy chủ xem thử, kiểm tra liên kết và các bài test đều đọc đường dẫn gốc từ đây.

## Tên miền banhmihoian.ap.vn

DNS (đã trỏ):

| Bản ghi | Tên | Giá trị |
|---|---|---|
| A | `@` | 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 |
| AAAA | `@` | 2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153 |
| CNAME | `www` | `qa-io-vn.github.io` |

`src/static/CNAME` chứa đúng `banhmihoian.ap.vn` và được chép vào `dist/`. Trên GitHub: Settings → Pages → Custom domain `banhmihoian.ap.vn`, bật Enforce HTTPS khi chứng chỉ sẵn sàng.

## Lệnh

```sh
pnpm install
pnpm build          # data/ + src/ -> dist/ (thư mục đăng lên GitHub Pages)
pnpm serve          # http://localhost:4173/ (phục vụ dist/ dưới đường dẫn gốc của data/site.json, như GitHub Pages)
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

- HTML tĩnh, một tệp CSS, một tệp JS nhỏ (`site.js`: menu điện thoại, dòng “đang mở”, nhóm món đang đọc). Không framework, không theo dõi, không CDN; CSP `default-src 'none'`, không gọi mạng, không cookie.
- Chữ thường: phông của máy (Android Roboto, iPhone SF, Windows Segoe UI). Tiêu đề: Playfair Display 700, ba tệp woff2 (latin, latin-ext, vietnamese) trong `src/fonts/` lấy từ gói `@fontsource/playfair-display`, giấy phép OFL trong `src/fonts/OFL.txt`; CSP `font-src 'self'`.
- Theme sáng và tối theo cài đặt của máy (`prefers-color-scheme`); màu lấy từ `data/theme.json` (màu lấy mẫu từ bảng thực đơn; theme tối: nền nâu đỏ sẫm, chữ kem, điểm vàng).
- Tiếng Việt trước; mỗi trang có bản tiếng Anh, nút VI / EN ở đầu trang, `lang` và `hreflang` đúng.
- Dữ liệu cấu trúc schema.org `Restaurant` chỉ ghi những gì đã có trong `data/`.
- `scripts/crop-photos.mjs` cắt ảnh món từ bảng thực đơn (không có mã QR); `scripts/make-og.mjs` vẽ favicon và ảnh chia sẻ. Dải Chùa Cầu, biểu tượng Chùa Cầu và logo triện (chữ đã chuyển thành nét) là SVG trong `src/templates/motifs.mjs`.
- `.github/workflows/pages.yml` đăng trang khi bấm tay (Actions → Deploy to GitHub Pages); `test.yml` chạy toàn bộ kiểm tra.
