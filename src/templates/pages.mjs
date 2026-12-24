// The four pages (each in Vietnamese and English) and the 404, after the mock-ups of the brand book (S1). A block whose
// facts are not in data/*.json yet is left out completely; where a whole page would otherwise be empty, one calm line
// says the shop will post it soon.
import { esc, href, asset, PAGES, filled, text, tx, formatPrice, phoneDigits, star, nbsp, keep, isLoafCat, addressText, SERVICES } from './lib.mjs';
import { SETS, STAMPS, GLASSES, drawnRight, sizes } from './art.mjs';
import { directions } from './layout.mjs';
import { S, BRAND } from './strings.mjs';

// ---------- pictures ----------
const attrs = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => ` ${k}="${v}"`).join('');
const srcset = (lang, name) => SETS[name].widths.map((w) => `${asset(lang, `hinh/${name}-${w}.webp`)} ${w}w`).join(', ');
/** A webp drawing in every width of art.mjs. */
function art(lang, name, alt, { size, cls, lazy = false }) {
  const { w, h, widths } = SETS[name];
  return `<img${attrs({ class: cls, src: asset(lang, `hinh/${name}-${widths[Math.floor(widths.length / 2)]}.webp`), srcset: srcset(lang, name), sizes: size, width: w, height: h })} alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''}>`;
}
/** The same with its night version: on a dark ground a linocut is another drawing, not another colour (files -nen-toi). */
const artNight = (lang, name, alt, o) => `<picture><source media="(prefers-color-scheme: dark)" srcset="${srcset(lang, `${name}-nen-toi`)}" sizes="${o.size}">${art(lang, name, alt, o)}</picture>`;
/** A small svg: logos, seals. */
const svg = (lang, file, w, h, alt = '', cls = '') => `<img${attrs({ class: cls, src: asset(lang, file), width: w, height: h })} alt="${esc(alt)}">`;
const glass = (lang, name) => `<picture><source media="(prefers-color-scheme: dark)" srcset="${asset(lang, `hinh/${name}-nen-toi.svg`)}"><img src="${asset(lang, `hinh/${name}.svg`)}" width="500" height="500" alt="" loading="lazy"></picture>`;

/** A row of stamps on tablets and computers, five small ones on a phone. The hidden one of the two asks for the same files. */
const ROW = sizes(137, '(min-width: 700px) calc(25vw - 34px), (min-width: 480px) 84px, calc(20vw - 14px)');
const FEAT = sizes(204, '(min-width: 700px) 210px, 138px');
const MENU = sizes(120, '(min-width: 700px) 120px, 92px');

// ---------- words of a dish ----------
const other = (lang) => (lang === 'en' ? 'vi' : 'en');
const langAttr = (l, lang) => (l !== lang ? ` lang="${l}"` : '');
const ext = (url, label, cls, lang) => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="sr-only"> ${S[lang].opensNewTab}</span></a>`;

/** A dish's name in the page's language (Vietnamese when the English is missing) and the other language's, or null. */
function names(it, lang) {
  const main = lang === 'en' && filled(it.en) ? { s: it.en, l: 'en' } : { s: it.vi, l: 'vi' };
  const o = other(lang);
  const sub = filled(it[o]) && it[o] !== main.s ? { s: it[o], l: o } : null;
  return { main, sub };
}
const subName = (sub) => (sub ? `<p class="alt" lang="${sub.l}">${esc(sub.s)}</p>` : '');

/** The one way to write a price: the đ smaller than the figures. */
function priceHtml(it, lang) {
  const p = formatPrice(it.price);
  if (!p) return '';
  const unit = text(it.unit, lang);
  return `<p class="price"><span class="amt">${p.replace('đ', '<i>đ</i>')}</span>${unit ? ` <small>${S[lang].perUnit} ${esc(unit)}</small>` : ''}</p>`;
}

/** What is in the loaf, as one line: "Thịt heo, gà nướng, chả, … sốt Hội An". A name without its English stays Vietnamese and says so. */
function ingredients(it, lang) {
  const parts = (it.ingredients || []).map((g, i) => {
    const en = lang === 'en' && filled(g.en);
    const s = en ? g.en : g.vi;
    const low = i === 0 || /^(Hoi An|Hội An)/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
    return lang === 'en' && !en ? `<span lang="vi">${esc(low)}</span>` : esc(low);
  });
  return parts.length ? `<p class="ing">${keep(parts.join(', '))}</p>` : '';
}

/** The stamp of a loaf; a loaf without artwork gets a plain stamp with its name on it. */
function stamp(it, lang, { size, small = false, lazy = false, tag = 'span' }) {
  const { main } = names(it, lang);
  if (!STAMPS[it.photo]) return `<${tag} class="tem trong"${langAttr(main.l, lang)}>${esc(main.s)}</${tag}>`;
  const img = art(lang, `tem-${it.photo}`, S[lang].photoOf(main.s), { size, cls: 'tem', lazy });
  if (!small) return img;
  // under 60 px a stamp is another drawing: one thing, no words
  return `<picture><source media="(max-width: 369px)" srcset="${srcset(lang, `tem-${it.photo}-nho`)}" sizes="calc(20vw - 14px)">${img}</picture>`;
}

// ---------- parts ----------
/**
 * Home: one loaf as its stamp. The first featured loaf has a dark panel with words, the seal to the right of the price;
 * of the others the stamp says it all, only the price is under it.
 */
function stampCard(it, lang, best) {
  const t = S[lang];
  const { main, sub } = names(it, lang);
  if (it !== best) {
    const drawn = !!STAMPS[it.photo];
    return `<li class="o" data-item>${drawn ? `<h3 class="sr-only"${langAttr(main.l, lang)}>${esc(main.s)}</h3>` : ''}${stamp(it, lang, { size: ROW, lazy: true, tag: 'h3' })}${priceHtml(it, lang)}</li>`;
  }
  const things = t.things((it.ingredients || []).length);
  const seal = it.badge ? text(it.badge, lang) : '';
  // the seal is drawn in two languages; other words than the drawn ones are set as text
  const drawnSeal = { 'Nên thử': 'logo/nen-thu.svg', 'Try this': 'logo/nen-thu-en.svg' }[seal];
  const badge = drawnSeal ? svg(lang, drawnSeal, 60, 60, seal, 'nen-thu') : seal ? `<span class="nen-thu chu-dau">${esc(seal)}</span>` : '';
  return `<li class="o feat" data-item>${stamp(it, lang, { size: FEAT })}<div class="loi"><h3${langAttr(main.l, lang)}>${esc(main.s)}</h3>${subName(sub)}${things ? `<p class="line">${things}</p>` : ''}<div class="gia-hang">${priceHtml(it, lang)}${badge}</div></div></li>`;
}
/** Phone only: all stamps in one row under the name, each with its price. A tap goes to the menu. */
const stampRow = (c, lang) => `<ul class="hang">${c.items.map((it) => `<li><a href="${href('menu', lang)}#${esc(c.id)}">${stamp(it, lang, { size: ROW, small: true })}${priceHtml(it, lang)}</a></li>`).join('')}</ul>`;

/** Menu: one row per loaf: stamp, name, what is in it, price, and on computers its bridge of eight spans with a picture in every span that is filled. */
function loafRow(it, lang, best) {
  const feat = it === best;
  const { main, sub } = names(it, lang);
  const o = { size: sizes(344, '344px'), lazy: true };
  let bridge = '';
  if (drawnRight(it)) {
    if (feat) bridge = art(lang, `cau-${it.photo}-nen-toi`, '', o);
    else if (SETS[`cau-${it.photo}`]) bridge = artNight(lang, `cau-${it.photo}`, '', o);
  }
  return `<li class="row${feat ? ' feat' : ''}" data-item>${stamp(it, lang, { size: MENU })}<div class="t"><h3${langAttr(main.l, lang)}>${esc(main.s)}</h3>${subName(sub)}${ingredients(it, lang)}${tx(it.desc, lang, 'p', 'ing')}</div>${bridge ? `<div class="cau8">${bridge}</div>` : ''}${priceHtml(it, lang)}</li>`;
}

/** A drink: its drawing, the name, the other name below, the price. */
function drink(it, lang) {
  const { main, sub } = names(it, lang);
  return `<li class="ly" data-item>${GLASSES.includes(it.photo) ? glass(lang, it.photo) : ''}<div><h3${langAttr(main.l, lang)}>${esc(main.s)}</h3>${subName(sub)}${tx(it.desc, lang, 'p', 'desc')}${priceHtml(it, lang)}</div></li>`;
}
const drinks = (c, lang) => `<ul class="drinks">${c.items.map((it) => drink(it, lang)).join('')}</ul>`;

const catName = (c, lang) => tx({ vi: c.vi, en: c.en }, lang);
function catTitle(c, lang, id) {
  const o = lang === 'en' ? c.vi : c.en;
  const main = text({ vi: c.vi, en: c.en }, lang);
  return `<h2 id="${id}">${catName(c, lang)}${filled(o) && o !== main ? ` <span class="alt-t" lang="${other(lang)}">· ${esc(o)}</span>` : ''}</h2>`;
}

/** How to pay, one whole sentence; no QR image, no bank detail, ever. */
const payment = (d, lang) => (d.known.payment ? tx(d.shop.payment, lang, 'p', 'pay') : '');
/** The services on one line: "Ăn tại chỗ · Mang đi · Giao hàng". */
function services(d, lang) {
  if (!d.known.services) return '';
  const list = SERVICES.filter((s) => d.shop.services.includes(s));
  return `<ul class="chips" aria-label="${S[lang].servicesLabel}">${list.map((s) => `<li>${S[lang].services[s]}</li>`).join('')}</ul>`;
}
/** The "open now / closed" line; filled in by site.js from the hours, hidden until then (and without hours). */
const hoursStatus = (lang) => `<p class="status" data-hours-status data-open-until="${S[lang].openUntil}" data-closed-opens="${S[lang].closedOpens}" hidden><span class="dot" aria-hidden="true"></span><span data-text></span></p>`;

const pageHead = (title, extra = '', cls = '') => `<div class="page-h field${cls}"><div class="w"><h1>${title}</h1>${extra}</div></div>`;

/** Hours, address and phone, large: what somebody on the way needs. Used on the home page and on "Tìm tiệm". */
function visitBlock(d, lang, { title = true } = {}) {
  const t = S[lang];
  const { known: k, shop } = d;
  const h = title ? 'h3' : 'h2'; // on "Tìm tiệm" the blocks stand directly under the title of the page
  const cards = [];
  if (k.hours) {
    const rows = shop.hours.map((r) => `<p class="big">${esc(r.open)} – ${esc(r.close)}</p><p>${esc(r[lang])}</p>`).join('');
    cards.push(`<div class="gio"><${h}>${t.hoursTitle}</${h}>${rows}${k.holidays ? `<p>${t.holidays}: ${tx(shop.holidays, lang)}</p>` : ''}</div>`);
  }
  if (k.maps) {
    const addr = addressText(shop, lang);
    cards.push(`<div class="noi"><${h}>${t.address}</${h}>${addr ? `<p class="addr">${keep(esc(addr))}</p>` : ''}${k.parking ? `<p>${t.parking}: ${tx(shop.parking, lang)}</p>` : ''}<div class="btns">${directions(d, lang, 'btn acc', t.mapsButton)}</div></div>`);
  }
  const links = [k.zalo ? ext(shop.zalo, t.zalo, 'btn line', lang) : '', k.facebook ? ext(shop.facebook, t.facebook, 'btn line', lang) : ''].join('');
  if (k.phone || links || k.ordering) {
    const phone = k.phone ? `<p class="big"><a href="tel:${phoneDigits(shop.phone)}">${nbsp(shop.phone)}</a></p>` : '';
    cards.push(`<div class="goi"><${h}>${k.phone ? t.call : t.contact}</${h}>${phone}${k.ordering ? tx(shop.ordering, lang, 'p', 'order') : ''}${links ? `<div class="btns">${links}</div>` : ''}</div>`);
  }
  const more = services(d, lang) + payment(d, lang);
  if (!cards.length && !more) return '';
  return `<section class="s visit"${title ? ' aria-labelledby="visit-title"' : ''}><div class="w">${title ? `<h2 id="visit-title">${t.visitTitle}</h2>` : ''}${cards.length ? `\n  <div class="info info-${cards.length}">${cards.join('')}</div>` : ''}${more ? `\n  <div class="more">${more}</div>` : ''}
</div></section>`;
}

// ---------- home ----------
function home(d, lang) {
  const t = S[lang];
  const k = d.known;
  const best = star(d.menu);
  const cats = d.menu.categories.filter((c) => c.items.length);
  const sheet = cats.find(isLoafCat);
  const cta = k.menu ? `<a class="btn acc" href="${href('menu', lang)}">${t.seeMenu}</a>` : `<a class="btn acc" href="${href('about', lang)}">${t.nav.about}</a>`;
  // the name is the lettering of the logo, never typed. On a phone the five stamps follow at once (order set in the css); the Vietnamese page has no English motto
  const hero = `<section class="hero field${sheet ? '' : ' khong-tem'}" aria-labelledby="hero-title"><div class="w hero-in">
  <div class="hero-text">
    <h1 id="hero-title">${svg(lang, 'logo/chu.svg', 508, 200, '', 'chu')}<span class="sr-only" lang="vi">${esc(d.site.name)}</span></h1>
    <p class="tagline"><span lang="en">${BRAND}</span> · ${esc(t.tagline)}${lang === 'en' ? `<span class="o" lang="vi">${esc(S.vi.tagline)}</span>` : ''}</p>
    ${sheet ? stampRow(sheet, lang) : ''}
    <div class="cta">${cta}${directions(d, lang, 'btn line')}</div>
    ${k.hours ? hoursStatus(lang) : ''}
  </div>
  ${sheet ? `<div class="sheet"><h2>${t.stampTitle}</h2><p class="sub">${t.stampSub}</p>
  <ul class="tems${sheet.items.includes(best) ? '' : ' deu'}">${[...sheet.items].sort((a, b) => (b === best) - (a === best)).map((it) => stampCard(it, lang, best)).join('')}</ul>
  <p class="sheet-foot"><a href="${href('menu', lang)}#${esc(sheet.id)}">${t.fullMenu}</a></p></div>` : ''}
</div></section>`;
  const rest = cats.filter((c) => c !== sheet).map((c) => {
    const id = `${esc(c.id)}-title`;
    return `<section class="s" aria-labelledby="${id}"><div class="w">${catTitle(c, lang, id)}
  ${drinks(c, lang)}</div></section>`;
  });
  return [hero, ...rest, visitBlock(d, lang)].filter(Boolean).join('\n');
}

// ---------- menu ----------
function menu(d, lang) {
  const t = S[lang];
  if (!d.known.menu) return `${pageHead(t.menuTitle)}<div class="w menu-soon"><div class="soon">${svg(lang, 'logo/bieu-tuong.svg', 72, 72)}<p>${t.menuSoon}</p></div></div>`;
  const best = star(d.menu);
  const cats = d.menu.categories.filter((c) => c.items.length);
  const note = tx(d.menu.note, lang, 'p', 'note');
  const side = cats.length > 1 ? `<nav class="side" aria-label="${t.menuGroups}">${cats.map((c) => `<a href="#${esc(c.id)}">${catName(c, lang)}</a>`).join('')}</nav>` : '';
  const body = cats.map((c) => {
    const id = `${esc(c.id)}-h`;
    let list = drinks(c, lang);
    if (isLoafCat(c)) {
      // the large bridge with the eight names comes first because it explains the small ones
      const legend = c.items.some(drawnRight) ? `<div class="cau-chu">${artNight(lang, lang === 'en' ? 'cau-tam-nhip-en' : 'cau-tam-nhip', t.bridgeAlt, { size: sizes(800, '800px'), lazy: true })}<p>${t.bridge}</p></div>\n` : '';
      list = `${legend}<ul class="rows">${c.items.map((it) => loafRow(it, lang, best)).join('')}</ul>`;
    }
    return `<section class="cat" id="${esc(c.id)}" aria-labelledby="${id}">${catTitle(c, lang, id)}
${list}</section>`;
  }).join('\n');
  const tax = d.menu.taxIncluded === true && cats.some((c) => c.items.some((i) => i.price)) ? `<p class="tax">${t.tax}</p>` : '';
  const after = payment(d, lang) + tax;
  return `${pageHead(t.menuTitle, `${note}${side}`)}<div class="w menu-l">${body}${after ? `\n<div class="after">${after}</div>` : ''}</div>`;
}

// ---------- about ----------
function about(d, lang) {
  const t = S[lang];
  const story = text(d.shop.story, lang), stamped = d.shop.stampsOnLoaves === true;
  const storyLang = lang === 'en' && !filled(d.shop.story?.en) ? ' lang="vi"' : '';
  const paras = story ? story.split(/\n\s*\n/).map((p) => `<p${storyLang}>${esc(p.trim())}</p>`).join('') : '';
  const loaves = `<picture><source media="(max-width: 699px)" srcset="${srcset(lang, 'nam-o-nho')}" sizes="calc(100vw - 40px)">${art(lang, 'nam-o', t.loavesAlt, { size: sizes(1120, 'calc(100vw - 80px)') })}</picture>`;
  return `${pageHead(t.aboutTitle, '', ' lien')}<div class="field nam-o"><div class="w">${loaves}</div></div>
<div class="w about"><h2>${t.stampTitle}<br>${t.stampSub}</h2>
  <div><p class="lead">${stamped ? t.why : t.whyDrawn}</p><p class="lead">${esc(t.aboutBody(d))}</p>${paras ? `<div class="story">${paras}</div>` : ''}</div>
  ${stamped ? `<ol class="viec">${t.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}</div>`;
}

// ---------- find us ----------
function find(d, lang) {
  const t = S[lang];
  const visit = visitBlock(d, lang, { title: false });
  if (!visit) return `${pageHead(t.findTitle)}<div class="w find-soon"><div class="soon">${svg(lang, 'logo/bieu-tuong.svg', 72, 72)}<p>${t.findSoon}</p></div></div>`;
  return `${pageHead(t.findTitle, d.known.hours ? hoursStatus(lang) : '')}${visit}`;
}

const RENDER = { home, menu, about, find };

/** Every page to build: { key, lang, file, title, description(d), render(d) }. */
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
  const { vi, en } = S;
  return `${pageHead(vi.notFoundTitle)}<div class="w nf">
  <p class="lead">${vi.notFoundBody}</p>
  <p lang="en">${en.notFoundTitle}. ${en.notFoundBody}</p>
  <div class="cta"><a class="btn acc" href="index.html">${vi.nav.home}</a><a class="btn line" href="thuc-don.html">${vi.seeMenu}</a><a class="btn line" href="en/index.html" lang="en">English</a></div>
</div>`;
}
