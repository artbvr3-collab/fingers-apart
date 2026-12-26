/* Plain WebGL2 renderer: static meshes, solids placed by a matrix, capsules between two points drawn all at once,
   see-through things, one sun and up to LAMPS lamps with shadow maps, bounced light from a grid, a sky, and the
   passes over the finished picture. The shaders are in glsl.js. It knows nothing about the game. */
import { VERT, FRAG, frag, SHADOW, FULL, SKYF, THIN, OPEN, AIR, SOFT, DOWN, UP, LAST, LAMPS, FLASHES } from './glsl.js';
import * as folk from './glsl-people.js';
import { People } from './people.js';
import { SIZE } from './core/smoke.js';
export { LAMPS, FLASHES };

export const STRIDE = 10;
const id4 = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export function mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
function invert(m) { const o = new Float64Array(16), a = Array.from({ length: 4 }, (_, r) => [m[r], m[4 + r], m[8 + r], m[12 + r], +(r === 0), +(r === 1), +(r === 2), +(r === 3)]); for (let i = 0; i < 4; i++) { let p = i; for (let r = i; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; for (let c = 0; c < 8; c++) a[i][c] /= d; for (let r = 0; r < 4; r++) if (r !== i) { const f = a[r][i]; for (let c = 0; c < 8; c++) a[r][c] -= f * a[i][c]; } } for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][4 + c]; return new Float32Array(o); }
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(k => k / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function lookAlong(e, f, up = [0, 1, 0]) { const z = norm(f.map(k => -k)), x = norm(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); }
export function perspective(fovY, aspect, n, f) { const t = 1 / Math.tan(fovY / 2); return new Float32Array([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); }
const MAP = 2048, HALF = 21, LMAP = 1024, MIPS = 5, SAMPLES = 4;
/* the light of the open pool; indoors the scene brings its own */
export const DAY = { sun: norm([.54, .62, .42]), sunny: [2.25, 1.82, 1.26] };

const INST = 16; export const LENS = perspective(148 * Math.PI / 180, 1, .12, 26);
/* what a lamp under the ceiling sees when it looks down */
export const lampView = p => mul(LENS, lookAlong(p, [0, -1, 0], [0, 0, 1]));

/* a part { x0, x1, y0, y1, z0, z1 } (only z in the rooms) and a lamp; a part and the view: is any of its corners on the right side of every edge? */
const lit = (q, { at: [x, y, z], reach: r }) => q.z0 < z + r && q.z1 > z - r && (q.x0 === undefined || q.x0 < x + r && q.x1 > x - r && q.y0 < y);
function ahead(q, M) { let out = 31; for (let i = 0; i < 8; i++) { const x = i & 1 ? q.x1 : q.x0, y = i & 2 ? q.y1 : q.y0, z = i & 4 ? q.z1 : q.z0, a = M[0] * x + M[4] * y + M[8] * z + M[12], b = M[1] * x + M[5] * y + M[9] * z + M[13], w = M[3] * x + M[7] * y + M[11] * z + M[15]; out &= (a < -w) | (a > w) << 1 | (b < -w) << 2 | (b > w) << 3 | (w < 0) << 4; if (!out) return true; } return false; }

/* the rectangle of the picture in which smoke and blasts lie, 0 to 1, or null: none of them is before the camera */
function spread({ clouds, puffs }, M, eye) {
  let x0 = 1, y0 = 1, x1 = -1, y1 = -1; for (const [lo, hi] of [...clouds.map(c => [c.from, c.from.map((v, i) => v + SIZE[i])]), ...puffs.map(q => [q.at.map(v => v - q.r), q.at.map(v => v + q.r)])]) {
    if (lo.every((v, i) => eye[i] > v - .2 && eye[i] < hi[i] + .2)) return [0, 0, 1, 1]; let behind = 0, a = [1, 1, -1, -1]; for (let i = 0; i < 8; i++) { const p = [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]], w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; if (w < .1) { behind++; continue; } const x = (M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w, y = (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w; a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; }
    if (behind === 8) continue; if (behind) a = [-1, -1, 1, 1]; x0 = Math.min(x0, a[0]); y0 = Math.min(y0, a[1]); x1 = Math.max(x1, a[2]); y1 = Math.max(y1, a[3]);
  }
  const q = [x0, y0, x1, y1].map(v => Math.max(0, Math.min(1, v * .5 + .5))); return q[2] - q[0] > .001 && q[3] - q[1] > .001 ? q : null;
}

export class Renderer {
  constructor(canvas, text) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance', desynchronized: false }); if (!gl) throw new Error('no webgl2');
    this.canvas = canvas; const hdr = this.hdr = gl.getExtension('EXT_color_buffer_float') ? [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT] : [gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE]; this.samples = hdr[0] === gl.RGB8 ? 0 : Math.min(SAMPLES, gl.getParameter(gl.MAX_SAMPLES));
    this.main = this.program(VERT, FRAG); this.dark = this.program(VERT, SHADOW); this.folk = this.program(folk.VERT, frag(folk.BODY, folk.NOISE)); this.people = new People(this); for (const [k, f] of Object.entries({ sky: SKYF, thin: THIN, open: OPEN, air: AIR, soft: SOFT, down: DOWN, up: UP, last: LAST })) this[k] = this.program(FULL, f); this.empty = gl.createVertexArray();
    /* shadow maps: one of the sun, one layer per lamp */
    const compare = t => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(t, k, v); }, depthOnly = attach => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); attach(); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return f; };
    this.sunMap = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sunMap); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAP, MAP); compare(gl.TEXTURE_2D); this.sunFb = depthOnly(() => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sunMap, 0));
    this.lampMap = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.lampMap); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT24, LMAP, LMAP, LAMPS); compare(gl.TEXTURE_2D_ARRAY); this.lampFb = Array.from({ length: LAMPS }, (_, i) => depthOnly(() => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, this.lampMap, 0, i))); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.text = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.text); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, text); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.setGrid([2, 2, 2], [0, 1, 2].map(() => new Float32Array(32))); this.lots = [0, 1, 2, 3].map(() => this.lot()); this.targets = []; this.wh = '';
  }
  /* shadow maps of one size: `layers` of them in one texture, 0 for a plain one; { tex, fbs, size } */
  depths(size, layers, kind) {
    const gl = this.gl, T = layers ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, tex = gl.createTexture(); gl.bindTexture(T, tex); layers ? gl.texStorage3D(T, 1, kind, size, size, layers) : gl.texStorage2D(T, 1, kind, size, size); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(T, k, v);
    const fbs = Array.from({ length: layers || 1 }, (_, i) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); layers ? gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, tex, 0, i) : gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, T, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return f; }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { tex, fbs, size };
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); } return { p, u };
  }
  mesh(data, live = false) {
    const gl = this.gl, vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), live ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); this.layout(); gl.bindVertexArray(null); return { vao, buf, n: data.length / STRIDE };
  }
  layout() { const gl = this.gl; [[3, 0], [3, 3], [3, 6], [1, 9]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, at * 4); }); }
  /* three more numbers per corner of a mesh, at place 8: where it lies on the sheet of traced light */
  extra(mesh, data) { const gl = this.gl, buf = gl.createBuffer(); gl.bindVertexArray(mesh.vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(8); gl.vertexAttribPointer(8, 3, gl.FLOAT, false, 12, 0); gl.bindVertexArray(null); }
  update(mesh, data) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); mesh.n = data.length / STRIDE; }
  /* the meshes of a capsule: a fine one for the picture, a coarse one for shadows */
  capsules(fine, coarse) { const gl = this.gl; for (const l of this.lots) for (const [k, m] of [['fine', fine], ['coarse', coarse]]) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); this.layout(); gl.bindBuffer(gl.ARRAY_BUFFER, l.buf); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, INST * 4, i * 16); gl.vertexAttribDivisor(4 + i, 1); } l[k] = { vao, n: m.n }; } gl.bindVertexArray(null); }
  lot() { return { buf: this.gl.createBuffer(), data: new Float32Array(INST * 256), n: 0 }; }
  fill(l, items) {
    const gl = this.gl; if (l.data.length < items.length * INST) l.data = new Float32Array(items.length * 2 * INST); const d = l.data; let k = 0; for (const i of items) { const t = i.tint, g = i.glow; d[k] = i.a[0]; d[k + 1] = i.a[1]; d[k + 2] = i.a[2]; d[k + 3] = i.r[0]; d[k + 4] = i.b[0]; d[k + 5] = i.b[1]; d[k + 6] = i.b[2]; d[k + 7] = i.r[1]; for (let j = 0; j < 3; j++) d[k + 8 + j] = t ? t[j] : 1; d[k + 11] = i.alpha ?? 1; for (let j = 0; j < 4; j++) d[k + 12 + j] = g ? g[j] : 0; k += INST; }
    l.n = items.length; gl.bindBuffer(gl.ARRAY_BUFFER, l.buf); gl.bufferData(gl.ARRAY_BUFFER, d.subarray(0, k), gl.DYNAMIC_DRAW);
  }
  setGrid(n, sheets) { const gl = this.gl; this.grid ??= [0, 1, 2].map(() => gl.createTexture()); this.grid.forEach((t, i) => { gl.bindTexture(gl.TEXTURE_3D, t); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA16F, ...n, 0, gl.RGBA, gl.FLOAT, sheets[i]); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v); }); }
  /* new layers from..to of the grid */
  patchGrid(n, sheets, from, to) { const gl = this.gl, s = n[0] * n[1] * 4; this.grid.forEach((t, i) => { gl.bindTexture(gl.TEXTURE_3D, t); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, from, n[0], n[1], to - from + 1, gl.RGBA, gl.FLOAT, sheets[i].subarray(from * s, (to + 1) * s)); }); }
  /* the canvas, and how much of that the picture inside is drawn with. A new size of the canvas stops the game for some 50 ms, so
     the sharpness changes only the pictures inside; the last pass enlarges them */
  size(w, h, sharp = 1) { const whole = v => Math.max(8, Math.round(v)), c = this.canvas; this.inner = [whole(w * sharp), whole(h * sharp)]; w = whole(w); h = whole(h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
  /* the pictures the passes write into; made again when the size changes */
  room(w, h) {
    if (this.wh === `${w}x${h}`) return; this.wh = `${w}x${h}`; const gl = this.gl; for (const t of this.targets) { gl.deleteFramebuffer(t.fb); if (t.tex) gl.deleteTexture(t.tex); if (t.depth) gl.deleteTexture(t.depth); for (const b of t.bufs || []) gl.deleteRenderbuffer(b); } this.targets = [];
    const flat = this.flat = (w, h, [f, a, b], filter, depth) => { const tex = gl.createTexture(), fb = gl.createFramebuffer(), t = { tex, fb, w, h }; const set = q => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, q); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, q); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, a, b, null); set(filter); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); if (depth) { t.depth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t.depth); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); set(gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t.depth, 0); } this.targets.push(t); return t; }, part = k => [Math.max(1, Math.ceil(w / k)), Math.max(1, Math.ceil(h / k))];
    this.done = flat(w, h, this.hdr, gl.LINEAR, true); if (this.samples) { const fb = gl.createFramebuffer(), bufs = [gl.createRenderbuffer(), gl.createRenderbuffer()]; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); [[gl.COLOR_ATTACHMENT0, this.hdr[0]], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]].forEach(([at, f], i) => { gl.bindRenderbuffer(gl.RENDERBUFFER, bufs[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, bufs[i]); }); this.raw = { fb, bufs, w, h }; this.targets.push(this.raw); } else this.raw = this.done; this.half2 = this.fog2 = this.bare = this.puff = null;
    this.deep = this.samples ? flat(...part(2), [gl.R32F, gl.RED, gl.FLOAT], gl.NEAREST) : null; this.half = flat(...part(2), [gl.R8, gl.RED, gl.UNSIGNED_BYTE], gl.LINEAR); this.calm = flat(...part(2), this.samples ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], gl.LINEAR); this.fog = flat(...part(4), this.hdr, gl.LINEAR); this.glow = Array.from({ length: MIPS }, (_, i) => flat(...part(2 ** (i + 1)), this.hdr, gl.LINEAR));
  }
  bind(unit, kind, tex, loc) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, tex); if (loc) gl.uniform1i(loc, unit); }
  /* over: adds to what is there; otherwise the old picture is dropped, so the card need not fetch it */
  pass(prog, to, set, over = false) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null); if (!over) gl.invalidateFramebuffer(gl.FRAMEBUFFER, [to ? gl.COLOR_ATTACHMENT0 : gl.COLOR]); gl.viewport(0, 0, to ? to.w : this.canvas.width, to ? to.h : this.canvas.height); gl.useProgram(prog.p); set(prog.u); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  /* items: {mesh, m, size} solid | {a, b, r} capsule | {mesh, parts} static; plus tint, glow [r,g,b,k], alpha, noShadow.
     people: everybody in the picture (people.js); rough: the same as capsules { a, b, r, tint, glow, who }, for the mirrors.
     haze: smoke and blasts (gl-site.js). powder: fire and smoke of the big revolver (powder.js).
     light: { sun, sunny, lamps: [{ at, half, colour, reach }], fog, grid } indoors, DAY outside; flashes: [{ at, reach, colour }]; detail 0…3; bright: 1 is normal */
  frame({ eye, f, up, fovY, focus, items, people = [], rough = [], light = DAY, flashes = [], haze = null, powder = null, detail = 2, bright = 1, time = 0 }) {
    const gl = this.gl, [width, height] = this.inner || [this.canvas.width, this.canvas.height], inside = !!light.lamps, W = light.works, lamps = W ? [] : (light.lamps || []).slice(0, LAMPS), [near, end] = [.06, inside ? 120 : 260], P = perspective(fovY, width / height, near, end), VP = mul(P, lookAlong(eye, f, up)), inv = invert(VP); this.room(width, height);
    /* the shadow map follows the player in whole texels, or the edges would crawl */
    const L = lookAlong([0, 0, 0], light.sun.map(k => -k)), tx = 2 * HALF / MAP, c = [0, 1, 2].map(r => L[r] * focus[0] + L[4 + r] * focus[1] + L[8 + r] * focus[2]), lx = Math.round(c[0] / tx) * tx, ly = Math.round(c[1] / tx) * tx;
    const O = new Float32Array([1 / HALF, 0, 0, 0, 0, 1 / HALF, 0, 0, 0, 0, -1 / 40, 0, -lx / HALF, -ly / HALF, c[2] / 40, 1]), SM = mul(O, L), LM = lamps.map(l => lampView(l.at));
    const crowd = this.people, all = () => true, whole = q => (q.alpha ?? 1) >= 1, ghost = q => !whole(q) && q.alpha > .01; if (W) W.now = time; crowd.wind = [W?.look.wind?.cloth || 0, time % 3600]; crowd.take(people, eye);
    const solid = [], thin = [], casters = [], one = [], shadow = [], see = []; for (const i of items) { const clear = (i.alpha ?? 1) < 1; if (i.a) { (clear ? thin : one).push(i); if (!i.noShadow && !clear) shadow.push(i); } else { (clear ? see : solid).push(i); if (!i.noShadow && !clear && !(W && i === W.house)) casters.push(i); } } this.fill(this.lots[0], one); this.fill(this.lots[1], shadow); this.fill(this.lots[2], thin);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.depthMask(true); for (const [u, k] of [[0, gl.TEXTURE_2D], [2, gl.TEXTURE_2D_ARRAY]]) this.bind(u, k, null);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.useProgram(this.dark.p);
    if (W) W.shadows(casters, this.lots[1], crowd, light, flashes);
    else if (light.sunny[0] > 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.sunFb); gl.viewport(0, 0, MAP, MAP); gl.clear(gl.DEPTH_BUFFER_BIT); this.draw(this.dark, SM, casters, this.lots[1], 'coarse'); crowd.dark(SM, all, 'coarse'); }
    lamps.forEach((l, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, this.lampFb[i]); gl.viewport(0, 0, LMAP, LMAP); gl.clear(gl.DEPTH_BUFFER_BIT); this.draw(this.dark, LM[i], casters, this.lots[1], 'coarse', l); crowd.dark(LM[i], all, 'coarse', l); }); gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.raw.fb); gl.viewport(0, 0, width, height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    if (inside) { gl.colorMask(false, false, false, false); this.draw(this.dark, VP, solid, this.lots[0], 'fine'); gl.colorMask(true, true, true, true); }   // depth first: the light is dear, so every pixel gets it once. People have many corners and are drawn before everything else, so they do without it
    const lights = u => {
      if (W) { W.lights(u, light); return; }
      gl.uniform3fv(u.uSun, light.sun); gl.uniform3fv(u.uSunC, light.sunny); gl.uniform1i(u.uIn, +inside); gl.uniformMatrix4fv(u.uSM, false, SM); this.bind(0, gl.TEXTURE_2D, this.sunMap, u.uSh); this.bind(2, gl.TEXTURE_2D_ARRAY, this.lampMap, u.uLS); this.grid.forEach((t, i) => this.bind(3 + i, gl.TEXTURE_3D, t, u['uG' + i]));
      gl.uniform1i(u.uLN, lamps.length); if (lamps.length) { gl.uniform4fv(u.uLP, lamps.flatMap(l => [...l.at, l.reach])); if (u.uLA) gl.uniform3fv(u.uLA, lamps.flatMap(l => l.half)); gl.uniform3fv(u.uLC, lamps.flatMap(l => l.colour)); const M = new Float32Array(16 * lamps.length); LM.forEach((m, i) => M.set(m, i * 16)); gl.uniformMatrix4fv(u.uLM, false, M); } if (light.grid) { const g = light.grid; gl.uniform4fv(u.uGrid, [g.x, g.y, g.z, 0, ...g.size, 0]); }
    };
    const main = W ? W.main : this.main, fl = W ? [] : flashes.slice(0, FLASHES), ready = ({ p, u }) => { gl.useProgram(p); lights(u); gl.uniform3fv(u.uEye, eye); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uTaps, detail > 0 ? 9 : 4); this.bind(W ? 6 : 1, gl.TEXTURE_2D, this.text, u.uText); if (!W) gl.uniform1i(u.uFN, fl.length); if (fl.length) { gl.uniform4fv(u.uFP, fl.flatMap(q => [...q.at, q.reach])); gl.uniform4fv(u.uFC, fl.flatMap(q => [...q.colour, 0])); } };
    const folks = W ? W.folk : this.folk; if (people.length) { ready(folks); crowd.draw(folks, VP, whole, 'fine'); } ready(main); this.draw(main, VP, solid, this.lots[0], 'fine');
    const sky = W ? W.night : this.sky; gl.useProgram(sky.p); gl.uniform3fv(sky.u.uSun, light.sun); gl.uniformMatrix4fv(sky.u.uInv, false, inv); gl.uniform3fv(sky.u.uEye, eye); if (W) { gl.uniform1f(sky.u.uOut, W.outside); gl.uniform1f(sky.u.uTime, time); W.horizon(sky.u, fovY / height); } gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (thin.length || see.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); this.draw(main, VP, see, this.lots[2], 'fine'); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    const settle = bits => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.raw.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.done.fb); gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, bits, gl.NEAREST); }, split = this.raw !== this.done, faint = crowd.list.some(ghost);
    /* somebody the camera stands too close to: first only the depth, then the colour of what is nearest, or the inside would show
       through. The passes that follow get the depth of what is behind them */
    if (faint) { if (split) settle(gl.DEPTH_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, this.raw.fb); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.colorMask(false, false, false, false); crowd.dark(VP, ghost, 'fine'); gl.colorMask(true, true, true, true); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); ready(folks); crowd.draw(folks, VP, ghost, 'fine'); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); }
    if (split) { settle(faint ? gl.COLOR_BUFFER_BIT : gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }

    const tan = Math.tan(fovY / 2), proj = [tan * width / height, tan, (end + near) / (near - end), 2 * end * near / (near - end)], deep = (w, small = false) => { this.bind(6, gl.TEXTURE_2D, small && this.deep ? this.deep.tex : this.done.depth, w.uD); gl.uniform4fv(w.uProj, proj); };
    if (detail > 0) { if (this.deep) this.pass(this.thin, this.deep, w => this.bind(6, gl.TEXTURE_2D, this.done.depth, w.uD)); this.pass(this.open, this.half, w => deep(w, true)); if (inside) this.pass(W ? W.air : this.air, this.fog, w => { if (W) gl.uniform1f(w.uOut, W.outside); if (W) gl.uniform1f(w.uTime, time); lights(w); deep(w, true); gl.uniformMatrix4fv(w.uInv, false, inv); gl.uniform3fv(w.uEye, eye); gl.uniform1f(w.uFog, light.fog); gl.uniform1f(w.uSteps, [8, 8, 11, 20][detail]); }); if (W) { this.fog2 ??= this.flat(this.fog.w, this.fog.h, this.hdr, gl.LINEAR); this.pass(this.up, this.fog2, w => this.bind(7, gl.TEXTURE_2D, this.fog.tex, w.uT)); }   // the narrow beams of the factory show their grain
      this.pass(this.soft, this.calm, w => { this.bind(8, gl.TEXTURE_2D, this.half.tex, w.uAO); this.bind(9, gl.TEXTURE_2D, W ? this.fog2.tex : this.fog.tex, w.uAir); deep(w, true); gl.uniform1i(w.uIn, +inside); }); }
    const bare = () => { if (this.bare) return this.bare; const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.done.tex, 0); this.targets.push(this.bare = { fb, w: width, h: height }); return this.bare; };   // the picture without its depth, which the passes over it read
    if (W && light.mirrors) {
      if (!this.half2) { this.half2 = this.flat(...[width, height].map(v => Math.max(1, Math.ceil(v / 2))), [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], gl.NEAREST); }
      this.fill(this.lots[3], rough); W.mirror(this.half2, bare(), rough, this.lots[3], light, eye, (w, small) => { deep(w, small); if (w.uInv) { gl.uniformMatrix4fv(w.uInv, false, inv); gl.uniform3fv(w.uEye, eye); } });
    }
    const part = W && haze && this.samples && spread(haze, VP, eye); if (part) { this.puff ??= this.flat(Math.max(1, Math.ceil(width / 4)), Math.max(1, Math.ceil(height / 4)), [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], gl.NEAREST); W.smoke(haze, this.puff, bare(), detail > 0 ? this.calm : null, part, light, time, (w, small) => { deep(w, small && detail > 0); if (w.uInv) { gl.uniformMatrix4fv(w.uInv, false, inv); gl.uniform3fv(w.uEye, eye); } }); }
    if (W?.roofs) W.snowing(bare(), light, detail, time, 2 * tan / height, VP, w => { deep(w); gl.uniformMatrix4fv(w.uInv, false, inv); gl.uniform3fv(w.uEye, eye); });
    powder?.draw({ to: bare(), VP, f, inside, lights, deep: w => deep(w, detail > 0) });
    let from = this.done; this.glow.forEach((t, i) => { this.pass(this.down, t, w => { this.bind(7, gl.TEXTURE_2D, from.tex, w.uT); gl.uniform1f(w.uCut, i ? 0 : inside ? W ? .8 : 1.1 : 1.7); }); from = t; });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = MIPS - 1; i > 0; i--) this.pass(this.up, this.glow[i - 1], w => this.bind(7, gl.TEXTURE_2D, this.glow[i].tex, w.uT), true); gl.disable(gl.BLEND);
    this.pass(W ? W.last : this.last, null, w => { this.bind(7, gl.TEXTURE_2D, this.done.tex, w.uT); this.bind(8, gl.TEXTURE_2D, this.calm.tex, w.uSoft); this.bind(10, gl.TEXTURE_2D, this.glow[0].tex, w.uBloom); deep(w); gl.uniform1f(w.uFx, detail > 0 ? 1 : 0); gl.uniform1i(w.uIn, +inside); gl.uniform1f(w.uGlowK, inside ? W ? .10 : .085 : .04); gl.uniform1f(w.uBright, bright); gl.uniform1f(w.uGrain, (time * 60 % 64) * 5.588); if (W) W.tones(w); });
    for (let i = 6; i < 11; i++) this.bind(i, gl.TEXTURE_2D, null); if (W) for (let i = 0; i < 3; i++) this.bind(i, gl.TEXTURE_2D_ARRAY, null); gl.bindVertexArray(null); gl.depthMask(true);
  }
  /* `only`: a lamp, which needs just the parts within its reach; the picture needs those before the camera */
  draw({ p, u }, VP, items, lot, how, only) {
    const gl = this.gl; gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, VP);
    for (const i of items) {
      gl.uniform1i(u.uKind, i.m ? 1 : 0); if (i.m) { gl.uniformMatrix4fv(u.uM, false, i.m); if (u.uSize) gl.uniform3fv(u.uSize, i.size || [1, 1, 1]); }
      if (u.uTint) gl.uniform3fv(u.uTint, i.tint || [1, 1, 1]); if (u.uGlow) gl.uniform4fv(u.uGlow, i.glow || [0, 0, 0, 0]); if (u.uAlpha) gl.uniform1f(u.uAlpha, i.alpha ?? 1);
      gl.bindVertexArray(i.mesh.vao); if (i.parts) { for (const q of i.parts) if (only ? lit(q, only) : q.x0 === undefined || ahead(q, VP)) gl.drawArrays(gl.TRIANGLES, q.at, q.n); } else gl.drawArrays(gl.TRIANGLES, 0, i.mesh.n);
    }
    if (lot.n) { gl.uniform1i(u.uKind, 2); gl.bindVertexArray(lot[how].vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, lot[how].n, lot.n); }
  }
}
