// Link checker for the built site: every internal link, image, #fragment, CSS url(), sitemap entry, canonical,
// hreflang and Open Graph URL must resolve to a real file (and id) inside the output folder. External links are only
// checked for shape (https), never fetched. Every file in the output must be used by something (no orphans).
// usage: node scripts/check-links.mjs [dist folder]        exit code 1 on any problem
import { readFile, readdir, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, siteUrlFrom, basePathOf } from '../src/templates/data.mjs';

const dist = path.resolve(process.argv[2] || path.join(ROOT, 'dist'));
const siteUrl = siteUrlFrom(JSON.parse(readFileSync(path.join(ROOT, 'data', 'site.json'), 'utf8')));
const basePath = basePathOf(siteUrl);

const problems = [];
let checked = 0;
const idCache = new Map();
const referenced = new Set();
const isFile = async (p) => stat(p).then((s) => s.isFile(), () => false);
const rel = (f) => path.relative(dist, f).split(path.sep).join('/');
async function idsOf(file) {
  if (!idCache.has(file)) idCache.set(file, new Set([...(await readFile(file, 'utf8')).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  return idCache.get(file);
}

/** The file inside dist a reference points at, or null when it is external (or tel:/mailto:/data:). */
function resolveRef(ref, fromFile, baseHref) {
  if (/^(mailto:|tel:|data:)/.test(ref)) return null;
  if (/^https?:\/\//.test(ref)) {
    if (!ref.startsWith(siteUrl)) return null;
    const [p, hash] = ref.slice(siteUrl.length).split('#');
    return { file: path.join(dist, p === '' || p.endsWith('/') ? `${p}index.html` : p), hash };
  }
  if (ref.startsWith('//')) return null;
  if (ref.startsWith('/')) {
    problems.push(`${rel(fromFile)}: root-absolute reference "${ref}" (breaks under a sub-path)`);
    return null;
  }
  const [pathPart, hash] = ref.split('#');
  const from = baseHref ? path.join(dist, 'x') : fromFile;
  return { file: pathPart === '' ? fromFile : path.resolve(path.dirname(from), pathPart.split('?')[0]), hash };
}

async function check(ref, fromFile, what, baseHref = false) {
  const r = resolveRef(ref, fromFile, baseHref);
  if (!r) {
    if (/^http:\/\//.test(ref)) problems.push(`${rel(fromFile)}: insecure http link "${ref}"`);
    return;
  }
  checked++;
  if (!r.file.startsWith(dist + path.sep)) return problems.push(`${rel(fromFile)}: ${what} "${ref}" escapes the output folder`);
  referenced.add(rel(r.file));
  if (!(await isFile(r.file))) return problems.push(`${rel(fromFile)}: ${what} "${ref}" -> missing file ${rel(r.file)}`);
  if (r.hash && r.file.endsWith('.html') && !(await idsOf(r.file)).has(r.hash)) problems.push(`${rel(fromFile)}: ${what} "${ref}" -> no id "${r.hash}" in ${rel(r.file)}`);
}

const files = (await readdir(dist, { recursive: true })).map((f) => String(f).split(path.sep).join('/'));
const htmlFiles = files.filter((f) => f.endsWith('.html'));
if (htmlFiles.length !== 9) problems.push(`expected 9 html pages (4 Vietnamese, 4 English, 404), found ${htmlFiles.length}`);

for (const f of htmlFiles) {
  const file = path.join(dist, f);
  const raw = await readFile(file, 'utf8');
  const baseTag = raw.match(/<base href="([^"]*)">/);
  if (baseTag && baseTag[1] !== basePath) problems.push(`${f}: <base href> ${baseTag[1]} differs from the base path ${basePath}`);
  if (baseTag && f !== '404.html') problems.push(`${f}: <base> is only allowed on 404.html`);
  if (!baseTag && f === '404.html') problems.push('404.html needs <base href> so its links work from any depth');
  const html = raw.replace(/<base [^>]*>/, '');
  for (const m of html.matchAll(/\s(href|src|srcset)="([^"]*)"/g)) {
    if (m[2] === '') problems.push(`${f}: empty ${m[1]}`);
    else for (const ref of m[1] === 'srcset' ? m[2].split(',').map((x) => x.trim().split(/\s+/)[0]) : [m[2]]) await check(ref, file, m[1], !!baseTag);
  }
  for (const m of html.matchAll(/<meta[^>]+(?:property="og:(?:url|image)"|name="twitter:image")[^>]+content="([^"]+)"/g)) await check(m[1], file, 'meta');
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\salt="/.test(m[0])) problems.push(`${f}: <img> without alt: ${m[0].slice(0, 80)}`);
    if (!/\swidth="\d+"/.test(m[0]) || !/\sheight="\d+"/.test(m[0])) problems.push(`${f}: <img> without width/height: ${m[0].slice(0, 80)}`);
  }
  for (const m of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) if (!/rel="noopener noreferrer"/.test(m[0])) problems.push(`${f}: target=_blank without rel="noopener noreferrer"`);
}

for (const f of files.filter((x) => x.endsWith('.css'))) {
  const file = path.join(dist, f);
  for (const m of (await readFile(file, 'utf8')).matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) await check(m[1], file, 'css url()');
}

const locs = [...(await readFile(path.join(dist, 'sitemap.xml'), 'utf8')).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const l of locs) await check(l, path.join(dist, 'sitemap.xml'), 'sitemap loc');
if (locs.length !== htmlFiles.length - 1) problems.push(`sitemap lists ${locs.length} urls but there are ${htmlFiles.length - 1} indexable pages`);
if (!(await readFile(path.join(dist, 'robots.txt'), 'utf8')).includes(`Sitemap: ${siteUrl}sitemap.xml`)) problems.push('robots.txt does not point at the sitemap');

const wellKnown = new Set(['sitemap.xml', 'robots.txt', '.nojekyll', '404.html', 'CNAME']);
for (const f of files) {
  if (wellKnown.has(f) || !path.extname(f) || f.endsWith('.html') || /^assets\/fonts\/OFL.*\.txt$/.test(f)) continue; // the font licences travel with the fonts
  if (!referenced.has(f)) problems.push(`orphan file never referenced: ${f}`);
}

if (problems.length) {
  console.error(`Link check FAILED (${problems.length} problems, ${checked} references checked):`);
  for (const p of problems) console.error(` - ${p}`);
  process.exit(1);
}
console.log(`Link check OK: ${htmlFiles.length} pages, ${checked} references resolved, no orphans.`);
