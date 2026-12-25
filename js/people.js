/* Draws the people: their meshes, made once (models.js), and one sheet with the bones of everybody in the picture. Belongs to
   the renderer (gl.js), which calls `dark` for shadows and depth and `lit` for the picture. */
import { VERT, ROW } from './glsl-people.js';
import { SHADOW } from './glsl.js';
import { FLOATS } from './sculpt.js';
import { ALL, guns } from './models.js';
import { SKINS } from './skins.js';
import { sculpting } from './maker.js';
import { BONE, BONES } from './bones.js';

export const CROWD = 32, SIZE = 1.35, FAR = 6;   // people the sheet has room for at first, it grows with them; metres around the belt in which all of a person is; metres from which fewer corners are enough
const SKIN = 15;   // the texture unit of a painted figure
export class People {
  constructor(r) {
    const gl = this.gl = r.gl; this.r = r; this.shade = r.program(VERT, SHADOW); this.room(CROWD);
    this.models = {}; this.works = {}; this.sent = new Set(); this.came = {}; this.slow = false; this.skin = this.worn = SKINS[0].id; this.guns = guns().map(g => this.load(g)); this.list = [];
    this.also = null; this.coats = {}; this.news = false; this.blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.bindTexture(gl.TEXTURE_2D, null);
  }
  /* Every figure that is missing is made by a worker of its own (maker.js); here they are only taken in, one at a time. True when
     another one is ready to be shown. Without workers they are made here, for at most `ms` milliseconds */
  make(ms = Infinity) {
    if (!this.slow) { for (const id of this.missing) this.order(id); const id = this.missing.find(k => this.came[k]); if (!id) return false; this.models[id] = this.load(this.came[id]); delete this.came[id]; this.settle(); return true; }
    const t = performance.now(); let shown = false; while (!this.done && performance.now() - t < ms) { const id = this.next, q = (this.works[id] ??= sculpting(id)).next(); if (q.done) { this.models[id] = this.load(q.value); delete this.works[id]; this.settle(); shown = true; } } return shown;
  }
  order(id) {
    if (this.sent.has(id)) return; this.sent.add(id); const lost = e => { this.slow = true; console.info(`figures are made in the page: ${e?.message || 'no worker'}`); };
    try { const w = new Worker(new URL('./maker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { this.came[data.id] = data.model; w.terminate(); }; w.onerror = e => { w.terminate(); lost(e); }; w.postMessage({ id }); } catch (e) { lost(e); }
  }
  get missing() { return [this.skin, ...Object.keys(ALL)].filter(k => !this.models[k]); }
  get next() { return this.missing[0]; }
  /* the skin of the player, by its number: only the chosen one is made, the last one stays on until it is there. True when it has changed */
  dress(n) { let s = SKINS[n] || SKINS[0]; if (this.coats[s.id] === false) s = SKINS[0]; if (s.id === this.skin) return false; this.skin = s.id; if (s.file && !(s.id in this.coats)) this.fetch(s); this.settle(); return true; }
  /* puts the chosen skin on as soon as all of it is there */
  settle() { if (this.models[this.skin] && this.coats[this.skin] !== null) this.worn = this.skin; }
  /* the skin of the other player, by its number: made while the game goes on, and until it is there they wear that of the own one */
  befriend(n) {
    const s = SKINS[n] || SKINS[0]; this.also = s.id; if (s.file && !(s.id in this.coats)) this.fetch(s); if (this.models[s.id] || this.slow) return; if (this.came[s.id]) { this.models[s.id] = this.load(this.came[s.id]); delete this.came[s.id]; } else this.order(s.id);
  }
  /* which skin the other one is seen in */
  get theirs() { return this.models[this.also] && this.coats[this.also] !== null && this.coats[this.also] !== false ? this.also : this.worn; }
  /* the painted part of a skin, from its file. `coats`: null while it is on its way, false if it cannot be had: then the first skin takes its place. `news`: the menu has something new to draw */
  fetch({ id, file }) { this.coats[id] = null; this.painted(file).then(c => { this.coats[id] = c; }, e => { console.warn(`skin ${id}: ${e.message}`); this.coats[id] = false; if (this.skin === id) this.skin = SKINS[0].id; }).then(() => { this.settle(); this.news = true; }); }
  /* a figure made by an artist (tools/fit.mjs): corners packed as in `mesh`, but with the place in the picture instead of the last normal */
  async painted(path) {
    const { gl } = this, get = async name => { const r = await fetch(name); if (!r.ok) throw new Error(`${name}: ${r.status}`); return r; }, data = await (await get(path + '.bin')).arrayBuffer(), size = new DataView(data).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size))), at = 4 + size;
    const pictures = await Promise.all(head.pictures.map(async (end, i) => createImageBitmap(await (await get(`${path}.${i}.${end}`)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }))), far = gl.getExtension('EXT_texture_filter_anisotropic');
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(data, at, head.corners * 32), gl.STATIC_DRAW); [...this.slots.slice(0, 5), [2, gl.UNSIGNED_SHORT, true, 28]].forEach(this.slot, this);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(data, at + head.corners * 32, head.index * 4), gl.STATIC_DRAW); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0 + SKIN);
    const looks = pictures.map(b => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (far) gl.texParameteri(gl.TEXTURE_2D, far.TEXTURE_MAX_ANISOTROPY_EXT, 8); b.close(); return t; }); gl.bindTexture(gl.TEXTURE_2D, null);
    return { vao, groups: head.groups.map(([from, n, i]) => ({ from, n, look: looks[i] || this.blank })) };
  }
  /* `hero` is the player and `mate` the other one, whatever they wear */
  skinOf(look) { return look === 'hero' ? this.worn : look === 'mate' ? this.theirs : null; }
  model(look) { return this.models[this.skinOf(look) || look]; }
  get done() { return !this.next; }
  load({ fine, far, coarse }) { const a = this.mesh(fine), or = m => m === fine ? a : this.mesh(m); return { fine: a, far: or(far), coarse: or(coarse) }; }
  /* bytes only as shares of 1 (`true`), the shader makes them whole again: as plain numbers Direct3D cannot read them, so Chrome on Windows would
     have to make the program anew in the middle of a run, and there that has failed and taken the picture with it */
  get slots() { const { gl } = this; return [[3, gl.FLOAT, false, 0], [3, gl.BYTE, true, 12], [3, gl.UNSIGNED_BYTE, true, 16], [4, gl.UNSIGNED_BYTE, true, 20], [4, gl.UNSIGNED_BYTE, true, 24], [3, gl.BYTE, true, 28]]; }
  slot([n, type, unit, at], i) { const { gl } = this; gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, unit, 32, at); }
  /* 32 bytes for a corner: place, normal, root of the colour, [material, openness, edge, share of the second bone], two bones, a third one and its share (only in files), normal of the whole figure */
  mesh({ data, index }) {
    const { gl } = this, n = data.length / FLOATS, out = new ArrayBuffer(n * 32), F = new Float32Array(out), I = new Int8Array(out), U = new Uint8Array(out);
    for (let i = 0; i < n; i++) {
      const a = i * FLOATS, b = i * 32, long = Math.hypot(data[a + 15], data[a + 16], data[a + 17]) || 1; for (let k = 0; k < 3; k++) { F[i * 8 + k] = data[a + k]; I[b + 12 + k] = Math.round(data[a + 3 + k] * 127); U[b + 16 + k] = Math.round(Math.sqrt(data[a + 6 + k]) * 255); I[b + 28 + k] = Math.round(data[a + 15 + k] / long * 127); }
      U[b + 20] = data[a + 9]; U[b + 21] = Math.round(Math.min(1, data[a + 10]) * 255); U[b + 22] = Math.round((data[a + 11] + 1) * 127); U[b + 23] = Math.round(data[a + 14] * 255); U[b + 24] = data[a + 12]; U[b + 25] = data[a + 13];
    }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW); this.slots.forEach(this.slot, this);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: index.length };
  }
  /* a sheet of bones for n people. Nobody may be left out for want of room: whoever is not drawn still shoots */
  room(n) {
    const { gl } = this; if (this.sheet) gl.deleteTexture(this.sheet); this.rows = n; this.data = new Float32Array(ROW * 4 * n); this.sheet = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sheet); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, ROW, n); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); gl.bindTexture(gl.TEXTURE_2D, null);
  }
  /* list: [{ look, gun, bones, at, glow [r, g, b, k], alpha, visor, lamps [left, right], own }] */
  take(list, eye) {
    const { gl } = this; this.list = list.filter(p => this.model(p.look)); if (this.list.length > this.rows) this.room(this.list.length * 2); const { data } = this; this.list.forEach((p, i) => { let o = i * ROW * 4; data.set(p.bones, o); o += BONES * 12; data.set(p.glow || [0, 0, 0, 0], o); data[o + 4] = p.alpha ?? 1; data[o + 5] = p.visor ?? 1; data[o + 6] = p.lamps?.[0] ?? 0; data[o + 7] = p.lamps?.[1] ?? 0; p.row = i; p.mesh = this.model(p.look); p.far = Math.hypot(...eye.map((v, k) => v - p.at[k])) > FAR; });
    if (this.list.length) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sheet); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROW, this.list.length, gl.RGBA, gl.FLOAT, data, 0); gl.bindTexture(gl.TEXTURE_2D, null); }
  }
  /* which: who is drawn; how: fine or coarse; at, reach: a lamp, which needs only those near it */
  draw({ p, u }, VP, which, how, only) {
    const { gl } = this; let on = false; for (const q of this.list) {
      if (!which(q)) continue; const [x, y, z] = q.at; if (only) { if (Math.hypot(x - only.at[0], y - only.at[1], z - only.at[2]) > only.reach + SIZE) continue; } else if (!inside(VP, x, y, z)) continue;
      if (!on) { on = true; gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, VP); this.r.bind(this.unit, gl.TEXTURE_2D, this.sheet, u.uBones); if (u.uSkin) this.r.bind(SKIN, gl.TEXTURE_2D, this.blank, u.uSkin); } gl.uniform1i(u.uRow, q.row); const size = how === 'fine' && q.far ? 'far' : how; for (const [m, on] of [[q.mesh[size], 0], [this.guns[q.gun][size], 0], ...(q.spare == null ? [] : [[this.guns[q.spare][size], BONE.spare - BONE.gun]])]) { gl.uniform1i(u.uOn, on); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); }
      const coat = this.coats[this.skinOf(q.look)]; if (coat) { gl.uniform1i(u.uOn, 0); gl.bindVertexArray(coat.vao); for (const g of coat.groups) { if (u.uSkin) this.r.bind(SKIN, gl.TEXTURE_2D, g.look); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, g.from * 4); } }
    }
  }
  unit = 8;
  dark(VP, which, how, only) { this.draw(this.shade, VP, which, how, only); }
}
/* is a ball around that place before any edge of the view? */
function inside(M, x, y, z) { const a = M[0] * x + M[4] * y + M[8] * z + M[12], b = M[1] * x + M[5] * y + M[9] * z + M[13], w = M[3] * x + M[7] * y + M[11] * z + M[15], k = Math.hypot(M[3], M[7], M[11]), kx = SIZE * (Math.hypot(M[0], M[4], M[8]) + k), ky = SIZE * (Math.hypot(M[1], M[5], M[9]) + k); return k < .01 ? Math.abs(a) < w + kx && Math.abs(b) < w + ky : w > -SIZE && a > -w - kx && a < w + kx && b > -w - ky && b < w + ky; }
