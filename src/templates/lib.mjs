import { posix } from 'node:path';

// Small helpers shared by the page templates. Everything that comes from data/*.json goes through esc().

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** JSON that is safe inside a <script type="application/json"> or ld+json block. */
export const safeJson = (o) =>
  JSON.stringify(o).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028|\u2029/g, '');

/**
 * A design place-holder such as [ĐỊA CHỈ THẬT], [SĐT] or [GIỜ MỞ CỬA]: capitals, digits and spaces in square brackets.
 * Such a value counts as "not given yet", exactly like null: the page leaves the block out.
 */
export const PLACEHOLDER = /\[[\p{Lu}\d][\p{Lu}\d\s.…]*\]/u;

/** True when a value is set and holds no place-holder: null, undefined, '', '   ' and "[SĐT]" are all "not given". */
export const filled = (v) =>
  v !== null && v !== undefined && typeof v !== 'object' && String(v).trim() !== '' && !PLACEHOLDER.test(String(v));

/**
 * The text of a { vi, en } pair in `lang`; the Vietnamese one when the English is not given; '' when neither is.
 * A plain string counts for both languages.
 */
export function text(v, lang) {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'object') return filled(v) ? String(v).trim() : '';
  if (filled(v[lang])) return String(v[lang]).trim();
  return filled(v.vi) ? String(v.vi).trim() : '';
}
/** The language a text() result is in (so an English page can mark a Vietnamese fallback with lang="vi"). */
export const textLang = (v, lang) => (v && typeof v === 'object' && !filled(v[lang]) && filled(v.vi) ? 'vi' : lang);
/** text() wrapped for HTML: escaped, with a lang attribute when it falls back to Vietnamese on an English page. */
export function tx(v, lang, tag = 'span', cls = '') {
  const s = text(v, lang);
  if (!s) return '';
  const l = textLang(v, lang);
  return `<${tag}${cls ? ` class="${cls}"` : ''}${l !== lang ? ` lang="${l}"` : ''}>${esc(s)}</${tag}>`;
}

/** 35000 -> "35.000đ"; '' when no price is given (the template then leaves the price out). */
export const formatPrice = (p) => (Number.isInteger(p) && p > 0 ? `${p.toLocaleString('de-DE')}đ` : '');

/** A Vietnamese phone number as the shop types it ("0912 345 678", "+84 912 345 678"). */
export const PHONE_RE = /^(\+84|0)[0-9 .]{8,13}$/;
/** The phone in international form for tel: links ("0977 287 042" -> "+84977287042"), or null while it is not given. */
export const phoneDigits = (phone) => (filled(phone) && PHONE_RE.test(String(phone).trim()) ? String(phone).replace(/[ .]/g, '').replace(/^0/, '+84') : null);

/** The address in `lang` (a plain text, or a { vi, en } pair); '' while it is not given. */
export const addressText = (shop, lang) => text(shop.address, lang);

/** Directions: the shop's own Google Maps link, else a Maps search for the address, else null (no button at all). */
export function mapsUrl(shop) {
  if (filled(shop.mapsLink)) return shop.mapsLink;
  const a = addressText(shop, 'vi');
  if (a) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a)}`;
  return null;
}

/** The services the shop offers, in the order the page shows them. */
export const SERVICES = ['dine-in', 'takeaway', 'delivery'];

/** The pages, in nav order, with their file in each language. */
export const PAGES = [
  { key: 'home', vi: 'index.html', en: 'en/index.html' },
  { key: 'menu', vi: 'thuc-don.html', en: 'en/menu.html' },
  { key: 'about', vi: 've-quan.html', en: 'en/about.html' },
  { key: 'find', vi: 'tim-quan.html', en: 'en/find-us.html' },
];
export const LANGS = ['vi', 'en'];

/** From a page in `lang`, the relative path to the site root ("" or "../"): links never start with "/". */
export const rootOf = (lang) => (lang === 'en' ? '../' : '');
/** Relative link from a page in `fromLang` to page `key` in `toLang` (default: the same language). */
export const href = (key, fromLang, toLang = fromLang) => posix.relative(fromLang === 'en' ? 'en' : '.', PAGES.find((p) => p.key === key)[toLang]) || 'index.html';
/** Relative path from a page in `lang` to a file under dist/assets/. */
export const asset = (lang, file) => `${rootOf(lang)}assets/${file}`;
/** The public address of a page: the site URL + the file ("index.html" dropped). */
export const pageUrl = (siteUrl, file) => siteUrl + file.replace(/(^|\/)index\.html$/, '$1');

/** Every dish of the menu, flat. */
export const allItems = (menu) => menu.categories.flatMap((c) => c.items);
/** The dishes the home page shows: the ones marked "featured", at most three. */
export const featured = (menu) => allItems(menu).filter((i) => i.featured === true).slice(0, 3);

/** Which facts are known; the templates show a block only when its facts are. */
export function known(shop, menu) {
  return {
    address: addressText(shop, 'vi') !== '',
    maps: mapsUrl(shop) !== null,
    phone: phoneDigits(shop.phone) !== null,
    zalo: filled(shop.zalo),
    facebook: filled(shop.facebook),
    parking: text(shop.parking, 'vi') !== '',
    legalName: filled(shop.legalName),
    hours: shop.hours.length > 0,
    holidays: text(shop.holidays, 'vi') !== '',
    ordering: text(shop.ordering, 'vi') !== '',
    story: text(shop.story, 'vi') !== '',
    services: Array.isArray(shop.services) && shop.services.length > 0,
    payment: text(shop.payment, 'vi') !== '',
    menu: allItems(menu).length > 0,
    featured: featured(menu).length > 0,
  };
}

/** Text for a tel: link: escaped, spaces non-breaking (so the number never wraps). */
export const nbsp = (s) => esc(s).replace(/ /g, '&nbsp;');
