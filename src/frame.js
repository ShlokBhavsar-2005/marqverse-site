// The coloured border: a gradient with a rounded hole, plus notches for the logo and menu.
// Drawn on a canvas, because a clipped moving layer can lose its clip on phones and cover the page.
import { $ } from './util.js';

const canvas = $('#frame');
const x = canvas.getContext('2d');
let W, H, path, base, last;

export function cutFrame() {
  W = document.documentElement.clientWidth;
  H = innerHeight;
  const s = getComputedStyle(document.documentElement);
  const num = v => parseFloat(s.getPropertyValue(v));
  const F = num('--f'), h = num('--notch'), R = num('--r'), r = 18;
  const l = $('.brand').offsetWidth, n = W - $('nav').offsetWidth, x1 = W - F, y1 = H - F;
  path = new Path2D(`M0 0H${W}V${H}H0Z
    M${F} ${h + R}A${R} ${R} 0 0 1 ${F + R} ${h}
    H${l - r}A${r} ${r} 0 0 0 ${l} ${h - r}V${F + r}A${r} ${r} 0 0 1 ${l + r} ${F}
    H${n - r}A${r} ${r} 0 0 1 ${n} ${F + r}V${h - r}A${r} ${r} 0 0 0 ${n + r} ${h}
    H${x1 - R}A${R} ${R} 0 0 1 ${x1} ${h + R}
    V${y1 - R}A${R} ${R} 0 0 1 ${x1 - R} ${y1}
    H${F + R}A${R} ${R} 0 0 1 ${F} ${y1 - R}Z`);
  const d = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * d;
  canvas.height = H * d;
  x.setTransform(d, 0, 0, d, 0, 0);
  base = x.createLinearGradient(0, 0, W, H);
  base.addColorStop(0, '#1b1fe0');
  base.addColorStop(0.45, '#1a12d8');
  base.addColorStop(1, '#4a14e6');
  last = undefined;
  return F;
}

// point on the border, d pixels clockwise from the top left corner
function around(d) {
  if (d < W) return [d, 0];
  if (d < W + H) return [W, d - W];
  if (d < 2 * W + H) return [2 * W + H - d, H];
  return [0, 2 * (W + H) - d];
}

// A cyan and a violet glow travel round the border as the page scrolls (p: 0 to 1)
export function drawFrame(p) {
  if (p === last) return;
  last = p;
  x.clearRect(0, 0, W, H);
  x.fillStyle = base;
  x.fill(path, 'evenodd');
  [['0,200,255', 0], ['168,28,255', 0.5]].forEach(([c, off]) => {
    const [a, b] = around(((p + off) % 1) * 2 * (W + H));
    const g = x.createRadialGradient(a, b, 0, a, b, Math.max(W, H) * 0.35);
    g.addColorStop(0, `rgb(${c})`);
    g.addColorStop(0.35, `rgba(${c},.6)`);
    g.addColorStop(1, `rgba(${c},0)`);
    x.fillStyle = g;
    x.fill(path, 'evenodd');
  });
}
