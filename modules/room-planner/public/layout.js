// Auto-layout: turns picked products into placed items, the way a designer would compose the room.
// Plan coordinates: x = 0..widthCm (left→right), y = 0..lengthCm (top→bottom), cm.
// An item has local width `w` (side to side) and depth `d` (front to back).
// `rot` turns it clockwise on the plan: 0 = front faces +y (down), 90 = faces -x, 180 = faces -y, 270 = faces +x.
// x,y is the top-left of the item's rectangle *after* rotation.
// mount: 'floor' | 'wall' (hangs on a wall at `elev`) | 'ceiling' (pendant) | 'on' (sits on another item at `elev`).
//
// Walls are named as seen in the plan: N = top ("back wall"), S = bottom ("front"), W = left, E = right.
// openings: [{ type:'door'|'window', wall:'N'|'E'|'S'|'W', offset, width, sill?, height? }]  (offset = cm from the top/left corner)

export const dimsOf = it => (it.rot === 90 || it.rot === 270) ? { w: it.d, d: it.w } : { w: it.w, d: it.d };

const DEFAULT_HEIGHT = {
  sofa: 85, armchair: 85, coffee_table: 45, side_table: 55, tv_unit: 45, bookcase: 180, dresser: 90, nightstand: 50, bed: 95,
  desk: 75, dining_table: 75, dining_chair: 90, office_chair: 95, floor_lamp: 150, rug: 1.5, sideboard: 80, console_table: 80,
  wardrobe: 200, pouffe: 40, plant: 120, table_lamp: 40,
};
export const heightOf = p => (p.category === 'rug' ? 1.5 : (p.heightCm && p.heightCm > 5 ? p.heightCm : DEFAULT_HEIGHT[p.category] ?? 80));

export const FLOOR_CATS = new Set(['sofa', 'armchair', 'coffee_table', 'side_table', 'tv_unit', 'bookcase', 'dresser', 'nightstand', 'bed', 'desk',
  'dining_table', 'dining_chair', 'office_chair', 'sideboard', 'console_table', 'wardrobe', 'pouffe', 'floor_lamp', 'rug', 'plant']);

// categories where we want the long side to be "width" (so pieces sit along walls, not sideways)
const LONG_SIDE_AS_WIDTH = new Set(['coffee_table', 'dining_table', 'desk', 'tv_unit', 'dresser', 'rug', 'sideboard', 'console_table']);

const WALL_ROT = { N: 0, S: 180, W: 270, E: 90 };
const ROT_WALL = { 0: 'N', 180: 'S', 270: 'W', 90: 'E' };
const OPP = { N: 'S', S: 'N', W: 'E', E: 'W' };
const WALLMAP_T = { N: 'W', W: 'N', S: 'E', E: 'S' };               // transposing the plan swaps these walls
const TRANSPOSED_ROT = { 0: 270, 90: 180, 180: 90, 270: 0 };

const rotVec = ([x, y], rot) => { let v = [x, y]; for (let i = 0; i < rot / 90; i++) v = [-v[1], v[0]]; return v; };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// How a product is sized and mounted in the room (shared with the thumbnail renderer).
export function itemBase(p, ceilingCm = 250) {
  const c = p.category;
  let w = p.widthCm, d = p.depthCm, h = heightOf(p), mount = 'floor';
  if (LONG_SIDE_AS_WIDTH.has(c) && d > w) [w, d] = [d, w];
  if (c === 'wall_art' || c === 'mirror') { d = clamp(p.depthCm || 3, 2, 6); h = p.heightCm || 60; mount = 'wall'; }
  else if (c === 'curtains') { d = 6; h = Math.min(p.heightCm || 240, ceilingCm - 8); mount = 'wall'; }
  else if (c === 'cushion') { d = 14; h = clamp(p.depthCm || p.widthCm, 25, 60); mount = 'on'; }
  else if (c === 'table_lamp') { d = w = Math.max(18, Math.min(p.widthCm, 40)); h = p.heightCm || 40; mount = 'on'; }
  else if (c === 'pendant_lamp') { d = w = clamp(Math.max(p.widthCm, p.depthCm), 20, 90); h = clamp(p.heightCm || 30, 15, 45); mount = 'ceiling'; }
  else if (c === 'plant') { d = w = clamp(p.widthCm, 20, 50); h = p.heightCm || 100; }
  return { product: p, w, d, h, rot: 0, x: 0, y: 0, mount, elev: 0 };
}

export function buildLayout(room, picks, roomType, opts = {}) {
  const { openings = [], ceilingCm = 250 } = opts;
  const W = room.widthCm, L = room.lengthCm;
  // Canonical frame: beds go head-to-short-wall; everything else runs along the long wall.
  const cw = roomType === 'bedroom' ? Math.min(W, L) : Math.max(W, L);
  const cd = roomType === 'bedroom' ? Math.max(W, L) : Math.min(W, L);
  const transpose = !(cw === W && cd === L);
  const wallLen = { N: cw, S: cw, W: cd, E: cd };

  // ----- openings in the canonical frame -----
  const ops = openings.map(o => {
    const sill = o.type === 'window' ? (o.sill ?? 90) : 0;
    const top = o.type === 'window' ? sill + (o.height ?? 130) : (o.height ?? 205);
    return { type: o.type, wall: transpose ? WALLMAP_T[o.wall] : o.wall, a0: o.offset, a1: o.offset + o.width, width: o.width, sill, top };
  });
  const strip = (wall, a0, a1, depth) =>
    wall === 'N' ? { x1: a0, x2: a1, y1: 0, y2: depth } : wall === 'S' ? { x1: a0, x2: a1, y1: cd - depth, y2: cd }
      : wall === 'W' ? { x1: 0, x2: depth, y1: a0, y2: a1 } : { x1: cw - depth, x2: cw, y1: a0, y2: a1 };
  const keepouts = ops.map(o => o.type === 'door'
    ? { rect: strip(o.wall, o.a0 - 5, o.a1 + 5, o.width + 10), tallOnly: false }          // door swing
    : { rect: strip(o.wall, o.a0 - 10, o.a1 + 10, 30), tallOnly: true });                  // window: keep tall pieces clear

  const placed = [];
  const unplaced = [];
  const note = p => { if (!unplaced.includes(p)) unplaced.push(p); };
  const isFloor = it => it.mount === 'floor';
  const isSolid = it => isFloor(it) && it.product.category !== 'rug';
  const isTall = it => isSolid(it) && it.h > 95 && !['floor_lamp', 'plant'].includes(it.product.category);

  const dimsRot = (it, rot) => (rot === 90 || rot === 270) ? { w: it.d, d: it.w } : { w: it.w, d: it.d };
  const rectOf = it => { const { w, d } = dimsRot(it, it.rot); return { x1: it.x, y1: it.y, x2: it.x + w, y2: it.y + d }; };
  const hitR = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
  const inside = it => { const r = rectOf(it); return r.x1 >= -0.5 && r.y1 >= -0.5 && r.x2 <= cw + 0.5 && r.y2 <= cd + 0.5; };
  const centerOf = it => { const r = rectOf(it); return [(r.x1 + r.x2) / 2, (r.y1 + r.y2) / 2]; };
  const ok = it => {
    if (!inside(it)) return false;
    if (it.product.category === 'rug') return true;
    const r = rectOf(it);
    if (placed.some(o => isSolid(o) && o !== it && hitR(r, rectOf(o)))) return false;
    return !keepouts.some(k => (!k.tallOnly || isTall(it)) && hitR(r, k.rect));
  };
  const push = it => { placed.push(it); return it; };
  const setCenter = (it, cx, cy) => { const { w, d } = dimsRot(it, it.rot); it.x = cx - w / 2; it.y = cy - d / 2; return it; };

  // ----- item factory -----
  const base = p => itemBase(p, ceilingCm);

  // ----- placing -----
  function tryPlace(p, candidates) {
    for (const c of candidates) {
      const it = { ...base(p), rot: c.rot ?? 0, x: c.x, y: c.y };
      if (ok(it)) return push(it);
    }
    note(p); return null;
  }
  const alongCandidates = (total, size, along, shift) => {
    const b0 = along === 'start' ? 10 : along === 'end' ? total - size - 10 : (total - size) / 2;
    const out = [clamp(b0 + shift, 0, Math.max(0, total - size))];
    for (let k = 1; k <= 14; k++) for (const s of [1, -1]) out.push(clamp(b0 + shift + s * k * 30, 0, Math.max(0, total - size)));
    out.push(0, Math.max(0, total - size));
    return [...new Set(out.map(Math.round))];
  };
  // against a wall (or the first of several walls that works), facing into the room
  function against(p, walls, { along = 'center', shift = 0, gap = 0, rot } = {}) {
    for (const wall of [].concat(walls)) {
      const it0 = base(p), r = rot ?? WALL_ROT[wall], { w, d } = dimsRot(it0, r);
      const horiz = wall === 'N' || wall === 'S';
      for (const a of alongCandidates(wallLen[wall], horiz ? w : d, along, shift)) {
        const it = { ...it0, rot: r };
        if (wall === 'N') { it.x = a; it.y = gap; } if (wall === 'S') { it.x = a; it.y = cd - d - gap; }
        if (wall === 'W') { it.x = gap; it.y = a; } if (wall === 'E') { it.x = cw - w - gap; it.y = a; }
        if (ok(it)) return push(it);
      }
    }
    note(p); return null;
  }
  const wallOfItem = it => ROT_WALL[it.rot];
  // a spot beside / in front of a host item, in the host's own frame (left/right as seen from the front)
  function beside(host, p, side, gap = 6) {
    const it = base(p);
    const right = rotVec([1, 0], host.rot), front = rotVec([0, 1], host.rot);
    const [hx, hy] = centerOf(host);
    const sgn = side === 'left' ? -1 : 1;
    const along = (host.w / 2 + gap + it.w / 2) * sgn;
    const back = host.d / 2 - it.d / 2;                      // align backs
    const c = { ...it, rot: host.rot };
    setCenter(c, hx + right[0] * along - front[0] * back, hy + right[1] * along - front[1] * back);
    return { x: c.x, y: c.y, rot: host.rot };
  }
  function inFront(host, p, gap, { faceHost = false } = {}) {
    const it = base(p), front = rotVec([0, 1], host.rot);
    const [hx, hy] = centerOf(host);
    const rot = faceHost ? (host.rot + 180) % 360 : host.rot;
    const c = { ...it, rot };
    const dist = host.d / 2 + gap + it.d / 2;
    setCenter(c, hx + front[0] * dist, hy + front[1] * dist);
    return { x: c.x, y: c.y, rot };
  }
  const corners = (p, inset = 6) => {
    const { w, d } = base(p);
    return [{ x: cw - w - inset, y: inset }, { x: inset, y: inset }, { x: cw - w - inset, y: cd - d - inset }, { x: inset, y: cd - d - inset }];
  };
  function rugUnder(p, cx, cy, rot = 0) {
    if (!p) return null;
    const it = { ...base(p), rot }; setCenter(it, cx, cy);
    const { w, d } = dimsRot(it, rot);
    it.x = clamp(it.x, 0, Math.max(0, cw - w)); it.y = clamp(it.y, 0, Math.max(0, cd - d));
    return push(it);
  }

  // ----- picks, grouped -----
  const all = c => picks.filter(p => p.category === c);
  const find = c => all(c)[0];
  const qtyOf = p => p.qty || 1;
  const units = c => all(c).flatMap(p => Array.from({ length: qtyOf(p) }, () => p));

  const sofa = find('sofa'), coffee = find('coffee_table'), tv = find('tv_unit'), arm = find('armchair');
  const rug = find('rug'), lamp = find('floor_lamp'), shelf = find('bookcase'), side = find('side_table');
  const bed = find('bed'), ns = find('nightstand'), dresser = find('dresser'), wardrobe = find('wardrobe');
  const dtable = find('dining_table'), chair = find('dining_chair'), desk = find('desk'), ochair = find('office_chair');
  const sideboard = find('sideboard'), consoleT = find('console_table'), pouffe = find('pouffe');

  let hero = null;

  if (roomType === 'living_room') {
    const s = sofa && against(sofa, ['N', 'W', 'E', 'S']);
    hero = s;
    const sofaWall = s ? wallOfItem(s) : 'N';
    const sc = s ? centerOf(s) : [cw / 2, cd / 2];
    let c = null;
    if (coffee && s) c = tryPlace(coffee, [inFront(s, coffee, 45), inFront(s, coffee, 35), inFront(s, coffee, 60)]);
    else if (coffee) c = tryPlace(coffee, [{ x: (cw - coffee.widthCm) / 2, y: cd / 2 }]);
    if (tv) against(tv, [OPP[sofaWall], ...(sofaWall === 'N' || sofaWall === 'S' ? ['E', 'W'] : ['S', 'N'])]);
    const rc = c ? centerOf(c) : sc;
    rugUnder(rug, rc[0], rc[1], s ? s.rot : 0);
    const sideWalls = sofaWall === 'N' || sofaWall === 'S' ? ['W', 'E'] : ['N', 'S'];
    const a = arm && against(arm, sideWalls, { shift: c ? (sideWalls[0] === 'W' ? rc[1] - cd / 2 : rc[0] - cw / 2) : 0 });
    if (side && s) tryPlace(side, [beside(s, side, 'left'), beside(s, side, 'right'), ...corners(side)]);
    if (lamp) tryPlace(lamp, [...(s ? [beside(s, lamp, 'right', 10), beside(s, lamp, 'left', 10)] : []), ...corners(lamp)]);
    if (shelf) against(shelf, [...sideWalls, OPP[sofaWall]], { along: 'start' });
    if (pouffe) tryPlace(pouffe, [...(a ? [inFront(a, pouffe, 12)] : []), ...(c ? [beside(c, pouffe, 'right', 25), beside(c, pouffe, 'left', 25)] : []), ...corners(pouffe)]);
    if (sideboard) against(sideboard, [...sideWalls, OPP[sofaWall]], { along: 'end' });
    if (consoleT) against(consoleT, [...sideWalls, OPP[sofaWall]], { along: 'start' });
  } else if (roomType === 'bedroom') {
    const b = bed && against(bed, ['N', 'W', 'E']);
    hero = b;
    if (b && ns) for (let i = 0; i < qtyOf(ns); i++) tryPlace(ns, [beside(b, ns, i % 2 ? 'right' : 'left', 8)]);
    if (wardrobe) against(wardrobe, ['W', 'S', 'E'], { along: 'end' });
    if (dresser) against(dresser, ['S', 'W', 'E'], { along: 'center' });
    const bc = b ? centerOf(b) : [cw / 2, cd / 2];
    if (rug) { const f = b ? rotVec([0, 1], b.rot) : [0, 1]; rugUnder(rug, bc[0] + f[0] * (b ? b.d * 0.3 : 0), bc[1] + f[1] * (b ? b.d * 0.3 : 0), b ? b.rot : 0); }
    if (pouffe && b) tryPlace(pouffe, [inFront(b, pouffe, 10)]);
    if (arm) against(arm, ['E', 'S', 'W'], { along: 'end' });
    if (lamp) tryPlace(lamp, [...corners(lamp)].reverse());
    if (sideboard) against(sideboard, ['S', 'E']);
    if (consoleT) against(consoleT, ['S', 'E']);
    if (shelf) against(shelf, ['E', 'S']);
  } else if (roomType === 'dining_room') {
    let t = null;
    if (dtable) {
      const tb = base(dtable);
      t = tryPlace(dtable, [{ x: (cw - tb.w) / 2, y: (cd - tb.d) / 2 }]);
    }
    hero = t;
    if (t && chair) {
      const n = qtyOf(chair), c = base(chair), tr = rectOf(t), tw = tr.x2 - tr.x1;
      const long = n >= 6 ? 4 : n, perSide = Math.ceil(long / 2);
      for (const side of ['N', 'S']) {
        const cnt = side === 'N' ? perSide : long - perSide;
        for (let i = 0; i < cnt; i++) {
          const cx = tr.x1 + (tw * (i + 0.5)) / cnt;
          tryPlace(chair, [{ rot: side === 'N' ? 0 : 180, x: cx - c.w / 2, y: side === 'N' ? tr.y1 - c.d - 3 : tr.y2 + 3 }]);
        }
      }
      if (n >= 6) {
        const mid = (tr.y1 + tr.y2) / 2;
        tryPlace(chair, [{ rot: 270, x: tr.x1 - c.d - 3, y: mid - c.w / 2 }]);
        tryPlace(chair, [{ rot: 90, x: tr.x2 + 3, y: mid - c.w / 2 }]);
      }
    }
    rugUnder(rug, cw / 2, cd / 2);
    if (sideboard) against(sideboard, ['N', 'W', 'E', 'S']);
    if (consoleT) against(consoleT, ['W', 'E', 'S']);
    if (shelf) against(shelf, ['W', 'E']);
    if (arm) against(arm, ['E', 'W'], { along: 'end' });
    if (lamp) tryPlace(lamp, corners(lamp));
  } else if (roomType === 'office') {
    const dk = desk && against(desk, ['N', 'W', 'E']);
    hero = dk;
    const ch = ochair || chair;
    if (dk && ch) tryPlace(ch, [inFront(dk, ch, 6, { faceHost: true })]);
    const dc = dk ? centerOf(dk) : [cw / 2, cd / 2];
    if (rug) { const f = dk ? rotVec([0, 1], dk.rot) : [0, 1]; rugUnder(rug, dc[0] + f[0] * 70, dc[1] + f[1] * 70, dk ? dk.rot : 0); }
    if (shelf) against(shelf, ['W', 'E', 'S']);
    if (arm) against(arm, ['E', 'S', 'W'], { along: 'end' });
    if (sideboard) against(sideboard, ['S', 'E', 'W']);
    if (consoleT) against(consoleT, ['S', 'E']);
    if (lamp) tryPlace(lamp, corners(lamp));
    if (pouffe) tryPlace(pouffe, corners(pouffe));
  } else {
    // "other": spread furniture around the walls, biggest first; rug in the middle
    const items = picks.filter(p => FLOOR_CATS.has(p.category) && p.category !== 'rug' && p.category !== 'plant')
      .flatMap(p => Array.from({ length: qtyOf(p) }, () => p)).sort((a, b) => b.widthCm * b.depthCm - a.widthCm * a.depthCm);
    const order = ['N', 'W', 'S', 'E'];
    items.forEach((p, i) => { const it = against(p, [...order.slice(i % 4), ...order.slice(0, i % 4)], { along: i % 2 ? 'end' : 'start' }); if (it && !hero) hero = it; });
    rugUnder(rug, cw / 2, cd / 2);
  }

  // a work corner in a room that is not an office (someone working or studying from home)
  if (roomType !== 'office' && desk && !placed.some(it => it.product === desk)) {
    const dk = against(desk, ['W', 'S', 'E', 'N'], { along: 'end' });
    if (dk && ochair) tryPlace(ochair, [inFront(dk, ochair, 6, { faceHost: true })]);
  }

  // =================== decor layer ===================
  const solids = () => placed.filter(isSolid);
  const touchesWall = (it, wall) => { const r = rectOf(it); return wall === 'N' ? r.y1 < 15 : wall === 'S' ? r.y2 > cd - 15 : wall === 'W' ? r.x1 < 15 : r.x2 > cw - 15; };
  const alongRange = (it, wall) => { const r = rectOf(it); return wall === 'N' || wall === 'S' ? [r.x1, r.x2] : [r.y1, r.y2]; };
  // is [a0,a1] x [e0,e1] on `wall` clear of openings, tall furniture and other wall decor?
  function wallSpanFree(wall, a0, a1, e0, e1) {
    if (a0 < 5 || a1 > wallLen[wall] - 5) return false;
    if (ops.some(o => o.wall === wall && a0 < o.a1 + 5 && a1 > o.a0 - 5 && e0 < o.top + 5 && e1 > o.sill - 5)) return false;
    for (const it of solids()) {
      if (!touchesWall(it, wall) || it.h < e0 - 2) continue;
      const [x0, x1] = alongRange(it, wall); if (a0 < x1 && a1 > x0) return false;
    }
    return !placed.some(o => o.mount === 'wall' && o.wall === wall && a0 < o.a1 + 4 && a1 > o.a0 - 4 && e0 < o.elev + o.h + 4 && e1 > o.elev - 4);
  }
  function mountOnWall(p, wall, centerAlong, elev, tag = {}) {
    const it = { ...base(p), rot: WALL_ROT[wall], mount: 'wall', wall, elev };
    const { w, d } = dimsRot(it, it.rot), half = it.w / 2;
    it.a0 = centerAlong - half; it.a1 = centerAlong + half;
    if (!wallSpanFree(wall, it.a0, it.a1, elev, elev + it.h)) return null;
    if (wall === 'N') { it.x = it.a0; it.y = 0; } if (wall === 'S') { it.x = it.a0; it.y = cd - d; }
    if (wall === 'W') { it.x = 0; it.y = it.a0; } if (wall === 'E') { it.x = cw - w; it.y = it.a0; }
    return push(Object.assign(it, tag));
  }
  function wallSpot(p, walls, elev, near = null) {
    const half = p.widthCm / 2;
    for (const wall of walls) {
      const cands = [];
      for (let a = half + 10; a <= wallLen[wall] - half - 10; a += 15) cands.push(a);
      const target = near != null ? near : wallLen[wall] / 2;
      cands.sort((x, y) => Math.abs(x - target) - Math.abs(y - target));
      for (const a of cands) { const it = mountOnWall(p, wall, a, elev); if (it) return it; }
    }
    return null;
  }

  // curtains: a pair at each window
  const curtainP = find('curtains');
  if (curtainP) {
    const wins = ops.filter(o => o.type === 'window');
    if (!wins.length) note(curtainP);
    for (const o of wins) {
      const pw = Math.min(curtainP.widthCm, 110), b = base(curtainP), elev = Math.max(0, ceilingCm - 6 - b.h);   // panels are gathered, so draw them narrower than the flat fabric
      for (const side of [-1, 1]) {
        const cx = side < 0 ? o.a0 - pw / 2 + 18 : o.a1 + pw / 2 - 18;
        const a = clamp(cx - pw / 2, 0, Math.max(0, wallLen[o.wall] - pw));
        const it = { ...b, w: pw, rot: WALL_ROT[o.wall], mount: 'wall', wall: o.wall, elev, curtain: true, a0: a, a1: a + pw };
        const { w, d } = dimsRot(it, it.rot);
        if (o.wall === 'N') { it.x = a; it.y = 0; } if (o.wall === 'S') { it.x = a; it.y = cd - d; }
        if (o.wall === 'W') { it.x = 0; it.y = a; } if (o.wall === 'E') { it.x = cw - w; it.y = a; }
        push(it);
      }
    }
  }

  // wall art: a gallery row over the hero piece, the rest on free walls
  const arts = units('wall_art');
  if (arts.length) {
    const rest = [];
    if (hero) {
      const wall = wallOfItem(hero), [a0, a1] = alongRange(hero, wall), mid = (a0 + a1) / 2, hw = a1 - a0;
      let used = 0; const row = [];
      for (const p of arts) { if (row.length < 3 && used + p.widthCm + 12 <= Math.max(hw * 1.1, 90)) { row.push(p); used += p.widthCm + 12; } else rest.push(p); }
      let cursor = mid - (used - 12) / 2;
      for (const p of row) {
        const elev = clamp(hero.h + 28, 110, Math.max(110, ceilingCm - 20 - (p.heightCm || 60)));
        const placedArt = mountOnWall(p, wall, cursor + p.widthCm / 2, elev, { hero: true });
        if (!placedArt) rest.push(p);
        cursor += p.widthCm + 12;
      }
    } else rest.push(...arts);
    const wallsPref = ['N', 'W'];   // N and W are the walls the default camera faces; the far walls would show the back of the frames
    for (const p of rest) { if (!wallSpot(p, wallsPref, clamp(125, 90, Math.max(90, ceilingCm - 30 - (p.heightCm || 60))))) note(p); }
  }
  // mirrors
  for (const p of units('mirror')) {
    const tallM = (p.heightCm || 80) >= 110;
    const elev = tallM ? 20 : clamp(125, 90, Math.max(90, ceilingCm - 30 - (p.heightCm || 60)));
    if (!wallSpot(p, ['W', 'N'], elev)) note(p);
  }
  // plants: corners and wall ends
  for (const p of units('plant')) {
    const b = base(p), cand = [...corners(p, 8), { x: cw / 2 - b.w / 2, y: 6 }, { x: 6, y: cd / 2 - b.d / 2 }, { x: cw - b.w - 6, y: cd / 2 - b.d / 2 }];
    for (let t = 0.1; t < 0.95; t += 0.1) {            // then anywhere along the walls
      cand.push({ x: (cw - b.w) * t, y: 6 }, { x: (cw - b.w) * t, y: cd - b.d - 6 }, { x: 6, y: (cd - b.d) * t }, { x: cw - b.w - 6, y: (cd - b.d) * t });
    }
    tryPlace(p, cand);
  }
  // cushions: sofa, then armchairs, then bed
  const cushionUnits = units('cushion');
  if (cushionUnits.length) {
    const hosts = [];
    for (const it of placed) if (it.product.category === 'sofa') hosts.push({ it, slots: Math.max(2, Math.min(4, Math.floor(it.w / 55))), kind: 'sofa' });
    for (const it of placed) if (it.product.category === 'armchair') hosts.push({ it, slots: 1, kind: 'armchair' });
    for (const it of placed) if (it.product.category === 'bed') hosts.push({ it, slots: Math.max(2, Math.min(4, Math.floor(it.w / 55))), kind: 'bed' });
    let u = 0;
    for (const hst of hosts) {
      const n = Math.min(hst.slots, cushionUnits.length - u);
      if (n <= 0) break;
      const h = hst.it, front = rotVec([0, 1], h.rot), right = rotVec([1, 0], h.rot), [hx, hy] = centerOf(h);
      const seatTop = hst.kind === 'bed' ? 52 : h.h * 0.45 + 12, backZ = hst.kind === 'bed' ? -h.d / 2 + 55 : -h.d / 2 + h.d * 0.25 + 14;
      const span = hst.kind === 'armchair' ? 0 : (h.w - (hst.kind === 'sofa' ? 40 : 20)) * 0.8;
      for (let i = 0; i < n; i++) {
        const p = cushionUnits[u++], lx = n === 1 ? 0 : -span / 2 + (span * i) / (n - 1);
        const it = { ...base(p), rot: h.rot, mount: 'on', elev: seatTop, hostRef: h, tilt: hst.kind === 'bed' ? 0.15 : 0.3 };
        setCenter(it, hx + right[0] * lx + front[0] * backZ, hy + right[1] * lx + front[1] * backZ);
        push(it);
      }
    }
    for (; u < cushionUnits.length; u++) note(cushionUnits[u]);
  }
  // table lamps on bedside tables, then side tables / consoles / sideboards / desks
  const lampUnits = units('table_lamp');
  if (lampUnits.length) {
    const hosts = ['nightstand', 'side_table', 'console_table', 'sideboard', 'desk'].flatMap(c => placed.filter(it => it.product.category === c));
    lampUnits.forEach((p, i) => {
      const h = hosts[i]; if (!h) { note(p); return; }
      const it = { ...base(p), rot: h.rot, mount: 'on', elev: h.h, hostRef: h };
      const [hx, hy] = centerOf(h); setCenter(it, hx, hy); push(it);
    });
  }
  // pendant light over the table / over the room's centre
  for (const p of units('pendant_lamp').slice(0, 2)) {
    const host = placed.find(it => it.product.category === 'dining_table') || placed.find(it => it.product.category === 'coffee_table') ||
      placed.find(it => it.product.category === 'desk') || placed.find(it => it.product.category === 'bed');
    const it = { ...base(p), rot: 0, mount: 'ceiling', elev: Math.max(150, ceilingCm - 95) };
    const [cx, cy] = host ? centerOf(host) : [cw / 2, cd / 2]; setCenter(it, cx, cy); push(it);
  }

  // =================== back to the real room ===================
  placed.sort((a, b) => ((b.product.category === 'rug') - (a.product.category === 'rug')));
  const uidOf = new Map(); placed.forEach((it, i) => uidOf.set(it, i + 1));
  const items = placed.map(it => {
    const out = {
      uid: uidOf.get(it), product: it.product, w: it.w, d: it.d, h: it.h, rot: it.rot, x: Math.round(it.x), y: Math.round(it.y),
      mount: it.mount, elev: Math.round(it.elev || 0), wall: it.wall, curtain: it.curtain, tilt: it.tilt,
      hostUid: it.hostRef ? uidOf.get(it.hostRef) : undefined,
    };
    if (transpose) { out.x = Math.round(it.y); out.y = Math.round(it.x); out.rot = TRANSPOSED_ROT[it.rot]; if (it.wall) out.wall = WALLMAP_T[it.wall]; }
    return out;
  });
  const counts = {};
  for (const it of items) counts[it.product.id] = (counts[it.product.id] || 0) + 1;
  return { items, unplaced, counts };
}
