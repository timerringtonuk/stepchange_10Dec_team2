import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const MODEL = process.env.ROOM_PLANNER_MODEL || 'claude-sonnet-5-5';
const HAS_KEY = Boolean(process.env.ANTHROPIC_API_KEY);
const client = HAS_KEY ? new Anthropic() : null;

const CATEGORIES = ['sofa', 'armchair', 'coffee_table', 'side_table', 'tv_unit', 'bookcase', 'dresser', 'nightstand', 'bed', 'desk',
  'dining_table', 'dining_chair', 'office_chair', 'sideboard', 'console_table', 'wardrobe', 'pouffe',
  'floor_lamp', 'table_lamp', 'pendant_lamp', 'rug', 'curtains', 'cushion', 'mirror', 'wall_art', 'plant'];

// categories that take up floor space (the rest hang on walls, sit on furniture, or hang from the ceiling)
const FLOOR_CATS = new Set(['sofa', 'armchair', 'coffee_table', 'side_table', 'tv_unit', 'bookcase', 'dresser', 'nightstand', 'bed', 'desk',
  'dining_table', 'dining_chair', 'office_chair', 'sideboard', 'console_table', 'wardrobe', 'pouffe', 'floor_lamp', 'rug', 'plant']);
const GROUP = {
  sofa: 'Furniture', armchair: 'Furniture', coffee_table: 'Furniture', side_table: 'Furniture', tv_unit: 'Furniture', bookcase: 'Furniture',
  dresser: 'Furniture', nightstand: 'Furniture', bed: 'Furniture', desk: 'Furniture', dining_table: 'Furniture', dining_chair: 'Furniture',
  office_chair: 'Furniture', sideboard: 'Furniture', console_table: 'Furniture', wardrobe: 'Furniture', pouffe: 'Furniture',
  floor_lamp: 'Lighting', table_lamp: 'Lighting', pendant_lamp: 'Lighting',
  rug: 'Soft furnishings', curtains: 'Soft furnishings', cushion: 'Soft furnishings',
  mirror: 'Decor', wall_art: 'Decor', plant: 'Decor',
};

// The "design program": what a designer would put in each room, in priority order, as the room gets bigger.
// [category, distinct items, units of each, minimum room area in m²]
const PROGRAMS = {
  living_room: [
    ['sofa', 1, 1, 0], ['coffee_table', 1, 1, 0], ['tv_unit', 1, 1, 0], ['rug', 1, 1, 0], ['cushion', 2, 2, 0], ['wall_art', 2, 1, 0],
    ['floor_lamp', 1, 1, 8], ['curtains', 1, 2, 8], ['side_table', 1, 1, 10], ['plant', 1, 1, 10], ['armchair', 1, 1, 12], ['pendant_lamp', 1, 1, 12],
    ['table_lamp', 1, 1, 13], ['mirror', 1, 1, 14], ['bookcase', 1, 1, 14], ['pouffe', 1, 1, 16], ['wall_art', 1, 1, 16],
    ['console_table', 1, 1, 18], ['plant', 1, 1, 18], ['sideboard', 1, 1, 20],
  ],
  bedroom: [
    ['bed', 1, 1, 0], ['nightstand', 1, 2, 0], ['rug', 1, 1, 0], ['cushion', 2, 2, 0], ['wall_art', 2, 1, 0],
    ['table_lamp', 1, 2, 8], ['curtains', 1, 2, 8], ['dresser', 1, 1, 9], ['mirror', 1, 1, 10], ['floor_lamp', 1, 1, 11], ['wardrobe', 1, 1, 11],
    ['plant', 1, 1, 12], ['pendant_lamp', 1, 1, 12], ['pouffe', 1, 1, 14], ['armchair', 1, 1, 15], ['console_table', 1, 1, 18],
  ],
  dining_room: [
    ['dining_table', 1, 1, 0], ['dining_chair', 1, 4, 0], ['rug', 1, 1, 0], ['pendant_lamp', 1, 1, 0], ['wall_art', 2, 1, 0],
    ['curtains', 1, 2, 9], ['sideboard', 1, 1, 10], ['plant', 1, 1, 10], ['mirror', 1, 1, 12], ['floor_lamp', 1, 1, 14], ['console_table', 1, 1, 16],
  ],
  office: [
    ['desk', 1, 1, 0], ['office_chair', 1, 1, 0], ['bookcase', 1, 1, 6], ['rug', 1, 1, 6], ['wall_art', 1, 1, 0],
    ['floor_lamp', 1, 1, 8], ['table_lamp', 1, 1, 8], ['plant', 1, 1, 8], ['curtains', 1, 2, 9], ['armchair', 1, 1, 12], ['mirror', 1, 1, 12],
    ['sideboard', 1, 1, 14], ['pouffe', 1, 1, 14],
  ],
};
const ROOM_LABEL = { living_room: 'living room', bedroom: 'bedroom', dining_room: 'dining room', office: 'home office' };
const ESSENTIAL_COUNT = 3;   // the first few entries of a program are never dropped for space or budget

// Who the room is for: guidance for the designer, plus tweaks to what goes in the room.
const PERSONAS = {
  student: { label: 'a student', guide: 'Tight budget and small space: compact, multi-purpose, easy-to-assemble pieces; somewhere to study; durable and easy to move.' },
  young_pro: { label: 'a young professional', guide: 'Wants a stylish, grown-up look that still works in a smaller home; good for hosting friends; space-smart storage.' },
  couple: { label: 'a couple', guide: 'Comfort for two and a look they both like; cosy lighting; plenty of surfaces.' },
  family_young: { label: 'a family with young children', guide: 'Durable, wipe-clean or washable fabrics; rounded corners; generous low storage for toys; avoid fragile or glass pieces; keep floor space clear for play.' },
  family_teens: { label: 'a family with teenagers', guide: 'Robust, flexible furniture; room for several people to sit; storage and a place to study or hang out.' },
  wfh: { label: 'someone who works from home', guide: 'Needs a proper desk and comfortable chair, good task lighting, and storage to keep the work area tidy.' },
  housemates: { label: 'housemates sharing', guide: 'Practical, hard-wearing, neutral pieces that suit several people; no fuss.' },
  retired: { label: 'someone retired or downsizing', guide: 'Comfort and accessibility: seats at a good height, easy walkways, generous lighting, easy-to-reach storage.' },
  pets: { label: 'a household with pets', guide: 'Washable, tightly woven fabrics; avoid delicate or loose-woven materials; hard-wearing rugs; no easily-knocked decor.' },
};
function adjustForWho(entries, who, roomType, areaM2) {
  const has = c => entries.some(e => e.cat === c);
  const add = (cat, count, qty, at = ESSENTIAL_COUNT) => { if (!has(cat)) entries.splice(Math.min(at, entries.length), 0, { cat, count, qty }); };
  const workish = who.includes('wfh') || who.includes('student');
  if (workish && ['living_room', 'bedroom', 'dining_room'].includes(roomType) && areaM2 >= (who.includes('student') ? 8 : 10)) { add('desk', 1, 1); add('office_chair', 1, 1, ESSENTIAL_COUNT + 1); }
  if (who.includes('retired')) { add('floor_lamp', 1, 1); add('table_lamp', 1, 1); }
  if (who.includes('family_young') || who.includes('family_teens')) {
    if (roomType === 'living_room') { add('bookcase', 1, 1); if (areaM2 >= 12) add('sideboard', 1, 1); }
    if (roomType === 'bedroom') add('dresser', 1, 1);
  }
  return entries;
}

function programFor({ roomType, areaM2, extras, gaps, windowCount, who = [] }) {
  let entries;
  if (PROGRAMS[roomType]) entries = PROGRAMS[roomType].filter(e => areaM2 >= e[3]).map(e => ({ cat: e[0], count: e[1], qty: e[2] }));
  else {
    const core = [...new Set([...extras, ...gaps])].filter(c => CATEGORIES.includes(c));
    const seed = core.length ? core : ['sofa', 'armchair', 'side_table', 'floor_lamp'];
    entries = seed.map(c => ({ cat: c, count: 1, qty: c === 'nightstand' ? 2 : c === 'dining_chair' ? 2 : 1 }));
    const has = c => seed.includes(c);
    const decor = [['rug', 1, 1, 6], ['wall_art', 2, 1, 0], ['plant', 1, 1, 8], ['curtains', 1, 2, 8], ['pendant_lamp', 1, 1, 12], ['mirror', 1, 1, 12]];
    if (has('sofa') || has('armchair')) decor.push(['cushion', 2, 2, 0]);
    for (const [c, n, q, m] of decor) if (areaM2 >= m && !has(c)) entries.push({ cat: c, count: n, qty: q });
  }
  // merge duplicate categories (e.g. a second plant in a big room)
  const merged = [];
  for (const e of entries) {
    const m = merged.find(x => x.cat === e.cat);
    if (m) m.count += e.count; else merged.push({ ...e });
  }
  adjustForWho(merged, who, roomType, areaM2);
  // curtains need a window: one pair per window
  const out = [];
  for (const e of merged) {
    if (e.cat === 'curtains') { if (!windowCount) continue; e.qty = 2 * Math.min(windowCount, 3); }
    out.push(e);
  }
  return out;
}

function loadCatalog() {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'catalog.json'), 'utf8')); }
  catch { return []; }
}

const app = express();
app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules', 'three')));

// ---- helpers ----
function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end < 0) throw new Error('Model did not return JSON');
  return JSON.parse(text.slice(start, end + 1));
}

// Claude occasionally returns JSON with an unescaped quote in a sentence; salvage the picks rather than failing the request.
function parseDesign(text) {
  try { return extractJson(text); } catch { /* fall through to the tolerant parse */ }
  const concept = (text.match(/"concept"\s*:\s*"((?:[^"\\]|\\.)*)"/) || [])[1] || '';
  const picks = [...text.matchAll(/"id"\s*:\s*"([^"]+)"\s*,\s*"reason"\s*:\s*"((?:[^"\\]|\\.)*)/g)].map(m => ({ id: m[1], reason: m[2].replace(/\\"/g, '"') }));
  if (!picks.length) throw new Error('The designer returned an unreadable answer: please try again.');
  return { concept, picks };
}

function fits(p, room) {
  const { widthCm: W, lengthCm: L } = room;
  if (!FLOOR_CATS.has(p.category)) {
    if (p.category === 'pendant_lamp') return Math.max(p.widthCm, p.depthCm) <= Math.min(W, L) * 0.5;
    if (p.category === 'wall_art' || p.category === 'mirror') return p.widthCm <= Math.max(W, L) * 0.6;
    return true;
  }
  if (p.category === 'plant' || p.category === 'floor_lamp') return Math.max(p.widthCm, p.depthCm) <= Math.min(W, L) * 0.3;
  const fitsFlat = (p.widthCm <= W && p.depthCm <= L) || (p.widthCm <= L && p.depthCm <= W);
  const maxShare = p.category === 'rug' ? 0.7 : 0.3;
  return fitsFlat && (p.widthCm * p.depthCm) / (W * L) <= maxShare;
}

const lineTotal = x => x.product.price * x.qty;
const totalOf = list => list.reduce((s, x) => s + lineTotal(x), 0);

// Bring a basket under a total budget: first swap the biggest lines for slightly cheaper alternatives,
// then drop the lowest-priority extras. Returns the names of categories dropped.
function fitBudget(list, max, pool) {
  let guard = 400;
  while (totalOf(list) > max && guard-- > 0) {
    let swapped = false;
    for (const x of [...list].sort((a, b) => lineTotal(b) - lineTotal(a))) {
      const alts = pool.filter(p => p.category === x.product.category && p.price < x.product.price && !list.some(y => y.product.id === p.id))
        .sort((a, b) => b.price - a.price);
      if (alts.length) { x.product = alts[0]; x.reason = 'A good-value alternative chosen to keep the room within your budget.'; swapped = true; break; }
    }
    if (!swapped) break;
  }
  const dropped = [];
  while (totalOf(list) > max) {
    const idx = [...list.keys()].reverse().find(i => i >= ESSENTIAL_COUNT);
    if (idx === undefined) break;
    dropped.push(list[idx].product.category); list.splice(idx, 1);
  }
  return dropped;
}

// ---- routes ----
app.get('/api/status', (_req, res) => {
  res.json({ hasKey: HAS_KEY, model: MODEL, catalogSize: loadCatalog().length });
});

app.get('/api/catalog', (_req, res) => res.json(loadCatalog()));

// Photo -> style analysis
app.post('/api/analyze', async (req, res) => {
  try {
    if (!HAS_KEY) return res.status(400).json({ error: 'ANTHROPIC_API_KEY is not set. Add it to .env and restart.' });
    const { image } = req.body; // data URL
    const m = /^data:(image\/(?:jpeg|png|gif|webp));base64,(.+)$/.exec(image || '');
    if (!m) return res.status(400).json({ error: 'Send a JPEG/PNG/WebP image as a data URL.' });

    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 1200,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } },
          { type: 'text', text:
`You are an interior designer analysing a photo of a room. Return ONLY a JSON object, no prose:
{
  "roomType": "living room | bedroom | office | dining room | other",
  "style": "short style label, e.g. 'light Scandinavian'",
  "palette": ["3-5 dominant color names"],
  "summary": "2 sentences describing the room and its mood",
  "existingFurniture": ["items already visible"],
  "gaps": ["furniture categories that would improve the room, ordered by priority, chosen ONLY from: ${CATEGORIES.join(', ')}"],
  "estimatedDimensions": { "widthCm": number, "lengthCm": number }
}
Estimate dimensions roughly from visible cues (doors ~200cm tall, sofas ~200cm wide). Do not suggest categories for items already in the room unless they look inadequate.` },
        ],
      }],
    });
    const text = msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
    const analysis = extractJson(text);
    analysis.gaps = (analysis.gaps || []).filter(g => CATEGORIES.includes(g));
    res.json(analysis);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// Brief (room, styles, budget, photo notes) -> a designed set of products with a concept
app.post('/api/recommend', async (req, res) => {
  try {
    const { analysis = {}, room, styles = [], roomType = 'other', otherLabel = '', extraCategories = [], variant = 0, openings = [], who = [] } = req.body;
    const budget = req.body.budget && typeof req.body.budget === 'object' ? req.body.budget : { max: Number(req.body.budget) || null };
    if (!room?.widthCm || !room?.lengthCm) return res.status(400).json({ error: 'room.widthCm and room.lengthCm are required' });

    const catalog = loadCatalog();
    if (!catalog.length) return res.status(500).json({ error: 'Catalog is empty. Run `npm run scrape` first.' });

    const areaM2 = (room.widthCm * room.lengthCm) / 10000;
    const windowCount = openings.filter(o => o.type === 'window').length;
    const roomLabel = ROOM_LABEL[roomType] || otherLabel || 'room';
    let program = programFor({ roomType, areaM2, extras: extraCategories, gaps: analysis.gaps || [], windowCount, who });

    const pool = catalog.filter(p => program.some(e => e.cat === p.category) && fits(p, room));
    const perCat = {};
    const shortlist = pool.filter(p => (perCat[p.category] = (perCat[p.category] || 0) + 1) <= 9);
    if (!shortlist.length) return res.json({ picks: [], note: 'Nothing in the catalog fits that room.' });
    const missing = program.filter(e => !shortlist.some(p => p.category === e.cat)).map(e => e.cat);
    program = program.filter(e => shortlist.some(p => p.category === e.cat));

    const AI = HAS_KEY && !req.body.noAI;   // noAI: deterministic picks, used for layout tests
    let concept = '';
    let chosen = []; // [{product, reason, qty}]
    if (AI) {
      const brief = program.map(e => `${e.cat}: choose ${e.count} different item${e.count > 1 ? 's' : ''}${e.qty > 1 ? ` (we will buy ${e.qty} of each)` : ''}`).join('\n');
      const prefs = styles.length ? `The customer's preferred styles: ${styles.join(', ')}.` : `The customer is not sure of their style: follow the style visible in their photo if there is one, otherwise choose a timeless, cohesive look.`;
      const people = who.filter(w => PERSONAS[w]);
      const whoLine = people.length ? `Who it is for: ${people.map(w => PERSONAS[w].label).join(' and ')}. Design guidance: ${people.map(w => PERSONAS[w].guide).join(' ')}` : '';
      const budgetLine = budget.max ? `Total budget for the whole room: £${budget.max}${budget.tier ? ` (${budget.tier} tier)` : ''}. The sum of price x quantity of everything you pick MUST stay under this; spend more on the pieces that matter most (sofa, bed, table) and less on accessories.` : 'No budget limit: choose the best pieces for the look.';
      const msg = await client.messages.create({
        model: MODEL,
        max_tokens: 3000,
        messages: [{
          role: 'user',
          content:
`You are a senior interior designer furnishing a ${roomLabel} of ${room.widthCm}x${room.lengthCm} cm (${areaM2.toFixed(1)} m²) with products from a UK retailer. Prices are in GBP.
${prefs}
${whoLine}
Photo analysis (may be empty): ${JSON.stringify({ style: analysis.style, palette: analysis.palette, summary: analysis.summary })}
${budgetLine}

Design brief, pick from the shortlist below (every item already fits the room):
${brief}

Think like a designer: one coherent palette and material story across the whole room (wood tones, metals, fabric colours); a clear focal point; layers of texture; accessories (cushions, art, plant, lamps) that pick up accent colours from the main pieces. ${variant ? `Offer a genuinely different design than the obvious first choice (alternative #${variant + 1}).` : ''}

Return ONLY valid JSON (never use double quote characters inside the text values; write inches or measurements in words):
{"concept":"2-3 sentences describing the design idea: mood, palette, focal point","picks":[{"id":"...","reason":"one sentence on the role this piece plays and why it fits"}]}

Shortlist (id | category | name | price | size cm):
${shortlist.map(p => `${p.id} | ${p.category} | ${p.name} | £${p.price} | ${p.widthCm}x${p.depthCm}${p.heightCm ? 'x' + p.heightCm : ''}`).join('\n')}`,
        }],
      });
      const parsed = parseDesign(msg.content.filter(b => b.type === 'text').map(b => b.text).join(''));
      concept = parsed.concept || '';
      const byId = new Map(shortlist.map(p => [p.id, p]));
      for (const x of parsed.picks || []) {
        const p = byId.get(x.id), e = p && program.find(e => e.cat === p.category);
        if (p && e && !chosen.some(c => c.product.id === p.id) && chosen.filter(c => c.product.category === p.category).length < e.count) chosen.push({ product: p, reason: x.reason });
      }
    }
    // fill anything missing (or everything, in no-key demo mode)
    for (const e of program) {
      const have = chosen.filter(c => c.product.category === e.cat).length;
      const opts = shortlist.filter(s => s.category === e.cat && !chosen.some(c => c.product.id === s.id));
      for (let i = have; i < e.count && opts.length; i++) {
        const p = opts[((AI ? 0 : Number(variant) || 0) + (i - have)) % opts.length];
        opts.splice(opts.indexOf(p), 1);
        chosen.push({ product: p, reason: AI ? 'A good fit for the room and the rest of the scheme.' : '(demo mode, no AI) Fits the room dimensions.' });
      }
    }
    // order by program priority
    const prio = c => program.findIndex(e => e.cat === c);
    chosen.sort((a, b) => prio(a.product.category) - prio(b.product.category));

    // quantities
    const table = chosen.find(x => x.product.category === 'dining_table')?.product;
    for (const x of chosen) {
      const e = program.find(e => e.cat === x.product.category);
      x.qty = e.qty;
      if (x.product.category === 'dining_chair') x.qty = table ? (Math.max(table.widthCm, table.depthCm) >= 170 ? 6 : 4) : 4;
    }

    // keep the floor from feeling crowded: ~40% of the floor for furniture (rugs, plants, lamps excluded)
    const floorBudget = room.widthCm * room.lengthCm * 0.4;
    let used = 0;
    const kept = [], dropped = [];
    chosen.forEach((x, i) => {
      const c = x.product.category;
      const area = FLOOR_CATS.has(c) && !['rug', 'plant', 'floor_lamp'].includes(c) ? x.product.widthCm * x.product.depthCm * x.qty : 0;
      if (i >= ESSENTIAL_COUNT && used + area > floorBudget) { dropped.push(c); return; }
      used += area; kept.push(x);
    });

    // budget
    let budgetInfo = null;
    if (budget.max) {
      const dropBudget = fitBudget(kept, budget.max, shortlist);
      dropped.push(...dropBudget);
      budgetInfo = { max: budget.max, total: Math.round(totalOf(kept) * 100) / 100, within: totalOf(kept) <= budget.max, tier: budget.tier || null };
    }

    const picks = kept.map(x => ({ ...x.product, reason: x.reason, qty: x.qty, group: GROUP[x.product.category] }));
    res.json({ picks, concept, dropped, missing, budget: budgetInfo, windowCount });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

app.listen(PORT, () => {
  console.log(`room-planner on http://localhost:${PORT}  (key: ${HAS_KEY ? 'yes' : 'NO - demo mode'}, model: ${MODEL})`);
});
