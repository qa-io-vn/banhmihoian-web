import { esc, safeJson, PAGES, LANGS, href, asset, rootOf, pageUrl, mapsUrl, phoneDigits, filled, nbsp } from './lib.mjs';
import { WORDMARK, WORDMARK_FOOT, MARK_SMALL } from './kit-art.mjs';
import { S } from './strings.mjs';

/** The page's Content-Security-Policy: nothing is loaded from outside the site, nothing is sent anywhere. */
export const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

/** An <img> of a drawing in src/art/ (all are SVG). alt="" marks decoration. */
export const art = (lang, file, w, h, { alt = '', cls = '', lazy = false } = {}) =>
  `<img${cls ? ` class="${cls}"` : ''} src="${asset(lang, `art/${file}`)}" width="${w}" height="${h}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''}>`;

/** The drawn lettering "BÁNH MÌ / HỘI AN", inline so it can take the theme's ink (currentColor). */
const wordmark = (w, wm = WORDMARK) => `<svg class="wm" width="${w}" height="${Math.round((w * wm.H) / wm.W)}" viewBox="0 0 ${wm.W} ${wm.H}" aria-hidden="true" focusable="false">${wm.svg}</svg>`;
const markSmall = (s) => `<svg class="mk" width="${s}" height="${s}" viewBox="0 0 512 512" aria-hidden="true" focusable="false">${MARK_SMALL}</svg>`;

/** schema.org data for crawlers: only what data/*.json already says, never a guess. */
export function jsonLd(d, lang) {
  const { site, shop } = d;
  const out = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: site.name,
    slogan: S[lang].tagline,
    url: pageUrl(site.url, PAGES[0][lang]),
    image: site.url + site.ogImage,
    servesCuisine: lang === 'vi' ? 'Bánh mì' : 'Vietnamese bánh mì',
    inLanguage: lang,
  };
  if (d.known.menu) out.hasMenu = pageUrl(site.url, PAGES[1][lang]);
  if (filled(shop.address)) out.address = { '@type': 'PostalAddress', streetAddress: shop.address, addressCountry: 'VN' };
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

function header(d, page, lang) {
  const t = S[lang];
  const links = PAGES.map((p) => `<li><a href="${href(p.key, lang)}"${p.key === page.key ? ' aria-current="page"' : ''}>${t.nav[p.key]}</a></li>`).join('');
  return `<header class="site-header">
  <div class="w bar">
    <a class="logo" href="${href('home', lang)}" aria-label="${esc(t.home)}">${markSmall(46)}${wordmark(120)}</a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" data-open="${t.openMenu}" data-close="${t.closeMenu}"><span class="sr-only">${t.openMenu}</span><span class="bars" aria-hidden="true"></span></button>
    <div class="nav-panel" id="site-nav">
      <nav aria-label="${t.navLabel}"><ul>${links}</ul></nav>
      <div class="r">${langSwitch(page.notFound ? 'home' : page.key, lang)}${directions(d, lang, 'btn inv')}</div>
    </div>
  </div>
</header>`;
}

function footer(d, lang) {
  const t = S[lang];
  const { shop } = d;
  const links = PAGES.map((p) => `<li><a href="${href(p.key, lang)}">${t.nav[p.key]}</a></li>`).join('');
  const phone = phoneDigits(shop.phone);
  // the legal line holds only the parts the shop has given; with none, there is no line at all
  const parts = [
    filled(shop.legalName) ? `${t.legalLabel} ${esc(shop.legalName.replace(/^Hộ kinh doanh\s+/i, ''))}` : '',
    filled(shop.address) ? esc(shop.address) : '',
    phone ? `<a href="tel:${phone}">${nbsp(shop.phone)}</a>` : '',
  ].filter(Boolean);
  const social = [
    filled(shop.zalo) ? `<a href="${esc(shop.zalo)}" target="_blank" rel="noopener noreferrer">Zalo<span class="sr-only"> ${t.opensNewTab}</span></a>` : '',
    filled(shop.facebook) ? `<a href="${esc(shop.facebook)}" target="_blank" rel="noopener noreferrer">Facebook<span class="sr-only"> ${t.opensNewTab}</span></a>` : '',
  ].filter(Boolean);
  return `<footer class="site-footer">
  <div class="w foot">
    <div class="foot-brand">${wordmark(190, WORDMARK_FOOT)}<p>${esc(t.tagline)}</p></div>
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
  const url = page.notFound ? site.url : pageUrl(site.url, page.file);
  const og = site.url + site.ogImage;
  const entry = PAGES.find((p) => p.key === page.key);
  const alternates = page.notFound
    ? ''
    : LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${pageUrl(site.url, entry[l])}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${pageUrl(site.url, entry.vi)}">`;
  const r = rootOf(lang);
  const hours = page.key === 'home' || page.key === 'find' ? d.shop.hours.map((x) => ({ days: x.days, open: x.open, close: x.close })) : [];
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
${page.notFound ? `<base href="${esc(site.basePath)}">\n` : ''}<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="color-scheme" content="light dark">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
${page.notFound ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(url)}">\n${alternates}`}
<meta name="theme-color" content="${esc(site.themeColor)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:locale" content="${lang === 'vi' ? 'vi_VN' : 'en_GB'}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t.logoAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(og)}">
<link rel="icon" href="${r}favicon.svg" type="image/svg+xml">
<link rel="icon" href="${r}favicon-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="${r}apple-touch-icon.png">
<link rel="stylesheet" href="${asset(lang, 'main.css')}">
<script src="${asset(lang, 'site.js')}"></script>
${page.notFound ? '' : `<script type="application/ld+json">${safeJson(jsonLd(d, lang))}</script>\n`}${hours.length ? `<script type="application/json" id="hours-data">${safeJson(hours)}</script>\n` : ''}</head>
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


