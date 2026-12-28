// Pinned scenes and the travelling dot. One loop runs only while something is moving.
import { $, $$ } from './util.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rect = e => e.getBoundingClientRect();

export function motion() {
  let W, H, NAV, running = false, last = 0, scrolled = false;

  /* ---------- posts on the line: a row that only moves sideways, by finger, trackpad or mouse ---------- */
  const rail = $('#rail'), track = $('#track'), cards = $$('.post');
  const cord = $('svg', track), hang = { x: NaN, v: 0, touched: false };
  const swing = cards.map((_, i) => ({ a: 0, v: 0, w: 7.2 + (i % 3) * 0.7, rest: [-1.1, 0.8, -0.5, 1.2, -0.8][i % 5] }));
  function layPosts() {
    const mobile = W <= 800, ph = mobile ? Math.min(W * 1.02, H * 0.6) : clamp(H * 0.62, 340, 580), dip = ph * 0.07;
    // every post keeps its own shape; wide ones get shorter on a phone, so the ones beside always peek in
    const size = cards.map(c => { const k = +c.dataset.ratio, h = mobile ? Math.min(ph, (W * 0.72) / k) : ph; return [h * k, h]; });
    const gap = mobile ? W * 0.07 : ph * 0.2, start = mobile ? (W - size[0][0]) / 2 : W * 0.06;
    let x = start;
    const mids = size.map(([w]) => { const m = x + w / 2; x += w + gap; return m; });
    const total = x - gap + (mobile ? (W - size.at(-1)[0]) / 2 : start), room = ph + dip + 150;
    // a cord loaded at the pegs hangs as one shallow arc with a slight bend at each peg
    const arc = x => 26 + dip * 4 * (x / total) * (1 - x / total);
    const pts = mids.map(m => [m, arc(m)]), all = [[-60, 18], ...pts, [total + 60, 18]];
    let d = `M${all[0]}`;
    for (let i = 1; i < all.length; i++) {
      const [a, b] = [all[i - 1], all[i]];
      d += `Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + 5} ${b}`;
    }
    track.style.width = `${total}px`;
    track.style.height = `${room}px`;
    cord.setAttribute('width', total);
    cord.setAttribute('height', room);
    $$('path', cord).forEach(p => p.setAttribute('d', d));
    cards.forEach((c, i) => { c.style.height = `${size[i][1]}px`; c.style.left = `${pts[i][0] - size[i][0] / 2}px`; c.style.top = `${pts[i][1] + 24}px`; });
    // it opens with the first post cut off at the left and another at the right, so it clearly goes on both ways
    hang.open = mobile ? mids[1] - W / 2 : mids[0] + size[0][0] * 0.08;
    if (!hang.touched) rail.scrollLeft = hang.open;
    hang.x = NaN;
  }
  function stepPosts(dt) {
    const r = rect(rail);
    if (r.top > H || r.bottom < 0) return false;
    const x = rail.scrollLeft, speed = Number.isNaN(hang.x) ? 0 : (x - hang.x) / dt;
    hang.x = x;
    hang.v += (speed - hang.v) * (1 - Math.exp(-dt * 16));
    const push = clamp(hang.v, -2600, 2600) * 0.0034; // moving left makes them trail right
    let busy = Math.abs(hang.v) > 1;
    swing.forEach((s, i) => {
      s.v += (s.w * s.w * (-push - s.a) - 1.9 * s.v) * dt;
      s.a += s.v * dt;
      if (Math.abs(s.a) > 0.02 || Math.abs(s.v) > 0.05) busy = true;
      cards[i].style.transform = `rotate(${(s.rest + s.a).toFixed(3)}deg)`;
    });
    return busy;
  }
  {
    let roll = 0, grab = null, swiped = false;
    const slide = (to, ms) => { // eases the row to a point
      const from = rail.scrollLeft, t0 = performance.now(), id = ++roll;
      const step = now => {
        if (id !== roll) return;
        const t = clamp((now - t0) / ms, 0, 1);
        rail.scrollLeft = from + (to - from) * (1 - (1 - t) ** 4);
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const mine = () => { roll++; hang.touched = true; };
    rail.addEventListener('scroll', wake, { passive: true });
    rail.addEventListener('touchstart', mine, { passive: true });
    rail.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) mine(); }, { passive: true });
    rail.addEventListener('focusin', mine);
    // the first time it comes into view the row glides in a little and the posts swing: a hint without words
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (hang.touched) return;
      rail.scrollLeft = Math.max(0, hang.open - Math.min(220, W * 0.45));
      slide(hang.open, 1500);
    }, { threshold: 0.35 });
    io.observe(rail);
    // mouse: hold and drag; fingers and trackpads scroll the row by themselves
    rail.addEventListener('pointerdown', e => {
      swiped = false;
      if (e.pointerType !== 'mouse' || e.button) return;
      mine();
      grab = { id: e.pointerId, x: e.clientX, left: rail.scrollLeft, on: false, trail: [[e.timeStamp, e.clientX]] };
    });
    rail.addEventListener('pointermove', e => {
      if (!grab) return;
      const dx = e.clientX - grab.x;
      if (!grab.on) {
        if (Math.abs(dx) < 6) return;
        grab.on = swiped = true;
        rail.setPointerCapture(grab.id);
        rail.classList.add('dragging');
      }
      grab.trail.push([e.timeStamp, e.clientX]);
      while (grab.trail.length > 2 && e.timeStamp - grab.trail[0][0] > 90) grab.trail.shift();
      rail.scrollLeft = grab.left - dx;
    });
    const drop = e => {
      if (!grab) return;
      if (grab.on) {
        const [t, x] = grab.trail[0], ms = e.timeStamp - t;
        const speed = e.type === 'pointerup' && ms > 0 && ms < 200 ? clamp((e.clientX - x) / ms, -3, 3) : 0; // px per ms: a flick keeps rolling
        if (Math.abs(speed) > 0.1) slide(clamp(rail.scrollLeft - speed * 320, 0, rail.scrollWidth - rail.clientWidth), 1100);
        rail.classList.remove('dragging');
      }
      grab = null;
    };
    addEventListener('pointerup', drop);
    addEventListener('pointercancel', drop);
    rail.addEventListener('click', e => { if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; } }, true); // a drag doesn't open a post
  }

  /* ---------- the dot: full stop of the current heading, or a marker in the menu ---------- */
  // On its way it bounces along the words of the heading, with a tail behind it and a ring at every bounce
  const flyer = $('#flyer'), dots = $$('.dot'), brand = $('.nav-logo');
  const fly = { key: null, at: null, legs: [], n: 0, t: 0, ready: false };
  const place = key => {
    if (key.el) {
      const r = rect(key.el);
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width };
    }
    const link = $(`nav a[href="${key.nav}"]`), r = rect(link);
    if (r.width) return { x: r.left + r.width / 2, y: r.bottom - 3, s: 7 };
    const b = rect(brand);
    return { x: b.right + 16, y: b.top + b.height / 2, s: 9 };
  };

  // the letters it lands on: one in the middle of each word, or two when the heading is a single word
  const pen = document.createElement('canvas').getContext('2d');
  function steps(el) {
    const h = el.closest('h1, h2'), css = getComputedStyle(h), size = parseFloat(css.fontSize), words = $$('.hw, .w', h);
    pen.font = `${css.fontWeight} ${size}px ${css.fontFamily}`;
    const hits = [];
    for (const w of words) {
      const text = w.textContent.trim();
      if (!text) continue;
      const all = pen.measureText(text), len = text.length, box = getComputedStyle(w);
      const [pt, pr, pb, pl] = ['Top', 'Right', 'Bottom', 'Left'].map(k => parseFloat(box[`padding${k}`]));
      for (const i of words.length === 1 ? [0, Math.max(1, len - 2)] : [Math.floor((len - 1) / 2)]) {
        const letter = pen.measureText(text[i]), before = pen.measureText(text.slice(0, i)).width;
        const base = pt + (w.offsetHeight - pt - pb - all.fontBoundingBoxAscent - all.fontBoundingBoxDescent) / 2 + all.fontBoundingBoxAscent;
        const dx = pl + ((before + letter.width / 2) / all.width) * (w.offsetWidth - pl - pr), dy = base - letter.actualBoundingBoxAscent;
        // measured from the heading, so a word that is still hopping in doesn't move the target
        const same = w.offsetParent === h.offsetParent;
        hits.push({ word: w, spot: s => {
          const r = rect(same ? h : w);
          return { x: r.left + dx + (same ? w.offsetLeft - h.offsetLeft : 0), y: r.top + dy + (same ? w.offsetTop - h.offsetTop : 0) - s / 2, s };
        } });
      }
    }
    return { hits, size };
  }
  function plan(key, first) {
    const from = fly.at, a = { x: clamp(from.x, 0, W), y: clamp(from.y, -20, H + 20), s: from.s }, end = place(key);
    const reach = Math.hypot(end.x - a.x, end.y - a.y);
    if (!key.el) return [{ from: () => a, to: () => place(key), high: Math.min(70, reach * 0.12), time: clamp(0.4 + reach / 2600, 0.45, 0.8), ring: 20 }];
    const { hits, size } = steps(key.el), legs = [];
    let prev = () => a, was = a;
    for (const { word, spot } of hits) {
      const to = () => spot(end.s), p = to(), d = Math.hypot(p.x - was.x, p.y - was.y), start = !legs.length;
      legs.push({
        from: prev, to, word, ring: size * 0.62,
        high: start ? Math.abs(p.y - was.y) / 4 + size * 0.25 : size * 0.5 + Math.abs(p.y - was.y) / 4,
        time: start ? (first ? 0.85 : clamp(0.36 + d / 2400, 0.42, 0.75)) : clamp(0.2 + d / 1500, 0.27, 0.42),
      });
      prev = to;
      was = p;
    }
    const last = () => place(key);
    legs.push({ from: prev, to: last, high: size * 0.95 + Math.abs(end.y - was.y) / 4, time: 0.46, ring: clamp(size * 2.1, 80, 170), big: true });
    legs.push({ from: last, to: last, high: size * 0.24, time: 0.24, ring: size * 0.5 });
    return legs;
  }

  // tail and rings are drawn on a clear sheet over the page; they stay with the page while it scrolls
  const sheet = $('#wake'), ink = sheet.getContext('2d'), tail = [], rings = [];
  let clean = true, clock = 0, scale = 1, limit = 0;
  const TAIL = 0.2, HOP = 0.34, RING = 0.95;
  const life = p => 1 - (clock - p.born) / (p.head ? HOP : TAIL); // 1 when new, 0 when gone
  function hit(p, radius, big) { rings.push({ x: p.x, y: p.y + scrollY, r: radius, big, born: clock }); }
  function drawWake() {
    while (tail.length && life(tail[0]) <= 0) tail.shift();
    while (rings.length && clock - rings[0].born > RING) rings.shift();
    if (!clean) ink.clearRect(0, 0, W, H);
    clean = !tail.length && !rings.length;
    if (clean) return false;
    const dark = document.documentElement.classList.contains('dark'), top = scrollY;
    for (const { x, y, r, big, born } of rings) {
      const t = (clock - born) / RING, now = r * (1 - (1 - t) ** 3), cy = y - top, fade = (1 - t) ** 1.5;
      if (now < 1) continue;
      const g = ink.createLinearGradient(x - now, cy - now, x + now, cy + now);
      g.addColorStop(0, '#19c8f5');
      g.addColorStop(0.5, '#2f6bea');
      g.addColorStop(1, '#6a35f2');
      ink.strokeStyle = g;
      ink.beginPath();
      ink.arc(x, cy, now, 0, 7);
      const w = (big ? 7 : 4.5) * (1 - t * 0.6);
      ink.globalAlpha = fade * (dark ? 0.26 : 0.16);
      ink.lineWidth = w * 3;
      ink.stroke();
      ink.globalAlpha = fade * (dark ? 0.95 : 0.8);
      ink.lineWidth = w;
      ink.stroke();
    }
    ink.lineCap = 'butt';
    // Drawn from the dot backwards. Travelling between headings the tail is cut at a short fixed length. While it bounces on words
    // it is longer, but those points are held against the heading, so scrolling moves tail and heading together and can't stretch it.
    const tip = tail.at(-1), short = tip ? clamp(tip.s * 4.5, 34, 64) : 0;
    const goalLen = tip?.head ? 220 : short;
    limit = goalLen > limit ? goalLen : limit + (goalLen - limit) * 0.45;
    const tops = new Map(), yOf = p => {
      if (!p.head) return p.y - top;
      if (!tops.has(p.head)) tops.set(p.head, rect(p.head).top);
      return p.y + tops.get(p.head);
    };
    const sx = tip ? fly.at.x - tip.x : 0, sy = tip ? fly.at.y - yOf(tip) : 0;
    let run = 0;
    for (let i = tail.length - 1; i > 0; i--) {
      const b = tail[i], a = tail[i - 1], by = yOf(b), dx = a.x - b.x, dy = yOf(a) - by, d = Math.hypot(dx, dy);
      const longest = a.head && a.head === tip.head ? limit : Math.min(limit, short);
      if (run >= longest) break;
      if (!d) continue;
      const age = life(b), use = Math.min(d, longest - run), parts = Math.ceil(use / 6);
      for (let n = 0; n < parts; n++) { // short pieces, so it thins out evenly
        const k = Math.min(age, 1 - (run + (use * n) / parts) / longest); // 1 at the dot, 0 at the tip
        if (k <= 0) break;
        const from = (use * n) / parts / d, to = Math.min(1, (use * (n + 1)) / parts / d + 0.4 / d);
        ink.globalAlpha = k * (dark ? 0.9 : 0.75);
        ink.strokeStyle = `hsl(${196 + k * 26} 92% ${dark ? 62 : 56}%)`;
        ink.lineWidth = Math.max(0.6, b.s * 0.62 * k);
        ink.beginPath();
        ink.moveTo(b.x + dx * from + sx, by + dy * from + sy);
        ink.lineTo(b.x + dx * to + sx, by + dy * to + sy);
        ink.stroke();
      }
      run += use;
    }
    ink.globalAlpha = 1;
    return true;
  }

  function stepDot(dt) {
    if (!fly.ready) return false;
    let el = dots[0];
    for (const d of dots) if (rect(d).top < H * 0.82) el = d;
    // the headline's exclamation mark lets go of its dot as soon as the page starts moving
    const parked = el === dots[0] ? scrollY > 70 : rect(el).top < NAV - 4;
    const id = parked ? `nav${el.dataset.nav || '#work'}` : dots.indexOf(el);
    if (fly.key?.id !== id) {
      const first = !fly.key;
      fly.key = parked ? { id, nav: el.dataset.nav || '#work' } : { id, el };
      fly.legs = plan(fly.key, first);
      fly.n = fly.t = 0;
      fly.s = fly.at.s;
      dots.forEach(d => d.classList.remove('here'));
      flyer.style.visibility = 'visible';
    }
    if (fly.n >= fly.legs.length) {
      fly.at = place(fly.key);
      if (!fly.key.el) flyer.style.transform = `translate3d(${fly.at.x}px,${fly.at.y}px,0) scale(${fly.at.s / 24})`;
      return false;
    }
    const goal = place(fly.key).s, cuts = 4;
    fly.s += (goal - fly.s) * (1 - Math.exp(-dt * 7));
    let p, vx = 0, vy = 0, squash = 0;
    const heading = fly.key.el?.closest('h1, h2'), headTop = heading ? rect(heading).top : 0;
    for (let c = 0; c < cuts && fly.n < fly.legs.length; c++) { // a few small steps per frame keep the tail a smooth curve
      const leg = fly.legs[fly.n], a = leg.from(), b = leg.to();
      fly.t = Math.min(1, fly.t + dt / cuts / leg.time);
      const t = fly.t, head = fly.n && heading ? heading : null; // set while bouncing on the words
      p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - 4 * leg.high * t * (1 - t) };
      vx = (b.x - a.x) / leg.time;
      vy = (b.y - a.y - 4 * leg.high * (1 - 2 * t)) / leg.time;
      squash = fly.n && t < 0.22 ? 1 - t / 0.22 : 0;
      tail.push({ x: p.x, y: p.y + (head ? -headTop : scrollY), head, s: fly.s, born: clock - dt * (1 - (c + 1) / cuts) });
      if (t < 1) continue;
      hit({ x: b.x, y: b.y + (leg.word ? fly.s / 2 : 0) }, leg.ring, leg.big);
      if (leg.word) {
        const blue = leg.word.classList.contains('blue');
        leg.word.animate({ translate: ['0 0', '0 .1em', '0 -.035em', '0 0'], easing: 'ease-out' }, 420);
        if (!blue) leg.word.animate({ color: ['#2f6bea', getComputedStyle(leg.word).color] }, { duration: 650, easing: 'ease-in' });
      }
      fly.n++;
      fly.t = 0;
    }
    const k = fly.s / 24, pull = Math.min(0.55, Math.hypot(vx, vy) / 3200) * (1 - squash), angle = Math.atan2(vy, vx);
    flyer.style.transform = `translate3d(${p.x}px,${p.y}px,0) scale(${1 + squash * 0.3},${1 - squash * 0.3}) rotate(${angle}rad) scale(${k * (1 + pull)},${k * (1 - pull * 0.4)})`;
    fly.at = { x: p.x, y: p.y, s: fly.s };
    if (fly.n < fly.legs.length) return true;
    if (fly.key.el) {
      // landed: the heading's own dot takes over, so it scrolls with the text perfectly
      fly.key.el.classList.add('here');
      flyer.style.visibility = 'hidden';
    }
    return true;
  }

  /* ---------- loop ---------- */
  function frame(t) {
    const dt = clamp((t - last) / 1000, 0.001, 1 / 30);
    last = t;
    clock += dt;
    const busy = [stepPosts(dt), stepDot(dt), drawWake()].some(Boolean);
    if (busy || scrolled) {
      scrolled = false;
      requestAnimationFrame(frame);
    } else running = false;
  }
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
    scale = Math.min(2, devicePixelRatio || 1);
    sheet.width = W * scale;
    sheet.height = H * scale;
    ink.setTransform(scale, 0, 0, scale, 0, 0);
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
