// iPhones only play a video when the server can send it in parts (HTTP 206), which static files here don't do by themselves
export default {
  async fetch(request, env) {
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
    const video = new URL(request.url).pathname.endsWith('.mp4');
    const whole = new Request(request);
    whole.headers.delete('range');
    if (video && range) { whole.headers.delete('if-none-match'); whole.headers.delete('if-modified-since'); }
    const file = await env.ASSETS.fetch(whole);
    if (!video) return file;
    const headers = new Headers(file.headers);
    headers.set('accept-ranges', 'bytes');
    if (!range || (!range[1] && !range[2]) || file.status !== 200 || request.method !== 'GET') return new Response(file.body, { status: file.status, headers });
    const data = await file.arrayBuffer(), size = data.byteLength;
    const start = range[1] ? +range[1] : Math.max(0, size - +range[2]);
    const end = range[1] && range[2] ? Math.min(+range[2], size - 1) : size - 1;
    if (start > end) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
    headers.set('content-range', `bytes ${start}-${end}/${size}`);
    headers.delete('content-length');
    return new Response(data.slice(start, end + 1), { status: 206, headers });
  },
};
