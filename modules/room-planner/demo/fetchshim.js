// Offline demo: answers the app's /api/* calls in the browser, so one HTML file works with no server.
import { recommendLocal } from '../public/design.js';

const catalog = window.__CATALOG__ || [];
const realFetch = window.fetch.bind(window);
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });

window.fetch = async (input, init = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  if (url === '/api/status') return json({ hasKey: false, model: 'offline demo', catalogSize: catalog.length });
  if (url === '/api/recommend') {
    try { return json(recommendLocal(catalog, JSON.parse(init.body))); }
    catch (e) { return json({ error: e.message }, 400); }
  }
  if (url === '/api/analyze') return json({ error: 'Photo analysis needs the AI service, which is switched off in this offline demo.' }, 400);
  return realFetch(input, init);
};
