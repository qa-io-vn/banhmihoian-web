# Website Bánh Mì Hội An (HoiAn Bread)

Trang web tĩnh của tiệm **Bánh Mì Hội An**, 189A Marina, Ecopark. Địa chỉ: **https://banhmihoian.ap.vn/** (GitHub Pages, tệp `src/static/CNAME`).

Giao diện theo sổ thương hiệu của tiệm: một mảng đỏ son có mép tem ở đầu và chân trang, giấy kem cho phần để đọc, mỗi ổ một con tem, cây cầu tám nhịp cho biết trong ổ có gì. Buổi tối trang tự đổi sang nền nâu theo cài đặt của điện thoại.

| Tiếng Việt | English | Có gì |
|---|---|---|
| `index.html` | `en/index.html` | Tên tiệm, năm con tem kèm giá, ổ Đặc Biệt, bốn món nước, Pan và tấm bản đồ hai mặt (Việt Nam, Ecopark), giờ, địa chỉ, số gọi |
| `thuc-don.html` | `en/menu.html` | Từng ổ: tem, trong ổ có gì, giá; trên máy tính có thêm cầu tám nhịp; món nước; cách trả tiền |
| `ve-quan.html` | `en/about.html` | Mỗi ổ một con tem |
| `tim-quan.html` | `en/find-us.html` | Giờ mở cửa, địa chỉ, chỉ đường, gọi tiệm |
| `404.html` | | Trang báo không có địa chỉ này |

Trang không nhận đơn, không có mã QR hay số tài khoản, không theo dõi khách, không tải gì từ nơi khác.

**Pan và tấm bản đồ** (chỉ ở trang chủ): con tem tự lật mỗi 5 giây khi đang nằm trên màn hình. Khách chọn một mặt thì bản đồ đứng yên ở mặt đó, có nút dừng, máy đặt “giảm chuyển động” thì không tự lật, không có JavaScript thì hiện bản đồ Việt Nam. Mặt Ecopark chỉ vẽ khu có ba quán: nửa dưới công viên hồ Thiên Nga, West Bay, Aqua Bay, sân bóng và trường Edison; ghim của tiệm này màu vàng. Hai điều phải luôn giữ: chữ **Hoàng Sa, Trường Sa** trên bản đồ Việt Nam, và dòng **© OpenStreetMap** trên bản đồ Ecopark (giấy phép dữ liệu). Khối này tự ẩn khi `address` trong `data/shop.json` không ghi Ecopark.

## Sửa thông tin

Chỉ sửa tệp trong `data/`, rồi `pnpm build`. Tệp sai thì lệnh dựng **dừng lại và nói sai ở đâu**. Ô chưa biết để `null`: trang tự bỏ phần đó, không để lại chỗ trống. Chữ trong ngoặc vuông kiểu `[SĐT]` cũng tính là chưa biết.

**`data/shop.json`**: `address`, `addressParts` (cho Google), `mapsLink` (bỏ phần `?…`), `phone`, `hours` (`days`: 0 = Chủ Nhật … 6 = Thứ Bảy; giờ `HH:MM`), `services` (`dine-in`, `takeaway`, `delivery`), `ordering`, `payment`, `stampsOnLoaves` (`true` khi tem thật đã dán lên bánh: trang “Về tiệm” mới kể chuyện dán tem, đóng ngày), và những ô còn trống `zalo`, `facebook`, `legalName`, `parking`, `holidays`, `story`. `mapsName` chỉ để ghi nhớ tên trên Google Maps, không hiện trên trang.

**`data/menu.json`**: mỗi món có `vi`, `en`, `price` (viết đủ, `35000`), `photo` (tên hình), `ingredients` (theo thứ tự muốn đọc), `badge`; `featured: true` cho ổ đứng lớn trên nền son đậm. `taxIncluded: true` thì hiện dòng “Giá đã gồm thuế.”

Số loại bánh, giá thấp nhất, giờ mở cửa trong các câu và trong phần mô tả cho Google tự lấy từ hai tệp này.

**Đổi nhân của một ổ** thì con tem và cây cầu của ổ đó phải vẽ lại, vì trên tem có ghi số thứ. Lệnh dựng sẽ nhắc, và tự bỏ cây cầu cho tới khi vẽ xong. Ổ mới chưa có tem thì hiện một con tem trơn ghi tên ổ.

## Hình, chữ, màu

- `design/hinh/*.svg` là hình gốc. `pnpm art` cắt thành tệp webp nhỏ trong `src/hinh/` theo danh sách ở `src/templates/art.mjs`, và làm lại biểu tượng trang. Hình ly nước và logo là SVG nhỏ, để thẳng trong `src/hinh/`, `src/logo/`. Ảnh khi gửi đường link: `src/static/og.png` (1200 × 630).
- Khối Pan: hình trong `src/hinh/pan/` (hai bản đồ, Pan hai dáng ba cỡ, logo ba quán; hình làm sẵn, `pnpm art` không đụng tới), chữ trong `src/templates/strings.mjs` (`pan`), bố cục trong `src/templates/pan.mjs`, `src/css/pan.css`, `src/js/pan.js`. Chỗ đặt bản đồ (`--x`, `--y`, `--k`) và các ghim ghi ở cả `pan.css` và `pan.mjs`: đổi thì đổi cả hai.
- Phông Playfair Display 900 và Be Vietnam Pro 400, 600, 800, giấy phép SIL OFL 1.1 (`src/fonts/OFL*.txt`), tải từ chính trang.
- Màu: `data/theme.json`, bản ngày và bản tối.
- Bố cục: `src/css/main.css`, điện thoại trước; máy tính bảng từ 700 px, máy tính từ 1100 px, màn hình lớn từ 1600 px (cả trang phóng to từng bậc).

## Lệnh

```sh
pnpm install
pnpm preview        # dựng rồi mở ở http://localhost:4173/
pnpm test           # dựng, kiểm tra liên kết, HTML, unit test, Playwright
pnpm art            # làm lại hình từ design/hinh/
pnpm shots          # chụp mọi trang vào test-results/shots/
```

Lần đầu: `pnpm exec playwright install chromium`. Đặt `SITE_URL` khi dựng để thử địa chỉ khác, ví dụ `SITE_URL=https://qa-io-vn.github.io/banhmihoian-web/ pnpm build`.

| Kiểm tra | Chứng minh điều gì |
|---|---|
| `check:links` | Mọi liên kết, ảnh, `#id`, canonical, hreflang, sitemap trỏ tới tệp có thật; không tệp thừa |
| `check:html` | HTML đúng chuẩn |
| `test:unit` | Dữ liệu trống, đủ, sai; từng ô một; hình vẽ khớp với thành phần trong dữ liệu; luật của css (vòng focus không lấy màu chữ, nút đủ 44 px); khối Pan: đủ chữ hai thứ tiếng, đủ hình, số đo khớp nhau |
| `test:e2e` | Mọi trang từ 320 tới 3840 px, điện thoại cầm ngang, nền tối, bàn phím (vòng focus đo bằng điểm ảnh, tương phản 3:1), axe (WCAG 2.2 AA), CSP, không gọi ra ngoài, trang chủ dưới 900 kB. Tấm bản đồ của Pan: 5 giây mỗi mặt, lúc đang lật vẫn luôn thấy con tem, chọn mặt, dừng, giảm chuyển động, không JavaScript, ghim đúng chỗ, chú giải đúng màu trên bản đồ, không ghim hay chữ nào bị che hay bị cắt từ 320 tới 1920 px và khi chữ to gấp đôi. Thêm hai bản dựng bằng dữ liệu thử `tests/fixtures/filled` và `empty` |

## Đưa lên mạng

Actions → **Deploy to GitHub Pages** → Run workflow (`.github/workflows/pages.yml`, chỉ chạy khi bấm tay). `test.yml` chạy toàn bộ kiểm tra khi có thay đổi. DNS của tên miền: bản ghi A tới 185.199.108.153 – 185.199.111.153, AAAA tới 2606:50c0:8000::153 – 8003::153, `www` CNAME tới `qa-io-vn.github.io`.
