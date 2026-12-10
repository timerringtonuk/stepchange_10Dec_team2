import { buildLayout, dimsOf } from './layout.js';
import { createViewer } from './render3d.js';
import { themeFor } from './styledata.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// style card images: bundled as data URIs in the offline demo, files on the server otherwise
const styleImg = id => (window.__DEMO_IMG && window.__DEMO_IMG[id]) || `/styles/${id}.jpg`;
const gbp = n => '£' + Number(n).toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

// ---------- static data ----------
const STYLES = [
  { id: 'modern', label: 'Modern', traits: 'Clean lines, functional furniture', colors: 'White, grey, black' },
  { id: 'minimalist', label: 'Minimalist', traits: 'Simplicity, uncluttered spaces', colors: 'White, beige, neutral' },
  { id: 'scandinavian', label: 'Scandinavian', traits: 'Light wood, cosy, functional', colors: 'Cream, white, light grey' },
  { id: 'japandi', label: 'Japandi', traits: 'Japanese simplicity meets Scandinavian warmth', colors: 'Beige, brown, sage' },
  { id: 'industrial', label: 'Industrial', traits: 'Exposed brick, metal, raw finishes', colors: 'Charcoal, black, rust' },
  { id: 'bohemian', label: 'Bohemian', traits: 'Layered textures, patterns, plants', colors: 'Terracotta, mustard, olive' },
  { id: 'mid-century', label: 'Mid-Century Modern', traits: 'Retro furniture, geometric shapes', colors: 'Teal, walnut, orange' },
  { id: 'luxury', label: 'Contemporary Luxury', traits: 'Premium materials, elegant finishes', colors: 'Cream, gold, charcoal' },
  { id: 'traditional', label: 'Traditional', traits: 'Classic furniture, timeless details', colors: 'Burgundy, navy, cream' },
  { id: 'coastal', label: 'Coastal', traits: 'Airy, relaxed, seaside-inspired', colors: 'White, blue, sand' },
  { id: 'farmhouse', label: 'Modern Farmhouse', traits: 'Rustic warmth with modern finishes', colors: 'White, oak, black' },
  { id: 'maximalist', label: 'Maximalist', traits: 'Bold colours, patterns, statement pieces', colors: 'Emerald, pink, gold' },
];
const ROOMS = [
  { id: 'living_room', label: 'Living room', icon: '🛋️' },
  { id: 'bedroom', label: 'Bedroom', icon: '🛏️' },
  { id: 'dining_room', label: 'Dining room', icon: '🍽️' },
  { id: 'office', label: 'Home office', icon: '💻' },
  { id: 'other', label: 'Other', icon: '✨' },
];
const CAT_LABELS = {
  sofa: 'Sofa', armchair: 'Armchair', coffee_table: 'Coffee table', side_table: 'Side table', tv_unit: 'TV unit', bookcase: 'Bookcase',
  dresser: 'Chest of drawers', nightstand: 'Bedside table', bed: 'Bed', desk: 'Desk', dining_table: 'Dining table', dining_chair: 'Dining chair',
  office_chair: 'Desk chair', sideboard: 'Sideboard', console_table: 'Console table', wardrobe: 'Wardrobe', pouffe: 'Pouffe / footstool',
  floor_lamp: 'Floor lamp', table_lamp: 'Table lamp', pendant_lamp: 'Pendant light', rug: 'Rug', curtains: 'Curtains', cushion: 'Cushion',
  mirror: 'Mirror', wall_art: 'Wall art', plant: 'Plant',
};
// the user can pick these when furnishing an "Other" room
const OTHER_CHOICES = ['sofa', 'armchair', 'side_table', 'bed', 'desk', 'bookcase', 'dresser', 'wardrobe', 'sideboard', 'console_table', 'dining_table', 'floor_lamp', 'rug'];
const GROUP_ORDER = ['Furniture', 'Lighting', 'Soft furnishings', 'Decor'];
const WHO = [
  { id: 'student', label: 'Student', icon: '🎓', blurb: 'Compact, flexible, easy on the wallet' },
  { id: 'young_pro', label: 'Young professional', icon: '💼', blurb: 'Stylish, social, space-smart' },
  { id: 'couple', label: 'Couple', icon: '💑', blurb: 'Comfort and a shared look' },
  { id: 'family_young', label: 'Family with young children', icon: '🧸', blurb: 'Durable, safe, lots of storage' },
  { id: 'family_teens', label: 'Family with teenagers', icon: '🎧', blurb: 'Robust, flexible, room to hang out' },
  { id: 'wfh', label: 'Working from home', icon: '💻', blurb: 'A proper desk and good lighting' },
  { id: 'housemates', label: 'Sharing with housemates', icon: '🏠', blurb: 'Practical, hard-wearing, no fuss' },
  { id: 'retired', label: 'Retired / downsizing', icon: '🌿', blurb: 'Comfortable, accessible, well lit' },
  { id: 'pets', label: 'Have pets', icon: '🐾', blurb: 'Washable, scratch-friendly materials' },
];
// slider positions (null = no limit)
const BUDGET_STEPS = [300, 500, 750, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 7500, 10000, null];
const TIER_HINT = {
  Essentials: 'Smart basics: the essentials plus a few finishing touches.',
  Comfortable: 'A well-rounded, good-value room with layered extras.',
  Premium: 'Better materials, more pieces and a fuller scheme.',
  Luxury: 'Best-in-range pieces and a rich, layered finish.',
  none: "No cap: we'll choose the best fit for your style.",
};
const tierFor = max => max == null ? null : max < 1000 ? 'Essentials' : max < 2500 ? 'Comfortable' : max < 5000 ? 'Premium' : 'Luxury';
const WALL_LABEL = { N: 'Back wall', W: 'Left wall', E: 'Right wall', S: 'Front wall' };
const POS_LABEL = { start: 'near start', center: 'centre', end: 'near end' };
const STEP_NAMES = ['About you', 'Budget', 'Style', 'Room', 'Photo & size', 'Your room'];
const CM_PER = { cm: 1, m: 100, ft: 30.48 };

// ---------- state ----------
let opId = 1;
const state = {
  step: 1, who: new Set(), styles: new Set(), notSure: false, roomType: null, otherLabel: '', otherCats: new Set(),
  room: null, ceilingCm: 250, budget: { id: 'slider', max: 2000, tier: 'Comfortable' }, image: null, status: { hasKey: false },
  openings: [{ id: opId++, type: 'window', wall: 'W', pos: 'center', width: 140 }, { id: opId++, type: 'door', wall: 'S', pos: 'end', width: 90 }],
  analysis: {}, analysisNote: '', picks: [], items: [], selected: null, variant: 0, tab: '3d', concept: '', recNotes: {}, budgetInfo: null,
};
let viewer = null;

// ---------- navigation ----------
function show(step) {
  state.step = step;
  for (let i = 1; i <= 6; i++) $('step' + i).hidden = i !== step;
  $('progress').innerHTML = STEP_NAMES.map((n, i) => `<li class="${i + 1 === step ? 'on' : i + 1 < step ? 'done' : ''}">${i + 1}. ${n}</li>`).join('');
  scrollTo(0, 0);
}
document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => show(+b.dataset.back));

fetch('/api/status').then(r => r.json()).then(s => {
  state.status = s;
  const msgs = [];
  if (window.__DEMO__) msgs.push('Offline demo: furniture is picked by simple rules from a small sample of IKEA UK products. The full app uses Claude to design the room and read your photo.');
  else if (!s.hasKey) msgs.push('No ANTHROPIC_API_KEY set: photo analysis is off and suggestions use a simple fallback (no style matching). Add the key to .env and restart.');
  if (!s.catalogSize) msgs.push('Catalog is empty: run <code>npm run scrape</code>.');
  if (msgs.length) { $('banner').innerHTML = msgs.join('<br>'); $('banner').style.display = 'block'; }
});

// ---------- step 1: style ----------
function renderStyles() {
  $('styleGrid').innerHTML = STYLES.map(s => `
    <button class="opt ${state.styles.has(s.id) ? 'on' : ''}" data-id="${s.id}">
      <img src="${styleImg(s.id)}" alt="Example ${esc(s.label)} room" loading="lazy">
      <b>${s.label}</b><span class="d">${s.traits}</span><span class="c">${s.colors}</span></button>`).join('') +
    `<button class="opt ${state.notSure ? 'on' : ''}" data-id="__notsure"><div class="ph">🤷</div><b>I'm not sure</b><span class="d">We'll follow your photo, or pick a timeless look</span></button>`;
  $('styleGrid').querySelectorAll('.opt').forEach(b => b.onclick = () => {
    const id = b.dataset.id;
    if (id === '__notsure') { state.notSure = !state.notSure; if (state.notSure) state.styles.clear(); }
    else { state.notSure = false; state.styles.has(id) ? state.styles.delete(id) : state.styles.add(id); }
    renderStyles();
  });
}
$('next1').onclick = () => {
  if (!state.styles.size && !state.notSure) state.notSure = true; // nothing chosen = not sure
  show(4);
};

// ---------- step 2: room type ----------
function renderRooms() {
  $('roomGrid').innerHTML = ROOMS.map(r => `<button class="opt ${state.roomType === r.id ? 'on' : ''}" data-id="${r.id}"><div class="ph" style="aspect-ratio:auto;padding:14px 0">${r.icon}</div><b>${r.label}</b></button>`).join('');
  $('roomGrid').querySelectorAll('.opt').forEach(b => b.onclick = () => { state.roomType = b.dataset.id; $('err2').textContent = ''; renderRooms(); });
  $('otherBox').hidden = state.roomType !== 'other';
  $('otherCats').innerHTML = OTHER_CHOICES.map(id => `<button class="chip ${state.otherCats.has(id) ? 'on' : ''}" data-id="${id}">${CAT_LABELS[id]}</button>`).join('');
  $('otherCats').querySelectorAll('.chip').forEach(b => b.onclick = () => { state.otherCats.has(b.dataset.id) ? state.otherCats.delete(b.dataset.id) : state.otherCats.add(b.dataset.id); renderRooms(); });
}
$('otherLabel').oninput = e => { state.otherLabel = e.target.value; };
$('next2').onclick = () => {
  if (!state.roomType) return $('err2').textContent = 'Pick a room type to continue.';
  show(5); renderOpenings();
};

// ---------- step 3: dimensions + openings ----------
function previewRoom() {
  const u = CM_PER[$('unit').value], w = parseFloat($('w').value) * u, l = parseFloat($('l').value) * u;
  return { widthCm: w >= 100 ? Math.round(w) : 400, lengthCm: l >= 100 ? Math.round(l) : 500 };
}
function resolveOpenings(room = state.room) {
  const { widthCm: W, lengthCm: L } = room;
  return state.openings.map(o => {
    const len = o.wall === 'N' || o.wall === 'S' ? W : L, width = Math.min(o.width, len - 40);
    const offset = Math.max(10, o.pos === 'start' ? 30 : o.pos === 'end' ? len - width - 30 : (len - width) / 2);
    return { type: o.type, wall: o.wall, offset: Math.round(offset), width: Math.round(width), sill: o.type === 'window' ? 90 : 0, height: o.type === 'window' ? 130 : 205 };
  });
}
function updateArea() {
  const u = CM_PER[$('unit').value], w = parseFloat($('w').value) * u, l = parseFloat($('l').value) * u;
  $('areaNote').textContent = w > 0 && l > 0 ? `That's about ${(w * l / 10000).toFixed(1)} m² (${(w * l / 929.03).toFixed(0)} sq ft).` : '';
  renderOpPlan();
}
['w', 'l', 'unit'].forEach(id => $(id).addEventListener('input', updateArea));
$('unit').addEventListener('change', () => {
  const to = $('unit').value, from = $('unit').dataset.prev || 'm';
  for (const id of ['w', 'l', 'ceil']) {
    const v = parseFloat($(id).value);
    if (v > 0) $(id).value = +(v * CM_PER[from] / CM_PER[to]).toFixed(to === 'cm' ? 0 : 2);
  }
  $('unit').dataset.prev = to; updateArea();
});
$('unit').dataset.prev = 'm';

function renderOpPlan() {
  const r = previewRoom(), pad = Math.max(r.widthCm, r.lengthCm) * 0.06;
  const sw = Math.max(r.widthCm, r.lengthCm) / 60;
  let h = `<rect x="0" y="0" width="${r.widthCm}" height="${r.lengthCm}" fill="#fff" stroke="#333" stroke-width="${sw * 0.6}"/>`;
  for (const o of resolveOpenings(r)) {
    const horiz = o.wall === 'N' || o.wall === 'S';
    const x1 = horiz ? o.offset : o.wall === 'W' ? 0 : r.widthCm, y1 = horiz ? (o.wall === 'N' ? 0 : r.lengthCm) : o.offset;
    const x2 = horiz ? o.offset + o.width : x1, y2 = horiz ? y1 : o.offset + o.width;
    if (o.type === 'window') h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#8CA3B0" stroke-width="${sw * 1.8}"/>`;
    else {
      h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#C56E4E" stroke-width="${sw * 1.8}"/>`;
      const inward = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] }[o.wall];
      // quarter-circle swing: hinge at the start of the opening, door open into the room
      const ex = x1 + inward[0] * o.width, ey = y1 + inward[1] * o.width;
      h += `<path d="M ${x1} ${y1} L ${ex} ${ey}" stroke="#C56E4E" stroke-width="${sw * 0.35}" fill="none"/>`;
      h += `<path d="M ${ex} ${ey} A ${o.width} ${o.width} 0 0 ${(horiz ? (o.wall === 'N' ? 0 : 1) : (o.wall === 'W' ? 1 : 0))} ${x2} ${y2}" fill="none" stroke="#C56E4E" stroke-width="${sw * 0.35}" stroke-dasharray="${sw * 1.4} ${sw * 1.4}"/>`;
    }
  }
  $('opPlan').setAttribute('viewBox', `${-pad} ${-pad} ${r.widthCm + pad * 2} ${r.lengthCm + pad * 2}`);
  $('opPlan').innerHTML = h;
}
function renderOpenings() {
  $('opList').innerHTML = state.openings.length ? state.openings.map(o => `
    <div class="opRow"><span>${o.type === 'window' ? '🪟 Window' : '🚪 Door'} · ${WALL_LABEL[o.wall]} · ${POS_LABEL[o.pos]}</span>
      <span><input type="number" min="60" max="400" value="${o.width}" data-id="${o.id}" title="width in cm" style="width:60px"> cm
      <button class="x" data-id="${o.id}" title="Remove">✕</button></span></div>`).join('')
    : '<div class="muted">None added: furniture can go anywhere and there will be no curtains.</div>';
  $('opList').querySelectorAll('.x').forEach(b => b.onclick = () => { state.openings = state.openings.filter(o => o.id !== +b.dataset.id); renderOpenings(); });
  $('opList').querySelectorAll('input').forEach(i => i.onchange = () => { const o = state.openings.find(o => o.id === +i.dataset.id); o.width = Math.max(60, Math.min(400, +i.value || o.width)); renderOpenings(); });
  renderOpPlan();
}
$('opAddBtn').onclick = () => {
  const type = $('opType').value;
  state.openings.push({ id: opId++, type, wall: $('opWall').value, pos: $('opPos').value, width: type === 'door' ? 90 : 140 });
  renderOpenings();
};
// ---------- step 1: who ----------
function renderWho() {
  $('whoGrid').innerHTML = WHO.map(w => `<button class="opt ${state.who.has(w.id) ? 'on' : ''}" data-id="${w.id}"><span class="ic2">${w.icon}</span><b>${w.label}</b><span class="d">${w.blurb}</span></button>`).join('');
  $('whoGrid').querySelectorAll('.opt').forEach(b => b.onclick = () => { state.who.has(b.dataset.id) ? state.who.delete(b.dataset.id) : state.who.add(b.dataset.id); renderWho(); });
}
$('nextWho').onclick = () => show(2);

// ---------- step 2: budget slider ----------
function applyBudget(idx) {
  const max = BUDGET_STEPS[idx], tier = tierFor(max);
  state.budget = { id: 'slider', max, tier };
  $('budgetValue').textContent = max == null ? 'No limit' : gbp(max);
  $('budgetTier').textContent = max == null ? 'Show me the best fit' : tier;
  $('budgetHint').textContent = TIER_HINT[tier || 'none'];
}
$('budgetSlider').oninput = e => applyBudget(+e.target.value);
$('nextBudget').onclick = () => show(3);

// ---------- step 5: photo ----------
$('drop').onclick = () => $('file').click();
$('drop').ondragover = e => e.preventDefault();
$('drop').ondrop = e => { e.preventDefault(); loadFile(e.dataTransfer.files[0]); };
$('file').onchange = e => loadFile(e.target.files[0]);
function loadFile(f) {
  if (!f) return;
  const img = new Image();
  img.onload = () => {
    const max = 1600, s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = img.width * s; c.height = img.height * s;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    state.image = c.toDataURL('image/jpeg', 0.85);
    $('preview').src = state.image; $('preview').hidden = false; $('drop').hidden = true;
  };
  img.onerror = () => { $('err5').textContent = 'Could not read that image: try a JPEG or PNG.'; };
  img.src = URL.createObjectURL(f);
}
$('create').onclick = () => {
  const u = CM_PER[$('unit').value];
  const w = parseFloat($('w').value) * u, l = parseFloat($('l').value) * u;
  if (!(w >= 150 && l >= 150)) return $('err5').textContent = 'Enter a width and length of at least 1.5 m (5 ft).';
  if (w > 3000 || l > 3000) return $('err5').textContent = 'That looks too large: check the units.';
  $('err5').textContent = '';
  state.room = { widthCm: Math.round(w), lengthCm: Math.round(l) };
  const c = parseFloat($('ceil').value) * u;
  state.ceilingCm = c >= 180 && c <= 600 ? Math.round(c) : 250;
  generate(true);
};

// ---------- generate ----------
async function api(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}
const loading = msg => { $('loading').hidden = !msg; if (msg) $('loadMsg').textContent = msg; };

async function recommend() {
  return api('/api/recommend', {
    analysis: state.analysis, room: state.room, variant: state.variant,
    budget: { max: state.budget.max, tier: state.budget.tier },
    openings: resolveOpenings(),
    styles: state.notSure ? [] : [...state.styles].map(id => STYLES.find(s => s.id === id)?.label || id),
    roomType: state.roomType, otherLabel: state.otherLabel, extraCategories: [...state.otherCats], noAI: state.noAI,
    who: [...state.who],
  });
}

async function generate(fresh) {
  $('err5').textContent = '';
  try {
    if (fresh) {
      state.analysis = {}; state.analysisNote = ''; state.variant = 0;
      if (state.image) {
        loading('Reading your photo…');
        try { state.analysis = await api('/api/analyze', { image: state.image }); }
        catch (e) { state.analysisNote = `Photo analysis skipped: ${e.message}`; }
      }
    }
    loading('Designing your room…');
    applyRecommendation(await recommend());
    loading('Arranging the furniture…');
    layoutAndShow(true);
  } catch (e) {
    $('err5').textContent = e.message;
    if (state.step !== 5) show(5);
  } finally { loading(null); }
}
function applyRecommendation(rec) {
  state.picks = rec.picks || [];
  state.concept = rec.concept || '';
  state.budgetInfo = rec.budget || null;
  state.recNotes = { dropped: rec.dropped || [], missing: rec.missing || [], note: rec.note, windowCount: rec.windowCount };
}

function layoutAndShow(resetCamera) {
  const res = buildLayout(state.room, state.picks, state.roomType, { openings: resolveOpenings(), ceilingCm: state.ceilingCm });
  state.items = res.items;
  state.unplacedCats = [];
  // keep the shopping list in step with what actually fitted: quantities follow what was placed
  state.picks = state.picks.filter(p => {
    const n = res.counts[p.id] || 0;
    if (!n) { state.unplacedCats.push(p.category); return false; }
    p.qty = n; return true;
  });
  state.selected = null;
  show(6);
  renderSummary(); renderConcept(); renderBudgetMeter(); renderPicks(); renderAnalysis();
  setTab(state.tab, resetCamera);
}
$('regen').onclick = async () => {
  state.variant++; loading('Designing a different version…');
  try { applyRecommendation(await recommend()); layoutAndShow(false); }
  catch (e) { alert(e.message); } finally { loading(null); }
};

// ---------- results ----------
const roomLabel = () => state.roomType === 'other' ? (state.otherLabel || 'Room') : ROOMS.find(r => r.id === state.roomType)?.label;
function renderSummary() {
  const { widthCm: W, lengthCm: L } = state.room;
  const styles = state.notSure ? ['Style: open'] : [...state.styles].map(id => STYLES.find(s => s.id === id)?.label);
  const b = state.budget.max ? [`Budget ${gbp(state.budget.max)}`] : [];
  const who = [...state.who].map(id => WHO.find(w => w.id === id)?.label);
  $('summaryChips').innerHTML = [roomLabel(), `${(W / 100).toFixed(1)} × ${(L / 100).toFixed(1)} m`, ...who, ...styles, ...b].map(t => `<span>${esc(t)}</span>`).join('');
}
function renderConcept() {
  const c = $('conceptCard');
  if (!state.concept) { c.hidden = true; return; }
  c.hidden = false; c.innerHTML = `<h3>The design idea</h3><div>${esc(state.concept)}</div>`;
}
const totalOf = () => state.picks.reduce((s, p) => s + p.price * (p.qty || 1), 0);
function renderBudgetMeter() {
  const total = totalOf(), max = state.budget.max;
  if (!state.picks.length) { $('budgetMeter').innerHTML = ''; return; }
  if (!max) { $('budgetMeter').innerHTML = `<div class="muted">Estimated total <b>${gbp(total)}</b> for ${state.picks.reduce((s, p) => s + (p.qty || 1), 0)} items</div>`; return; }
  const pct = Math.min(100, (total / max) * 100), over = total > max;
  $('budgetMeter').innerHTML = `<div><b>${gbp(total)}</b> of ${gbp(max)}${state.budget.tier ? ` · ${esc(state.budget.tier)}` : ''}${over ? ' · <span style="color:var(--bad)">over budget</span>' : ` · ${gbp(max - total)} left`}</div>
    <div class="meter ${over ? 'over' : ''}"><i style="width:${pct}%"></i></div>`;
}
function articleNo(id) {
  const s = /^s/.test(id), d = id.replace(/^s/, '');
  return d.length === 8 ? `${s ? 'S' : ''}${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}` : id;
}
function renderPicks() {
  const n = state.recNotes || {}, notes = [];
  if (n.note) notes.push(n.note);
  const cat = c => CAT_LABELS[c] || c;
  const spaceDropped = (n.dropped || []).filter(Boolean);
  if (spaceDropped.length) notes.push(`Left out to keep the room uncrowded or within budget: ${[...new Set(spaceDropped)].map(cat).join(', ')}.`);
  if ((state.unplacedCats || []).length) notes.push(`No clean spot in this room (given your doors and windows) for: ${[...new Set(state.unplacedCats)].map(cat).join(', ')}.`);
  if (n.missing?.length) notes.push(`Nothing in our catalog fits this room for: ${n.missing.map(cat).join(', ')}.`);
  if (n.windowCount === 0 && ['living_room', 'bedroom', 'dining_room', 'office'].includes(state.roomType)) notes.push('Add a window on the Size step to get curtains.');
  $('notes').innerHTML = notes.map(t => `<div class="note">${esc(t)}</div>`).join('');

  let html = '';
  for (const g of GROUP_ORDER) {
    const list = state.picks.map((p, i) => ({ p, i })).filter(x => (x.p.group || 'Furniture') === g);
    if (!list.length) continue;
    const sub = list.reduce((s, x) => s + x.p.price * (x.p.qty || 1), 0);
    html += `<div class="groupHead"><span>${g}</span><span>${gbp(sub)}</span></div>` + list.map(({ p, i }) => `
      <div class="pick">
        <img src="${esc(p.imageUrl)}" alt="" referrerpolicy="no-referrer">
        <div>
          <h3>${esc(p.name)}<span class="role">${esc(cat(p.category))}</span></h3>
          <div class="meta">${esc(p.retailer)} item <span class="code">${articleNo(p.id)}</span></div>
          <div class="why">${esc(p.reason || '')}</div>
          <div class="acts">
            <b>${p.qty > 1 ? `${gbp(p.price)} × ${p.qty} = ${gbp(p.price * p.qty)}` : gbp(p.price)}</b>
            <a class="buy" href="${esc(p.url)}" target="_blank" rel="noopener">Buy at ${esc(p.retailer)} ↗</a>
            <button class="secondary rm" data-i="${i}">Remove</button>
          </div>
        </div>
      </div>`).join('');
  }
  $('picks').innerHTML = html || '<div class="muted">No suggestions: try a larger room or a higher budget.</div>';
  $('picks').querySelectorAll('.rm').forEach(b => b.onclick = () => {
    const [p] = state.picks.splice(+b.dataset.i, 1);
    const gone = new Set(state.items.filter(it => it.product.id === p.id).map(it => it.uid));
    state.items = state.items.filter(it => !gone.has(it.uid) && !gone.has(it.hostUid));
    renderBudgetMeter(); renderPicks(); setTab(state.tab, false);
  });
  const units = state.picks.reduce((s, p) => s + (p.qty || 1), 0);
  $('total').innerHTML = state.picks.length ? `<span>Estimated total (${units} items)</span><span>${gbp(totalOf())}</span>` : '';
}
function renderAnalysis() {
  const a = state.analysis, card = $('analysisCard');
  if (!a?.style && !state.analysisNote) { card.hidden = true; return; }
  card.hidden = false;
  card.innerHTML = a?.style
    ? `<h3>What we saw in your photo</h3><div>${esc(a.summary || '')}</div>` +
      (a.palette || []).map(c => `<span class="tag">${esc(c)}</span>`).join('') + `<span class="tag">${esc(a.style)}</span>`
    : `<div class="muted">${esc(state.analysisNote)}</div>`;
}

// ---------- tabs ----------
document.querySelectorAll('.tab').forEach(b => b.onclick = () => setTab(b.dataset.tab, false));
function setTab(tab, resetCamera) {
  state.tab = tab;
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('view3d').hidden = tab !== '3d'; $('planPane').hidden = tab !== 'plan';
  $('viewHint').hidden = tab !== '3d';
  if (tab === '3d') {
    try {
      if (!viewer) viewer = createViewer($('view3d'));
      viewer.resize();
      viewer.setScene(state.room, state.items, state.ceilingCm, { theme: themeFor(state.notSure ? [] : [...state.styles]), openings: resolveOpenings() });
      if (resetCamera) viewer.resetView(state.room);
    } catch (e) {
      $('view3d').innerHTML = `<div style="padding:30px" class="muted">3D view needs WebGL, which isn't available here (${esc(e.message)}). The floor plan tab still works.</div>`;
    }
  } else renderPlan();
}
$('snap').onclick = () => {
  if (state.tab !== '3d' || !viewer) return alert('Switch to the 3D view to save an image.');
  const a = document.createElement('a'); a.href = viewer.snapshot(); a.download = 'my-room.png'; a.click();
};

// ---------- floor plan (editable) ----------
const svg = $('plan');
const isFloor = it => (it.mount || 'floor') === 'floor';
function badSet() {
  const R = state.room, bad = new Set();
  const rects = state.items.filter(isFloor).map(it => { const { w, d } = dimsOf(it); return { it, x1: it.x, y1: it.y, x2: it.x + w, y2: it.y + d }; });
  for (const a of rects) {
    if (a.x1 < 0 || a.y1 < 0 || a.x2 > R.widthCm || a.y2 > R.lengthCm) bad.add(a.it.uid);
    if (a.it.product.category === 'rug') continue;
    for (const b of rects) if (a !== b && b.it.product.category !== 'rug' && a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1) bad.add(a.it.uid);
  }
  return bad;
}
function renderPlan() {
  const { widthCm: W, lengthCm: L } = state.room, pad = 40;
  svg.setAttribute('viewBox', `${-pad} ${-pad} ${W + pad * 2} ${L + pad * 2}`);
  svg.style.setProperty('--fs', Math.max(W, L) / 44 + 'px');
  const bad = badSet();
  let h = '';
  for (let x = 50; x < W; x += 50) h += `<line x1="${x}" y1="0" x2="${x}" y2="${L}" stroke="#eee" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
  for (let y = 50; y < L; y += 50) h += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#eee" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
  h += `<rect x="0" y="0" width="${W}" height="${L}" fill="none" stroke="#333" stroke-width="4" vector-effect="non-scaling-stroke"/>`;
  const fs = Math.max(W, L) / 34, sw = Math.max(W, L) / 70;
  h += `<text x="${W / 2}" y="${-pad / 2 + fs / 3}" text-anchor="middle" font-size="${fs}" fill="#777">${(W / 100).toFixed(1)} m</text>`;
  h += `<text x="${-pad / 2}" y="${L / 2}" text-anchor="middle" font-size="${fs}" fill="#777" transform="rotate(-90 ${-pad / 2} ${L / 2})">${(L / 100).toFixed(1)} m</text>`;
  // doors and windows
  for (const o of resolveOpenings()) {
    const horiz = o.wall === 'N' || o.wall === 'S';
    const x1 = horiz ? o.offset : o.wall === 'W' ? 0 : W, y1 = horiz ? (o.wall === 'N' ? 0 : L) : o.offset;
    const x2 = horiz ? o.offset + o.width : x1, y2 = horiz ? y1 : o.offset + o.width;
    h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.type === 'window' ? '#8CA3B0' : '#C56E4E'}" stroke-width="${sw}" stroke-linecap="butt"/>`;
  }
  const arrow = { 0: [0, 1], 90: [-1, 0], 180: [0, -1], 270: [1, 0] };
  for (const it of state.items) {
    const { w, d } = dimsOf(it), p = it.product, cx = it.x + w / 2, cy = it.y + d / 2, mount = it.mount || 'floor';
    if (mount === 'wall') { h += `<rect x="${it.x}" y="${it.y}" width="${w}" height="${d}" fill="${it.curtain ? '#C9B8A7' : p.category === 'mirror' ? '#B9CBD4' : '#2F2F2F'}" opacity=".85"/>`; continue; }
    if (mount === 'ceiling') { h += `<circle cx="${cx}" cy="${cy}" r="${w / 2}" fill="none" stroke="#C56E4E" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`; continue; }
    if (mount === 'on') { h += `<circle cx="${cx}" cy="${cy}" r="${Math.max(6, Math.min(w, 22) / 2.2)}" fill="${p.category === 'cushion' ? '#E3A58D' : '#f3d27a'}" stroke="#777" stroke-width="1" vector-effect="non-scaling-stroke"/>`; continue; }
    const name = CAT_LABELS[p.category] || p.name, [fx, fy] = arrow[it.rot];
    h += `<g class="item ${p.category === 'rug' ? 'rug' : ''} ${bad.has(it.uid) ? 'bad' : ''} ${state.selected === it.uid ? 'sel' : ''}" data-uid="${it.uid}">
      <rect x="${it.x}" y="${it.y}" width="${w}" height="${d}" rx="${p.category === 'plant' ? Math.min(w, d) / 2 : 3}"/>
      ${p.category === 'rug' || p.category === 'plant' ? '' : `<line x1="${cx}" y1="${cy}" x2="${cx + fx * Math.min(w, d) * 0.35}" y2="${cy + fy * Math.min(w, d) * 0.35}" stroke="#556B5B" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`}
      <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle">${esc(name)}</text>
    </g>`;
  }
  svg.innerHTML = h;
  $('warn').textContent = bad.size ? `⚠ ${bad.size} item${bad.size > 1 ? 's' : ''} overlapping or outside the room` : '';
}
let drag = null;
function svgPoint(e) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
const childrenOf = host => state.items.filter(c => c.hostUid === host.uid);
svg.addEventListener('pointerdown', e => {
  const g = e.target.closest('.item'); if (!g) { state.selected = null; renderPlan(); return; }
  const it = state.items.find(i => i.uid === +g.dataset.uid); state.selected = it.uid;
  const p = svgPoint(e);
  drag = { it, dx: p.x - it.x, dy: p.y - it.y, x0: it.x, y0: it.y, kids: childrenOf(it).map(c => ({ c, x: c.x, y: c.y })) };
  svg.setPointerCapture(e.pointerId); renderPlan();
});
svg.addEventListener('pointermove', e => {
  if (!drag) return;
  const p = svgPoint(e), { w, d } = dimsOf(drag.it), R = state.room;
  drag.it.x = Math.round(Math.max(-w / 2, Math.min(R.widthCm - w / 2, p.x - drag.dx)));
  drag.it.y = Math.round(Math.max(-d / 2, Math.min(R.lengthCm - d / 2, p.y - drag.dy)));
  for (const k of drag.kids) { k.c.x = k.x + (drag.it.x - drag.x0); k.c.y = k.y + (drag.it.y - drag.y0); }
  renderPlan();
});
svg.addEventListener('pointerup', () => { drag = null; });
function rotateSel() {
  const it = state.items.find(i => i.uid === state.selected); if (!it) return;
  const b = dimsOf(it), hcx = it.x + b.w / 2, hcy = it.y + b.d / 2;
  it.rot = (it.rot + 90) % 360; const a = dimsOf(it);
  it.x = Math.round(hcx - a.w / 2); it.y = Math.round(hcy - a.d / 2);
  for (const c of childrenOf(it)) {            // things sitting on it turn with it
    const cd = dimsOf(c), ccx = c.x + cd.w / 2, ccy = c.y + cd.d / 2, vx = ccx - hcx, vy = ccy - hcy;
    c.rot = (c.rot + 90) % 360; const nd = dimsOf(c);
    c.x = Math.round(hcx - vy - nd.w / 2); c.y = Math.round(hcy + vx - nd.d / 2);
  }
  renderPlan();
}
function deleteSel() { const id = state.selected; state.items = state.items.filter(i => i.uid !== id && i.hostUid !== id); state.selected = null; renderPlan(); }
$('rotBtn').onclick = rotateSel; $('delBtn').onclick = deleteSel;
addEventListener('keydown', e => {
  if (state.step !== 6 || state.tab !== 'plan' || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (e.key === 'r' || e.key === 'R') rotateSel();
  if (e.key === 'Delete' || e.key === 'Backspace') deleteSel();
});

// ---------- boot ----------
renderWho(); applyBudget(5); renderStyles(); renderRooms(); renderOpenings(); updateArea(); show(1);

// Shortcut for demos/testing: /?demo=bedroom&w=400&l=500&budget=2500&styles=japandi,coastal&tab=plan  (cm; skips the wizard, no photo)
const q = new URLSearchParams(location.search);
if (q.get('noai')) state.noAI = true;
if (q.get('demo')) {
  state.roomType = q.get('demo');
  const st = (q.get('styles') || '').split(',').filter(Boolean);
  if (st.length) st.forEach(s => state.styles.add(s)); else state.notSure = true;
  state.room = { widthCm: +q.get('w') || 400, lengthCm: +q.get('l') || 500 };
  state.ceilingCm = +q.get('h') || 250;
  (q.get('who') || '').split(',').filter(Boolean).forEach(w => state.who.add(w));
  const bud = +q.get('budget'); if (bud) state.budget = { id: 'custom', max: bud, tier: tierFor(bud) };
  if (q.get('tab') === 'plan') state.tab = 'plan';
  generate(true);
}
