// Pinned scenes and the travelling dot. One loop runs only while something is moving.
import * as C from './content.js';
import { $, $$ } from './util.js';
import { Liquid } from './liquid.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rect = e => e.getBoundingClientRect();
const ease = t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export function motion() {
  let W, H, NAV, running = false, last = 0;

  /* ---------- selected work: scrolling picks a project, the melt runs on its own clock ---------- */
  const work = $('#work'), canvas = $('#liquid'), labels = $$('#now div');
  const melt = { x: 0, v: 0, drawn: -1 };
  let liquid, stale = true;
  try {
    liquid = new Liquid(canvas, C.projects, () => { stale = true; wake(); });
  } catch {
    canvas.style.background = `center/cover url(${C.projects[0].image})`;
  }
  function stepWork(dt) {
    const r = rect(work);
    const p = clamp((NAV - r.top) / (r.height - (H - NAV)), 0, 1);
    const n = C.projects.length - 1, target = Math.round(p * n);
    labels.forEach((l, i) => {
      l.classList.toggle('on', i === target);
      l.classList.toggle('past', i < target);
    });
    const w = 5.2; // critically damped spring: no bounce, no sudden start
    melt.v += (w * w * (target - melt.x) - 2 * w * melt.v) * dt;
    melt.x = clamp(melt.x + melt.v * dt, 0, n);
    if (Math.abs(target - melt.x) < 0.0015 && Math.abs(melt.v) < 0.01) {
      melt.x = target;
      melt.v = 0;
    }
    const visible = r.top < H && r.bottom > 0;
    if (visible && liquid && (stale || melt.x !== melt.drawn)) {
      liquid.draw(melt.x);
      melt.drawn = melt.x;
      stale = false;
    }
    return melt.x !== target;
  }

  /* ---------- posts on the line ---------- */
  const posts = $('#posts'), track = $('#track'), cards = $$('.post');
  const cord = $('svg', track), hang = { x: 0, travel: 0, pts: [] };
  const swing = cards.map((_, i) => ({ a: 0, v: 0, w: 7.2 + (i % 3) * 0.7, rest: [-1.1, 0.8, -0.5, 1.2, -0.8][i % 5] }));
  function layPosts() {
    const mobile = W <= 800, room = track.clientHeight, dip = Math.min(room * 0.1, 64);
    const ph = Math.min(room - dip - 110, mobile ? W * 1.02 : 620), pw = ph * 0.8;
    track.style.setProperty('--ph', `${ph}px`);
    const gap = pw * (mobile ? 1.16 : 1.28), lead = mobile ? W / 2 : W * 0.2 + pw / 2, total = lead * 2 + gap * (cards.length - 1);
    hang.travel = Math.max(0, total - W);
    // a cord loaded at the pegs hangs as one shallow arc with a slight bend at each peg
    const arc = x => 26 + dip * 4 * (x / total) * (1 - x / total);
    hang.pts = cards.map((_, i) => [lead + i * gap, arc(lead + i * gap)]);
    const all = [[-60, 18], ...hang.pts, [total + 60, 18]];
    let d = `M${all[0]}`;
    for (let i = 1; i < all.length; i++) {
      const [a, b] = [all[i - 1], all[i]];
      d += `Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + 5} ${b}`;
    }
    cord.setAttribute('width', total);
    cord.setAttribute('height', room);
    $$('path', cord).forEach(p => p.setAttribute('d', d));
    cards.forEach((c, i) => { c.style.left = `${hang.pts[i][0] - pw / 2}px`; c.style.top = `${hang.pts[i][1] + 24}px`; });
    hang.x = NaN;
  }
  function stepPosts(dt) {
    const r = rect(posts);
    if (r.top > H || r.bottom < 0) return false;
    const p = clamp((NAV - r.top) / (r.height - (H - NAV)), 0, 1), target = -p * hang.travel;
    if (Number.isNaN(hang.x)) hang.x = target;
    const before = hang.x;
    hang.x += (target - hang.x) * (1 - Math.exp(-dt * 14));
    if (Math.abs(target - hang.x) < 0.1) hang.x = target;
    track.style.transform = `translate3d(${hang.x}px,0,0)`;
    const push = clamp((before - hang.x) / dt, -2600, 2600) * 0.0034; // moving left makes them trail right
    let busy = hang.x !== target;
    swing.forEach((s, i) => {
      s.v += (s.w * s.w * (-push - s.a) - 1.9 * s.v) * dt;
      s.a += s.v * dt;
      if (Math.abs(s.a) > 0.02 || Math.abs(s.v) > 0.05) busy = true;
      cards[i].style.transform = `rotate(${(s.rest + s.a).toFixed(3)}deg)`;
    });
    return busy;
  }

  /* ---------- the dot: full stop of the current heading, or a marker in the menu ---------- */
  const flyer = $('#flyer'), dots = $$('.dot'), brand = $('.nav-logo');
  const fly = { key: null, at: null, from: null, t: 1, ready: false };
  const place = key => {
    if (key.el) {
      const r = rect(key.el);
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width };
    }
    const link = $(`nav a[href="${key.nav}"]`), r = rect(link);
    if (r.width) return { x: r.left + r.width / 2, y: r.bottom - 3, s: 6 };
    const b = rect(brand);
    return { x: b.right + 16, y: b.top + b.height / 2, s: 8 };
  };
  function stepDot(dt) {
    if (!fly.ready) return false;
    let el = dots[0];
    for (const d of dots) if (rect(d).top < H * 0.82) el = d;
    const parked = rect(el).top < NAV - 4;
    const id = parked ? `nav${el.dataset.nav || '#work'}` : dots.indexOf(el);
    if (fly.key?.id !== id) {
      const now = fly.at || place({ el });
      fly.from = { x: clamp(now.x, 0, W), y: clamp(now.y, -20, H + 20), s: now.s };
      fly.key = parked ? { id, nav: el.dataset.nav || '#work' } : { id, el };
      fly.t = 0;
      dots.forEach(d => d.classList.remove('here'));
      flyer.style.visibility = 'visible';
    }
    const to = place(fly.key);
    if (fly.t >= 1) {
      fly.at = to;
      return false;
    }
    const a = fly.from, dist = Math.hypot(to.x - a.x, to.y - a.y);
    fly.t = Math.min(1, fly.t + dt / clamp(0.45 + dist / 2400, 0.5, 0.95));
    const e = ease(fly.t), lift = Math.sin(Math.PI * e) * Math.min(90, dist * 0.16);
    const x = a.x + (to.x - a.x) * e, y = a.y + (to.y - a.y) * e - lift, s = (a.s + (to.s - a.s) * e) / 24;
    const pull = Math.sin(Math.PI * fly.t) * Math.min(0.9, dist / 700), angle = Math.atan2(to.y - a.y, to.x - a.x);
    flyer.style.transform = `translate3d(${x}px,${y}px,0) rotate(${angle}rad) scale(${s * (1 + pull)},${s * (1 - pull * 0.35)})`;
    fly.at = { x, y, s: s * 24 };
    if (fly.t === 1 && fly.key.el) {
      // landed: the heading's own dot takes over, so it scrolls with the text perfectly
      fly.key.el.classList.add('here');
      flyer.style.visibility = 'hidden';
    }
    return fly.t < 1;
  }

  /* ---------- loop ---------- */
  function frame(t) {
    const dt = clamp((t - last) / 1000, 0.001, 1 / 30);
    last = t;
    const busy = [stepWork(dt), stepPosts(dt), stepDot(dt)].some(Boolean);
    if (busy || scrolled) {
      scrolled = false;
      requestAnimationFrame(frame);
    } else running = false;
  }
  let scrolled = false;
  function wake() {
    scrolled = true;
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  function measure() {
    W = document.documentElement.clientWidth;
    H = innerHeight;
    NAV = $('.nav').offsetHeight;
    liquid?.resize();
    stale = true;
    layPosts();
    wake();
  }
  measure();
  addEventListener('resize', measure);
  addEventListener('scroll', wake, { passive: true });
  document.fonts.ready.then(measure);

  // called when the intro hands over: the dot leaves the Q and lands on the headline
  return from => {
    fly.at = from;
    fly.ready = true;
    wake();
  };
}
