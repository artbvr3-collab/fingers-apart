/* The arena: an empty 25 × 50 m swimming pool. The floor falls towards −z (the deep end).
   Blocks are boxes [x, z, half width, half depth, height] standing on the floor. */
import { smooth } from './util.js';

export const HALF_X = 12.5, HALF_Z = 25, DEEP = -1.8, RIM = 2.6;
export const floor = (x, z) => DEEP * smooth(7, -9, z);
export const slope = z => (floor(0, z + .05) - floor(0, z - .05)) / .1;   // d floor / dz

export function block([x, z, w, d, h]) { const y = floor(x, z); return { x0: x - w, x1: x + w, z0: z - d, z1: z + d, y0: y - .4, y1: y + h }; }
export const BLOCKS = [
  [-7.5, 11, 1.6, .6, 1], [7.5, 11, 1.6, .6, 1],
  [-7.5, -13, 1.6, .6, 1], [7.5, -13, 1.6, .6, 1],
  [-9.4, -1, .5, .5, 3.1], [9.4, -1, .5, .5, 3.1],
  [0, 19, 2.4, .5, 1], [0, -20, 2.4, .5, 1],
].map(a => block(a));
/* What is solid right now: the blocks and at most one pillar that a mode has raised. */
const SOLID = [...BLOCKS];
export const setCover = b => { SOLID.length = BLOCKS.length; if (b) SOLID.push(b); };

/* The surface that would carry somebody whose feet are at `y`. */
export function support(x, z, y, r = 0) {
  let best = floor(x, z);
  for (const b of SOLID) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && b.y1 <= y + .3 && b.y1 > best) best = b.y1;
  return best;
}
/* Pushes a standing cylinder out of walls and blocks and takes away the speed into them. */
export function resolve(p, v, r, tall) {
  let hit = false;
  for (const b of SOLID) {
    if (p.y >= b.y1 - .3 || p.y + tall <= b.y0) continue;
    const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1));
    let dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d < 1e-6) {   // the centre is inside: leave by the nearest side
      const s = [[p.x - b.x0, -1, 0], [b.x1 - p.x, 1, 0], [p.z - b.z0, 0, -1], [b.z1 - p.z, 0, 1]].sort((a, c) => a[0] - c[0])[0];
      dx = s[1]; dz = s[2]; p.x += dx * (s[0] + r); p.z += dz * (s[0] + r);
    } else { dx /= d; dz /= d; p.x += dx * (r - d); p.z += dz * (r - d); }
    const into = v.x * dx + v.z * dz; if (into < 0) { v.x -= into * dx; v.z -= into * dz; }
    hit = true;
  }
  const X = HALF_X - r, Z = HALF_Z - r;
  if (Math.abs(p.x) > X) { p.x = Math.sign(p.x) * X; if (v.x * p.x > 0) v.x = 0; hit = true; }
  if (Math.abs(p.z) > Z) { p.z = Math.sign(p.z) * Z; if (v.z * p.z > 0) v.z = 0; hit = true; }
  return hit;
}
/* How far a ray (o + d·t, d of length 1) runs before it meets a block or a pool wall; at most `max`. */
export function cast(ox, oy, oz, dx, dy, dz, max, pad = 0, walls = true) {
  let best = max;
  for (const b of SOLID) {
    let a = 0, z = best, ok = true;
    for (const [o, d, lo, hi] of [[ox, dx, b.x0 - pad, b.x1 + pad], [oy, dy, b.y0 - pad, b.y1 + pad], [oz, dz, b.z0 - pad, b.z1 + pad]]) {
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { ok = false; break; } continue; }
      let t0 = (lo - o) / d, t1 = (hi - o) / d; if (t0 > t1) [t0, t1] = [t1, t0];
      a = Math.max(a, t0); z = Math.min(z, t1); if (a > z) { ok = false; break; }
    }
    if (ok && a < best) best = a;
  }
  if (walls) {
    const X = HALF_X - pad, Z = HALF_Z - pad;
    if (dx) best = Math.min(best, Math.max(0, ((dx > 0 ? X : -X) - ox) / dx));
    if (dz) best = Math.min(best, Math.max(0, ((dz > 0 ? Z : -Z) - oz) / dz));
  }
  return best;
}
