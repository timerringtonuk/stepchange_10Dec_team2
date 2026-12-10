// Renders illustrative room vignettes (living room, bedroom, dining room, home office) in any style.
// Used to export the imagery for the app (hero, style cards, room cards, inspiration feed).
import * as THREE from 'three';
import { buildItem, mat, box, cyl, seeded } from './render3d.js';

import { planks, brick, concrete, marble, lines, rugTex, artTex } from './textures.js';
import { STYLE_SCENES as S } from './styledata.js';

// ---------- scene ----------
export function styleIds() { return Object.keys(S); }

export function renderStylePreview(container, id, opts = {}) {
  const cfg = S[id]; if (!cfg) throw new Error('unknown style ' + id);
  const room = opts.room || 'living';
  const W = 480, D = 470, H = 265;
  const w = container.clientWidth || innerWidth, h = container.clientHeight || innerHeight;
  const portrait = h > w * 1.05;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(w, h); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.style.display = 'block'; container.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#e9e6e0');

  const camera = new THREE.PerspectiveCamera(portrait ? 66 : 60, w / h, 10, 5000);
  camera.position.set(W * 0.56, portrait ? 130 : 125, D + (portrait ? 150 : 75)); camera.lookAt(W * 0.47, portrait ? 100 : 92, 80);

  scene.add(new THREE.HemisphereLight('#ffffff', '#e0d6c4', 2.2), new THREE.AmbientLight('#ffffff', 0.7));
  const sun = new THREE.DirectionalLight('#fff1d6', 2.3);
  sun.position.set(-260, 330, 330); sun.target.position.set(W / 2, 0, 160);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 1200 }); sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);

  const g = new THREE.Group(); scene.add(g);
  const shadowAll = o => o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

  // floor
  const [ftype, fcol] = cfg.floor;
  const ftex = ftype === 'planks' ? planks(fcol) : ftype === 'concrete' ? concrete(fcol) : marble(fcol);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 4, D), new THREE.MeshStandardMaterial({ map: ftex, roughness: ftype === 'marble' ? 0.25 : 0.8 }));
  floor.position.set(W / 2, -2, D / 2); floor.receiveShadow = true; g.add(floor);

  // walls
  const wallMat = c => {
    if (cfg.wallTex === 'brick') { const t = brick(c); t.repeat.set(3.5, 2); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); }
    if (cfg.wallTex === 'shiplap') { const t = lines(c, 28, 0.16); t.repeat.set(2, 3.5); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); }
    return mat(c, { roughness: 1 });
  };
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, 8), wallMat(cfg.wall)); back.position.set(W / 2, H / 2, -4); back.receiveShadow = true; g.add(back);
  const left = new THREE.Mesh(new THREE.BoxGeometry(8, H, D), wallMat(cfg.wall)); left.position.set(-4, H / 2, D / 2); left.receiveShadow = true; g.add(left);
  const right = new THREE.Mesh(new THREE.BoxGeometry(8, H, D), wallMat(cfg.wall)); right.position.set(W + 4, H / 2, D / 2); right.receiveShadow = true; g.add(right);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(W, 6, D), new THREE.MeshBasicMaterial({ color: '#f4f1ea' })); ceil.position.set(W / 2, H + 3, D / 2); g.add(ceil);
  for (const [x, z, bw, bd] of [[W / 2, 1.5, W, 3], [1.5, D / 2, 3, D], [W - 1.5, D / 2, 3, D]]) box(g, bw, 10, bd, x, 5, z, mat('#f3f0ea'));
  if (cfg.wainscot || cfg.panels) {
    const wc = cfg.wainscot || cfg.panels, m = mat(wc, { roughness: 0.7 });
    const panel = (x, z, rx, rz) => { box(g, rx, 100, rz, x, 55, z, m); box(g, rx + 1, 6, rz + 2, x, 107, z, mat('#f3efe6')); };
    panel(W / 2, 3, W, 4); panel(3, D / 2, 4, D); panel(W - 3, D / 2, 4, D);
    if (cfg.panels) for (let x = 40; x < W - 20; x += 80) box(g, 60, 70, 1.4, x + 20, 150, 1, mat('#e2d7c0'));
  }

  // window on left wall, with daylight
  const winZ = 150, winLen = 150, winY = 150, winH = 130;
  box(g, 2, winH, winLen, 0.5, winY, winZ, new THREE.MeshStandardMaterial({ color: '#fff7e4', emissive: '#fff1d0', emissiveIntensity: 0.9 }));
  const fm = mat(cfg.metalShelf ? '#1c1c1c' : cfg.wallTex === 'shiplap' ? '#1c1c1c' : '#f5f3ee');
  box(g, 5, winH + 8, 5, 2, winY, winZ - winLen / 2, fm); box(g, 5, winH + 8, 5, 2, winY, winZ + winLen / 2, fm);
  box(g, 5, 5, winLen + 8, 2, winY + winH / 2, winZ, fm); box(g, 5, 5, winLen + 8, 2, winY - winH / 2, winZ, fm); box(g, 4, winH, 3, 2.5, winY, winZ, fm); box(g, 4, 3, winLen, 2.5, winY, winZ, fm);
  if (cfg.curtain) for (const dz of [-1, 1]) box(g, 14, 215, 52, 10, 118, winZ + dz * (winLen / 2 + 30), mat(cfg.curtain, { roughness: 1 }));
  if (cfg.curtain) box(g, 4, 4, winLen + 130, 6, 228, winZ, mat(cfg.metal));
  const sunWin = new THREE.PointLight('#fff0d0', 0.6, 700); sunWin.position.set(40, 170, winZ); g.add(sunWin);

  // rug (size and position depend on the room)
  const RUG = { living: [300, 220, 175], bedroom: [280, 250, 175], dining: [340, 250, 215], office: [230, 170, 200] }[room];
  if (cfg.rug) {
    const [kind, c1, c2, c3] = cfg.rug;
    const rug = new THREE.Mesh(new THREE.BoxGeometry(RUG[0], 1.5, RUG[1]), new THREE.MeshStandardMaterial({ map: rugTex(kind, c1, c2, c3), roughness: 1 }));
    rug.position.set(W / 2, 0.8, RUG[2]); rug.receiveShadow = true; g.add(rug);
  }

  const place = (category, name, w_, d_, h_, x, z, rotDeg = 0, color, extra = {}) => {
    const it = { uid: Math.floor(x + z), product: { category, name }, w: w_, d: d_, h: h_, color, ...extra };
    const m = buildItem(it); m.position.set(x, 0, z); m.rotation.y = -rotDeg * Math.PI / 180; g.add(m); return m;
  };
  const k = cfg.low ? 0.8 : 1;
  const glowMat = new THREE.MeshStandardMaterial({ color: '#f4ead2', emissive: '#f0d9a0', emissiveIntensity: 0.5 });
  const tableLamp = (x, z, y) => { const m = place('table_lamp', 'lamp', 24, 24, 48, x, z, 0, cfg.metal); m.position.y = y; return m; };
  const cushionsOn = (cx, cz, y, n, spread, tilt = -0.28) => {
    (cfg.cushions || []).slice(0, n).forEach((c, i, arr) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(40, 38, 12), mat(c, { roughness: 1 }));
      m.position.set(cx + (i - (arr.length - 1) / 2) * spread, y, cz); m.rotation.set(tilt, ((i % 2) - 0.5) * 0.2, 0); m.castShadow = true; g.add(m);
    });
  };

  let lampX = W / 2 - 150, lampZ = 42;          // floor lamp position (per room below)
  let pendantZ = 170;
  let artY = 158;

  if (room === 'living') {
    const sofaD = 96, sofaZ = 22 + sofaD / 2;
    place('sofa', 'sofa', 225, sofaD, 84 * k, W / 2, sofaZ, 0, cfg.sofa);
    cushionsOn(W / 2, sofaZ - 22, 62 * k, 9, 62);
    place('coffee_table', 'table', cfg.sparse ? 90 : 115, 62, 44 * k, W / 2, 178, 0, cfg.wood);
    if (cfg.arm) place('armchair', 'chair', 82, 86, 80 * k, W - 88, 215, 60, cfg.arm);
    place('side_table', 'table', 46, 46, 54 * k, W / 2 + 150, 50, 0, cfg.wood);
    cyl(g, 7, 12, 26, W / 2 + 150, 54 * k + 13, 50, glowMat);
    if (cfg.shelf) place('bookcase', 'shelf', 95, 32, 185, 82, 22, 0, cfg.metalShelf ? '#222' : cfg.wood, { uid: 14 });
    lampX = cfg.shelf ? W / 2 - 150 : W / 2 - 148;
  } else if (room === 'bedroom') {
    const bedD = 212, bz = 22 + bedD / 2;
    place('bed', 'bed', 170, bedD, 105, W / 2, bz, 0, cfg.wood, { duvet: cfg.sofa });
    cushionsOn(W / 2, 22 + 46, 62, 3, 52, -0.12);
    for (const sx of [-1, 1]) { place('nightstand', 'table', 46, 40, 52, W / 2 + sx * 125, 44, 0, cfg.wood); tableLamp(W / 2 + sx * 125, 44, 52); }
    place('pouffe', 'bench', 130, 42, 42, W / 2, bz + bedD / 2 + 38, 0, cfg.arm || cfg.sofa);
    if (cfg.arm) place('armchair', 'chair', 80, 84, 78, W - 85, 270, 60, cfg.arm);
    place('dresser', 'dresser', 110, 45, 82, 70, 22 + 22, 0, cfg.wood);
    lampX = W - 55; lampZ = 120; pendantZ = 190; artY = 175;
  } else if (room === 'dining') {
    const tz = 215;
    place('dining_table', 'table', 210, 100, 75, W / 2, tz, 0, cfg.wood);
    for (const sx of [-1, 0, 1]) { place('dining_chair', 'chair', 46, 50, 90, W / 2 + sx * 65, tz - 50 - 24, 0, cfg.arm || cfg.sofa); place('dining_chair', 'chair', 46, 50, 90, W / 2 + sx * 65, tz + 50 + 24, 180, cfg.arm || cfg.sofa); }
    place('sideboard', 'sideboard', 190, 46, 80, W / 2, 22 + 23, 0, cfg.wood);
    // vase and bowl on the table
    cyl(g, 7, 9, 24, W / 2, 75 + 12, tz, mat(cfg.arm || '#d9c7a3', { roughness: 0.6 }));
    lampX = W - 60; lampZ = 70; pendantZ = tz; artY = 150;
  } else if (room === 'office') {
    place('desk', 'desk', 150, 72, 75, W / 2 - 20, 22 + 36, 0, cfg.wood);
    place('office_chair', 'chair', 56, 56, 98, W / 2 - 20, 22 + 72 + 30, 180, cfg.arm || cfg.sofa);
    tableLamp(W / 2 - 80, 50, 75);
    place('bookcase', 'shelf', 100, 34, 190, 85 + 130, 22 + 17, 0, cfg.metalShelf ? '#222' : cfg.wood, { uid: 21 });
    place('bookcase', 'shelf', 100, 34, 190, W - 70, 22 + 17, 0, cfg.metalShelf ? '#222' : cfg.wood, { uid: 22 });
    if (cfg.arm) place('armchair', 'chair', 80, 84, 80, 80, 250, 120, cfg.arm);
    lampX = 60; lampZ = 70; artY = 165;
  }

  // floor lamp
  if (cfg.lamp === 'arc') {
    cyl(g, 18, 20, 3, lampX, 1.5, lampZ, mat(cfg.metal)); cyl(g, 1.5, 1.5, 190, lampX, 95, lampZ, mat(cfg.metal), 10);
    const arm = new THREE.Mesh(new THREE.TorusGeometry(48, 1.5, 8, 24, Math.PI / 2), mat(cfg.metal)); arm.position.set(lampX + 48, 190, lampZ); g.add(arm);
    cyl(g, 14, 22, 22, lampX + 96, 195, lampZ + 2, new THREE.MeshStandardMaterial({ color: cfg.metal, emissive: '#ffe9b8', emissiveIntensity: 0.3 }));
  } else if (cfg.lamp === 'tripod') {
    for (const a of [0, 2.1, 4.2]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 150, 8), mat(cfg.wood)); leg.position.set(lampX + Math.cos(a) * 12, 72, lampZ + Math.sin(a) * 12); leg.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); g.add(leg); }
    cyl(g, 22, 26, 28, lampX, 160, lampZ, new THREE.MeshStandardMaterial({ color: '#f4ead2', emissive: '#f0d9a0', emissiveIntensity: 0.5, side: THREE.DoubleSide }));
  } else place('floor_lamp', 'lamp', 30, 30, cfg.lamp === 'paper' ? 140 : 165, lampX, lampZ, 0, cfg.metal);
  if (cfg.lamp === 'paper') { const s = new THREE.Mesh(new THREE.SphereGeometry(30, 20, 14), new THREE.MeshStandardMaterial({ color: '#f6efdc', emissive: '#f2dfae', emissiveIntensity: 0.55 })); s.position.set(lampX, 150, lampZ); g.add(s); }

  // plants
  const green = ['#4d7a4f', '#5f8a55', '#3f6a47'];
  const plant = (x, z, s, tall) => {
    const pot = cyl(g, 15 * s, 11 * s, 28 * s, x, 14 * s, z, mat(cfg.floor[0] === 'concrete' ? '#555' : '#c8b79a')); pot.castShadow = true;
    const rr = seeded(Math.floor(x));
    if (tall) { cyl(g, 1.6 * s, 2.2 * s, 90 * s, x, 70 * s, z, mat('#6b5a3c'), 8); }
    for (let i = 0; i < (tall ? 9 : 11); i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry((tall ? 17 : 11) * s, 10, 8), mat(green[i % 3], { roughness: 0.9 }));
      leaf.scale.set(1, tall ? 0.45 : 1.7, 1);
      leaf.position.set(x + (rr() - 0.5) * 34 * s, (tall ? 62 + rr() * 60 : 38 + rr() * 36) * s, z + (rr() - 0.5) * 34 * s); leaf.castShadow = true; g.add(leaf);
    }
  };
  const spots = room === 'living' ? [[W - 38, 40, 1.15, true], [60, 330, 0.9, false], [W - 40, 380, 1, true], [W / 2 - 150, 280, 0.8, false], [34, 440, 1, true]]
    : room === 'bedroom' ? [[W - 40, 40, 1.1, true], [40, 400, 0.9, false], [W - 40, 420, 1, true], [34, 300, 0.8, false], [34, 440, 1, true]]
    : room === 'dining' ? [[W - 40, 45, 1.1, true], [40, 40, 1.1, true], [W - 40, 400, 1, true], [34, 360, 0.8, false], [34, 440, 1, true]]
    : [[W - 40, 300, 1.1, true], [40, 400, 0.9, false], [W - 40, 440, 1, true], [34, 300, 0.8, false], [34, 440, 1, true]];
  for (let i = 0; i < cfg.plants; i++) plant(...spots[i]);
  if (id === 'bohemian') { // hanging plants
    for (const [x, y] of [[W - 120, 215], [W - 60, 190]]) { cyl(g, 0.5, 0.5, 70, x, y + 35, 60, mat('#8a6d3b'), 6); cyl(g, 12, 9, 14, x, y - 4, 60, mat('#c0602f')); for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(7, 8, 6), mat(green[i % 3])); l.scale.set(1, 3.2, 1); l.position.set(x + (i - 3) * 4, y - 22 - (i % 2) * 8, 60 + (i % 3) * 3); g.add(l); } }
  }

  // wall art on the back wall
  const [akind, acol, aframe] = cfg.art;
  const frame = (cx, cy, fw, fh, seed, kind = 'abstract') => {
    box(g, fw, fh, 3, cx, cy, 2, mat(aframe, { roughness: 0.5 }));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(fw - 7, fh - 7), new THREE.MeshBasicMaterial({ map: artTex(acol, seed, kind) })); p.position.set(cx, cy, 3.7); g.add(p);
  };
  const ax = room === 'office' ? W / 2 - 20 : W / 2, ay = artY;
  if (akind === 'single') frame(ax, ay, 120, 85, 3);
  if (akind === 'circle') frame(ax, ay, 90, 90, 4, 'circle');
  if (akind === 'frames') { frame(ax - 62, ay, 55, 75, 5); frame(ax + 2, ay + 8, 55, 75, 6, 'lines'); frame(ax + 66, ay, 55, 75, 7); }
  if (akind === 'gallery') for (const [dx, dy, fw, fh, sd] of [[-100, 8, 50, 70, 8], [-45, 30, 60, 45, 9], [-40, -20, 45, 45, 10], [20, 14, 60, 80, 11], [85, 28, 45, 55, 12], [80, -12, 55, 40, 13], [138, 10, 40, 60, 14]]) frame(ax + dx, ay + dy, fw, fh, sd, sd % 3 === 0 ? 'circle' : 'abstract');

  if (cfg.pendant !== 'none' && cfg.pendant && room !== 'office') {
    const px = W / 2, pz = pendantZ, pcol = cfg.metal;
    cyl(g, 0.6, 0.6, 70, px, H - 35, pz, mat(pcol), 6);
    const glow = new THREE.MeshStandardMaterial({ color: '#f6efdc', emissive: '#f2dfae', emissiveIntensity: 0.6, side: THREE.DoubleSide });
    if (cfg.pendant === 'globe') { const s = new THREE.Mesh(new THREE.SphereGeometry(20, 18, 14), glow); s.position.set(px, H - 80, pz); g.add(s); }
    if (cfg.pendant === 'cone') cyl(g, 6, 24, 28, px, H - 82, pz, new THREE.MeshStandardMaterial({ color: pcol, emissive: '#ffe9b8', emissiveIntensity: 0.25, side: THREE.DoubleSide }));
    if (cfg.pendant === 'paper') { const s = new THREE.Mesh(new THREE.SphereGeometry(30, 18, 14), glow); s.scale.set(1, 0.8, 1); s.position.set(px, H - 90, pz); g.add(s); }
    if (cfg.pendant === 'industrial') cyl(g, 8, 28, 22, px, H - 84, pz, new THREE.MeshStandardMaterial({ color: '#1c1c1c', emissive: '#ffe0a0', emissiveIntensity: 0.15, side: THREE.DoubleSide }));
    if (cfg.pendant === 'chandelier') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(30, 1.6, 8, 28), mat(pcol, { metalness: 0.7, roughness: 0.3 })); ring.rotation.x = Math.PI / 2; ring.position.set(px, H - 80, pz); g.add(ring);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(4.5, 8, 6), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffe7b0', emissiveIntensity: 1 })); b.position.set(px + Math.cos(a) * 30, H - 74, pz + Math.sin(a) * 30); g.add(b); }
    }
  }
  shadowAll(g);
  renderer.render(scene, camera);
  window.__ready = true;
  return renderer;
}
