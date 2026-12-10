// Roomwise: router, screens and interactions. State lives in state.js, content in data.js, design engine in engine.js.
import { createViewer, renderProductThumb } from '../render3d.js';
import { themeFor, STYLE_SCENES } from '../styledata.js';
import { $, $$, esc, gbp, gbp2, icon, toast, openSheet, closeSheet } from './ui.js';
import { S, mem, save, resetAll, setProfile } from './state.js';
import * as D from './data.js';
import * as E from './engine.js';

const app = document.getElementById('app');
const NOAI = new URLSearchParams(location.search).has('noai');
const IMG = p => '/img/' + p;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let cleanup = null;
let viewer = null;

// ================= router =================
const NAV = [['home', 'Home', 'home'], ['explore', 'Explore', 'compass'], ['studio', 'Design', 'design'], ['saved', 'Saved', 'heart'], ['profile', 'Profile', 'user']];
const navHtml = active => `<nav class="nav" aria-label="Main">${NAV.map(([id, label, ic]) => `<a href="#/${id}" class="${id === active ? 'on' : ''}" ${id === active ? 'aria-current="page"' : ''}>${icon(ic, 24)}<span>${label}</span></a>`).join('')}</nav>`;

export function go(path) { if (location.hash === '#' + path) render(); else location.hash = '#' + path; }
function parse() { const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean); return { name: parts[0] || '', arg: parts[1] }; }

function render(keepScroll = false) {
  const sc = keepScroll ? (document.querySelector('.onb-body') || document.getElementById('screen')) : null;
  const top = sc ? sc.scrollTop : 0;
  cleanup?.(); cleanup = null;
  const { name, arg } = parse();
  const fn = ROUTES[name] || ROUTES[S.onboarded ? 'home' : 'welcome'];
  const out = fn(arg) || { html: '' };
  app.innerHTML = `<div class="screen ${out.cls || ''} ${out.nav ? 'has-nav' : ''}" id="screen" ${out.style ? `style="${out.style}"` : ''}>${out.html}</div>${out.nav ? navHtml(out.nav) : ''}`;
  const screen = document.getElementById('screen');
  if (keepScroll) { const n = document.querySelector('.onb-body') || screen; n.scrollTop = top; }
  out.mount?.(screen);
  hydrate(screen);
}
const rerender = () => render(true);
window.addEventListener('hashchange', () => render());

// delegated clicks
app.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const fn = ACT[t.dataset.act]; if (fn) { e.preventDefault(); fn(t.dataset, t, e); }
});
document.getElementById('sheetRoot').addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const fn = ACT[t.dataset.act]; if (fn) { e.preventDefault(); fn(t.dataset, t, e); }
});

// ================= product imagery =================
const thumbQueue = []; let thumbBusy = false;
function queueThumb(fn) { thumbQueue.push(fn); if (!thumbBusy) pumpThumbs(); }
function pumpThumbs() {
  thumbBusy = true;
  const next = thumbQueue.shift(); if (!next) { thumbBusy = false; return; }
  try { next(); } catch {}
  setTimeout(pumpThumbs, 16);
}
function productImage(img, p) {
  const fallback = () => queueThumb(() => { img.onerror = null; img.src = renderProductThumb(p); img.classList.remove('skeleton'); });
  img.classList.add('skeleton');
  if (p.imageUrl) { img.onload = () => img.classList.remove('skeleton'); img.onerror = fallback; img.src = p.imageUrl; }
  else fallback();
}
const allKnown = () => [...(S.design?.picks || []), ...S.savedItems, ...S.saved.flatMap(d => d.picks || [])];
const findProduct = id => allKnown().find(p => p.id === id);
function hydrate(root) { $$('img[data-pid]', root).forEach(img => { const p = findProduct(img.dataset.pid); if (p) productImage(img, p); }); }

// ================= helpers =================
const firstStyle = d => D.styleById((d.styles || [])[0]);
const styleLabel = d => (d.styles || []).map(id => D.styleById(id)?.name).filter(Boolean).join(' · ') || 'Your choice of style';
const dateLabel = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
const roomLabel = id => (D.roomById(id)?.name || 'Room');
const blankOb = () => ({ who: null, budget: 1000, styles: [], room: null, size: null, shape: null, keep: [], reqs: [], dims: { l: '', w: '', h: '', unit: 'm' }, openings: defaultOpenings() });
let opId = 100;
const defaultOpenings = () => [{ id: ++opId, type: 'window', wall: 'W', pos: 'center', width: 140 }, { id: ++opId, type: 'door', wall: 'S', pos: 'end', width: 90 }];
if (!S.ob.openings) S.ob.openings = defaultOpenings();

function startOnboarding(preset = {}) { S.ob = { ...blankOb(), ...preset }; mem.photo = null; mem.analysis = null; save(); go('/onboard/who'); }
function startSample(key) { setProfile(key); S.ob.openings = S.ob.openings || defaultOpenings(); mem.photo = null; mem.analysis = null; go('/creating'); }

// ================= 1. welcome =================
function welcome() {
  const hero = D.PROFILES[S.profile].hero;
  return {
    cls: 'welcome', style: `background-image:url(${IMG(hero)})`,
    html: `<div class="shade"></div>
      <div class="top"><span class="logo">Roomwise<i></i></span></div>
      <div class="bottom">
        <h1>Your space.<br>Beautifully reimagined.</h1>
        <p>Discover interiors tailored to your space, style and budget.</p>
        <button class="btn primary lg" data-act="start">Design my space</button>
        <button class="btn ghost lg" data-act="explore">Explore inspiration</button>
        <small>Illustrative imagery created for this prototype</small>
      </div>`,
  };
}

// ================= onboarding =================
const STEPS = ['who', 'budget', 'vibe', 'room', 'photo'];
function onbShell(step, title, sub, body, { cta = 'Continue', disabled = false, act = 'next', secondary = '' } = {}) {
  const n = STEPS.indexOf(step) + 1;
  return {
    cls: 'onb', html: `
    <div class="onb-head"><button class="icon-btn" data-act="back" aria-label="Back">${icon('back')}</button>
      <div class="progress" role="progressbar" aria-valuemin="1" aria-valuemax="5" aria-valuenow="${n}"><i style="width:${n * 20}%"></i></div>
      <span class="step-label">Step ${n} of 5</span></div>
    <div class="onb-body"><h1>${title}</h1><p class="sub">${sub}</p>${body}</div>
    <div class="cta-bar"><button class="btn primary lg" data-act="${act}" ${disabled ? 'disabled' : ''}>${cta}</button>${secondary}</div>`,
  };
}
function onboard(step = 'who') {
  const fn = { who, budget, vibe, room, photo }[step] || who;
  return fn();
}

// ---- Screen 2: who ----
function who() {
  const cards = D.WHO.map(o => `<button class="opt-card ${S.ob.who === o.id ? 'on' : ''}" data-act="pick-who" data-id="${o.id}" aria-pressed="${S.ob.who === o.id}">
    <span class="ico">${icon(o.icon, 24)}</span><span><b>${o.name}</b><span class="d">${o.desc}</span></span><span class="tick">${icon('check', 15)}</span></button>`).join('');
  return onbShell('who', "Let's get to know you.", 'Tell us a little about your space and lifestyle.', cards, { disabled: !S.ob.who });
}

// ---- Screen 3: budget ----
function budget() {
  const v = S.ob.budget, t = D.sliderFromBudget(v);
  const presets = D.BUDGET_PRESETS.map(p => `<button class="chip ${v >= p.min && v <= p.max ? 'on' : ''}" data-act="preset" data-v="${p.value}">${p.label}</button>`).join('');
  const body = `<div class="budget-hero"><div class="num" id="bnum">${budgetText(v)}</div><div class="tier" id="btier">${tierText(v)}</div></div>
    <input class="range" id="brange" type="range" min="0" max="1000" value="${t}" aria-label="Room budget" aria-valuetext="${budgetText(v)}">
    <div class="range-ends"><span>£250</span><span>£150,000+</span></div>
    <div style="margin-top:22px" class="chips" id="presets">${presets}</div>
    <div class="note-card">${icon('info', 18)}<span>We'll find beautiful pieces that work within your budget.</span></div>`;
  const out = onbShell('budget', 'Beautiful spaces start with a budget.', 'How much would you like to invest in your room?', body);
  out.mount = el => { $('#brange', el).addEventListener('input', e => { setBudget(D.budgetFromSlider(+e.target.value), false); }); };
  return out;
}
const budgetText = v => v >= D.BUDGET_TOP ? '£150,000+' : gbp(v);
const tierText = v => `${D.budgetTier(v)} · ${D.collectionFor(v) === 'designer' ? 'Designer collection' : 'High-street collection'}`;
function setBudget(v, redraw) {
  S.ob.budget = v; save();
  if (redraw) return rerender();
  $('#bnum').textContent = budgetText(v); $('#btier').textContent = tierText(v);
  $$('#presets .chip').forEach((c, i) => c.classList.toggle('on', v >= D.BUDGET_PRESETS[i].min && v <= D.BUDGET_PRESETS[i].max));
  $('#brange').setAttribute('aria-valuetext', budgetText(v));
}

// ---- Screen 4: vibe ----
function vibe() {
  const sel = S.ob.styles;
  const cards = D.STYLES.map(s => `<button class="img-card ${sel.includes(s.id) ? 'on' : ''}" data-act="pick-style" data-id="${s.id}" aria-pressed="${sel.includes(s.id)}">
    <img src="${IMG('styles/' + s.id + '.jpg')}" alt="${esc(s.name)} interior" loading="lazy"><span class="badge">${icon('check', 15)}</span><span class="cap">${s.name}</span></button>`).join('');
  const body = `<div class="count">${sel.length} of 3 selected</div><div class="img-grid">${cards}</div>`;
  return onbShell('vibe', 'Find your design personality.', 'Choose the styles that feel like you.', body, { disabled: sel.length === 0, secondary: '<button class="link" data-act="style-skip">Not sure yet? Let us choose</button>' });
}

// ---- Screen 5: room ----
function room() {
  const sel = S.ob.room;
  const cards = D.ROOMS.map(r => r.soon
    ? `<div class="img-card soon" data-act="soon" role="button" tabindex="0" aria-disabled="true"><span class="ribbon">Coming soon</span><div class="ph">${icon(r.icon, 30)}<b>${r.name}</b></div></div>`
    : `<button class="img-card ${sel === r.id ? 'on' : ''}" data-act="pick-room" data-id="${r.id}" aria-pressed="${sel === r.id}"><img src="${IMG(r.img)}" alt="${r.name}" loading="lazy"><span class="badge">${icon('check', 15)}</span><span class="cap">${r.name}</span></button>`).join('');
  let more = '';
  if (sel) {
    const sizes = D.SIZES.map(s => `<button class="chip ${S.ob.size === s.id ? 'on' : ''}" data-act="pick-size" data-id="${s.id}">${s.name}<small>${s.hint}</small></button>`).join('');
    const shapes = D.SHAPES.map(s => `<button class="chip ${S.ob.shape === s.id ? 'on' : ''}" data-act="pick-shape" data-id="${s.id}">${s.name}</button>`).join('');
    const keeps = (D.KEEP_BY_ROOM[sel] || []).map(([id, l]) => `<button class="chip ${S.ob.keep.includes(id) ? 'on' : ''}" data-act="toggle-keep" data-id="${id}">${l}</button>`).join('');
    const reqs = D.REQ_CHIPS.map(([id, l]) => `<button class="chip ${S.ob.reqs.includes(id) ? 'on' : ''}" data-act="toggle-req" data-id="${id}">${l}</button>`).join('');
    const shapeNote = D.SHAPES.find(s => s.id === S.ob.shape)?.note;
    more = `<div class="reveal" id="more"><h3>Approximate room size (optional)</h3><div class="chips">${sizes}</div>
      <h3>Room shape (optional)</h3><div class="chips">${shapes}</div>${shapeNote ? `<div class="fine">${shapeNote}.</div>` : ''}
      <h3>Existing furniture to keep</h3><div class="chips">${keeps}</div>
      <h3>Any specific requirements?</h3><div class="chips">${reqs}</div></div>`;
  }
  const out = onbShell('room', 'Which room are we transforming?', 'Pick a room, then add anything we should know.', `<div class="img-grid">${cards}</div>${more}`, { disabled: !sel });
  out.mount = () => { if (S.scrollToMore) { S.scrollToMore = false; const m = $('#more'); m?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } };
  return out;
}

// ---- Screen 6: photo ----
function photo() {
  const dm = S.ob.dims;
  const area = mem.photo
    ? `<div class="preview"><img src="${mem.photo}" alt="Your room"><button class="icon-btn x" data-act="photo-clear" aria-label="Remove photo">${icon('close', 18)}</button></div>
       <div style="display:flex;gap:10px;margin-top:12px"><button class="btn soft sm" data-act="photo-cam">${icon('camera', 16)} Retake</button><button class="btn soft sm" data-act="photo-lib">${icon('image', 16)} Choose another</button></div>`
    : `<div class="drop"><div class="cam">${icon('camera', 32)}</div><b>Add a photo of your room</b><span class="muted">Stand in a corner and include the floor and far walls.</span>
        <div style="display:grid;gap:10px;width:100%;margin-top:8px"><button class="btn primary" data-act="photo-cam">${icon('camera', 18)} Take a photo</button><button class="btn secondary" data-act="photo-lib">${icon('image', 18)} Upload from gallery</button></div></div>`;
  const ops = S.ob.openings.map(o => `<div class="op-row"><span>${o.type === 'window' ? 'Window' : 'Door'} · ${wallName(o.wall)} · ${posName(o.pos)}</span><button class="icon-btn plain" data-act="op-del" data-id="${o.id}" aria-label="Remove">${icon('close', 18)}</button></div>`).join('') || '<div class="muted" style="padding:6px 0">None added.</div>';
  const body = `${area}
    <input type="file" id="fileCam" accept="image/*" capture="environment" hidden><input type="file" id="fileLib" accept="image/*" hidden>
    <h3 class="serif" style="font-size:20px;margin:24px 0 4px">Measurements <span class="muted" style="font-size:14px;font-family:var(--sans)">(optional)</span></h3>
    <div class="field-row" style="margin-top:10px">
      <div class="field"><label for="dl">Length</label><input id="dl" inputmode="decimal" placeholder="e.g. 4.5" value="${esc(dm.l)}"></div>
      <div class="field"><label for="dw">Width</label><input id="dw" inputmode="decimal" placeholder="e.g. 3.5" value="${esc(dm.w)}"></div>
      <div class="field"><label for="dh">Ceiling</label><input id="dh" inputmode="decimal" placeholder="2.5" value="${esc(dm.h)}"></div>
    </div>
    <div class="field" style="margin-top:10px;max-width:150px"><label for="du">Units</label><select id="du" class="input"><option value="m" ${dm.unit === 'm' ? 'selected' : ''}>metres</option><option value="cm" ${dm.unit === 'cm' ? 'selected' : ''}>centimetres</option><option value="ft" ${dm.unit === 'ft' ? 'selected' : ''}>feet</option></select></div>
    <div class="note-card">${icon('info', 18)}<span>Automatic room scanning is coming soon. For now, your photo and measurements are used exactly as you give them. No measurements? We'll use your room size answer.</span></div>
    <details class="card"><summary>Doors &amp; windows (optional)${icon('sliders', 18)}</summary>
      <p class="muted" style="font-size:13px;margin:8px 0">Helps us keep doorways clear and place curtains.</p>${ops}
      <div class="op-add"><select id="opType"><option value="window">Window</option><option value="door">Door</option></select>
      <select id="opWall"><option value="N">Back wall</option><option value="W">Left wall</option><option value="E">Right wall</option><option value="S">Front wall</option></select>
      <select id="opPos"><option value="start">Near start</option><option value="center">Centre</option><option value="end">Near end</option></select>
      <button class="btn soft sm" data-act="op-add">Add</button></div></details>`;
  const out = onbShell('photo', "Let's see your space.", 'Add a photo to help us understand your room.', body, {
    cta: 'Create my design', act: 'create', secondary: '<button class="link" data-act="skip-photo">Skip for now</button>',
  });
  out.mount = el => {
    const feed = f => { if (f) readPhoto(f); };
    $('#fileCam', el).onchange = e => feed(e.target.files[0]); $('#fileLib', el).onchange = e => feed(e.target.files[0]);
    const bind = (id, k) => $(id, el).addEventListener('input', e => { S.ob.dims[k] = e.target.value; save(); });
    bind('#dl', 'l'); bind('#dw', 'w'); bind('#dh', 'h'); $('#du', el).addEventListener('change', e => { S.ob.dims.unit = e.target.value; save(); });
  };
  return out;
}
const wallName = w => ({ N: 'Back wall', W: 'Left wall', E: 'Right wall', S: 'Front wall' }[w]);
const posName = p => ({ start: 'near start', center: 'centre', end: 'near end' }[p]);
function readPhoto(file) {
  const img = new Image();
  img.onload = () => {
    const s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    mem.photo = c.toDataURL('image/jpeg', 0.85); mem.analysis = null; rerender();
  };
  img.onerror = () => toast('Sorry, we could not read that image. Try a JPEG or PNG.');
  img.src = URL.createObjectURL(file);
}

// ================= 7. creating =================
const MSGS = ['Understanding your style', 'Exploring your budget', 'Finding furniture combinations', 'Curating your personalised room'];
function creating() {
  const ids = (S.ob.styles.length ? S.ob.styles : ['scandinavian', 'japandi', 'contemporary']).concat(['scandinavian', 'japandi', 'luxury']).slice(0, 3);
  return {
    cls: 'creating', html: `<div class="stage-img">${ids.map(id => `<img src="${IMG('styles/' + id + '.jpg')}" alt="">`).join('')}</div><div class="veil"></div>
      <div class="content"><span class="logo" style="margin-bottom:18px">Roomwise<i></i></span>
        <h1>Your dream space is taking shape.</h1>
        <ul class="msgs" id="msgs">${MSGS.map((m, i) => `<li data-i="${i}"><span class="dot">${icon('check', 13)}</span>${m}</li>`).join('')}</ul>
        <div class="bar" role="progressbar" aria-label="Creating your design"><i id="cbar" style="width:4%"></i></div>
        <div id="cerr" style="margin-top:16px"></div></div>`,
    mount: el => runCreate(el),
  };
}
async function runCreate(el) {
  let alive = true; cleanup = () => { alive = false; };
  const lis = $$('#msgs li', el), bar = $('#cbar', el);
  const setStep = i => { lis.forEach((li, k) => { li.classList.toggle('done', k < i); li.classList.toggle('now', k === i); }); bar.style.width = Math.min(96, 8 + (i + 1) * 22) + '%'; };
  let i = 0; setStep(0);
  const tick = setInterval(() => { if (!alive) return clearInterval(tick); if (i < MSGS.length - 1) setStep(++i); }, 1900);
  try {
    const work = (async () => {
      let analysis = null;
      if (mem.photo && !NOAI) { try { analysis = await E.analysePhoto(mem.photo); } catch { analysis = null; } }
      mem.analysis = analysis;
      S.design = await E.generateDesign(S.ob, { analysis, noAI: NOAI });
      S.onboarded = true; S.ui.tab = 'room'; save();
    })();
    await Promise.all([work, sleep(7600)]);
    clearInterval(tick); if (!alive) return;
    lis.forEach(l => { l.classList.remove('now'); l.classList.add('done'); }); bar.style.width = '100%'; await sleep(450);
    if (alive) go('/result');
  } catch (e) {
    clearInterval(tick);
    $('#cerr', el).innerHTML = `<p style="color:#ffd9cc">${esc(e.message)}</p><button class="btn ghost" data-act="back-to-photo">Back</button> <button class="btn primary" data-act="retry">Try again</button>`;
  }
}

// ================= 8. result =================
function palette(d) {
  const sc = STYLE_SCENES[firstStyle(d)?.theme] || {};
  return [['Walls', sc.wall || '#F4F1EA'], ['Upholstery', sc.sofa || '#C9C9C6'], ['Wood', sc.wood || '#C19A6B'], ['Accent', (sc.cushions || [])[0] || '#8A9A8F'], ['Metal', sc.metal || '#2B2B2B']]
    .map(([role, hex]) => ({ role, hex, name: D.nameColour(hex) }));
}
function result() {
  const d = S.design;
  if (!d) return emptyDesign();
  if (!d.items) E.relayout(d);
  const isSaved = S.saved.some(x => x.id === d.id), tab = S.ui.tab || 'room';
  const budgetTxt = d.budget >= D.BUDGET_TOP ? 'No limit' : gbp(d.budget);
  const tot = E.total(d), n = E.pieces(d);
  const furniture = d.picks.map(p => `<div class="piece-row"><img data-pid="${esc(p.id)}" alt=""><div class="nm">${esc(p.name)}<small>${esc(D.CAT[p.category] || p.category)} · ${esc(p.retailer)}${p.qty > 1 ? ` · × ${p.qty}` : ''}</small></div><b>${gbp(p.price * (p.qty || 1))}</b></div>`).join('');
  const pal = palette(d).map(c => `<div class="swatch"><i style="background:${c.hex}"></i><b>${c.name}</b>${c.role}</div>`).join('');
  const notes = [];
  const sp = [...new Set([...(d.notes?.dropped || []), ...(d.unplaced || [])])];
  if (sp.length) notes.push(`Left out to keep the room uncrowded, within budget or clear of doors: ${sp.map(c => D.CAT[c] || c).join(', ')}.`);
  if (d.notes?.missing?.length) notes.push(`Not available in this collection for this room: ${d.notes.missing.map(c => D.CAT[c] || c).join(', ')}.`);
  const html = `
    <div class="topbar"><button class="icon-btn" data-act="nav" data-to="/home" aria-label="Back">${icon('back')}</button><span class="title">Your design</span><button class="icon-btn" data-act="nav" data-to="/shop" aria-label="Shop">${icon('cart', 20)}</button></div>
    <h1 class="screen-title">Meet your new space.</h1>
    <div class="pad" style="margin:4px 0 12px"><div class="seg" role="tablist">${[['room', 'Full room'], ['furniture', 'Furniture'], ['palette', 'Colour palette']].map(([id, l]) => `<button role="tab" aria-selected="${tab === id}" class="${tab === id ? 'on' : ''}" data-act="tab" data-id="${id}">${l}</button>`).join('')}</div></div>
    <div class="viz" id="viz" ${tab === 'room' ? '' : 'hidden'}><div id="viewer"></div>
      <div class="view-btns"><button class="pillbtn" data-act="view-toggle" id="vtoggle">Overview</button></div>
      <span class="tag">${icon('info', 13)} Illustrative 3D view of your design, not a measured model of your room</span></div>
    <div class="pad" id="panelFurn" ${tab === 'furniture' ? '' : 'hidden'}>${furniture}</div>
    <div id="panelPal" ${tab === 'palette' ? '' : 'hidden'}><div class="swatch-grid">${pal}</div><p class="fine" style="padding:0 22px">Palette drawn from your chosen style: ${esc(styleLabel(d))}.</p></div>
    <div class="pad" style="margin-top:18px">
      <div class="eyebrow">Your Roomwise design</div>
      <h2 style="font-size:28px;line-height:1.15;margin:4px 0 0">${esc(d.name)}</h2>
      <div class="stats"><div class="stat"><small>Estimated total</small><b>${gbp(tot)}</b></div><div class="stat"><small>Style</small><b style="font-size:14px">${esc(styleLabel(d))}</b></div><div class="stat"><small>Pieces</small><b>${n}</b></div></div>
      <p class="explain">${esc(d.explain || '')}</p>
      <div class="actions"><button class="btn primary lg" data-act="nav" data-to="/shop">${icon('cart', 18)} Shop this room</button>
        <div class="row"><button class="btn secondary" data-act="alternatives">${icon('swap', 18)} Explore alternatives</button>
        <button class="btn ${isSaved ? 'soft' : 'secondary'}" data-act="save-design">${icon('heart', 18)} ${isSaved ? 'Saved' : 'Save design'}</button></div></div>
      ${mem.photo ? `<div class="card" style="display:flex;gap:12px;align-items:center;padding:10px;margin-top:16px"><img src="${mem.photo}" alt="Your photo" style="width:74px;height:60px;object-fit:cover;border-radius:10px"><div style="font-size:13px"><b>Your photo</b><br><span class="muted">${mem.analysis?.summary ? esc(mem.analysis.summary) : 'Used as you provided it. Automatic room scanning is coming soon.'}</span></div></div>` : ''}
      <p class="fine">Budget ${budgetTxt}. ${d.collection === 'designer' ? 'Designer collection: illustrative brands, products and prices created for this prototype.' : 'Products and prices are from IKEA UK at the time the catalogue was built: check the retailer before buying.'}</p>
      ${notes.map(t => `<p class="fine">${esc(t)}</p>`).join('')}
    </div>`;
  return {
    nav: 'studio', html,
    mount: () => { if (tab === 'room') mountViewer(d); else if (tab === 'furniture') {} },
  };
}
function mountViewer(d, preset = 'hero') {
  const host = $('#viewer'); if (!host) return;
  try {
    viewer?.dispose(); viewer = createViewer(host);
    viewer.setScene(d.room, d.items, d.ceilingCm, { theme: themeFor([firstStyle(d)?.theme].filter(Boolean)), openings: d.openings });
    viewer.resetView(d.room, preset);
    cleanup = () => { viewer?.dispose(); viewer = null; };
  } catch (e) { host.innerHTML = `<div class="empty"><p>3D view needs WebGL, which isn't available here.</p></div>`; }
}
function emptyDesign() {
  return { nav: 'studio', html: `<div class="empty" style="padding-top:140px"><div class="ring">${icon('design', 36)}</div><h3>No design yet</h3><p>Answer a few questions and we'll create your first room.</p><button class="btn primary" data-act="start">Design my space</button></div>` };
}

// ================= 9. shop =================
const PRICE_BANDS = {
  designer: [['Under £1,000', 0, 999], ['£1,000–£5,000', 1000, 4999], ['£5,000+', 5000, 1e9]],
  highstreet: [['Under £50', 0, 49.99], ['£50–£150', 50, 150], ['£150–£400', 150.01, 400], ['£400+', 400.01, 1e9]],
};
function filtered(d) {
  const f = S.ui.filters, band = f.price != null ? (PRICE_BANDS[d.collection] || PRICE_BANDS.highstreet)[f.price] : null;
  return d.picks.filter(p => (!band || (p.price >= band[1] && p.price <= band[2])) && (!f.cat.length || f.cat.includes(p.category)) && (!f.retailer.length || f.retailer.includes(p.retailer)) &&
    (!f.colour.length || f.colour.includes(D.colourOf(p))) && (!f.material.length || f.material.includes(D.materialOf(p))));
}
const activeCount = k => { const f = S.ui.filters; return k === 'price' ? (f.price != null ? 1 : 0) : f[k].length; };
function shop() {
  const d = S.design; if (!d) return emptyDesign();
  if (!d.items) E.relayout(d);
  const tot = E.total(d), max = d.budget >= D.BUDGET_TOP ? null : d.budget, left = max == null ? null : max - tot, over = max != null && tot > max;
  const list = filtered(d), anyFilter = ['price', 'cat', 'retailer', 'colour', 'material'].some(k => activeCount(k));
  const chip = (k, l) => `<button class="chip ${activeCount(k) ? 'on' : ''}" data-act="filter" data-k="${k}">${l}${activeCount(k) ? `<span class="n">${activeCount(k)}</span>` : ''} ${icon('filter', 13)}</button>`;
  const cards = list.map(p => `<article class="prod"><div class="im" data-act="open-product" data-id="${esc(p.id)}" role="button" tabindex="0" aria-label="View ${esc(p.name)}"><img data-pid="${esc(p.id)}" alt="${esc(p.name)}">
      <button class="heart ${S.savedItems.some(x => x.id === p.id) ? 'on' : ''}" data-act="heart-item" data-id="${esc(p.id)}" aria-label="Save item">${icon('heart', 18)}</button><span class="cat">${esc(D.CAT[p.category] || p.category)}</span></div>
      <div class="body"><div class="nm">${esc(p.name)}</div><div class="rt">${esc(p.retailer)}</div><div class="pr">${gbp2(p.price)}${p.qty > 1 ? ` <small>× ${p.qty}</small>` : ''}</div>
      <div class="btns"><button class="btn secondary" data-act="open-product" data-id="${esc(p.id)}">View product</button><button class="btn soft swapb" data-act="swap" data-id="${esc(p.id)}" aria-label="Replace ${esc(p.name)}">${icon('swap', 16)}</button></div></div></article>`).join('');
  return {
    nav: 'studio', html: `
    <div class="topbar"><button class="icon-btn" data-act="nav" data-to="/result" aria-label="Back">${icon('back')}</button><span class="title">Shop your room</span><span style="width:40px"></span></div>
    <h1 class="screen-title" style="font-size:28px">Everything you need, beautifully curated.</h1>
    <div class="budget-sum" aria-label="Budget summary"><div><small>Room budget</small><b>${max == null ? 'No limit' : gbp(max)}</b></div><div><small>Recommended</small><b>${gbp(tot)}</b></div><div><small>${over ? 'Over by' : 'Remaining'}</small><b style="${over ? 'color:var(--terracotta)' : ''}">${left == null ? '—' : gbp(Math.abs(left))}</b></div>
      ${max != null ? `<div class="meter ${over ? 'over' : ''}"><i style="width:${Math.min(100, tot / max * 100)}%"></i></div>` : ''}</div>
    <div class="filters" role="group" aria-label="Filters">${chip('price', 'Price')}${chip('cat', 'Category')}${chip('retailer', d.collection === 'designer' ? 'Designer' : 'Retailer')}${chip('colour', 'Colour')}${chip('material', 'Material')}${anyFilter ? '<button class="chip" data-act="filter-clear">Clear</button>' : ''}</div>
    ${anyFilter ? `<p class="fine" style="padding:6px 22px 0;margin:0">${list.length} of ${d.picks.length} pieces</p>` : ''}
    <div class="prod-grid">${cards || '<p class="muted" style="grid-column:1/-1;text-align:center;padding:30px 0">Nothing matches those filters.</p>'}</div>
    <p class="fine" style="padding:0 22px 10px">${d.collection === 'designer' ? 'Illustrative designer listings created for this prototype: not real products.' : 'Prices checked at catalogue build time. Delivery and tax are not included.'}</p>`,
  };
}
function openFilter(k) {
  const d = S.design, f = S.ui.filters;
  const opts = k === 'price' ? (PRICE_BANDS[d.collection] || PRICE_BANDS.highstreet).map((b, i) => [String(i), b[0]])
    : k === 'cat' ? [...new Set(d.picks.map(p => p.category))].map(c => [c, D.CAT[c] || c])
      : k === 'retailer' ? [...new Set(d.picks.map(p => p.retailer))].map(r => [r, r])
        : k === 'colour' ? [...new Set(d.picks.map(D.colourOf))].map(c => [c, c]) : [...new Set(d.picks.map(D.materialOf))].map(c => [c, c]);
  const isOn = id => k === 'price' ? String(f.price) === id : f[k].includes(id);
  const title = { price: 'Price', cat: 'Category', retailer: 'Retailer', colour: 'Colour', material: 'Material' }[k];
  openSheet(title, `<div class="chips">${opts.map(([id, l]) => `<button class="chip ${isOn(id) ? 'on' : ''}" data-act="filter-set" data-k="${k}" data-id="${esc(id)}">${esc(l)}</button>`).join('')}</div>
    <div style="display:flex;gap:10px;margin-top:20px"><button class="btn soft" style="flex:1" data-act="filter-reset" data-k="${k}">Clear</button><button class="btn primary" style="flex:1" data-act="sheet-done">Show results</button></div>`);
}

// ================= 10. product detail =================
function product(id) {
  const p = findProduct(id), d = S.design;
  if (!p) return { nav: 'studio', html: `<div class="empty" style="padding-top:140px"><h3>Product not found</h3><button class="btn primary" data-act="nav" data-to="/shop">Back to shop</button></div>` };
  const inRoom = !!d?.picks.some(x => x.id === p.id), saved = S.savedItems.some(x => x.id === p.id);
  const dims = [p.widthCm, p.depthCm, p.heightCm].filter(Boolean).join(' × ') + ' cm';
  const colours = (p.colours && p.colours.length ? p.colours : [D.colourOf(p)]).map(c => `<span>${esc(c)}</span>`).join('');
  const mats = (p.materials && p.materials.length ? p.materials : [D.materialOf(p)]).map(c => `<span>${esc(c)}</span>`).join('');
  const desc = p.description || `${p.name}. A ${(D.CAT[p.category] || 'piece').toLowerCase()} from ${p.retailer}.`;
  return {
    nav: null, html: `
    <div class="pd-img"><img data-pid="${esc(p.id)}" alt="${esc(p.name)}"><button class="icon-btn tl" data-act="nav" data-to="/shop" aria-label="Back">${icon('back')}</button>
      <button class="icon-btn tr" data-act="heart-item" data-id="${esc(p.id)}" aria-label="Save item" style="${saved ? 'color:var(--terracotta)' : ''}">${icon('heart', 20)}</button></div>
    <div class="pd-body"><div class="eyebrow">${esc(D.CAT[p.category] || '')}</div><h1>${esc(p.name)}</h1><div class="muted">${esc(p.retailer)}${p.illustrative ? ' · illustrative listing' : ''}</div>
      <div class="pd-price">${gbp2(p.price)}</div><p style="margin:6px 0 4px;color:#4a4741">${esc(desc)}</p>
      <dl class="kv"><dt>Dimensions</dt><dd>${dims}</dd><dt>Colours</dt><dd class="dots">${colours}</dd><dt>Materials</dt><dd class="dots">${mats}</dd><dt>Delivery</dt><dd class="muted">Delivery information coming soon.</dd></dl>
      ${p.illustrative ? '<p class="fine">This is an illustrative listing created for the prototype. The product, brand and price are fictional.</p>' : ''}
    </div>
    <div class="sticky-actions"><button class="btn primary lg" data-act="add-to-room" data-id="${esc(p.id)}" ${inRoom ? 'disabled' : ''}>${inRoom ? 'In your room' : 'Add to room'}</button>
      <div class="row"><button class="btn secondary" data-act="heart-item" data-id="${esc(p.id)}" data-stay="1">${icon('heart', 16)} ${saved ? 'Saved' : 'Save item'}</button>
      <button class="btn secondary" data-act="retailer" data-id="${esc(p.id)}">${icon('external', 16)} View at retailer</button></div></div>`,
  };
}

// ================= 11. saved =================
function saved() {
  const tab = S.ui.savedTab;
  const seg = `<div class="pad" style="margin-bottom:14px"><div class="seg">${[['designs', 'Designs'], ['items', 'Items'], ['inspo', 'Inspiration']].map(([id, l]) => `<button class="${tab === id ? 'on' : ''}" data-act="saved-tab" data-id="${id}">${l}</button>`).join('')}</div></div>`;
  let body = '';
  if (tab === 'designs') {
    body = S.saved.length ? S.saved.map(d => `<article class="card saved-card"><div class="im"><img src="${d.thumb || IMG('styles/' + (d.styles?.[0] || 'scandinavian') + '.jpg')}" alt=""></div>
      <div class="bd"><h3 id="n-${d.id}">${esc(d.name)}</h3><div class="meta">${esc(styleLabel(d))} · ${gbp(E.total(d))} · Edited ${dateLabel(d.updatedAt)}</div>
      <div class="row"><button class="btn primary sm" data-act="open-saved" data-id="${d.id}">Open</button><button class="btn secondary sm" data-act="continue-shop" data-id="${d.id}">Continue shopping</button>
      <button class="btn soft sm" data-act="rename" data-id="${d.id}">${icon('edit', 14)} Rename</button><button class="btn soft sm" data-act="remove-saved" data-id="${d.id}">${icon('trash', 14)} Remove</button></div></div></article>`).join('')
      : empty('heart', 'No saved designs yet', 'Save a room design and it will appear here, ready to revisit.', '<button class="btn primary" data-act="start">Design my space</button>');
  } else if (tab === 'items') {
    body = S.savedItems.length ? `<div class="prod-grid">${S.savedItems.map(p => `<article class="prod"><div class="im" data-act="open-product" data-id="${esc(p.id)}"><img data-pid="${esc(p.id)}" alt="${esc(p.name)}"><button class="heart on" data-act="heart-item" data-id="${esc(p.id)}" aria-label="Remove from saved">${icon('heart', 18)}</button></div><div class="body"><div class="nm">${esc(p.name)}</div><div class="rt">${esc(p.retailer)}</div><div class="pr">${gbp2(p.price)}</div></div></article>`).join('')}</div>`
      : empty('heart', 'No saved items', 'Tap the heart on any product to keep it here.', '');
  } else {
    const items = D.INSPO.filter(i => S.inspo.includes(i.id));
    body = items.length ? `<div class="masonry">${items.map(inspoCard).join('')}</div>` : empty('compass', 'No saved inspiration', 'Explore interiors and tap the heart to build your moodboard.', '<button class="btn primary" data-act="nav" data-to="/explore">Explore inspiration</button>');
  }
  return { nav: 'saved', html: `<h1 class="screen-title" style="padding-top:calc(24px + env(safe-area-inset-top))">Your spaces, your inspiration.</h1><p class="screen-sub">Everything you've saved in one calm place.</p>${seg}${body}` };
}
const empty = (ic, h, p, cta) => `<div class="empty"><div class="ring">${icon(ic, 34)}</div><h3>${h}</h3><p>${p}</p>${cta}</div>`;
const inspoCard = i => `<div class="m-item"><img src="${IMG(i.img)}" alt="${esc(i.title)}" loading="lazy"><button class="hrt ${S.inspo.includes(i.id) ? 'on' : ''}" data-act="heart-inspo" data-id="${i.id}" aria-label="Save inspiration">${icon('heart', 18)}</button><span class="cap">${esc(i.title)}</span></div>`;

// ================= 12. home =================
function home() {
  const p = D.PROFILES[S.profile], d = S.design;
  const recStyles = S.profile === 'james' ? ['luxury', 'contemporary', 'traditional', 'mid-century'] : ['scandinavian', 'japandi', 'minimalist', 'coastal'];
  const from = S.profile === 'james' ? 'Designer pieces from £640' : 'Pieces from £10';
  const cont = d ? `<button class="continue" data-act="nav" data-to="/result"><img src="${d.thumb || IMG('styles/' + (d.styles?.[0] || 'scandinavian') + '.jpg')}" alt=""><span><b>${esc(d.name)}</b><small>${gbp(E.total(d))} · ${E.pieces(d)} pieces</small></span></button>`
    : `<button class="continue" data-act="sample" data-key="${S.profile}"><img src="${IMG('styles/' + p.ob.styles[0] + '.jpg')}" alt=""><span><b>Try ${p.name}'s ${D.roomById(p.ob.room).label}</b><small>${gbp(p.ob.budget)} sample design</small></span></button>`;
  const rec = recStyles.map(id => { const s = D.styleById(id); return `<button class="tile" data-act="style-start" data-id="${id}"><div class="im"><img src="${IMG('styles/' + id + '.jpg')}" alt="${s.name}" loading="lazy"></div><div class="tx"><b>${s.name}</b><small>${esc(s.blurb)}</small></div></button>`; }).join('');
  const trending = D.INSPO.slice(0, 7).map(i => `<button class="tile wide" data-act="nav" data-to="/explore"><div class="im"><img src="${IMG(i.img)}" alt="${esc(i.title)}" loading="lazy"></div><div class="tx"><b>${esc(i.title)}</b><small>${esc(D.styleById(i.style)?.name || '')}</small></div></button>`).join('');
  const rooms = D.ROOMS.filter(r => !r.soon && r.id !== 'other').map(r => `<button class="tile" data-act="room-start" data-id="${r.id}"><div class="im"><img src="${IMG(r.img)}" alt="${r.name}" loading="lazy"></div><div class="tx"><b>${r.name}</b><small>${from}</small></div></button>`).join('');
  const insp = D.INSPO.filter(i => S.inspo.includes(i.id));
  const inspHtml = insp.length ? `<div class="h-scroll">${insp.map(i => `<button class="tile" data-act="nav" data-to="/saved"><div class="im"><img src="${IMG(i.img)}" alt="${esc(i.title)}" loading="lazy"></div><div class="tx"><b>${esc(i.title)}</b></div></button>`).join('')}</div>`
    : `<p class="muted" style="padding:0 22px;margin:0">Tap the heart on inspiration you love and it will collect here. <button class="link" data-act="nav" data-to="/explore" style="padding:0">Explore</button></p>`;
  return {
    nav: 'home', html: `
    <div class="greet"><div><div class="muted" style="font-size:13px">${p.tag}</div><h1>${greeting()}, ${esc(S.name)}.</h1></div><button class="avatar" data-act="nav" data-to="/profile" aria-label="Profile">${esc(S.name[0])}</button></div>
    <div class="hero" style="background-image:url(${IMG(p.hero)})"><div class="in"><h2>Ready to fall in love with your space?</h2><button class="btn primary" data-act="start">Design a new room</button></div></div>
    <section class="section"><div class="section-head"><h2>Continue your design</h2></div>${cont}</section>
    <section class="section"><div class="section-head"><h2>Recommended for you</h2></div><div class="h-scroll">${rec}</div></section>
    <section class="section"><div class="section-head"><h2>Trending interiors</h2><button data-act="nav" data-to="/explore">See all</button></div><div class="h-scroll">${trending}</div></section>
    <section class="section"><div class="section-head"><h2>Shop by room</h2></div><div class="h-scroll">${rooms}</div></section>
    <section class="section"><div class="section-head"><h2>Saved inspiration</h2></div>${inspHtml}</section>
    <p class="fine" style="padding:0 22px">All imagery is illustrative, created for this prototype.</p>`,
  };
}

// ================= explore / studio / profile =================
function explore() {
  const f = S.ui.exploreFilter;
  const chips = ['All', ...D.STYLES.map(s => s.name), ...D.ROOMS.filter(r => !r.soon && r.id !== 'other').map(r => r.name)];
  const items = D.INSPO.filter(i => f === 'All' || D.styleById(i.style)?.name === f || D.roomById(i.room)?.name === f);
  return {
    nav: 'explore', html: `<h1 class="screen-title" style="padding-top:calc(24px + env(safe-area-inset-top))">Find your inspiration.</h1><p class="screen-sub">Interiors to save, study and steal ideas from.</p>
    <div class="filters" style="padding-top:0">${chips.map(c => `<button class="chip ${f === c ? 'on' : ''}" data-act="explore-filter" data-id="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div class="masonry" style="margin-top:12px">${items.map(inspoCard).join('') || '<p class="muted">Nothing here yet.</p>'}</div>
    <div class="pad" style="margin:12px 0 20px"><button class="btn primary lg" data-act="start">Design my space</button></div>`,
  };
}
function studio() {
  const d = S.design, p1 = D.PROFILES.sophie, p2 = D.PROFILES.james;
  const demo = p => `<button class="continue" style="margin-bottom:12px" data-act="sample" data-key="${p.key}"><img src="${IMG(p.hero)}" alt=""><span><b>${p.name}: ${p.tag}</b><small>${p.blurb}</small></span></button>`;
  return {
    nav: 'studio', html: `<h1 class="screen-title" style="padding-top:calc(24px + env(safe-area-inset-top))">Design a room.</h1><p class="screen-sub">Tell us about your space and we'll do the rest.</p>
    <div class="pad"><button class="btn primary lg" data-act="start">${icon('design', 18)} Start a new design</button></div>
    ${d ? `<section class="section"><div class="section-head"><h2>Continue your design</h2></div><button class="continue" data-act="nav" data-to="/result"><img src="${d.thumb || IMG('styles/' + (d.styles?.[0] || 'scandinavian') + '.jpg')}" alt=""><span><b>${esc(d.name)}</b><small>${gbp(E.total(d))}</small></span></button></section>` : ''}
    <section class="section"><div class="section-head"><h2>See it in action</h2></div>${demo(p1)}${demo(p2)}<p class="fine" style="padding:0 22px">Sample designs for two example customers. They show how Roomwise adapts to budget, style and lifestyle.</p></section>`,
  };
}
function profile() {
  const p = D.PROFILES[S.profile];
  const prefs = S.design ? `${styleLabel(S.design)} · ${roomLabel(S.design.roomType)} · ${S.design.budget >= D.BUDGET_TOP ? 'No limit' : gbp(S.design.budget)}` : 'No design yet';
  return {
    nav: 'profile', html: `<h1 class="screen-title" style="padding-top:calc(24px + env(safe-area-inset-top))">Profile</h1>
    <div class="card profile-card"><div class="avatar">${esc(S.name[0])}</div><div><b style="font-family:var(--serif);font-size:22px;font-weight:400">${esc(S.name)}</b><div class="muted" style="font-size:13px">${p.tag}<br>${p.blurb}</div></div></div>
    <div class="section-head" style="padding-top:8px"><h2 style="font-size:19px">Switch example customer</h2></div>
    <div class="persona">${Object.values(D.PROFILES).map(x => `<button class="${S.profile === x.key ? 'on' : ''}" data-act="persona" data-key="${x.key}"><b>${x.name}</b><small>${x.tag}<br>${x.blurb}</small></button>`).join('')}</div>
    <p class="fine" style="padding:0 22px">Switching changes the home screen, example designs and product collections: high-street for Sophie, designer for James.</p>
    <div class="section"><button class="list-row" data-act="nav" data-to="/saved"><span>Saved designs</span><b>${S.saved.length}</b></button>
      <div class="list-row"><span>Latest design</span><span class="muted" style="font-size:13px;text-align:right;max-width:60%">${esc(prefs)}</span></div>
      <button class="list-row" data-act="nav" data-to="/onboard/who"><span>Edit preferences</span>${icon('back', 18).replace('<svg ', '<svg style="transform:rotate(180deg)" ')}</button>
      <a class="list-row" href="/classic" style="text-decoration:none;color:inherit"><span>Classic room planner</span>${icon('external', 18)}</a>
      <button class="list-row" data-act="reset"><span style="color:var(--terracotta)">Reset prototype data</span></button></div>
    <p class="fine" style="padding:6px 22px 20px">Roomwise is a prototype. Imagery and 3D views are illustrative, and automatic room scanning is coming soon.</p>`,
  };
}

const ROUTES = { welcome, onboard, creating, result, shop, product, saved, home, explore, studio, profile };

// ================= actions =================
const nextOf = { who: 'budget', budget: 'vibe', vibe: 'room', room: 'photo' };
const prevOf = { budget: 'who', vibe: 'budget', room: 'vibe', photo: 'room' };
const toggle = (arr, id) => { const i = arr.indexOf(id); i >= 0 ? arr.splice(i, 1) : arr.push(id); };

const ACT = {
  start: () => startOnboarding(),
  explore: () => go('/explore'),
  nav: ({ to }) => go(to),
  back: () => { const step = parse().arg || 'who'; go(step === 'who' ? (S.onboarded ? '/home' : '/welcome') : '/onboard/' + prevOf[step]); },
  next: () => go('/onboard/' + nextOf[parse().arg || 'who']),
  'pick-who': ({ id }) => { S.ob.who = id; const w = D.WHO.find(x => x.id === id); if (id === 'luxury' && S.ob.budget < 20000) S.ob.budget = 50000; if (id !== 'luxury' && S.ob.budget >= 20000) S.ob.budget = 1500; save(); rerender(); },
  preset: ({ v }) => setBudget(+v, true),
  'pick-style': ({ id }) => { if (!S.ob.styles.includes(id) && S.ob.styles.length >= 3) return toast('Choose up to three styles'); toggle(S.ob.styles, id); save(); rerender(); },
  'style-skip': () => { S.ob.styles = []; save(); go('/onboard/room'); },
  'pick-room': ({ id }) => { if (S.ob.room !== id) { S.ob.keep = []; } S.ob.room = id; S.scrollToMore = true; save(); rerender(); },
  soon: () => toast('Kitchens and bathrooms are coming soon.'),
  'pick-size': ({ id }) => { S.ob.size = S.ob.size === id ? null : id; save(); rerender(); },
  'pick-shape': ({ id }) => { S.ob.shape = S.ob.shape === id ? null : id; save(); rerender(); },
  'toggle-keep': ({ id }) => { toggle(S.ob.keep, id); save(); rerender(); },
  'toggle-req': ({ id }) => { toggle(S.ob.reqs, id); save(); rerender(); },
  'photo-cam': () => $('#fileCam').click(), 'photo-lib': () => $('#fileLib').click(),
  'photo-clear': () => { mem.photo = null; mem.analysis = null; rerender(); },
  'op-add': () => { S.ob.openings.push({ id: ++opId, type: $('#opType').value, wall: $('#opWall').value, pos: $('#opPos').value, width: $('#opType').value === 'door' ? 90 : 140 }); save(); keepDetailsOpen(); },
  'op-del': ({ id }) => { S.ob.openings = S.ob.openings.filter(o => o.id !== +id); save(); keepDetailsOpen(); },
  create: () => go('/creating'), 'skip-photo': () => { mem.photo = null; go('/creating'); },
  retry: () => render(), 'back-to-photo': () => go('/onboard/photo'),
  tab: ({ id }) => { S.ui.tab = id; save(); rerender(); },
  'view-toggle': (_, btn) => { const next = btn.textContent === 'Overview' ? 'iso' : 'hero'; btn.textContent = next === 'iso' ? 'Eye level' : 'Overview'; viewer?.resetView(S.design.room, next); },
  alternatives: async () => {
    veil('Finding alternatives…');
    try { const d = await E.generateDesign(S.design.obSnapshot || S.ob, { variant: (S.design.variant || 0) + 1, analysis: mem.analysis, noAI: NOAI }); d.id = S.design.id; S.design = d; save(); }
    catch (e) { toast(e.message); }
    unveil(); rerender();
  },
  'save-design': () => saveDesign(),
  sample: ({ key }) => startSample(key),
  persona: ({ key }) => { setProfile(key); toast(`Switched to ${S.name}`); rerender(); },
  'style-start': ({ id }) => startOnboarding({ styles: [id] }),
  'room-start': ({ id }) => startOnboarding({ room: id }),
  'explore-filter': ({ id }) => { S.ui.exploreFilter = id; save(); rerender(); },
  'heart-inspo': ({ id }, btn) => { toggle(S.inspo, id); save(); btn.classList.toggle('on', S.inspo.includes(id)); toast(S.inspo.includes(id) ? 'Saved to your inspiration' : 'Removed'); if (S.ui.savedTab === 'inspo' && parse().name === 'saved') rerender(); },
  'saved-tab': ({ id }) => { S.ui.savedTab = id; save(); rerender(); },
  'open-saved': ({ id }) => { const d = S.saved.find(x => x.id === id); if (!d) return; S.design = structuredClone(d); delete S.design.items; S.ui.tab = 'room'; save(); go('/result'); },
  'continue-shop': ({ id }) => { const d = S.saved.find(x => x.id === id); if (!d) return; S.design = structuredClone(d); delete S.design.items; save(); go('/shop'); },
  rename: ({ id }) => { const d = S.saved.find(x => x.id === id); const n = prompt('Rename your design', d?.name || ''); if (n && n.trim()) { d.name = n.trim().slice(0, 60); d.updatedAt = Date.now(); if (S.design?.id === id) S.design.name = d.name; save(); rerender(); } },
  'remove-saved': ({ id }) => { if (!confirm('Remove this saved design?')) return; S.saved = S.saved.filter(x => x.id !== id); save(); rerender(); toast('Design removed'); },
  'open-product': ({ id }) => go('/product/' + id),
  'heart-item': ({ id, stay }, btn, e) => {
    e?.stopPropagation(); const p = findProduct(id); if (!p) return;
    const i = S.savedItems.findIndex(x => x.id === id); i >= 0 ? S.savedItems.splice(i, 1) : S.savedItems.push(p); save();
    toast(i >= 0 ? 'Removed from saved' : 'Saved to your items'); rerender();
  },
  retailer: ({ id }) => { const p = findProduct(id); if (!p) return; if (p.illustrative || !p.url || p.url === '#illustrative') toast('Illustrative listing: no retailer link in this prototype'); else window.open(p.url, '_blank', 'noopener'); },
  'add-to-room': ({ id }) => {
    const p = findProduct(id), d = S.design; if (!p || !d) return;
    const r = E.addPick(d, p, p.group || (['floor_lamp', 'table_lamp', 'pendant_lamp'].includes(p.category) ? 'Lighting' : 'Furniture'));
    if (r.why === 'nospot') toast('Added to your list, but there is no clear spot for it in the layout'); else toast('Added to your room'); save(); rerender();
  },
  swap: async ({ id }) => {
    const d = S.design, pick = d.picks.find(p => p.id === id); if (!pick) return;
    const alts = await E.alternativesFor(d, pick);
    openSheet('Replace this piece', alts.length ? `<p class="muted" style="margin:0 0 6px;font-size:13px">Currently: ${esc(pick.name)} · ${gbp2(pick.price)}</p>` + alts.map(a => {
      const diff = a.price - pick.price;
      return `<button class="alt" data-act="do-swap" data-from="${esc(pick.id)}" data-to="${esc(a.id)}"><img data-aid="${esc(a.id)}" alt=""><span class="nm">${esc(a.name)}<small>${esc(a.retailer)} · ${gbp2(a.price)}</small></span><span class="delta ${diff > 0 ? 'up' : 'down'}">${diff === 0 ? 'Same' : (diff > 0 ? '+' : '−') + gbp2(Math.abs(diff))}</span></button>`;
    }).join('') : '<p class="muted">No other options fit this room.</p>', sheet => {
      $$('img[data-aid]', sheet).forEach(img => { const a = alts.find(x => x.id === img.dataset.aid); if (a) productImage(img, a); });
    });
  },
  'do-swap': async ({ from, to }) => {
    const d = S.design, pick = d.picks.find(p => p.id === from), alts = await E.alternativesFor(d, pick), next = alts.find(a => a.id === to); if (!next) return;
    E.swapPick(d, pick, next); save(); closeSheet(); toast('Piece replaced: total updated'); rerender();
  },
  filter: ({ k }) => openFilter(k),
  'filter-set': ({ k, id }) => { const f = S.ui.filters; if (k === 'price') f.price = String(f.price) === id ? null : +id; else toggle(f[k], id); save(); openFilter(k); },
  'filter-reset': ({ k }) => { const f = S.ui.filters; if (k === 'price') f.price = null; else f[k] = []; save(); openFilter(k); },
  'filter-clear': () => { S.ui.filters = { price: null, cat: [], retailer: [], colour: [], material: [] }; save(); rerender(); },
  'sheet-done': () => { closeSheet(); rerender(); },
  reset: () => { if (confirm('Reset all saved designs and preferences in this prototype?')) { resetAll(); go('/welcome'); } },
};

function keepDetailsOpen() { rerender(); const dt = $('details.card'); if (dt) dt.open = true; }
function veil(msg) { const v = document.createElement('div'); v.className = 'loading-veil'; v.id = 'veil'; v.innerHTML = `<div class="spin"></div>${msg}`; app.appendChild(v); }
function unveil() { $('#veil')?.remove(); }
function makeThumb() {
  try {
    const cv = $('#viewer canvas'); if (!cv) return null;
    viewer?.snapshot();
    const w = 520, h = Math.round(520 * cv.height / cv.width), c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(cv, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.8);
  } catch { return null; }
}
function saveDesign() {
  const d = S.design; if (!d) return;
  const copy = structuredClone({ ...d, items: undefined });
  copy.thumb = makeThumb() || d.thumb || ''; d.thumb = copy.thumb; copy.updatedAt = Date.now();
  const i = S.saved.findIndex(x => x.id === d.id);
  if (i >= 0) { S.saved[i] = copy; toast('Design updated'); } else { S.saved.unshift(copy); toast('Design saved'); }
  save(); rerender();
}

// ================= boot =================
if (!location.hash) location.hash = S.onboarded ? '#/home' : '#/welcome';
render();
window.RW = { S, go, startSample };   // handy for demos and tests
