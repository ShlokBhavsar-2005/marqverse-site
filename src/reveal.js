// Text hops in word by word, with the same bounce as the dot, the first time it comes into view.
import { $$ } from './util.js';

const TEXT = 'h2, .head > p, .hero-row > p, .lead, .more, .steps h3, .steps p, #service-list h3, #service-list p, .site h3, .site p, .prices h3, .prices p, .fine, footer p';

// Wraps each word, leaving real spaces and inner elements (the dot, no-wrap groups) as they are
function split(node) {
  for (const n of [...node.childNodes]) {
    if (n.nodeType === 1) split(n);
    if (n.nodeType !== 3 || !n.data.trim()) continue;
    const out = document.createDocumentFragment();
    for (const part of n.data.split(/(\s+)/)) {
      if (!part.trim()) { out.append(part); continue; }
      const w = document.createElement('span');
      w.className = 'w';
      w.textContent = part;
      out.append(w);
    }
    n.replaceWith(out);
  }
}

// Hides the text ready for its entrance and returns a function that starts watching
export function reveal() {
  const items = $$(TEXT);
  items.forEach(split);
  for (const e of $$('.actions')) {
    $$('.btn', e).forEach(b => b.classList.add('w'));
    items.push(e);
  }
  // logos and the results panel come in whole
  for (const e of $$('#logos li, #result-list, .brand')) {
    e.classList.add('w', 'pop');
    items.push(e);
  }
  items.forEach(e => {
    e.classList.add('hop');
    $$('.w', e).forEach((w, i, all) => w.style.setProperty('--i', i * Math.min(1, 14 / all.length)));
  });
  const io = new IntersectionObserver(es => {
    es.filter(e => e.isIntersecting).forEach(({ target }, i) => {
      io.unobserve(target);
      target.style.setProperty('--d', `${Math.min(i, 8) * 70}ms`);
      target.classList.add('in');
    });
  }, { rootMargin: '0px 0px -24px' });
  return () => items.forEach(e => io.observe(e));
}
