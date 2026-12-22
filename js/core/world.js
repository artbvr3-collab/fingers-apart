/* The arena: an empty 25 × 50 m swimming pool. The floor falls towards −z (the deep end).
   Blocks are boxes [x, z, half width, half depth, height] standing on the floor. */
import { smooth } from './util.js';

export const HALF_X = 12.5, HALF_Z = 25, DEEP = -1.8, RIM = 2.6;
/* Another place instead of the pool, with a flat floor and its own list of boxes: { solid: [...] }.
   It belongs to an engine, which puts it in force before it moves or shows anything. */
let level = null;
export const setLevel = l => { level = l; };
export const floor = (x, z) => level ? 0 : DEEP * smooth(7, -9, z);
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
  for (const b of level ? level.solid : SOLID) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && b.y1 <= y + .3 && b.y1 > best) best = b.y1;
  return best;
}
/* How high above the feet something hangs over a body, Infinity in the open and in the pool. */
export function headroom(x, z, y, r) {
  let best = Infinity; if (level) for (const b of level.solid) if (b.y0 > y + .5 && b.y0 - y < best && Math.hypot(x - Math.max(b.x0, Math.min(x, b.x1)), z - Math.max(b.z0, Math.min(z, b.z1))) < r) best = b.y0 - y;
  return best;
}
/* Pushes a standing cylinder out of walls and blocks and takes away the speed into them. */
export function resolve(p, v, r, tall) {
  let hit = false;
  for (const b of level ? level.solid : SOLID) {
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
  if (level) return hit;
  const X = HALF_X - r, Z = HALF_Z - r;
  if (Math.abs(p.x) > X) { p.x = Math.sign(p.x) * X; if (v.x * p.x > 0) v.x = 0; hit = true; }
  if (Math.abs(p.z) > Z) { p.z = Math.sign(p.z) * Z; if (v.z * p.z > 0) v.z = 0; hit = true; }
  return hit;
}
/* How far a ray (o + d·t, d of length 1) runs before it meets a block or a pool wall; at most `max`. */
export function cast(ox, oy, oz, dx, dy, dz, max, pad = 0, walls = true) {
  let best = max; const flatX = Math.abs(dx) < 1e-9, flatY = Math.abs(dy) < 1e-9, flatZ = Math.abs(dz) < 1e-9;
  for (const b of level ? level.solid : SOLID) {
    let a = 0, z = best, p, q;
    if (flatX) { if (ox < b.x0 - pad || ox > b.x1 + pad) continue; } else { p = (b.x0 - pad - ox) / dx; q = (b.x1 + pad - ox) / dx; a = Math.max(a, Math.min(p, q)); z = Math.min(z, Math.max(p, q)); if (a > z) continue; }
    if (flatZ) { if (oz < b.z0 - pad || oz > b.z1 + pad) continue; } else { p = (b.z0 - pad - oz) / dz; q = (b.z1 + pad - oz) / dz; a = Math.max(a, Math.min(p, q)); z = Math.min(z, Math.max(p, q)); if (a > z) continue; }
    if (flatY) { if (oy < b.y0 - pad || oy > b.y1 + pad) continue; } else { p = (b.y0 - pad - oy) / dy; q = (b.y1 + pad - oy) / dy; a = Math.max(a, Math.min(p, q)); z = Math.min(z, Math.max(p, q)); if (a > z) continue; }
    if (a < best) best = a;
  }
  if (walls && !level) {
    const X = HALF_X - pad, Z = HALF_Z - pad;
    if (dx) best = Math.min(best, Math.max(0, ((dx > 0 ? X : -X) - ox) / dx));
    if (dz) best = Math.min(best, Math.max(0, ((dz > 0 ? Z : -Z) - oz) / dz));
  }
  return best;
}
/* Is there nothing solid between two points? */
export const clear = (o, q, pad = 0) => { const x = q.x - o.x, y = q.y - o.y, z = q.z - o.z, l = Math.hypot(x, y, z) || 1; return cast(o.x, o.y, o.z, x / l, y / l, z / l, l, pad, false) > l - .01; };
