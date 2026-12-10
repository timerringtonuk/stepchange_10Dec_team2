// Small UI helpers: escaping, money, line icons, toast, bottom sheet.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const gbp = n => '£' + Math.round(n).toLocaleString('en-GB');
export const gbp2 = n => '£' + Number(n).toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

// minimalist line icons, 24x24, stroke currentColor
const P = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M9.5 20v-6h5v6"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  design: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
  heart: '<path d="M12 20s-7.5-4.6-9.3-9.5C1.6 7.4 3.7 4.2 7 4.2c2 0 3.5 1 5 2.9 1.500-1.900 3-2.900 5-2.900 3.300 0 5.400 3.200 4.300 6.300C19.500 15.400 12 20 12 20z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.200 3.600-7 8-7s8 2.800 8 7"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.800"/><path d="M21 16l-5-5-8 8"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  sofa: '<path d="M5 11V8a3 3 0 013-3h8a3 3 0 013 3v3"/><path d="M3 13a2 2 0 014 0v2h10v-2a2 2 0 014 0v5H3z"/><path d="M6 18v2M18 18v2"/>',
  bed: '<path d="M3 19V6M3 14h18v5M21 19v-5a3 3 0 00-3-3h-7v3"/><circle cx="7" cy="11" r="1.600"/>',
  dining: '<path d="M7 3v8M5 3v5a2 2 0 004 0V3M17 3c-2 1-3 3-3 6s1 3 3 3v9M7 11v10"/>',
  laptop: '<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M3 19h18"/>',
  kitchen: '<path d="M6 3v6a2 2 0 004 0V3M8 11v10M17 3c-2 2-2.500 6 0 8v10"/>',
  bath: '<path d="M4 12h16v3a4 4 0 01-4 4H8a4 4 0 01-4-4z"/><path d="M6 12V6a2 2 0 014 0M7 19l-1 2M17 19l1 2"/>',
  dots: '<circle cx="6" cy="12" r="1.400"/><circle cx="12" cy="12" r="1.400"/><circle cx="18" cy="12" r="1.400"/>',
  student: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.500V16c0 1.500 3 3 6 3s6-1.500 6-3v-4.500"/>',
  key: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v4M15 12v3"/>',
  family: '<circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2.200"/><path d="M2 20c0-3.500 2.700-6 6-6s6 2.500 6 6M14 20c0-2.500 1.500-4 3.500-4s3.500 1.500 3.500 4"/>',
  diamond: '<path d="M6 4h12l3 5-9 11L3 9z"/><path d="M3 9h18M9 4l3 5 3-5M12 9v11"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.500 2.500M15.500 15.500L18 18M18 6l-2.500 2.500M8.500 15.500L6 18"/>',
  swap: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
  cart: '<path d="M3 4h2l2.500 11h10.500l2-8H6.500"/><circle cx="9" cy="19" r="1.300"/><circle cx="17" cy="19" r="1.300"/>',
  edit: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19"/>',
  palette: '<path d="M12 3a9 9 0 100 18c1.500 0 2-1 1.500-2s-.5-2 1-2H17a4 4 0 004-4c0-5-4-10-9-10z"/><circle cx="8" cy="11" r="1"/><circle cx="12" cy="7.500" r="1"/><circle cx="16" cy="11" r="1"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.1"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.500"/><rect x="13" y="4" width="7" height="7" rx="1.500"/><rect x="4" y="13" width="7" height="7" rx="1.500"/><rect x="13" y="13" width="7" height="7" rx="1.500"/>',
};
export const icon = (name, size = 22, cls = '') => `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

// ---- toast ----
let toastTimer;
export function toast(msg) {
  const t = document.getElementById('toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

// ---- bottom sheet ----
export function openSheet(title, html, onMount) {
  const root = document.getElementById('sheetRoot');
  root.innerHTML = `<div class="sheet-backdrop" data-sheet-close></div>
    <div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="sheet-grab"></div>
      <div class="sheet-head"><h3>${esc(title)}</h3><button class="icon-btn" data-sheet-close aria-label="Close">${icon('close', 20)}</button></div>
      <div class="sheet-body">${html}</div></div>`;
  cancelAnimationFrame(root._raf); root._raf = requestAnimationFrame(() => root.classList.add('open'));
  root.querySelectorAll('[data-sheet-close]').forEach(b => b.onclick = closeSheet);
  onMount?.(root.querySelector('.sheet'));
}
export function closeSheet() {
  const root = document.getElementById('sheetRoot'); cancelAnimationFrame(root._raf); root.classList.remove('open');
  setTimeout(() => { if (!root.classList.contains('open')) root.innerHTML = ''; }, 260);
}
