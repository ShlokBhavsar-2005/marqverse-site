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
if (!location.hash) history.scrollRestoration = 'manual';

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
$('[data-mail]').href = `mailto:${C.contact.email}`;
$('[data-mail]').textContent = C.contact.email;
$('[data-phone]').href = `tel:${C.contact.phone.replaceAll(' ', '')}`;
$('[data-phone]').textContent = `Call ${C.contact.phone}`;
$('[data-insta]').href = C.contact.instagram;
$('.sample').hidden = !C.preview;
$('#showreel').poster = C.showreel.poster;
$('#showreel').src = C.showreel.video;

$('#logos').append(...C.clients.map(c => el(`<li><img src="${c.logo}" alt="${c.name}"></li>`)));
$('#reel-grid').append(...C.reels.map(r => {
  const b = el(`<button class="reel" type="button" aria-label="Play the ${r.brand} reel"><video src="${r.video}" poster="${r.poster}" muted loop playsinline preload="none"></video><span>${r.brand}</span></button>`);
  b.onclick = () => view(`<video src="${r.video}" controls autoplay loop playsinline></video>`);
  return b;
}));

const clip = `<svg viewBox="0 0 15 40" aria-hidden="true"><rect x="1.5" width="12" height="40" rx="3.5" fill="url(#clip)"/><rect x="4" y="13.5" width="7" height="1.2" rx=".6" fill="#fff" opacity=".35"/></svg>`;
$('#track').append(
  el(`<svg aria-hidden="true"><defs><linearGradient id="clip"><stop stop-color="#14151c"/><stop offset=".3" stop-color="#4b4e5c"/><stop offset=".5" stop-color="#23252f"/><stop offset="1" stop-color="#0c0d14"/></linearGradient></defs>
    <path fill="none" stroke="#0c0d14" stroke-opacity=".07" stroke-width="3" transform="translate(0 5)"/><path fill="none" stroke="#2a2c38" stroke-width="1.6"/></svg>`),
  ...C.posts.map(p => {
    const b = el(`<button class="post" type="button" aria-label="Open the ${p.brand} post">${clip}<img src="${p.image}" alt="" draggable="false"></button>`);
    b.onclick = () => view(`<img src="${p.image}" alt="Instagram post for ${p.brand}">`);
    return b;
  }),
);
$('#site-name').textContent = C.site.name;
$('#site-d').src = C.site.desktop;
$('#site-d').alt = `${C.site.name} website on desktop`;
$('#site-m').src = C.site.mobile;
$('#site-m').alt = `${C.site.name} website on a phone`;
$('#service-list').append(...C.services.map(([a, b]) => el(`<li><h3>${a}</h3><p>${b}</p></li>`)));
const figure = (r, n) => r.before + n.toLocaleString('en-IN') + r.after;
$('#result-list').append(...C.results.map(r => el(`<li><p class="label">${r.label}</p><p class="num" role="img" aria-label="${figure(r, r.number)}">${figure(r, r.number)}</p></li>`)));

/* ---------- viewer ---------- */
const dialog = $('#viewer');
function view(html) {
  $('.viewer-body').innerHTML = html;
  dialog.showModal();
}
$('button', dialog).onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
dialog.onclose = () => { if (!dialog.open) $('.viewer-body').innerHTML = ''; };

/* ---------- motion ---------- */
if (calm) {
  root.classList.remove('loading');
  $('#showreel').controls = true;
} else {
  const seen = new Set();
  const play = v => { if (seen.has(v)) v.play().catch(() => {}); };
  const io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting) seen.add(v);
    else { seen.delete(v); v.pause(); }
    if (v.id === 'showreel' || v.readyState > 2) play(v);
  }));
  $$('main video').forEach(v => io.observe(v));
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
  $$('.reel video').forEach(v => near.observe(v));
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
  if (location.hash || scrollY > 10) {
    root.classList.remove('loading');
    release({ x: innerWidth / 2, y: -20, s: 10 });
    watch();
  } else document.fonts.ready.then(() => intro(release, watch));
}
