// Opening: the logo builds and glides into the menu, the tagline fills the white page word by word
// ("build" comes out of a puzzle piece), then every word flies to its place in the headline.
// The puzzle piece shrinks into the dot that follows you down the page.
import { $, $$, spring } from './util.js';
import { logo } from './logo.js';

const OUT = 'cubic-bezier(.16,1,.3,1)', GLIDE = 'cubic-bezier(.76,0,.18,1)';
const HOP = spring(0.5), LAND = spring(0.74);

const PIECE = `<svg class="piece" viewBox="4 2 94 94" aria-hidden="true"><defs><linearGradient id="piece" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#00eeff"/><stop offset=".5" stop-color="#1a6eee"/><stop offset="1" stop-color="#2d08e2"/></linearGradient></defs>
<path fill="url(#piece)" d="M13 26H29C33.5 26 34.5 23 32 20A10 10 0 1 1 48 20C45.5 23 46.5 26 51 26H67Q74 26 74 33V49C74 53.5 77 54.5 80 52A10 10 0 1 1 80 68C77 65.5 74 66.5 74 71V87Q74 94 67 94H51C46.5 94 45.5 91 48 88A10 10 0 1 0 32 88C34.5 91 33.5 94 29 94H13Q6 94 6 87V71C6 66.5 9 65.5 12 68A10 10 0 1 0 12 52C9 54.5 6 53.5 6 49V33Q6 26 13 26Z"/></svg>`;
const WIDE = [['Let’s', 'build'], ['something'], ['amazing', 'together']];
const BLUE = ['amazing', 'together'];
const TALL = [['Let’s'], ['build'], ['something'], ['amazing'], ['together']];

// Lays the tagline out as large as the page allows, in whichever arrangement comes out bigger
function tagline(box) {
  const gut = parseFloat(getComputedStyle($('.hero')).paddingLeft), nav = $('.nav').offsetHeight;
  const room = [document.documentElement.clientWidth - gut * 2, innerHeight - nav - 48];
  const [best] = [WIDE, TALL].map(lines => {
    const p = document.createElement('p');
    p.className = 'say';
    p.style.left = `${gut + 2}px`; // #intro sits 2px outside the page
    p.innerHTML = lines.map(l => `<span class="ln">${l.map(w => (w === 'build' ? `${PIECE}<span class="slot"><span class="sw">build</span></span>` : `<span class="sw${BLUE.includes(w) ? ' blue' : ''}">${w}</span>`)).join(' ')}</span>`).join('');
    box.append(p);
    const size = 100 * Math.min(room[0] / p.offsetWidth, room[1] / p.offsetHeight);
    p.remove();
    return { p, size };
  }).sort((a, b) => b.size - a.size);
  if (innerWidth <= 800) best.size *= 0.8; // calmer on phones
  best.p.style.fontSize = `${best.size}px`;
  box.append(best.p);
  best.p.style.top = `${nav + 2 + (innerHeight - nav - best.p.offsetHeight) / 2}px`;
  return best.p;
}

export async function intro(release, reveal) {
  const root = document.documentElement, home = $('.nav-logo .logo'), words = $$('h1 .hw'), links = $$('.nav nav a, #theme');
  const box = document.createElement('div');
  box.id = 'intro';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = logo({ tagline: true });
  document.body.append(box);

  // Every step is a browser animation, so a tap, key or scroll can simply fast-forward all of them
  let rate = 1;
  const live = new Set();
  const play = (el, frames, duration, delay = 0, easing = OUT, fill = 'both') => {
    const a = el.animate(frames, { duration, delay, easing, fill });
    a.playbackRate = rate;
    live.add(a);
    return a;
  };
  const wait = ms => play(box, {}, ms).finished;
  const hurry = () => { rate = 5; live.forEach(a => { a.playbackRate = rate; }); };
  const keys = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  keys.forEach(k => addEventListener(k, hurry, { passive: true }));

  home.style.visibility = 'hidden';
  [...words, ...links].forEach(e => { e.style.opacity = 0; });
  root.classList.add('locked');
  root.classList.remove('loading');

  const big = $('.logo', box), mark = $('.logo-mark', box), word = $('.logo-word', box), tag = $('.logo-tag', box);
  const centre = (big.offsetWidth - mark.getBoundingClientRect().width) / 2;

  // 1. the two halves of the M lock together, then the name rises and the Q turns into place
  play($('.m1', box), { transform: ['translateY(-115%)', 'none'] }, 850, 50);
  play($('.m2', box), { transform: ['translateY(125%)', 'none'] }, 850, 150);
  play(mark, { transform: [`translateX(${centre}px)`, 'none'] }, 850, 700, GLIDE);
  $$('.l', box).forEach((l, i) => {
    if (l.classList.contains('q')) play(l, { transform: ['rotate(-200deg) scale(0)', 'none'] }, 900, 1250);
    else play(l, { transform: ['translateY(115%)', 'none'] }, 800, 1000 + i * 35);
  });
  play(tag, { opacity: [0, 1] }, 500, 1500, 'ease');
  await wait(2300);

  // 2. the logo glides to the menu; the page stays white
  const a = big.getBoundingClientRect(), b = home.getBoundingClientRect();
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  play(tag, { opacity: [1, 0] }, 250, 0, 'ease');
  play(word, { transform: ['none', 'translateY(24%)'] }, 900, 0, GLIDE);
  await play(big, { transform: ['translate(-50%,-50%)', `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${b.width / a.width})`] }, 900, 0, GLIDE).finished;
  home.style.visibility = '';
  big.remove();
  box.style.zIndex = 29; // under the menu from here on

  // 3. the tagline, one word at a time; everything from here on runs 1.3x faster
  rate = Math.max(rate, 1.3);
  const say = tagline(box), said = $$('.sw', say), piece = $('.piece', say), slot = $('.slot', say);
  const hop = (el, delay) => {
    play(el, { transform: ['translateY(.75em) rotate(5deg) scale(.7)', 'none'] }, 900, delay, HOP);
    play(el, { opacity: [0, 1] }, 140, delay, 'linear');
  };
  hop(said[0], 0);
  play(piece, { transform: ['rotate(-140deg) scale(0)', 'none'] }, 950, 380, HOP);
  // a small squeeze, then the word slides out of the piece in its blue and turns to ink
  play(piece, { scale: ['1', '.86 1.06', '1.1 .94', '1'] }, 620, 950, 'ease-in-out');
  play(said[1], { transform: ['translateX(-118%)', 'none'] }, 1000, 1130, LAND);
  play(said[1], { color: ['transparent', getComputedStyle(root).color] }, 600, 1650, 'ease');
  hop(said[2], 1750);
  hop(said[3], 2000);
  hop(said[4], 2250);
  await wait(3250);

  // 4. each word flies to its place in the headline while the page appears behind
  slot.style.clipPath = 'none';
  said[1].classList.add('plain');
  const spots = said.map((s, i) => [s.getBoundingClientRect(), words[i].getBoundingClientRect()]);
  const flights = said.map((s, i) => {
    const [from, to] = spots[i];
    s.style.transformOrigin = '0 0';
    return play(s, { transform: ['none', `translate(${to.left - from.left}px,${to.top - from.top}px) scale(${to.width / from.width})`] }, 1050, i * 45, LAND).finished;
  });
  play(box, { backgroundColor: [getComputedStyle(box).backgroundColor, 'transparent'] }, 450, 300, 'ease');
  links.forEach((l, i) => {
    l.style.opacity = '';
    play(l, { opacity: [0, 1], transform: ['translateY(10px)', 'none'] }, 700, 450 + i * 60, HOP, 'backwards');
  });

  // the piece spins down into the dot, which jumps to the end of the headline
  const p = piece.getBoundingClientRect(), end = 24;
  const shrink = play(piece, { transform: ['none', `rotate(200deg) scale(${end / p.width})`] }, 420, 0, 'cubic-bezier(.5,0,.6,1)').finished;
  shrink.then(() => {
    piece.style.visibility = 'hidden';
    release({ x: p.left + p.width / 2, y: p.top + p.height / 2, s: end });
  });
  await wait(520);
  reveal();
  await Promise.all([...flights, shrink]);
  words.forEach(w => { w.style.opacity = ''; });
  box.remove();
  root.classList.remove('locked');
  keys.forEach(k => removeEventListener(k, hurry));
}
