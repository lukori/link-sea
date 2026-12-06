// The sea. Every card adds a soft bump of "land" to a small float texture (GPU, additive);
// the log of that sum is a distance to the nearest land that melts neighbours together. Everything else is painted from it.
import { P } from './params.js';

const REACH = 460, DOWN = 4, NS = 512;
// shared by the painting and by the trees
const COMMON = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uField, uNoise; uniform vec4 uView; /* world x,y of the top-left, world w,h */
uniform vec4 uFV; uniform float uT, uK, uShore, uRough;
vec4 nz(vec2 p, float s) { return textureLod(uNoise, p / s, 0.); }
vec2 warp(vec2 p) { vec4 a = nz(p, 900.), b = nz(p + 311., 330.); return p + uRough * ((a.xy - .5) * 2.6 + (b.xy - .5) * .9); }
vec4 land(vec2 p) {                       /* distance to the card, height over the waterline, island character, weight */
  vec2 w = warp(p); vec4 f = textureLod(uField, vec2(w.x - uFV.x, w.y - uFV.y) / uFV.zw, 0.);
  float fl = exp(-${REACH}. / uK), d = -uK * log(max(f.r, 0.) + fl);
  return vec4(d, uShore * (.86 + .5 * (nz(p + 77., 620.).z - .35)) - d, f.g / max(f.r, 1e-6), f.r); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
`;
const SPLAT_V = `#version 300 es
precision highp float; layout(location=0) in vec2 q; layout(location=1) in vec4 aBox; layout(location=2) in vec2 aX; uniform vec4 uFV; out vec2 vP; flat out vec4 vB; flat out vec2 vX;
void main() { vec2 h = aBox.zw + ${REACH}.; vP = q * h; vB = aBox; vX = aX; vec2 u = (aBox.xy + vP - uFV.xy) / uFV.zw; gl_Position = vec4(u * 2. - 1., 0., 1.); }`;
const SPLAT_F = `#version 300 es
precision highp float; in vec2 vP; flat in vec4 vB; flat in vec2 vX; uniform float uK; out vec4 o;
void main() { float r = 26.; vec2 q = abs(vP) - vB.zw + r; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r + vX.y;
  float w = max(0., exp(-max(d, -20.) / uK) - exp(-${REACH}. / uK)); o = vec4(w, w * vX.x, 0., 0.); }`;
const FULL_V = `#version 300 es
layout(location=0) in vec2 q; out vec2 vU; void main() { vU = q * vec2(.5, -.5) + .5; gl_Position = vec4(q, 0., 1.); }`;
const SEA_F = COMMON + `
in vec2 vU; out vec4 o; uniform float uPx, uFoam, uCau, uInk, uCloud, uPaper, uWave, uGlint;
float sat(float x) { return clamp(x, 0., 1.); }
float cells(vec2 p, float t) { vec2 i = floor(p), f = p - i; float a = 9., b = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), h = h22(i + g); h = .5 + .38 * sin(t + 6.283 * h); float d = length(g + h - f); if (d < a) { b = a; a = d; } else b = min(b, d); } return b - a; }
void main() {
  vec2 p = uView.xy + vU * uView.zw; vec4 L = land(p); float d = L.x, h = L.y, dep = -h;
  vec4 n1 = nz(p, 1500.), n2 = nz(p + vec2(uT * 3., uT * 1.3), 520.), n3 = nz(p, 170.), gr = nz(p, 96.);
  float blot = n1.x * .6 + n3.y * .4;                                        /* watercolour unevenness */
  /* water: bands of gouache that soften outwards */
  float z = dep + (n2.x - .5) * 46. + (n1.y - .5) * 60.;
  vec3 deep = vec3(.235, .575, .69), mid = vec3(.36, .72, .775), shal = vec3(.55, .84, .81), lag = vec3(.78, .93, .855);
  vec3 c = mix(lag, shal, smoothstep(0., 46., z)); c = mix(c, mid, smoothstep(40., 128., z)); c = mix(c, deep, smoothstep(112., 300., z));
  c *= .955 + .09 * blot; c = mix(c, c * vec3(.93, 1.0, 1.015), smoothstep(.5, .75, n2.y));
  /* caustics, only where the bottom is near */
  float shallow = 1. - smoothstep(14., 125., dep);
  if (shallow > .001 && h < 8.) { float ca = cells(p / 27. + (n2.xy - .5) * 1.6, uT * .7 * uWave); c += uCau * shallow * vec3(.13, .12, .09) * (1. - smoothstep(.0, .13, ca)) * smoothstep(.36, .62, n3.x * .5 + n2.z * .5); }
  /* swell: short ink strokes far from land */
  vec2 sc = vec2(150., 44.); vec2 sp = p + vec2(uT * 5. * uWave, 0.); float row = floor(sp.y / sc.y); sp.x += 83. * mod(row, 2.); vec2 si = floor(sp / sc), sf = (sp - si * sc); vec2 hr = h22(si);
  if (hr.x > .93) { vec2 ctr = vec2(48. + 54. * hr.y, 22. + 10. * (hr.x - .965)); vec2 e = (sf - ctr) / .6; float len = 16. + 18. * hr.y, life = .5 + .5 * sin(uT * .5 + hr.y * 40.);
    float y = e.y - 2.4 * sin(e.x * .17 + hr.x * 30. + uT * .9); float st = (1. - smoothstep(.55, .55 + 1.2 * max(uPx, .5) / .6, abs(y) - .35 * (1. - abs(e.x) / len))) * (1. - smoothstep(len * .7, len, abs(e.x))); c = mix(c, vec3(.90, .98, .97), st * life * .55 * uInk * smoothstep(90., 190., dep)); }
  /* sun glints: small crystal sparks that flash and go */
  for (int k = 0; k < 2; k++) { float gs = k == 0 ? 26. : 41.; vec2 gi = floor(p / gs), gh = h22(gi + 9. + float(k) * 31.); vec2 gf = p - (gi + .2 + .6 * gh) * gs;
    float tw = pow(max(0., sin(uT * (.7 + 1.3 * gh.x) + gh.y * 60.)), 10.) * step(1. - .55 * uGlint, gh.y);
    float sz = mix(.6, 1.47, fract(gh.x * 7.)) * max(.6, uPx * .8); vec2 a = abs(gf) / vec2(sz * 1.9, sz * .75);
    float dia = 1. - smoothstep(.55, 1., a.x + a.y); float ray = (1. - smoothstep(.0, max(.5, uPx), abs(gf.y))) * (1. - smoothstep(0., sz * 3.2, abs(gf.x))) * .5;
    c = mix(c, vec3(1., 1., .97), sat((dia + ray) * tw) * .95 * smoothstep(10., 60., dep)); }
  /* waves walk to the shore and fade on the sand */
  float edge = (n2.x - .5) * 12. + (n3.x - .5) * 9., tide = 4. * sin(uT * .55 * uWave + n1.x * 12.);
  float foam = 0.;
  for (int i = 0; i < 3; i++) { float ph = fract(uT * .055 * uWave + float(i) / 3. + n1.z * .9), at = mix(-92., 5., 1. - pow(1. - ph, 1.35)); float q = h - at - edge * (1.2 - .6 * ph); float th = mix(1.6, 4.4, ph);
    float crest = 1. - smoothstep(th * .4, th, abs(q)); float lace = smoothstep(.34, .6, n3.z * .65 + gr.x * .45 + .12 * ph); float back = smoothstep(-26., 0., q) * (1. - smoothstep(0., 2., q)) * .28 * smoothstep(.52, .7, gr.y * .5 + n3.x * .55);
    foam += (crest * mix(.5, 1., lace) * lace + back) * sin(3.1416 * pow(ph, .8)) * smoothstep(0., .25, ph); }
  /* land */
  float line = h + tide + edge * .35; float onland = smoothstep(-1., 1., line / max(uPx, .6));
  vec3 sand = mix(vec3(.965, .90, .755), vec3(.935, .845, .675), n1.y * .7 + n3.y * .3); sand *= .97 + .06 * gr.z; sand = mix(sand, sand * .93, smoothstep(.66, .72, gr.w) * .6);
  vec3 wet = vec3(.80, .735, .59); vec3 ld = mix(wet, sand, smoothstep(2., 17., h + edge * .5));
  float gl2 = h - 33. - 16. * (n3.x - .5) * 2. - 22. * (n1.x - .5) + (L.z - .5) * -26.;      /* where the meadow begins; differs from island to island */
  vec3 gA = vec3(.735, .79, .47), gB = vec3(.60, .71, .40); vec3 gr1 = mix(gA, gB, sat(n1.z * 1.1 - .1 + (n3.z - .5) * .5)); gr1 *= .96 + .08 * gr.x;
  vec2 tc = vec2(13., 9.), ti = floor(p / tc), th = h22(ti + 3.), tf = p - (ti + .25 + .5 * th) * tc; float tuft = (1. - smoothstep(.5, 1.2, abs(tf.x - tf.y * .28 * (th.x - .5) * 4.))) * (1. - smoothstep(2.2, 4.2, abs(tf.y))) * step(.52, th.y); gr1 = mix(gr1, gr1 * vec3(.80, .86, .78), tuft * .75);
  float mead = smoothstep(-5., 7., gl2); ld = mix(ld, gr1, mead); ld = mix(ld, ld * .93, (1. - smoothstep(1.5, 4., abs(gl2 + 2.))) * .5);
  /* the clearing: a trodden pale patch round the card */
  float cl = smoothstep(26., -4., d + (n3.x - .5) * 24.); ld = mix(ld, vec3(.975, .925, .79) * (.975 + .05 * gr.z), cl * .88);
  /* shade of the land on the water, then foam, then land */
  c = mix(c, c * vec3(.80, .89, .90), (1. - smoothstep(0., 13., -line)) * .4); foam *= 1. - smoothstep(5., 13., h);
  c = mix(c, ld, onland); c = mix(c, vec3(.995, 1., .985), sat(foam * uFoam) * .9);
  c = mix(c, vec3(1.), (1. - smoothstep(.7, 2.6, abs(line + .6))) * .75 * uFoam);
  /* cloud shadows and paper */
  float cs = smoothstep(.56, .74, nz(p - vec2(uT * 9., uT * 3.5), 2600.).x * .75 + nz(p - vec2(uT * 9., uT * 3.5), 800.).y * .25); c *= 1. - .13 * cs * uCloud;
  vec2 fp = gl_FragCoord.xy / 620.; float pg = textureLod(uNoise, fp, 0.).w - .5; c *= 1. + .05 * pg * uPaper; c += (h21(gl_FragCoord.xy) - .5) * .012 * uPaper;
  o = vec4(c, 1.); }`;
const TREE_V = COMMON + `
layout(location=0) in vec2 q; uniform vec2 uCell0; uniform int uCols; uniform float uG, uTrees, uFlow, uWind; uniform bool uShadow; out vec2 vQ; flat out vec4 vD; flat out float vPx; uniform float uScale;
void main() {
  vec2 cell = uCell0 + vec2(gl_InstanceID % uCols, gl_InstanceID / uCols); vec2 r = h22(cell * 1.7 + 5.), r2 = h22(cell * 2.3 + 71.); vec2 p = (cell + vec2(.1 + .8 * r.x, .3 + .4 * r.y)) * uG;
  vec4 L = land(p); float clump = nz(p, 420.).x; float want = smoothstep(.34, .62, clump + (L.z - .5) * .34) * .62 * uTrees; float room = smoothstep(17., 34., min(L.x, min(land(p - vec2(0., 24.)).x, land(p - vec2(0., 46.)).x) + 4.)), inl = smoothstep(26., 46., L.y);
  float kind = 0., s = 0., roll = r2.x;
  if (roll < want) { kind = r2.y < .52 + (L.z - .5) * .5 ? 0. : r2.y < .80 ? 1. : 2.; s = room * inl * (.72 + .55 * r.x); }
  else if (roll > 1. - .11 * uTrees) { kind = 3.; s = smoothstep(12., 22., L.x) * smoothstep(-14., 2., L.y) * (.6 + .7 * r.x * r.x); }   /* stones also in the shallows */
  else if (roll > .60 && roll < .60 + .22 * uFlow) { kind = 4.; s = smoothstep(16., 26., L.x) * smoothstep(38., 52., L.y) * .9; }
  if (s < .02) { gl_Position = vec4(9.); return; }
  vec2 sz = kind < .5 ? vec2(15., 56.) : kind < 1.5 ? vec2(36., 46.) : kind < 2.5 ? vec2(26., 22.) : kind < 3.5 ? vec2(24., 18.) : vec2(16., 12.); sz *= s;
  vec2 c; vec2 u = q * .5 + .5;                                   /* u.y: 0 = foot */
  if (uShadow) { if (kind > 3.5) { gl_Position = vec4(9.); return; } float up = u.y; c = p + vec2((u.x - .5) * sz.x * 1.1 + up * sz.y * .62, (u.x - .5) * sz.x * -.1 + up * sz.y * .30 + 1.); }
  else { float sway = sin(uT * 1.3 + p.x * .02 + p.y * .013) * .035 * uWind * step(kind, 1.5); c = p + vec2((u.x - .5) * sz.x + u.y * u.y * sz.y * sway, -u.y * sz.y + 2.); }
  vQ = vec2(q.x, u.y); vD = vec4(kind, r.y, r2.y, r.x); vPx = 2. / (sz.y * uScale);
  vec2 ndc = (c - uView.xy) / uView.zw; gl_Position = vec4(ndc.x * 2. - 1., 1. - ndc.y * 2., 0., 1.); }`;
const TREE_F = COMMON + `
in vec2 vQ; flat in vec4 vD; flat in float vPx; out vec4 o; uniform bool uShadow;
float ci(vec2 p, vec2 c, vec2 r) { return (length((p - c) / r) - 1.) * min(r.x, r.y); }
void main() {
  float k = vD.x, s = vD.y, a = 0.; vec2 p = vQ; float asp = 1.; vec3 c = vec3(0.); vec4 g = nz(p * 40. + s * 500., 128.);
  float aa = max(vPx, .03) * 1.2;
  if (k < .5) { float w = .86 * sqrt(clamp(p.y / .2, 0., 1.)) * pow(clamp(1. - (p.y - .04) / .96, 0., 1.), .62) + (g.x - .5) * .2 * smoothstep(.02, .1, p.y); float dd = abs(p.x) - w; a = 1. - smoothstep(-aa * 4., aa * 1.5, dd); a *= smoothstep(.0, .05, p.y);
    c = mix(vec3(.30, .44, .33), vec3(.41, .55, .36), s); float lt = p.x + .3 * (g.y - .5); c = mix(c * 1.28, c * .74, smoothstep(-.35, .45, lt)); c *= .93 + .16 * step(.52, g.z); }
  else if (k < 1.5) { vec2 m = vec2(p.x, p.y); float cr = min(ci(m, vec2(-.4, .64), vec2(.5, .2)), min(ci(m, vec2(.4, .66), vec2(.52, .2)), ci(m, vec2(0., .78), vec2(.6, .2)))) + (g.x - .5) * .07; float tr = abs(p.x + .05 - (p.y - .3) * .18) - .05; tr = max(tr, p.y - .66);
    float b1 = 1. - smoothstep(-aa, aa, cr), b2 = (1. - smoothstep(0., aa * 1.5, tr)) * smoothstep(0., .04, p.y); vec3 lf = mix(vec3(.44, .58, .34), vec3(.56, .66, .37), s); float sh = p.x * .35 - (p.y - .68) * 2.2 + (g.y - .5) * .55; lf = mix(lf * 1.16, lf * .70, smoothstep(-.12, .22, sh)); a = max(b1, b2); c = mix(vec3(.47, .37, .29), lf, b1); }
  else if (k < 2.5) { float cr = min(ci(p, vec2(-.4, .34), vec2(.55, .33)), min(ci(p, vec2(.42, .3), vec2(.52, .29)), ci(p, vec2(.02, .52), vec2(.55, .42)))) + (g.x - .5) * .09; a = 1. - smoothstep(-aa, aa, cr); c = mix(vec3(.50, .62, .36), vec3(.62, .68, .38), s); c = mix(c * 1.13, c * .74, smoothstep(-.25, .3, p.x * .4 - (p.y - .4) * 1.1 + (g.y - .5) * .5)); }
  else if (k < 3.5) { float ang = .5 * s - .25; vec2 m = p; float top = min(.5 + m.x * (.95 + s), .88 - m.x * (.28 + .3 * vD.z)); top = min(top, 1.75 - m.x * 1.8); float bot = .05 + .1 * abs(m.x); float dd = max(m.y - top, bot - m.y); dd = max(dd, abs(m.x) - .92); a = 1. - smoothstep(-aa, aa, dd); float face = m.x - (.02 + .3 * (vD.z - .5)) - (m.y - .5) * .45; c = mix(vec3(.84, .825, .78), vec3(.63, .625, .61), smoothstep(-.03, .03, face)); c = mix(c, c * .88, smoothstep(-.02, .02, (.34 - m.x * .12) - m.y)); c *= .97 + .06 * g.x; }
  else { for (int i = 0; i < 4; i++) { vec2 r = h22(vec2(float(i) + s * 90., vD.z * 70.)); vec2 ce = vec2(r.x * 1.5 - .75, .15 + r.y * .65); float dd = length((p - ce) * vec2(1., 1.5)) - .13; float b = 1. - smoothstep(-aa, aa, dd); vec3 fc = vD.z < .34 ? vec3(.93, .52, .60) : vD.z < .55 ? vec3(.88, .31, .25) : vD.z < .8 ? vec3(.98, .84, .36) : vec3(1., .99, .95); c = mix(c, fc, b); a = max(a, b); } }
  if (uShadow) { a *= .23 * (1. - .4 * p.y); o = vec4(vec3(.16, .25, .24) * a, a); return; }
  o = vec4(c * a, a); }`;

function prog(gl, v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; }
// four independent tiling noises, smooth to fine
function noise() {
  let sd = 11; const rnd = () => (sd = Math.imul(sd ^ sd >>> 15, 1 | sd), sd ^= sd + Math.imul(sd ^ sd >>> 7, 61 | sd), ((sd ^ sd >>> 14) >>> 0) / 4294967296), out = new Uint8Array(NS * NS * 4);
  [[5, 5], [5, 5], [5, 5], [48, 4]].forEach(([base, oct], ch) => { const a = new Float32Array(NS * NS); let amp = 1;
    for (let o = 0, n = base; o < oct; o++, n *= 2, amp *= .5) { const g = Float32Array.from({ length: n * n }, rnd); for (let y = 0; y < NS; y++) { const fy = y / NS * n, y0 = fy | 0, ty = fy - y0, v = ty * ty * (3 - 2 * ty), r0 = (y0 % n) * n, r1 = ((y0 + 1) % n) * n; for (let x = 0; x < NS; x++) { const fx = x / NS * n, x0 = fx | 0, tx = fx - x0, u = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % n, A = g[r0 + x0 % n], B = g[r0 + x1], C = g[r1 + x0 % n], D = g[r1 + x1]; a[y * NS + x] += amp * (A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v); } } }
    let lo = 1e9, hi = -1e9; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < a.length; i++) out[i * 4 + ch] = (a[i] - lo) / (hi - lo) * 255; });
  return out;
}
export class Sea {
  constructor(cv) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); this.cv = cv; if (!gl) throw new Error('webgl2'); if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('float');
    this.splat = prog(gl, SPLAT_V, SPLAT_F); this.sea = prog(gl, FULL_V, SEA_F); this.tree = prog(gl, TREE_V, TREE_F);
    const tex = (f, w) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, f); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, w); return t; };
    this.nt = tex(gl.LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, NS, NS, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.nd = noise());
    this.ft = tex(gl.LINEAR, gl.CLAMP_TO_EDGE); this.fb = gl.createFramebuffer(); this.fw = this.fh = 0;
    const qb = gl.createBuffer(); this.ib = gl.createBuffer(); this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.vao2 = gl.createVertexArray(); gl.bindVertexArray(this.vao2); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); for (const [i, n, o] of [[1, 4, 0], [2, 2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 24, o); gl.vertexAttribDivisor(i, 1); }
    this.buf = new Float32Array(0);
  }
  // cam: centre and zoom; lands: {x, y, hw, hh, tint, sink}
  // the shader's warp, in JS: land drawn at p is the land of warp(p); so the land of a box at b shows near the p with warp(p) = b
  nzAt(x, y, s) { const d = this.nd, u = x / s * NS - .5, v = y / s * NS - .5, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, at = (a, b, c) => d[(((b % NS + NS) % NS) * NS + ((a % NS + NS) % NS)) * 4 + c] / 255;
    return [0, 1].map(c => (at(i, j, c) * (1 - fu) + at(i + 1, j, c) * fu) * (1 - fv) + (at(i, j + 1, c) * (1 - fu) + at(i + 1, j + 1, c) * fu) * fv); }
  warpAt(x, y) { const a = this.nzAt(x, y, 900), b = this.nzAt(x + 311, y + 311, 330); return [x + P.rough * ((a[0] - .5) * 2.6 + (b[0] - .5) * .9), y + P.rough * ((a[1] - .5) * 2.6 + (b[1] - .5) * .9)]; }
  seen(bx, by) { let x = bx, y = by; for (let k = 0; k < 6; k++) { const w = this.warpAt(x, y); x += bx - w[0]; y += by - w[1]; } return [x, y]; }
  draw(cam, W, H, t, lands) {
    const gl = this.gl, cv = this.cv, dpr = Math.min(devicePixelRatio || 1, this.dpr || 1.5), w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const vw = W / cam.z, vh = H / cam.z, view = [cam.x - vw / 2, cam.y - vh / 2, vw, vh], M = 120, fv = [view[0] - M, view[1] - M, vw + 2 * M, vh + 2 * M], fw = Math.ceil(fv[2] * cam.z / DOWN), fh = Math.ceil(fv[3] * cam.z / DOWN);
    if (fw !== this.fw || fh !== this.fh) { this.fw = fw; this.fh = fh; gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, fw, fh, 0, gl.RGBA, gl.HALF_FLOAT, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ft, 0); }
    let n = 0; if (this.buf.length < lands.length * 6) this.buf = new Float32Array(lands.length * 12); for (const l of lands) { if (l.x + l.hw + REACH < fv[0] || l.x - l.hw - REACH > fv[0] + fv[2] || l.y + l.hh + REACH < fv[1] || l.y - l.hh - REACH > fv[1] + fv[3]) continue; this.buf.set([l.x, l.y, l.hw, l.hh, l.tint, l.sink], n++ * 6); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, fw, fh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(this.splat.p); gl.uniform4fv(this.splat.u.uFV, fv); gl.uniform1f(this.splat.u.uK, P.blend); gl.bindVertexArray(this.vao2); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferData(gl.ARRAY_BUFFER, this.buf.subarray(0, n * 6), gl.DYNAMIC_DRAW); if (n) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.nt); gl.activeTexture(gl.TEXTURE0);
    const com = g => { gl.useProgram(g.p); const u = g.u; gl.uniform1i(u.uField, 0); gl.uniform1i(u.uNoise, 1); gl.uniform4fv(u.uView, view); gl.uniform4fv(u.uFV, fv); gl.uniform1f(u.uT, t); gl.uniform1f(u.uK, P.blend); gl.uniform1f(u.uShore, P.shore); gl.uniform1f(u.uRough, P.rough); return u; };
    gl.disable(gl.BLEND); gl.bindVertexArray(this.vao); let u = com(this.sea); gl.uniform1f(u.uPx, 1 / (cam.z * dpr)); gl.uniform1f(u.uFoam, P.foam); gl.uniform1f(u.uCau, P.caustic); gl.uniform1f(u.uInk, P.ink); gl.uniform1f(u.uCloud, P.clouds); gl.uniform1f(u.uPaper, P.paper); gl.uniform1f(u.uWave, P.waves); gl.uniform1f(u.uGlint, P.glints); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const G = 23, x0 = Math.floor(view[0] / G) - 3, y0 = Math.floor(view[1] / G) - 2, cols = Math.ceil(vw / G) + 5, rows = Math.ceil(vh / G) + 6; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = com(this.tree); gl.uniform2f(u.uCell0, x0, y0); gl.uniform1i(u.uCols, cols); gl.uniform1f(u.uG, G); gl.uniform1f(u.uTrees, P.trees); gl.uniform1f(u.uFlow, P.flowers); gl.uniform1f(u.uWind, P.wind); gl.uniform1f(u.uScale, cam.z * dpr);
    for (const s of [1, 0]) { gl.uniform1i(u.uShadow, s); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, cols * rows); }
    this.stat = { lands: n, spots: cols * rows, w, h };
  }
}
