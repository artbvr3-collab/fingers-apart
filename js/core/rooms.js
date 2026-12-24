/* A building: a chain of rooms along −z, put together at random from the plans of one place (plans.js).
   All sizes of rooms and camera are here. Every second room is mirrored, so openings alternate. */
import { clamp, rng } from './util.js';
import { PLACES, PROPS } from './plans.js';
import { furnish } from './lamps.js';
export { PLACES };

/* metres; sizes and camera follow gameplay frames of ARC Raiders' Stella Montis (measured by eye, ±20%).
   low: over the crouched camera (1.16) and under a standing head, so a crouch hides and one has to stand up to shoot;
   under: the gap below a shutter, for a crouch, a slide or a roll */
export const SIZE = { rooms: 8, high: 4.5, wall: .3, door: 2, wide: 3, doorHigh: 3, low: 1.2, under: 1.45, window: 2.4, windowHigh: 2.6, doorAt: [2.4, 2.9], empty: [2, 3] };
const WIDE = .3, WINDOW = .4;                                                 // shares of the walls with a double door, with a window
/* In the picture of ARC Raiders the head is 4.6% of the width wide and 9% left of the reticle, aiming 12.4% and 22%: at its angles (settings.js) that makes these three.
   back and closer: metres behind the shoulder, and how much nearer when aiming; shoulder: metres to the side; top: never higher than
   this, below the door beams; pad and gap: the probe; out and sideways: how fast it returns (1/s); early: how fast (m/s) it starts to pull in
   before a wall it is about to meet; lift: up over the head where there is no place beside it */
export const CAMERA = { back: 1.9, closer: .44, shoulder: .49, top: 2.95, pad: .1, gap: .16, out: 7, sideways: 9, early: 8, lift: .32 };

const LOBBY = { name: 'lobby', w: 4.5, d: 5, full: [], low: [], spots: [] }, HALL = { ...LOBBY, name: 'hall' };
const box = (x0, z0, x1, z1, high, kind) => ({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0: -.4, y1: high, kind });
const shuffle = (a, rand) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* a door and the shutter of the window beside it move together */
const gatesOf = d => d ? [d, d.window].filter(Boolean) : [];
export const swing = (door, open) => { for (const g of gatesOf(door)) g.open = open; };

/* rooms[0] is the lobby, 1…8 are played, the last one is the hall behind the exit; doors[i] leads into rooms[i] */
export function building(rand, id = 'baths') {
  const place = PLACES.find(p => p.id === id) || PLACES[0], pick = shuffle([...place.own, ...shuffle(place.share, rand).slice(0, place.extra)], rand), drawn = pick.slice(0, SIZE.rooms); if (!drawn.some(p => p.must)) drawn[drawn.length - 1] = pick.find(p => p.must) || place.own.find(p => p.must);
  const T = SIZE.wall / 2, plans = [LOBBY, ...drawn, HALL], rooms = [], doors = []; let z = 0, m = rand() < .5 ? -1 : 1;
  const blanks = SIZE.empty[0] + Math.floor(rand() * (SIZE.empty[1] - SIZE.empty[0] + 1)), empty = new Set(); while (empty.size < blanks) { const i = 1 + Math.floor(rand() * SIZE.rooms); if (!empty.has(i - 1) && !empty.has(i + 1)) empty.add(i); else if (rand() < .05) empty.clear(); }
  plans.forEach((plan, i) => {
    const { w, d, high: H = SIZE.high } = plan, F = Math.max(H, plans[i - 1]?.high || SIZE.high), at = (u, v) => ({ x: m * u, z: z - v }), solids = [], put = (list, high, kind) => { for (const [u0, v0, u1, v1] of list) { const a = at(u0, v0), b = at(u1, v1); solids.push(box(a.x, a.z, b.x, b.z, high, kind)); } };
    const front = []; if (i) {   // the wall between this room and the one before: a door, sometimes a double one, and sometimes a window on the other side
      const least = Math.min(w, plans[i - 1].w), big = least >= 5, half = (big && rand() < WIDE ? SIZE.wide : SIZE.door) / 2, X = Math.max(w, plans[i - 1].w) + SIZE.wall, x = -m * Math.min(SIZE.doorAt[0] + rand() * (SIZE.doorAt[1] - SIZE.doorAt[0]), least - 1.2);
      const shut = (a, b, high) => ({ i, x: (a + b) / 2, z, box: box(a, z - .06, b, z + .06, high, 'door'), open: false, k: 0 }), door = shut(x - half, x + half, SIZE.doorHigh), holes = [[x - half, x + half]]; doors.push(door);
      if (big && rand() < WINDOW) { const c = m * 2.6, a = c - SIZE.window / 2, b = c + SIZE.window / 2; door.window = shut(a, b, SIZE.windowHigh); holes.push([a, b]); front.push(box(a, z - T, b, z + T, SIZE.low, 'low'), { ...box(a, z - T, b, z + T, F, 'head'), y0: SIZE.windowHigh }); }
      let from = -X; for (const [a, b] of holes.sort((p, q) => p[0] - q[0])) { front.push(box(from, z - T, a, z + T, F, 'wall')); from = b; } front.push(box(from, z - T, X, z + T, F, 'wall'));
    } else { front.push(box(-w - .3, z, w + .3, z + .3, F, 'wall')); doors.push(null); }
    put([[-w - .3, 0, -w, d], [w, 0, w + .3, d]], H, 'wall'); put(plan.full || [], H, 'wall'); put(plan.low || [], SIZE.low, 'low'); for (const [look, ...b] of plan.props || []) put([b], Math.min(H, PROPS[look]), look);
    for (const p of plan.pane || []) { put([p], SIZE.low, 'low'); put([p], H, 'head'); solids.at(-1).y0 = SIZE.windowHigh; } if (plan.under) { const n = solids.length; put(plan.under, H, 'under'); for (const b of solids.slice(n)) b.y0 = SIZE.under; } if (i === plans.length - 1) solids.push(box(-w - .3, z - d - .3, w + .3, z - d, H, 'wall'));
    const spots = plan.spots.map(([u, v, a, b]) => { const p = at(u, v), low = a === 'low'; return { ...p, low, out: low || a === undefined ? p : at(a, b), done: false }; });
    rooms.push({ i, name: plan.name, w, z0: z - d, z1: z, m, front, solids, spots, high: H, must: !!plan.must, crowd: plan.crowd || 0, empty: empty.has(i), loot: [] }); z -= d; m = -m;
  });
  furnish(rooms, doors, place.id, rng(rand() * 2 ** 32));
  return { place: place.id, rooms, doors, solid: [], camera: CAMERA, gates: doors.flatMap(gatesOf) };
}
/* what stands in the way now: the rooms from `a` to `b`, the wall after them, and the doors that are shut */
export function use(level, a, b) {
  const { rooms, doors } = level, r = rooms.slice(a, b + 1); level.solid = [...r.flatMap(q => [...q.front, ...q.solids]), ...(rooms[b + 1]?.front || []), ...doors.slice(a, b + 2).flatMap(gatesOf).filter(g => g.k < .6).map(g => g.box)];
}

/* Ways through the rooms: a grid of cells a body fits into, crouched or not, and distances from any point of it. */
export const CELL = .4;
export class Nav {
  constructor(solid, x0, x1, z0, z1, r = .36) {
    this.x0 = x0; this.z0 = z0; this.w = Math.ceil((x1 - x0) / CELL); this.h = Math.ceil((z1 - z0) / CELL); this.free = new Uint8Array(this.w * this.h).fill(1);
    for (const b of solid) { if (b.y1 < .5 || b.y0 === SIZE.under) continue; for (let j = Math.max(0, Math.floor((b.z0 - r - z0) / CELL - .5)); j < this.h; j++) { const z = this.z(j); if (z > b.z1 + r) break; for (let i = Math.max(0, Math.floor((b.x0 - r - x0) / CELL - .5)); i < this.w; i++) { const x = this.x(i); if (x > b.x1 + r) break; if (Math.hypot(x - clamp(x, b.x0, b.x1), z - clamp(z, b.z0, b.z1)) < r) this.free[j * this.w + i] = 0; } } }
  }
  x(i) { return this.x0 + (i + .5) * CELL; }
  z(j) { return this.z0 + (j + .5) * CELL; }
  /* the free cell nearest to a point */
  cell(x, z) {
    const i = clamp(Math.floor((x - this.x0) / CELL), 0, this.w - 1), j = clamp(Math.floor((z - this.z0) / CELL), 0, this.h - 1); let best = -1, far = Infinity; if (this.free[j * this.w + i]) return j * this.w + i;
    for (let b = Math.max(0, j - 3); b <= Math.min(this.h - 1, j + 3); b++) for (let a = Math.max(0, i - 3); a <= Math.min(this.w - 1, i + 3); a++) if (this.free[b * this.w + a]) { const d = Math.hypot(this.x(a) - x, this.z(b) - z); if (d < far) { far = d; best = b * this.w + a; } } return best;
  }
  /* steps from every cell to the point; −1: no way */
  field(x, z) {
    const f = new Int16Array(this.w * this.h).fill(-1), s = this.cell(x, z), { w, h, free } = this; if (s < 0) return f; const q = [s]; f[s] = 0;
    for (let n = 0; n < q.length; n++) { const c = q[n], i = c % w, j = (c - i) / w; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const k = b * w + a; if (a >= 0 && b >= 0 && a < w && b < h && free[k] && f[k] < 0) { f[k] = f[c] + 1; q.push(k); } } }
    return f;
  }
  /* where to go from here to come nearer: a point two cells ahead, or null at the goal */
  ahead(f, x, z) {
    let c = this.cell(x, z); if (c < 0 || f[c] <= 0) return null; const { w, h } = this;
    for (let n = 0; n < 2 && f[c] > 0; n++) { const i = c % w, j = (c - i) / w; let best = c; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const k = (j + b) * w + i + a; if (i + a < 0 || i + a >= w || j + b < 0 || j + b >= h || f[k] < 0 || (a && b && (f[j * w + i + a] < 0 || f[(j + b) * w + i] < 0))) continue; if (f[k] < f[best]) best = k; } if (best === c) break; c = best; }
    return { x: this.x(c % w), z: this.z(Math.floor(c / w)) };
  }
}
