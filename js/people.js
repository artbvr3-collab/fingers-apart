/* Draws the people: their meshes, made once (models.js), and one sheet with the bones of everybody in the picture. Belongs to
   the renderer (gl.js), which calls `dark` for shadows and depth and `lit` for the picture. */
import { VERT, ROW } from './glsl-people.js';
import { SHADOW } from './glsl.js';
import { FLOATS } from './sculpt.js';
import { ALL, guns, model } from './models.js';
import { SKINS, wear } from './skins.js';
import { BONES } from './bones.js';

export const CROWD = 16, SIZE = 1.35, FAR = 6;   // people in one picture at most; metres around the belt in which all of a person is; metres from which fewer corners are enough
export class People {
  constructor(r) {
    const gl = this.gl = r.gl; this.r = r; this.shade = r.program(VERT, SHADOW); this.data = new Float32Array(ROW * 4 * CROWD); this.sheet = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sheet); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, ROW, CROWD); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    this.models = {}; this.works = {}; this.skin = this.worn = SKINS[0].id; this.guns = guns().map(g => this.load(g)); this.list = [];
  }
  /* makes the figures for at most `ms` milliseconds: in a menu a little in every frame, before a run all that is left, never in
     the middle of one. True when another one is ready to be shown */
  make(ms = Infinity) {
    const t = performance.now(); let shown = false; while (!this.done && performance.now() - t < ms) { const id = this.next, q = (this.works[id] ??= ALL[id] ? model(id) : wear(SKINS.find(s => s.id === id))).next(); if (q.done) { this.models[id] = this.load(q.value); delete this.works[id]; if (id === this.skin) this.worn = id; shown = true; } } return shown;
  }
  get next() { return [this.skin, ...Object.keys(ALL)].find(k => !this.models[k]); }
  /* the skin of the player, by its number: only the chosen one is made, the last one stays on until it is there. True when it has changed */
  dress(n) { const { id } = SKINS[n] || SKINS[0]; if (id === this.skin) return false; this.skin = id; if (this.models[id]) this.worn = id; return true; }
  /* `hero` is the player, whatever they wear */
  model(look) { return this.models[look === 'hero' ? this.worn : look]; }
  get done() { return !this.next; }
  load({ fine, far, coarse }) { const a = this.mesh(fine), or = m => m === fine ? a : this.mesh(m); return { fine: a, far: or(far), coarse: or(coarse) }; }
  /* 32 bytes for a corner: place, normal, root of the colour, [material, openness, edge, share of the second bone], bones, normal of the whole figure */
  mesh({ data, index }) {
    const { gl } = this, n = data.length / FLOATS, out = new ArrayBuffer(n * 32), F = new Float32Array(out), I = new Int8Array(out), U = new Uint8Array(out);
    for (let i = 0; i < n; i++) {
      const a = i * FLOATS, b = i * 32, long = Math.hypot(data[a + 15], data[a + 16], data[a + 17]) || 1; for (let k = 0; k < 3; k++) { F[i * 8 + k] = data[a + k]; I[b + 12 + k] = Math.round(data[a + 3 + k] * 127); U[b + 16 + k] = Math.round(Math.sqrt(data[a + 6 + k]) * 255); I[b + 28 + k] = Math.round(data[a + 15 + k] / long * 127); }
      U[b + 20] = data[a + 9]; U[b + 21] = Math.round(Math.min(1, data[a + 10]) * 255); U[b + 22] = Math.round((data[a + 11] + 1) * 127); U[b + 23] = Math.round(data[a + 14] * 255); U[b + 24] = data[a + 12]; U[b + 25] = data[a + 13];
    }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW); [[3, gl.FLOAT, false, 0], [3, gl.BYTE, true, 12], [3, gl.UNSIGNED_BYTE, true, 16], [4, gl.UNSIGNED_BYTE, false, 20], [2, gl.UNSIGNED_BYTE, false, 24], [3, gl.BYTE, true, 28]].forEach(([n, type, unit, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, unit, 32, at); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: index.length };
  }
  /* list: [{ look, gun, bones, at, glow [r, g, b, k], alpha, visor, lamps [left, right], own }] */
  take(list, eye) {
    const { gl, data } = this; this.list = list.filter(p => this.model(p.look)).slice(0, CROWD); this.list.forEach((p, i) => { let o = i * ROW * 4; data.set(p.bones, o); o += BONES * 12; data.set(p.glow || [0, 0, 0, 0], o); data[o + 4] = p.alpha ?? 1; data[o + 5] = p.visor ?? 1; data[o + 6] = p.lamps?.[0] ?? 0; data[o + 7] = p.lamps?.[1] ?? 0; p.row = i; p.mesh = this.model(p.look); p.far = Math.hypot(...eye.map((v, k) => v - p.at[k])) > FAR; });
    if (this.list.length) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sheet); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROW, this.list.length, gl.RGBA, gl.FLOAT, data, 0); gl.bindTexture(gl.TEXTURE_2D, null); }
  }
  /* which: who is drawn; how: fine or coarse; at, reach: a lamp, which needs only those near it */
  draw({ p, u }, VP, which, how, only) {
    const { gl } = this; let on = false; for (const q of this.list) {
      if (!which(q)) continue; const [x, y, z] = q.at; if (only) { if (Math.hypot(x - only.at[0], y - only.at[1], z - only.at[2]) > only.reach + SIZE) continue; } else if (!inside(VP, x, y, z)) continue;
      if (!on) { on = true; gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, VP); this.r.bind(this.unit, gl.TEXTURE_2D, this.sheet, u.uBones); } gl.uniform1i(u.uRow, q.row); const size = how === 'fine' && q.far ? 'far' : how; for (const m of [q.mesh[size], this.guns[q.gun][size]]) { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); }
    }
  }
  unit = 8;
  dark(VP, which, how, only) { this.draw(this.shade, VP, which, how, only); }
}
/* is a ball around that place before any edge of the view? */
function inside(M, x, y, z) { const a = M[0] * x + M[4] * y + M[8] * z + M[12], b = M[1] * x + M[5] * y + M[9] * z + M[13], w = M[3] * x + M[7] * y + M[11] * z + M[15], k = Math.hypot(M[3], M[7], M[11]), kx = SIZE * (Math.hypot(M[0], M[4], M[8]) + k), ky = SIZE * (Math.hypot(M[1], M[5], M[9]) + k); return k < .01 ? Math.abs(a) < w + kx && Math.abs(b) < w + ky : w > -SIZE && a > -w - kx && a < w + kx && b > -w - ky && b < w + ky; }
