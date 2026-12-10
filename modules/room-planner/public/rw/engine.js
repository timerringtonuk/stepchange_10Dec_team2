// Talks to the server, lays the room out, and manages swaps. Pure data in, data out (no DOM).
import { buildLayout, dimsOf } from '../layout.js';
import { fits } from '../design.js';
import { WHO, STYLES, ROOMS, SIZES, SHAPES, budgetTier, collectionFor, BUDGET_TOP, styleById, roomById } from './data.js';

const catalogs = {};
export async function getCatalog(collection) {
  if (catalogs[collection]) return catalogs[collection];
  const r = await fetch('/api/catalog' + (collection === 'designer' ? '?collection=designer' : ''));
  return (catalogs[collection] = await r.json());
}

async function post(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}
export const analysePhoto = image => post('/api/analyze', { image });

// metres or feet or cm -> cm
const UNIT = { m: 100, cm: 1, ft: 30.48 };
export function roomFromOb(ob) {
  const u = UNIT[ob.dims.unit] || 100;
  const l = parseFloat(ob.dims.l) * u, w = parseFloat(ob.dims.w) * u, h = parseFloat(ob.dims.h) * u;
  const size = SIZES.find(s => s.id === ob.size) || SIZES[1];
  let [dw, dl] = size.dims.map(x => x * 100);
  if (ob.shape === 'square') dl = dw; else if (ob.shape === 'long') { dw *= 0.75; dl *= 1.25; }
  const width = w >= 150 ? Math.round(Math.min(w, l >= 150 ? w : w)) : Math.round(dw);
  const length = l >= 150 ? Math.round(l) : Math.round(dl);
  return { room: { widthCm: width, lengthCm: length }, ceilingCm: h >= 180 && h <= 600 ? Math.round(h) : 250 };
}

export function resolveOpenings(list, room) {
  const { widthCm: W, lengthCm: L } = room;
  return (list || []).map(o => {
    const len = o.wall === 'N' || o.wall === 'S' ? W : L, width = Math.min(o.width, len - 40);
    const offset = Math.max(10, o.pos === 'start' ? 30 : o.pos === 'end' ? len - width - 30 : (len - width) / 2);
    return { type: o.type, wall: o.wall, offset: Math.round(offset), width: Math.round(width), sill: o.type === 'window' ? 90 : 0, height: o.type === 'window' ? 130 : 205 };
  });
}

export function designName(ob) {
  const st = styleById(ob.styles[0]) || { adj: 'Considered', name: '' };
  const room = (roomById(ob.room) || { label: 'room' }).label;
  return `${st.adj} ${st.name} ${room.replace(/^./, c => c.toUpperCase())}`.replace(/\s+/g, ' ').trim();
}
function explanation(ob, design) {
  if (design.concept) return design.concept;
  const st = styleById(ob.styles[0]);
  const traits = st ? st.traits : 'a balanced mix of textures and tones';
  const room = (roomById(ob.room) || { label: 'room' }).label;
  return `We've combined ${traits} to create a ${(st?.adj || 'welcoming').toLowerCase()}, welcoming ${room} within your budget.`;
}

// Ask the server for a design, then lay it out.
export async function generateDesign(ob, { variant = 0, analysis = null, noAI = false } = {}) {
  const { room, ceilingCm } = roomFromOb(ob);
  const openings = resolveOpenings(ob.openings, room);
  const who = WHO.find(w => w.id === ob.who) || WHO[5];
  const limited = ob.budget >= BUDGET_TOP ? null : ob.budget;
  const body = {
    analysis: analysis || {}, room, variant, noAI, openings,
    collection: collectionFor(ob.budget),
    budget: { max: limited, tier: budgetTier(ob.budget) },
    styles: ob.styles.map(id => styleById(id)?.name).filter(Boolean),
    roomType: ob.room === 'other' ? 'other' : ob.room,
    otherLabel: 'room', extraCategories: ob.room === 'other' ? ['sofa', 'armchair', 'side_table', 'floor_lamp'] : [],
    who: who.personas, requirements: [...new Set([...(who.reqs || []), ...(ob.reqs || [])])], keep: ob.keep || [],
  };
  const rec = await post('/api/recommend', body);
  const d = {
    id: Date.now().toString(36), name: designName(ob), obSnapshot: structuredClone(ob), styles: [...ob.styles], roomType: body.roomType,
    budget: ob.budget, collection: body.collection, room, ceilingCm, openings, picks: rec.picks || [], concept: rec.concept || '',
    notes: { dropped: rec.dropped || [], missing: rec.missing || [], note: rec.note, windowCount: rec.windowCount }, variant,
    createdAt: Date.now(), updatedAt: Date.now(),
  };
  d.explain = explanation(ob, d);
  return relayout(d);
}

// Lay the picks out in the room; keeps the shopping list in step with what actually fitted.
export function relayout(d) {
  const res = buildLayout(d.room, d.picks, d.roomType === 'other' ? 'other' : d.roomType, { openings: d.openings, ceilingCm: d.ceilingCm });
  d.unplaced = [];
  d.picks = d.picks.filter(p => { const n = res.counts[p.id] || 0; if (!n) { d.unplaced.push(p.category); return false; } p.qty = n; return true; });
  d.items = res.items;
  return d;
}
export const total = d => d.picks.reduce((s, p) => s + p.price * (p.qty || 1), 0);
export const pieces = d => d.picks.reduce((s, p) => s + (p.qty || 1), 0);

// Alternatives for one pick: same category, fits the room, nearest in price first.
export async function alternativesFor(d, pick) {
  const cat = await getCatalog(d.collection);
  const used = new Set(d.picks.map(p => p.id));
  return cat.filter(p => p.category === pick.category && !used.has(p.id) && fits(p, d.room))
    .sort((a, b) => Math.abs(a.price - pick.price) - Math.abs(b.price - pick.price)).slice(0, 8);
}
export function swapPick(d, pick, next) {
  const i = d.picks.findIndex(p => p.id === pick.id); if (i < 0) return d;
  d.picks[i] = { ...next, qty: pick.qty, group: pick.group, reason: 'Swapped in by you.' };
  d.updatedAt = Date.now(); return relayout(d);
}
export function addPick(d, product, group) {
  if (d.picks.some(p => p.id === product.id)) return { d, added: false, why: 'already' };
  d.picks.push({ ...product, qty: 1, group: group || 'Furniture', reason: 'Added by you.' });
  d.updatedAt = Date.now();
  const before = d.picks.length; relayout(d);
  return { d, added: d.picks.length === before, why: d.picks.length === before ? '' : 'nospot' };
}
export { dimsOf };
