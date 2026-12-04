// The four pages (each in Vietnamese and English) and the 404, in the look of the shop's menu board: cream ground,
// brick-red roof eave, arch-topped cards, the House Special filled in brick red, gold prices. A block whose facts are
// not in data/*.json yet is left out completely; where a whole page would otherwise be empty, one calm line says the
// shop will post it soon.
import { esc, href, PAGES, filled, text, tx, formatPrice, phoneDigits, featured, nbsp, addressText, SERVICES } from './lib.mjs';
import { photo, mark, directions } from './layout.mjs';
import { ROOF } from './motifs.mjs';
import { S, BRAND } from './strings.mjs';

const other = (lang) => (lang === 'en' ? 'vi' : 'en');
const ext = (url, label, cls, lang) => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="sr-only"> ${S[lang].opensNewTab}</span></a>`;

/** A dish's name in the page's language (Vietnamese when the English is missing) and the other language's, or null. */
function names(it, lang) {
  const main = lang === 'en' && filled(it.en) ? { s: it.en, l: 'en' } : { s: it.vi, l: 'vi' };
  const o = other(lang);
  const sub = filled(it[o]) && it[o] !== main.s ? { s: it[o], l: o } : null;
  return { main, sub };
}
const langAttr = (l, lang) => (l !== lang ? ` lang="${l}"` : '');

function priceHtml(it, lang, cls = 'price') {
  const p = formatPrice(it.price);
  if (!p) return '';
  const unit = text(it.unit, lang);
  return `<p class="${cls}"><span class="amt">${p}</span>${unit ? ` <small>${S[lang].perUnit} ${esc(unit)}</small>` : ''}</p>`;
}

/** "Nên thử · Must try": the page's language first, the other after the dot (the board shows both). */
function badge(it, lang) {
  const a = text(it.badge, lang);
  if (!a) return '';
  const b = it.badge && filled(it.badge[other(lang)]) && it.badge[other(lang)] !== a ? it.badge[other(lang)] : '';
  return `<p class="badge"><span${langAttr(it.badge && filled(it.badge[lang]) ? lang : 'vi', lang)}>${esc(a)}</span>${b ? ` · <span lang="${other(lang)}">${esc(b)}</span>` : ''}</p>`;
}

/** The ingredient rows as on the board: Vietnamese name left, English right, the main ones bold in the accent colour. */
function ingredients(it, lang) {
  if (!Array.isArray(it.ingredients) || !it.ingredients.length) return '';
  const o = other(lang);
  const rows = it.ingredients.map((g) => {
    const a = lang === 'en' && filled(g.en) ? { s: g.en, l: 'en' } : { s: g.vi, l: 'vi' };
    const b = filled(g[o]) ? { s: g[o], l: o } : null;
    return `<li${g.main ? ' class="main"' : ''}><span${langAttr(a.l, lang)}>${esc(a.s)}</span>${b && b.s !== a.s ? `<span class="o" lang="${b.l}">${esc(b.s)}</span>` : ''}</li>`;
  });
  return `<ul class="ing" aria-label="${S[lang].ingredients}">${rows.join('')}</ul>`;
}
/** The main ingredients on one line (the compact home card). */
function mainLine(it, lang) {
  const m = (it.ingredients || []).filter((g) => g.main).map((g) => (lang === 'en' && filled(g.en) ? g.en : g.vi));
  return m.length ? `<p class="mainline">${esc(m.join(' · '))}</p>` : '';
}

/** One arch-topped card. full: with the ingredient rows (menu page); otherwise the main ingredients on a line. */
function dishCard(it, cat, lang, { full, level = 'h3', eager = false }) {
  const t = S[lang];
  const { main, sub } = names(it, lang);
  const feat = it.featured === true;
  const ph = it.photo ? `<div class="frame">${photo(lang, it.photo, t.photoOf(main.s), { lazy: !eager })}</div>` : '';
  const label = filled(cat.label) ? `<span class="lbl" lang="vi">${esc(cat.label)}</span> ` : '';
  return `<li class="dish${feat ? ' feat' : ''}" data-item>${ph}${badge(it, lang)}<${level} class="dn">${label}<span class="nm"${langAttr(main.l, lang)}>${esc(main.s)}</span></${level}>${sub ? `<p class="alt" lang="${sub.l}">${esc(sub.s)}</p>` : ''}${tx(it.desc, lang, 'p', 'desc')}${full ? ingredients(it, lang) : mainLine(it, lang)}${priceHtml(it, lang)}</li>`;
}

/** A drink (or any dish without photo or ingredients): name, the other name below, a dotted leader, the price. */
function rowItem(it, lang) {
  const { main, sub } = names(it, lang);
  const p = formatPrice(it.price);
  const unit = text(it.unit, lang);
  return `<li class="drink" data-item><span class="dn"><b${langAttr(main.l, lang)}>${esc(main.s)}</b>${sub ? `<i lang="${sub.l}">${esc(sub.s)}</i>` : ''}${tx(it.desc, lang, 'span', 'desc')}</span>${p ? `<span class="dots" aria-hidden="true"></span><span class="price"><span class="amt">${p}</span>${unit ? ` <small>${S[lang].perUnit} ${esc(unit)}</small>` : ''}</span>` : ''}</li>`;
}

const isCardCat = (c) => c.items.some((i) => i.photo || (Array.isArray(i.ingredients) && i.ingredients.length));
const catName = (c, lang) => tx({ vi: c.vi, en: c.en }, lang);
function catTitle(c, lang, level, id) {
  const o = lang === 'en' ? c.vi : c.en;
  const main = text({ vi: c.vi, en: c.en }, lang);
  return `<${level} id="${id}">${catName(c, lang)}${filled(o) && o !== main ? ` <span class="alt-t" lang="${other(lang)}">· ${esc(o)}</span>` : ''}</${level}>`;
}

/** The payment line ("Thanh toán tại quầy bằng mã QR ngân hàng."); no QR image, no bank detail, ever. */
const payment = (d, lang, cls = 'pay') => (d.known.payment ? `<p class="${cls}"><b>${S[lang].payTitle}:</b> ${tx(d.shop.payment, lang)}</p>` : '');

/** The services as small chips. */
function services(d, lang) {
  if (!d.known.services) return '';
  const list = SERVICES.filter((s) => d.shop.services.includes(s));
  return `<ul class="chips" aria-label="${S[lang].servicesLabel}">${list.map((s) => `<li>${S[lang].services[s]}</li>`).join('')}</ul>`;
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
const ordering = (d, lang, cls = 'order') => (d.known.ordering ? tx(d.shop.ordering, lang, 'p', cls) : '');
const mapsName = (d, lang) => (filled(d.shop.mapsName) ? `<p class="muted">${S[lang].onMaps} <span lang="vi">${esc(d.shop.mapsName)}</span></p>` : '');

/** The page title band: the roof eave over a serif title. */
const pageHead = (title, extra = '') => `<div class="page-h">${ROOF}<div class="w"><h1>${title}</h1>${extra}</div></div>`;

// ---------- home ----------
function home(d, lang) {
  const t = S[lang];
  const k = d.known;
  const star = featured(d.menu)[0];
  const cta = k.menu ? `<a class="btn acc" href="${href('menu', lang)}">${t.seeMenu}</a>` : `<a class="btn acc" href="${href('about', lang)}">${t.nav.about}</a>`;
  let side;
  if (star && star.photo) {
    const { main } = names(star, lang);
    side = `<figure class="hero-star"><div class="frame big">${photo(lang, star.photo, t.photoOf(main.s), { lazy: false })}</div>${badge(star, lang)}<figcaption><span class="lbl" lang="vi">${esc(d.menu.categories.find((c) => c.items.includes(star))?.label || '')}</span> <span class="nm"${langAttr(main.l, lang)}>${esc(main.s)}</span>${formatPrice(star.price) ? ` <span class="amt">${formatPrice(star.price)}</span>` : ''}</figcaption></figure>`;
  } else side = `<div class="hero-mark">${mark(200, 'mk big')}</div>`;
  const taglines = [t.tagline, S[other(lang)].tagline];
  const hero = `<section class="hero" aria-labelledby="hero-title">${ROOF}<div class="w hero-in">
  <div class="hero-text">
    <h1 id="hero-title"><span class="h-en" lang="en">${BRAND}</span><span class="dia" aria-hidden="true"></span><span class="h-vi" lang="vi">${esc(d.site.name)}</span></h1>
    <p class="tagline">${esc(taglines[0])}<span aria-hidden="true"> · </span><span class="o" lang="${other(lang)}">${esc(taglines[1])}</span></p>
    ${services(d, lang)}
    <div class="cta">${cta}${directions(d, lang, 'btn line')}</div>
    ${k.hours ? hoursStatus(lang) : ''}
  </div>
  ${side}
</div></section>`;

  const cats = d.menu.categories.filter((c) => c.items.length);
  const blocks = cats.map((c, i) => {
    const id = `${esc(c.id)}-title`;
    if (isCardCat(c)) {
      return `<section class="s band" aria-labelledby="${id}"><div class="w">
  <div class="sec-h">${catTitle(c, lang, 'h2', id)}${i === 0 ? `<p class="sub">${t.breadSub}</p>` : ''}</div>
  <ul class="cards">${c.items.map((it) => dishCard(it, c, lang, { full: false })).join('')}</ul>
  <p class="more"><a href="${href('menu', lang)}#${esc(c.id)}">${t.fullMenu}</a></p>
</div></section>`;
    }
    return `<section class="s" aria-labelledby="${id}"><div class="w"><div class="panel">
  ${catTitle(c, lang, 'h2', id)}
  <ul class="drinks">${c.items.map((it) => rowItem(it, lang)).join('')}</ul>
</div></div></section>`;
  });

  const cards = [];
  if (k.hours) cards.push(`<div class="card"><h3>${t.hoursTitle}</h3>${hoursTable(d.shop, lang)}</div>`);
  if (k.address) {
    cards.push(`<div class="card"><h3>${t.address}</h3><p class="addr">${esc(addressText(d.shop, lang))}</p>${mapsName(d, lang)}${k.parking ? `<p class="muted">${t.parking}: ${tx(d.shop.parking, lang)}</p>` : ''}<div class="btns">${directions(d, lang, 'btn acc', t.mapsButton)}</div></div>`);
  }
  const contacts = contactButtons(d.shop, lang);
  if (contacts.length) cards.push(`<div class="card"><h3>${t.contactTitle}</h3><div class="btns">${contacts.join('')}</div>${ordering(d, lang)}</div>`);
  const pay = payment(d, lang);
  const visit = cards.length || pay
    ? `<section class="s visit" aria-labelledby="visit-title"><div class="w">
  <h2 id="visit-title">${t.visitTitle}</h2>
  ${pay}
  ${cards.length ? `<div class="info info-${cards.length}">${cards.join('')}</div>` : ''}
</div></section>`
    : '';

  const values = `<section class="s vals-s" aria-label="${esc(t.v1[0])}"><div class="w"><ul class="vals vals-2">
  <li class="card">${mark(48)}<h2>${t.v1[0]}</h2><p>${t.v1[1]}</p></li>
  <li class="card">${mark(48)}<h2>${t.v2[0]}</h2><p>${t.v2[1]}</p></li>
</ul></div></section>`;
  return [hero, ...blocks, visit, k.menu ? '' : values].filter(Boolean).join('\n');
}

// ---------- menu ----------
function menu(d, lang) {
  const t = S[lang];
  const note = d.known.menu ? tx(d.menu.note, lang, 'p', 'sub note') : '';
  if (!d.known.menu) {
    return `${pageHead(t.menuTitle)}<div class="w menu-soon"><div class="soon">${mark(72)}<p>${t.menuSoon}</p></div></div>`;
  }
  const cats = d.menu.categories.filter((c) => c.items.length);
  const side = cats.length > 1 ? `<nav class="side" aria-label="${t.menuGroups}">${cats.map((c) => `<a href="#${esc(c.id)}">${catName(c, lang)}</a>`).join('')}</nav>` : '';
  const body = cats
    .map((c) => {
      const id = `${esc(c.id)}-h`;
      if (isCardCat(c)) {
        return `<section class="cat" id="${esc(c.id)}" aria-labelledby="${id}">${catTitle(c, lang, 'h2', id)}
<ul class="cards full">${c.items.map((it, i) => dishCard(it, c, lang, { full: true, eager: i < 2 })).join('')}</ul></section>`;
      }
      return `<section class="cat" id="${esc(c.id)}" aria-labelledby="${id}"><div class="panel">${catTitle(c, lang, 'h2', id)}
<ul class="drinks">${c.items.map((it) => rowItem(it, lang)).join('')}</ul>${payment(d, lang, 'pay in-panel')}</div></section>`;
    })
    .join('\n');
  const lastIsPanel = cats.length && !isCardCat(cats[cats.length - 1]);
  return `${pageHead(t.menuTitle, `${note}${side}`)}<div class="w menu-l">${body}${lastIsPanel ? '' : payment(d, lang)}</div>`;
}

// ---------- about ----------
function about(d, lang) {
  const t = S[lang];
  const story = text(d.shop.story, lang);
  const storyLang = lang === 'en' && !filled(d.shop.story?.en) ? ' lang="vi"' : '';
  const paras = story ? story.split(/\n\s*\n/).map((p) => `<p${storyLang}>${esc(p.trim())}</p>`).join('') : '';
  const star = featured(d.menu)[0];
  const pic = star && star.photo ? `<div class="frame big">${photo(lang, star.photo, t.photoOf(names(star, lang).main.s), { lazy: false })}</div>` : mark(200, 'mk big');
  const cards = [
    `<li class="card">${mark(48)}<h2>${t.v1[0]}</h2><p>${t.v1[1]}</p></li>`,
    `<li class="card">${mark(48)}<h2>${t.v2[0]}</h2><p>${t.v2[1]}</p></li>`,
  ];
  if (d.known.ordering) cards.push(`<li class="card">${mark(48)}<h2>${S[lang].services.delivery}</h2>${tx(d.shop.ordering, lang, 'p')}</li>`);
  return `${pageHead(t.aboutTitle)}<div class="w about">
  <div class="about-art">${pic}</div>
  <div><p class="lead">${t.aboutBody}</p>${paras ? `<div class="story">${paras}</div>` : ''}${services(d, lang)}${payment(d, lang)}</div>
</div>
<div class="w"><ul class="vals vals-${cards.length}">${cards.join('')}</ul></div>`;
}

// ---------- find us ----------
function find(d, lang) {
  const t = S[lang];
  const k = d.known;
  const rows = [];
  if (k.address) rows.push(`<div><dt>${t.address}</dt><dd><span class="addr">${esc(addressText(d.shop, lang))}</span>${mapsName(d, lang)}</dd></div>`);
  if (k.hours) rows.push(`<div><dt>${t.hoursTitle}</dt><dd>${hoursTable(d.shop, lang)}</dd></div>`);
  if (k.phone) rows.push(`<div><dt>${t.phone}</dt><dd><a href="tel:${phoneDigits(d.shop.phone)}">${nbsp(d.shop.phone)}</a>${ordering(d, lang)}</dd></div>`);
  if (k.parking) rows.push(`<div><dt>${t.parking}</dt><dd>${tx(d.shop.parking, lang)}</dd></div>`);
  const buttons = [directions(d, lang, 'btn acc', t.mapsButton), ...contactButtons(d.shop, lang)].filter(Boolean);
  const sign = `<div class="sign" aria-hidden="true">${ROOF}<div class="sign-board"><span class="h-en">${BRAND}</span><span class="h-vi">${esc(d.site.name)}</span><span class="sign-tag">${esc(t.tagline)}</span></div></div>`;
  const head = pageHead(t.findTitle);
  if (!rows.length && !buttons.length) return `${head}<div class="w find find-soon"><div class="soon">${mark(72)}<p>${t.findSoon}</p></div>${sign}</div>`;
  return `${head}<div class="w find">
  <div class="card">${k.hours ? hoursStatus(lang) : ''}${rows.length ? `<dl>${rows.join('')}</dl>` : ''}${services(d, lang)}${buttons.length ? `<div class="btns">${buttons.join('')}</div>` : ''}</div>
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
    title: p.key === 'home' ? `Bánh Mì Hội An · ${BRAND} · ${S[lang].tagline}` : `${S[lang].nav[p.key]} · Bánh Mì Hội An`,
    description: S[lang].descriptions[p.key],
    render: (d) => RENDER[p.key](d, lang),
  })),
);

/** 404: Vietnamese with an English line, links that work from any depth thanks to <base>. */
export function notFound() {
  const vi = S.vi;
  const en = S.en;
  return `${ROOF}<div class="w nf">
  ${mark(120, 'mk big')}
  <h1>${vi.notFoundTitle}</h1>
  <p>${vi.notFoundBody}</p>
  <p lang="en">${en.notFoundTitle}. ${en.notFoundBody}</p>
  <div class="cta"><a class="btn acc" href="index.html">${vi.nav.home}</a><a class="btn line" href="thuc-don.html">${vi.seeMenu}</a><a class="btn line" href="en/index.html" lang="en">English</a></div>
</div>`;
}
