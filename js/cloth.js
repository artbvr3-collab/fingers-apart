/* A long coat as cloth: a net of NET.across × NET.down points under the belt, held by the hips. Points keep their speed and fall (Verlet), the threads between them keep their length (position based
   dynamics), the legs push the cloth outwards and never come through it, and it lies on what she vaults or climbs. Only while she vaults or climbs: walking and running the coat hangs as `skirts` in
   figure.js lets it. Every point is a bone (`BONE.net`); the shader hangs the corners of the coat on the three points around them (glsl-people.js, the same as hung() here).
   All of it in metres in the world, in even steps of STEP seconds whatever the pictures do. */
import { clamp, smooth } from './core/util.js';
import { BONE, HIP, add, carry, cross, frame, mix, unit } from './bones.js';
import { freed } from './clear.js';
export const NET = { across: 13, down: 4, top: .93, rows: [.80, .67, .53, .39], wide: [2.36, 2.27, 2.20, 2.12, 2.06], radius: [.165, .19, .205, .215, .225], deep: [.86, .90, .92, .96, 1] };   // rows: heights at rest, metres; for the belt and each row: how far round to the front it goes, radians; how wide it is, and how deep behind against that
const { across: W, down: D } = NET, N = W * D, STEP = 1 / 240, MOST = 12, ROUNDS = 4;
/* gravity; the share of its speed the cloth loses to the air in a second; how much each row still goes with the hips; how much shorter ways across threads count; thickness round the legs and on things; how far a column may be stretched before it lets go of a thing */
const CLOTH = { fall: 9.8, air: 2.2, stiff: [.16, .035, .010, .004], slant: .25, bend: .12, leg: .022, thing: .02, lets: 1.22 };
const FLAT = .62;   // how deep it is before the body against its width
/* where a point of the coat is at rest: c 0…1 from her left front edge round the back to the right one, row 0 the belt */
export function restAt(c, row) { const i = Math.min(D - 1, Math.floor(row)), k = row - i, at = l => l[i] + (l[i + 1] - l[i]) * k, a = (c * 2 - 1) * at(NET.wide), r = at(NET.radius), y = at([NET.top, ...NET.rows]); return [Math.sin(a) * r, y, -Math.cos(a) * r * (Math.cos(a) > 0 ? at(NET.deep) : FLAT)]; }
const ALL = Array.from({ length: (D + 1) * W }, (_, i) => restAt(i % W / (W - 1), Math.floor(i / W))), id = (r, c) => r * W + c;
/* the way out of the body: behind and beside it straight away from it, at the front edges to the side, so that a leg goes out between them */
const OUT = Array.from({ length: W }, (_, c) => { const a = (c / (W - 1) * 2 - 1) * NET.wide[2], s = Math.sign(a), f = clamp((Math.abs(a) - 1.35) / .5, 0, 1); return unit(mix([Math.sin(a), 0, -Math.cos(a)], [s, 0, 0], f)); });
const threads = []; { const thread = (a, b, k) => threads.push([a, b, Math.hypot(...add(ALL[a], ALL[b], -1)), k]); for (let r = 1; r <= D; r++) for (let c = 0; c < W; c++) { thread(id(r - 1, c), id(r, c), 1); if (c) { thread(id(r, c - 1), id(r, c), .8); thread(id(r - 1, c - 1), id(r, c), CLOTH.slant); thread(id(r - 1, c), id(r, c - 1), CLOTH.slant); } if (r > 1) thread(id(r - 2, c), id(r, c), CLOTH.bend); if (c > 1) thread(id(r, c - 2), id(r, c), CLOTH.bend); } }
const LONG = Array.from({ length: D + 1 }, (_, r) => r ? NET.top - NET.rows[r - 1] : 0);
/* the frame of a point out of its neighbours, the same at rest and now. The world is the mirror of the body's own axes (figure.js turns forwards round): there it is worked out in the mirror, else the cloth would be inside out */
const turned = ([x, y, z]) => [-x, y, z], mirrored = (P, r, c) => { const f = framed((a, b) => turned(P(a, b)), r, c); return { o: turned(f.o), x: turned(f.x), y: turned(f.y), z: turned(f.z) }; };
const framed = (P, r, c) => { const down = add(P(Math.min(D, r + 1), c), P(r - 1, c), -1), side = add(P(r, Math.min(W - 1, c + 1)), P(r, Math.max(0, c - 1)), -1); return frame(P(r, c), down, cross(side, down)); }, REST = Array.from({ length: N }, (_, i) => framed((r, c) => ALL[id(r, c)], 1 + Math.floor(i / W), i % W));
/* which points a corner of the coat at p, at rest, hangs on: [[bone, share] x 3] */
export function hung([x, y, z]) {
  const rows = [NET.top, ...NET.rows]; let r = 0; while (r < D - 1 && y < rows[r + 1]) r++; const fy = clamp((rows[r] - y) / (rows[r] - rows[r + 1]), 0, 1), wide = NET.wide[r] + (NET.wide[r + 1] - NET.wide[r]) * fy, u = clamp((Math.atan2(x, -z * (z > 0 ? 1 / FLAT : 1)) / wide + 1) / 2 * (W - 1), 0, W - 1.0001), c = Math.floor(u), fx = u - c, node = (row, col) => row ? BONE.net + (row - 1) * W + col : BONE.pelvis;
  return fx + fy <= 1 ? [[node(r, c), 1 - fx - fy], [node(r, c + 1), fx], [node(r + 1, c), fy]] : [[node(r + 1, c + 1), fx + fy - 1], [node(r + 1, c), 1 - fx], [node(r, c + 1), 1 - fy]];
}
/* where a point of the net is while the coat hangs from its three old pieces: from there the cloth takes over. The shares are those of tools/coat.mjs */
function before(M, p) {
  const at = (b, r) => M[b * 12 + r * 4] * p[0] + M[b * 12 + r * 4 + 1] * p[1] + M[b * 12 + r * 4 + 2] * p[2] + M[b * 12 + r * 4 + 3], [R, L, B] = BONE.coat, aside = smooth(5, 85, Math.abs(Math.atan2(p[0], -p[2])) * 180 / Math.PI), low = smooth(0, .38, HIP[1] - p[1]); return [0, 1, 2].map(r => { const back = at(B, r), side = at(p[0] < 0 ? L : R, r), own = at(BONE.pelvis, r); return own + (back + (side - back) * aside - own) * low; });
}

/* M: all bones, already in the world; legs: capsules { a, b, r }; floor: height or -Infinity; boxes: what she climbs; v: her speed.
   Written out in single numbers: it runs a few hundred times a second, and small arrays would cost more than the sums */
export function coat(M, legs, floor, boxes, v, pose, dt) {
  const hips = (out, list, w) => { for (let i = 0; i < list.length; i++) { const [x, y, z] = list[i]; for (let r = 0; r < 3; r++) out[i * 3 + r] = M[r * 4] * x + M[r * 4 + 1] * y + M[r * 4 + 2] * z + M[r * 4 + 3] * w; } return out; };
  const now = { shape: hips(new Float64Array(SIZE), ALL, 1), out: hips(new Float64Array(W * 3), OUT, 0), legs: Float64Array.from(legs.flatMap(l => [...l.a, ...l.b, l.r + CLOTH.leg])) }; let q = pose.net; const s = now.shape;
  if (!q || Math.hypot(s[0] - q.was.shape[0], s[1] - q.was.shape[1], s[2] - q.was.shape[2]) > .9) { const p = Float64Array.from(ALL.flatMap(a => before(M, a))), o = p.map((x, i) => x - (i % 3 === 0 ? v.x : i % 3 === 1 ? v.y || 0 : v.z) * STEP); q = pose.net = { p, o, was: now, left: 0 }; }
  q.left = Math.min(q.left + dt, MOST * STEP); const n = Math.floor(q.left / STEP + 1e-6); q.left -= n * STEP; for (let i = 1; i <= n; i++) step(q, q.was, now, i / n, floor, boxes); if (n) q.was = now;
  /* what is left of the time goes by the hips, so that the cloth does not lag behind a picture */
  const late = n ? [0, 0, 0] : [0, 1, 2].map(k => s[k] - q.was.shape[k]), P = (r, c) => { const i = id(r, c) * 3; return r ? [q.p[i] + late[0], q.p[i + 1] + late[1], q.p[i + 2] + late[2]] : [s[i], s[i + 1], s[i + 2]]; }; for (let i = 0; i < N; i++) carry(M, BONE.net + i, mirrored(P, 1 + Math.floor(i / W), i % W), REST[i]);
}
const SIZE = (D + 1) * W * 3, shape = new Float64Array(SIZE), out = new Float64Array(W * 3), limbs = new Float64Array(6 * 7), free = new Uint8Array(W), KNOTS = Float64Array.from(threads.flat()), M3 = [0, 0, 0];
function step(q, A, B, k, floor, boxes) {
  const { p, o } = q, keep = Math.exp(-CLOTH.air * STEP), fall = CLOTH.fall * STEP * STEP, between = (to, a, b) => { for (let i = 0; i < to.length; i++) to[i] = a[i] + (b[i] - a[i]) * k; }; between(shape, A.shape, B.shape); between(out, A.out, B.out); between(limbs, A.legs, B.legs);
  for (let i = 0; i < W * 3; i++) o[i] = p[i] = shape[i];
  for (let i = W * 3; i < SIZE; i++) { const s = CLOTH.stiff[Math.floor(i / 3 / W) - 1], x = p[i], to = x + (x - o[i]) * keep - (i % 3 === 1 ? fall : 0); o[i] = x; p[i] = to + (shape[i] - to) * s; }
  const near = boxes?.length ? boxes : null; if (near) for (let c = 0; c < W; c++) { let l = 0; for (let r = 1; r <= D; r++) { const i = id(r, c) * 3, j = i - W * 3; l += Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1], p[i + 2] - p[j + 2]); } free[c] = l > LONG[D] * CLOTH.lets ? 1 : 0; }
  for (let round = 0; round < ROUNDS; round++) {
    for (let t = 0; t < KNOTS.length; t += 4) { const a = KNOTS[t] * 3, b = KNOTS[t + 1] * 3, l = KNOTS[t + 2], s = KNOTS[t + 3], x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], len = Math.sqrt(x * x + y * y + z * z) || 1e-6; if (s < .5 && len > l) continue; /* the slanting ones only keep the net from folding up */ const held = a < W * 3, e = (len - l) / len * s * (held ? 1 : .5); p[b] -= x * e; p[b + 1] -= y * e; p[b + 2] -= z * e; if (!held) { p[a] += x * e; p[a + 1] += y * e; p[a + 2] += z * e; } }
    for (let r = 1; r <= D; r++) for (let c = 0; c < W; c++) { const i = id(r, c), k3 = i * 3; push(p, i, i, c, c); if (c) push(p, i, i - 1, c, c - 1); if (r > 1) push(p, i, i - W, c, c); if (p[k3 + 1] < floor) { p[k3 + 1] = floor; for (let x = 0; x < 3; x++) o[k3 + x] += (p[k3 + x] - o[k3 + x]) * .3; }
      if (near && !free[c] && close(p, k3, near)) { M3[0] = p[k3]; M3[1] = p[k3 + 1]; M3[2] = p[k3 + 2]; const f = freed([[M3, CLOTH.thing]], near); if (f[0] || f[1] || f[2]) for (let x = 0; x < 3; x++) { p[k3 + x] += f[x]; o[k3 + x] += (p[k3 + x] - o[k3 + x]) * .04; } } }
  }
}
/* is a point anywhere near one of the boxes */
function close(p, i, boxes) { const g = CLOTH.thing; for (const b of boxes) if (p[i] > b.x0 - g && p[i] < b.x1 + g && p[i + 2] > b.z0 - g && p[i + 2] < b.z1 + g && (b.slope || p[i + 1] < b.y1 + g) && p[i + 1] > b.y0 - g) return true; return false; }
/* a point, or the middle between two, goes out of the legs to its own side of them (c, d: the columns); over a leg that is lifted behind her that is upwards */
function push(p, i, j, c, d) {
  i *= 3; j *= 3; const x0 = (p[i] + p[j]) / 2, y0 = (p[i + 1] + p[j + 1]) / 2, z0 = (p[i + 2] + p[j + 2]) / 2; let x = x0, y = y0, z = z0, hit = false;
  for (let l = 0; l < limbs.length; l += 7) {
    const ax = limbs[l], ay = limbs[l + 1], az = limbs[l + 2], ex = limbs[l + 3] - ax, ey = limbs[l + 4] - ay, ez = limbs[l + 5] - az, r = limbs[l + 6], l2 = ex * ex + ey * ey + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey + (z - az) * ez) / l2)), dx = x - ax - ex * t, dy = y - ay - ey * t, dz = z - az - ez * t, dd = dx * dx + dy * dy + dz * dz; if (dd > .08) continue;   // further than the .24 below and the thickest leg
    const li = 1 / Math.sqrt(l2), ux = ex * li, uy = ey * li, uz = ez * li, ox = (out[c * 3] + out[d * 3]) / 2, oy = (out[c * 3 + 1] + out[d * 3 + 1]) / 2, oz = (out[c * 3 + 2] + out[d * 3 + 2]) / 2, on = ox * ux + oy * uy + oz * uz; let wx = ox - ux * on, wy = oy - uy * on, wz = oz - uz * on, w = Math.sqrt(wx * wx + wy * wy + wz * wz);
    if (w < .25) { const m = .25 - w; wx -= ux * uy * m; wy += (1 - uy * uy) * m; wz -= uz * uy * m; w = Math.sqrt(wx * wx + wy * wy + wz * wz) || 1; } wx /= w; wy /= w; wz /= w; const s = dx * wx + dy * wy + dz * wz, aside = Math.max(0, dd - s * s); if (aside >= r * r || s < -.24) continue; const need = Math.sqrt(r * r - aside) - s; if (need > 0) { x += wx * need; y += wy * need; z += wz * need; hit = true; }
  }
  if (!hit) return; x -= x0; y -= y0; z -= z0; p[i] += x; p[i + 1] += y; p[i + 2] += z; if (i !== j && j >= W * 3) { p[j] += x; p[j + 1] += y; p[j + 2] += z; }
}
