import * as THREE from 'three';
import { seeded } from './render3d.js';

// ---------- procedural textures ----------
export function tex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export const planks = (color, pw = 64) => tex(512, 512, (ctx, w, h) => {
  const r = seeded(11); ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < w / pw; i++) {
    ctx.fillStyle = `rgba(${r() > 0.5 ? '0,0,0' : '255,255,255'},${0.03 + r() * 0.07})`; ctx.fillRect(i * pw, 0, pw, h);
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(i * pw, 0, 1.5, h);
    for (let k = 0; k < 14; k++) { ctx.fillStyle = `rgba(0,0,0,${r() * 0.05})`; ctx.fillRect(i * pw + r() * pw, r() * h, 1, 40 + r() * 120); }
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(i * pw, (r() * h) | 0, pw, 1.5);
  }
}, 3, 3);
export const brick = base => tex(512, 512, (ctx, w, h) => {
  const r = seeded(5); ctx.fillStyle = '#d4cabb'; ctx.fillRect(0, 0, w, h);
  const bh = 32, bw = 96;
  for (let y = 0; y < h / bh; y++) for (let x = -1; x < w / bw + 1; x++) {
    const off = (y % 2) * (bw / 2), shade = (r() - 0.5) * 36;
    const c = new THREE.Color(base); ctx.fillStyle = `rgb(${Math.max(0, Math.min(255, c.r * 255 + shade))},${Math.max(0, Math.min(255, c.g * 255 + shade * 0.7))},${Math.max(0, Math.min(255, c.b * 255 + shade * 0.7))})`;
    ctx.fillRect(x * bw + off + 2, y * bh + 2, bw - 4, bh - 4);
  }
}, 2.5, 2.5);
export const concrete = base => tex(512, 512, (ctx, w, h) => {
  const r = seeded(3); ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { ctx.fillStyle = `rgba(${r() > 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.07})`; ctx.fillRect(r() * w, r() * h, 2 + r() * 6, 2 + r() * 6); }
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, w, h);
}, 3, 3);
export const marble = base => tex(512, 512, (ctx, w, h) => {
  const r = seeded(9); ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(90,90,90,.16)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(r() * w, 0); ctx.bezierCurveTo(r() * w, h * 0.3, r() * w, h * 0.6, r() * w, h); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 3; ctx.strokeRect(0, 0, w, h);
}, 3, 3);
export const lines = (base, gap = 30, a = 0.13) => tex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += gap) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(0, y, w, 2); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(0, y + 2, w, 1); }
}, 4, 4);

export function rugTex(kind, c1, c2, c3) {
  return tex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, w, h);
    if (kind === 'plain') { ctx.strokeStyle = c2; ctx.lineWidth = 10; ctx.strokeRect(24, 24, w - 48, h - 48); }
    if (kind === 'stripes') for (let x = 0; x < w; x += 64) { ctx.fillStyle = c2; ctx.fillRect(x, 0, 32, h); }
    if (kind === 'geo') for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) {
      ctx.fillStyle = (x / 64 + y / 64) % 2 ? c2 : c1; ctx.beginPath(); ctx.moveTo(x + 32, y); ctx.lineTo(x + 64, y + 32); ctx.lineTo(x + 32, y + 64); ctx.lineTo(x, y + 32); ctx.fill();
      ctx.fillStyle = c3; ctx.fillRect(x + 29, y + 29, 6, 6);
    }
    if (kind === 'oriental') {
      ctx.fillStyle = c2; ctx.fillRect(16, 16, w - 32, h - 32); ctx.fillStyle = c1; ctx.fillRect(48, 48, w - 96, h - 96);
      ctx.strokeStyle = c3; ctx.lineWidth = 4; for (let i = 0; i < 5; i++) ctx.strokeRect(64 + i * 10, 64 + i * 10, w - 128 - i * 20, h - 128 - i * 20);
      ctx.fillStyle = c2; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, 130, 90, 0, 0, 7); ctx.fill();
      ctx.fillStyle = c3; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, 80, 52, 0, 0, 7); ctx.fill();
      ctx.fillStyle = c1; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, 30, 20, 0, 0, 7); ctx.fill();
    }
    if (kind === 'bold') {
      const r = seeded(21);
      for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? c2 : c3; ctx.beginPath(); ctx.arc(r() * w, r() * h, 50 + r() * 70, 0, 7); ctx.fill(); }
      ctx.strokeStyle = c2; ctx.lineWidth = 14; ctx.strokeRect(10, 10, w - 20, h - 20);
    }
    if (kind === 'boho') {
      for (let y = 0; y < h; y += 48) { ctx.fillStyle = [c2, c3, c1][(y / 48) % 3]; ctx.fillRect(0, y, w, 24); }
      ctx.fillStyle = 'rgba(255,255,255,.4)'; for (let x = 8; x < w; x += 32) ctx.fillRect(x, 0, 3, h);
    }
    ctx.fillStyle = 'rgba(0,0,0,.05)'; const r2 = seeded(2); for (let i = 0; i < 2500; i++) ctx.fillRect(r2() * w, r2() * h, 2, 2);
  });
}
export function artTex(colors, seed, kind = 'abstract') {
  return tex(256, 256, (ctx, w, h) => {
    const r = seeded(seed); ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, w, h);
    if (kind === 'circle') { ctx.fillStyle = colors[1]; ctx.beginPath(); ctx.arc(w / 2, h / 2, 70, 0, 7); ctx.fill(); return; }
    if (kind === 'lines') { ctx.strokeStyle = colors[1]; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(30, h * 0.6); ctx.bezierCurveTo(90, h * 0.2, 160, h * 0.9, 230, h * 0.4); ctx.stroke(); return; }
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = colors[1 + (i % (colors.length - 1))]; ctx.globalAlpha = 0.85;
      if (r() > 0.5) ctx.fillRect(r() * w * 0.7, r() * h * 0.7, 50 + r() * 100, 40 + r() * 90);
      else { ctx.beginPath(); ctx.arc(r() * w, r() * h, 25 + r() * 55, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  });
}

