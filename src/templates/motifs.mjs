// The board's drawn motifs as inline SVG (no file, no font inside): the Hội An roof eave over the hero and the page
// titles, and the small roof mark of the logo and the favicon. Inline, they take the theme's colours: currentColor
// for the roof, the class "g" for the gold parts (see main.css). For a standalone file, pass real colours.

/** The curved tiled eave across the top of the board: ridge with tiles, a gold knob, the sweep with upturned tips. */
export const ROOF = `<svg class="roof" viewBox="0 0 1600 120" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false"><circle class="g" cx="800" cy="12" r="8"/><path d="M640 24 Q800 2 960 24 Z" fill="currentColor"/><rect x="250" y="22" width="1100" height="24" rx="3" fill="currentColor"/><g class="t">${Array.from({ length: 14 }, (_, i) => `<rect x="${300 + i * 74}" y="38" width="26" height="9" rx="2"/>`).join('')}</g><path d="M0 112 C110 108 190 84 262 44 L1338 44 C1410 84 1490 108 1600 112 L1600 120 C1480 118 1396 98 1328 60 L272 60 C204 98 120 118 0 120 Z" fill="currentColor"/></svg>`;

/** The logo mark: a small roof over a loaf. `bg` paints a rounded square (favicon). */
export function roofMark({ bg = null, fg = 'currentColor', gold = null } = {}) {
  const g = gold ? `fill="${gold}"` : 'class="g"';
  return `${bg ? `<rect width="64" height="64" rx="14" fill="${bg}"/>` : ''}<circle ${g} cx="32" cy="9.5" r="3.4"/><path d="M23 16 Q32 10 41 16 Z" fill="${fg}"/><rect x="14" y="15" width="36" height="6" rx="1.5" fill="${fg}"/><path d="M2 33 C9 32 14 27 17 21 L47 21 C50 27 55 32 62 33 L62 37 C53 37 47 33 44 27.5 L20 27.5 C17 33 11 37 2 37 Z" fill="${fg}"/><path ${g} d="M13 47 C13 42 20 40 32 40 C44 40 51 42 51 47 C51 52 44 54 32 54 C20 54 13 52 13 47 Z"/><path d="M19 47 h26" stroke="${fg}" stroke-width="2.6" stroke-linecap="round"/>`;
}
