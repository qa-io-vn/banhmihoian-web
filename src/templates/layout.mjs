import { esc, safeJson, PAGES, LANGS, href, asset, rootOf, pageUrl, mapsUrl, phoneDigits, filled, nbsp, keep, addressText } from './lib.mjs';
import { S, BRAND } from './strings.mjs';

/** The page's Content-Security-Policy: nothing is loaded from outside the site, nothing is sent anywhere. */
export const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

/** The two faces that every page shows in its first screen: loaded before the stylesheet asks for them. */
const PRELOAD = ['playfair-display-latin-900-normal', 'be-vietnam-pro-latin-800-normal'];

/** schema.org data for crawlers: only what data/*.json already says, never a guess. */
export function jsonLd(d, lang) {
  const { site, shop } = d;
  const out = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: site.name,
    alternateName: site.alternateName || BRAND,
    slogan: S[lang].tagline,
    url: pageUrl(site.url, PAGES[0][lang]),
    image: site.url + site.ogImage,
    servesCuisine: lang === 'vi' ? 'Bánh mì' : 'Vietnamese bánh mì',
    inLanguage: lang,
  };
  if (d.known.menu) out.hasMenu = pageUrl(site.url, PAGES[1][lang]);
  if (d.known.address) {
    const parts = shop.addressParts && typeof shop.addressParts === 'object' ? shop.addressParts : { streetAddress: addressText(shop, 'vi') };
    out.address = { '@type': 'PostalAddress', ...parts, addressCountry: 'VN' };
  }
  const phone = phoneDigits(shop.phone);
  if (phone) out.telephone = phone;
  const maps = mapsUrl(shop);
  if (maps) out.hasMap = maps;
  const same = [shop.facebook, shop.zalo].filter(filled);
  if (same.length) out.sameAs = same;
  if (shop.hours.length) {
    const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    out.openingHoursSpecification = shop.hours.map((r) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: r.days.map((x) => `https://schema.org/${DAY[x]}`), opens: r.open, closes: r.close }));
  }
  if (d.known.payment) out.paymentAccepted = lang === 'vi' ? 'Chuyển khoản qua mã QR ngân hàng' : 'Bank transfer by QR code';
  return out;
}

/** "Chỉ đường" to Google Maps: only once the address or the map link is known. */
export function directions(d, lang, cls, label = S[lang].directions) {
  const maps = mapsUrl(d.shop);
  return maps ? `<a class="${cls}" href="${esc(maps)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="sr-only"> ${S[lang].opensNewTab}</span></a>` : '';
}

function langSwitch(key, lang) {
  return `<div class="lang" role="group" aria-label="${S[lang].langLabel}">${LANGS.map(
    (l) => `<a href="${href(key, lang, l)}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ''}><span class="sr-only">${S[l].langName}</span><span aria-hidden="true">${l.toUpperCase()}</span></a>`,
  ).join('')}</div>`;
}

/** Head of a page: the bridge, and beside it the lettering of the logo; on the home page only the bridge, because there the name follows at once, large. */
const wordmark = (d, lang, key) => `<img class="hieu" src="${asset(lang, 'logo/bieu-tuong-kem.svg')}" width="48" height="48" alt="">${key === 'home' ? '' : `<img class="chu" src="${asset(lang, 'logo/chu.svg')}" width="254" height="100" alt="">`}<span class="sr-only" lang="vi">${esc(d.site.name)}</span>`;

function header(d, page, lang) {
  const t = S[lang];
  const links = PAGES.map((p) => `<li><a href="${href(p.key, lang)}"${p.key === page.key ? ' aria-current="page"' : ''}>${t.nav[p.key]}</a></li>`).join('');
  return `<header class="site-header">
  <div class="w bar">
    <a class="logo" href="${href('home', lang)}">${wordmark(d, lang, page.key)}</a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" data-open="${t.openMenu}" data-close="${t.closeMenu}"><span class="sr-only">${t.openMenu}</span><span class="bars" aria-hidden="true"></span></button>
    <div class="nav-panel" id="site-nav">
      <nav aria-label="${t.navLabel}"><ul>${links}</ul></nav>
      <div class="r">${langSwitch(page.notFound ? 'home' : page.key, lang)}${directions(d, lang, 'btn acc')}</div>
    </div>
  </div>
</header>`;
}

function footer(d, lang) {
  const t = S[lang];
  const { shop } = d;
  const links = PAGES.map((p) => `<li><a href="${href(p.key, lang)}">${t.nav[p.key]}</a></li>`).join('');
  const phone = phoneDigits(shop.phone);
  const addr = addressText(shop, lang);
  // the legal line holds only the parts the shop has given; with none, there is no line at all
  const parts = [
    filled(shop.legalName) ? `${t.legalLabel} ${esc(shop.legalName.replace(/^Hộ kinh doanh\s+/i, ''))}` : '',
    addr ? keep(esc(addr)) : '',
    phone ? `<a href="tel:${phone}">${nbsp(shop.phone)}</a>` : '',
  ].filter(Boolean);
  const social = [
    filled(shop.zalo) ? `<a href="${esc(shop.zalo)}" target="_blank" rel="noopener noreferrer">Zalo<span class="sr-only"> ${t.opensNewTab}</span></a>` : '',
    filled(shop.facebook) ? `<a href="${esc(shop.facebook)}" target="_blank" rel="noopener noreferrer">Facebook<span class="sr-only"> ${t.opensNewTab}</span></a>` : '',
  ].filter(Boolean);
  return `<footer class="site-footer">
  <div class="w foot">
    <div class="foot-brand"><img src="${asset(lang, 'logo/chinh.svg')}" width="124" height="124" alt="${esc(d.site.name)}"></div>
    <nav aria-label="${t.footerNav}"><ul class="foot-links">${links}${social.map((s) => `<li>${s}</li>`).join('')}</ul></nav>
    ${parts.length ? `<p class="legal">${parts.join(' · ')}</p>` : ''}
  </div>
</footer>`;
}

/**
 * The whole document. page: { key, file, lang, title, description, notFound }.
 * Every link is relative, so the same output works under https://owner.github.io/repo/ and at a domain root;
 * only 404.html carries <base href="basePath">, because GitHub Pages serves it at any depth.
 */
export function layout(d, page, body) {
  const { lang } = page;
  const t = S[lang];
  const { site } = d;
  const description = typeof page.description === 'function' ? page.description(d) : page.description;
  const url = page.notFound ? site.url : pageUrl(site.url, page.file);
  const og = site.url + site.ogImage;
  const entry = PAGES.find((p) => p.key === page.key);
  const alternates = page.notFound
    ? ''
    : LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${pageUrl(site.url, entry[l])}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${pageUrl(site.url, entry.vi)}">`;
  const r = rootOf(lang);
  const pan = body.includes(' data-pan'); // its styles and its script go only where Pan's block is (home)
  const hours = page.key === 'home' || page.key === 'find' ? d.shop.hours.map((x) => ({ days: x.days, open: x.open, close: x.close })) : [];
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
${page.notFound ? `<base href="${esc(site.basePath)}">\n` : ''}<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="color-scheme" content="light dark">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(description)}">
${page.notFound ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(url)}">\n${alternates}`}
<meta name="theme-color" content="${esc(site.themeColor)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:locale" content="${lang === 'vi' ? 'vi_VN' : 'en_GB'}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t.ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(og)}">
<link rel="icon" href="${r}favicon.svg" type="image/svg+xml">
<link rel="icon" href="${r}favicon-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="${r}apple-touch-icon.png">
${PRELOAD.map((f) => `<link rel="preload" href="${asset(lang, `fonts/${f}.woff2`)}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="${asset(lang, 'main.css')}">
${pan ? `<link rel="stylesheet" href="${asset(lang, 'pan.css')}">\n` : ''}<script src="${asset(lang, 'site.js')}"></script>
${pan ? `<script src="${asset(lang, 'pan.js')}" defer></script>\n` : ''}${page.notFound ? '' : `<script type="application/ld+json">${safeJson(jsonLd(d, lang))}</script>\n`}${hours.length ? `<script type="application/json" id="hours-data">${safeJson(hours)}</script>\n` : ''}</head>
<body class="page-${page.key}">
<a class="skip" href="#main">${t.skip}</a>
${header(d, page, lang)}
<main id="main" tabindex="-1">
${body}
</main>
${footer(d, lang)}
</body>
</html>
`;
}
