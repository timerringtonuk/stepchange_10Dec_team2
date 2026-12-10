// Builds dist/room-planner-demo.html: the whole app in ONE file that runs offline (no server, no API key).
// It uses a small sample of the catalog and picks furniture by rules instead of Claude.
// Usage: npm run build:demo
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PER_CATEGORY = 5;   // keep the embedded sample small

// 1. sample catalog: a few items per category, spread across the price range
const catalog = JSON.parse(rd('data/catalog.json'));
const byCat = {};
for (const p of catalog) (byCat[p.category] ??= []).push(p);
const sample = [];
for (const items of Object.values(byCat)) {
  items.sort((a, b) => a.price - b.price);
  const n = Math.min(PER_CATEGORY, items.length);
  const idx = new Set(Array.from({ length: n }, (_, i) => Math.round((i * (items.length - 1)) / Math.max(1, n - 1))));
  for (const i of idx) sample.push(items[i]);
}

// 2. style images as data URIs
const images = {};
for (const f of fs.readdirSync(path.join(ROOT, 'public/styles'))) {
  if (f.endsWith('.jpg')) images[f.replace('.jpg', '')] = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(ROOT, 'public/styles', f)).toString('base64');
}

// 3. bundle the app (three.js included)
const result = await build({ entryPoints: [path.join(ROOT, 'demo/entry.js')], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none', logLevel: 'error' });
const js = result.outputFiles[0].text;

// 4. assemble one HTML file
const safe = s => s.replace(/<\/script/gi, '<\\/script');
let html = rd('public/classic.html')
  .replace('<link rel="stylesheet" href="/styles.css">', () => `<style>\n${rd('public/styles.css')}\n</style>`)
  .replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
  .replace('<script type="module" src="/classic.js"></script>', '')
  .replace('<title>Room Planner</title>', '<title>Room Planner (offline demo)</title>');
const inject = `<script>window.__DEMO__=true;window.__CATALOG__=${safe(JSON.stringify(sample))};window.__DEMO_IMG=${safe(JSON.stringify(images))};</script>\n<script>${safe(js)}</script>\n`;
// NB: function replacement, because minified JS contains $& and $' which String.replace would expand
html = html.replace('</body>', () => inject + '</body>');

fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
const out = path.join(ROOT, 'dist/room-planner-demo.html');
fs.writeFileSync(out, html);
console.log(`wrote ${path.relative(ROOT, out)}  (${(html.length / 1048576).toFixed(2)} MB, ${sample.length} sample products from ${Object.keys(byCat).length} categories)`);
