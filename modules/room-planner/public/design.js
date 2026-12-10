// Shared design logic: what goes in each room, what fits, quantities, floor-space and budget rules.
// Used by the Node server and by the offline demo file, so it must not use Node or DOM APIs.

export const CATEGORIES = ['sofa', 'armchair', 'coffee_table', 'side_table', 'tv_unit', 'bookcase', 'dresser', 'nightstand', 'bed', 'desk',
  'dining_table', 'dining_chair', 'office_chair', 'sideboard', 'console_table', 'wardrobe', 'pouffe',
  'floor_lamp', 'table_lamp', 'pendant_lamp', 'rug', 'curtains', 'cushion', 'mirror', 'wall_art', 'plant'];

// categories that take up floor space (the rest hang on walls, sit on furniture, or hang from the ceiling)
export const FLOOR_CATS = new Set(['sofa', 'armchair', 'coffee_table', 'side_table', 'tv_unit', 'bookcase', 'dresser', 'nightstand', 'bed', 'desk',
  'dining_table', 'dining_chair', 'office_chair', 'sideboard', 'console_table', 'wardrobe', 'pouffe', 'floor_lamp', 'rug', 'plant']);
export const GROUP = {
  sofa: 'Furniture', armchair: 'Furniture', coffee_table: 'Furniture', side_table: 'Furniture', tv_unit: 'Furniture', bookcase: 'Furniture',
  dresser: 'Furniture', nightstand: 'Furniture', bed: 'Furniture', desk: 'Furniture', dining_table: 'Furniture', dining_chair: 'Furniture',
  office_chair: 'Furniture', sideboard: 'Furniture', console_table: 'Furniture', wardrobe: 'Furniture', pouffe: 'Furniture',
  floor_lamp: 'Lighting', table_lamp: 'Lighting', pendant_lamp: 'Lighting',
  rug: 'Soft furnishings', curtains: 'Soft furnishings', cushion: 'Soft furnishings',
  mirror: 'Decor', wall_art: 'Decor', plant: 'Decor',
};

// The "design program": what a designer would put in each room, in priority order, as the room gets bigger.
// [category, distinct items, units of each, minimum room area in m²]
export const PROGRAMS = {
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
export const ROOM_LABEL = { living_room: 'living room', bedroom: 'bedroom', dining_room: 'dining room', office: 'home office' };
export const ESSENTIAL_COUNT = 3;   // the first few entries of a program are never dropped for space or budget

// Who the room is for: guidance for the designer, plus tweaks to what goes in the room.
export const PERSONAS = {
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
// Specific requirements the user can tick: guidance for the designer, plus tweaks to what goes in the room.
export const REQUIREMENTS = {
  pet: { label: 'pet-friendly', guide: 'Pet-friendly: washable, tightly woven fabrics; avoid delicate or loose-woven materials; hard-wearing rugs; nothing easily knocked over.' },
  child: { label: 'child-friendly', guide: 'Child-friendly: durable wipe-clean or washable fabrics, rounded corners, low storage for toys, no fragile or glass pieces, clear floor space for play.' },
  rental: { label: 'rental-friendly', guide: 'Rental-friendly: nothing that needs drilling or permanent changes; freestanding furniture and plug-in lighting; art and mirrors that can lean; removable options only.' },
  storage: { label: 'small-space storage', guide: 'Small-space storage: prioritise clever storage and compact, multi-purpose pieces; keep the floor clear.' },
  accessible: { label: 'accessible design', guide: 'Accessible design: wide clear walkways, firm seats at a comfortable height with arms, generous lighting, no sharp corners or clutter.' },
};
export function adjustForReqs(entries, reqs, roomType, areaM2) {
  if (reqs.includes('storage')) {
    const has = c => entries.some(e => e.cat === c);
    const add = c => { if (!has(c)) entries.splice(Math.min(ESSENTIAL_COUNT, entries.length), 0, { cat: c, count: 1, qty: 1 }); };
    if (roomType === 'living_room' || roomType === 'office') add('bookcase');
    if (roomType === 'bedroom') add('dresser');
    if (roomType === 'dining_room') add('sideboard');
  }
  if (reqs.includes('accessible')) {
    const has = c => entries.some(e => e.cat === c);
    if (!has('floor_lamp')) entries.splice(Math.min(ESSENTIAL_COUNT, entries.length), 0, { cat: 'floor_lamp', count: 1, qty: 1 });
  }
  return entries;
}

export function adjustForWho(entries, who, roomType, areaM2) {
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

export function programFor({ roomType, areaM2, extras, gaps, windowCount, who = [], reqs = [], keep = [] }) {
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
  adjustForReqs(merged, reqs, roomType, areaM2);
  // curtains need a window: one pair per window
  const out = [];
  for (const e of merged) {
    if (e.cat === 'curtains') { if (!windowCount) continue; e.qty = 2 * Math.min(windowCount, 3); }
    if (keep.includes(e.cat)) continue;           // the user is keeping their own
    out.push(e);
  }
  return out;
}

export function fits(p, room) {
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
export const totalOf = list => list.reduce((s, x) => s + lineTotal(x), 0);

// Bring a basket under a total budget: first swap the biggest lines for slightly cheaper alternatives,
// then drop the lowest-priority extras. Returns the names of categories dropped.
export function fitBudget(list, max, pool) {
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

// ---- the recommend pipeline, split so the server can put Claude in the middle ----

// Brief -> program + shortlist of products that fit. Returns {error}, {early} (nothing to do) or the prepared brief.
export function prepare(catalog, body) {
  const { analysis = {}, room, styles = [], roomType = 'other', otherLabel = '', extraCategories = [], openings = [], who = [], requirements = [], keep = [] } = body;
  const budget = body.budget && typeof body.budget === 'object' ? body.budget : { max: Number(body.budget) || null };
  if (!room?.widthCm || !room?.lengthCm) return { error: { status: 400, message: 'room.widthCm and room.lengthCm are required' } };
  if (!catalog.length) return { error: { status: 500, message: 'Catalog is empty. Run `npm run scrape` first.' } };

  const areaM2 = (room.widthCm * room.lengthCm) / 10000;
  const windowCount = openings.filter(o => o.type === 'window').length;
  const roomLabel = ROOM_LABEL[roomType] || otherLabel || 'room';
  let program = programFor({ roomType, areaM2, extras: extraCategories, gaps: analysis.gaps || [], windowCount, who, reqs: requirements, keep });

  const pool = catalog.filter(p => program.some(e => e.cat === p.category) && fits(p, room));
  const perCat = {};
  const shortlist = pool.filter(p => (perCat[p.category] = (perCat[p.category] || 0) + 1) <= 9);
  if (!shortlist.length) return { early: { picks: [], note: 'Nothing in the catalog fits that room.' } };
  const missing = program.filter(e => !shortlist.some(p => p.category === e.cat)).map(e => e.cat);
  program = program.filter(e => shortlist.some(p => p.category === e.cat));
  return { analysis, room, styles, roomType, who, requirements, budget, areaM2, windowCount, roomLabel, program, shortlist, missing };
}

// Fill gaps, set quantities, apply the floor-space and budget limits. `chosen` = [{product, reason}] (may be empty).
export function finalize(prep, chosen, { AI = false, variant = 0 } = {}) {
  const { program, shortlist, room, budget, missing, windowCount } = prep;
  // fill anything missing (or everything, when no AI picked)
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
    dropped.push(...fitBudget(kept, budget.max, shortlist));
    budgetInfo = { max: budget.max, total: Math.round(totalOf(kept) * 100) / 100, within: totalOf(kept) <= budget.max, tier: budget.tier || null };
  }
  const picks = kept.map(x => ({ ...x.product, reason: x.reason, qty: x.qty, group: GROUP[x.product.category] }));
  return { picks, dropped, missing, budget: budgetInfo, windowCount };
}

// The whole pipeline without AI: used by the offline demo.
export function recommendLocal(catalog, body) {
  const prep = prepare(catalog, body);
  if (prep.error) throw new Error(prep.error.message);
  if (prep.early) return prep.early;
  return { ...finalize(prep, [], { AI: false, variant: body.variant || 0 }), concept: '' };
}
