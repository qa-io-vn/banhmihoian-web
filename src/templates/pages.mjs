// The four pages (each in Vietnamese and English) and the 404. A block whose facts are not in data/*.json yet is left
// out completely; where a whole page would otherwise be empty, one calm line says the shop will post it soon.
import { esc, href, asset, PAGES, filled, text, tx, formatPrice, phoneDigits, featured, nbsp } from './lib.mjs';
import { art, directions } from './layout.mjs';
import { S } from './strings.mjs';

const ext = (url, label, cls, lang) => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="sr-only"> ${S[lang].opensNewTab}</span></a>`;

/** The dish's names: the page's language first, the other one below it (marked with its own lang). */
function dishNames(it, lang) {
  const other = lang === 'en' ? 'vi' : 'en';
  const main = lang === 'en' && filled(it.en) ? { s: it.en, l: 'en' } : { s: it.vi, l: 'vi' };
  const sub = filled(it[other]) && it[other] !== main.s ? { s: it[other], l: other } : null;
  return `<b${main.l !== lang ? ` lang="${main.l}"` : ''}>${esc(main.s)}</b>${sub ? `<i lang="${sub.l}">${esc(sub.s)}</i>` : ''}`;
}
const dishArt = (it, lang, size) => art(lang, `mon-${it.art || 'banh-mi'}.svg`, size, size, { lazy: true });
function priceHtml(it, lang) {
  const p = formatPrice(it.price);
  if (!p) return '';
  const unit = text(it.unit, lang);
  return `<span class="price">${p}${unit ? ` <small>${S[lang].perUnit} ${esc(unit)}</small>` : ''}</span>`;
}

/** The opening-hours table (only called when the shop has given its hours). */
function hoursTable(shop, lang) {
  const rows = shop.hours.map((r) => `<tr><th scope="row">${esc(r[lang])}</th><td>${esc(r.open)} – ${esc(r.close)}</td></tr>`);
  const hol = text(shop.holidays, lang);
  if (hol) rows.push(`<tr><th scope="row">${S[lang].holidays}</th><td>${tx(shop.holidays, lang)}</td></tr>`);
  return `<table class="hours"><tbody>${rows.join('')}</tbody></table>`;
}
/** The "open now / closed" line; filled in by site.js from the hours, hidden until then (and without hours). */
const hoursStatus = (lang) => `<p class="status" data-hours-status data-open-until="${S[lang].openUntil}" data-closed-opens="${S[lang].closedOpens}" hidden><span class="dot" aria-hidden="true"></span><span data-text></span></p>`;

/** Call, Zalo, Facebook buttons: one per contact the shop has given. */
function contactButtons(shop, lang, cls = 'btn line') {
  const t = S[lang];
  const phone = phoneDigits(shop.phone);
  return [
    phone ? `<a class="${cls}" href="tel:${phone}">${nbsp(`${t.call}: ${shop.phone}`)}</a>` : '',
    filled(shop.zalo) ? ext(shop.zalo, t.zalo, cls, lang) : '',
    filled(shop.facebook) ? ext(shop.facebook, t.facebook, cls, lang) : '',
  ].filter(Boolean);
}

// ---------- home ----------
function home(d, lang) {
  const t = S[lang];
  const k = d.known;
  const cta = k.menu ? `<a class="btn inv" href="${href('menu', lang)}">${t.seeMenu}</a>` : `<a class="btn inv" href="${href('about', lang)}">${t.nav.about}</a>`;
  const hero = `<section class="hero" aria-labelledby="hero-title"><div class="w">
  <div class="hero-text">
    <p class="kick">${t.kicker}</p>
    <h1 id="hero-title">${t.tagline}</h1>
    <p class="lead">${t.heroBody}</p>
    <div class="cta">${cta}${directions(d, lang, 'btn line')}</div>
    ${k.hours ? hoursStatus(lang) : ''}
  </div>
  <div class="art">${art(lang, 'dau-hieu.svg', 360, 360, { alt: t.logoAlt })}</div>
</div></section>`;

  const sig = k.featured
    ? `<section class="s" aria-labelledby="sig-title"><div class="w">
  <h2 id="sig-title">${t.sigTitle}</h2><p class="sub">${t.sigSub}</p>
  <ul class="sig">${featured(d.menu).map((it) => `<li class="dish">${dishArt(it, lang, 112)}<div>${dishNames(it, lang)}${tx(it.desc, lang, 'p')}${priceHtml(it, lang)}</div></li>`).join('')}</ul>
  ${tx(d.menu.note, lang, 'p', 'note')}
</div></section>`
    : '';

  const way = `<section class="s how" aria-labelledby="way-title"><div class="w">
  <div>
    <h2 id="way-title" class="mb">${t.wayTitle}</h2>
    <ul class="facts">
      <li>${art(lang, 'mon-o-banh.svg', 56, 56, { lazy: true })}<span>${t.v1[0]}<small>${t.v1[1]}</small></span></li>
      <li>${art(lang, 'mon-banh-mi.svg', 56, 56, { lazy: true })}<span>${t.v3[0]}<small>${t.v3[1]}</small></span></li>
    </ul>
  </div>
  <div class="stampbox">${art(lang, 'con-dau.svg', 220, 220, { alt: t.stampAlt, lazy: true })}${k.ordering ? `<p class="order"><b>${t.howToOrder}</b>${tx(d.shop.ordering, lang)}</p>` : ''}</div>
</div></section>`;

  const cards = [];
  if (k.hours) cards.push(`<div class="card"><h3>${t.hoursTitle}</h3>${hoursTable(d.shop, lang)}</div>`);
  if (k.address) {
    cards.push(`<div class="card"><h3>${t.address}</h3><p class="addr">${esc(d.shop.address)}</p>${k.parking ? `<p class="muted">${t.parking}: ${tx(d.shop.parking, lang)}</p>` : ''}<div class="btns">${directions(d, lang, 'btn inv', t.mapsButton)}</div></div>`);
  }
  const contacts = contactButtons(d.shop, lang);
  if (contacts.length) cards.push(`<div class="card"><h3>${t.contactTitle}</h3><div class="btns">${contacts.join('')}</div></div>`);
  const visit = cards.length
    ? `<section class="s" aria-labelledby="visit-title"><div class="w">
  <h2 id="visit-title">${t.visitTitle}</h2>
  <div class="info info-${cards.length}">${cards.join('')}</div>
</div></section>`
    : '';
  return [hero, sig, way, visit].filter(Boolean).join('\n');
}

// ---------- menu ----------
function menu(d, lang) {
  const t = S[lang];
  const note = text(d.menu.note, lang);
  const head = `<div class="w page-h"><h1>${t.menuTitle}</h1>${d.known.menu && note ? tx(d.menu.note, lang, 'p', 'sub note') : ''}</div>`;
  if (!d.known.menu) {
    return `${head}<div class="w menu-soon"><div class="soon">${art(lang, 'mon-o-banh.svg', 96, 96)}<p>${t.menuSoon}</p></div><div class="paper">${art(lang, 'con-dau.svg', 220, 220, { alt: t.stampAlt })}</div></div>`;
  }
  const cats = d.menu.categories.filter((c) => c.items.length);
  const side = cats.length > 1 ? `<nav class="side" aria-label="${t.menuGroups}">${cats.map((c) => `<a href="#${esc(c.id)}">${tx({ vi: c.vi, en: c.en }, lang)}</a>`).join('')}</nav>` : '';
  const body = cats
    .map((c) => {
      const other = lang === 'en' ? c.vi : c.en;
      return `<section class="cat" id="${esc(c.id)}" aria-labelledby="${esc(c.id)}-h"><h2 id="${esc(c.id)}-h">${tx({ vi: c.vi, en: c.en }, lang)}${filled(other) && other !== text({ vi: c.vi, en: c.en }, lang) ? ` <i lang="${lang === 'en' ? 'vi' : 'en'}">${esc(other)}</i>` : ''}</h2>
<ul class="rows">${c.items.map((it) => `<li class="row" data-item>${dishArt(it, lang, 68)}<div>${dishNames(it, lang)}${tx(it.desc, lang, 'p')}</div>${priceHtml(it, lang)}</li>`).join('')}</ul></section>`;
    })
    .join('\n');
  return `${head}<div class="w menu-l${side ? '' : ' one'}">${side}<div class="cats">${body}</div></div>`;
}

// ---------- about ----------
function about(d, lang) {
  const t = S[lang];
  const story = text(d.shop.story, lang);
  const storyLang = lang === 'en' && !filled(d.shop.story?.en) ? ' lang="vi"' : '';
  const paras = story ? story.split(/\n\s*\n/).map((p) => `<p${storyLang}>${esc(p.trim())}</p>`).join('') : '';
  const cards = [
    `<li class="card">${art(lang, 'mon-o-banh.svg', 80, 80, { lazy: true })}<h2>${t.v1[0]}</h2><p>${t.v1[1]}</p></li>`,
    `<li class="card">${art(lang, 'mon-banh-mi.svg', 80, 80, { lazy: true })}<h2>${t.v3[0]}</h2><p>${t.v3[1]}</p></li>`,
  ];
  if (d.known.ordering) cards.push(`<li class="card">${art(lang, 'mon-nuoc.svg', 80, 80, { lazy: true })}<h2>${t.howToOrder}</h2>${tx(d.shop.ordering, lang, 'p')}</li>`);
  return `<div class="w about">
  <div class="about-art"><picture><source srcset="${asset(lang, 'art/logo-dung-nen-toi.svg')}" media="(prefers-color-scheme: dark)">${art(lang, 'logo-dung.svg', 300, 350, { alt: d.site.name })}</picture></div>
  <div><h1>${t.aboutTitle}</h1><p class="lead">${t.aboutBody}</p>${paras ? `<div class="story">${paras}</div>` : ''}</div>
</div>
<div class="w"><ul class="vals vals-${cards.length}">${cards.join('')}</ul></div>`;
}

// ---------- find us ----------
function find(d, lang) {
  const t = S[lang];
  const k = d.known;
  const rows = [];
  if (k.address) rows.push(`<div><dt>${t.address}</dt><dd>${esc(d.shop.address)}</dd></div>`);
  if (k.hours) rows.push(`<div><dt>${t.hoursTitle}</dt><dd>${hoursTable(d.shop, lang)}</dd></div>`);
  if (k.phone) rows.push(`<div><dt>${t.phone}</dt><dd><a href="tel:${phoneDigits(d.shop.phone)}">${nbsp(d.shop.phone)}</a></dd></div>`);
  if (k.parking) rows.push(`<div><dt>${t.parking}</dt><dd>${tx(d.shop.parking, lang)}</dd></div>`);
  const buttons = [directions(d, lang, 'btn inv', t.mapsButton), ...contactButtons(d.shop, lang)].filter(Boolean);
  const sign = `<div class="sign">${art(lang, 'bien-hieu.svg', 480, 220, { alt: d.site.name, lazy: false })}</div>`;
  const head = `<div class="w page-h"><h1>${t.findTitle}</h1></div>`;
  if (!rows.length && !buttons.length) return `${head}<div class="w find find-soon"><div class="soon">${art(lang, 'dau-hieu.svg', 96, 96)}<p>${t.findSoon}</p></div>${sign}</div>`;
  return `${head}<div class="w find">
  <div class="card">${k.hours ? hoursStatus(lang) : ''}${rows.length ? `<dl>${rows.join('')}</dl>` : ''}${buttons.length ? `<div class="btns">${buttons.join('')}</div>` : ''}</div>
  ${sign}
</div>`;
}

const RENDER = { home, menu, about, find };

/** Every page to build: { key, lang, file, title, description, render }. */
export const PAGE_LIST = PAGES.flatMap((p) =>
  ['vi', 'en'].map((lang) => ({
    key: p.key,
    lang,
    file: p[lang],
    title: p.key === 'home' ? `Bánh mì Hội An · ${S[lang].kicker}` : `${S[lang].nav[p.key]} · Bánh mì Hội An`,
    description: S[lang].descriptions[p.key],
    render: (d) => RENDER[p.key](d, lang),
  })),
);

/** 404: Vietnamese with an English line, links that work from any depth thanks to <base>. */
export function notFound() {
  const vi = S.vi;
  const en = S.en;
  return `<div class="w nf">
  ${art('vi', 'dau-hieu.svg', 160, 160)}
  <h1>${vi.notFoundTitle}</h1>
  <p>${vi.notFoundBody}</p>
  <p lang="en">${en.notFoundTitle}. ${en.notFoundBody}</p>
  <div class="cta"><a class="btn inv" href="index.html">${vi.nav.home}</a><a class="btn line" href="thuc-don.html">${vi.seeMenu}</a><a class="btn line" href="en/index.html" lang="en">English</a></div>
</div>`;
}


