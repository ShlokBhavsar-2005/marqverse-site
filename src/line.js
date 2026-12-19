// The travelling line. It is always nine strands lying on top of each other.
// Each section has a "shape" that says where every strand goes, and scrolling blends shapes.
import { clamp, lerp, smooth } from './util.js';

export const N = 9;
const P = 360;

// Evenly resample a polyline into P points
function resample(pts, out, from = 0, to = 1) {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len[len.length - 1];
  let j = 1;
  for (let i = 0; i < P; i++) {
    const d = lerp(from, to, i / (P - 1)) * total;
    while (j < pts.length - 1 && len[j] < d) j++;
    const f = clamp((d - len[j - 1]) / (len[j] - len[j - 1] || 1));
    out[i * 2] = lerp(pts[j - 1][0], pts[j][0], f);
    out[i * 2 + 1] = lerp(pts[j - 1][1], pts[j][1], f);
  }
}

export function bezier(a, b, c, d, n = 40) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, s = 1 - t;
    return [0, 1].map(k => s * s * s * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t * t * t * d[k]);
  });
}

// Polyline with rounded corners
export function rounded(pts, r) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const l1 = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const q = Math.min(r, l1 / 2, l2 / 2);
    const p = [b[0] + ((a[0] - b[0]) / l1) * q, b[1] + ((a[1] - b[1]) / l1) * q];
    const s = [b[0] + ((c[0] - b[0]) / l2) * q, b[1] + ((c[1] - b[1]) / l2) * q];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12, u = 1 - t;
      out.push([0, 1].map(j => u * u * p[j] + 2 * u * t * b[j] + t * t * s[j]));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

const buffer = () => ({ pts: Array.from({ length: N }, () => new Float32Array(P * 2)), w: new Float32Array(N) });

export class Line {
  constructor(canvas) {
    this.c = canvas;
    this.x = canvas.getContext('2d');
    this.a = buffer();
    this.b = buffer();
    this.m = buffer();
    this.keys = [];
    this.reveal = 0;
  }

  resize() {
    const d = Math.min(devicePixelRatio || 1, 2);
    this.W = document.documentElement.clientWidth;
    this.H = innerHeight;
    this.c.width = this.W * d;
    this.c.height = this.H * d;
    this.x.setTransform(d, 0, 0, d, 0, 0);
    this.x.lineCap = this.x.lineJoin = 'round';
    this.grad = this.x.createLinearGradient(0, 0, this.W, this.H);
    this.grad.addColorStop(0, '#009dff');
    this.grad.addColorStop(0.45, '#1d2fff');
    this.grad.addColorStop(1, '#8d1bff');
  }

  fill(buf, key) {
    buf.w.fill(1);
    key.shape((k, pts, from, to) => resample(pts, buf.pts[k], from, to), buf.w);
  }

  // keys: [{ at, shape, w, white }] sorted by scroll position
  draw(y) {
    const { x, keys } = this;
    let i = 0;
    while (i < keys.length - 2 && y >= keys[i + 1].at) i++;
    const A = keys[i], B = keys[i + 1];
    const t = clamp((y - A.at) / (B.at - A.at || 1));
    const same = A.shape === B.shape;
    const lag = A.solo && B.solo ? 0 : 0.35;
    this.fill(this.a, A);
    if (!same) this.fill(this.b, B);
    const width = lerp(A.w, B.w, smooth(t));
    const white = lerp(A.white || 0, B.white || 0, smooth(clamp(t * 1.6 - 0.5)));
    const n = Math.max(2, Math.ceil(P * this.reveal));
    x.clearRect(0, 0, this.W, this.H);
    for (let k = 0; k < N; k++) {
      let p = this.a.pts[k], mul = this.a.w[k];
      if (!same) {
        // strands leave one after another, so the split is visible
        const f = smooth(clamp(t * (1 + lag) - (k / (N - 1)) * lag));
        const q = this.m.pts[k], b = this.b.pts[k];
        for (let j = 0; j < P * 2; j++) q[j] = p[j] + (b[j] - p[j]) * f;
        p = q;
        mul = lerp(mul, this.b.w[k], f);
      }
      x.beginPath();
      x.moveTo(p[0], p[1]);
      for (let j = 1; j < n; j++) x.lineTo(p[j * 2] + 0.01, p[j * 2 + 1]);
      x.lineWidth = width * mul;
      if (white < 1) {
        x.globalAlpha = 1;
        x.strokeStyle = this.grad;
        x.stroke();
      }
      if (white > 0) {
        x.globalAlpha = white;
        x.strokeStyle = '#fff';
        x.stroke();
      }
    }
    x.globalAlpha = 1;
  }
}
