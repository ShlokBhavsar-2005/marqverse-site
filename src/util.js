export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// A bouncy easing curve. Lower damping means more bounce.
export function spring(damping) {
  if (!CSS.supports('transition-timing-function', 'linear(0, 1)')) return 'cubic-bezier(.34,1.45,.64,1)';
  const w = 6.2 / damping, d = w * Math.sqrt(1 - damping ** 2), pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    pts.push((1 - Math.exp(-damping * w * t) * (Math.cos(d * t) + (damping * w / d) * Math.sin(d * t))).toFixed(4));
  }
  pts[40] = 1;
  return `linear(${pts.join(',')})`;
}
