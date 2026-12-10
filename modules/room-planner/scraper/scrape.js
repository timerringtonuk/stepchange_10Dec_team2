// Offline IKEA UK scraper -> data/catalog.json  (GBP prices, metric dimensions)
// Polite: sequential requests, delay between them, raw pages cached on disk.
// Usage: npm run scrape [-- --per=12]
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'data', 'raw');
const OUT = path.join(ROOT, 'data', 'catalog.json');
const BASE = 'https://www.ikea.com';
const LOCALE = 'gb/en';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';
const DELAY_MS = 700;
const PER = Number((process.argv.find(a => a.startsWith('--per=')) || '--per=12').split('=')[1]);

// our category -> IKEA UK category slug(s)
const CATEGORIES = {
  // core furniture
  sofa: ['sofas-fu003'],
  armchair: ['armchairs-fu006'],
  coffee_table: ['coffee-tables-10716'],
  side_table: ['side-tables-10717'],
  tv_unit: ['tv-benches-10810'],
  bookcase: ['bookcases-10382'],
  dresser: ['chest-of-drawers-10451'],
  nightstand: ['bedside-tables-20656'],
  bed: ['beds-bm003'],
  desk: ['home-office-desks-20651'],
  dining_table: ['4-seater-dining-tables-21826', '6-seater-dining-tables-21827'],
  dining_chair: ['dining-chairs-25219'],
  office_chair: ['desk-chairs-20652'],
  // supporting pieces
  sideboard: ['sideboards-buffets-10412'],
  console_table: ['console-tables-16246', 'sideboards-buffets-console-tables-30454'],
  wardrobe: ['hinged-wardrobes-48005'],
  pouffe: ['ottomans-footstools-pouffes-20926'],
  // lighting
  floor_lamp: ['floor-lamps-10731'],
  table_lamp: ['table-lamps-10732'],
  pendant_lamp: ['pendant-lights-18751'],
  // soft furnishings and decor
  rug: ['large-medium-rugs-10692'],
  curtains: ['curtains-10700'],
  cushion: ['cushions-18902'],
  mirror: ['large-mirrors-24859', 'decorative-mirrors-24861'],
  wall_art: ['canvas-wall-art-10788', 'posters-10787', 'wall-decor-10757'],
  plant: ['artificial-floor-plants-700520', 'artificial-plants-flowers-20492'],
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url) {
  const file = path.join(RAW, Buffer.from(url).toString('base64url').slice(-120) + '.html');
  try { return await fs.readFile(file, 'utf8'); } catch {}
  await sleep(DELAY_MS);
  const res = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'en-GB,en;q=0.9' }, redirect: 'follow' });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const html = await res.text();
  await fs.writeFile(file, html);
  return html;
}

// "85 cm", "1.2 m", "120 mm" -> cm (rounded)
function toCm(str) {
  const m = str.replace(/&nbsp;/g, ' ').match(/(\d+(?:[.,]\d+)?)\s*(cm|mm|m)\b/i);
  if (!m) return null;
  const v = parseFloat(m[1].replace(',', '.')), u = m[2].toLowerCase();
  const cm = u === 'mm' ? v / 10 : u === 'm' ? v * 100 : v;
  return cm > 0 ? Math.round(cm) : null;
}
const decode = s => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ');

// Work out {w, d, h} in cm for a category from IKEA's measurement table.
function dimsFor(category, m) {
  const first = (...keys) => { for (const k of keys) if (m[k]) return m[k]; return null; };
  const diam = first('Diameter', 'Base diameter', 'Pot diameter', 'Shade diameter', 'Seat diameter', 'Diameter of plant pot');
  switch (category) {
    case 'wall_art': case 'mirror': {           // hangs flat on the wall
      const w = first('Width', 'Picture without mount, width', 'Frame, width', 'Length'), h = first('Height', 'Picture without mount, height', 'Frame, height') ?? (m['Width'] ? m['Length'] : null);
      return { w, d: first('Depth', 'Thickness') ?? 3, h };
    }
    case 'curtains': return { w: first('Width'), d: 4, h: first('Length', 'Height') };   // one panel: width x drop
    case 'cushion': return { w: first('Width', 'Length'), d: first('Length', 'Width'), h: first('Thickness', 'Height') ?? 12 };
    case 'pendant_lamp': return { w: first('Diameter', 'Width', 'Shade diameter'), d: first('Diameter', 'Depth', 'Width', 'Shade diameter'), h: first('Height', 'Length') ?? 30 };
    case 'plant': return { w: first('Diameter of plant pot', 'Pot diameter', 'Diameter', 'Width') ?? 25, d: first('Diameter of plant pot', 'Pot diameter', 'Diameter', 'Depth', 'Width') ?? 25, h: first('Height of plant', 'Height') };
    case 'table_lamp': case 'floor_lamp': return { w: first('Base diameter', 'Diameter', 'Width', 'Shade diameter') ?? 25, d: first('Base diameter', 'Diameter', 'Depth', 'Width', 'Shade diameter') ?? 25, h: first('Height') };
    default: {
      const w = first('Width', 'Length') ?? diam;
      const d = first('Depth') ?? (m['Width'] ? m['Length'] : null) ?? diam;
      const seating = ['sofa', 'armchair', 'dining_chair', 'office_chair'].includes(category);
      const h = seating
        ? first('Height including back cushions', 'Height backrest', 'Height', 'Total height', 'Seat height')
        : first('Height', 'Height backrest', 'Seat height');
      return { w, d, h };
    }
  }
}

function parseProduct(html, url, category) {
  const meta = p => {
    const m = html.match(new RegExp(`<meta[^>]+(?:property|name)="${p}"[^>]+content="([^"]*)"`)) ||
              html.match(new RegExp(`<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="${p}"`));
    return m ? decode(m[1]) : null;
  };
  const name = meta('og:title')?.replace(/\s+-\s+IKEA\s*$/, '').trim();
  const image = meta('og:image');
  const price = [...html.matchAll(/"price":"?([0-9]+(?:\.[0-9]+)?)/g)].map(m => Number(m[1])).find(p => p > 0) ?? null;

  const raw = {};
  for (const [, k, v] of html.matchAll(/measurement-name">([^<]+)<\/span><span class="pipf-measurements-tab__measurement-value">([^<]+)</g)) {
    raw[decode(k)] ??= toCm(decode(v));
  }
  const { w, d, h } = dimsFor(category, raw);
  const needsHeight = ['wall_art', 'mirror', 'curtains', 'plant'].includes(category);
  if (category === 'plant' && (h < 60 || h > 200 || /christmas|tree|hanging|wall|bouquet|flower|set of/i.test(name || ''))) return { skip: 'not a floor plant' };
  if (!name || !image || !price || !w || !d || (needsHeight && !h)) return { skip: `missing fields (${JSON.stringify(raw)})` };

  return {
    id: url.match(/-(s?\d+)\/?$/)?.[1] ?? url,
    name, retailer: 'IKEA', url, imageUrl: image,
    price, currency: 'GBP', category,
    widthCm: w, depthCm: d, heightCm: h ?? null,
    description: (meta('og:description') || '').slice(0, 280),
  };
}

async function main() {
  await fs.mkdir(RAW, { recursive: true });
  const catalog = [];
  const seen = new Set();

  for (const [category, slugs] of Object.entries(CATEGORIES)) {
    const picks = [];
    const families = new Set();
    for (const slug of slugs) {
      let catHtml;
      try { catHtml = await get(`${BASE}/${LOCALE}/cat/${slug}/`); }
      catch (e) { console.warn(`! category ${category}/${slug}: ${e.message}`); continue; }
      const links = [...new Set([...catHtml.matchAll(/\/gb\/en\/p\/([a-z0-9-]+)\//g)].map(m => m[1]))];
      let n = 0;
      const quota = Math.ceil(PER / slugs.length) + 2; // a few spare in case some fail to parse
      for (const l of links) {
        const fam = l.split('-')[0];
        if (families.has(fam)) continue;
        families.add(fam); picks.push(l);
        if (++n >= quota) break;
      }
      if (n < quota) for (const l of links) {            // few families on this page: allow a second item per family
        if (picks.includes(l)) continue;
        picks.push(l);
        if (++n >= quota) break;
      }
    }
    console.log(`${category}: scraping up to ${picks.length}`);
    let got = 0;
    for (const slugP of picks) {
      if (got >= PER) break;
      const url = `${BASE}/${LOCALE}/p/${slugP}/`;
      if (seen.has(url)) continue;
      seen.add(url);
      try {
        const item = parseProduct(await get(url), url, category);
        if (item.skip) console.warn(`  skip ${slugP}: ${item.skip}`);
        else { catalog.push(item); got++; }
      } catch (e) { console.warn(`  ! ${e.message}`); }
    }
  }

  await fs.writeFile(OUT, JSON.stringify(catalog, null, 2));
  const counts = catalog.reduce((a, p) => ((a[p.category] = (a[p.category] || 0) + 1), a), {});
  console.log(`\nWrote ${catalog.length} items to data/catalog.json`, counts);
}

main().catch(e => { console.error(e); process.exit(1); });
