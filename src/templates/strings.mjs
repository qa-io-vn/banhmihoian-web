// The words of the interface, as in the brand book's mock-ups. Vietnamese first, English beside it. Only what the shop's
// menu board and its Google Maps listing say; no claim the shop has not made ("kẹp ngay khi gọi", "nướng lại cho nóng",
// "nhân đầy", "tự làm" stay out). Sentences that hold a number, a price, a place or an hour are functions of the data.
import { countWord, everyDay, formatPrice, isLoafCat, madeIn } from './lib.mjs';

export const BRAND = 'HoiAn Bread';

/** The three shops of Pan's block, this one last: the key of their pictures and their name, the same in both languages. */
export const SHOPS = [['xoday', 'Xô Đây'], ['oola', 'Oola Ecopark'], ['banhmi', 'Bánh Mì Hội An']];

/** What the sentences below need: how many loaves and drinks, the lowest price, the hours when they are the same every day. */
function facts(d) {
  const loaves = d.menu.categories.filter(isLoafCat).flatMap((c) => c.items);
  const drinks = d.menu.categories.filter((c) => !isLoafCat(c)).flatMap((c) => c.items);
  const prices = loaves.map((i) => i.price).filter(Boolean);
  return { loaves: loaves.length, drinks: drinks.length, from: prices.length ? formatPrice(Math.min(...prices)) : '', hours: everyDay(d.shop), place: madeIn(d.shop) };
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const S = {
  vi: {
    langName: 'Tiếng Việt',
    langLabel: 'Ngôn ngữ',
    skip: 'Bỏ qua, tới nội dung',
    navLabel: 'Trang của tiệm',
    footerNav: 'Tất cả các trang',
    openMenu: 'Mở danh mục',
    closeMenu: 'Đóng danh mục',
    nav: { home: 'Trang chủ', menu: 'Thực đơn', about: 'Về tiệm', find: 'Tìm tiệm' },
    tagline: 'Hương vị phố cổ',
    seeMenu: 'Xem thực đơn',
    directions: 'Chỉ đường',
    openUntil: 'Đang mở · đến',
    closedOpens: 'Đang nghỉ · mở lại lúc',
    fullMenu: 'Xem thành phần từng ổ',
    services: { 'dine-in': 'Ăn tại chỗ', takeaway: 'Mang đi', delivery: 'Giao hàng' },
    servicesLabel: 'Dịch vụ',
    hoursTitle: 'Giờ mở cửa',
    holidays: 'Ngày nghỉ',
    address: 'Địa chỉ',
    parking: 'Gửi xe',
    call: 'Gọi tiệm',
    contact: 'Liên hệ',
    zalo: 'Nhắn Zalo',
    facebook: 'Facebook',
    pan: {
      title: 'Chúng\u00a0mình ở\u00a0đây', // two lines at most: Chúng mình | ở đây
      text: 'Pan mở ba quán ở Ecopark. Mua bánh mì xong, đi bộ vài phút là tới quán nước.',
      here: 'tiệm này',
      says: 'Ba quán gần nhau lắm!',
      alt: 'Pan, cô chủ nhỏ đeo túi hình chiếc lá, đang chỉ lên bản đồ',
      vn: 'Việt Nam',
      vnAlt: 'Bản đồ Việt Nam: ba quán của Pan ở Ecopark, Hưng Yên, sát Hà Nội',
      north: 'Miền Bắc',
      central: 'Miền Trung',
      south: 'Miền Nam',
      we: 'Tụi mình ở đây',
      epAlt: 'Bản đồ khu có ba quán trong Ecopark: phía nam công viên hồ Thiên Nga, giữa West Bay và trường Edison',
      zones: { shops: 'Khu có ba quán', lake: 'Hồ Thiên Nga', pitch: 'Sân bóng Edison', school: 'Trường Edison' },
      choose: 'Chọn bản đồ',
      stop: 'Dừng lật bản đồ',
      go: 'Cho bản đồ tự lật',
    },
    visitTitle: 'Ghé tiệm',
    menuTitle: 'Thực đơn',
    menuSoon: 'Thực đơn và giá: tiệm sẽ đăng sớm.',
    menuGroups: 'Nhóm món',
    perUnit: '/',
    aboutTitle: 'Về tiệm',
    stampTitle: 'Mỗi ổ một con tem.',
    stampSub: 'Nhìn tem là biết ổ.',
    things: (n) => (n > 1 ? `${cap(countWord(n, 'vi'))} thứ trong một ổ.` : ''),
    // the first sentence and the steps only once real stamps go on the loaves (stampsOnLoaves in data/shop.json)
    why: 'Gói xong, ổ nào cũng giống ổ nào. Nên tiệm dán cho mỗi loại một con tem.',
    whyDrawn: 'Trên trang này, mỗi loại bánh mang một con tem riêng.',
    steps: ['Gói lại.', 'Dán tem.', 'Đóng ngày.', 'Của bạn.'],
    loavesAlt: 'Hình vẽ năm ổ bánh mì đã gói, mỗi ổ một con tem',
    bridge: 'Nhịp cầu có hình là có trong ổ.',
    bridgeAlt: 'Cầu tám nhịp: thịt heo, gà nướng, chả, pate, rau thơm, nộm, ớt chưng, sốt Hội An',
    tax: 'Giá đã gồm thuế.',
    findTitle: 'Tìm tiệm',
    findSoon: 'Địa chỉ và giờ mở cửa: tiệm sẽ đăng sớm.',
    mapsButton: 'Chỉ đường Google Maps',
    opensNewTab: '(mở thẻ mới)',
    legalLabel: 'Hộ kinh doanh',
    photoOf: (name) => `Con tem bánh mì ${name}`,
    ogAlt: 'Bánh Mì Hội An: mỗi ổ một con tem. Hình vẽ hai ổ bánh đã gói, tem Gà Nướng và tem Đặc Biệt',
    notFoundTitle: 'Không có trang này',
    notFoundBody: 'Địa chỉ này không có trang nào. Bạn xem thực đơn hoặc về trang chủ nhé.',
    aboutBody: (d) => {
      const f = facts(d);
      const what = f.loaves ? `${countWord(f.loaves, 'vi')} loại bánh mì kiểu Hội An${f.drinks ? ` và ${countWord(f.drinks, 'vi')} món nước` : ''}` : 'bánh mì kiểu Hội An';
      return `Bánh Mì Hội An bán ${what}${f.place ? `, làm tại ${f.place}` : ''}.`;
    },
    descriptions: {
      home: (d) => {
        const f = facts(d);
        if (!f.loaves) return `Bánh Mì Hội An · ${BRAND}: bánh mì kiểu Hội An, hương vị phố cổ.`;
        return `${cap(countWord(f.loaves, 'vi'))} loại bánh mì kiểu Hội An${f.place ? `, làm tại ${f.place}` : ''}${f.from ? `, từ ${f.from}` : ''}.${f.hours ? ` Mở cửa mỗi ngày ${f.hours}.` : ''}`;
      },
      menu: (d) => {
        const f = facts(d);
        if (!f.loaves) return 'Thực đơn Bánh Mì Hội An: các loại bánh mì kiểu Hội An và món nước của tiệm.';
        return `Thực đơn Bánh Mì Hội An: ${countWord(f.loaves, 'vi')} loại bánh mì${f.drinks ? ` và ${countWord(f.drinks, 'vi')} món nước` : ''}, giá và thành phần từng ổ.`;
      },
      about: (d) => `Mỗi ổ một con tem: nhìn tem là biết ổ. ${S.vi.aboutBody(d)}`,
      find: () => 'Tìm Bánh Mì Hội An: địa chỉ, giờ mở cửa, số điện thoại và chỉ đường Google Maps tới tiệm.',
    },
  },
  en: {
    langName: 'English',
    langLabel: 'Language',
    skip: 'Skip to content',
    navLabel: 'Main pages',
    footerNav: 'All pages',
    openMenu: 'Open the menu',
    closeMenu: 'Close the menu',
    nav: { home: 'Home', menu: 'Menu', about: 'About', find: 'Find us' },
    tagline: 'The taste of the old town',
    seeMenu: 'See the menu',
    directions: 'Directions',
    openUntil: 'Open now · until',
    closedOpens: 'Closed · opens at',
    fullMenu: 'See what is in each one',
    services: { 'dine-in': 'Dine-in', takeaway: 'Takeaway', delivery: 'Delivery' },
    servicesLabel: 'Services',
    hoursTitle: 'Opening hours',
    holidays: 'Holidays',
    address: 'Address',
    parking: 'Parking',
    call: 'Call us',
    contact: 'Contact',
    zalo: 'Message on Zalo',
    facebook: 'Facebook',
    pan: {
      title: 'We are here',
      text: 'Pan runs three shops in Ecopark. With your bánh mì in hand, the drinks are a few minutes away on foot.',
      here: 'this shop',
      says: 'Three shops, so close!',
      alt: 'Pan, the little owner with a leaf-shaped bag, pointing at the map',
      vn: 'Vietnam',
      vnAlt: 'Map of Vietnam: Pan’s three shops are in Ecopark, Hưng Yên, next to Hanoi',
      north: 'North',
      central: 'Central',
      south: 'South',
      we: 'We are here',
      epAlt: 'Map of the part of Ecopark with the three shops: south of Swan Lake park, between West Bay and Edison School',
      zones: { shops: 'Our three shops', lake: 'Swan Lake', pitch: 'Edison football pitch', school: 'Edison School' },
      choose: 'Choose the map',
      stop: 'Stop turning the map',
      go: 'Let the map turn by itself',
    },
    visitTitle: 'Visit us',
    menuTitle: 'Menu',
    menuSoon: 'The menu and prices will be posted soon.',
    menuGroups: 'Menu sections',
    perUnit: '/',
    aboutTitle: 'About us',
    stampTitle: 'Every loaf has its stamp.',
    stampSub: 'The stamp tells you which.',
    things: (n) => (n > 1 ? `${cap(countWord(n, 'en'))} things in one loaf.` : ''),
    why: 'Once wrapped, every loaf looks the same. So each kind gets its own stamp.',
    whyDrawn: 'On this site, each kind of loaf has a stamp of its own.',
    steps: ['Wrapped.', 'Stamped.', 'Dated.', 'Yours.'],
    loavesAlt: 'Drawing of five wrapped loaves, each with its own stamp',
    bridge: 'A span with a picture is in the loaf.',
    bridgeAlt: 'A bridge of eight spans: pork, chicken, pork roll, pate, herbs, pickled slaw, chili jam, Hoi An sauce',
    tax: 'Prices include tax.',
    findTitle: 'Find us',
    findSoon: 'The address and opening hours will be posted soon.',
    mapsButton: 'Directions in Google Maps',
    opensNewTab: '(opens a new tab)',
    legalLabel: 'Household business',
    photoOf: (name) => `Stamp of the ${name} bánh mì`,
    ogAlt: 'Bánh Mì Hội An, in Vietnamese: every loaf has its stamp. Two wrapped loaves with the Grilled Chicken and the House Special stamps',
    notFoundTitle: 'Page not found',
    notFoundBody: 'There is no page at this address. Try the menu or the home page.',
    aboutBody: (d) => {
      const f = facts(d);
      const what = f.loaves ? `${countWord(f.loaves, 'en')} kind${f.loaves > 1 ? 's' : ''} of Hội An style bánh mì${f.drinks ? ` and ${countWord(f.drinks, 'en')} drink${f.drinks > 1 ? 's' : ''}` : ''}` : 'Hội An style bánh mì';
      return `Bánh Mì Hội An serves ${what}${f.place ? `, made in ${f.place}` : ''}.`;
    },
    descriptions: {
      home: (d) => {
        const f = facts(d);
        if (!f.loaves) return `Bánh Mì Hội An · ${BRAND}: Hội An style bánh mì, the taste of the old town.`;
        return `${cap(countWord(f.loaves, 'en'))} kind${f.loaves > 1 ? 's' : ''} of Hội An style bánh mì${f.place ? `, made in ${f.place}` : ''}${f.from ? `, from ${f.from}` : ''}.${f.hours ? ` Open every day ${f.hours}.` : ''}`;
      },
      menu: (d) => {
        const f = facts(d);
        if (!f.loaves) return 'The menu of Bánh Mì Hội An: Hội An style bánh mì and drinks.';
        return `The menu of Bánh Mì Hội An: ${countWord(f.loaves, 'en')} kind${f.loaves > 1 ? 's' : ''} of bánh mì${f.drinks ? ` and ${countWord(f.drinks, 'en')} drink${f.drinks > 1 ? 's' : ''}` : ''}, with the price and the ingredients of each.`;
      },
      about: (d) => `Every loaf has its stamp, and the stamp tells you which. ${S.en.aboutBody(d)}`,
      find: () => 'Find Bánh Mì Hội An: address, opening hours, phone number and Google Maps directions to the shop.',
    },
  },
};
