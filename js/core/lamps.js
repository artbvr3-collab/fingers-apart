/* The light of a building, without any drawing: which lamps hang where, where the roof is open, and the light
   that bounces off the walls. gl.js draws the direct light of the lamps and of the sun with real shadows;
   what is computed here is the rest, a grid of points that know how much light arrives from every side.
   All numbers of the light are in LIGHT. Colours are linear, a lamp of brightness k gives k / d² at d metres. */
import { clamp } from './util.js';

const unit = v => { const l = Math.hypot(...v); return v.map(k => k / l); };
/* sun: where it stands, and its colour; sky: how bright the open roof is; open: share of rooms with an open strip in the roof;
   lamp: [look, colour, brightness, height or 0 for the ceiling]; fog: how much of the light hangs in the air; fill: light that is always there */
export const LIGHT = {
  baths: { sun: unit([.52, .70, .40]), sunny: [9, 6.6, 3.9], sky: [.75, 1.15, 1.5], open: .7, lamp: ['globe', [1, .66, .34], 19, 3.5], fog: .026, fill: [.06, .075, .085] },
  station: { sun: unit([.52, .70, .40]), sunny: [0, 0, 0], sky: [0, 0, 0], open: 0, lamp: ['tube', [.98, .92, .70], 23, 0], fog: .013, fill: [.078, .082, .088] },
  lab: { sun: unit([.52, .70, .40]), sunny: [0, 0, 0], sky: [0, 0, 0], open: 0, lamp: ['panel', [.80, .94, 1.08], 22, 0], fog: .012, fill: [.06, .07, .078] },
  depot: { sun: unit([.60, .66, .32]), sunny: [10, 6.4, 3.2], sky: [.7, 1, 1.35], open: .6, lamp: ['bell', [1, .70, .40], 28, 4.4], fog: .014, fill: [.072, .079, .092] },
};
export const ALARM = [1, .13, .07], SPARE = [.55, .85, 1], RANGE = 12, CONE = Math.cos(70 * Math.PI / 180), SOFT = Math.cos(28 * Math.PI / 180);   // the lamp reaches that far and lights fully inside SOFT, not at all outside CONE
const EVERY = 5, CLEAR = .55, SLAB = .3;   // metres between lamps along a room; metres from a lamp to the nearest wall or crate; thickness of the roof
const EMIT = { tank: [.05, .42, .36], train: [.34, .25, .13], rack: [.02, .05, .09] };
const PAINT = { tank: [.25, .45, .42], train: [.5, .46, .36], container: [.45, .25, .13], crate: [.38, .30, .2], shelf: [.3, .27, .22], rack: [.08, .09, .1], under: [.5, .52, .52] };
const WALL = { baths: [.58, .72, .70], station: [.42, .40, .37], lab: [.70, .73, .74], depot: [.40, .37, .33] }, GROUND = { baths: [.5, .64, .62], station: [.27, .26, .25], lab: [.42, .46, .48], depot: [.30, .28, .26] };

export function furnish(rooms, doors, place, rand) {
  const L = LIGHT[place], [look, colour, power, height] = L.lamp, played = rooms.slice(1, -1), alarm = place === 'baths' ? null : played[Math.floor(rand() * played.length)];
  for (const r of rooms) {
    const { w, z0, z1, high } = r, d = z1 - z0, end = !r.i || r.i === rooms.length - 1, sky = [];
    if (!end && r !== alarm && rand() < L.open) for (let k = 0, n = d > 11 ? 2 : 1; k < n; k++) { const c = z1 - d * ((k + .5) / n + (rand() - .5) * .12), a = -w * (.5 + rand() * .3), b = w * (.5 + rand() * .3); sky.push({ x0: a, x1: b, z0: c - .8, z1: c + .8 }); }
    r.sky = sky.sort((a, b) => b.z0 - a.z0); r.roof = roof(r); r.mood = r === alarm ? 'alarm' : sky.length ? 'sun' : 'lamps';
    /* lamps go along the room from side to side, each at the freest place near its turn */
    const n = Math.max(1, Math.round(d / EVERY)), side = rand() < .5 ? -1 : 1, walls = r.solids.filter(b => b.y1 > (height || high) - .8), worn = !end && r !== alarm && rand() < .45 ? Math.floor(rand() * n) : -1; r.lamps = [];
    for (let k = 0; k < n; k++) {
      const want = end ? 0 : w * .3 * (k % 2 ? -side : side), z = z1 - d * (k + .5) / n; let best = null, score = Infinity;
      for (const dz of [0, -.5, .5, -1, 1]) for (let x = -w + 1; x <= w - 1 + 1e-9; x += .5) { const q = z + dz, near = Math.min(9, ...walls.map(b => Math.hypot(x - clamp(x, b.x0, b.x1), q - clamp(q, b.z0, b.z1)))), hole = sky.some(s => x > s.x0 - .4 && x < s.x1 + .4 && q > s.z0 - .9 && q < s.z1 + .9), s = Math.abs(x - want) + Math.abs(dz) + (near < CLEAR ? 50 : near < 1 ? .8 : 0) + (hole ? 3 : 0); if (s < score) { score = s; best = { x, z: q }; } }
      const spare = r === alarm && k % 2 === (n > 2 ? 1 : 0), red = r === alarm && !spare,   // one cold lamp stays on in a red room, or people in red would be lost in it
        y = Math.min(height || 99, high - .16), dim = sky.length ? .7 : 1, far = Math.max(1, (y / 4) ** 1.5), kind = red ? 'cage' : look;
      r.lamps.push({ ...best, y, kind, room: r.i, half: kind === 'tube' ? [0, 0, .75] : kind === 'panel' ? [.5, 0, 0] : [.07, 0, 0], colour: red ? ALARM : spare ? SPARE : colour, power: power * dim * far * (red ? 1.5 : 1), worn: k === worn ? 1 + rand() * 50 : 0, beat: red });
    }
  }
}
/* the roof around its open strips, which run across the room */
function roof({ w, z0, z1, high, sky }) {
  const X = w + SLAB, o = [], put = (x0, x1, a, b) => { if (b - a > .01 && x1 - x0 > .01) o.push({ x0, x1, z0: a, z1: b, y0: high, y1: high + SLAB, kind: 'roof' }); }; let from = z1 + .15;
  for (const s of sky) { put(-X, X, s.z1, from); put(-X, s.x0, s.z0, s.z1); put(s.x1, X, s.z0, s.z1); from = s.z0; } put(-X, X, z0 - .15, from); return o;
}
/* how bright a lamp is now: worn ones stutter, red ones breathe */
export function flicker(l, t) {
  if (l.beat) return .72 + .28 * Math.sin(t * 2.6 + l.z); if (!l.worn) return 1;
  const s = t * .7 + l.worn, n = Math.sin(s * 3.1) + Math.sin(s * 7.7) + Math.sin(s * 1.3), buzz = Math.sin(t * 61 + l.worn) * Math.sin(t * 37); return n > 1.35 ? clamp(.35 + buzz * .6, .08, 1) : .95;
}

/* ---- bounced light ---- */
export const GRID = { x: .55, y: .9, z: .55 };
const RAYS = Array.from({ length: 56 }, (_, i) => { const y = 1 - 2 * (i + .5) / 56, a = i * 2.399963, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; }), AGAIN = 1.12;   // AGAIN stands for the second and later bounces

/* An empty grid for a building: three sheets (red, green, blue) of [middle, x, y, z] per point */
export function grid(level) {
  const { rooms } = level, X = Math.max(...rooms.map(r => r.w)) + .3, Y = Math.max(...rooms.map(r => r.high)), z0 = rooms.at(-1).z0 - .3, z1 = rooms[0].z1 + .3, n = [Math.ceil(2 * X / GRID.x) + 1, Math.ceil(Y / GRID.y) + 1, Math.ceil((z1 - z0) / GRID.z) + 1];
  return { x: -X, y: .12, z: z0, n, size: [(n[0] - 1) * GRID.x, (n[1] - 1) * GRID.y, (n[2] - 1) * GRID.z], sheets: [0, 1, 2].map(() => new Float32Array(n[0] * n[1] * n[2] * 4)) };
}
/* Fills in one room, a slice of points at a time: `for (const _ of bake(…))` or a few steps per frame. Doors count as shut. */
export function* bake(level, g, i) {
  const { rooms, doors, place } = level, r = rooms[i], next = rooms[i + 1], L = LIGHT[place], gates = [doors[i], doors[i]?.window, doors[i + 1], doors[i + 1]?.window].filter(Boolean).map(d => d.box);
  const boxes = [...r.front, ...r.solids, ...(next?.front || []), ...r.roof, ...gates], N = boxes.length, B = new Float64Array(N * 6), wall = WALL[place], ground = GROUND[place]; boxes.forEach((b, k) => B.set([b.x0, b.x1, b.y0, b.y1, b.z0, b.z1], k * 6));
  const sunny = r.sky.length > 0, [sx, sy, sz] = L.sun, hit = { t: 0, k: 0, a: 0 };
  /* the nearest box along a ray: distance, which one, and through which side (0 x, 1 y, 2 z) */
  const cast = (ox, oy, oz, dx, dy, dz, max, any) => {
    let best = max, bk = -1, ba = 0; const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
    for (let k = 0, q = 0; k < N; k++, q += 6) {
      let p = (B[q] - ox) * ix, u = (B[q + 1] - ox) * ix, a = p < u ? p : u, z = p < u ? u : p, ax = 0; p = (B[q + 2] - oy) * iy; u = (B[q + 3] - oy) * iy; let lo = p < u ? p : u, hi = p < u ? u : p; if (lo > a) { a = lo; ax = 1; } if (hi < z) z = hi; if (a > z) continue;
      p = (B[q + 4] - oz) * iz; u = (B[q + 5] - oz) * iz; lo = p < u ? p : u; hi = p < u ? u : p; if (lo > a) { a = lo; ax = 2; } if (hi < z) z = hi; if (a > z || z < 0 || a >= best || a < 0) continue; best = a; bk = k; ba = ax; if (any) break;
    }
    hit.t = best; hit.k = bk; hit.a = ba; return bk >= 0;
  };
  /* direct light on a surface; neighbouring rays ask for nearly the same place, so answers are kept per quarter metre */
  const seen = new Map(), direct = (x, y, z, nx, ny, nz, key) => {
    const id = key * 4e7 + (Math.round(x * 3) + 60) * 4e4 + (Math.round((z - r.z0) * 3) + 60) * 100 + Math.round(y * 3) + (nx + 2 * ny + 3 * nz + 3) * 4e12, was = seen.get(id); if (was) return was; const c = [...L.fill]; x += nx * .02; y += ny * .02; z += nz * .02;
    for (const l of r.lamps) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d = Math.hypot(dx, dy, dz), nl = (dx * nx + dy * ny + dz * nz) / d; if (nl <= 0 || dy / d < CONE) continue; const k = l.power * nl * clamp((dy / d - CONE) / (SOFT - CONE), 0, 1) / (d * d + .3); if (k < .01 || cast(x, y, z, dx / d, dy / d, dz / d, d - .1, true)) continue; for (let j = 0; j < 3; j++) c[j] += l.colour[j] * k; }
    if (sunny) { const nl = nx * sx + ny * sy + nz * sz; if (nl > 0 && !cast(x, y, z, sx, sy, sz, 40, true)) for (let j = 0; j < 3; j++) c[j] += L.sunny[j] * nl; }
    seen.set(id, c); return c;
  };
  const [nx, ny] = g.n, nz = g.n[2], at = (a, b, c) => (c * ny + b) * nx + a, k0 = Math.max(0, Math.floor((r.z0 - g.z) / GRID.z)), k1 = Math.min(nz - 1, Math.ceil((r.z1 - g.z) / GRID.z)), bad = [], [R, G, Bl] = g.sheets; r.probes = [k0, k1];
  for (let c = k0; c <= k1; c++) {
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
      const x = g.x + a * GRID.x, y = g.y + b * GRID.y, z = g.z + c * GRID.z, o = at(a, b, c) * 4; if (z < r.z0 || z > r.z1) continue;
      let shut = Math.abs(x) > r.w - .02 || y > r.high - .02; for (let k = 0; !shut && k < N; k++) { const q = k * 6; shut = x > B[q] - .02 && x < B[q + 1] + .02 && y > B[q + 2] - .02 && y < B[q + 3] + .02 && z > B[q + 4] - .02 && z < B[q + 5] + .02; } if (shut) { bad.push([a, b, c]); continue; }
      const s = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (const [dx, dy, dz] of RAYS) {
        const found = cast(x, y, z, dx, dy, dz, 60, false), down = dy < 0 ? -y / dy : Infinity; let c0, c1, c2;
        if (down < hit.t) { const e = direct(x + dx * down, 0, z + dz * down, 0, 1, 0, 199); c0 = e[0] * ground[0]; c1 = e[1] * ground[1]; c2 = e[2] * ground[2]; }
        else if (!found) { [c0, c1, c2] = L.sky; }
        else { const { t, k, a: ax } = hit, kind = boxes[k].kind, m = PAINT[kind] || wall, glow = EMIT[kind], e = direct(x + dx * t, y + dy * t, z + dz * t, ax === 0 ? -Math.sign(dx) : 0, ax === 1 ? -Math.sign(dy) : 0, ax === 2 ? -Math.sign(dz) : 0, k); c0 = e[0] * m[0]; c1 = e[1] * m[1]; c2 = e[2] * m[2]; if (glow) { c0 += glow[0]; c1 += glow[1]; c2 += glow[2]; } }
        s[0] += c0; s[1] += c0 * dx; s[2] += c0 * dy; s[3] += c0 * dz; s[4] += c1; s[5] += c1 * dx; s[6] += c1 * dy; s[7] += c1 * dz; s[8] += c2; s[9] += c2 * dx; s[10] += c2 * dy; s[11] += c2 * dz;
      }
      const f = AGAIN / RAYS.length; for (let j = 0; j < 4; j++) { const h = j ? 2 * f : f; R[o + j] = s[j] * h; G[o + j] = s[4 + j] * h; Bl[o + j] = s[8 + j] * h; } for (const q of [R, G, Bl]) { const l = Math.hypot(q[o + 1], q[o + 2], q[o + 3]), most = .8 * q[o]; if (l > most) for (let j = 1; j < 4; j++) q[o + j] *= most / l; } R[o] += L.fill[0]; G[o] += L.fill[1]; Bl[o] += L.fill[2]; g.done ??= new Uint8Array(nx * ny * nz); g.done[o / 4] = 1;
      if (b === ny - 1) yield;   // a whole sheet at once took up to 15 ms of a frame
    }
    yield;
  }
  /* points inside walls take the mean of their neighbours, or walls would have dark edges */
  for (let pass = 0; pass < 3; pass++) { const now = []; for (const q of bad) { const [a, b, c] = q; if (q.ok) continue; let n = 0; const s = new Float64Array(12); for (let w = -1; w <= 1; w++) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const A = a + u, D = b + v, C = c + w; if (A < 0 || D < 0 || C < 0 || A >= nx || D >= ny || C >= nz || !g.done?.[at(A, D, C)]) continue; const o = at(A, D, C) * 4; n++; for (let j = 0; j < 4; j++) { s[j] += R[o + j]; s[4 + j] += G[o + j]; s[8 + j] += Bl[o + j]; } } if (n) now.push([q, s, n]); }
    for (const [q, s, n] of now) { const o = at(...q) * 4; for (let j = 0; j < 4; j++) { R[o + j] = s[j] / n; G[o + j] = s[4 + j] / n; Bl[o + j] = s[8 + j] / n; } q.ok = true; g.done[o / 4] = 1; } }
}
/* the bounced light at a point, all sides together: for tests */
export const ambient = (g, x, y, z) => { const o = ((Math.round((z - g.z) / GRID.z) * g.n[1] + clamp(Math.round((y - g.y) / GRID.y), 0, g.n[1] - 1)) * g.n[0] + Math.round((x - g.x) / GRID.x)) * 4; return g.sheets.map(s => s[o]); };
