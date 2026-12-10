// Renders the app's illustrative imagery (hero, style cards, room cards, inspiration feed) into public/img/.
// Needs: the app running on http://localhost:3000 (npm start), macOS (uses `sips`), and Google Chrome.
// Usage: node scripts/export-rw-images.mjs [filter]   e.g. `node scripts/export-rw-images.mjs hero`
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'img');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = process.env.BASE || 'http://localhost:3000';

// [file, style theme id, room, width, height]
const P = [800, 1000], L = [900, 620];
const JOBS = [
  ['hero/welcome.jpg', 'scandinavian', 'living', 900, 1600],
  ['hero/welcome-luxury.jpg', 'luxury', 'living', 900, 1600],
  // style cards (living room)
  ...[['scandinavian', 'scandinavian'], ['japandi', 'japandi'], ['minimalist', 'minimalist'], ['contemporary', 'modern'], ['mid-century', 'mid-century'],
      ['industrial', 'industrial'], ['bohemian', 'bohemian'], ['traditional', 'traditional'], ['luxury', 'luxury'], ['coastal', 'coastal']]
    .map(([id, theme]) => [`styles/${id}.jpg`, theme, 'living', ...P]),
  // room cards
  ['rooms/living_room.jpg', 'scandinavian', 'living', ...P], ['rooms/bedroom.jpg', 'japandi', 'bedroom', ...P], ['rooms/dining_room.jpg', 'mid-century', 'dining', ...P],
  ['rooms/office.jpg', 'industrial', 'office', ...P], ['rooms/other.jpg', 'modern', 'living', ...P],
  // inspiration feed
  ['explore/bedroom-scandinavian.jpg', 'scandinavian', 'bedroom', ...P], ['explore/bedroom-luxury.jpg', 'luxury', 'bedroom', ...L], ['explore/bedroom-coastal.jpg', 'coastal', 'bedroom', ...P],
  ['explore/bedroom-bohemian.jpg', 'bohemian', 'bedroom', ...L], ['explore/dining-traditional.jpg', 'traditional', 'dining', ...L], ['explore/dining-luxury.jpg', 'luxury', 'dining', ...P],
  ['explore/dining-scandinavian.jpg', 'scandinavian', 'dining', ...P], ['explore/office-scandinavian.jpg', 'scandinavian', 'office', ...L], ['explore/office-minimalist.jpg', 'minimalist', 'office', ...P],
  ['explore/office-mid-century.jpg', 'mid-century', 'office', ...L], ['explore/living-japandi.jpg', 'japandi', 'living', ...L],
].filter(j => !process.argv[2] || j[0].includes(process.argv[2]));

const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9500 + Math.floor(Math.random() * 400);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'rw-chrome-'));
const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });

let ws, id = 0; const pending = new Map();
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
try {
  let tgt; for (let i = 0; i < 60 && !tgt; i++) { try { tgt = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch {} if (!tgt) await sleep(200); }
  ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise(r => (ws.onopen = r));
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(JSON.stringify(d.error))) : p.res(d.result); } };
  await send('Page.enable'); await send('Runtime.enable');
  for (const [file, style, room, w, h] of JOBS) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: `${BASE}/style-preview.html?style=${style}&room=${room}&_=${Date.now()}` });
    let ok = false;
    for (let i = 0; i < 100 && !ok; i++) { await sleep(300); try { ok = (await send('Runtime.evaluate', { expression: 'window.__ready===true', returnByValue: true })).result.value; } catch {} }
    if (!ok) { console.log('TIMEOUT', file); continue; }
    await sleep(200);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const dest = path.join(OUT, file); fs.mkdirSync(path.dirname(dest), { recursive: true });
    const tmp = path.join(profile, 'tmp.png'); fs.writeFileSync(tmp, Buffer.from(shot.data, 'base64'));
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '80', tmp, '--out', dest], { stdio: 'ignore' });
    console.log('wrote', file, `${w}x${h}`, Math.round(fs.statSync(dest).size / 1024) + ' KB');
  }
} finally { try { ws?.close(); } catch {} proc.kill(); }
