import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { CATEGORIES, PERSONAS, REQUIREMENTS, prepare, finalize } from './public/design.js';
import { DESIGNER_CATALOG } from './public/designer-catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const MODEL = process.env.ROOM_PLANNER_MODEL || 'claude-sonnet-5-5';
const HAS_KEY = Boolean(process.env.ANTHROPIC_API_KEY);
const client = HAS_KEY ? new Anthropic() : null;



function loadCatalog() {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'catalog.json'), 'utf8')); }
  catch { return []; }
}

const app = express();
app.use(express.json({ limit: '15mb' }));
app.get('/classic', (_req, res) => res.redirect('/classic.html'));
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


// ---- routes ----
app.get('/api/status', (_req, res) => {
  res.json({ hasKey: HAS_KEY, model: MODEL, catalogSize: loadCatalog().length });
});

app.get('/api/catalog', (req, res) => res.json(req.query.collection === 'designer' ? DESIGNER_CATALOG : loadCatalog()));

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
    const designer = req.body.collection === 'designer';
    const prep = prepare(designer ? DESIGNER_CATALOG : loadCatalog(), req.body);
    if (prep.error) return res.status(prep.error.status).json({ error: prep.error.message });
    if (prep.early) return res.json(prep.early);
    const { analysis, room, styles, who, requirements, budget, areaM2, roomLabel, program, shortlist } = prep;
    const variant = req.body.variant || 0;

    const AI = HAS_KEY && !req.body.noAI;   // noAI: deterministic picks, used for layout tests
    let concept = '';
    let chosen = []; // [{product, reason}]
    if (AI) {
      const brief = program.map(e => `${e.cat}: choose ${e.count} different item${e.count > 1 ? 's' : ''}${e.qty > 1 ? ` (we will buy ${e.qty} of each)` : ''}`).join('\n');
      const prefs = styles.length ? `The customer's preferred styles: ${styles.join(', ')}.` : `The customer is not sure of their style: follow the style visible in their photo if there is one, otherwise choose a timeless, cohesive look.`;
      const people = who.filter(w => PERSONAS[w]);
      const reqs = (requirements || []).filter(r => REQUIREMENTS[r]).map(r => REQUIREMENTS[r].guide);
      const whoLine = [people.length ? `Who it is for: ${people.map(w => PERSONAS[w].label).join(' and ')}. Design guidance: ${people.map(w => PERSONAS[w].guide).join(' ')}` : '', ...reqs].filter(Boolean).join('\n');
      const budgetLine = budget.max ? `Total budget for the whole room: £${budget.max}${budget.tier ? ` (${budget.tier} tier)` : ''}. The sum of price x quantity of everything you pick MUST stay under this; spend more on the pieces that matter most (sofa, bed, table) and less on accessories.` : 'No budget limit: choose the best pieces for the look.';
      const msg = await client.messages.create({
        model: MODEL,
        max_tokens: 3000,
        messages: [{
          role: 'user',
          content:
`You are a senior interior designer furnishing a ${roomLabel} of ${room.widthCm}x${room.lengthCm} cm (${areaM2.toFixed(1)} m²) with products from ${designer ? 'an illustrative premium designer collection (fictional brands; think bespoke, made-to-order, exclusive)' : 'a UK retailer'}. Prices are in GBP.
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
    res.json({ ...finalize(prep, chosen, { AI, variant }), concept });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

app.listen(PORT, () => {
  console.log(`room-planner on http://localhost:${PORT}  (key: ${HAS_KEY ? 'yes' : 'NO - demo mode'}, model: ${MODEL})`);
});
