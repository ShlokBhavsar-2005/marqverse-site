// Pinned scenes and the travelling dot. One loop runs only while something is moving.
import { $, $$ } from './util.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rect = e => e.getBoundingClientRect();
const ease = t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export function motion() {
  let W, H, NAV, running = false, last = 0;

  /* ---------- posts on the line ---------- */
  const posts = $('#posts'), track = $('#track'), cards = $$('.post');
  const cord = $('svg', track), hang = { x: 0, travel: 0, pts: [], hold: 0, pin: 1, drag: false };
  const stage = $('.stage');
  const swing = cards.map((_, i) => ({ a: 0, v: 0, w: 7.2 + (i % 3) * 0.7, rest: [-1.1, 0.8, -0.5, 1.2, -0.8][i % 5] }));
  function layPosts() {
    const mobile = W <= 800, room = track.clientHeight, dip = Math.min(room * 0.1, 64);
    const ph = Math.min(room - dip - 110, mobile ? W * 1.02 : 620);
    // every post keeps its own shape; wide ones get shorter on a phone so they still fit
    const size = cards.map(c => { const k = +c.dataset.ratio, h = mobile ? Math.min(ph, (W * 0.84) / k) : ph; return [h * k, h]; });
    const gap = ph * (mobile ? 0.13 : 0.22), start = mobile ? (W - size[0][0]) / 2 : W * 0.2;
    let x = start;
    const mids = size.map(([w]) => { const m = x + w / 2; x += w + gap; return m; });
    const total = x - gap + (mobile ? (W - size.at(-1)[0]) / 2 : start);
    hang.travel = Math.max(0, total - W);
    // The scene stays pinned for the sideways trip plus a short rest at both ends (sizes in svh, so a phone's address bar can't change them)
    hang.hold = (stage.offsetHeight + NAV) * 0.3;
    hang.pin = hang.travel * (mobile ? 1 : 0.85) + hang.hold * 2;
    posts.style.height = `${stage.offsetHeight + hang.pin}px`;
    // a cord loaded at the pegs hangs as one shallow arc with a slight bend at each peg
    const arc = x => 26 + dip * 4 * (x / total) * (1 - x / total);
    hang.pts = mids.map(m => [m, arc(m)]);
    const all = [[-60, 18], ...hang.pts, [total + 60, 18]];
    let d = `M${all[0]}`;
    for (let i = 1; i < all.length; i++) {
      const [a, b] = [all[i - 1], all[i]];
      d += `Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + 5} ${b}`;
    }
    cord.setAttribute('width', total);
    cord.setAttribute('height', room);
    $$('path', cord).forEach(p => p.setAttribute('d', d));
    cards.forEach((c, i) => { c.style.height = `${size[i][1]}px`; c.style.left = `${hang.pts[i][0] - size[i][0] / 2}px`; c.style.top = `${hang.pts[i][1] + 24}px`; });
    hang.x = NaN;
  }
  function stepPosts(dt) {
    const r = rect(posts);
    if (r.top > H || r.bottom < 0) return false;
    const p = clamp((NAV - r.top - hang.hold) / (hang.pin - hang.hold * 2), 0, 1), target = -p * hang.travel;
    if (Number.isNaN(hang.x)) hang.x = target;
    const before = hang.x;
    hang.x += (target - hang.x) * (1 - Math.exp(-dt * (hang.drag ? 40 : 14)));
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

  /* ---------- leaving the posts: leftover scroll speed stops in the rest zone, the next scroll moves on ---------- */
  {
    const root = document.documentElement;
    let armed = false, finger = false, wheelAt = -1e4, delta = 0, held = false, byWheel = false;
    const inside = () => { // how far into the pinned part we are, and the two stopping points in the middle of each rest
      const y = NAV - rect(posts).top;
      return { y, a: hang.hold / 2, b: hang.pin - hang.hold / 2 };
    };
    const arm = () => { const { y, a, b } = inside(); armed = y > a + 2 && y < b - 2; };
    const release = () => { held = false; root.classList.remove('locked'); };
    const settle = since => {
      if (!held) return;
      const now = performance.now();
      if (byWheel ? now - wheelAt > 120 || now - since > 900 : now - since > 260) release();
      else setTimeout(settle, 30, since);
    };
    addEventListener('wheel', e => {
      const now = performance.now(), size = Math.abs(e.deltaY);
      if (now - wheelAt > 160) { byWheel = true; arm(); }
      else if (held && size > 40 && size > delta * 1.8) release(); // a fresh push, not the old one fading out
      wheelAt = now;
      delta = size;
    }, { passive: true });
    addEventListener('touchstart', () => { finger = true; byWheel = false; arm(); }, { passive: true });
    for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { finger = e.touches.length > 0; }, { passive: true });
    addEventListener('click', () => { armed = false; }); // menu links glide past freely
    addEventListener('keydown', () => { armed = false; });
    addEventListener('scroll', () => {
      if (!armed || finger || held) return;
      const { y, a, b } = inside();
      if (y >= a && y <= b) return;
      armed = false;
      held = true;
      root.classList.add('locked');
      scrollBy({ top: (y > b ? b : a) - y, behavior: 'instant' });
      settle(performance.now());
    }, { passive: true });
  }

  /* ---------- swiping the posts sideways: moves the page inside the pinned part, so swiping and scrolling always agree ---------- */
  {
    const here = () => NAV - rect(posts).top;
    let goal = null, pos = 0, last = 0, grab = null, swiped = false;
    const limit = y => clamp(y, hang.hold, hang.pin - hang.hold);
    const ratio = () => (hang.pin - hang.hold * 2) / Math.max(1, hang.travel);
    const glide = now => {
      if (goal === null) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pos += (goal - pos) * (1 - Math.exp(-dt * (hang.drag ? 40 : 7)));
      const done = !hang.drag && Math.abs(goal - pos) < 0.6;
      if (done) pos = goal;
      scrollBy({ top: pos - here(), behavior: 'instant' });
      if (done) goal = null;
      else requestAnimationFrame(glide);
    };
    const head = y => { // go to a point in the pinned part
      const idle = goal === null;
      goal = limit(y);
      if (idle) { pos = here(); last = performance.now(); requestAnimationFrame(glide); }
    };
    const stop = () => { goal = null; };
    stage.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button) return;
      stop();
      swiped = false;
      grab = { id: e.pointerId, x: e.clientX, y: e.clientY, trail: [[e.timeStamp, e.clientX]] };
    });
    stage.addEventListener('pointermove', e => {
      if (!grab || e.pointerId !== grab.id) return;
      const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
      if (!hang.drag) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
        hang.drag = swiped = true;
        grab.x = e.clientX;
        grab.from = limit(here());
        stage.setPointerCapture(e.pointerId);
        stage.classList.add('dragging');
        return;
      }
      grab.trail.push([e.timeStamp, e.clientX]);
      while (grab.trail.length > 2 && e.timeStamp - grab.trail[0][0] > 90) grab.trail.shift();
      head(grab.from - dx * ratio());
    });
    const drop = e => {
      if (!grab || e.pointerId !== grab.id) return;
      if (hang.drag) {
        const [t, x] = grab.trail[0], ms = e.timeStamp - t;
        const speed = e.type === 'pointerup' && ms > 0 && ms < 200 ? (e.clientX - x) / ms : 0; // px per ms: a flick keeps rolling
        hang.drag = false;
        if (goal !== null) head(goal - clamp(speed, -3, 3) * 260 * ratio());
        stage.classList.remove('dragging');
      }
      grab = null;
    };
    stage.addEventListener('pointerup', drop);
    stage.addEventListener('pointercancel', drop);
    stage.addEventListener('click', e => { if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; } }, true); // a swipe doesn't open a post
    stage.addEventListener('wheel', e => { // sideways on a trackpad, or Shift and the mouse wheel
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) { stop(); return; }
      e.preventDefault();
      head((goal ?? here()) + e.deltaX * (e.deltaMode ? 32 : 1) * ratio());
    }, { passive: false });
    addEventListener('keydown', stop);
    document.addEventListener('click', e => { if (e.target.closest('a')) stop(); }, true);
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
    // the headline's exclamation mark lets go of its dot as soon as the page starts moving
    const parked = el === dots[0] ? scrollY > 70 : rect(el).top < NAV - 4;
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
    const busy = [stepPosts(dt), stepDot(dt)].some(Boolean);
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
