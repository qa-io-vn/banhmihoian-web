// Home: Pan, the little owner, in front of a stamp that turns over: Việt Nam on one side, Ecopark on the other (src/css/pan.css,
// src/js/pan.js). The maps, Pan and the three signs are pictures (src/hinh/pan/); every word is real text on top of them, so it can
// be read aloud, translated and enlarged. Places are in the units of the maps (1000 = the side of the map); the numbers of
// CARD stand in pan.css too (--x, --y, --k).
import { esc, asset } from './lib.mjs';
import { sizes } from './art.mjs';
import { S, SHOPS } from './strings.mjs';

const OWN = 'banhmi';
const pic = (lang, file) => asset(lang, `hinh/pan/${file}`);
const vi = (lang) => (lang === 'en' ? ' lang="vi"' : '');

/** A drop-shaped pin. Its tip is the 0,0 of the drawing (the place on the map); its round head of radius r sits at HEAD. */
const HEAD = { vn: [0, -104], xoday: [0, -112], oola: [96, -58], banhmi: [36, -106] };
function pin(lang, place, shop) {
  const own = shop === OWN;
  const [dx, dy] = HEAD[place];
  const r = place === 'vn' ? 60 : own ? 64 : 54;
  const half = Math.acos(r / Math.hypot(dx, dy)); // the two straight sides touch the head at this angle from the line to the tip
  const toTip = Math.atan2(-dy, -dx);
  const at = (side) => [dx + r * Math.cos(toTip + side * half), dy + r * Math.sin(toTip + side * half)].map(Math.round).join(' ');
  return `<span class="pan-ghim g-${place}${own ? ' minh' : ''}"><svg viewBox="-180 -180 360 360" aria-hidden="true" focusable="false"><ellipse rx="${Math.round(r * 0.36)}" ry="${Math.round(r * 0.15)}"/><path d="M0 0L${at(1)}A${r} ${r} 0 1 1 ${at(-1)}Z"/></svg><img class="l-${shop}" src="${pic(lang, `logo-${shop}.webp`)}" alt="" width="132" height="132" loading="lazy" decoding="async"></span>`;
}

/** The dotted line from Pan's finger to the place, in tenths of the card's em. map: where the 0,0 of the map lies on the card (frame included) and its scale; from: the finger; to: the place; bend: the point that the curve leans to. */
export const CARD = {
  wide: { w: 700, h: 500, vn: { map: [77, 23, 0.452], from: [155.2, 233.3], to: [444, 192], bend: [161.2, 151.5] }, ep: { map: [196, 11, 0.455], from: [211, 310.2], to: [362, 674], bend: [285, 300] } },
  narrow: { w: 350, h: 498, vn: { map: [13, 20, 0.312], from: [134.9, 366.6], to: [444, 192], bend: [16.9, 203.3] }, ep: { map: [13, 20, 0.312], from: [134.9, 366.6], to: [362, 674], bend: [92, 300] } },
};
function curve(card, side) {
  const { map: [x, y, k], from: f, to, bend } = CARD[card][side];
  const t = [x + to[0] * k, y + to[1] * k];
  // only the part between a and b is drawn: it starts just off the finger and ends just short of the place
  const d = Math.hypot(t[0] - f[0], t[1] - f[1]);
  const a = Math.min(0.3, 12 / d);
  const b = 1 - Math.min(0.3, 9 / d);
  const at = (s) => [0, 1].map((i) => (1 - s) ** 2 * f[i] + 2 * s * (1 - s) * bend[i] + s * s * t[i]);
  const q = [0, 1].map((i) => (1 - a) * (1 - b) * f[i] + (a * (1 - b) + b * (1 - a)) * bend[i] + a * b * t[i]);
  const [p0, p1, p2] = [at(a), q, at(b)].map((p) => p.map((n) => n.toFixed(1)).join(' '));
  return `M${p0}Q${p1} ${p2}`;
}
const line = (card) => `<svg class="pan-net ${card}" viewBox="0 0 ${CARD[card].w} ${CARD[card].h}" aria-hidden="true" focusable="false">${['vn', 'ep'].map((side) => {
  const d = curve(card, side);
  const id = `pan-${card}-${side}`; // the mask uncovers the dots one after the other
  return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-50" y="0" width="${CARD[card].w}" height="${CARD[card].h}"><path d="${d}" pathLength="1"/></mask><g class="n-${side}" mask="url(#${id})"><path d="${d}"/></g>`;
}).join('')}</svg>`;

/** Pan in one of two poses. The second one (.p-phai) has no box on a phone, so a phone never asks for it. */
const SIZES = sizes(355, '(min-width: 768px) min(372px, 43.8vw - 35px), (min-width: 480px) 228px, 190px');
const pan = (lang, pose, alt) => `<img class="p-${pose}" src="${pic(lang, `pan-${pose}-380.webp`)}" srcset="${[380, 570, 760].map((w) => `${pic(lang, `pan-${pose}-${w}.webp`)} ${w}w`).join(', ')}" sizes="${SIZES}" alt="${esc(alt)}" width="940" height="960" loading="lazy" decoding="async">`;

/** The paper of one side: a sheet a little larger than the card (which cuts it), and the holes of its edge, four dotted lines from corner to corner (.pan-rang in pan.css). */
const SHEET = '<rect x="-1%" y="-1%" width="102%" height="102%"';
const paper = (name) => `<svg class="pan-rang" aria-hidden="true" focusable="false"><mask id="rang-${name}">${SHEET}/><line x2="100%"/><line x1="100%" x2="100%" y2="100%"/><line x1="100%" y1="100%" y2="100%"/><line y1="100%"/></mask>${SHEET} mask="url(#rang-${name})"/></svg>`;

/** One side of the stamp: the paper, the map, what stands on it, and the legend [[key of the colour, words]]. */
function side(lang, name, { map, alt, title, on, legend, more = '' }) {
  const keys = legend.map(([key, words]) => `<li><i class="m-${key}"></i><span>${esc(words)}</span></li>`).join('');
  return `<div class="pan-mat ${name}">${paper(name)}<div class="pan-o"><img class="pan-bd" src="${pic(lang, map)}" alt="${esc(alt)}" width="1660" height="1480" loading="lazy" decoding="async">${on}</div><div class="pan-cg"><b>${esc(title)}</b><ul>${keys}</ul></div>${more}</div>`;
}

export function panBlock(lang) {
  const t = S[lang].pan;
  const island = (cls, name) => `<span class="pan-dao ${cls}"${vi(lang)}><b>${name}</b></span>`;
  const shops = SHOPS.map(([key, name]) => `<li><img class="l-${key}" src="${pic(lang, `logo-${key}.webp`)}" alt="" width="132" height="132" loading="lazy" decoding="async"><span${vi(lang)}>${esc(name)}</span>${key === OWN ? `<em>${t.here}</em>` : ''}</li>`).join('');
  return `<section class="pan field" id="pan" aria-labelledby="pan-title" data-pan><div class="w pan-hop">
  <div class="pan-chu"><h2 id="pan-title">${t.title}</h2><p class="pan-than">${esc(t.text)}</p>
    <ul class="pan-quan">${shops}</ul></div>
  <div class="pan-san">
    <div class="pan-the"><div class="pan-lat">
      ${side(lang, 'vn', {
        map: 'ban-do-viet-nam.svg', alt: t.vnAlt, title: t.vn,
        on: island('hoang-sa', 'Hoàng Sa') + island('truong-sa', 'Trường Sa') + pin(lang, 'vn', OWN),
        legend: [['v1', t.north], ['v2', t.central], ['v3', t.south], ['ghim', t.we]],
      })}
      ${side(lang, 'ep', {
        map: 'ban-do-ecopark.svg', alt: t.epAlt, title: 'Ecopark',
        on: SHOPS.map(([key]) => pin(lang, key, key)).join(''), // the shop itself is the last one: its pin lies on top
        legend: [['k5', t.zones.shops], ['nuoc', t.zones.lake], ['k4', 'West Bay'], ['v2', 'Aqua Bay'], ['k1', t.zones.pitch], ['v3', t.zones.school]],
        more: `<a class="pan-nguon" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer"><span>© OpenStreetMap</span><span class="sr-only"> ${S[lang].opensNewTab}</span></a>`,
      })}
    </div></div>
    ${line('wide')}${line('narrow')}
    <div class="pan-nguoi">${pan(lang, 'len', t.alt)}${pan(lang, 'phai', '')}</div>
    <p class="pan-loi">${esc(t.says)}</p>
  </div>
  <div class="pan-nut" role="group" aria-label="${t.choose}" hidden><button type="button" data-mat="vn" aria-pressed="true">${esc(t.vn)}<i></i></button><button type="button" data-mat="ep" aria-pressed="false">Ecopark<i></i></button><button type="button" class="pan-dung" aria-label="${t.stop}" data-dung="${t.stop}" data-chay="${t.go}"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path class="dung" d="M3 2h3.6v12H3zM9.4 2H13v12H9.4z"/><path class="chay" d="M4 1.6v12.8L14 8z"/></svg></button></div>
</div></section>`;
}
