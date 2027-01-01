// Builds the static site into dist/. No framework: plain Node, template literals, copied assets.
// usage: node scripts/build.mjs
//   SITE_URL=https://banhmihoian.ap.vn/ node scripts/build.mjs   builds for another address (default: data/site.json "url")
//   DATA_DIR and DIST_DIR are for tests (another folder with shop.json and menu.json; another output folder).
import { readFile, writeFile, mkdir, rm, cp, readdir } from 'node:fs/promises';
import path from 'node:path';
import { layout } from '../src/templates/layout.mjs';
import { PAGE_LIST, notFound } from '../src/templates/pages.mjs';
import { loadData, wrongStamps, ROOT, DataError } from '../src/templates/data.mjs';
import { known, pageUrl } from '../src/templates/lib.mjs';
import { S } from '../src/templates/strings.mjs';

let d;
try {
  d = loadData();
} catch (e) {
  if (e instanceof DataError || e instanceof SyntaxError) {
    console.error(`Build refused: ${e.message}`);
    process.exit(1);
  }
  throw e;
}
d.known = known(d.shop, d.menu);
const dist = path.resolve(process.env.DIST_DIR || path.join(ROOT, 'dist'));

// the colours: data/theme.json holds the values of the brand book; light by default, dark when the device asks for it
const vars = (o) => Object.entries(o).map(([k, v]) => `--${k.replace(/_/g, '-')}:${v}`).join(';');
const themeCss = `/* from data/theme.json (the colours of the brand book) */\n:root{${vars(d.theme.light)}}\n@media (prefers-color-scheme: dark){:root{${vars(d.theme.dark)}}}\n`;

await rm(dist, { recursive: true, force: true });
await mkdir(path.join(dist, 'assets', 'fonts'), { recursive: true });
await mkdir(path.join(dist, 'en'), { recursive: true });

const pages = PAGE_LIST.map((p) => [p.file, layout(d, p, p.render(d))]);
pages.push(['404.html', layout(d, { key: 'notfound', lang: 'vi', file: '404.html', title: `${S.vi.notFoundTitle} · ${d.site.name}`, description: S.vi.notFoundBody, notFound: true }, notFound())]);
const used = new Set();
for (const [file, html] of pages) {
  await writeFile(path.join(dist, file), html);
  for (const m of html.matchAll(/assets\/((?:hinh|logo)\/(?:pan\/)?[a-z0-9-]+\.(?:webp|svg))/g)) used.add(m[1]);
}

// assets: only the drawings a page uses and the fonts the stylesheet names (the link check refuses orphans)
const css = await readFile(path.join(ROOT, 'src', 'css', 'main.css'), 'utf8');
for (const f of used) await cp(path.join(ROOT, 'src', f), path.join(dist, 'assets', f));
for (const m of css.matchAll(/url\("fonts\/([a-z0-9-]+\.woff2)"\)/g)) await cp(path.join(ROOT, 'src', 'fonts', m[1]), path.join(dist, 'assets', 'fonts', m[1]));
for (const f of await readdir(path.join(ROOT, 'src', 'fonts'))) if (/^OFL.*\.txt$/.test(f)) await cp(path.join(ROOT, 'src', 'fonts', f), path.join(dist, 'assets', 'fonts', f));
await writeFile(path.join(dist, 'assets', 'main.css'), themeCss + css);
await cp(path.join(ROOT, 'src', 'js', 'site.js'), path.join(dist, 'assets', 'site.js'));
if (pages.some(([, html]) => html.includes('assets/pan.css'))) for (const t of ['css', 'js']) await cp(path.join(ROOT, 'src', t, `pan.${t}`), path.join(dist, 'assets', `pan.${t}`));
for (const f of await readdir(path.join(ROOT, 'src', 'static'))) await cp(path.join(ROOT, 'src', 'static', f), path.join(dist, f === 'og.png' ? 'assets' : '', f));
await writeFile(path.join(dist, '.nojekyll'), '');

// sitemap and robots: absolute URLs from the site URL
const urls = PAGE_LIST.map((p) => pageUrl(d.site.url, p.file));
await writeFile(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
await writeFile(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${d.site.url}sitemap.xml\n`);

for (const name of wrongStamps(d.menu)) console.warn(`Warning: the ingredients of "${name}" are no longer the ones drawn on its stamp; its bridge is left out, the stamp must be redrawn (design/hinh/).`);
console.log(`Built ${pages.length} pages for ${d.site.url} into ${path.relative(ROOT, dist) || '.'}${path.sep}`);
