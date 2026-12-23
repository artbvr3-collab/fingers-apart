/* Smoke: one grid for the rules and for the picture, so nobody is hidden where no smoke is seen. It spreads from the grenade by the way
   through free cells: out of a door and down a stair, never through a wall, a floor, glass or a shut gate. */
import { buried, meet } from './world.js';
import { clamp, smooth } from './util.js';

export const CELL = .6, W = 16, H = 10, SIZE = [W * CELL, H * CELL, W * CELL];   // metres; cells along x and z, and up
export const CLOUD = { reach: 4, flat: 1.3, grow: .8, life: 12, fade: 2, most: 3 };   // metres; so much harder to spread up and down; seconds; clouds at the same time
export const VEIL = .9;   // metres of full smoke that nobody sees through
const EDGE = .72, STEPS = [], N = W * W * H;   // full up to this share of the way
for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) { const n = Math.abs(x) + Math.abs(y) + Math.abs(z); if (n === 1 || n === 2) STEPS.push([x, y, z, x + z * W + y * W * W, CELL * Math.hypot(x, y * CLOUD.flat, z)]); }

export class Cloud {
  constructor({ x, y, z }) {
    Object.assign(this, { t: 0, at: [x, y, z], from: [x - SIZE[0] / 2, y - SIZE[1] / 2, z - SIZE[2] / 2], way: new Float32Array(N).fill(Infinity), full: new Float32Array(N), done: new Uint8Array(N), open: [], version: 0, front: 0 });
    /* the cells around the grenade that are free */
    const p = { x, y: y + .08, z }; for (const j of [H / 2 - 1, H / 2]) for (const k of [W / 2 - 1, W / 2]) for (const i of [W / 2 - 1, W / 2]) { const c = this.cell(i, j, k), q = this.mid(i, j, k), d = { x: q.x - p.x, y: q.y - p.y, z: q.z - p.z }; if (!meet(p, d, 0)) this.push(c, Math.hypot(d.x, d.y * CLOUD.flat, d.z)); }
  }
  cell(i, j, k) { return j * W * W + k * W + i; }
  mid(i, j, k) { const f = this.from; return { x: f[0] + (i + .5) * CELL, y: f[1] + (j + .5) * CELL, z: f[2] + (k + .5) * CELL }; }
  push(c, d) { if (d >= this.way[c]) return; this.way[c] = d; const o = this.open; let i = o.length; o.push([d, c]); while (i > 0) { const u = (i - 1) >> 1; if (o[u][0] <= o[i][0]) break; [o[u], o[i]] = [o[i], o[u]]; i = u; } }
  pop() { const o = this.open, top = o[0], last = o.pop(); if (o.length) { o[0] = last; for (let i = 0; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < o.length && o[l][0] < o[m][0]) m = l; if (r < o.length && o[r][0] < o[m][0]) m = r; if (m === i) break; [o[m], o[i]] = [o[i], o[m]]; i = m; } } return top; }
  get dead() { return this.t >= CLOUD.life; }
  /* how thick all of it is: it thins out at the end */
  get strength() { return smooth(0, 1, clamp((CLOUD.life - this.t) / CLOUD.fade, 0, 1)); }
  /* the front moves out; the cells it reaches ask their neighbours, so the work is spread over the time it grows */
  step(h) {
    this.t += h; const { way, done, open } = this, was = this.front, front = this.front = CLOUD.reach * Math.sqrt(clamp(this.t / CLOUD.grow, 0, 1));
    while (open.length && open[0][0] < front) {
      const [d, c] = this.pop(); if (done[c]) continue; done[c] = 1; const i = c % W, k = Math.floor(c / W) % W, j = Math.floor(c / W / W), p = this.mid(i, j, k);
      for (const [x, y, z, o, l] of STEPS) { if (i + x < 0 || i + x >= W || k + z < 0 || k + z >= W || j + y < 0 || j + y >= H || done[c + o] || d + l >= way[c + o] || d + l >= CLOUD.reach) continue; if (!meet(p, { x: x * CELL, y: y * CELL, z: z * CELL }, 0)) this.push(c + o, d + l); }
    }
    if (front !== was) { this.version++; for (let c = 0; c < N; c++) this.full[c] = done[c] ? smooth(front, front * EDGE, way[c]) : 0; }
  }
  /* for the picture: two bytes per cell, how full it is and whether it is free at all, so that smoke lies close to walls and floors */
  bytes(out) {
    if (!this.free) { this.free = new Uint8Array(N); for (let j = 0, c = 0; j < H; j++) for (let k = 0; k < W; k++) for (let i = 0; i < W; i++, c++) this.free[c] = +(this.way[c] < Infinity || !buried(this.mid(i, j, k))); }
    for (let c = 0; c < N; c++) { const v = this.done[c] || this.free[c]; out[2 * c] = this.full[c] * 255; out[2 * c + 1] = v ? 255 : 0; } return out;
  }
  /* metres of full smoke between two points, the same in both directions */
  along(a, b) {
    const f = this.from; let t0 = 0, t1 = 1; const o = [a.x - f[0], a.y - f[1], a.z - f[2]], d = [b.x - a.x, b.y - a.y, b.z - a.z];
    for (let c = 0; c < 3; c++) { if (Math.abs(d[c]) < 1e-9) { if (o[c] < 0 || o[c] >= SIZE[c]) return 0; continue; } const p = -o[c] / d[c], q = (SIZE[c] - o[c]) / d[c]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); if (t0 >= t1) return 0; }
    const l = Math.hypot(...d) * (t1 - t0), n = Math.ceil(l / .2); let sum = 0; for (let s = 0; s < n; s++) { const t = t0 + (t1 - t0) * (s + .5) / n, i = Math.floor((o[0] + d[0] * t) / CELL), j = Math.floor((o[1] + d[1] * t) / CELL), k = Math.floor((o[2] + d[2] * t) / CELL); if (i >= 0 && j >= 0 && k >= 0 && i < W && j < H && k < W) { const v = this.full[j * W * W + k * W + i]; sum += v * v; } }   // the edge is torn in the picture: it counts less
    return sum * l / (n || 1) * this.strength;
  }
}
/* does smoke hide a from b? */
export function veiled(clouds, a, b) {
  if (!clouds?.length) return false; if (a.x > b.x || a.x === b.x && (a.z > b.z || a.z === b.z && a.y > b.y)) [a, b] = [b, a]; let sum = 0; for (const c of clouds) if ((sum += c.along(a, b)) >= VEIL) return true; return false;
}
