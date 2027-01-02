import './style.css';
import * as C from './content.js';
import { $, $$, spring } from './util.js';
import { logo } from './logo.js';
import { motion } from './motion.js';
import { intro } from './intro.js';
import { reveal } from './reveal.js';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.toggle('calm', calm);

/* ---------- every visit starts from the top with the full opening ---------- */
// Menu links scroll without writing the section into the address, so reopening never jumps back to it
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;
  e.preventDefault();
  const to = $(link.getAttribute('href'));
  to.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  if (link.classList.contains('skip')) { to.tabIndex = -1; to.focus({ preventScroll: true }); }
});
// Going back to the site can bring back the old page as it was; start it fresh instead
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

/* ---------- light and dark ---------- */
const themeButton = $('#theme');
const paint = dark => {
  root.classList.toggle('dark', dark);
  themeButton.setAttribute('aria-pressed', dark);
  $('meta[name=theme-color]').content = dark ? '#0a0b12' : '#ffffff';
};
paint(root.classList.contains('dark'));
themeButton.onclick = () => {
  const dark = !root.classList.contains('dark');
  try { localStorage.theme = dark ? 'dark' : 'light'; } catch { /* private mode: just not remembered */ }
  if (calm || !document.startViewTransition) return paint(dark);
  // the new theme opens as a circle from the button
  const r = themeButton.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(() => paint(dark)).ready.then(() => root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
    { duration: 650, easing: 'cubic-bezier(.65,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
  )).catch(() => {});
};

/* ---------- fill in content ---------- */
const el = html => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstChild;
};
$('.nav-logo').innerHTML = logo();
$('#foot-logo').innerHTML = logo({ tagline: true });
// Photos and videos come from the GitHub copy of this site, which loads many times faster than workers.dev on some Indian networks.
// If a file can't load from there, the site's own copy takes over.
const fast = 'https://shlokbhavsar-2005.github.io/marqverse-site/';
const from = /^localhost$|github\.io$/.test(location.hostname) ? '' : fast;
document.addEventListener('error', ({ target: t }) => {
  if (!t.matches?.('img, video') || !t.src.startsWith(fast)) return;
  if (t.poster) t.poster = t.poster.replace(fast, '');
  t.src = t.src.replace(fast, '');
}, true);
// Photos and reels: the list chosen in the dashboard, which the server writes into the page, or the built-in one
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const url = p => (p?.startsWith('/') ? p : p ? from + p : '');
const builtIn = C.builtInMedia();
let chosen = [];
try { chosen = JSON.parse($('#site-media').textContent); } catch { /* not served by the worker */ }
const media = kind => { const own = chosen.filter(m => m.kind === kind); return own.length ? own : builtIn.filter(m => m.kind === kind); };
const [brand] = media('showreel');
$('#showreel').poster = url(brand.poster);
$('#showreel').src = url(brand.src);
const sound = on => {
  $('#showreel').muted = !on;
  $('#sound').classList.toggle('playing', on);
  $('#sound').setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
};
$('#sound').onclick = () => sound($('#showreel').muted);

const tile = c => `<img src="${from}media/clients/${c.logo}.webp" alt="${c.name}" loading="lazy">`;
$('#logos').append(...media('logo').map(c => el(`<li${c.dark ? ' class="black"' : ''}><img src="${url(c.src)}" alt="${esc(c.name)}" loading="lazy"></li>`)));
$('#reel-grid').append(...media('reel').map(r => {
  const name = esc(r.name), poster = url(r.poster);
  const b = el(`<button class="reel" type="button" aria-label="Play the ${name} reel"><video src="${url(r.preview || r.src)}" poster="${poster}" muted loop playsinline preload="none"></video><span>${name}</span></button>`);
  b.onclick = () => view(`<video src="${url(r.src)}" poster="${poster}" controls autoplay loop playsinline></video>`);
  return b;
}));

const clip = `<svg viewBox="0 0 15 40" aria-hidden="true"><rect x="1.5" width="12" height="40" rx="3.5" fill="url(#clip)"/><rect x="4" y="13.5" width="7" height="1.2" rx=".6" fill="#fff" opacity=".35"/></svg>`;
$('#track').append(
  el(`<svg aria-hidden="true"><defs><linearGradient id="clip"><stop stop-color="#14151c"/><stop offset=".3" stop-color="#4b4e5c"/><stop offset=".5" stop-color="#23252f"/><stop offset="1" stop-color="#0c0d14"/></linearGradient></defs>
    <path fill="none" stroke="#0c0d14" stroke-opacity=".07" stroke-width="3" transform="translate(0 5)"/><path fill="none" stroke="#2a2c38" stroke-width="1.6"/></svg>`),
  ...media('post').map(p => {
    const src = url(p.src), ratio = p.ratio || 0.8, brand = esc(p.name), alt = `Instagram post for ${brand}${p.about ? `: ${esc(p.about)}` : ''}`;
    const b = el(`<button class="post" type="button" data-ratio="${ratio}" style="aspect-ratio:${ratio}" aria-label="Open the ${brand} post">${clip}<img src="${src}" alt="${alt}" draggable="false"></button>`);
    b.onclick = () => view(`<img src="${src}" alt="${alt}">`);
    return b;
  }),
);
$('#site-list').replaceChildren(...C.sites.map(p => el(`<article class="site${p.phone ? ' on-phone' : ''}">
  <a class="frame" href="${p.link}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><video src="${from}media/sites/${p.file}.mp4?v=2" poster="${from}media/sites/${p.file}.jpg" muted loop playsinline preload="none"></video></a>
  <div class="about-site"><h3>${p.name}</h3><p>${p.text}</p><a class="visit" href="${p.link}" target="_blank" rel="noopener">Visit ${p.name}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg></a></div>
</article>`)));
$('#service-list').replaceChildren(...C.services.map(([a, b]) => el(`<li><h3>${a}</h3><p>${b}</p></li>`)));
const figure = (r, n) => r.before + n.toLocaleString('en-IN') + r.after;
$('#result-list').replaceChildren(...C.results.map(r => el(`<li><p class="label">${r.label}</p><p class="num" role="img" aria-label="${figure(r, r.number)}">${figure(r, r.number)}</p></li>`)));

/* ---------- reviews: cards in a loop, moving on by themselves; swipe, arrows or bars to move by hand ---------- */
{
  const n = C.reviews.length, box = $('#quotes'), hold = $('#hold');
  const slides = C.reviews.map(r => {
    // shorter reviews are set a little larger, so every card looks equally full
    const size = Math.min(1.3, Math.sqrt(475 / r.text.length)).toFixed(3);
    return el(`<figure class="quote" style="--size:${size}"><svg class="mark" viewBox="0 0 40 30" aria-hidden="true"><path d="M0 30V17C0 7 5 1 15 0l1.500 4.500C10.500 6 8 9 8 13h8v17zM23 30V17C23 7 28 1 38 0l1.500 4.500C33.500 6 31 9 31 13h8v17z"/></svg><blockquote>${r.text}</blockquote><figcaption><span class="chip${r.dark ? ' black' : ''}">${tile(r)}</span><span><b>${r.name}</b><span>${r.note}</span></span></figcaption></figure>`);
  });
  const turns = C.reviews.map(r => el(`<button type="button" aria-label="Review from ${r.name}"><i></i></button>`));
  box.replaceChildren(...slides);
  $('#turns').append(...turns);
  let now = 0, line, held = calm, over = false, inView = false;
  const run = () => { if (line) (held || over || !inView ? line.pause() : line.play()); };
  const show = to => {
    now = (to + n) % n;
    slides.forEach((s, i) => {
      const at = ((i - now + n + 1) % n) - 1; // -1 left, 0 middle, 1 right, 2 waiting out of sight
      s.classList.toggle('jump', Math.abs(at - (+s.dataset.at || 0)) > 1); // the one going round to the other end does it unseen
      s.dataset.at = at;
      s.style.setProperty('--at', at);
      s.inert = at !== 0;
    });
    turns.forEach((t, i) => t.setAttribute('aria-current', i === now));
    line?.cancel();
    line = $('i', turns[now]).animate({ transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: 3500 + C.reviews[now].text.split(' ').length * 130, fill: 'forwards' });
    line.onfinish = () => show(now + 1);
    run();
  };
  turns.forEach((t, i) => { t.onclick = () => show(i); });
  $('#prev').onclick = () => show(now - 1);
  $('#next').onclick = () => show(now + 1);
  hold.onclick = () => {
    held = !held;
    hold.classList.toggle('held', held);
    hold.setAttribute('aria-label', held ? 'Play the reviews' : 'Pause the reviews');
    run();
  };
  let grab = null;
  box.onpointerdown = e => { grab = e.clientX; };
  addEventListener('pointerup', e => {
    if (grab === null) return;
    const moved = e.clientX - grab;
    grab = null;
    if (Math.abs(moved) > 40) show(now + (moved < 0 ? 1 : -1));
  });
  addEventListener('pointercancel', () => { grab = null; });
  box.onpointerenter = e => { if (e.pointerType === 'mouse') { over = true; run(); } };
  box.onpointerleave = () => { over = false; run(); };
  hold.hidden = calm;
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; run(); }, { threshold: 0.5 }).observe(box);
  show(0);
}

/* ---------- viewer ---------- */
const dialog = $('#viewer');
function view(html) {
  sound(false);
  $('.viewer-body').innerHTML = html;
  dialog.showModal();
}
$('button', dialog).onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
dialog.onclose = () => { if (!dialog.open) $('.viewer-body').innerHTML = ''; };

/* ---------- motion ---------- */
if (calm) {
  root.classList.remove('loading');
  $$('#showreel, .site video').forEach(v => { v.controls = true; });
} else {
  const wanted = new Set();
  // Start once enough has loaded to play without stopping; after 2.5 seconds start anyway
  const waiting = new Set();
  const start = v => { waiting.delete(v); if (wanted.has(v) && v.paused) v.play().catch(() => {}); };
  const play = v => {
    if (!wanted.has(v) || waiting.has(v)) return;
    if (v.readyState >= 4) return start(v);
    waiting.add(v);
    v.preload = 'auto';
    v.addEventListener('canplaythrough', () => start(v), { once: true });
    setTimeout(() => { if (waiting.has(v)) start(v); }, 2500);
  };
  const steps = Array.from({ length: 21 }, (_, i) => i / 20);
  // The brand and website videos wait until they are nearly fully on screen, pause when mostly gone and carry on from there
  const big = new IntersectionObserver(es => es.forEach(({ target: v, intersectionRect: r, boundingClientRect: b }) => {
    const part = r.height / Math.min(b.height, innerHeight - $('.nav').offsetHeight);
    if (part >= 0.85) { wanted.add(v); play(v); }
    else if (part < 0.5) { wanted.delete(v); v.pause(); }
  }), { threshold: steps });
  $$('#showreel, .site video').forEach(v => big.observe(v));
  // Reels play as soon as a fair part shows, and go back to their first frame once out of sight
  const small = new IntersectionObserver(es => es.forEach(({ target: v, intersectionRatio: part }) => {
    if (part >= 0.3) { wanted.add(v); play(v); }
    else if (part === 0) { wanted.delete(v); v.pause(); if (v.currentTime) v.currentTime = 0; }
  }), { threshold: [0, 0.3] });
  $$('.reel video').forEach(v => small.observe(v));
  // Setting up a video can stall the page for a moment, so reels load one at a time and only while scrolling is still
  let moved = 0;
  addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
  const still = async () => {
    while (performance.now() - moved < 200) await new Promise(r => setTimeout(r, 80));
  };
  let queue = Promise.resolve();
  const near = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
    if (!isIntersecting) return;
    near.unobserve(v);
    queue = queue.then(still).then(() => new Promise(next => {
      setTimeout(next, 3000);
      v.addEventListener('canplay', () => { play(v); setTimeout(next, 150); }, { once: true });
      v.preload = 'auto';
    }));
  }), { rootMargin: '250% 0px' });
  $$('.reel video, .site video').forEach(v => near.observe(v));
  root.style.setProperty('--spring', spring(0.5));
  // Results count up from zero the first time the panel is properly in view
  const nums = $$('#result-list .num'), count = t => nums.forEach((n, i) => { n.textContent = figure(C.results[i], Math.round(C.results[i].number * t)); });
  count(0);
  new IntersectionObserver((es, o) => {
    if (!es.some(e => e.isIntersecting)) return;
    o.disconnect();
    const start = performance.now() + 250;
    requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 2000));
      count(1 - (1 - t) ** 3);
      if (t < 1) requestAnimationFrame(tick);
    });
  }, { threshold: 0.35 }).observe($('#result-list'));
  const watch = reveal(), release = motion();
  scrollTo(0, 0);
  document.fonts.ready.then(() => intro(release, watch));
}
