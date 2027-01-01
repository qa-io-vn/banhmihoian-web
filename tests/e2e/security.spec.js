// Security and privacy of the built site. ISTQB: static analysis of the output (CSP, no inline code, no third-party
// hosts, no secrets) and a dynamic check (no request off the site, no cookie, no storage).
import { readFile, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect, PAGES, FILLED, SITE_URL, ANY_TOKEN, OTHER_NAMES, TAKEN_DRINK, isPhone } from './fixtures.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const htmlFiles = async (dir) => (await readdir(dir, { recursive: true })).map(String).filter((f) => f.endsWith('.html'));

/** Text files of an output folder. */
const textFiles = async (dir) => (await readdir(dir, { recursive: true })).map(String).filter((f) => /\.(html|css|js|svg|xml|txt)$/.test(f));

test.describe('static checks on dist/ and dist-filled/', () => {
  test.beforeEach(({}, testInfo) => test.skip(isPhone(testInfo), 'file checks run once'));

  for (const out of ['dist', 'dist-filled']) {
    test(`${out}: every page has a strict Content-Security-Policy and no inline code or style`, async () => {
      const files = await htmlFiles(path.join(root, out));
      expect(files).toHaveLength(9);
      for (const f of files) {
        const html = await readFile(path.join(root, out, f), 'utf8');
        const pan = out === 'dist' && /^(en[\\/])?index\.html$/.test(f); // the two home pages with Pan's map: one more script, one more link (the licence of the map)
        const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
        expect(m, f).not.toBeNull();
        const d = Object.fromEntries(m[1].split(';').map((s) => s.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
        expect(d['default-src'], f).toEqual(["'none'"]);
        expect(d['script-src'], f).toEqual(["'self'"]);
        expect(d['style-src'], f).toEqual(["'self'"]);
        expect(d['img-src'], f).toEqual(["'self'"]);
        expect(d['font-src'], f).toEqual(["'self'"]);
        expect(d['connect-src'], f).toEqual(["'none'"]);
        expect(d['form-action'], f).toEqual(["'none'"]);
        expect(d['object-src'], f).toEqual(["'none'"]);
        expect(m[1], f).not.toMatch(/unsafe-inline|unsafe-eval|\*|https?:/);
        expect(html, `${f}: inline handler`).not.toMatch(/\son[a-z]+\s*=/i);
        expect(html, `${f}: javascript: URL`).not.toMatch(/javascript:/i);
        expect(html, `${f}: style attribute`).not.toMatch(/\sstyle\s*=/i);
        expect(html, `${f}: <style> block`).not.toMatch(/<style/i);
        for (const [, attrs, body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
          if (/type="application\/(ld\+)?json"/.test(attrs)) expect(() => JSON.parse(body), f).not.toThrow();
          else {
            expect(attrs, f).toMatch(pan ? /^ src="(\.\.\/)?assets\/(site\.js"|pan\.js" defer)$/ : /^ src="(\.\.\/)?assets\/site\.js"$/);
            expect(body.trim(), f).toBe('');
          }
        }
        expect(html, f).not.toMatch(/<(iframe|object|embed|form)\b/i);
        // only these outside names appear: the shop's own links (filled build only), the licence of the map (home) and the vocabularies of the markup
        const hosts = new Set([...html.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((x) => x[1].toLowerCase()));
        const allowed = [new URL(SITE_URL).hostname, 'schema.org', 'www.w3.org', 'maps.app.goo.gl', ...(out === 'dist-filled' ? ['zalo.me', 'www.facebook.com'] : []), ...(pan ? ['www.openstreetmap.org'] : [])];
        for (const h of hosts) expect(allowed, `${f}: ${h}`).toContain(h);
        expect([...html.matchAll(/"(https:\/\/www\.openstreetmap\.org[^"]*)"/g)].map((x) => x[1]), f).toEqual(pan ? ['https://www.openstreetmap.org/copyright'] : []);
        for (const a of html.matchAll(/<a\b[^>]*href="https?:[^"]*"[^>]*>/g)) expect(a[0], f).toMatch(/target="_blank" rel="noopener noreferrer"/);
      }
    });
  }

  test('no trackers, analytics, outside fonts or CDNs in the source; the two typefaces are self-hosted with their licences', async () => {
    const files = execFileSync('git', ['ls-files', 'src', 'scripts', 'data'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => /\.(m?js|css|json|svg)$/.test(f));
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) {
      const text = await readFile(path.join(root, f), 'utf8');
      expect(text, f).not.toMatch(/googletagmanager|google-analytics|gtag\(|fbq\(|facebook\.net|hotjar|clarity\.ms|fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com|cdnjs|@import/i);
      if (f.endsWith('.svg')) expect(text, `${f}: a drawing must not carry a script or an outside link`).not.toMatch(/<script|<foreignObject|\son[a-z]+=|href=/i);
    }
    const css = await readFile(path.join(root, 'src', 'css', 'main.css'), 'utf8');
    const faces = [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map((m) => m[1]);
    expect(faces.length).toBe(10);
    for (const f of faces) {
      expect(f).toMatch(/font-family: '(Playfair Display|Be Vietnam Pro|So)'/);
      expect(f).toMatch(/font-display: swap/);
      for (const u of f.matchAll(/url\(([^)]*)\)/g)) expect(u[1]).toMatch(/^"fonts\/(playfair-display-[a-z-]+-900|be-vietnam-pro-(latin|vietnamese)-[468]00)-normal\.woff2"$/);
    }
    for (const l of ['OFL.txt', 'OFL-BeVietnamPro.txt']) {
      const text = await readFile(path.join(root, 'src', 'fonts', l), 'utf8');
      expect(text, l).toMatch(/SIL Open Font License, Version 1\.1/);
      expect(await readFile(path.join(root, 'dist', 'assets', 'fonts', l), 'utf8'), `${l} must travel with the fonts`).toBe(text);
    }
  });

  test('no payment QR, no bank detail, no photo: the site and the repository hold drawings only', async () => {
    const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n');
    expect(tracked.filter((f) => /qr|bank|ngan-hang|menu-board/i.test(f))).toEqual([]);
    expect(tracked.filter((f) => /\.(jpe?g|heic|avif|psd|pdf)$/i.test(f))).toEqual([]);
    const built = (await readdir(path.join(root, 'dist'), { recursive: true })).map(String);
    expect(built.filter((f) => /qr|board|photos/i.test(f))).toEqual([]);
    for (const f of await textFiles(path.join(root, 'dist'))) expect(await readFile(path.join(root, 'dist', f), 'utf8'), f).not.toMatch(/số tài khoản|account (number|no\b)|\bSTK\b|vietqr|napas/i);
  });

  for (const out of ['dist', 'dist-filled', 'dist-empty']) {
    test(`${out}: no place-holder, no registered or foreign name in any file, drawings and scripts included`, async () => {
      const files = await textFiles(path.join(root, out));
      expect(files.length).toBeGreaterThan(12);
      for (const f of files) {
        const text = (await readFile(path.join(root, out, f), 'utf8')).normalize('NFC');
        expect(text.match(/\.(js|css)$/.test(f) ? /\[\p{Lu}{2,}[\p{Lu}\d\s.…]*\]/gu : ANY_TOKEN), `${out}/${f}`).toBeNull(); // [0] is code in a script
        expect(text, `${out}/${f}: the registered word outside the dish name`).not.toMatch(TAKEN_DRINK);
        for (const name of OTHER_NAMES) expect(text.toLowerCase().includes(name), `${out}/${f}: another business's name`).toBe(false);
        expect(text, `${out}/${f}: a local path or a note to ourselves`).not.toMatch(/[A-Z]:[\\/]Working|\bTODO\b|FIXME/);
      }
      const all = (await readdir(path.join(root, out), { recursive: true })).map((f) => String(f).toLowerCase());
      for (const name of OTHER_NAMES) expect(all.filter((f) => f.includes(name.replace(/ /g, '-')))).toEqual([]);
    });
  }

  test('no secrets, keys or tokens in tracked files or in the output', async () => {
    const patterns = [
      /AKIA[0-9A-Z]{16}/, /AIza[0-9A-Za-z_-]{35}/, /sk_(live|test)_[0-9a-zA-Z]{16,}/, /ghp_[0-9A-Za-z]{30,}/, /github_pat_[0-9A-Za-z_]{30,}/,
      /xox[baprs]-[0-9A-Za-z-]{10,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/,
      /(api[_-]?key|secret|passw(or)?d|token)\s*[:=]\s*["'][^"']{12,}["']/i,
    ];
    let files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => /\.(m?js|json|html|css|md|yml|yaml|svg|txt|xml)$/.test(f) && f !== 'pnpm-lock.yaml');
    files = files.concat((await htmlFiles(path.join(root, 'dist'))).map((f) => `dist/${f}`));
    expect(files.length).toBeGreaterThan(30);
    for (const f of files) {
      const text = await readFile(path.join(root, f), 'utf8');
      for (const p of patterns) expect(text, `${f} matches ${p}`).not.toMatch(p);
    }
  });

  test('the committed shop data holds only the confirmed public facts (Maps listing); no e-mail, no rating', async () => {
    const text = await readFile(path.join(root, 'data', 'shop.json'), 'utf8');
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    expect(text).not.toMatch(/rating|review|đánh giá/i);
    const shop = JSON.parse(text);
    for (const k of ['zalo', 'facebook', 'legalName']) expect(shop[k], k).toBeNull();
    expect(shop.story).toEqual({ vi: null, en: null });
    expect(shop.phone).toBe('0977 287 042');
    expect(shop.mapsLink).toBe('https://maps.app.goo.gl/v6Z9WyjMhbYTJ1m97');
    expect(shop.hours).toEqual([{ days: [1, 2, 3, 4, 5, 6, 0], vi: 'Thứ Hai – Chủ Nhật', en: 'Monday – Sunday', open: '06:30', close: '16:00' }]);
    const menuText = await readFile(path.join(root, 'data', 'menu.json'), 'utf8');
    expect(menuText).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    expect(menuText).not.toMatch(/\b0\d{9}\b|https?:\/\//);
    const items = JSON.parse(menuText).categories.flatMap((c) => c.items);
    expect(items).toHaveLength(9);
    for (const it of items) expect(Object.keys(it).every((k) => ['vi', 'en', 'price', 'photo', 'badge', 'ingredients', 'featured'].includes(k)), it.vi).toBe(true);
  });

  test('CNAME: the site is served at its own domain, banhmihoian.ap.vn', async () => {
    expect(await readFile(path.join(root, 'src', 'static', 'CNAME'), 'utf8')).toBe('banhmihoian.ap.vn');
    for (const out of ['dist', 'dist-filled', 'dist-empty']) expect(await readFile(path.join(root, out, 'CNAME'), 'utf8'), out).toBe('banhmihoian.ap.vn');
    expect(SITE_URL).toBe('https://banhmihoian.ap.vn/');
  });
});

test.describe('runtime privacy', () => {
  test('no request off the site, no cookie, no storage on any page (both builds)', async ({ page, context, baseURL }) => {
    const hosts = new Set();
    page.on('request', (r) => hosts.add(new URL(r.url()).hostname));
    for (const base of [baseURL, FILLED]) {
      for (const p of PAGES) {
        await page.goto(base + p.file);
        await page.waitForLoadState('networkidle');
      }
    }
    expect([...hosts]).toEqual(['localhost']);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  });
});
