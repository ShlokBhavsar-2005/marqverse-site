// Logo opening: the mark locks together, the name rises, then it all glides into the menu.
import { $, $$ } from './util.js';
import { logo } from './logo.js';

const OUT = 'cubic-bezier(.16,1,.3,1)', GLIDE = 'cubic-bezier(.76,0,.18,1)';
const wait = ms => new Promise(r => setTimeout(r, ms));

export async function intro(release) {
  const root = document.documentElement, home = $('.nav-logo .logo');
  const lines = $$('.rise > span'), row = $('.hero-row'), reel = $('.showreel video');
  const still = { duration: 0, fill: 'both' };
  const hidden = [...lines.map(l => l.animate({ transform: 'translateY(112%)' }, still)), row.animate({ opacity: 0 }, still)];

  const box = document.createElement('div');
  box.id = 'intro';
  box.innerHTML = logo({ tagline: true });
  document.body.append(box);
  home.style.visibility = 'hidden';
  root.classList.add('locked');
  root.classList.remove('loading');

  const big = $('.logo', box), mark = $('.logo-mark', box), word = $('.logo-word', box), tag = $('.logo-tag', box);
  const play = (el, frames, duration, delay = 0, easing = OUT) => el.animate(frames, { duration, delay, easing, fill: 'both' });
  const centre = (big.offsetWidth - mark.getBoundingClientRect().width) / 2;

  // 1. the two halves of the M slide in and lock, alone in the centre
  play($('.m1', box), { transform: ['translateY(-115%)', 'none'] }, 900, 100);
  play($('.m2', box), { transform: ['translateY(125%)', 'none'] }, 900, 220);
  // 2. it makes room and the name rises letter by letter, the Q turning into place
  play(mark, { transform: [`translateX(${centre}px)`, 'none'] }, 900, 850, GLIDE);
  $$('.l', box).forEach((l, i) => {
    if (l.classList.contains('q')) play(l, { transform: ['rotate(-200deg) scale(0)', 'none'] }, 1000, 1480);
    else play(l, { transform: ['translateY(115%)', 'none'] }, 850, 1180 + i * 38);
  });
  play(tag, { opacity: [0, 1] }, 600, 1800, 'ease');
  await wait(2750);

  // 3. glide to the menu
  const a = big.getBoundingClientRect(), b = home.getBoundingClientRect(), glide = 950;
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  play(tag, { opacity: [1, 0] }, 250, 0, 'ease');
  play(word, { transform: ['none', 'translateY(24%)'] }, glide, 0, GLIDE);
  play(box, { backgroundColor: ['#fff', '#fff0'] }, 400, 350, 'ease');
  const move = play(big, { transform: ['translate(-50%,-50%)', `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${b.width / a.width})`] }, glide, 0, GLIDE);
  hidden.forEach(h => h.cancel());
  lines.forEach((l, i) => play(l, { transform: ['translateY(112%)', 'none'] }, 1200, 520 + i * 110));
  play(row, { opacity: [0, 1], transform: ['translateY(16px)', 'none'] }, 900, 900);
  play(reel.parentNode, { opacity: [0, 1] }, 900, 500, 'ease');
  await move.finished;
  home.style.visibility = '';
  box.remove();
  root.classList.remove('locked');

  // 4. the dot drops out of the Q
  await wait(450);
  const q = $('.q', home).getBoundingClientRect();
  release({ x: q.left + q.width / 2, y: q.top + q.height / 2, s: 4 });
}
