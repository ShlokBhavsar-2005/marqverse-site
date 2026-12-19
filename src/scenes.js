// Everything that moves with the scroll.
import Lenis from 'lenis';
import * as C from './content.js';
import { $, $$, clamp, lerp, span, smooth, outCubic, inOut } from './util.js';
import { Liquid } from './liquid.js';
import { Line, N, bezier, rounded } from './line.js';
import { cutFrame, drawFrame } from './frame.js';

export function start() {
  const ids = ['top', 'about', 'services', 'work', 'reels', 'posts', 'site', 'results', 'contact'];
  const S = Object.fromEntries(ids.map(id => [id, { el: $('#' + id), y: 0, h: 1, p: 0 }]));
  const line = new Line($('#line'));
  const rows = $$('.row'), windowEl = $('.window'), reelVideo = $('#showreel'), foot = $('.hero-foot');
  const copy = $('.window-copy'), copyLines = $$('span', copy);
  const flows = $$('[data-flow]').map(e => ({ e, dir: +e.dataset.flow }));
  const items = $$('#service-list li'), hub = $('.hub');
  const titles = $$('.title').map(t => ({ t, chars: $$('b', t), sub: $('p span', t) }));
  const cards = $$('.reel'), posts = $$('.post');
  const device = $('.device'), shot = $('#screen img');
  const nums = $$('.num'), stops = $$('.stops i'), dots = $$('#result-list i');
  const mark = $('.mark'), contactCopy = $('.contact-copy');
  const count = C.projects.length;

  let liquid;
  try {
    liquid = new Liquid($('#liquid'), C.projects);
  } catch {
    $('#liquid').style.background = `center/cover url(${C.projects[0].image})`;
  }

  let W, H, F, mobile;
  let y = 0, vel = 0, swing = 0, swingV = 0, workX = 0, hangTop = 0;
  let deck = [], peg = {}, device0 = {};
  const active = new Float32Array(N);
  const rect = e => e.getBoundingClientRect();
  const mid = e => { const r = rect(e); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const ringR = () => inOut(span(S.top.p, 0.2, 0.66)) * Math.hypot(W, H) * 0.56;

  /* ---------- shapes: where the nine strands go in each section ---------- */
  const all = (put, pts, from, to) => { for (let k = 0; k < N; k++) put(k, pts, from, to); };
  const shapes = {
    // weaves between the three headline rows, then pulls back along itself into a dot
    weave(put) {
      const o = rect(rows[0].parentNode);
      const [a, b, c] = rows.map(r => ({ top: o.top + r.offsetTop, bot: o.top + r.offsetTop + r.offsetHeight, l: o.left + r.offsetLeft, r: o.left + r.offsetLeft + r.offsetWidth }));
      const g1 = (a.bot + b.top) / 2, g2 = (b.bot + c.top) / 2, endY = lerp(c.top, c.bot, 0.56);
      const right = mobile ? W - F - 14 : W - F - W * 0.045;
      const left = mobile ? F + 12 : Math.max(F + 26, b.l * 0.42);
      all(put, rounded([[right, -20], [right, g1], [left, g1], [left, g2], [right, g2], [right, endY], [c.r + (mobile ? 18 : 34), endY]], mobile ? 30 : 54), smooth(span(S.top.p, 0.02, 0.15)), 1);
    },
    // a dot that opens into the round showreel window
    ring(put) {
      const r = ringR(), pts = [];
      for (let i = 0; i <= 90; i++) {
        const a = -Math.PI / 2 + (i / 90) * Math.PI * 2;
        pts.push([W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r]);
      }
      all(put, pts);
    },
    // runs through Strategy, Content, Ads, Growth
    stops(put) {
      const p = stops.map(mid), top = rect(S.about.el).top;
      const right = mobile ? W - F - 12 : W * 0.86, left = F + 30, gap = lerp(rect($('.about-copy')).bottom, p[0][1], 0.42);
      if (mobile) return all(put, rounded([[right, top - H * 0.3], [right, gap], [p[0][0], gap], ...p, [p[3][0], p[3][1] + 90]], 30));
      all(put, rounded([[right, top - H * 0.5], [right, gap], [left, gap], [left, p[0][1]], ...p, [W + 40, p[3][1]]], 70));
    },
    // one strand per service
    fan(put, w) {
      const r = rect(hub), h = mobile ? [F + 12, H * 0.5] : [r.left, r.top];
      for (let k = 0; k < N; k++) {
        if (!items[k]) { put(k, [h, h]); continue; }
        const b = rect(items[k].firstElementChild);
        const p = [b.left - (mobile ? 12 : 22), b.top + (mobile ? 14 : b.height / 2)], m = lerp(h[0], p[0], 0.55);
        put(k, bezier(h, [m, h[1]], [m, p[1]], p));
        w[k] = 1 + active[k] * 1.4;
      }
    },
    // all strands gathered into one dot
    dot(put) {
      all(put, [[W / 2, H / 2], [W / 2, H / 2]]);
    },
    // project counter: the current project's tick is the long one
    ticks(put) {
      const r = rect($('#ticks')), gap = 14, rest = r.width * 0.07, wide = r.width * (mobile ? 0.5 : 0.3);
      const size = C.projects.map((_, i) => lerp(rest, wide, clamp(1 - Math.abs(workX - i))));
      const at = size.map((_, i) => r.left + size.slice(0, i).reduce((s, v) => s + v + gap, 0));
      for (let k = 0; k < N; k++) {
        const i = k % count;
        put(k, [[at[i], r.top], [at[i] + size[i], r.top]]);
      }
    },
    // splits to point at every reel
    branch(put) {
      const boxes = cards.map(rect), h = [W / 2, rect($('.reels h2')).bottom + (mobile ? 12 : 18)];
      const open = smooth(span(S.reels.p, 0.08, 0.5));
      for (let k = 0; k < N; k++) {
        const i = k % boxes.length, b = boxes[i];
        if (mobile) {
          const end = [lerp(W / 2, i % 2 ? b.left : b.right, open), lerp(b.top, b.top + b.height / 2, open)];
          put(k, rounded([h, [W / 2, end[1]], end], 16));
        } else {
          const end = [b.left + b.width / 2, b.top - 2], m = (h[1] + end[1]) / 2;
          put(k, bezier(h, [h[0], m], [end[0], m], end));
        }
      }
    },
    // clothes line for the posts
    hang(put) {
      const pts = [];
      for (let i = 0; i <= 160; i++) {
        const x = lerp(-30, W + 30, i / 160);
        pts.push([x, hangY(x)]);
      }
      all(put, pts);
    },
    // draws a laptop (a phone on small screens)
    laptop(put) {
      const r = rect(device), rad = mobile ? 26 : 16;
      const l = r.left - 2, t = r.top - 2, R = r.right + 2, b = r.bottom + 2;
      if (mobile) return all(put, rounded([[W / 2, b], [l, b], [l, t], [R, t], [R, b], [W / 2, b]], rad));
      const e = r.width * 0.09, d = r.width * 0.026;
      const screen = rounded([[l, b], [l, t], [R, t], [R, b]], rad);
      const base = rounded([[R, b], [R + e, b], [R + e * 0.8, b + d], [l - e * 0.8, b + d], [l - e, b], [R, b]], 8);
      all(put, [...screen, ...base]);
    },
    // rising results graph
    graph(put) {
      const p = dots.map(mid), z = p[p.length - 1];
      if (mobile) return all(put, [[p[0][0], p[0][1] - 90], ...p, [z[0], z[1] + 150]]);
      const q = p[p.length - 2], s = (z[1] - q[1]) / (z[0] - q[0]);
      all(put, [[-30, p[0][1] + H * 0.16], ...p, [W + 30, z[1] + (W + 30 - z[0]) * s * 1.5]]);
    },
    // strands share out the outline of the logo
    logo(put) {
      const r = rect(mark), q = r.height / 1192;
      const at = pts => pts.map(([a, b]) => [r.left + (a - 520) * q, r.top + (b - 362) * q]);
      const A = at([[524, 379], [952, 835], [1363, 367], [1533, 367], [955, 1057], [663, 736], [663, 1192], [524, 1331], [524, 379]]);
      const B = at([[751, 975], [959, 1216], [1421, 668], [1421, 1059], [1331, 952], [963, 1549], [751, 1240], [751, 975]]);
      for (let k = 0; k < N; k++) k < 5 ? put(k, A, k / 5, (k + 1) / 5) : put(k, B, (k - 5) / 4, (k - 4) / 4);
    },
  };

  // height of the clothes line at x; it dips under each post
  const hangY = x => hangTop + Math.sin(clamp(x / W) * Math.PI) * H * 0.035
    + (Math.cos(((x - peg.x0 - peg.shift) / peg.gap) * Math.PI * 2) + 1) * H * 0.014;

  /* ---------- measuring ---------- */
  function measure() {
    W = document.documentElement.clientWidth; // without the scrollbar
    H = innerHeight;
    mobile = W <= 800;
    F = cutFrame();
    for (const k in S) {
      S[k].y = S[k].el.offsetTop;
      S[k].h = S[k].el.offsetHeight;
    }
    line.resize();
    liquid?.resize();

    const grid = $('#reel-grid');
    deck = cards.map(c => ({
      dx: grid.offsetWidth / 2 - c.offsetLeft - c.offsetWidth / 2,
      dy: mobile ? grid.offsetHeight / 2 - c.offsetTop - c.offsetHeight / 2 : 0,
    }));

    const pw = posts[0].offsetWidth, gap = pw * (mobile ? 1.18 : 1.32), x0 = W * (mobile ? 0.62 : 0.66);
    const ph2 = $('.posts h2'), under = ph2.offsetTop + ph2.offsetHeight + 24;
    const maxBase = H - F - posts[0].offsetHeight - H * 0.1;
    const endX = mobile ? W / 2 : W - F - pw * 0.5 - W * 0.06;
    peg = { pw, gap, x0, shift: 0, base: lerp(under, Math.max(under, maxBase), mobile ? 0.4 : 0) - Math.max(0, under - maxBase), travel: x0 + gap * (posts.length - 1) - endX };

    const sh2 = $('.site h2'), top = sh2.offsetTop + sh2.offsetHeight, room = H - top - F;
    device0 = { s: Math.min((room * 0.78) / H, 0.6), dy: top + room * 0.48 - H / 2 };

    const at = (k, f = 0) => S[k].y + f * H, end = k => S[k].y + S[k].h - H;
    const thin = mobile ? 4 : 5, bold = mobile ? 8 : 13, hero = S.top.h - H;
    line.keys = [
      { at: 0, shape: shapes.weave, w: bold },
      { at: hero * 0.03, shape: shapes.weave, w: bold },
      { at: hero * 0.15, shape: shapes.weave, w: mobile ? 22 : 30 },
      { at: hero * 0.21, shape: shapes.ring, w: mobile ? 26 : 34 },
      { at: hero * 0.34, shape: shapes.ring, w: 8 },
      { at: hero * 0.95, shape: shapes.ring, w: 8 },
      { at: at('about', -0.25), shape: shapes.stops, w: thin },
      { at: at('services', -0.75), shape: shapes.stops, w: thin },
      { at: at('services', mobile ? -0.1 : 0), shape: shapes.fan, w: thin - 1 },
      { at: at('work', -0.75), shape: shapes.fan, w: thin - 1 },
      { at: at('work', -0.3), shape: shapes.dot, w: mobile ? 22 : 28 },
      { at: at('work', 0.05), shape: shapes.ticks, w: thin, white: 1 },
      { at: end('work') + H * 0.1, shape: shapes.ticks, w: thin, white: 1 },
      { at: at('reels'), shape: shapes.branch, w: thin },
      { at: end('reels') + H * 0.05, shape: shapes.branch, w: thin },
      { at: at('posts'), shape: shapes.hang, w: thin },
      { at: end('posts') + H * 0.05, shape: shapes.hang, w: thin },
      { at: at('site', 0.05), shape: shapes.laptop, w: thin },
      { at: end('site') + H * 0.1, shape: shapes.laptop, w: thin },
      { at: at('results', -0.1), shape: shapes.graph, w: thin + 3 },
      { at: at('contact', -0.95), shape: shapes.graph, w: thin + 3 },
      { at: at('contact', -0.42), shape: shapes.dot, w: mobile ? 22 : 28, white: 1 },
      { at: at('contact', -0.02), shape: shapes.logo, w: thin, white: 1 },
      { at: at('contact', 9), shape: shapes.logo, w: thin, white: 1 },
    ];
    // shapes where all strands travel as one line
    const solo = [shapes.weave, shapes.ring, shapes.stops, shapes.dot, shapes.hang, shapes.laptop, shapes.graph];
    line.keys.forEach(k => { k.solo = solo.includes(k.shape); });
  }

  /* ---------- section animations ---------- */
  const seen = k => y + H > S[k].y && y < S[k].y + S[k].h;
  const scenes = {
    top() {
      const p = S.top.p, out = span(p, 0.02, 0.3) ** 1.7;
      rows.forEach((r, i) => { r.style.transform = `translate3d(${(i % 2 ? 1 : -1) * out * W * 1.15}px,0,0)`; });
      foot.style.opacity = 1 - span(p, 0.01, 0.1);
      foot.style.visibility = p > 0.1 ? 'hidden' : 'visible';
      windowEl.style.clipPath = `circle(${ringR()}px at 50% 50%)`;
      reelVideo.style.transform = `scale(${lerp(1.7, 1, outCubic(span(p, 0.2, 0.75)))})`;
      const c = outCubic(span(p, 0.62, 0.84));
      copy.style.visibility = c > 0 ? 'visible' : 'hidden';
      copyLines.forEach((l, i) => { l.style.transform = `translate3d(${(i ? 1 : -1) * (1 - c) * W}px,0,0)`; });
    },
    services() {
      let best = 0, dist = Infinity;
      items.forEach((li, i) => {
        const d = Math.abs(mid(li)[1] - H * 0.5);
        if (d < dist) [best, dist] = [i, d];
      });
      items.forEach((li, i) => {
        li.classList.toggle('on', i === best);
        if (i < N) active[i] += ((i === best) - active[i]) * 0.14;
      });
    },
    work() {
      const x = S.work.p * (count - 0.5) - 0.12, i = clamp(Math.floor(x), 0, count - 1);
      workX = clamp(i + smooth(span(x - i, 0.3, 0.88)), 0, count - 1);
      liquid?.draw(workX);
      titles.forEach(({ t, chars, sub }, n) => {
        const d = n - workX, far = Math.abs(d) >= 1;
        t.style.visibility = far ? 'hidden' : 'visible';
        if (far) return;
        chars.forEach((c, j) => {
          const lag = (j / chars.length) * 0.35;
          const q = clamp((Math.abs(d) * 1.35 - (d > 0 ? 0.35 - lag : lag)) * 1.35);
          c.style.transform = `translate3d(0,${Math.sign(d) * q * 112}%,0)`;
        });
        sub.style.transform = `translate3d(0,${clamp(d * 2.2, -1, 1) * 110}%,0)`;
      });
    },
    reels() {
      const e = smooth(span(S.reels.p, 0.08, 0.5));
      cards.forEach((c, i) => {
        const o = i - (cards.length - 1) / 2, { dx, dy } = deck[i];
        c.style.transform = `translate3d(${dx * (1 - e)}px,${dy * (1 - e)}px,0) rotate(${o * 7 * (1 - e)}deg) scale(${lerp(0.94, 1, e)})`;
      });
    },
    posts() {
      const top = rect(S.posts.el.firstElementChild).top;
      peg.shift = -smooth(S.posts.p) * peg.travel;
      hangTop = top + peg.base;
      swingV = (swingV + (-vel * 0.09 - swing) * 0.045) * 0.93;
      swing = clamp(swing + swingV, -11, 11);
      posts.forEach((p, i) => {
        const x = peg.x0 + peg.shift + i * peg.gap;
        const rot = swing * (1 + (i % 3) * 0.18) + [-1.6, 1.2, -0.7, 1.8, -1.1][i % 5];
        p.style.transform = `translate3d(${x - peg.pw / 2}px,${hangY(x) - top + 10}px,0) rotate(${rot}deg)`;
      });
    },
    site() {
      const p = S.site.p, z = inOut(span(p, 0.1, 0.42));
      device.style.transform = `translate3d(0,${device0.dy * (1 - z)}px,0) scale(${lerp(device0.s, 1, z)})`;
      device.style.borderRadius = `${(1 - z) * 28}px`;
      if (shot) shot.style.transform = `translate3d(0,${-span(p, 0.34, 0.97) * Math.max(0, shot.offsetHeight - H)}px,0)`;
    },
    results() {
      nums.forEach((n, i) => {
        const r = C.results[i], t = outCubic(1 - span(rect(n).top / H, 0.55, 0.98));
        const s = (r.value * t).toFixed(r.decimals) + r.suffix;
        if (n.textContent !== s) n.textContent = s;
      });
    },
    contact() {
      const d = y - S.contact.y;
      mark.style.opacity = smooth(span(d, H * 0.08, H * 0.5));
      contactCopy.style.transform = `translate3d(${(outCubic(span(d, -H * 0.45, H * 0.15)) - 1) * W * 0.3}px,0,0)`;
    },
  };

  // headings slide in from the sides and leave the same way
  function flow() {
    flows.forEach(({ e, dir }) => {
      const r = rect(e), c = (r.top + r.height / 2) / H;
      if (c < -0.5 || c > 1.5) return;
      const d = span(c, 0.68, 1.05) ** 2 - (1 - span(c, -0.15, 0.1)) ** 2;
      e.style.transform = `translate3d(${dir * d * W * 0.55}px,0,0)`;
    });
  }

  /* ---------- run ---------- */
  const lenis = new Lenis({ lerp: 0.11, anchors: true });
  let first = null;
  function tick(t) {
    lenis.raf(t);
    first ??= t;
    y = window.scrollY;
    vel = lenis.velocity || 0;
    line.reveal = y > H * 0.2 ? 1 : Math.max(line.reveal, inOut(clamp((t - first - 150) / 1700)));
    for (const k in S) S[k].p = clamp((y - S[k].y) / Math.max(1, S[k].h - H));
    flow();
    for (const k in scenes) if (seen(k)) scenes[k]();
    drawFrame(0.04 + (y / Math.max(1, document.documentElement.scrollHeight - H)) * 0.96);
    line.draw(y);
    requestAnimationFrame(tick);
  }
  document.fonts.ready.then(() => {
    measure();
    new ResizeObserver(measure).observe($('main'));
    addEventListener('resize', measure);
    requestAnimationFrame(tick);
  });
  return lenis;
}
