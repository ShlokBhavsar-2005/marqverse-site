import './style.css';
import * as C from './content.js';
import { $, $$ } from './util.js';
import { cutFrame, drawFrame } from './frame.js';
import { start } from './scenes.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.toggle('rm', calm);
if (!location.hash) history.scrollRestoration = 'manual';

/* ---------- fill in content ---------- */
const el = html => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstChild;
};
$('[data-mail]').href = `mailto:${C.contact.email}`;
$('[data-insta]').href = C.contact.instagram;
$('.sample').hidden = !C.preview;
$('#showreel').poster = C.showreel.poster;
$('#showreel').src = C.showreel.video;

$('#logos').append(...C.projects.map(p => el(`<li><img src="${p.logo}" alt="${p.name}"></li>`)));
$('#service-list').append(...C.services.map(([a, b]) => el(`<li><h3>${a}</h3><p>${b}</p></li>`)));
$('#titles').append(...C.projects.map(p => el(`<article class="title">
  ${calm && p.image ? `<img src="${p.image}" alt="">` : ''}
  <h3 aria-label="${p.name}">${[...p.name].map(c => `<b aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</b>`).join('')}</h3>
  <p><span>${p.work}</span></p></article>`)));
$('#reel-grid').append(...C.reels.map(r => {
  const b = el(`<button class="reel" type="button" aria-label="Play ${r.brand} reel"><video src="${r.video}" poster="${r.poster}" muted loop playsinline preload="none"></video><span>${r.brand}</span></button>`);
  b.onclick = () => view(`<video src="${r.video}" controls autoplay loop playsinline></video>`);
  return b;
}));
$('#post-track').append(...C.posts.map(p => {
  const b = el(`<button class="post" type="button" aria-label="Open ${p.brand} post"><img src="${p.image}" alt="" draggable="false"></button>`);
  b.onclick = () => view(`<img src="${p.image}" alt="Instagram post for ${p.brand}">`);
  return b;
}));
$('#screen').append(el(C.site.video
  ? `<video src="${C.site.video}" muted loop playsinline aria-label="${C.site.alt}"></video>`
  : `<picture><source media="(orientation: portrait)" srcset="${C.site.mobile}"><img src="${C.site.desktop}" alt="${C.site.alt}"></picture>`));
$('#result-list').append(...C.results.map(r => {
  const li = el(`<li><i></i><p class="num">${r.value.toFixed(r.decimals)}${r.suffix}</p><p>${r.label}</p><p>${r.brand}</p></li>`);
  if (r.proof) {
    const b = el(`<button class="proof" type="button"><img src="${r.proof}" alt="">See the proof</button>`);
    b.onclick = () => view(`<img src="${r.proof}" alt="Screenshot: ${r.label}, ${r.brand}">`);
    li.append(b);
  }
  return li;
}));

/* ---------- viewer ---------- */
const dialog = $('#viewer');
let lenis;
function view(html) {
  $('.viewer-body').innerHTML = html;
  lenis?.stop();
  dialog.showModal();
}
$('button', dialog).onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
dialog.onclose = () => {
  if (dialog.open) return;
  $('.viewer-body').innerHTML = '';
  lenis?.start();
};

/* ---------- play videos only while they are on screen ---------- */
const videos = $$('main video');
if (calm) {
  videos.forEach(v => { v.controls = !v.closest('button'); });
  const set = () => { cutFrame(); drawFrame(0.05); };
  document.fonts.ready.then(set);
  addEventListener('resize', set);
} else {
  const io = new IntersectionObserver(es => es.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) target.play().catch(() => {});
    else target.pause();
  }));
  videos.forEach(v => io.observe(v));
  lenis = start();
}
