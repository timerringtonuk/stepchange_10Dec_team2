import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { dimsOf, itemBase } from './layout.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { planks, brick, concrete, marble, lines, artTex } from './textures.js';

// ---------- colours ----------
const COLOR_WORDS = [
  ['black-brown', '#2d2622'], ['dark brown', '#4a3426'], ['light brown', '#a77b5a'], ['dark gray', '#4b4e52'], ['dark grey', '#4b4e52'],
  ['light gray', '#b9bbbd'], ['light grey', '#b9bbbd'], ['light beige', '#e4d9c3'], ['off-white', '#ebe7dc'], ['dark green', '#3f5a48'],
  ['light green', '#9db89e'], ['dark blue', '#34506e'], ['light blue', '#9fbfd6'], ['gray-green', '#7f9486'], ['gray-turquoise', '#7fa3a0'],
  ['anthracite', '#3b3e42'], ['black', '#2a2a2a'], ['white', '#f2f0ea'], ['gray', '#8a8d91'], ['grey', '#8a8d91'], ['beige', '#d6c6a8'],
  ['natural', '#d9c29a'], ['birch', '#e0c89a'], ['oak', '#c19a6b'], ['walnut', '#6b4a32'], ['pine', '#d9b77a'], ['ash', '#c8b79a'],
  ['bamboo', '#cfb77a'], ['brown', '#6b4a35'], ['green', '#6c8a6d'], ['blue', '#5d7ea0'], ['red', '#a0443a'], ['yellow', '#d9b94b'],
  ['pink', '#d9a3a5'], ['orange', '#d98a4b'], ['turquoise', '#4aa6a0'], ['silver', '#c0c4c8'], ['chrome', '#c8ccd0'], ['beech', '#d8b98a'],
  ['wood', '#c19a6b'], ['mahogany', '#6d3b2c'], ['brass', '#b89a4a'], ['multicolor', '#b08a6a'],
  ['ivory', '#efe8d8'], ['cream', '#ece3cf'], ['champagne', '#d9c7a3'], ['marble', '#e8e5df'], ['travertine', '#d9ccb4'], ['emerald', '#2f6b57'], ['ebony', '#2a2420'],
  ['bronze', '#8a6a3b'], ['gold', '#c9a24a'], ['navy', '#2f3f5f'], ['charcoal', '#3b3e42'], ['sand', '#d8c8a8'], ['taupe', '#a89580'], ['terracotta', '#c56e4e'],
  ['sage', '#8a9a7e'], ['blush', '#e0b8b0'], ['smoke', '#8a8a88'], ['stone', '#bfb8aa'], ['linen', '#e2d9c6'], ['fumed oak', '#6f5a43'], ['cognac', '#8b4a2b'], ['alabaster', '#efe9dc'], ['bleached oak', '#d8c7a4'],
].sort((a, b) => b[0].length - a[0].length);
const DEFAULT_COLOR = { sofa: '#8a8d91', armchair: '#8a8d91', bed: '#c19a6b', rug: '#c9b79c' };

function pickColor(name, cat) {
  const s = name.split(' ').slice(1).join(' ').toLowerCase();   // drop the model name (first word); the colour is somewhere after it
  for (const [w, c] of COLOR_WORDS) if (s.includes(w)) return c;
  return DEFAULT_COLOR[cat] || '#c19a6b';
}
const shade = (hex, f) => { const c = new THREE.Color(hex); c.multiplyScalar(f); return c; };

// ---------- model builders (local frame: width on x, depth on z, front toward +z, floor at y=0) ----------
export function mat(color, opts = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.0, ...opts }); }
export function box(g, w, h, d, x, y, z, m) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 0.1), Math.max(h, 0.1), Math.max(d, 0.1)), m);
  mesh.position.set(x, y, z); g.add(mesh); return mesh;
}
export function cyl(g, rt, rb, h, x, y, z, m, seg = 24) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  mesh.position.set(x, y, z); g.add(mesh); return mesh;
}
export function seeded(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

function buildSofa(g, w, d, h, color, arm = 0.1) {
  const fab = mat(color), cush = mat(shade(color, 1.1));
  const baseH = h * 0.45, armW = Math.min(18, w * arm), backD = d * 0.25;
  box(g, w, baseH, d, 0, baseH / 2, 0, fab);
  for (const sx of [-1, 1]) box(g, armW, h * 0.62, d, sx * (w / 2 - armW / 2), h * 0.31, 0, fab);
  box(g, w - armW * 2, h - baseH, backD, 0, baseH + (h - baseH) / 2, -d / 2 + backD / 2, fab);
  const n = w > 190 ? 3 : w > 130 ? 2 : 1, cw = (w - armW * 2) / n;
  for (let i = 0; i < n; i++) box(g, cw - 2, 12, d - backD - 2, -(w - armW * 2) / 2 + cw * (i + 0.5), baseH + 6, backD / 2, cush);
}
function buildTable(g, w, d, h, color) {
  const m = mat(color), t = 4, inset = 5;
  box(g, w, t, d, 0, h - t / 2, 0, m);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 5, h - t, 5, sx * (w / 2 - inset), (h - t) / 2, sz * (d / 2 - inset), m);
}
function buildBed(g, w, d, h, color, duvetColor) {
  const frame = mat(color), linen = mat('#ece8df'), duvet = mat(duvetColor || '#cfd3d4');
  box(g, w, 28, d, 0, 14, 0, frame);
  box(g, w - 6, 22, d - 12, 0, 28 + 11, 4, linen);
  box(g, w - 4, 7, d * 0.62, 0, 28 + 22 + 3, d * 0.16, duvet);
  box(g, w, Math.max(h, 70), 6, 0, Math.max(h, 70) / 2, -d / 2 + 3, frame);
  const pw = Math.min(60, w * 0.4);
  for (const sx of [-1, 1]) box(g, pw, 12, 36, sx * w * 0.22, 28 + 22 + 6, -d / 2 + 32, linen);
}
function buildTv(g, w, d, h, color) {
  const m = mat(color), dark = mat(shade(color, 0.55));
  box(g, w, h, d, 0, h / 2, 0, m);
  const n = w > 140 ? 3 : 2;
  for (let i = 1; i < n; i++) box(g, 0.8, h - 6, 0.6, -w / 2 + (w * i) / n, h / 2, d / 2 + 0.2, dark);
  const tvW = Math.min(w * 0.7, 140);
  box(g, tvW, tvW * 0.56, 3, 0, h + 4 + tvW * 0.28, -d * 0.1, mat('#17181a', { roughness: 0.3 }));
  box(g, 18, 4, 14, 0, h + 2, -d * 0.1, mat('#17181a'));
}
function buildBookcase(g, w, d, h, color, seed) {
  const m = mat(color), rnd = seeded(seed);
  for (const sx of [-1, 1]) box(g, 2.5, h, d, sx * (w / 2 - 1.25), h / 2, 0, m);
  box(g, w, h, 1, 0, h / 2, -d / 2 + 0.5, mat(shade(color, 0.9)));
  const n = Math.max(3, Math.round(h / 36));
  const bookColors = ['#a14b3a', '#3f6a80', '#d6c9a6', '#4e5d45', '#2c2c30', '#c9902e'];
  for (let i = 0; i <= n; i++) {
    const y = (h * i) / n + 1.25;
    box(g, w - 4, 2.5, d - 2, 0, Math.min(y, h - 1.25), 0, m);
    if (i < n && i > 0 || i === 0) {
      let x = -w / 2 + 6;
      while (x < w / 2 - 12 && rnd() > 0.15) {
        const bw = 2 + rnd() * 3, bh = Math.min(26, h / n - 6) * (0.65 + rnd() * 0.35);
        box(g, bw, bh, d * 0.6, x + bw / 2, y + 1.25 + bh / 2, -d * 0.05, mat(bookColors[Math.floor(rnd() * bookColors.length)]));
        x += bw + 0.4;
        if (rnd() > 0.82) x += 6 + rnd() * 10; // gap
      }
    }
  }
}
function buildChest(g, w, d, h, color, rows) {
  const m = mat(color), dark = mat(shade(color, 0.55));
  box(g, w, h, d, 0, h / 2, 0, m);
  for (let i = 1; i < rows; i++) box(g, w - 4, 0.8, 0.6, 0, (h * i) / rows, d / 2 + 0.2, dark);
  for (let i = 0; i < rows; i++) box(g, Math.min(10, w * 0.2), 1.2, 1.2, 0, (h * (i + 0.5)) / rows, d / 2 + 0.7, mat('#9a9a9a', { metalness: 0.6, roughness: 0.4 }));
}
function buildChair(g, w, d, h, color) {
  const m = mat(color), seatY = Math.min(46, h * 0.5);
  box(g, w, 4, d, 0, seatY, 0, m);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 3.5, seatY, 3.5, sx * (w / 2 - 3), seatY / 2, sz * (d / 2 - 3), m);
  box(g, w, h - seatY, 3, 0, seatY + (h - seatY) / 2, -d / 2 + 1.5, m);
}
function buildLamp(g, w, d, h, color) {
  const m = mat(color, { metalness: 0.3, roughness: 0.5 });
  const r = Math.max(w, d) / 2;
  cyl(g, r, r, 2, 0, 1, 0, m);
  cyl(g, 1.3, 1.3, h * 0.85, 0, h * 0.425, 0, m, 10);
  cyl(g, 11, 16, 24, 0, h - 14, 0, new THREE.MeshStandardMaterial({ color: '#f4ead2', emissive: '#f0d9a0', emissiveIntensity: 0.55, roughness: 0.9, side: THREE.DoubleSide }));
}

// ---- extra builders for the wider catalog ----
function rbox(g, w, h, d, x, y, z, m, r = 3) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(Math.max(w, 0.2), Math.max(h, 0.2), Math.max(d, 0.2), 3, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01)), m);
  mesh.position.set(x, y, z); g.add(mesh); return mesh;
}
function buildCabinet(g, w, d, h, color, doors, legs = 10) {
  const m = mat(color), dark = mat(shade(color, 0.55));
  box(g, w, h - legs, d, 0, legs + (h - legs) / 2, 0, m);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 4, legs, 4, sx * (w / 2 - 6), legs / 2, sz * (d / 2 - 6), dark);
  for (let i = 1; i < doors; i++) box(g, 0.8, h - legs - 6, 0.6, -w / 2 + (w * i) / doors, legs + (h - legs) / 2, d / 2 + 0.2, dark);
  for (let i = 0; i < doors; i++) box(g, 1.2, Math.min(18, h * 0.2), 1.4, -w / 2 + (w * (i + 0.5)) / doors + (i % 2 ? -4 : 4), legs + (h - legs) * 0.55, d / 2 + 0.8, mat('#9a9a9a', { metalness: 0.6, roughness: 0.4 }));
}
function buildWardrobe(g, w, d, h, color) {
  const m = mat(color), dark = mat(shade(color, 0.6));
  box(g, w, h, d, 0, h / 2, 0, m);
  const doors = Math.max(2, Math.round(w / 55));
  for (let i = 1; i < doors; i++) box(g, 0.8, h - 8, 0.6, -w / 2 + (w * i) / doors, h / 2, d / 2 + 0.2, dark);
  for (let i = 0; i < doors; i++) box(g, 1.4, 22, 1.6, -w / 2 + (w * (i + 0.5)) / doors + (i % 2 ? -5 : 5), h * 0.5, d / 2 + 0.9, mat('#9a9a9a', { metalness: 0.6, roughness: 0.4 }));
}
function buildOfficeChair(g, w, d, h, color) {
  const m = mat(color), metal = mat('#2b2b2b', { metalness: 0.4, roughness: 0.5 });
  const seatY = Math.min(48, h * 0.5);
  cyl(g, 2.5, 2.5, seatY - 6, 0, (seatY - 6) / 2 + 2, 0, metal, 10);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const arm = box(g, 26, 2.5, 3, Math.cos(a) * 13, 2, Math.sin(a) * 13, metal); arm.rotation.y = -a; }
  rbox(g, w * 0.95, 8, d * 0.9, 0, seatY, 0, m, 3);
  rbox(g, w * 0.9, h - seatY - 6, 6, 0, seatY + (h - seatY) / 2 + 2, -d * 0.4, m, 3);
}
function buildPouffe(g, w, d, h, color) {
  const m = mat(color, { roughness: 1 });
  if (Math.abs(w - d) < 6) { const c = cyl(g, w / 2, w / 2 * 0.96, h, 0, h / 2, 0, m, 32); }
  else rbox(g, w, h, d, 0, h / 2, 0, m, Math.min(8, h / 3));
}
function buildCushion(g, w, h, d, color, tilt = 0.3) {
  const c = rbox(g, w, h, d, 0, h / 2, 0, mat(color, { roughness: 1 }), Math.min(5, d / 2.2));
  c.rotation.x = -tilt; c.position.y = h / 2 * Math.cos(tilt);
}
function buildTableLamp(g, w, h, color) {
  const base = mat(color, { metalness: 0.3, roughness: 0.5 });
  cyl(g, w * 0.3, w * 0.34, h * 0.08, 0, h * 0.04, 0, base);
  cyl(g, 1.2, 1.2, h * 0.5, 0, h * 0.3, 0, base, 8);
  cyl(g, w * 0.3, w * 0.5, h * 0.38, 0, h * 0.78, 0, new THREE.MeshStandardMaterial({ color: '#f4ead2', emissive: '#f0d9a0', emissiveIntensity: 0.55, roughness: 0.9, side: THREE.DoubleSide }));
}
function buildPendant(g, w, h, cordLen, name, color) {
  const shadeM = new THREE.MeshStandardMaterial({ color: color || '#f4ead2', emissive: '#f0d9a0', emissiveIntensity: 0.45, roughness: 0.8, side: THREE.DoubleSide });
  cyl(g, 0.5, 0.5, cordLen, 0, h + cordLen / 2, 0, mat('#222'), 6);
  const n = name.toLowerCase();
  if (/globe|sphere|ball|orb/.test(n)) { const s = new THREE.Mesh(new THREE.SphereGeometry(w / 2, 24, 16), shadeM); s.position.y = w / 2; g.add(s); return; }
  if (/cone|dome|bowl|shade/.test(n) || true) cyl(g, w * 0.14, w / 2, h, 0, h / 2, 0, shadeM, 28);
}
function buildPlant(g, w, h, uid) {
  const rr = seeded(uid + 5), green = ['#4d7a4f', '#5f8a55', '#3f6a47'];
  const potH = Math.min(h * 0.25, 40);
  cyl(g, w * 0.5, w * 0.4, potH, 0, potH / 2, 0, mat('#c8b79a'));
  cyl(g, 1.6, 2.2, h - potH, 0, potH + (h - potH) / 2, 0, mat('#6b5a3c'), 8);
  for (let i = 0; i < 12; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(Math.max(8, w * 0.38), 10, 8), mat(green[i % 3], { roughness: 0.9 }));
    leaf.scale.set(1, 0.5, 1);
    leaf.position.set((rr() - 0.5) * w * 1.1, potH + (h - potH) * (0.35 + rr() * 0.65), (rr() - 0.5) * w * 1.1); g.add(leaf);
  }
}
function buildWallArt(g, it, theme) {
  const { w, h, d } = it;
  const art = theme?.art || ['frames', ['#f4f1ea', '#9aa6a0', '#c9b79c'], '#e8e0d0'];
  const kinds = ['abstract', 'lines', 'circle'], kind = kinds[it.uid % 3];
  box(g, w, h, d, 0, h / 2, 0, mat(art[2], { roughness: 0.5 }));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 7, h - 7), new THREE.MeshBasicMaterial({ map: artTex(art[1], it.uid * 7 + 1, kind) }));
  p.position.set(0, h / 2, d / 2 + 0.2); g.add(p);
}
function buildMirror(g, it, color) {
  const { w, h, d } = it;
  box(g, w, h, d, 0, h / 2, 0, mat(color, { roughness: 0.4 }));
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(w - 5, 2), Math.max(h - 5, 2)), new THREE.MeshStandardMaterial({ color: '#dbe8ef', emissive: '#9db6c4', emissiveIntensity: 0.45, metalness: 0.1, roughness: 0.05 }));
  gl.position.set(0, h / 2, d / 2 + 0.2); g.add(gl);
}
function buildCurtain(g, it, color) {
  const { w, h, d } = it, m = mat(color, { roughness: 1 }), n = Math.max(4, Math.round(w / 14));
  for (let i = 0; i < n; i++) box(g, w / n + 1, h, d + (i % 2) * 3, -w / 2 + (w * (i + 0.5)) / n, h / 2, (i % 2) * 1.5, i % 2 ? mat(shade(color, 0.92), { roughness: 1 }) : m);
  cyl(g, 1.2, 1.2, w + 8, 0, h + 3, 0, mat('#3a3a3a'), 8).rotation.z = Math.PI / 2;
}

export function buildItem(it, ctx = {}) {
  const p = it.product, g = new THREE.Group();
  const { w, d, h } = it;
  const color = it.color || pickColor(p.name, p.category);
  switch (p.category) {
    case 'sofa': buildSofa(g, w, d, h, color, 0.1); break;
    case 'armchair': buildSofa(g, w, d, h, color, 0.14); break;
    case 'bed': buildBed(g, w, d, h, color, it.duvet); break;
    case 'coffee_table': case 'side_table': case 'dining_table': case 'desk': case 'console_table': buildTable(g, w, d, h, color); break;
    case 'tv_unit': buildTv(g, w, d, h, color); break;
    case 'bookcase': buildBookcase(g, w, d, h, color, it.uid + 3); break;
    case 'dresser': buildChest(g, w, d, h, color, 4); break;
    case 'nightstand': buildChest(g, w, d, h, color, 2); break;
    case 'sideboard': buildCabinet(g, w, d, h, color, w > 140 ? 4 : 3); break;
    case 'wardrobe': buildWardrobe(g, w, d, h, color); break;
    case 'dining_chair': buildChair(g, w, d, h, color); break;
    case 'office_chair': buildOfficeChair(g, w, d, h, color); break;
    case 'pouffe': buildPouffe(g, w, d, h, color); break;
    case 'floor_lamp': buildLamp(g, w, d, h, color); break;
    case 'table_lamp': buildTableLamp(g, w, h, color); break;
    case 'pendant_lamp': buildPendant(g, w, h, it.cordLen ?? 60, p.name, color); break;
    case 'plant': buildPlant(g, w, h, it.uid); break;
    case 'cushion': buildCushion(g, w, h, d, color, it.tilt ?? 0.3); break;
    case 'wall_art': buildWallArt(g, it, ctx.theme); break;
    case 'mirror': buildMirror(g, it, pickColor(p.name, 'mirror') === '#c19a6b' ? '#2a2a2a' : pickColor(p.name, 'mirror')); break;
    case 'curtains': buildCurtain(g, it, /^#c19a6b$/i.test(color) ? '#d8d2c4' : color); break;
    case 'rug': box(g, w, 1.5, d, 0, 0.75, 0, mat(color, { roughness: 1 })); break;
    default: box(g, w, h, d, 0, h / 2, 0, mat(color));
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = p.category !== 'wall_art'; o.receiveShadow = true; } });
  return g;
}

// ---------- room shell ----------
function wallMaterial(theme, w, h) {
  const c = theme.wall;
  if (theme.wallTex === 'brick') { const t = brick(c); t.repeat.set(w / 130, h / 100); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); }
  if (theme.wallTex === 'shiplap') { const t = lines(c, 28, 0.16); t.repeat.set(w / 120, h / 110); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); }
  return mat(c, { roughness: 1 });
}

// A wall (as a group) with real holes for its doors/windows. `along` runs 0..len; `thick` is the wall thickness.
function buildWall(len, H, thick, openings, theme, ghost) {
  const g = new THREE.Group();
  const mk = (w, h) => {
    const m = ghost ? new THREE.MeshStandardMaterial({ color: '#dfe6ea', transparent: true, opacity: 0.1, depthWrite: false }) : wallMaterial(theme, w, h);
    return m;
  };
  const seg = (a0, a1, e0, e1) => {
    if (a1 - a0 < 0.5 || e1 - e0 < 0.5) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(a1 - a0, e1 - e0, thick), mk(a1 - a0, e1 - e0));
    m.position.set((a0 + a1) / 2, (e0 + e1) / 2, 0); m.receiveShadow = !ghost; m.castShadow = !ghost; g.add(m);
  };
  const ops = [...openings].sort((a, b) => a.offset - b.offset);
  let cursor = 0;
  const frameM = ghost ? new THREE.MeshStandardMaterial({ color: '#f3f0ea', transparent: true, opacity: 0.3, depthWrite: false }) : mat(theme.wall === '#2f6f73' || theme.wallTex === 'brick' ? '#f3f0ea' : '#fbfaf6', { roughness: 0.6 });
  for (const o of ops) {
    const a0 = clamp(o.offset, 0, len), a1 = clamp(o.offset + o.width, 0, len);
    const sill = o.type === 'window' ? (o.sill ?? 90) : 0, top = Math.min(H, sill + (o.height ?? (o.type === 'window' ? 130 : 205)));
    seg(cursor, a0, 0, H);
    if (sill > 0) seg(a0, a1, 0, sill);
    seg(a0, a1, top, H);
    cursor = a1;
    // frame
    const fb = (w, h, x, y) => { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, thick + 3), frameM); f.position.set(x, y, 0); f.castShadow = !ghost; g.add(f); };
    fb(a1 - a0 + 8, 4, (a0 + a1) / 2, top + 2); fb(4, top - sill, a0 - 2, (top + sill) / 2); fb(4, top - sill, a1 + 2, (top + sill) / 2);
    if (o.type === 'window') {
      fb(a1 - a0 + 8, 4, (a0 + a1) / 2, sill - 2); fb(2.5, top - sill, (a0 + a1) / 2, (top + sill) / 2); fb(a1 - a0, 2.5, (a0 + a1) / 2, (top + sill) / 2);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(a1 - a0, top - sill), new THREE.MeshStandardMaterial({ color: '#cfe8f7', transparent: true, opacity: ghost ? 0.25 : 0.45, roughness: 0.1, metalness: 0.2, emissive: '#cfe8f7', emissiveIntensity: 0.5, side: THREE.DoubleSide }));
      glass.position.set((a0 + a1) / 2, (top + sill) / 2, 0); g.add(glass);
    } else {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(a1 - a0, top, 3.5), ghost ? new THREE.MeshStandardMaterial({ color: '#e9e3d6', transparent: true, opacity: 0.22, depthWrite: false }) : mat('#e9e3d6', { roughness: 0.7 }));
      leaf.position.set((a0 + a1) / 2, top / 2, 0); leaf.castShadow = !ghost; g.add(leaf);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), mat('#b8a15a', { metalness: 0.7, roughness: 0.3 }));
      knob.position.set(a1 - 8, 100, 4); g.add(knob);
    }
  }
  seg(cursor, len, 0, H);
  return g;
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---------- viewer ----------
export function createViewer(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#EFEBE3');
  const camera = new THREE.PerspectiveCamera(40, 1, 10, 20000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.enableDamping = false;

  scene.add(new THREE.HemisphereLight('#ffffff', '#c9baa0', 1.9), new THREE.AmbientLight('#ffffff', 0.5));
  const sun = new THREE.DirectionalLight('#fff4de', 1.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);

  let content = new THREE.Group();
  scene.add(content);

  const render = () => renderer.render(scene, camera);
  controls.addEventListener('change', render);

  function resize() {
    const w = container.clientWidth || 600, h = container.clientHeight || 420;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix(); render();
  }
  new ResizeObserver(resize).observe(container);

  const NEUTRAL = { wall: '#f4f1ea', floor: ['planks', '#d6c4a3'], art: ['frames', ['#f4f1ea', '#9aa6a0', '#c9b79c'], '#e8e0d0'] };

  function setScene(room, items, ceilingCm = 250, { theme = NEUTRAL, openings = [] } = {}) {
    scene.remove(content);
    content.traverse(o => { o.geometry?.dispose?.(); });
    content = new THREE.Group(); scene.add(content);
    const W = room.widthCm, L = room.lengthCm, H = ceilingCm;

    // floor
    const [ftype, fcol] = theme.floor || NEUTRAL.floor;
    const ftex = ftype === 'concrete' ? concrete(fcol) : ftype === 'marble' ? marble(fcol) : planks(fcol);
    ftex.repeat.set(W / 170, L / 170);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 4, L), new THREE.MeshStandardMaterial({ map: ftex, roughness: ftype === 'marble' ? 0.3 : 0.85 }));
    floor.position.set(W / 2, -2, L / 2); floor.receiveShadow = true; content.add(floor);

    // walls: N (back) and W (left) are solid; E and S are ghosted so you can see in
    const T = 8;
    const wl = (wall, ghost) => buildWall(wall === 'N' || wall === 'S' ? W : L, H, T, openings.filter(o => o.wall === wall), theme, ghost);
    const wN = wl('N', false); wN.position.set(0, 0, -T / 2); content.add(wN);
    const wS = wl('S', true); wS.position.set(0, 0, L + T / 2); content.add(wS);
    // side walls run along z: rotating -90° about Y maps the wall's local +x (0..len) to world +z (0..L)
    const wW = wl('W', false); wW.rotation.y = -Math.PI / 2; wW.position.set(-T / 2, 0, 0); content.add(wW);
    const wE = wl('E', true); wE.rotation.y = -Math.PI / 2; wE.position.set(W + T / 2, 0, 0); content.add(wE);

    // skirting and optional panelling
    const skirt = mat('#f3f0ea');
    box(content, W, 9, 2, W / 2, 4.5, 1, skirt); box(content, 2, 9, L, 1, 4.5, L / 2, skirt);
    if (theme.wainscot) { const wm = mat(theme.wainscot, { roughness: 0.7 }); box(content, W, 100, 3, W / 2, 50, 1.5, wm); box(content, 3, 100, L, 1.5, 50, L / 2, wm); box(content, W, 5, 5, W / 2, 102, 2.5, mat('#f3efe6')); box(content, 5, 5, L, 2.5, 102, L / 2, mat('#f3efe6')); }

    // items
    const itemById = new Map(items.map(i => [i.uid, i]));
    for (const it of items) {
      const mount = it.mount || 'floor';
      const e = { ...it };
      if (mount === 'ceiling') e.cordLen = Math.max(5, H - (it.elev || 0) - it.h);
      const g = buildItem(e, { theme });
      const { w, d } = dimsOf(it);
      g.position.set(it.x + w / 2, it.elev || 0, it.y + d / 2);
      g.rotation.y = -it.rot * Math.PI / 180;
      content.add(g);
    }

    const span = Math.max(W, L);
    sun.position.set(W * 0.9, H * 2.2, L * 1.1); sun.target.position.set(W / 2, 0, L / 2);
    const sc = sun.shadow.camera; sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span; sc.near = 10; sc.far = H * 6; sc.updateProjectionMatrix();

    controls.target.set(W / 2, 40, L / 2);
    if (!setScene.positioned) {
      camera.position.set(W / 2 + span * 0.55, span * 0.85, L / 2 + span * 1.05);
      setScene.positioned = true;
    }
    controls.minDistance = 100; controls.maxDistance = span * 4;
    controls.update(); render();
  }

  function resetView(room, preset = 'iso') {
    const W = room.widthCm, L = room.lengthCm, span = Math.max(W, L);
    if (preset === 'hero') {            // lower, closer, editorial angle from the front-right corner
      camera.fov = 52; camera.updateProjectionMatrix();
      camera.position.set(W * 0.92 + span * 0.18, Math.max(150, span * 0.36), L * 0.98 + span * 0.42);
      controls.target.set(W * 0.38, 80, L * 0.28);
    } else {
      camera.fov = 40; camera.updateProjectionMatrix();
      camera.position.set(W / 2 + span * 0.55, span * 0.85, L / 2 + span * 1.05);
      controls.target.set(W / 2, 40, L / 2);
    }
    controls.update(); render();
  }
  function dispose() { try { renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); } catch {} }
  function snapshot() { render(); return renderer.domElement.toDataURL('image/png'); }
  resize();
  return { setScene, resize, snapshot, resetView, dispose };
}

// ---------- product thumbnails (illustrative product shots rendered by the engine) ----------
let thumb = null;
const thumbCache = new Map();
const hashId = str => [...String(str)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function renderProductThumb(product, size = 360) {
  if (thumbCache.has(product.id)) return thumbCache.get(product.id);
  if (!thumb) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(size, size); renderer.setPixelRatio(1);
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#F1ECE3');
    scene.add(new THREE.HemisphereLight('#ffffff', '#d9cdb8', 2.1), new THREE.AmbientLight('#ffffff', 0.55));
    const key = new THREE.DirectionalLight('#fff3dc', 1.6); key.position.set(120, 260, 200); scene.add(key);
    const camera = new THREE.PerspectiveCamera(32, 1, 5, 6000);
    thumb = { renderer, scene, camera, group: null };
  }
  const { renderer, scene, camera } = thumb;
  if (thumb.group) scene.remove(thumb.group);
  const base = itemBase(product);
  const it = { ...base, uid: hashId(product.id), cordLen: 18 };
  const g = new THREE.Group();
  const model = buildItem(it, {});
  g.add(model);
  if (base.mount === 'wall' || base.mount === 'ceiling') model.position.y = 0;
  scene.add(g); thumb.group = g;
  // soft ground disc for floor pieces
  if (base.mount === 'floor' || base.mount === 'on') {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(Math.max(base.w, base.d) * 0.95, 48), new THREE.MeshBasicMaterial({ color: '#E6DED1' }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = -0.2; g.add(disc);
  }
  const box = new THREE.Box3().setFromObject(model), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  const r = Math.max(sz.x, sz.y * 1.1, sz.z) * (base.mount === 'wall' ? 1.15 : 1.35);
  const dir = base.mount === 'wall' ? new THREE.Vector3(0.25, 0.1, 1) : product.category === 'rug' ? new THREE.Vector3(0.35, 1.2, 0.8) : new THREE.Vector3(0.75, 0.5, 1);
  camera.position.copy(c).add(dir.normalize().multiplyScalar(r * 1.7 + 30));
  camera.lookAt(c); camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/jpeg', 0.86);
  thumbCache.set(product.id, url);
  return url;
}

