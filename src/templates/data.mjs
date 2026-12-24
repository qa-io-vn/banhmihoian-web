// Loads and checks data/site.json, data/shop.json and data/menu.json. The build refuses a file that would put a wrong
// or broken fact on the page; an empty value (null, "", [] or a "[...]" place-holder) is always allowed: its block is
// simply left out.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DRAWINGS, STAMPS, drawnRight } from './art.mjs';
import { allItems, filled, PHONE_RE, SERVICES } from './lib.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export class DataError extends Error {}
const fail = (file, msg) => {
  throw new DataError(`data/${file}: ${msg}`);
};
const isStr = (v) => typeof v === 'string';
const optStr = (v) => v === null || isStr(v);
const optPair = (v) => v === null || isStr(v) || (v && typeof v === 'object' && !Array.isArray(v) && optStr(v.vi ?? null) && optStr(v.en ?? null));

/**
 * The site's public address. SITE_URL (environment) wins over data/site.json "url", so the same commit can be built
 * for https://<owner>.github.io/<repo>/ first and for https://banhmihoian.ap.vn/ later.
 */
export function siteUrlFrom(site, env = process.env) {
  const url = (env.SITE_URL || site.url || '').trim();
  const withSlash = url.endsWith('/') ? url : `${url}/`;
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?\/([^?#]*\/)?$/i.test(withSlash)) fail('site.json', `url must be an https address such as https://owner.github.io/repo/ (got "${url}")`);
  return withSlash;
}
/** The path the site is served under: "/banhmihoian-web/" on github.io, "/" at a domain root. */
export const basePathOf = (siteUrl) => new URL(siteUrl).pathname;

export function validateSite(s) {
  if (!s || typeof s !== 'object') fail('site.json', 'must be an object');
  if (!filled(s.name)) fail('site.json', 'name is required');
  if (!/^#[0-9a-f]{6}$/i.test(s.themeColor ?? '')) fail('site.json', 'themeColor must be a #rrggbb colour');
}

export function validateShop(s) {
  const f = 'shop.json';
  for (const k of ['address', 'mapsLink', 'phone', 'zalo', 'facebook', 'legalName']) {
    if (!(k in s)) fail(f, `"${k}" must be present (null until the shop gives it)`);
    if (k === 'address' ? !optPair(s[k]) : !optStr(s[k])) fail(f, `"${k}" must be a text${k === 'address' ? ', { "vi": ..., "en": ... }' : ''} or null`);
  }
  if (s.mapsName !== undefined && !optStr(s.mapsName)) fail(f, 'mapsName must be a text or null');
  if (s.addressParts !== undefined && s.addressParts !== null) {
    const p = s.addressParts;
    if (typeof p !== 'object' || Array.isArray(p) || !Object.entries(p).every(([k, v]) => ['streetAddress', 'addressLocality', 'addressRegion', 'postalCode'].includes(k) && isStr(v)))
      fail(f, 'addressParts may only hold streetAddress, addressLocality, addressRegion, postalCode (texts)');
  }
  if (s.services !== undefined && s.services !== null && !(Array.isArray(s.services) && s.services.every((x) => SERVICES.includes(x)) && new Set(s.services).size === s.services.length))
    fail(f, `services must list some of ${SERVICES.join(', ')} (each once)`);
  for (const k of ['parking', 'holidays', 'ordering', 'payment', 'story']) if (!optPair(s[k] ?? null)) fail(f, `"${k}" must be { "vi": ..., "en": ... } or null`);
  if (filled(s.phone) && !PHONE_RE.test(s.phone.trim())) fail(f, 'phone must look like a Vietnamese number (0... or +84...) or be null');
  if (filled(s.mapsLink) && !/^https:\/\/(maps\.app\.goo\.gl|(www\.)?google\.[a-z.]+\/maps|goo\.gl\/maps)\//.test(s.mapsLink)) fail(f, 'mapsLink must be a Google Maps https link or null');
  if (filled(s.mapsLink) && /[?#]/.test(s.mapsLink)) fail(f, 'mapsLink must not carry ?… or #… (drop the tracking part, such as ?g_st=ic)');
  if (filled(s.zalo) && !/^https:\/\/zalo\.me\/[^\s]+$/.test(s.zalo)) fail(f, 'zalo must be a https://zalo.me/... link or null');
  if (filled(s.facebook) && !/^https:\/\/(www\.|m\.)?facebook\.com\/[^\s]+$/.test(s.facebook)) fail(f, 'facebook must be a https://www.facebook.com/... link or null');
  if (![undefined, null, true, false].includes(s.stampsOnLoaves)) fail(f, 'stampsOnLoaves must be true, false or null');
  if (!Array.isArray(s.hours)) fail(f, 'hours must be a list ([] until the shop gives its hours)');
  const seen = new Set();
  for (const [i, r] of s.hours.entries()) {
    if (!filled(r.vi) || !filled(r.en)) fail(f, `hours[${i}] needs "vi" and "en" labels`);
    if (!Array.isArray(r.days) || !r.days.length || !r.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) fail(f, `hours[${i}].days must list days 0 (Sunday) to 6 (Saturday)`);
    if (!HHMM.test(r.open ?? '') || !HHMM.test(r.close ?? '')) fail(f, `hours[${i}] open and close must be HH:MM`);
    if (r.open === r.close) fail(f, `hours[${i}] opens and closes at the same time`);
    for (const d of r.days) {
      if (seen.has(d)) fail(f, `hours: day ${d} is in two rows`);
      seen.add(d);
    }
  }
}

export function validateMenu(m) {
  const f = 'menu.json';
  if (!Array.isArray(m.categories)) fail(f, 'categories must be a list ([] until the shop gives its menu)');
  if (!optPair(m.note ?? null)) fail(f, 'note must be { "vi": ..., "en": ... } or null');
  if (![undefined, null, true, false].includes(m.taxIncluded)) fail(f, 'taxIncluded must be true, false or null');
  const ids = new Set();
  for (const c of m.categories) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id ?? '')) fail(f, 'every category needs an "id" (small letters, digits, hyphens)');
    if (ids.has(c.id)) fail(f, `category id "${c.id}" is used twice`);
    ids.add(c.id);
    if (!filled(c.vi)) fail(f, `category "${c.id}" needs a Vietnamese name ("vi")`);
    if (c.label !== undefined && !optStr(c.label)) fail(f, `category "${c.id}": label must be a text or null`);
    if (!Array.isArray(c.items)) fail(f, `category "${c.id}" needs "items" (a list)`);
    for (const it of c.items) {
      if (!filled(it.vi)) fail(f, `a dish in "${c.id}" needs a Vietnamese name ("vi")`);
      if (it.en !== undefined && !optStr(it.en)) fail(f, `dish "${it.vi}": en must be a text or null`);
      if (it.price !== undefined && it.price !== null && !(Number.isInteger(it.price) && it.price > 0 && it.price % 500 === 0))
        fail(f, `dish "${it.vi}": price must be a whole number of đồng (for example 30000) or null`);
      if (it.photo !== undefined && it.photo !== null && !DRAWINGS.includes(it.photo)) fail(f, `dish "${it.vi}": photo must be one of ${DRAWINGS.join(', ')}`);
      if (it.badge !== undefined && !optPair(it.badge)) fail(f, `dish "${it.vi}": badge must be { "vi": ..., "en": ... } or null`);
      if (it.ingredients !== undefined && !(Array.isArray(it.ingredients) && it.ingredients.every((g) => g && filled(g.vi) && optStr(g.en ?? null) && (g.main === undefined || typeof g.main === 'boolean'))))
        fail(f, `dish "${it.vi}": ingredients must be a list of { "vi": ..., "en": ..., "main": true/false }`);
      for (const k of Object.keys(it)) if (!['vi', 'en', 'desc', 'price', 'unit', 'photo', 'badge', 'ingredients', 'featured'].includes(k)) fail(f, `dish "${it.vi}": unknown field "${k}"`);
      if (it.desc !== undefined && !optPair(it.desc)) fail(f, `dish "${it.vi}": desc must be { "vi": ..., "en": ... } or null`);
      if (it.unit !== undefined && !optPair(it.unit)) fail(f, `dish "${it.vi}": unit must be { "vi": "ổ", "en": "loaf" } or null`);
      if (it.featured !== undefined && typeof it.featured !== 'boolean') fail(f, `dish "${it.vi}": featured must be true or false`);
    }
  }
}

/** Loaves whose drawn stamp says something else than the data (another number of things): the artwork must be redrawn. */
export const wrongStamps = (menu) => allItems(menu).filter((it) => STAMPS[it.photo] && Array.isArray(it.ingredients) && it.ingredients.length && !drawnRight(it)).map((it) => it.vi);

/** Reads and checks the three data files. DATA_DIR (tests only) points at another folder holding shop.json and menu.json. */
export function loadData(env = process.env) {
  const read = (dir, f) => JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
  const main = path.join(ROOT, 'data');
  const dir = env.DATA_DIR ? path.resolve(env.DATA_DIR) : main;
  const site = read(main, 'site.json');
  const shop = read(dir, 'shop.json');
  const menu = read(dir, 'menu.json');
  validateSite(site);
  validateShop(shop);
  validateMenu(menu);
  const url = siteUrlFrom(site, env);
  return { site: { ...site, url, basePath: basePathOf(url) }, shop, menu, theme: read(main, 'theme.json') };
}
