// One picture melts into the next.
// The wavy pattern is computed once and stored in a texture, so each frame is only three texture reads.
const VERT = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
const FRAG = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D A,B,F;uniform vec2 R,SA,SB;uniform float t,seed;
vec2 cover(vec2 u,vec2 s){float r=R.x/R.y,q=s.x/s.y;vec2 k=r>q?vec2(1.,q/r):vec2(r/q,1.);return (u-.5)*k+.5;}
void main(){
  float amp=sin(3.14159*t);amp*=amp;
  vec4 f=texture(F,v*vec2(min(R.x/R.y,1.8)/1.8,1.)*.8+seed+t*.035);
  vec2 d=f.xy*amp*vec2(.62,.85);
  float m=smoothstep(0.,1.,clamp((t-.5)*2.4+.5+f.x*1.6*amp,0.,1.));
  vec3 c=mix(texture(A,cover(v+d*(.35+t),SA)).rgb,texture(B,cover(v-d*(1.35-t),SB)).rgb,m);
  c+=amp*.14*f.z;
  o=vec4(c,1.);
}`;

// Smooth, folded noise: rg = push direction, b = highlight on the folds
function field(size) {
  const h = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const n = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
    const u = f * f * f * (f * (f * 6 - 15) + 10), w = g * g * g * (g * (g * 6 - 15) + 10);
    const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  };
  const fbm = (x, y) => n(x, y) * 0.55 + n(x * 2.1 + 7.3, y * 2.1 + 7.3) * 0.28 + n(x * 4.3 + 3.1, y * 4.3 + 3.1) * 0.17;
  const out = new Float32Array(size * size * 4);
  for (let y = 0, k = 0; y < size; y++) {
    for (let x = 0; x < size; x++, k += 4) {
      const px = (x / size) * 5.2, py = (y / size) * 2.9;
      const qx = fbm(px, py), qy = fbm(px + 5.2, py + 1.3);
      out[k] = fbm(px + qx * 2.6, py + qy * 2.6) - 0.5;
      out[k + 1] = fbm(px * 1.5 + qy * 2.2 + 9, py * 0.8 + qx * 2.2 + 9) - 0.5;
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const k = (y * size + x) * 4;
      const gx = out[(y * size + Math.min(x + 1, size - 1)) * 4] - out[k];
      const gy = out[(Math.min(y + 1, size - 1) * size + x) * 4] - out[k];
      const l = Math.hypot(gx, gy) || 1;
      out[k + 2] = Math.max(0, (gx * 0.6 + gy * 0.8) / l) ** 6 * Math.min(1, l * size * 0.16);
    }
  }
  return out;
}

export class Liquid {
  constructor(canvas, items, onReady) {
    const gl = (this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }));
    if (!gl) throw new Error('no webgl2');
    this.canvas = canvas;
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(['A', 'B', 'F', 'R', 'SA', 'SB', 't', 'seed'].map(k => [k, gl.getUniformLocation(p, k)]));
    gl.uniform1i(this.u.A, 0);
    gl.uniform1i(this.u.B, 1);
    gl.uniform1i(this.u.F, 2);

    gl.activeTexture(gl.TEXTURE2);
    this.texture(gl.MIRRORED_REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 256, 256, 0, gl.RGBA, gl.FLOAT, field(256));

    gl.activeTexture(gl.TEXTURE0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    this.tex = items.map(item => {
      const o = { t: this.texture(gl.MIRRORED_REPEAT), size: [1, 1] };
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([245, 245, 247, 255]));
      const img = new Image();
      img.src = item.image;
      img.decode().then(() => {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, o.t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);
        o.size = [img.naturalWidth, img.naturalHeight];
        onReady();
      });
      return o;
    });
  }

  texture(wrap) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  }

  resize() {
    const d = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(this.canvas.clientWidth * d), h = Math.round(this.canvas.clientHeight * d);
    if (w === this.canvas.width && h === this.canvas.height) return;
    this.canvas.width = w;
    this.canvas.height = h;
  }

  // x runs 0 to items-1; the fraction is how far one has melted into the next
  draw(x) {
    const { gl, u, tex } = this, i = Math.min(Math.floor(x), tex.length - 1);
    const a = tex[i], b = tex[Math.min(i + 1, tex.length - 1)];
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a.t);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, b.t);
    gl.uniform2f(u.R, this.canvas.width, this.canvas.height);
    gl.uniform2f(u.SA, ...a.size);
    gl.uniform2f(u.SB, ...b.size);
    gl.uniform1f(u.t, x - i);
    gl.uniform1f(u.seed, i * 0.37);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
