/* A site as rays see it, without any drawing: the boxes that stop light, a tree over them, the sheet on which the
   traced light of every visible side is kept (`charts`), and which lamps reach which cell of the building.
   bake.js traces with it, gl-site.js draws with it. A building and its lamps never change, so this is made once.
   Every lamp has a channel of its own among the lamps it shares a cell with: the sheet of shadows keeps one number per channel. */
import { CONE } from './lamps.js';

export const CHANNELS = 7, NONE = 255, MOON = 7;   // lamps that may meet in one cell; no lamp; the channel after those belongs to the moon in the sheet, and to the worn lamp near by in the cells
/* the cells: their edges run along the middle of walls and floors, so that no cell looks into two rooms. As many as a place needs, for
   everything up to 46 x 57 m the same */
const CELL = [1.1, 1.7, 1.1], USUAL = { x: -23.1, y: -3.525, z: -51.7, size: CELL, n: [42, 8, 52] };
export const cellsOf = ({ bounds: b }) => {
  const u = USUAL, [s] = CELL, i = v => Math.floor(v / s + 1e-6), j = v => Math.ceil(v / s - 1e-6); if (b.x0 >= u.x && b.z0 >= u.z && b.x1 <= u.x + u.n[0] * s && b.z1 <= u.z + u.n[2] * s) return u;
  return { ...u, x: i(b.x0) * s, z: i(b.z0) * s, n: [j(b.x1) - i(b.x0), u.n[1], j(b.z1) - i(b.z0)] };
};
export const DENSE = 5;                              // squares of the coarse sheet per metre; the sheet of shadows has twice as many

/* what glows and gives light: [kind, places in shares or metres of the box…] are cut out by hand, a little in front of the box */
const FIRE = [9, 2.7, .42], LAVA = [11, 3.1, .5];
const glows = b => {
  const { x0, x1, z0, z1, y0, y1 } = b, x = (x0 + x1) / 2, z = (z0 + z1) / 2, o = [], put = (a, c, d, e, f, g, emit) => o.push({ x0: a, y0: c, z0: d, x1: e, y1: f, z1: g, kind: 'glow', emit, of: b }), out = .03;
  if (b.kind === 'smelter') { for (const [p, q] of [[z0 - out, z0], [z1, z1 + out]]) put(x - .85, y0 + .75, p, x + .85, y0 + 1.75, q, FIRE); for (const [p, q] of [[x0 - out, x0], [x1, x1 + out]]) for (const c of [z0 + 1, z1 - 1]) put(p, y0 + 1.9, c - .2, q, y0 + 2.1, c + .2, LAVA); }
  if (b.kind === 'furnace') for (const [p, q] of [[z0 - out, z0], [z1, z1 + out]]) put(x - .34, y0 + .7, p, x + .34, y0 + 1.06, q, LAVA);
  if (b.kind === 'boiler') put(x - .16, y0 + .66, z1, x + .16, y0 + .8, z1 + .06, LAVA);
  if (b.kind === 'ladle') put(x - .8, y1, z - .8, x + .8, y1 + out, z + .8, [5, 1.5, .24]);
  if (b.kind === 'mould') put(x0 + .1, y1, z0 + .12, x1 - .1, y1 + out, z1 - .12, [4.4, 1.3, .2]);
  if (b.kind === 'console') for (const [p, q] of [[z0 - out, z0], [z1, z1 + out]]) put(x0 + .1, y0 + .7, p, x1 - .1, y0 + .98, q, [.10, .34, .40]);
  if (b.kind === 'dials') for (const [p, q] of [[x0 - out, x0], [x1, x1 + out]]) put(p, y0 + .72, z0 + .15, q, y0 + 1, z1 - .15, [.10, .46, .20]);
  if (b.kind === 'heater') for (const [p, q] of [[x0 - out, x0], [x1, x1 + out]]) put(p, y0 + .6, z - .24, q, y0 + .72, z + .24, [2.2, .8, .16]);
  if (b.kind === 'rack') for (const [p, q] of [[x0 - out, x0], [x1, x1 + out]]) put(p, y0 + .2, z0 + .06, q, y1 - .1, z1 - .06, [.02, .07, .14]);
  if (b.kind === 'growrack') for (const [p, q] of [[x0 - out, x0], [x1, x1 + out]]) for (const y of [.3, 1.0, 1.68]) put(p, y0 + y, z0 + .1, q, y0 + y + .3, z1 - .1, [.62, .13, .52]);
  if (b.kind === 'reactor') { const h = y1 - y0; for (const [p, q] of [[z0 - out, z0], [z1, z1 + out]]) put(x - 1.2, y0 + 1, p, x + 1.2, y1 - 1.2, q, [.10, .62, .60]); for (const [p, q] of [[x0 - out, x0], [x1, x1 + out]]) put(p, y0 + 1, z - 1.2, q, y0 + h - 1.2, z + 1.2, [.10, .62, .60]); }
  if (b.kind === 'cores') { const long = x1 - x0 > z1 - z0; for (const s of [0, 1]) long ? put(x0 + .05, y1 - .2, s ? z1 : z0 - out, x1 - .05, y1 - .1, s ? z1 + out : z0, [.35, 1.2, 2.1]) : put(s ? x1 : x0 - out, y1 - .2, z0 + .05, s ? x1 + out : x0, y1 - .1, z1 - .05, [.35, 1.2, 2.1]); }
  return o;
};
const cut = (list, h) => list.flatMap(b => { if (h.x0 >= b.x1 || h.x1 <= b.x0 || h.z0 >= b.z1 || h.z1 <= b.z0) return [b]; const l = Math.max(b.x0, h.x0), r = Math.min(b.x1, h.x1), p = Math.max(b.z0, h.z0), q = Math.min(b.z1, h.z1); return [{ ...b, x1: l }, { ...b, x0: r }, { ...b, x0: l, x1: r, z1: p }, { ...b, x0: l, x1: r, z0: q }].filter(c => c.x1 - c.x0 > .001 && c.z1 - c.z0 > .001); });
/* the holes in the roof */
export const holes = plan => plan.sky.map(([x0, v0, x1, v1]) => ({ x0, x1, z0: -v1, z1: -v0 }));
/* the bars across a hole in the roof: they draw stripes into the moonlight */
export const bars = level => holes(level.plan).flatMap(h => { const y0 = level.solid.find(b => b.kind === 'roof' && h.x0 > b.x0 && h.x1 < b.x1 && h.z0 > b.z0 && h.z1 < b.z1).y0 + .1, o = [], n = Math.round((h.x1 - h.x0) / level.plan.bars.x), m = level.plan.bars.z; for (let i = 1; i < n; i++) { const x = h.x0 + (h.x1 - h.x0) * i / n; o.push({ x0: x - .05, x1: x + .05, y0, y1: y0 + .1, z0: h.z0, z1: h.z1, kind: 'bar' }); } for (let i = 1; i < m; i++) { const z = h.z0 + (h.z1 - h.z0) * i / m; o.push({ x0: h.x0, x1: h.x1, y0, y1: y0 + .1, z0: z - .05, z1: z + .05, kind: 'bar' }); } return o; });
/* everything that stops light: `from` is the box of the level it stands for */
export function lightBoxes(level) {
  const out = [], open = holes(level.plan); for (const b of level.solid) { if (b.thin || b.loose) continue; const own = { x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, z0: b.z0, z1: b.z1, kind: b.kind, from: b }; out.push(...(b.kind === 'roof' ? open.reduce(cut, [own]) : [own]), ...glows(b)); }
  for (const [x0, v0, x1, v1] of level.dug) out.push({ x0, x1, z0: -v1, z1: -v0, y0: level.base - .3, y1: level.base, kind: 'ground' }); out.push(...bars(level)); return out;
}

/* ---- a tree over boxes, walked without a stack: every node says where to go on when it is missed ---- */
export function tree(boxes) {
  const nodes = [], mid = (b, a) => a === 0 ? b.x0 + b.x1 : a === 1 ? b.y0 + b.y1 : b.z0 + b.z1, size = l => { const q = bounds(l); const w = q[3] - q[0], h = q[4] - q[1], d = q[5] - q[2]; return w * h + h * d + d * w; };
  const bounds = l => { const q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const { b } of l) { q[0] = Math.min(q[0], b.x0); q[1] = Math.min(q[1], b.y0); q[2] = Math.min(q[2], b.z0); q[3] = Math.max(q[3], b.x1); q[4] = Math.max(q[4], b.y1); q[5] = Math.max(q[5], b.z1); } return q; };
  const build = l => { if (l.length === 1) return { q: bounds(l), box: l[0].i };
    let best = Infinity, side = null; for (let a = 0; a < 3; a++) { l.sort((p, q) => mid(p.b, a) - mid(q.b, a)); for (let i = 1; i < l.length; i += Math.max(1, l.length >> 4)) { const s = size(l.slice(0, i)) * i + size(l.slice(i)) * (l.length - i); if (s < best) { best = s; side = [a, i]; } } }
    const [a, i] = side; l.sort((p, q) => mid(p.b, a) - mid(q.b, a)); return { q: bounds(l), a, low: build(l.slice(0, i)), high: build(l.slice(i)) }; };
  /* written down eight times, once for every way a ray may go, the nearer half first: bit 0 of the row, the ray goes to +x, bit 1 +y, bit 2 +z */
  const n = boxes.length * 2 - 1, data = new Float32Array(n * 64), put = (q, row) => { const i = nodes[row]++, o = (row * n + i) * 8; if (q.low) { const up = row >> q.a & 1; put(up ? q.low : q.high, row); put(up ? q.high : q.low, row); } data.set([q.q[0], q.q[1], q.q[2], nodes[row], q.q[3], q.q[4], q.q[5], q.box ?? -1], o); }, root = build(boxes.map((b, i) => ({ b, i }))); for (let row = 0; row < 8; row++) { nodes[row] = 0; put(root, row); }
  return { data, n };
}
/* the nearest box along a ray: { t, box }; `any`: the first one found is enough */
export function shoot({ data: D, n }, ox, oy, oz, dx, dy, dz, max, any = false) {
  const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); const from = ((dx > 0) + (dy > 0) * 2 + (dz > 0) * 4) * n; let i = 0, t = max, box = -1;
  while (i < n) {
    const o = (from + i) * 8, a = (D[o] - ox) * ix, b = (D[o + 4] - ox) * ix, c = (D[o + 1] - oy) * iy, d = (D[o + 5] - oy) * iy, e = (D[o + 2] - oz) * iz, f = (D[o + 6] - oz) * iz, near = Math.max(Math.min(a, b), Math.min(c, d), Math.min(e, f)), far = Math.min(Math.max(a, b), Math.max(c, d), Math.max(e, f));
    if (near > far || far < 0 || near >= t) { i = D[o + 3]; continue; } if (D[o + 7] >= 0 && near >= 0) { t = near; box = D[o + 7]; if (any) break; } i++;
  }
  return { t, box };
}
/* is a point in a box? */
export function within({ data: D, n }, x, y, z) { let i = 0; while (i < n) { const o = i * 8; if (x < D[o] || x > D[o + 4] || y < D[o + 1] || y > D[o + 5] || z < D[o + 2] || z > D[o + 6]) { i = D[o + 3]; continue; } if (D[o + 7] >= 0) return D[o + 7]; i++; } return -1; }

/* does a point lie in the part of a plan that is open to the sky, `air`: [x0, v0, x1, v1]? There what has no roof over it is lit as well */
export const inAir = ({ air }) => (x, z) => !!air && x > air[0] && x < air[2] && -z > air[1] && -z < air[3];

/* ---- the sheet: every side of a box that can be seen gets a rectangle on it ---- */
/* sides: 0 −x, 1 +x, 2 −y, 3 +y, 4 −z, 5 +z; on a side the two ways are [z, y], [x, z], [x, y] */
export const WAYS = [['z', 'y'], ['x', 'z'], ['x', 'y']];
export const point = (box, side, u, v, out = 0) => { const a = side >> 1, s = side & 1, c = a === 0 ? s ? box.x1 : box.x0 : a === 1 ? s ? box.y1 : box.y0 : s ? box.z1 : box.z0, w = c + (s ? out : -out); return a === 0 ? [w, v, u] : a === 1 ? [u, w, v] : [u, v, w]; };
export function* charts(level, boxes, t) {
  const roofs = level.solid.filter(b => b.kind === 'roof'), all = [], of = new Map(), air = inAir(level.plan), under = (x, y, z) => y > level.base && (y > 0 && air(x, z) || (y > 0 || level.dug.some(([x0, v0, x1, v1]) => x > x0 && x < x1 && -z > v0 && -z < v1)) && roofs.some(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && y < r.y0 + .11));
  for (const [i, b] of boxes.entries()) { if (i % 24 === 23) yield; for (let side = 0; side < 6; side++) {
    const [p, q] = WAYS[side >> 1], U = [b[p + 0], b[p + 1]], V = [b[q + 0], b[q + 1]], nu = Math.max(1, Math.ceil((U[1] - U[0]) / .5)), nv = Math.max(1, Math.ceil((V[1] - V[0]) / .5)), r = [1e9, 1e9, -1e9, -1e9];
    for (let k = 0; k < nu; k++) for (let j = 0; j < nv; j++) { const u = U[0] + (U[1] - U[0]) * (k + .5) / nu, v = V[0] + (V[1] - V[0]) * (j + .5) / nv, at = point(b, side, u, v, .04); if (!under(...at) || within(t, ...at) >= 0) continue; r[0] = Math.min(r[0], k); r[1] = Math.min(r[1], j); r[2] = Math.max(r[2], k); r[3] = Math.max(r[3], j); }
    if (r[0] > r[2] || b.emit) continue; const at = (W, n, k) => W[0] + (W[1] - W[0]) * Math.max(0, Math.min(n, k)) / n, c = { box: i, side, u0: at(U, nu, r[0] - .5), u1: at(U, nu, r[2] + 1.5), v0: at(V, nv, r[1] - .5), v1: at(V, nv, r[3] + 1.5) }; c.w = Math.max(1, Math.ceil((c.u1 - c.u0) * DENSE - .01)); c.h = Math.max(1, Math.ceil((c.v1 - c.v0) * DENSE - .01)); all.push(c); of.set(i * 6 + side, c);
  } }
  /* shelves of one height, one square free around everything */
  const W = 1024; let x = 0, y = 0, tall = 0; for (const c of [...all].sort((p, q) => q.h - p.h || q.w - p.w)) { if (x + c.w + 2 > W) { x = 0; y += tall; tall = 0; } c.x = x + 1; c.y = y + 1; x += c.w + 2; tall = Math.max(tall, c.h + 2); }
  return { all, of, w: W, h: Math.ceil((y + tall) / 8) * 8 };
}
/* where a point of a side lies on the sheet, 0…1 */
export const spot = (sheet, c, u, v) => [(c.x + (u - c.u0) / (c.u1 - c.u0) * c.w) / sheet.w, (c.y + (v - c.v0) / (c.v1 - c.v0) * c.h) / sheet.h];

/* ---- which lamps reach which cell ---- */
/* gives a channel to every lamp and fills `data`: two numbers of 32 bits per cell with the lamp of every channel, eight bits each, the last eight for the worn lamp whose bounced light is there */
const TRY = Array.from({ length: 12 }, (_, i) => [(i * .7549 + .12) % 1, (i * .5698 + .3) % 1, (i * .3247 + .55) % 1]);
export function* reachable(lamps, t, cells = USUAL) {
  const { x: X, y: Y, z: Z, size: [sx, sy, sz], n: [nx, ny, nz] } = cells, sets = Array.from({ length: nx * ny * nz }, () => new Set()), at = (a, b, c) => (c * ny + b) * nx + a;
  for (const [id, l] of lamps.entries()) { if (l.dead) continue; yield;
    const a0 = Math.max(0, Math.floor((l.x - l.reach - X) / sx)), a1 = Math.min(nx - 1, Math.floor((l.x + l.reach - X) / sx)), c0 = Math.max(0, Math.floor((l.z - l.reach - Z) / sz)), c1 = Math.min(nz - 1, Math.floor((l.z + l.reach - Z) / sz)), b0 = Math.max(0, Math.floor((l.y - l.reach - Y) / sy)), b1 = Math.min(ny - 1, Math.floor((l.y - Y) / sy)), seen = [];
    for (let c = c0; c <= c1; c++) for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) if (TRY.some(([p, q, r]) => { const dx = l.x - X - (a + p) * sx, dy = l.y - .06 - Y - (b + q) * sy, dz = l.z - Z - (c + r) * sz, d = Math.hypot(dx, dy, dz); return d < l.reach && dy > d * CONE && within(t, l.x - dx, l.y - .06 - dy, l.z - dz) < 0 && shoot(t, l.x - dx, l.y - .06 - dy, l.z - dz, dx / d, dy / d, dz / d, d, true).box < 0; })) seen.push([a, b, c]);
    for (const [a, b, c] of seen) for (let k = -1; k <= 1; k++) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 0; j++) if (a + i >= 0 && a + i < nx && b + j >= 0 && c + k >= 0 && c + k < nz) sets[at(a + i, b + j, c + k)].add(id);   // a cell more on every side: a narrow gap of light may have been missed
  }
  const meet = lamps.map(() => new Set()); for (const s of sets) for (const p of s) for (const q of s) if (p !== q) meet[p].add(q);
  const channel = lamps.map(() => -1), taken = i => new Set([...meet[i]].map(j => channel[j]).filter(c => c >= 0)), left = new Set(lamps.flatMap((l, i) => l.dead ? [] : [i]));
  /* the one with the least choice first; if that takes too many channels, step back and try another one for those before */
  const next = () => { let best = -1, score = -1; for (const i of left) { const s = taken(i).size * 100 + meet[i].size; if (s > score) { score = s; best = i; } } return best; }; let tries = 20000;
  const paint = () => { if (!left.size) return true; if (--tries < 0) return false; const i = next(), no = taken(i); left.delete(i); for (let c = 0; c < CHANNELS; c++) if (!no.has(c)) { channel[i] = c; if (paint()) return true; } channel[i] = -1; left.add(i); return false; }, done = paint();
  const data = new Uint32Array(sets.length * 2).fill(0xffffffff), put = (o, c, id) => { const k = o * 2 + (c >> 2), s = (c & 3) * 8; data[k] = (data[k] & ~(255 << s) | id << s) >>> 0; };
  if (!done) { const s = sets.reduce((a, b) => b.size > a.size ? b : a); throw new Error(`too many lamps meet, ${CHANNELS} can; in one cell ${[...s].map(i => `${lamps[i].x} ${-lamps[i].z}`).join(', ')}`); } sets.forEach((s, o) => { for (const id of s) put(o, channel[id], id); });
  const worn = lamps.map((l, id) => ({ l, id })).filter(q => q.l.worn && !q.l.dead); for (let c = 0; c < nz; c++) for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) { const x = X + (a + .5) * sx, y = Y + (b + .5) * sy, z = Z + (c + .5) * sz; let best = NONE, far = 14; for (const { l, id } of worn) { const d = Math.hypot(l.x - x, (Math.floor((l.y + 3.52) / 3.4) - Math.floor((y + 3.52) / 3.4)) * 6, l.z - z); if (d < far) { far = d; best = id; } } put(at(a, b, c), 7, best); }
  return { data, channel, box: cells, most: Math.max(...sets.map(s => s.size)) };
}
/* the lamps at a place: ids */
export const lampsAt = ({ data, box }, x, y, z) => { const { x: X, y: Y, z: Z, size: [sx, sy, sz], n: [nx, ny] } = box, o = ((Math.floor((z - Z) / sz) * ny + Math.floor((y - Y) / sy)) * nx + Math.floor((x - X) / sx)) * 2, ids = []; for (let c = 0; c < CHANNELS; c++) { const id = data[o + (c >> 2)] >>> (c & 3) * 8 & 255; if (id !== NONE) ids.push(id); } return ids; };
/* all of it for a level, in small steps, and at once */
export function* surveying(level) { const boxes = lightBoxes(level), t = tree(boxes); yield; const sheet = yield* charts(level, boxes, t); yield; return { boxes, tree: t, sheet, cells: yield* reachable(level.lamps, t, cellsOf(level)) }; }
export const survey = level => { const g = surveying(level); for (;;) { const r = g.next(); if (r.done) return r.value; } };
