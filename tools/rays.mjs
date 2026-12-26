/* What is solid against what is drawn, by rays (tools/holes.mjs, tests/holes.test.mjs). Node only, no page: it gets the boxes of a level and the triangles of its picture.
     const f = await compare({ level, plan, scene, rest }); f.found: a list of findings, the biggest first
   level: as core/site.js makes it, with the gates as they stand; scene: { still: [soup…], moving(eye): [soup…] }, a soup is { name, p: nine numbers a triangle, m: its material, c: three numbers of colour }.
   `glass` is a soup of its own: one looks through it, but where a body bumps into a pane it has to be there. Letters (`ink`) lie on plates that are drawn, they are left out. */
import { cast, setLevel, Index } from '../js/core/world.js';
import { Floors } from '../js/core/nav.js';
const MATERIALS = 32;   // how many there are: glsl.js paints 0 to 29, rock and grass (30, 31) lie on photographs, js/stuffs.js

/* ---- a tree over triangles; both sides of a triangle count, as in the renderer ---- */
const BINS = 12, LEAF = 4;
export class Bvh {
  t = 0; hit = -1;
  constructor(p) {
    const n = this.n = p.length / 9, box = new Float32Array(n * 6), mid = new Float32Array(n * 3), order = this.order = new Int32Array(n); this.p = p;
    for (let i = 0; i < n; i++) { order[i] = i; for (let k = 0; k < 3; k++) { const a = p[i * 9 + k], b = p[i * 9 + 3 + k], c = p[i * 9 + 6 + k]; box[i * 6 + k] = Math.min(a, b, c); box[i * 6 + 3 + k] = Math.max(a, b, c); mid[i * 3 + k] = (box[i * 6 + k] + box[i * 6 + 3 + k]) / 2; } }
    const nodes = this.nodes = [], build = (from, to) => {
      const at = nodes.length, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], m = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; nodes.push(null); for (let q = from; q < to; q++) { const i = order[q]; for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], box[i * 6 + k]); b[3 + k] = Math.max(b[3 + k], box[i * 6 + 3 + k]); m[k] = Math.min(m[k], mid[i * 3 + k]); m[3 + k] = Math.max(m[3 + k], mid[i * 3 + k]); } }
      const node = nodes[at] = { b, from, to, right: 0 }; if (to - from <= LEAF) return; let best = Infinity, axis = -1, cut = 0;
      for (let k = 0; k < 3; k++) {
        const w = m[3 + k] - m[k]; if (w < 1e-6) continue; const count = new Int32Array(BINS), B = Array.from({ length: BINS }, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let q = from; q < to; q++) { const i = order[q], s = Math.min(BINS - 1, Math.floor((mid[i * 3 + k] - m[k]) / w * BINS)), o = B[s]; count[s]++; for (let j = 0; j < 3; j++) { if (box[i * 6 + j] < o[j]) o[j] = box[i * 6 + j]; if (box[i * 6 + 3 + j] > o[3 + j]) o[3 + j] = box[i * 6 + 3 + j]; } }
        const sweep = list => { const o = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; let c = 0; return list.map(s => { c += count[s]; for (let j = 0; j < 3; j++) { o[j] = Math.min(o[j], B[s][j]); o[3 + j] = Math.max(o[3 + j], B[s][3 + j]); } const x = o[3] - o[0], y = o[4] - o[1], z = o[5] - o[2]; return c ? c * (x * y + y * z + z * x) : 0; }); }, all = [...Array(BINS).keys()], L = sweep(all), R = sweep(all.reverse()); for (let s = 0; s + 1 < BINS; s++) { const v = L[s] + R[BINS - 2 - s]; if (v < best && L[s] && R[BINS - 2 - s]) { best = v; axis = k; cut = m[k] + w * (s + 1) / BINS; } }
      }
      if (axis < 0) return; let i = from, j = to - 1; while (i <= j) { if (mid[order[i] * 3 + axis] < cut) i++; else { const s = order[i]; order[i] = order[j]; order[j--] = s; } } if (i === from || i === to) i = (from + to) >> 1; build(from, i); node.right = nodes.length; build(i, to);
    }; if (n) build(0, n);
    const N = nodes.length, F = this.F = new Float32Array(N * 6), I = this.I = new Int32Array(N * 3); nodes.forEach((q, i) => { F.set(q.b, i * 6); I[i * 3] = q.right; I[i * 3 + 1] = q.from; I[i * 3 + 2] = q.to; }); this.nodes = null; this.stack = new Int32Array(128);
  }
  /* the nearest triangle: its distance, or Infinity; `hit` is its number */
  cast(ox, oy, oz, dx, dy, dz, max) {
    this.hit = -1; if (!this.n) return Infinity; const { F, I, p, order, stack } = this, ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let best = max, top = 0; stack[top++] = 0;
    const far = i => { const o = i * 6, a = (F[o] - ox) * ix, b = (F[o + 3] - ox) * ix, c = (F[o + 1] - oy) * iy, d = (F[o + 4] - oy) * iy, e = (F[o + 2] - oz) * iz, f = (F[o + 5] - oz) * iz, n = Math.max(a < b ? a : b, c < d ? c : d, e < f ? e : f, 0), x = Math.min(a > b ? a : b, c > d ? c : d, e > f ? e : f); return n > x + 1e-6 || n > best ? Infinity : n; };
    while (top) {
      const i = stack[--top]; if (far(i) === Infinity) continue; const right = I[i * 3];
      if (right) { const a = far(i + 1), b = far(right); if (a <= b) { if (b < Infinity) stack[top++] = right; if (a < Infinity) stack[top++] = i + 1; } else { if (a < Infinity) stack[top++] = i + 1; stack[top++] = right; } continue; }
      for (let q = I[i * 3 + 1]; q < I[i * 3 + 2]; q++) {
        const k = order[q], o = k * 9, ax = p[o], ay = p[o + 1], az = p[o + 2], ux = p[o + 3] - ax, uy = p[o + 4] - ay, uz = p[o + 5] - az, vx = p[o + 6] - ax, vy = p[o + 7] - ay, vz = p[o + 8] - az, hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; if (det > -1e-12 && det < 1e-12) continue;
        const s = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * hx + ty * hy + tz * hz) * s; if (u < -1e-5 || u > 1.00001) continue; const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = (dx * qx + dy * qy + dz * qz) * s; if (v < -1e-5 || u + v > 1.00001) continue; const t = (vx * qx + vy * qy + vz * qz) * s; if (t > 1e-5 && t < best) { best = t; this.hit = k; }
      }
    }
    return this.hit < 0 ? Infinity : best;
  }
}

/* a mesh of the renderer (ten numbers a corner: place, normal, colour, material) as a soup; m: where it stands, tint: its colour */
export function soup(name, data, m = null, tint = null) {
  const n = Math.floor(data.length / 30), p = new Float32Array(n * 9), mat = new Float32Array(n), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { const o = i * 30 + k * 10, x = data[o], y = data[o + 1], z = data[o + 2], q = i * 9 + k * 3; if (m) for (let r = 0; r < 3; r++) p[q + r] = m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]; else { p[q] = x; p[q + 1] = y; p[q + 2] = z; } } mat[i] = data[i * 30 + 9]; for (let k = 0; k < 3; k++) c[i * 3 + k] = data[i * 30 + 6 + k] * (tint ? tint[k] : 1); }
  return { name, p, m: mat, c };
}
/* a round stick between two points, six-sided */
export function stick(name, a, b, [r0, r1]) { if (a.every((v, i) => v === b[i])) b = [b[0], b[1] + 1e-4, b[2]];   // a ball has no direction
 
  const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d) || 1, w = l > 1e-3 ? d.map(v => v / l) : [0, 1, 0], s = Math.abs(w[1]) < .9 ? [0, 1, 0] : [1, 0, 0], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], u0 = cr(w, s), ul = Math.hypot(...u0), u = u0.map(v => v / ul), v = cr(w, u), at = (o, r, i, k) => o.map((q, j) => q + w[j] * r * k + (u[j] * Math.cos(i * 1.0472) + v[j] * Math.sin(i * 1.0472)) * r), out = []; for (let i = 0; i < 6; i++) { const [p, q, e, f] = [at(a, r0, i, -.5), at(a, r0, i + 1, -.5), at(b, r1, i + 1, .5), at(b, r1, i, .5)]; out.push(...p, ...q, ...e, ...p, ...e, ...f); } const n = out.length / 9;
  return { name, p: new Float32Array(out), m: new Float32Array(n), c: new Float32Array(n * 3).fill(.5) };
}
export const join = list => { const n = list.reduce((a, s) => a + s.m.length, 0), o = { p: new Float32Array(n * 9), m: new Float32Array(n), c: new Float32Array(n * 3), names: [] }; let k = 0; for (const s of list) { o.p.set(s.p, k * 9); o.m.set(s.m, k); o.c.set(s.c, k * 3); o.names.push([k, s.name]); k += s.m.length; } return o; };

/* ---- the level ---- */
const HOUSE = new Set(['wall', 'sill', 'deck', 'lid', 'earth', 'roof', 'under', 'gate']);   // the building itself: every side of it has to be drawn where it is. Everything else is a thing, which may be rounder than its box
const FACES = [[0, -1], [0, 1], [1, -1], [1, 1], [2, -1], [2, 1]], AX = ['x', 'y', 'z'], SIDE = ['east or west side', 'top or underside', 'north or south side'];
/* the boxes a page or a planted hole has changed, sorted anew */
export const dressed = (level, solid = level.solid, shut = level.shut) => ({ ...level, solid, shut, index: new Index(solid, level.bounds) });

const UPWARD = 2.7;   // metres: what one gets up to by jumping and climbing (core/player.js: climbTo)
/* every place one can stand on, from the start by walking, climbing down and up again, whatever gates are shut */
export function standing(level, plan) {
  const nav = new Floors({ ...level, gates: [], shut: [], plan }), seen = new Uint8Array(nav.n), q = [], add = c => { if (c >= 0 && !seen[c]) { seen[c] = 1; q.push(c); } }; for (const [x, v, y] of [[plan.start.x, -plan.start.z, plan.start.y || 0], ...plan.checkpoints || [], ...plan.shelves || []]) add(nav.cell(x, -v, y));
  for (let i = 0; i < q.length; i++) { const c = q[i]; for (let s = 0; s < 4; s++) { add(nav.walk[c * 4 + s]); add(nav.drop[c * 4 + s]); } for (const k of nav.from[c]) if (nav.Y[k] - nav.Y[c] < UPWARD) add(k); } return { nav, seen, list: q };
}

/* where eyes are: every 1.6 m, standing and crouched, not inside a gate that is shut. `look`: those that look all around */
const within = (level, x, y, z, e = 0) => { for (const b of level.index.at(x, z)) if (!b.thin && x > b.x0 - e && x < b.x1 + e && y > b.y0 - e && y < b.y1 + e && z > b.z0 - e && z < b.z1 + e) return b; for (const b of level.shut) if (x > b.x0 - e && x < b.x1 + e && y > b.y0 - e && y < b.y1 + e && z > b.z0 - e && z < b.z1 + e) return b; return null; };
export function eyesOf({ level, plan, eyes = Infinity, limit = {} }) {
  const L = { ...LIMIT, ...limit }, { nav, list: cells } = standing(level, plan), places = [], taken = new Set(); setLevel(level);
  for (const c of cells) { const x = nav.X[c], y = nav.Y[c], z = nav.Z[c], key = `${Math.floor(x / L.every)},${Math.round(y * 2)},${Math.floor(z / L.every)}`; if (taken.has(key)) continue; const h = [L.eye, L.low].filter(h => cast(x, y + .4, z, 0, 1, 0, 2, 0, false) > h - .3 && !within(level, x, y + h, z)); if (!h.length) continue; taken.add(key); for (const k of h) places.push({ x, y: y + k, z, foot: y }); }
  const step = Math.max(1, places.length / eyes); return { nav, cells, places, look: Array.from({ length: Math.min(places.length, eyes) }, (_, i) => places[Math.floor(i * step)]) };
}
export const squareOf = e => `${Math.floor(e.x / 12)},${Math.floor(e.y / 3.4)},${Math.floor(e.z / 12)}`;   // the moving things are drawn only near the eye: they are asked for once in every square

export const LIMIT = { eye: 1.7, low: 1.05, every: 1.6, rays: 220, far: 130, behind: .08, corner: .5, fine: .025, coarse: .8, seam: .05, body: .3, reach: 2.2, shoot: .25, thin: .12 };
/* level, plan; scene: { still, glass, moving: eye => soup[] }; only: 'rays' as many eyes as that; place: (x, y, z) => name of the area */
export async function compare({ level, plan, scene, plain = null, eyes = Infinity, limit = {}, log = () => {}, rest = () => {} }) {
  const L = { ...LIMIT, ...limit }, still = join(scene.still), tree = new Bvh(still.p), glass = join(scene.glass || []), panes = new Bvh(glass.p), all = [...level.solid, ...level.shut], groups = new Map(), counts = { rays: 0, scans: 0, eyes: 0, triangles: still.m.length }; setLevel(level); const base = level.base ?? 0;
  const out = (x, z) => x < level.bounds.x0 || x > level.bounds.x1 || z < level.bounds.z0 || z > level.bounds.z1;   // beyond that is the sky's own ground: a look that ends there is a hole only when it goes steeply down
  const inside = (x, y, z, e = 0) => within(level, x, y, z, e);
  const squares = new Map(), square = e => { const key = squareOf(e); let s = squares.get(key); if (!s) { const list = scene.moving?.(e) || [], j = join(list); squares.set(key, s = { j, tree: new Bvh(j.p) }); } return s; };
  const drawn = (s, ox, oy, oz, dx, dy, dz, max) => { const t = tree.cast(ox, oy, oz, dx, dy, dz, max); return s?.tree.n ? Math.min(t, s.tree.cast(ox, oy, oz, dx, dy, dz, Math.min(t, max))) : t; };
  /* a finding is kept by half metres, so that a long gap is one thing in the end */
  const note = (type, kind, axis, x, y, z, eye, more = '') => { const key = `${type}|${kind}|${axis}|${more}`; let g = groups.get(key); if (!g) groups.set(key, g = { type, kind, axis, more, cells: new Map() }); const s = type === 'bare' ? .6 : 2, c = `${Math.floor(x * s)},${Math.floor(y * s)},${Math.floor(z * s)}`; let q = g.cells.get(c); if (!q) g.cells.set(c, q = { n: 0, lo: [x, y, z], hi: [x, y, z], at: [x, y, z], eye: null }); q.n++; [x, y, z].forEach((v, i) => { if (v < q.lo[i]) q.lo[i] = v; if (v > q.hi[i]) q.hi[i] = v; }); if (eye && !q.eye) { q.eye = eye; q.at = [x, y, z]; } };

  /* where eyes are */
  const { nav, cells, places, look } = eyesOf({ level, plan, eyes, limit }); counts.eyes = look.length; log(`${cells.length} places to stand, ${look.length} eyes, ${still.m.length} triangles that stay`);

  /* 1. all around from every eye */
  for (const [n, e] of look.entries()) {
    if (n % 20 === 0) await rest(); const s = square(e), turn = (n * .754877) % 1, rise = (n * .56984) % 1; for (let i = 0; i < L.rays; i++) {
      const dy = 1 - 2 * ((i + rise) / L.rays), r = Math.sqrt(1 - dy * dy), a = (i * .618034 + turn) * 6.283185, dx = Math.cos(a) * r, dz = Math.sin(a) * r; counts.rays++; let ts = cast(e.x, e.y, e.z, dx, dy, dz, L.far, 0, false); if (dy < 0) ts = Math.min(ts, Math.max(0, (base - e.y) / dy)); const td = drawn(s, e.x, e.y, e.z, dx, dy, dz, L.far), x = e.x + dx * ts, y = e.y + dy * ts, z = e.z + dz * ts;
      if (ts >= L.far - .01 || out(x, z)) { if (td === Infinity && dy < -.35) note('void', 'nothing', 1, e.x, e.foot, e.z, { ...e, dx, dy, dz }); continue; } if (td <= ts + L.behind) continue; const b = inside(x + dx * .003, y + dy * .003, z + dz * .003); if (!b) { if (y < base + .01) note('gap', 'ground', 1, x, y, z, { ...e, dx, dy, dz }); continue; }
      const P = [x, y, z], D = [dx, dy, dz]; let k = 0, best = 1e9, deep = Infinity; for (let q = 0; q < 3; q++) { if (Math.abs(D[q]) < 1e-9) continue; const f = Math.abs((D[q] > 0 ? b[AX[q] + 0] : b[AX[q] + 1]) - P[q]); if (f < best) { best = f; k = q; } deep = Math.min(deep, ((D[q] > 0 ? b[AX[q] + 1] : b[AX[q] + 0]) - P[q]) / D[q]); }
      if (HOUSE.has(b.kind)) { if ((td - ts) * Math.abs(D[k]) > L.behind) note('gap', b.kind, k, x, y, z, { ...e, dx, dy, dz }); } else if (td > ts + deep + .02 && deep > L.corner) note('see-through', b.kind, 3, x + dx * deep / 2, y + dy * deep / 2, z + dz * deep / 2, { ...e, dx, dy, dz });
    }
  } log(`${counts.rays} rays from the eyes`);

  /* 2. every side of the building, straight at it, in lines of 2.5 cm along both ways: feet, corners, seams, edges of roofs */
  const near = [...squares.values()], whole = near.length ? (() => { const keep = new Map(); for (const { j } of near) for (let i = 0; i < j.m.length; i++) { const k = `${j.p[i * 9].toFixed(3)},${j.p[i * 9 + 1].toFixed(3)},${j.p[i * 9 + 2].toFixed(3)},${j.p[i * 9 + 3].toFixed(3)},${j.p[i * 9 + 4].toFixed(3)},${j.p[i * 9 + 5].toFixed(3)},${j.p[i * 9 + 8].toFixed(3)}`; if (!keep.has(k)) keep.set(k, [j, i]); } const q = { p: new Float32Array(keep.size * 9), m: new Float32Array(keep.size), c: new Float32Array(keep.size * 3), names: near.flatMap(n => n.j.names) }; let n = 0; for (const [j, i] of keep.values()) { q.p.set(j.p.subarray(i * 9, i * 9 + 9), n * 9); q.m[n] = j.m[i]; q.c.set(j.c.subarray(i * 3, i * 3 + 3), n * 3); n++; } return { j: q, tree: new Bvh(q.p) }; })() : null;
  const line = (a, z, d) => { const o = [], n = Math.max(1, Math.round((z - a) / d)); for (let i = 0; i <= n; i++) o.push(Math.min(z - .004, Math.max(a + .004, a + (z - a) * i / n))); return o; };
  const face = (b, k, s) => {
    const [i, j] = [0, 1, 2].filter(q => q !== k), at = b[AX[k] + (s > 0 ? 1 : 0)]; if (k === 1 && s < 0 && at < base) return; const U = [b[AX[i] + 0], b[AX[i] + 1]], V = [b[AX[j] + 0], b[AX[j] + 1]], D = [0, 0, 0]; D[k] = -s; const O = [0, 0, 0];
    const probe = (u, v) => { for (const out of [.25, .03]) { O[k] = at + s * out; O[i] = u; O[j] = v; if (O[1] < base || inside(O[0], O[1], O[2])) continue; counts.scans++; if (Math.abs(cast(O[0], O[1], O[2], D[0], D[1], D[2], out + .1, 0, false) - out) > .005) return; if (drawn(whole, O[0], O[1], O[2], D[0], D[1], D[2], out + .6) > out + L.behind) { O[k] = at; note('gap', b.kind, k, O[0], O[1], O[2], null); } return; } };
    for (const u of line(U[0], U[1], L.coarse)) for (const v of line(V[0], V[1], L.fine)) probe(u, v); for (const v of line(V[0], V[1], L.coarse)) for (const u of line(U[0], U[1], L.fine)) probe(u, v);
  };
  for (const b of all) if (HOUSE.has(b.kind)) { await rest(); for (const [k, s] of FACES) face(b, k, s); } log(`${counts.scans} rays at the sides of the building`);

  /* 3. slits between two boxes one can look through, narrower than a finger */
  const house = all.filter(b => HOUSE.has(b.kind)); for (let p = 0; p < house.length; p++) { if (p % 40 === 0) await rest(); for (let q = 0; q < house.length; q++) for (let k = 0; k < 3; k++) {
    const a = house[p], b = house[q], g = b[AX[k] + 0] - a[AX[k] + 1]; if (g < .002 || g > L.seam) continue; const [i, j] = [0, 1, 2].filter(w => w !== k), lo = w => Math.max(a[AX[w] + 0], b[AX[w] + 0]), hi = w => Math.min(a[AX[w] + 1], b[AX[w] + 1]); if (hi(i) - lo(i) < .02 || hi(j) - lo(j) < .02) continue;
    for (const [run, thru] of [[i, j], [j, i]]) for (const u of line(lo(run), hi(run), .25)) { const O = [0, 0, 0], D = [0, 0, 0]; O[k] = a[AX[k] + 1] + g / 2; O[run] = u; O[thru] = lo(thru) - .2; D[thru] = 1; const far = hi(thru) - lo(thru) + .4; if (O[1] < base || inside(...O) || cast(...O, ...D, far, 0, false) < far - .01 || drawn(whole, ...O, ...D, far) < far) continue; O[thru] = (lo(thru) + hi(thru)) / 2; note('slit', `${a.kind}/${b.kind}`, k, ...O, null); }
  } }
  /* 4. panes, railings and banisters: what a body bumps into and one looks through */
  for (const b of all) if (b.thin) {
    const k = b.x1 - b.x0 < b.z1 - b.z0 ? 0 : 2, i = 2 - k, D = [0, 0, 0], O = [0, 0, 0]; D[k] = 1; O[k] = b[AX[k] + 0] - .15; const far = b[AX[k] + 1] - b[AX[k] + 0] + .3, solid = b.kind === 'glass'; for (const u of line(b[AX[i] + 0] + .1, b[AX[i] + 1] - .1, 1)) { const hits = line(b.y0 + .02, b.y1 - .02, solid ? .3 : .02).map(y => { O[i] = u; O[1] = y; return panes.cast(...O, ...D, far) < far || drawn(whole, ...O, ...D, far) < far; }); if (solid ? hits.some(h => !h) : !hits.some(h => h)) note('unseen barrier', b.kind, k, O[0] + D[0] * .15, (b.y0 + b.y1) / 2, O[2] + D[2] * .15, null); }
  }

  /* 5. what is drawn and not solid, in the way of a body or of a shot; 6. what has no look of its own */
  const dist = (x, y, z) => { let d = 9; for (const l of [level.index.at(x, z), level.shut]) for (const b of l) d = Math.min(d, Math.hypot(x - Math.max(b.x0, Math.min(x, b.x1)), y - Math.max(b.y0, Math.min(y, b.y1)), z - Math.max(b.z0, Math.min(z, b.z1)))); return Math.min(d, Math.abs(y - base)); };
  const under = (x, y, z, r, low, high) => { const i0 = Math.floor((x - r - nav.x0) / .4), i1 = Math.floor((x + r - nav.x0) / .4), j0 = Math.floor((z - r - nav.z0) / .4), j1 = Math.floor((z + r - nav.z0) / .4); for (let j = Math.max(0, j0); j <= Math.min(nav.h - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(nav.w - 1, i1); i++) for (let c = nav.first[j * nav.w + i]; c < nav.first[j * nav.w + i + 1]; c++) if (reached[c] && y - nav.Y[c] > low && y - nav.Y[c] < high && Math.hypot(nav.X[c] - x, nav.Z[c] - z) < r) return true; return false; }, reached = new Uint8Array(nav.n); for (const c of cells) reached[c] = 1;
  const same = (s, i, [c, m]) => s.m[i] === m && c.every((v, k) => Math.abs(v - s.c[i * 3 + k]) < .002), nameOf = (s, i) => { let n = ''; for (const [k, name] of s.names) if (k <= i) n = name; else break; return n; }, points = (p, o) => { const e = [0, 1, 2].map(k => Math.hypot(p[o + k * 3] - p[o + (k * 3 + 3) % 9], p[o + k * 3 + 1] - p[o + (k * 3 + 4) % 9], p[o + k * 3 + 2] - p[o + (k * 3 + 5) % 9])), n = Math.min(80, Math.max(1, Math.ceil(Math.max(...e) / .16))), out = []; for (let a = 0; a < n; a++) for (let b = 0; a + b < n; b++) { const u = (a + 1 / 3) / n, v = (b + 1 / 3) / n, w = 1 - u - v; out.push([0, 1, 2].map(k => p[o + k] * u + p[o + 3 + k] * v + p[o + 6 + k] * w)); } return out; };
  /* a triangle that lies in one box, or in its skin, belongs to it: most of them */
  const owned = (p, o) => { const x = Math.min(p[o], p[o + 3], p[o + 6]), X = Math.max(p[o], p[o + 3], p[o + 6]), y = Math.min(p[o + 1], p[o + 4], p[o + 7]), Y = Math.max(p[o + 1], p[o + 4], p[o + 7]), z = Math.min(p[o + 2], p[o + 5], p[o + 8]), Z = Math.max(p[o + 2], p[o + 5], p[o + 8]); if (Y < base + .06) return true; for (const l of [level.index.at((x + X) / 2, (z + Z) / 2), level.shut]) for (const b of l) if (x > b.x0 - .06 && X < b.x1 + .06 && y > b.y0 - .06 && Y < b.y1 + .06 && z > b.z0 - .06 && Z < b.z1 + .06) return true; return false; };
  for (const s of [still, ...(whole ? [whole.j] : [])]) for (let i = 0; i < s.m.length; i++) {
    if (i % 4000 === 0) await rest(); const o = i * 9, y0 = Math.min(s.p[o + 1], s.p[o + 4], s.p[o + 7]), y1 = Math.max(s.p[o + 1], s.p[o + 4], s.p[o + 7]); if (y1 < base - .01) continue;
    const odd = !(s.m[i] >= 0 && s.m[i] < MATERIALS) || !Number.isInteger(s.m[i]) || !Number.isFinite(s.c[i * 3] + s.c[i * 3 + 1] + s.c[i * 3 + 2]), bare = odd || plain && s.name !== 'moving' && (same(s, i, plain.wall) || same(s, i, plain.floor)); if (!bare && (y0 > 60 || owned(s.p, o))) continue;
    for (const [x, y, z] of points(s.p, o)) {
      if (bare && !(inside(x, y, z, -.001))) { const u = [3, 4, 5].map(k => s.p[o + k] - s.p[o + k - 3]), w = [6, 7, 8].map(k => s.p[o + k] - s.p[o + k - 6]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]].map(Math.abs); note('bare', odd ? `material ${s.m[i]}` : 'fallback look', n.indexOf(Math.max(...n)), x, y, z, null); }
      if (out(x, z)) continue; const d = dist(x, y, z); if (d < .06) continue; const walk = under(x, y, z, L.body, .32, 1.75); if (!walk && (d < L.shoot || !under(x, y, z, 1.2, .32, L.reach))) continue; note(walk ? 'walk through' : 'shoot through', s === still ? 'picture' : 'moving', 3, x, y, z, null);
    }
  }

  /* ---- put together: cells that touch are one finding; then somebody has to be able to see it ---- */
  const patches = new Map(); for (const e of places) { const k = `${Math.floor(e.x / 5)},${Math.floor(e.z / 5)}`; if (!patches.has(k)) patches.set(k, []); patches.get(k).push(e); }
  log(`${[...groups.values()].reduce((n, g) => n + g.cells.size, 0)} spots: who can see them?`);
  const found = []; let hidden = 0; for (const g of groups.values()) { const { cells } = g; let had = 0; for (const [k, c] of cells) { if (!c.eye && !(c.eye = sees(c.at, g.type === 'gap' || g.type === 'slit' || g.type === 'unseen barrier' ? .035 : .005))) { cells.delete(k); had++; } await rest(); } if (had && !cells.size) hidden++; while (cells.size) {
    await rest(); const [first] = cells.keys(), q = [first], got = []; const take = k => { const c = cells.get(k); if (c) { cells.delete(k); got.push(c); q.push(k); } }; take(first); for (let i = 0; i < q.length; i++) { const [a, b, c] = q[i].split(',').map(Number); for (let u = -2; u < 3; u++) for (let v = -2; v < 3; v++) for (let w = -2; w < 3; w++) take(`${a + u},${b + v},${c + w}`); }
    const lo = [0, 1, 2].map(k => Math.min(...got.map(c => c.lo[k]))), hi = [0, 1, 2].map(k => Math.max(...got.map(c => c.hi[k]))), size = hi.map((v, k) => v - lo[k]), n = got.reduce((s, c) => s + c.n, 0); if ((g.type === 'walk through' || g.type === 'shoot through') && [...size].sort((a, b) => b - a)[1] < L.thin) continue;
    const { eye, at } = got.sort((a, b) => Math.hypot(a.at[0] - a.eye.x, a.at[1] - a.eye.y, a.at[2] - a.eye.z) - Math.hypot(b.at[0] - b.eye.x, b.at[1] - b.eye.y, b.at[2] - b.eye.z))[0], a = g.type === 'void' ? [eye.x + eye.dx * 5, eye.y + eye.dy * 5, eye.z + eye.dz * 5] : at, X = a[0] - eye.x, Y = a[1] - eye.y, Z = a[2] - eye.z;
    found.push({ type: g.type, kind: g.kind, side: g.axis < 3 ? SIDE[g.axis] : '', more: g.more, at: { x: at[0], v: -at[2], y: at[1] }, size: size.map(v => +v.toFixed(2)), from: { x: lo[0], v: -hi[2], y: lo[1] }, to: { x: hi[0], v: -lo[2], y: hi[1] }, n, eye: { x: eye.x, v: -eye.z, y: eye.y, yaw: Math.atan2(X, -Z) * 180 / Math.PI, pitch: Math.atan2(Y, Math.hypot(X, Z)) * 180 / Math.PI } });
  } }
  function sees([x, y, z], e0) {   // from two or three metres if possible: that is the best picture; then from every sixth place up to 25 m, then a few far ones
    const near = [], far = []; const i0 = Math.floor(x / 5), k0 = Math.floor(z / 5); for (let i = -5; i <= 5; i++) for (let k = -5; k <= 5; k++) { const l = patches.get(`${i0 + i},${k0 + k}`); if (l) (Math.abs(i) < 2 && Math.abs(k) < 2 ? near : far).push(...l); }
    const order = near.map(e => [Math.abs(Math.hypot(e.x - x, e.y - y, e.z - z) - 2.5), e]).sort((a, b) => a[0] - b[0]).map(q => q[1]); for (const e of [...order.filter((_, i) => i < 24 || i % 5 === 0), ...far.filter((_, i) => i % Math.ceil(far.length / 70) === 0)]) { const d = Math.hypot(e.x - x, e.y - y, e.z - z); if (d < .5) continue; const dx = (x - e.x) / d, dy = (y - e.y) / d, dz = (z - e.z) / d; if (cast(e.x, e.y, e.z, dx, dy, dz, d, 0, false) < d - e0 || drawn(square(e), e.x, e.y, e.z, dx, dy, dz, d) < d - e0) continue; return { ...e, dx, dy, dz }; } return null;
  }
  const small = ({ type, kind, size }) => { const s = [...size].sort((a, b) => b - a); return type === 'gap' ? s[0] < .02 : type === 'see-through' ? s[1] < .1 : kind === 'moving' && s[0] < .56; };   // one ray along the very edge of a corner; a corner of a thing that is rounder than its box; what lies about to be picked up
  const RANK = ['gap', 'see-through', 'slit', 'unseen barrier', 'walk through', 'shoot through', 'bare', 'void'], big = f => { const s = [...f.size].sort((a, b) => b - a); return s[0] * Math.max(s[1], .02); }; found.sort((a, b) => RANK.indexOf(a.type) - RANK.indexOf(b.type) || big(b) - big(a)); return { found: found.filter(f => !small(f)), small: found.filter(small), hidden, counts };
}
