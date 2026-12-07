#!/usr/bin/env node
/**
 * مهسا · static server
 * ------------------------------------------------------------------
 * سرور استاتیک بدون هیچ وابستگی (فقط ماژول‌های داخلی Node).
 * برای Railway / Fly / Render / VPS و هر جایی که یک پورت می‌خواهد.
 *
 *   PORT=8080 node server.mjs
 *
 * ویژگی‌ها: gzip روی‌پرواز + کش در حافظه، هدرهای امن، /health،
 * فشرده‌سازی، پشتیبانی HEAD و خاموشی تمیز (SIGTERM).
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.env.STATIC_DIR || path.join(HERE, 'dist'));
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '0.0.0.0';
const VERSION = process.env.APP_VERSION || '1.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.pdf': 'application/pdf',
};

const COMPRESSIBLE = /^(text\/|application\/(json|manifest\+json|javascript)|image\/svg)/;

/** in-memory cache: absolute path → { buf, gz, type, size, mtime } */
const cache = new Map();

function safeJoin(root, urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const clean = path.normalize(decoded).replace(/^(\.\.[/\\])+/, '');
  const full = path.join(root, clean);
  return full.startsWith(root) ? full : null;
}

async function load(file) {
  const st = await stat(file);
  if (!st.isFile()) return null;
  const hit = cache.get(file);
  if (hit && hit.mtime === st.mtimeMs) return hit;

  const buf = await readFile(file);
  const ext = path.extname(file).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const entry = {
    buf,
    gz: COMPRESSIBLE.test(type) && buf.length > 1024 ? zlib.gzipSync(buf, { level: 6 }) : null,
    type,
    size: buf.length,
    mtime: st.mtimeMs,
    mtimeMs: st.mtimeMs,
  };
  cache.set(file, entry);
  return entry;
}

function cacheControl(file) {
  const base = path.basename(file);
  if (base === 'index.html' || base === 'sw.js' || base === 'manifest.webmanifest') {
    return 'no-cache, must-revalidate';
  }
  return 'public, max-age=86400';
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    ...headers,
  });
  res.end(body);
}

const server = createServer(async (req, res) => {
  const started = process.hrtime.bigint();
  const url = req.url || '/';

  // healthcheck for Railway / load balancers
  if (url === '/health' || url === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, app: 'mahsa', version: VERSION, uptime: Math.round(process.uptime()) }));
    return;
  }

  // tiny readiness/version endpoint (useful in deploy logs)
  if (url === '/version') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ name: 'mahsa-smart-building', version: VERSION, node: process.version }));
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
    return;
  }

  let file = safeJoin(ROOT, url === '/' ? '/index.html' : url);
  if (!file) return send(res, 400, 'Bad Request');

  try {
    let entry = await load(file).catch(() => null);

    // directory → index.html
    if (!entry) {
      const asDir = await load(path.join(file, 'index.html')).catch(() => null);
      if (asDir) {
        file = path.join(file, 'index.html');
        entry = asDir;
      }
    }

    // optional SPA-style fallback (off by default: the app uses hash routing,
    // so unknown paths should honestly answer 404)
    if (!entry && process.env.SPA_FALLBACK === '1' && !path.extname(file)) {
      file = path.join(ROOT, 'index.html');
      entry = await load(file).catch(() => null);
    }

    if (!entry) {
      send(res, 404, 'Not Found');
      return;
    }

    const acceptsGzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '') && entry.gz;
    const headers = {
      'Content-Type': entry.type,
      'Content-Length': acceptsGzip ? entry.gz.length : entry.size,
      'Cache-Control': cacheControl(file),
      'Last-Modified': new Date(entry.mtimeMs).toUTCString(),
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Served-By': 'mahsa-static',
      Vary: 'Accept-Encoding',
    };
    // allow being embedded in preview iframes / panels (no X-Frame-Options)
    if (acceptsGzip) headers['Content-Encoding'] = 'gzip';

    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    res.end(acceptsGzip ? entry.gz : entry.buf);
  } catch (err) {
    console.error('[serve]', url, err.message);
    send(res, 500, 'Internal Server Error');
  } finally {
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    if (process.env.LOG_REQUESTS !== '0') {
      console.log(`${req.method} ${url} ${res.statusCode} ${ms.toFixed(1)}ms`);
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`مهسا روی http://${HOST}:${PORT} بالا آمد  (root: ${ROOT})`);
});

for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => {
    console.log(`${sig} دریافت شد — خاموشی تمیز…`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 4000).unref();
  });
}
