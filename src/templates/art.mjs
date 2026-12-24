// The drawings of the brand book that the site uses, in one list: scripts/make-art.mjs cuts them to these widths
// (design/hinh/*.svg -> src/hinh/*.webp), the templates write the <img> tags from the same list.
// Large drawings are webp in several widths; the glasses (src/hinh/*.svg) and the logos (src/logo/*.svg) are small svg files.

/** The eight things, in the order of the spans of the bridge. */
export const THINGS = ['Thịt heo', 'Gà nướng', 'Chả', 'Pate', 'Rau thơm', 'Nộm', 'Ớt chưng', 'Sốt Hội An'];
const SAME = ['Pate', 'Rau thơm', 'Nộm', 'Ớt chưng', 'Sốt Hội An'];
/** The stamp (and the bridge) of each loaf: what is drawn on it. The figure on the stamp is the length of this list. */
export const STAMPS = {
  'dac-biet': THINGS,
  'hoi-an': ['Thịt heo', ...SAME],
  'ga-nuong': ['Gà nướng', ...SAME],
  'pate-cha': ['Chả', ...SAME],
  pate: SAME,
};
/** The glasses. */
export const GLASSES = ['nuoc-thao-moc', 'tra-quat', 'sua-dau-nanh', 'tra-chanh'];
/** What a dish of data/menu.json may name in "photo". */
export const DRAWINGS = [...Object.keys(STAMPS), ...GLASSES];

/** True when the drawing still tells the truth about this dish: the same things as in the data. */
export const drawnRight = (it) => {
  const drawn = STAMPS[it.photo];
  const given = (it.ingredients || []).map((g) => g.vi);
  return !!drawn && drawn.length === given.length && drawn.every((x) => given.includes(x));
};

const NIGHT = ['', '-nen-toi'];
const loaves = Object.keys(STAMPS);
/** Every webp set: file name without its width -> { widths, ratio of the drawing }. */
export const SETS = Object.fromEntries([
  ...loaves.map((n) => [`tem-${n}`, { w: 400, h: 500, widths: [140, 210, 280, 420, 600] }]),
  // the small cut of a stamp (one drawing, no words) for places under 60 px, as the brand book asks
  ...loaves.map((n) => [`tem-${n}-nho`, { w: 40, h: 50, widths: [120, 180] }]),
  // the House Special always stands on its dark row, so its bridge exists only for dark grounds
  ...loaves.flatMap((n) => NIGHT.filter((t) => t || n !== 'dac-biet').map((t) => [`cau-${n}${t}`, { w: 1000, h: 250, widths: [344, 688, 1032] }])),
  ...['', '-en'].flatMap((l) => NIGHT.map((t) => [`cau-tam-nhip${l}${t}`, { w: 1000, h: 292, widths: [800, 1600] }])),
  ['nam-o', { w: 1744, h: 1000, widths: [1120, 1680, 2240] }],
  ['nam-o-nho', { w: 1744, h: 1000, widths: [700, 1050] }],
]);

/** The steps in which the whole page grows on wide monitors: [from this window width, factor]. The same steps stand in main.css ("wide monitors"). */
export const ZOOM = [[3600, 2], [3200, 1.75], [2400, 1.4], [1920, 1.25], [1600, 1.12]];
/** "sizes" of a drawing that is `px` wide on a computer (from 1100 px), and `rest` on smaller screens. */
export const sizes = (px, rest) => [...ZOOM.map(([from, k]) => `(min-width: ${from}px) ${Math.round(px * k)}px`), `(min-width: 1100px) ${px}px`, rest].join(', ');
