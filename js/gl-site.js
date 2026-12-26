/* What the renderer (gl.js) does differently in a site: shadows of the building drawn once per lamp, small maps for what
   moves, the flashlight and the shots, the lamps as one table, and the programs of glsl-site.js. The scene owns one of
   these per site and passes it along as `light.works`; the programs and what is drawn anew in every frame they share. */
import { VERT, FRAG, frag, NIGHT, AIR, LAST, MANY, SPOTS, AIRY, PEOPLE, LIMBS, SOLIDS, SHINES } from './glsl-site.js';
import { MIRROR, LAY } from './glsl-mirror.js';
import { FULL } from './glsl.js';
import { HAZE, OVER, PUFFS, GRAIN, grain } from './glsl-smoke.js';
import { SNOW, FLAKES, ROOFS } from './glsl-snow.js';
import { SIZE, W, H, CLOUD } from './core/smoke.js';
import * as folk from './glsl-people.js';
import { lookAlong, perspective, mul, lampView, LENS } from './gl.js';
import { airy } from './bake.js';
import { chosen } from './flares.js';
import { Stuffs, WIDE as ROUND } from './stuffs.js';

const STILL = 768, MOVE = 512, LIVE = 1024, MOONLIT = 2048, WIDE = 70, TORCH = perspective(80 * Math.PI / 180, 1, .1, 40), AROUND = 9;   // sizes of the shadow maps; what the flashlight sees; metres around the player in which people throw a shadow in the moonlight
const SHARED = ['main', 'folk', 'night', 'air', 'last', 'glass', 'lay', 'table', 'ubo', 'limbs', 'move', 'live', 'blank', 'haze', 'over', 'full', 'grain', 'slots', 'snow', 'flakes'];
const BYTES = new Uint8Array(W * W * H * 2);
export class Works {
  /* `other`: a site that is there already */
  constructor(r, other = null) {
    const gl = this.gl = r.gl; this.r = r; this.ready = 0; this.trace = this.field = null;   // the traced light: how much of it is shown, its sheet, its points in the air
    if (other) { for (const k of SHARED) this[k] = other[k]; return; }
    this.main = r.program(VERT, FRAG); this.folk = r.program(folk.VERT, frag(folk.BODY, folk.NOISE)); for (const [k, s] of Object.entries({ night: NIGHT, air: AIR, last: LAST, glass: MIRROR, lay: LAY, haze: HAZE, over: OVER, snow: SNOW })) this[k] = r.program(FULL, s); this.flakes = r.program(FLAKES.VERT, FLAKES.FRAG);
    this.table = new Float32Array(MANY * 12); this.ubo = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferData(gl.UNIFORM_BUFFER, this.table.byteLength, gl.DYNAMIC_DRAW); for (const p of [this.main, this.folk, this.air, this.glass, this.haze, this.flakes]) this.block(p);
    this.limbs = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.limbs); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 4, LIMBS); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);   // the people in a reflection
    this.move = r.depths(MOVE, r.lampFb.length, gl.DEPTH_COMPONENT16); this.live = r.depths(LIVE, SPOTS, gl.DEPTH_COMPONENT24);
    const cube = (kind, w, h, d, a, data, wrap) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texStorage3D(gl.TEXTURE_3D, 1, kind, w, h, d); if (data) gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, w, h, d, a, gl.UNSIGNED_BYTE, data); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, wrap); return t; }; this.full = cube(gl.RG8, W, W, H * CLOUD.most, gl.RG, null, gl.CLAMP_TO_EDGE); this.grain = cube(gl.RGBA8, GRAIN, GRAIN, GRAIN, gl.RGBA, grain(), gl.REPEAT); this.slots = [];
    this.blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  }
  /* the picture of smoke and blasts: haze: { clouds: [Cloud], puffs: [{ at, r, thick, hot }], me }. `set` as in mirror(); part: the
     smallest rectangle of the picture they lie in, [x0, y0, x1, y1] from 0 to 1 */
  smoke({ clouds, puffs, me }, small, over, calm, part, light, time, set) {
    const { gl, r } = this; this.slots ??= []; for (let i = 0; i < CLOUD.most; i++) if (!clouds.includes(this.slots[i]?.cloud)) this.slots[i] = null; for (const c of clouds) { let i = this.slots.findIndex(s => s?.cloud === c); if (i < 0) { i = this.slots.findIndex(s => !s); this.slots[i] = { cloud: c, version: -1 }; } const s = this.slots[i]; if (s.version !== c.version) { s.version = c.version; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_3D, this.full); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, i * H, W, W, H, gl.RG, gl.UNSIGNED_BYTE, c.bytes(BYTES)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); } }
    const n = clouds.length, S = clouds.flatMap(c => [...c.from, c.strength]), cut = (t, more) => { const a = [Math.floor(part[0] * t.w) - more, Math.floor(part[1] * t.h) - more], b = [Math.ceil(part[2] * t.w) + more, Math.ceil(part[3] * t.h) + more]; gl.scissor(Math.max(0, a[0]), Math.max(0, a[1]), Math.max(0, b[0] - Math.max(0, a[0])), Math.max(0, b[1] - Math.max(0, a[1]))); }, where = u => { gl.uniform1i(u.uSN, n); if (n) gl.uniform4fv(u.uS, S); };
    gl.enable(gl.SCISSOR_TEST); cut(small, 3);
    r.pass(this.haze, small, u => { this.lights(u, light); set(u, true); where(u); if (n) gl.uniform1fv(u.uSlot, clouds.map(c => this.slots.findIndex(s => s?.cloud === c))); const b = puffs.slice(-PUFFS); gl.uniform1i(u.uBN, b.length); if (b.length) { gl.uniform4fv(u.uB, b.flatMap(q => [...q.at, q.r])); gl.uniform4fv(u.uBK, b.flatMap(q => [q.thick, q.hot, 0, 0])); } gl.uniform3fv(u.uMe, me); gl.uniform1f(u.uTime, time); r.bind(7, gl.TEXTURE_3D, this.full, u.uFull); r.bind(8, gl.TEXTURE_3D, this.grain, u.uGrain); });
    const lay = (to, k) => r.pass(this.over, to, u => { set(u); where(u); r.bind(9, gl.TEXTURE_2D, small.tex, u.uT); gl.uniform1f(u.uCut, k); }, true); gl.enable(gl.BLEND); cut(over, 0); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); lay(over, 0); if (calm) { cut(calm, 0); gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); lay(calm, 1); } gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
  }
  /* snow that falls through the picture (glsl-snow.js), only where `out.snow` of the dress lists what is under a roof: [x0, v0, x1, v1, how high] */
  snowing(to, light, detail, time, pixel, VP, set) {
    const { gl, r, roofs } = this; if (!roofs) return; const some = roofs.slice(0, ROOFS), under = u => { gl.uniform1i(u.uRoofs, some.length); gl.uniform4fv(u.uRoof, some.flatMap(([x0, v0, x1, v1]) => [x0, -v1, x1, -v0])); gl.uniform1fv(u.uTop, some.map(q => q[4])); };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); r.pass(this.snow, to, u => { this.lights(u, light); set(u); under(u); }, true);
    const { p, u } = this.flakes; gl.useProgram(p); this.lights(u, light); set(u); under(u); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform1f(u.uTime, time % 3600); gl.uniform1f(u.uPixel, pixel); gl.bindVertexArray(r.empty); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, FLAKES.count[detail]); gl.disable(gl.BLEND);
  }
  block({ p }) { const { gl } = this, i = gl.getUniformBlockIndex(p, 'Lamps'); if (i !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, i, 1); }
  /* the building: its mesh, its lamps and what site-trace.js found out about it. Draws the shadows that never change, a lamp at a time.
     look: { shine, grade } of its dress */
  *load(house, level, survey, sun, look) {
    const { gl, r } = this; if (look.stuffs) r.stuffs ??= new Stuffs(gl, look.out?.back?.[0]); Object.assign(this, { house, level, survey, sun, look, grade: look.grade, outside: look.out ? look.out.snow ? 3 : look.out.upland ? 4 : look.out.dawn ? 2 : 1 : 0, roofs: look.out?.snow || null, moon: null, cellAt: null, shine: look.shine.map(([x0, v0, x1, v1]) => [x0, -v1, x1, -v0]).flat(), shineY: look.shine.map(q => q.slice(4)).flat() }); if (look.shine.length > SHINES) throw new Error('too many mirrors'); this.cells = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, this.cells); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RG32UI, ...survey.cells.box.n, 0, gl.RG_INTEGER, gl.UNSIGNED_INT, survey.cells.data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
    { const { x, y, z, size, n } = survey.cells.box, p = this.points = airy(survey.cells.box); this.cellAt = [x, y, z, 0, ...size, 0]; this.at = [...p.zero, 0, ...p.n.map((n, i) => (n - 1) * p.step[i]), 0];   // the cells, and where the traced points in the air lie
    this.moon = r.depths(n[0] * n[2] > 5000 ? MOONLIT * 2 : MOONLIT, 0, gl.DEPTH_COMPONENT16); }
    this.still = r.depths(STILL, level.lamps.length, gl.DEPTH_COMPONENT16); const b = level.bounds, V = lookAlong([0, 0, 0], sun.map(k => -k)), q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < 8; i++) { const p = [i & 1 ? b.x1 : b.x0, i & 2 ? level.high + .4 : -3.5, i & 4 ? b.z1 : b.z0]; for (let k = 0; k < 3; k++) { const v = V[k] * p[0] + V[4 + k] * p[1] + V[8 + k] * p[2]; q[k] = Math.min(q[k], v); q[3 + k] = Math.max(q[3 + k], v); } }
    this.moonM = mul(new Float32Array([2 / (q[3] - q[0]), 0, 0, 0, 0, 2 / (q[4] - q[1]), 0, 0, 0, 0, -2 / (q[5] - q[2]), 0, -(q[3] + q[0]) / (q[3] - q[0]), -(q[4] + q[1]) / (q[4] - q[1]), (q[5] + q[2]) / (q[5] - q[2]), 1]), V); this.view = V;
    { const [w, d] = [Math.max(q[3] - q[0], q[4] - q[1]), q[5] - q[2]]; this.moonK = level.plan.air ? [.0016 * Math.min(1, WIDE / w), .0009 * Math.min(1, WIDE / d)] : [.0016, .0009]; }   // in a big place the same metres are a smaller share of the map
    const none = { n: 0 }, still = f => { gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.useProgram(r.dark.p); f(); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null); };
    still(() => { this.into(this.moon, 0); r.draw(r.dark, this.moonM, [house], none, 'coarse'); }); for (const [i, l] of level.lamps.entries()) if (!l.dead) { yield; const at = [l.x, l.y - .06, l.z]; still(() => { this.into(this.still, i); r.draw(r.dark, lampView(at), [house], none, 'coarse', { at, reach: l.reach }); }); }
  }
  /* the photographs of its materials: one more of them onto the card; `whole`: all there, or none wanted */
  sheets() { if (this.look.stuffs) this.r.stuffs.step(); }
  get whole() { const s = this.look.stuffs && this.r.stuffs; return !s || s.whole; }
  into({ fbs, size }, i) { const { gl } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, fbs[i]); gl.viewport(0, 0, size, size); gl.clear(gl.DEPTH_BUFFER_BIT); }
  /* shows the traced light; k: how much of it. While it comes in, its points in the air are laid over the rough ones, which lie at `box` */
  take(bake, k, box) {
    const { gl } = this; if (!this.trace) { this.trace = { sheet: bake.sheet, masks: bake.masks, all: bake.all, tree: bake.tree, sides: bake.sides, nodes: bake.nodes, sky: bake.light.sky }; if (k < 1) { const tex = [0, 1, 2].map(() => bake.solid(this.points.n)); bake.over(tex, this.r.grid, 1, box); this.field = this.shown = { tex, box: this.at }; } }
    if (k < 1) bake.over(this.shown.tex, bake.points, (k - this.ready) / (1 - this.ready)); else { this.field = { tex: bake.points, box: this.at }; if (this.shown) for (const t of this.shown.tex) gl.deleteTexture(t); this.shown = null; } this.ready = k;
  }
  /* what stands on a wet floor and moves: people as groups of capsules, [middle, radius, from, to] */
  groups(list, eye) {
    const out = []; let k = 0; while (k < list.length) { const { who } = list[k]; let e = k + 1; if (who === undefined) { k = e; continue; } while (e < list.length && list[e].who === who) e++; if (e <= LIMBS) { const m = [0, 1, 2].map(i => { let a = 1e9, b = -1e9; for (let j = k; j < e; j++) { a = Math.min(a, list[j].a[i], list[j].b[i]); b = Math.max(b, list[j].a[i], list[j].b[i]); } return (a + b) / 2; }); let r = 0; for (let j = k; j < e; j++) for (const p of [list[j].a, list[j].b]) r = Math.max(r, Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]) + Math.max(...list[j].r)); out.push({ far: Math.hypot(m[0] - eye[0], m[1] - eye[1], m[2] - eye[2]), v: [...m, r, k, e, 0, 0] }); } k = e; }
    return out.filter(g => g.far < 24).sort((a, b) => a.far - b.far).slice(0, PEOPLE).map(g => g.v);
  }
  /* the mirrors on the floor, into `to`, which is half as big as the picture; set: what every pass over the depth needs */
  mirror(to, over, list, lot, light, eye, set) {
    const { gl, r, trace: T } = this;
    const groups = this.groups(list, eye), n = Math.min(LIMBS, list.length), solids = light.solids.slice(0, SOLIDS); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.limbs); if (n) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, n, gl.RGBA, gl.FLOAT, lot.data, 0); gl.bindTexture(gl.TEXTURE_2D, null);
    r.pass(this.glass, to, u => { this.lights(u, light); set(u, true); r.bind(7, gl.TEXTURE_2D, T.tree, u.uTree); r.bind(8, gl.TEXTURE_2D, T.sides, u.uSides); r.bind(9, gl.TEXTURE_2D, T.all, u.uAll); r.bind(10, gl.TEXTURE_2D, this.limbs, u.uLimbs); gl.uniform1i(u.uNodes, T.nodes); gl.uniform3fv(u.uSky, T.sky); gl.uniform1i(u.uGroups, groups.length); if (groups.length) gl.uniform4fv(u.uGroup, groups.flat()); gl.uniform1i(u.uSolids, solids.length); if (solids.length) gl.uniform4fv(u.uSolid, solids.flatMap(({ b, tint }) => [b.x0, b.y0, b.z0, 0, b.x1, b.y1, b.z1, 0, ...tint, 0])); });
    gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, this.ready); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); r.pass(this.lay, over, u => { set(u); r.bind(7, gl.TEXTURE_2D, to.tex, u.uT); r.bind(8, gl.TEXTURE_2D, r.deep.tex, u.uThin); }, true); gl.disable(gl.BLEND);
  }
  /* the shadows of this frame. casters, lot: things and capsules that move; crowd: the people.
     light: { lamps: [{ id, now, layer, strong }], torch: { at, dir, colour }, focus }; flashes: [{ at, dir, reach, colour }] */
  shadows(casters, lot, crowd, light, flashes) {
    const { gl, r, table: T, level } = this; level.lamps.forEach((l, i) => { const o = i * 12, k = light.now[i]; T[o] = l.x; T[o + 1] = l.y - .06; T[o + 2] = l.z; T[o + 3] = l.reach; T[o + 4] = l.half[0]; T[o + 5] = l.half[2]; T[o + 6] = k; T[o + 7] = -1; T[o + 8] = l.colour[0] * l.power * k; T[o + 9] = l.colour[1] * l.power * k; T[o + 10] = l.colour[2] * l.power * k; T[o + 11] = 0; });
    light.lamps.forEach((s, i) => { if (!s) return; const l = level.lamps[s.id], at = [l.x, l.y - .06, l.z]; T[s.id * 12 + 7] = i; T[s.id * 12 + 11] = s.k; this.into(this.move, i); const V = lampView(at), near = { at, reach: l.reach }; r.draw(r.dark, V, casters, lot, 'coarse', near); crowd.dark(V, () => true, 'coarse', near); }); gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, T); gl.bindBufferBase(gl.UNIFORM_BUFFER, 1, this.ubo);
    const all = [this.house, ...casters], { torch: t, focus: c } = light; this.spots = new Float32Array(16 * SPOTS); const put = (i, M, items, things, who) => { this.spots.set(M, i * 16); this.into(this.live, i); r.draw(r.dark, M, items, things, 'coarse'); if (who) crowd.dark(M, who, 'coarse'); };
    if (t) put(0, mul(TORCH, lookAlong(t.at, t.dir)), all, lot, q => !q.own); this.flashes = chosen(flashes, SPOTS - 2); this.flashes.forEach((q, i) => put(i + 1, mul(LENS, lookAlong(q.at, q.dir, Math.abs(q.dir[1]) > .99 ? [0, 0, 1] : undefined)), q.big ? all : all.slice(0, 1), q.big ? lot : { n: 0 }, q.big && (() => true)));   // a blast throws the shadows of everybody
    const V = this.view, e = [0, 1, 2].map(k => V[k] * c[0] + V[4 + k] * c[1] + V[8 + k] * c[2]); put(SPOTS - 1, mul(new Float32Array([1 / AROUND, 0, 0, 0, 0, 1 / AROUND, 0, 0, 0, 0, -1 / 20, 0, -e[0] / AROUND, -e[1] / AROUND, e[2] / 20, 1]), V), casters, lot, () => true);
  }
  /* the tones of the last pass */
  tones(u) { const { gl, grade: g } = this; gl.uniform1f(u.uMuch, g.much); gl.uniform1f(u.uRoll, g.roll || 0); gl.uniform3fv(u.uCold, g.cold); gl.uniform3fv(u.uWarm, g.warm); gl.uniform1f(u.uSharp, g.crisp ? g.crisp * Math.min(1.6, this.r.canvas.width / this.r.inner[0]) : 0); }   // the more the picture is enlarged, the more it needs
  /* the photograph on the horizon: which way its left edge looks, and how wide a pixel of the screen is on it */
  horizon(u, pixel) { const { gl, r, look } = this, t = look.stuffs && look.out?.back && r.stuffs?.back; r.bind(10, gl.TEXTURE_2D, t || this.blank, u.uBack); gl.uniform3f(u.uBackK, t ? 1 : 0, t ? look.out.back[1] : 0, Math.max(0, Math.log2(pixel * ROUND / 6.28319))); }
  /* everything about the light for a program */
  lights(u, light) {
    const { gl, r } = this, B = (...a) => r.bind(...a); B(0, gl.TEXTURE_2D_ARRAY, this.still.tex, u.uStill); B(1, gl.TEXTURE_2D_ARRAY, this.move.tex, u.uMove); B(2, gl.TEXTURE_2D_ARRAY, this.live.tex, u.uLive); (this.field?.tex || r.grid).forEach((t, i) => B(3 + i, gl.TEXTURE_3D, t, u['uG' + i])); B(11, gl.TEXTURE_2D, this.moon.tex, u.uMoon); B(12, gl.TEXTURE_3D, this.cells, u.uCells);
    if (u.uTrace) { const t = this.trace; B(13, gl.TEXTURE_2D, t?.sheet || this.blank, u.uTrace); B(14, gl.TEXTURE_2D, t?.masks[0] || this.blank, u.uMask0); B(15, gl.TEXTURE_2D, t?.masks[1] || this.blank, u.uMask1); gl.uniform1f(u.uReady, this.ready); gl.uniform1f(u.uMirror, light.mirrors ? this.ready : 0); }
    gl.uniformMatrix4fv(u.uMoonM, false, this.moonM); if (u.uMoonK) gl.uniform2fv(u.uMoonK, this.moonK); if (u.uCell) gl.uniform4fv(u.uCell, this.cellAt); gl.uniform3fv(u.uSun, light.sun); gl.uniform3fv(u.uSunC, light.sunny); const g = light.grid; gl.uniform4fv(u.uGrid, this.field?.box || [g.x, g.y, g.z, 0, ...g.size, 0]); gl.uniformMatrix4fv(u.uSpotM, false, this.spots);
    const t = light.torch; gl.uniform3fv(u.uTP, t ? t.at : [0, 99, 0]); gl.uniform3fv(u.uTD, t ? t.dir : [0, 1, 0]); gl.uniform3fv(u.uTC, t ? t.colour : [0, 0, 0]); if (u.uBounce) { gl.uniform4fv(u.uBounce, t ? [...t.hit, .35] : [0, 99, 0, 1]); gl.uniform4fv(u.uBounceC, t ? [...t.back, 0] : [0, 0, 0, 0]); }
    if (u.uCloud) { const w = this.look.wind, t = this.now || 0; gl.uniform3f(u.uCloud, w ? w.clouds : 0, w ? t * .012 % 512 : 0, w ? -t * .007 % 512 : 0); }
    if (u.uStuffs) { const s = this.look.stuffs && r.stuffs?.ready; B(9, gl.TEXTURE_2D_ARRAY, s ? r.stuffs.tex : null, u.uStuffs); gl.uniform1f(u.uStuff, s ? 1 : 0); }
    if (u.uShine) { gl.uniform1i(u.uShines, this.shineY.length / 2); gl.uniform4fv(u.uShine, this.shine); gl.uniform2fv(u.uShineY, this.shineY); }
    const fl = this.flashes; gl.uniform1i(u.uFN, fl.length); if (fl.length) { gl.uniform4fv(u.uFP, fl.flatMap(q => [...q.at, q.reach])); gl.uniform4fv(u.uFC, fl.flatMap(q => [...q.colour, q.soft || 0])); }
    if (u.uNear) { gl.uniform1iv(u.uNear, [...light.airy, ...Array(AIRY).fill(0)].slice(0, AIRY)); gl.uniform1i(u.uNN, Math.min(AIRY, light.airy.length)); }
  }
}
