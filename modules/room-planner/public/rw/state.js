// App state, persisted to localStorage (the photo is kept in memory only: it is large and private).
import { PROFILES } from './data.js';

const KEY = 'roomwise.v1';
const blank = () => ({
  profile: 'sophie', name: 'Sophie', onboarded: false,
  ob: structuredClone(PROFILES.sophie.ob),
  design: null,            // the design currently open
  saved: [],               // saved designs (with thumbnail)
  savedItems: [],          // saved products
  inspo: [],               // saved inspiration ids
  ui: { tab: 'room', exploreFilter: 'All', savedTab: 'designs', filters: { price: null, cat: [], retailer: [], colour: [], material: [] } },
});

function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return { ...blank(), ...JSON.parse(raw) }; } catch {}
  return blank();
}
export const S = load();
export const mem = { photo: null, analysis: null };      // not persisted

const strip = (k, v) => (k === 'items' || k === 'scrollToMore') ? undefined : v;   // layout is rebuilt on load; flags are transient
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S, strip)); }
  catch { try { S.saved.forEach(d => { d.thumb = ''; }); localStorage.setItem(KEY, JSON.stringify(S, strip)); } catch {} }
}
export function resetAll() { localStorage.removeItem(KEY); Object.assign(S, blank()); mem.photo = null; mem.analysis = null; }
export function setProfile(key) {
  const p = PROFILES[key]; S.profile = key; S.name = p.name; S.ob = structuredClone(p.ob); S.design = null; save();
}
