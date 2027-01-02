// The site lives at https://marqverse.com only: www, http and the old workers.dev link are sent there.
// "/" gets the photos and reels chosen in the dashboard, /admin/ is the dashboard, /api/ its data, /media/ photos and videos.
import { api, siteMedia } from './server/api.js';
export { Store } from './server/store.js';

const PRIVATE = {
  'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'cache-control': 'no-cache',
  'content-security-policy': "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
const TYPES = { mp4: 'video/mp4', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), path = url.pathname;
    const media = path.startsWith('/media/');
    const local = /^(localhost|127\.0\.0\.1)$/.test(url.hostname);
    if (!media && !local && (url.hostname !== 'marqverse.com' || url.protocol !== 'https:')) {
      const to = path.startsWith('/admin') ? 'admin/' : '';
      return Response.redirect(`https://marqverse.com/${to}${url.search}`, 301);
    }
    if (path.startsWith('/api/')) {
      try { return await api(request, env, ctx, url); } catch (e) {
        console.error(e);
        return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
      }
    }
    if (media) return file(request, env, path);
    const page = await env.ASSETS.fetch(request);
    if (path.startsWith('/admin')) {
      const out = new Response(page.body, page);
      for (const [k, v] of Object.entries(PRIVATE)) out.headers.set(k, v);
      return out;
    }
    return home(page, env);
  },
};

// Writes the chosen photos and reels into the page. If the database is slow or away, the built-in ones show instead
async function home(page, env) {
  if (page.status !== 200) return page;
  const rows = await Promise.race([siteMedia(env).catch(() => null), new Promise(r => setTimeout(r, 1500, null))]);
  if (!rows) return page;
  const out = new HTMLRewriter().on('head', { element(h) { h.append(`<script id="site-media" type="application/json">${JSON.stringify(rows).replaceAll('<', '\\u003c')}</script>`, { html: true }); } }).transform(page);
  out.headers.delete('etag');
  out.headers.set('cache-control', 'no-cache');
  return out;
}

// iPhones only play a video when the server can send it in parts (HTTP 206), which static files here don't do by themselves
async function file(request, env, path) {
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
  const video = path.endsWith('.mp4');
  let found;
  if (path.startsWith('/media/u/')) { // uploaded from the dashboard; a file never changes, a new upload gets a new name
    const key = path.slice(9), data = /^[\w.-]+$/.test(key) ? await env.FILES.get(key, { type: 'arrayBuffer', cacheTtl: 86400 }) : null;
    if (!data) return new Response('Not found', { status: 404 });
    found = new Response(data, { headers: { 'content-type': TYPES[key.split('.').pop()] || 'application/octet-stream', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
  } else {
    const whole = new Request(request);
    whole.headers.delete('range');
    if (video && range) { whole.headers.delete('if-none-match'); whole.headers.delete('if-modified-since'); }
    found = await env.ASSETS.fetch(whole);
  }
  if (!video) return found;
  const headers = new Headers(found.headers);
  headers.set('accept-ranges', 'bytes');
  if (!range || (!range[1] && !range[2]) || found.status !== 200 || request.method !== 'GET') return new Response(found.body, { status: found.status, headers });
  const data = await found.arrayBuffer(), size = data.byteLength;
  const start = range[1] ? +range[1] : Math.max(0, size - +range[2]);
  const end = range[1] && range[2] ? Math.min(+range[2], size - 1) : size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
  headers.set('content-range', `bytes ${start}-${end}/${size}`);
  headers.delete('content-length');
  return new Response(data.slice(start, end + 1), { status: 206, headers });
}
