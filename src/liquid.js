// Full-bleed image/video changer: one picture melts into the next.
const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D A,B;uniform vec2 R,SA,SB;uniform float t,seed;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){return n(p)*.55+n(p*2.1+7.3)*.28+n(p*4.3+3.1)*.17;}
vec2 cover(vec2 u,vec2 s){float r=R.x/R.y,q=s.x/s.y;vec2 k=r>q?vec2(1.,q/r):vec2(r/q,1.);return (u-.5)*k+.5;}
vec2 mir(vec2 u){return 1.-abs(mod(u,2.)-1.);}
void main(){
  float amp=sin(3.14159*t);amp*=amp;
  vec2 p=v*vec2(R.x/R.y,1.)*2.3+seed;
  vec2 q=vec2(fbm(p+t*.7),fbm(p+vec2(5.2,1.3)-t*.5));
  float a=fbm(p+q*2.6),b=fbm(p*vec2(1.5,.8)+q.yx*2.2+9.);
  vec2 d=(vec2(a,b)-.5)*amp;
  vec2 ua=v+d*vec2(.62,.85)*(.35+t),ub=v-d*vec2(.62,.85)*(1.35-t);
  float m=smoothstep(.0,1.,clamp((t-.5)*2.4+.5+(a-.5)*1.6*amp,0.,1.));
  vec3 c=mix(texture2D(A,mir(cover(ua,SA))).rgb,texture2D(B,mir(cover(ub,SB))).rgb,m);
  float e=.004;vec2 g=vec2(fbm(p+vec2(e,0.)+q*2.6)-a,fbm(p+vec2(0.,e)+q*2.6)-a)/e;
  c+=amp*.16*pow(clamp(dot(normalize(g+1e-5),vec2(.6,.8)),0.,1.),6.)*smoothstep(.4,2.,length(g));
  gl_FragColor=vec4(c,1.);}`;

export class Liquid {
  constructor(canvas, items) {
    const gl = (this.gl = canvas.getContext('webgl', { alpha: false, antialias: false }));
    if (!gl) throw new Error('no webgl');
    this.canvas = canvas;
    const shader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(['A', 'B', 'R', 'SA', 'SB', 't', 'seed'].map(k => [k, gl.getUniformLocation(p, k)]));
    gl.uniform1i(this.u.A, 0);
    gl.uniform1i(this.u.B, 1);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    this.tex = items.map(item => this.load(item));
    this.dirty = true;
  }

  load(item) {
    const gl = this.gl;
    const o = { t: gl.createTexture(), size: [1, 1], video: null };
    gl.bindTexture(gl.TEXTURE_2D, o.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([11, 13, 42, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    if (item.video) {
      const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: item.video });
      v.onloadeddata = () => {
        o.video = v;
        o.size = [v.videoWidth, v.videoHeight];
      };
    } else {
      const img = new Image();
      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, o.t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        o.size = [img.naturalWidth, img.naturalHeight];
        this.dirty = true;
      };
      img.src = item.image;
    }
    return o;
  }

  resize() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    this.canvas.width = this.canvas.clientWidth * d;
    this.canvas.height = this.canvas.clientHeight * d;
    this.dirty = true;
  }

  // x runs 0 to items-1; the fraction is how far one has melted into the next
  draw(x) {
    const i = Math.min(Math.floor(x), this.tex.length - 1);
    const a = this.tex[i];
    const b = this.tex[Math.min(i + 1, this.tex.length - 1)];
    if (!this.dirty && x === this.last && !a.video && !b.video) return;
    this.last = x;
    this.dirty = false;
    const { gl, u } = this;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    [a, b].forEach((o, n) => {
      gl.activeTexture(gl.TEXTURE0 + n);
      gl.bindTexture(gl.TEXTURE_2D, o.t);
      if (o.video) {
        if (o.video.paused) o.video.play().catch(() => {});
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.video);
      }
    });
    gl.uniform2f(u.R, this.canvas.width, this.canvas.height);
    gl.uniform2f(u.SA, ...a.size);
    gl.uniform2f(u.SB, ...b.size);
    gl.uniform1f(u.t, x - i);
    gl.uniform1f(u.seed, i * 3.7);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
