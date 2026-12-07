#!/usr/bin/env node
/**
 * Mahsa Smart Building — build pipeline
 * ------------------------------------------------------------------
 * Source lives in ./src as an ordered set of CSS + JS modules.
 * This script concatenates them (in filename order) into a single,
 * self-contained ./dist/index.html that runs from the file system,
 * from any static host, or inside restricted preview iframes.
 *
 * Usage:
 *   node build.mjs            # production build
 *   node build.mjs --watch    # rebuild on change
 *   node build.mjs --stats    # print line/size statistics
 */
import { readFile, writeFile, mkdir, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

const args = new Set(process.argv.slice(2));

async function list(dir, ext) {
  const full = path.join(SRC, dir);
  if (!existsSync(full)) return [];
  const files = (await readdir(full)).filter((f) => f.endsWith(ext)).sort();
  return files.map((f) => path.join(full, f));
}

const banner = (file) =>
  `\n/* ==== ${path.basename(file)} ${'='.repeat(Math.max(4, 70 - path.basename(file).length))} */\n`;

async function build({ stats = false } = {}) {
  const t0 = Date.now();
  const cssFiles = await list('styles', '.css');
  const jsFiles = await list('js', '.js');

  const cssParts = [];
  let cssLines = 0;
  for (const f of cssFiles) {
    const raw = await readFile(f, 'utf8');
    cssLines += raw.split('\n').length;
    cssParts.push(banner(f) + raw.trimEnd());
  }

  const jsParts = [];
  let jsLines = 0;
  for (const f of jsFiles) {
    const raw = await readFile(f, 'utf8');
    jsLines += raw.split('\n').length;
    jsParts.push(banner(f) + raw.trimEnd());
  }

  // --- embed the Persian UI font (Vazirmatn variable) so the file works
  //     fully offline and inside network-less preview sandboxes -----------
  const fontFile = path.join(SRC, 'static', 'fonts', 'Vazirmatn-var.woff2');
  let fontCss = '/* font: system fallback (no embedded font found) */';
  if (existsSync(fontFile)) {
    const b64 = (await readFile(fontFile)).toString('base64');
    fontCss = `@font-face{font-family:'Vazirmatn';font-style:normal;font-weight:100 900;font-display:swap;` +
      `src:url(data:font/woff2;base64,${b64}) format('woff2');}`;
  }

  const template = await readFile(path.join(SRC, 'app.template.html'), 'utf8');
  const out = template
    .replace('/*__INLINE_FONT__*/', () => fontCss)
    .replace('/*__INLINE_STYLES__*/', () => cssParts.join('\n'))
    .replace('/*__INLINE_SCRIPTS__*/', () => jsParts.join('\n'));

  await mkdir(DIST, { recursive: true });
  const target = path.join(DIST, 'index.html');
  await writeFile(target, out, 'utf8');

  // Standalone PWA assets (service worker, manifest, icon, robots).
  const staticDir = path.join(SRC, 'static');
  if (existsSync(staticDir)) {
    for (const asset of await readdir(staticDir)) {
      const from = path.join(staticDir, asset);
      const st = await stat(from).catch(() => null);
      if (!st || !st.isFile()) continue; // skip fonts/ and other folders
      await writeFile(path.join(DIST, asset), await readFile(from));
    }
  }

  const { size } = await stat(target);
  const totalLines = jsLines + cssLines + template.split('\n').length;
  console.log(
    `✔ build ok  ·  ${cssFiles.length} css / ${jsFiles.length} js  ·  ` +
      `${(size / 1024).toFixed(1)} KB  ·  ${totalLines.toLocaleString('en-US')} lines  ·  ${Date.now() - t0}ms`
  );
  if (stats) {
    console.log(`  styles: ${cssLines.toLocaleString('en-US')} lines`);
    console.log(`  scripts: ${jsLines.toLocaleString('en-US')} lines`);
    for (const f of [...cssFiles, ...jsFiles]) {
      const raw = await readFile(f, 'utf8');
      console.log(`   ${String(raw.split('\n').length).padStart(6)}  ${path.relative(ROOT, f)}`);
    }
  }
  return { size, totalLines };
}

if (args.has('--watch')) {
  await build({ stats: true });
  const chokidarless = async () => {
    let stamp = 0;
    const tick = async () => {
      let newest = 0;
      for (const dir of ['styles', 'js']) {
        for (const f of await list(dir, dir === 'styles' ? '.css' : '.js')) {
          const s = await stat(f);
          newest = Math.max(newest, s.mtimeMs);
        }
      }
      const tpl = await stat(path.join(SRC, 'app.template.html')).catch(() => ({ mtimeMs: 0 }));
      newest = Math.max(newest, tpl.mtimeMs);
      if (newest > stamp) {
        stamp = newest;
        try { await build(); } catch (e) { console.error('✖ build failed:', e.message); }
      }
    };
    await tick();
    setInterval(tick, 700);
  };
  await chokidarless();
} else {
  await build({ stats: args.has('--stats') });
}
