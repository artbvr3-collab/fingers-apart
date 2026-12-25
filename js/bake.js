/* Traces the light of a site once for as long as the page is open, in small pieces, on the graphics card: soft shadows of
   every lamp (from maps drawn from 16 points of it), the light that comes straight, three bounces between walls, floors and
   machines, a fine last one, and the light at points in the air for everything that moves. The result is a sheet with a place for
   every side of every box (core/site-trace.js); glsl-site.js reads it. `step(ms)` does about that much work.
   A worn lamp stutters, so its bounced light is kept apart (the fourth number) and follows it. */
import { TILES, MASK, DIRECT, GATHER, SMOOTH, POINTS, LAYER, ROW } from './glsl-bake.js';
import { FULL } from './glsl.js';
import { MANY } from './glsl-site.js';
import { point } from './core/site-trace.js';
import { tone } from './plant.js';
import { lampView } from './gl.js';
import { clamp } from './core/util.js';

const BOUNCES = [16, 16], PASSES = 4, RAYS = 32, AIR = 96, PIECE = 32, MAPS = 768, PARTS = 4;   // rays per square for the first bounces, the last one in passes; rays per point in the air; squares along a tile; the shadow maps of a lamp come in PARTS times four
const GUESS = { shade: 2.3, direct: 2e-4, trace: 2e-5 };   // milliseconds per piece of work before anything was measured: an M5
/* the points in the air: closer than the cells, never in the middle of a wall */
export const airy = ({ x, y, z, size: [a, b, c], n }) => ({ n: [n[0] * 2, n[1] * 3, n[2] * 2], step: [a / 2, b / 3, c / 2], zero: [x + a / 4, y + b / 6, z + c / 4] });
/* 16 points of a lamp, as a set of four times four that each cover it */
const spread = (l, i) => { const u = (i * .7548777 + .37) % 1, v = (i * .5698403 + .11) % 1, a = u * 6.28319, r = l.size * Math.sqrt(v); return l.kind === 'tube' ? [Math.cos(a) * l.size, 0, (((i * .618034 + .5) % 1) * 2 - 1) * l.half[2]] : [Math.cos(a) * r, 0, Math.sin(a) * r]; };

export class Bake {
  constructor(works, light) {
    this.works = works; this.airy = works.points; this.r = works.r; const gl = this.gl = works.gl; this.light = light; this.done = false; this.speed = { ...GUESS }; this.spent = 0; this.held = []; this.async = gl.getExtension('KHR_parallel_shader_compile');
    this.programs = this.r.tracing ??= Object.fromEntries(Object.entries({ mask: [TILES, MASK], direct: [TILES, DIRECT], gather: [TILES, GATHER], smooth: [TILES, SMOOTH], points: [FULL, POINTS], layer: [FULL, LAYER] }).map(([k, [v, f]]) => { const p = gl.createProgram(), s = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); return [k, { p, s, u: null }]; }));
    this.fb = gl.createFramebuffer(); this.empty = gl.createVertexArray(); this.jobs = this.plan();
  }
  /* have the shaders been made? The browser does it on the side */
  compiled() {
    const { gl } = this; if (this.ready) return true; const all = Object.values(this.programs); if (this.async && !all.every(q => gl.getProgramParameter(q.p, this.async.COMPLETION_STATUS_KHR))) return false;
    for (const q of all) { if (q.u) continue; if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) { if (gl.isContextLost()) return false; throw new Error(q.s.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(q.p)); } q.u = {}; for (let i = 0; i < gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i++) { const name = gl.getActiveUniform(q.p, i).name.replace('[0]', ''); q.u[name] = gl.getUniformLocation(q.p, name); } const b = gl.getUniformBlockIndex(q.p, 'Lamps'); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(q.p, b, 1); }
    return this.ready = true;
  }
  flat(w, h, f, a, b, data = null, filter = this.gl.NEAREST) { const { gl } = this, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, a, b, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  solid([w, h, d]) { const { gl } = this, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, t); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA16F, w, h, d); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v); return t; }
  /* everything the shaders read, and the list of what is to be done: { kind, n, cost of the i-th piece, run(from, count) } */
  plan() {
    const { gl, works: { survey: S, level } } = this, { sheet, boxes, tree } = S, W = sheet.w, H = sheet.h, half = [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], wide = [gl.RGBA32F, gl.RGBA, gl.FLOAT]; this.size = [W, H];
    this.tree = this.flat(tree.n * 2, 8, ...wide, tree.data); this.nodes = tree.n;
    const sides = new Float32Array(ROW * Math.ceil(boxes.length * 18 / ROW) * 4); boxes.forEach((b, i) => { for (let s = 0; s < 6; s++) { const o = (i * 6 + s) * 12, c = sheet.of.get(i * 6 + s); if (b.emit) sides.set(b.emit, o + 8); if (!c) continue; const kx = c.w / (c.u1 - c.u0), ky = c.h / (c.v1 - c.v0), [x, y, z] = point(b, s, (c.u0 + c.u1) / 2, (c.v0 + c.v1) / 2, .3); sides.set([c.x - c.u0 * kx, c.y - c.v0 * ky, kx, ky, ...tone(level, b, s, { x, y, z }), 1], o); } }); this.sides = this.flat(ROW, sides.length / ROW / 4, ...wide, sides);
    /* what glows: the middle of its outer side and which way it looks, half its size and its area, its light */
    const fires = boxes.flatMap(b => { if (!b.emit) return []; const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1], d = hi.map((v, i) => v - lo[i]), a = d.indexOf(Math.min(...d)), mid = lo.map((v, i) => (v + hi[i]) / 2), s = +(mid[a] > [(b.of.x0 + b.of.x1) / 2, (b.of.y0 + b.of.y1) / 2, (b.of.z0 + b.of.z1) / 2][a]); mid[a] = s ? hi[a] : lo[a]; return [...mid, a * 2 + s, ...d.map((v, i) => i === a ? 0 : v / 2), d.reduce((m, v, i) => i === a ? m : m * v, 1), ...b.emit, 0]; }); this.fireN = fires.length / 12; this.fires = this.flat(3, this.fireN, ...wide, new Float32Array(fires));
    const tiles = [], info = []; for (const c of sheet.all) { const b = boxes[c.box], plane = point(b, c.side, 0, 0)[c.side >> 1]; for (let y = 0; y < c.h; y += PIECE) for (let x = 0; x < c.w; x += PIECE) { const x1 = Math.min(c.w, x + PIECE), y1 = Math.min(c.h, y + PIECE), r = [c.x + (x ? x : -1), c.y + (y ? y : -1), c.x + (x1 < c.w ? x1 : x1 + 1), c.y + (y1 < c.h ? y1 : y1 + 1)], du = (c.u1 - c.u0) / c.w, dv = (c.v1 - c.v0) / c.h; tiles.push(...r, c.x, c.y, du, dv, c.u0, c.v0, plane, c.side, c.u1, c.v1, 0, 0); const p = point(b, c.side, c.u0 + x * du, c.v0 + y * dv), q = point(b, c.side, c.u0 + x1 * du, c.v0 + y1 * dv); info.push({ area: (r[2] - r[0]) * (r[3] - r[1]), lo: p.map((v, k) => Math.min(v, q[k])), hi: p.map((v, k) => Math.max(v, q[k])), side: c.side }); } }
    this.tiles = this.flat(4, info.length, ...wide, new Float32Array(tiles)); this.info = info; const table = new Float32Array(MANY * 12); level.lamps.forEach((l, i) => table.set([l.x, l.y - .06, l.z, l.reach, 0, 0, 1, +!!l.worn, ...l.colour.map(v => l.dead ? 0 : v * l.power), 0], i * 12)); this.ubo = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferData(gl.UNIFORM_BUFFER, table, gl.STATIC_DRAW);
    const sheetOf = () => this.flat(W, H, ...half, null, gl.LINEAR); this.masks = [0, 1].map(() => this.flat(W * 2, H * 2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR)); this.straight = sheetOf(); this.back = [sheetOf(), sheetOf()]; this.raw = sheetOf(); this.sheet = sheetOf(); this.all = sheetOf(); this.points = [0, 1, 2].map(() => this.solid(this.airy.n)); this.maps = this.r.depths(MAPS, 4, gl.DEPTH_COMPONENT16); gl.disable(gl.BLEND);
    for (const t of [...this.masks, this.straight, ...this.back, this.raw, this.sheet, this.all]) { this.onto(t); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const live = level.lamps.flatMap((l, i) => l.dead ? [] : Array.from({ length: PARTS }, (_, k) => [i, k])), all = info.length, sum = [0]; for (const q of info) sum.push(sum.at(-1) + q.area); const over = rays => i => info[i].area * rays;
    return [
      { kind: 'shade', n: live.length, cost: () => 1, run: (a, n) => { for (let i = a; i < a + n; i++) this.shade(...live[i]); } },
      { kind: 'direct', n: all, cost: over(1), run: (a, n) => this.direct(a, n) },
      ...BOUNCES.map((rays, k) => ({ kind: 'trace', n: all, cost: over(rays), run: (a, n) => this.gather(this.back[k & 1], this.back[1 - (k & 1)], a, n, k * 97, rays) })),
      ...Array.from({ length: PASSES }, (_, k) => ({ kind: 'trace', n: all, cost: over(RAYS), run: (a, n) => this.gather(this.raw, this.back[BOUNCES.length - 1 & 1], a, n, k * RAYS, RAYS, 1 / (k + 1)) })),
      { kind: 'direct', n: all, cost: over(3), run: (a, n) => this.smooth(this.sheet, a, n) },
      { kind: 'direct', n: all, cost: over(3), run: (a, n) => this.smooth(this.all, a, n) },
      { kind: 'trace', n: this.airy.n[2], cost: () => this.airy.n[0] * this.airy.n[1] * AIR, run: (a, n) => this.air(a, n) },
    ];
  }
  /* milliseconds that are left, by what is known so far */
  get left() { if (this.done) return 0; if (!this.compiled()) return Infinity; let t = 0; for (const j of this.jobs) { const k = this.speed[j.kind]; for (let i = j.at || 0; i < j.n; i++) t += j.cost(i) * k; } return t; }
  onto(tex) { const { gl } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0]); this.last = tex; }
  use(name, scale) {
    const { gl, r } = this, { p, u } = this.programs[name], B = (i, t, x, l) => l && r.bind(i, t, x, l); gl.useProgram(p); B(0, gl.TEXTURE_2D, this.tree, u.uTree); B(1, gl.TEXTURE_2D, this.sides, u.uSides); B(2, gl.TEXTURE_2D, this.tiles, u.uTiles); B(3, gl.TEXTURE_3D, this.works.cells, u.uCells); if (u.uCell) gl.uniform4fv(u.uCell, this.works.cellAt); if (u.uMoonK) gl.uniform2fv(u.uMoonK, this.works.moonK); B(4, gl.TEXTURE_2D, this.straight, u.uStraight);
    B(6, gl.TEXTURE_2D, this.fires, u.uFires); gl.uniform1i(u.uFireN, this.fireN); gl.uniform1i(u.uNodes, this.nodes); gl.uniform3fv(u.uSky, this.light.sky); gl.uniform3fv(u.uFill, this.light.fill); gl.bindBufferBase(gl.UNIFORM_BUFFER, 1, this.ubo); if (scale) { gl.uniform1f(u.uScale, scale); gl.uniform2fv(u.uSize, this.size); gl.viewport(0, 0, this.size[0] * scale, this.size[1] * scale); } gl.bindVertexArray(this.empty); return u;
  }
  put(u, from, n) { const { gl } = this; gl.uniform1i(u.uFrom, from); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
  /* a quarter of the soft shadow of a lamp */
  shade(id, part) {
    const { gl, r, works: w } = this, l = w.level.lamps[id], c = w.survey.cells.channel[id], from = Array.from({ length: 4 }, (_, k) => spread(l, part * 4 + k)), none = { n: 0 }; gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    from.forEach((o, k) => { const at = [l.x + o[0], l.y - .06, l.z + o[2]]; w.into(this.maps, k); r.draw(r.dark, lampView(at), [w.house], none, 'coarse', { at, reach: l.reach }); }); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.colorMask(...[0, 1, 2, 3].map(k => k === (c & 3)));
    this.onto(this.masks[c >> 2]); const u = this.use('mask', 2); r.bind(5, gl.TEXTURE_2D_ARRAY, this.maps.tex, u.uMaps); gl.uniform1i(u.uId, id); gl.uniform1i(u.uCh, c); gl.uniform3fv(u.uOff, from.flat()); gl.uniform1f(u.uPart, 1 / PARTS); const p = [l.x, l.y, l.z], near = q => { const a = q.side >> 1; if (q.side & 1 ? p[a] < q.lo[a] : p[a] > q.hi[a]) return false; let d = 0; for (let k = 0; k < 3; k++) d += Math.max(0, q.lo[k] - p[k], p[k] - q.hi[k]) ** 2; return d < l.reach ** 2; };
    let a = -1; for (let i = 0; i <= this.info.length; i++) { const ok = i < this.info.length && near(this.info[i]); if (ok && a < 0) a = i; if (!ok && a >= 0) { this.put(u, a, i - a); a = -1; } } gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); r.bind(5, gl.TEXTURE_2D_ARRAY, null);
  }
  direct(a, n) { const { gl, r, works: w } = this; this.onto(this.straight); const u = this.use('direct', 1); r.bind(4, gl.TEXTURE_2D, null); this.masks.forEach((t, i) => r.bind(5 + i, gl.TEXTURE_2D, t, u['uMask' + i])); r.bind(7, gl.TEXTURE_2D, w.moon.tex, u.uMoon); gl.uniformMatrix4fv(u.uMoonM, false, w.moonM); gl.uniform3fv(u.uSun, this.light.sun); gl.uniform3fv(u.uSunC, this.light.sunny); this.put(u, a, n); }
  gather(to, back, a, n, first, rays, mix = 1) { const { gl, r } = this; this.onto(to); const u = this.use('gather', 1); r.bind(5, gl.TEXTURE_2D, back, u.uB); gl.uniform1i(u.uFirst, first); gl.uniform1i(u.uRays, rays); if (mix < 1) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, mix); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } this.put(u, a, n); gl.disable(gl.BLEND); }
  smooth(to, a, n) { const { gl, r } = this; this.onto(to); const u = this.use('smooth', 1); r.bind(5, gl.TEXTURE_2D, this.raw, u.uRaw); gl.uniform1i(u.uWhole, +(to === this.all)); this.put(u, a, n); }
  layer(texs, z) { const { gl } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); texs.forEach((t, i) => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, t, 0, z)); gl.drawBuffers([0, 1, 2].map(i => gl.COLOR_ATTACHMENT0 + i)); gl.viewport(0, 0, this.airy.n[0], this.airy.n[1]); }
  air(a, n) { const { gl, r } = this; for (let z = a; z < a + n; z++) { this.layer(this.points, z); const u = this.use('points'); r.bind(5, gl.TEXTURE_2D, this.back[BOUNCES.length - 1 & 1], u.uB); gl.uniform3fv(u.uZero, this.airy.zero); gl.uniform3fv(u.uStep, this.airy.step); gl.uniform1f(u.uLayer, z); gl.uniform1i(u.uRays, AIR); gl.uniform1i(u.uOpen, +!!this.works.level.plan.air); gl.drawArrays(gl.TRIANGLES, 0, 3); } this.unlayer(); this.last = null; this.seen = a; }
  unlayer() { const { gl } = this; for (const i of [1, 2]) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, null, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0]); }
  /* lays points over others: `box` tells where the first, rough ones lie; `mix`: how much of the new ones */
  over(to, from, mix, box) { const { gl, r } = this; for (let z = 0; z < this.airy.n[2]; z++) { this.layer(to, z); const u = this.use('layer'); from.forEach((t, i) => r.bind(4 + i, gl.TEXTURE_3D, t, u[['uA', 'uBB', 'uC'][i]])); gl.uniform1i(u.uSame, box ? 0 : 1); if (box) { gl.uniform4fv(u.uBox, box); gl.uniform3fv(u.uZero, this.airy.zero); gl.uniform3fv(u.uStep, this.airy.step); } gl.uniform1f(u.uLayer, z); if (mix < 1) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, mix); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); } this.unlayer(); this.leave(); }
  /* waits for the card: how long did that take? */
  wait() { const { gl } = this; if (this.seen !== undefined && !this.last) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.points[0], 0, this.seen); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, this.pixel ??= new Float32Array(4)); return; } if (!this.last) return; this.onto(this.last); this.masks.includes(this.last) ? gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this.bytes ??= new Uint8Array(4)) : gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, this.pixel ??= new Float32Array(4)); }   // it only waits for what was drawn into the very picture that is read
  leave() { const { gl, r } = this; for (let i = 0; i < 8; i++) { r.bind(i, gl.TEXTURE_2D, null); r.bind(i, gl.TEXTURE_3D, null); } gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null); }
  /* about `ms` of work. `watch`: wait for the card and learn how quick it is (the first piece of a kind is slow, the card still makes
     its program: so one piece never changes much); without it the work is only handed over, by what is known */
  step(ms, watch) {
    if (this.done || !this.compiled()) return; const { gl } = this; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); let left = ms;
    while (left > 0 && this.jobs.length) {
      const j = this.jobs[0], from = j.at || 0, known = this.speed[j.kind]; let n = 0, cost = 0; while (from + n < j.n && (!n || (cost + j.cost(from + n)) * known <= left)) cost += j.cost(from + n++); const guess = cost * known, t = performance.now();
      j.run(from, n); if (watch) { this.wait(); const took = performance.now() - t; if (guess > ms * .6) this.speed[j.kind] = clamp(known * clamp(took / guess, .7, 1.5), GUESS[j.kind] / 8, GUESS[j.kind] * 8); this.spent += took; left -= Math.max(took, guess); } else { this.spent += guess; left -= guess; } j.at = from + n; if (j.at >= j.n) this.jobs.shift();
    }
    this.leave(); if (!this.jobs.length) this.finish();
  }
  finish() { const { gl } = this; this.done = true; for (const t of [this.straight, ...this.back, this.raw, this.tiles, this.fires]) gl.deleteTexture(t); gl.deleteTexture(this.maps.tex); for (const f of this.maps.fbs) gl.deleteFramebuffer(f); }
}
