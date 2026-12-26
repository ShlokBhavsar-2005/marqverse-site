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
$('[data-mail]').href = `mailto:${C.contact.email}`;
$('[data-mail]').textContent = C.contact.email;
$('[data-phone]').href = `tel:${C.contact.phone.replaceAll(' ', '')}`;
$('[data-phone]').textContent = `Call ${C.contact.phone}`;
$('[data-insta]').href = C.contact.instagram;
$('#showreel').poster = C.showreel.poster;
$('#showreel').src = C.showreel.video;
const sound = on => {
  $('#showreel').muted = !on;
  $('#sound').classList.toggle('playing', on);
  $('#sound').setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
};
$('#sound').onclick = () => sound($('#showreel').muted);

const tile = c => `<img src="media/clients/${c.logo}.webp" alt="${c.name}" loading="lazy">`;
$('#logos').append(...C.clients.map(c => el(`<li${c.dark ? ' class="black"' : ''}>${tile(c)}</li>`)));
$('#reel-grid').append(...C.reels.map(([file, brand]) => {
  const src = `media/reels/${file}`;
  const b = el(`<button class="reel" type="button" aria-label="Play the ${brand} reel"><video src="${src}-loop.mp4" poster="${src}.jpg" muted loop playsinline preload="none"></video><span>${brand}</span></button>`);
  b.onclick = () => view(`<video src="${src}.mp4" poster="${src}.jpg" controls autoplay loop playsinline></video>`);
  return b;
}));

const clip = `<svg viewBox="0 0 15 40" aria-hidden="true"><rect x="1.5" width="12" height="40" rx="3.5" fill="url(#clip)"/><rect x="4" y="13.5" width="7" height="1.2" rx=".6" fill="#fff" opacity=".35"/></svg>`;
$('#track').append(
  el(`<svg aria-hidden="true"><defs><linearGradient id="clip"><stop stop-color="#14151c"/><stop offset=".3" stop-color="#4b4e5c"/><stop offset=".5" stop-color="#23252f"/><stop offset="1" stop-color="#0c0d14"/></linearGradient></defs>
    <path fill="none" stroke="#0c0d14" stroke-opacity=".07" stroke-width="3" transform="translate(0 5)"/><path fill="none" stroke="#2a2c38" stroke-width="1.6"/></svg>`),
  ...C.posts.map(([file, brand, ratio]) => {
    const src = `media/posts/${file}.webp`;
    const b = el(`<button class="post" type="button" data-ratio="${ratio}" style="aspect-ratio:${ratio}" aria-label="Open the ${brand} post">${clip}<img src="${src}" alt="" draggable="false"></button>`);
    b.onclick = () => view(`<img src="${src}" alt="Instagram post for ${brand}">`);
    return b;
  }),
);
$('#site-list').append(...C.sites.map(p => el(`<article class="site${p.phone ? ' on-phone' : ''}">
  <a class="frame" href="${p.link}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><video src="media/sites/${p.file}.mp4?v=2" poster="media/sites/${p.file}.jpg" muted loop playsinline preload="none"></video></a>
  <div class="about-site"><h3>${p.name}</h3><p>${p.text}</p><a class="visit" href="${p.link}" target="_blank" rel="noopener">Visit ${p.name}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg></a></div>
</article>`)));
$('#service-list').append(...C.services.map(([a, b]) => el(`<li><h3>${a}</h3><p>${b}</p></li>`)));
const figure = (r, n) => r.before + n.toLocaleString('en-IN') + r.after;
$('#result-list').append(...C.results.map(r => el(`<li><p class="label">${r.label}</p><p class="num" role="img" aria-label="${figure(r, r.number)}">${figure(r, r.number)}</p></li>`)));

/* ---------- reviews: one at a time, moving on by themselves ---------- */
{
  const slides = C.reviews.map(r => el(`<figure class="quote"><figcaption><span class="chip${r.dark ? ' black' : ''}">${tile(r)}</span><b>${r.name}</b><span>${r.note}</span></figcaption><blockquote>“${r.text}”</blockquote></figure>`));
  const turns = C.reviews.map(r => el(`<button type="button" aria-label="Review from ${r.name}"><i></i><span>${r.name}</span></button>`));
  $('#quotes').append(...slides);
  $('#turns').append(...turns);
  const hold = $('#hold'), section = $('#reviews');
  let now = -1, line, held = calm, over = false, inView = false;
  const run = () => { if (line) (held || over || !inView ? line.pause() : line.play()); };
  const show = n => {
    now = (n + slides.length) % slides.length;
    slides.forEach((s, i) => { s.classList.toggle('gone', s.classList.contains('on') && i !== now); s.classList.toggle('on', i === now); s.inert = i !== now; });
    turns.forEach((t, i) => t.setAttribute('aria-current', i === now));
    line?.cancel();
    // longer reviews stay longer
    line = $('i', turns[now]).animate({ transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: 3500 + C.reviews[now].text.split(' ').length * 130, fill: 'forwards' });
    line.onfinish = () => show(now + 1);
    run();
  };
  turns.forEach((t, i) => { t.onclick = () => show(i); });
  hold.onclick = () => {
    held = !held;
    hold.classList.toggle('held', held);
    hold.setAttribute('aria-label', held ? 'Play the reviews' : 'Pause the reviews');
    run();
  };
  $('#quotes').onpointerenter = e => { if (e.pointerType === 'mouse') { over = true; run(); } };
  $('#quotes').onpointerleave = () => { over = false; run(); };
  hold.hidden = calm;
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; run(); }, { threshold: 0.3 }).observe(section);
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
  const seen = new Set();
  const play = v => { if (seen.has(v)) v.play().catch(() => {}); };
  const io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting) seen.add(v);
    else { seen.delete(v); v.pause(); }
    if (v.readyState > 2) play(v);
  }));
  $$('main .reel video, main .site video').forEach(v => io.observe(v));
  // the brand video waits until a good part of it is on screen, so people see it from its beginning
  new IntersectionObserver(([e]) => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }, { threshold: 0.35 }).observe($('#showreel'));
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
