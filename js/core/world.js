/* The arena: an empty 25 × 50 m swimming pool. The floor falls towards −z (the deep end).
   Blocks are boxes [x, z, half width, half depth, height] standing on the floor. */
import { smooth } from './util.js';

export const HALF_X = 12.5, HALF_Z = 25, DEEP = -1.8, RIM = 2.6;
/* Another place instead of the pool, with its own list of boxes: { solid: [...] }.
   It belongs to an engine, which puts it in force before it moves or shows anything.
   A place with several floors has more: `base`, the height under everything (floors are boxes there); `ramps`, the smooth
   slopes feet follow on stairs; `index`, the boxes sorted by where they are; `shut`, the gates that are closed now.
   Marks of a box: `thin` (a railing) stops bodies, not looks, bullets or the camera; `step` belongs to a stair and carries nobody, its ramp does. */
let level = null;
export const setLevel = l => { level = l; };
export const floor = (x, z) => level ? level.base || 0 : DEEP * smooth(7, -9, z);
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

/* Boxes by squares of the plan, so that a place of many hundred of them stays cheap. A box is kept in every square it comes
   nearer to than REACH, so one square knows everything around a body in it. */
const SQUARE = 4, REACH = .8, NONE = [];
export class Index {
  constructor(solid, { x0, x1, z0, z1 }) {
    this.x = x0; this.z = z0; this.w = Math.ceil((x1 - x0) / SQUARE); this.h = Math.ceil((z1 - z0) / SQUARE); const make = () => Array.from({ length: this.w * this.h }, () => []); this.bodies = make(); this.rays = make();
    for (const b of solid) for (let j = Math.max(0, Math.floor((b.z0 - REACH - z0) / SQUARE)); j <= Math.min(this.h - 1, Math.floor((b.z1 + REACH - z0) / SQUARE)); j++) for (let i = Math.max(0, Math.floor((b.x0 - REACH - x0) / SQUARE)); i <= Math.min(this.w - 1, Math.floor((b.x1 + REACH - x0) / SQUARE)); i++) { this.bodies[j * this.w + i].push(b); if (!b.thin) this.rays[j * this.w + i].push(b); }
  }
  at(x, z) { const i = Math.floor((x - this.x) / SQUARE), j = Math.floor((z - this.z) / SQUARE); return i < 0 || j < 0 || i >= this.w || j >= this.h ? NONE : this.bodies[j * this.w + i]; }
}
/* what may touch a body at x, z */
const around = (x, z) => !level ? SOLID : !level.index ? level.solid : level.shut.length ? [...level.index.at(x, z), ...level.shut] : level.index.at(x, z);
/* the height of a stair at a point, −Infinity beside it: `along` is the axis it climbs, from `a` (y0) to `b` (y1) */
export const rampAt = (q, x, z, r = 0) => x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r ? q.y0 + (q.y1 - q.y0) * Math.max(0, Math.min(1, ((q.along === 'x' ? x : z) - q.a) / (q.b - q.a))) : -Infinity;

/* The step under x, z of a stair that somebody with the feet at y is on or before, null elsewhere: k: which one, 0 is the floor before the first;
   y: its top; the ramp q goes through the middle of every step. Only for the picture: what carries a body is the ramp */
export function stairAt(x, z, y) {
  if (level?.ramps) for (const q of level.ramps) { const h = q.n ? rampAt(q, x, z) : -Infinity; if (Math.abs(h - y) > 1) continue; const k = Math.max(0, Math.min(q.n, Math.ceil(((q.along === 'x' ? x : z) - q.a) / (q.b - q.a) * q.n - .5))); return { q, k, y: q.y0 + (q.y1 - q.y0) * k / q.n }; }
  return null;
}
/* all slopes of the place in force */
export const ramps = () => level?.ramps || [];
/* the middle of step k along the stair */
export const stepMid = (q, k) => q.a + (q.b - q.a) * k / q.n;

/* The surface that would carry somebody whose feet are at `y`. */
export function support(x, z, y, r = 0) {
  let best = floor(x, z);
  for (const b of around(x, z)) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && b.y1 <= y + .3 && b.y1 > best && !b.thin && !b.step) best = b.y1;
  if (level?.ramps) for (const q of level.ramps) { const h = rampAt(q, x, z, r); if (h <= y + .3 && h > best) best = h; }
  return best;
}
/* How high above the feet something hangs over a body, Infinity in the open and in the pool. */
export function headroom(x, z, y, r) {
  let best = Infinity; if (level) for (const b of around(x, z)) if (b.y0 > y + .5 && b.y0 - y < best && Math.hypot(x - Math.max(b.x0, Math.min(x, b.x1)), z - Math.max(b.z0, Math.min(z, b.z1))) < r) best = b.y0 - y;
  return best;
}
/* the next steps of a stair are higher than a kerb; more than this above the feet is its side or its back */
export const RISE = .65;
/* Pushes a standing cylinder out of walls and blocks and takes away the speed into them. */
export function resolve(p, v, r, tall) {
  let hit = false;
  for (const b of around(p.x, p.z)) {
    if (p.y >= b.y1 - (b.step ? RISE : .3) || p.y + tall <= b.y0) continue;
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
/* what a standing cylinder with its feet at y touches: the test of resolve() without the pushing */
export const hits = (x, z, y, tall, r) => around(x, z).filter(b => y < b.y1 - (b.step ? RISE : .3) && y + tall > b.y0 && Math.hypot(x - Math.max(b.x0, Math.min(x, b.x1)), z - Math.max(b.z0, Math.min(z, b.z1))) < r);
/* the areas of the place in force, null where there are none: the pool and the older buildings */
export const zones = () => level?.zones || null;
/* where a ray enters a box, or `best` if it does not before that */
function enter(b, ox, oy, oz, dx, dy, dz, best, pad) {
  let a = 0, z = best, p, q;
  if (Math.abs(dx) < 1e-9) { if (ox < b.x0 - pad || ox > b.x1 + pad) return best; } else { p = (b.x0 - pad - ox) / dx; q = (b.x1 + pad - ox) / dx; a = Math.max(a, Math.min(p, q)); z = Math.min(z, Math.max(p, q)); if (a > z) return best; }
  if (Math.abs(dz) < 1e-9) { if (oz < b.z0 - pad || oz > b.z1 + pad) return best; } else { p = (b.z0 - pad - oz) / dz; q = (b.z1 + pad - oz) / dz; a = Math.max(a, Math.min(p, q)); z = Math.min(z, Math.max(p, q)); if (a > z) return best; }
  if (Math.abs(dy) < 1e-9) { if (oy < b.y0 - pad || oy > b.y1 + pad) return best; } else { p = (b.y0 - pad - oy) / dy; q = (b.y1 + pad - oy) / dy; a = Math.max(a, Math.min(p, q)); z = Math.min(z, Math.max(p, q)); if (a > z) return best; }
  return a < best ? a : best;
}
/* the same through the squares of an index, one after another, until something is hit */
function through(ix, ox, oy, oz, dx, dy, dz, best, pad) {
  for (const b of level.shut) best = enter(b, ox, oy, oz, dx, dy, dz, best, pad);
  let i = Math.floor((ox - ix.x) / SQUARE), j = Math.floor((oz - ix.z) / SQUARE); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, wi = Math.abs(dx) < 1e-9 ? Infinity : SQUARE / Math.abs(dx), wj = Math.abs(dz) < 1e-9 ? Infinity : SQUARE / Math.abs(dz);
  let ti = wi === Infinity ? Infinity : (ix.x + (i + (dx > 0)) * SQUARE - ox) / dx, tj = wj === Infinity ? Infinity : (ix.z + (j + (dz > 0)) * SQUARE - oz) / dz;
  while (i >= 0 && j >= 0 && i < ix.w && j < ix.h) {
    for (const b of ix.rays[j * ix.w + i]) best = enter(b, ox, oy, oz, dx, dy, dz, best, pad);
    if (Math.min(ti, tj) >= best) break; if (ti < tj) { i += si; ti += wi; } else { j += sj; tj += wj; }
  }
  return best;
}
/* How far a ray (o + d·t, d of length 1) runs before it meets a block or a pool wall; at most `max`. */
export function cast(ox, oy, oz, dx, dy, dz, max, pad = 0, walls = true) {
  let best = max; if (level?.index) return through(level.index, ox, oy, oz, dx, dy, dz, max, pad);
  for (const b of level ? level.solid : SOLID) best = enter(b, ox, oy, oz, dx, dy, dz, best, pad);
  if (walls && !level) {
    const X = HALF_X - pad, Z = HALF_Z - pad;
    if (dx) best = Math.min(best, Math.max(0, ((dx > 0 ? X : -X) - ox) / dx));
    if (dz) best = Math.min(best, Math.max(0, ((dz > 0 ? Z : -Z) - oz) / dz));
  }
  return best;
}
/* What a small ball of radius r meets on its way from p along d: { k: share of the way, axis, sign: where the side looks, box: what it is, null for the ground under everything }, or null. Unlike a
   look it meets glass as well; railings let it through. Whoever starts inside the padding of a box may leave it, but not go deeper. */
export function meet(p, d, r) {
  let best = 1, axis = '', sign = 0, box = null; if (d.y < 0) { const k = (floor(p.x, p.z) + r - p.y) / d.y; if (k < best) { best = Math.max(0, k); axis = 'y'; sign = 1; } }   // the ground under everything
  const near = b => {
    if (b.thin && b.kind !== 'glass') return; let a = -Infinity, z = Infinity, on = ''; for (const c of AXES) { const lo = b[c + '0'] - r - p[c], hi = b[c + '1'] + r - p[c], v = d[c]; if (v > -1e-12 && v < 1e-12) { if (lo > 0 || hi < 0) return; continue; } const u = (v > 0 ? lo : hi) / v, w = (v > 0 ? hi : lo) / v; if (u > a) { a = u; on = c; } if (w < z) z = w; if (a > z || z < 0 || a >= best) return; }
    if (a >= 0) { best = a; box = b; axis = on; sign = d[on] > 0 ? -1 : 1; return; } let deep = Infinity, c0 = '', s = 0; for (const c of AXES) { const lo = p[c] - b[c + '0'] + r, hi = b[c + '1'] + r - p[c]; if (lo < deep) { deep = lo; c0 = c; s = -1; } if (hi < deep) { deep = hi; c0 = c; s = 1; } } if (deep <= r && d[c0] * s < 0) { best = 0; box = b; axis = c0; sign = s; }
  };
  if (level?.index) { for (const b of level.index.at(p.x, p.z)) near(b); for (const b of level.shut) near(b); } else for (const b of level ? level.solid : SOLID) near(b);
  return axis ? { k: best, axis, sign, box } : null;
}
const AXES = ['x', 'y', 'z'];
/* is this point inside something solid? */
export function buried(p) { const holds = b => p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1 && p.z > b.z0 && p.z < b.z1 && !b.thin; return p.y < floor(p.x, p.z) || around(p.x, p.z).some(holds); }
/* Is there nothing solid between two points? */
export const clear = (o, q, pad = 0) => { const x = q.x - o.x, y = q.y - o.y, z = q.z - o.z, l = Math.hypot(x, y, z) || 1; return cast(o.x, o.y, o.z, x / l, y / l, z / l, l, pad, false) > l - .01; };
