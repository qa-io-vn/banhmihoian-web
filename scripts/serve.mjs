// Tiny static server for previews and tests. Serves dist/ under the site's base path (from data/site.json "url", or
// SITE_URL), as GitHub Pages does: http://localhost:4173/banhmihoian-web/ for the github.io address, / at a domain.
// usage: node scripts/serve.mjs [port] [folder]
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = JSON.parse(readFileSync(path.join(ROOT, 'data', 'site.json'), 'utf8'));
export const PREFIX = new URL((process.env.SITE_URL || site.url).replace(/\/?$/, '/')).pathname;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
};

export function startServer(port = 4173, dir = path.join(ROOT, 'dist')) {
  const root = path.resolve(dir);
  async function send404(res) {
    let body = 'Not found';
    try { body = await readFile(path.join(root, '404.html')); } catch { /* no 404 page */ }
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(body);
  }
  const server = http.createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (p === '/' && PREFIX !== '/') { res.writeHead(302, { Location: PREFIX }); return res.end(); }
      if (!p.startsWith(PREFIX)) return send404(res);
      p = p.slice(PREFIX.length) || 'index.html';
      if (p.endsWith('/')) p += 'index.html';
      let file = path.join(root, p);
      if (!file.startsWith(root + path.sep)) return send404(res);
      if ((await stat(file).catch(() => null))?.isDirectory()) file = path.join(file, 'index.html');
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(body);
    } catch {
      send404(res);
    }
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] || 4173);
  await startServer(port, process.argv[3]);
  console.log(`Serving ${process.argv[3] || 'dist/'} at http://localhost:${port}${PREFIX}`);
}
