// Security and privacy of the built site. ISTQB: static analysis of the output (CSP, no inline code, no third-party
// hosts, no secrets) and a dynamic check (no request off the site, no cookie, no storage).
import { readFile, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect, PAGES, FILLED, isPhone } from './fixtures.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const htmlFiles = async (dir) => (await readdir(dir, { recursive: true })).map(String).filter((f) => f.endsWith('.html'));

test.describe('static checks on dist/ and dist-filled/', () => {
  test.beforeEach(({}, testInfo) => test.skip(isPhone(testInfo), 'file checks run once'));

  for (const out of ['dist', 'dist-filled']) {
    test(`${out}: every page has a strict Content-Security-Policy and no inline code or style`, async () => {
      const files = await htmlFiles(path.join(root, out));
      expect(files).toHaveLength(9);
      for (const f of files) {
        const html = await readFile(path.join(root, out, f), 'utf8');
        const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
        expect(m, f).not.toBeNull();
        const d = Object.fromEntries(m[1].split(';').map((s) => s.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
        expect(d['default-src'], f).toEqual(["'none'"]);
        expect(d['script-src'], f).toEqual(["'self'"]);
        expect(d['style-src'], f).toEqual(["'self'"]);
        expect(d['img-src'], f).toEqual(["'self'"]);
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
            expect(attrs, f).toMatch(/^ src="(\.\.\/)?assets\/site\.js"$/);
            expect(body.trim(), f).toBe('');
          }
        }
        expect(html, f).not.toMatch(/<(iframe|object|embed|form)\b/i);
        // only these outside names appear: the shop's own links (filled build only) and the vocabularies of the markup
        const hosts = new Set([...html.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((x) => x[1].toLowerCase()));
        const allowed = ['qa-io-vn.github.io', 'schema.org', 'www.w3.org', ...(out === 'dist-filled' ? ['maps.app.goo.gl', 'zalo.me', 'www.facebook.com'] : [])];
        for (const h of hosts) expect(allowed, `${f}: ${h}`).toContain(h);
        for (const a of html.matchAll(/<a\b[^>]*href="https?:[^"]*"[^>]*>/g)) expect(a[0], f).toMatch(/target="_blank" rel="noopener noreferrer"/);
      }
    });
  }

  test('no trackers, analytics, web fonts or CDNs in the source', async () => {
    const files = execFileSync('git', ['ls-files', 'src', 'scripts', 'data'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => /\.(m?js|css|json|svg)$/.test(f));
    expect(files.length).toBeGreaterThan(20);
    for (const f of files) {
      const text = await readFile(path.join(root, f), 'utf8');
      expect(text, f).not.toMatch(/googletagmanager|google-analytics|gtag\(|fbq\(|facebook\.net|hotjar|clarity\.ms|fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com|cdnjs|@import\s+url|@font-face/i);
    }
  });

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

  test('the committed shop data holds no personal data and no fact yet; the menu holds dishes and prices only', async () => {
    const text = await readFile(path.join(root, 'data', 'shop.json'), 'utf8');
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    expect(text).not.toMatch(/\b0\d{9}\b/);
    const shop = JSON.parse(text);
    for (const k of ['address', 'mapsLink', 'phone', 'zalo', 'facebook', 'legalName']) expect(shop[k], k).toBeNull();
    expect(shop.hours).toEqual([]);
    const menuText = await readFile(path.join(root, 'data', 'menu.json'), 'utf8');
    expect(menuText).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    expect(menuText).not.toMatch(/\b0\d{9}\b|https?:\/\//);
    const items = JSON.parse(menuText).categories.flatMap((c) => c.items);
    expect(items).toHaveLength(10);
    for (const it of items) expect(Object.keys(it).every((k) => ['vi', 'en', 'desc', 'price', 'unit', 'art', 'featured'].includes(k)), it.vi).toBe(true);
  });

  test('no CNAME yet: the site is served from github.io first', async () => {
    for (const out of ['dist', 'dist-filled', 'dist-empty', 'src/static']) {
      const files = await readdir(path.join(root, out));
      expect(files, out).not.toContain('CNAME');
    }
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
