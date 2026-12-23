/* The light of the factory, without any drawing: which lamps hang where, where the roof is open to the night, and a first
   rough idea of the light that bounces off the walls. The building stands empty at night: most lamps are dead, the living ones
   make warm pools with dark gaps between them, the moon falls through holes in the roof, and the fires still glow.
   The direct light of a lamp is drawn by gl-factory.js from the lists of factory-trace.js, the bounced light is traced once by
   bake.js; the grid of points computed here stands in for it in the first seconds. Loose cover and gates are left out of both. */
import { CONE, SOFT } from './lamps.js';
import { lightBoxes } from './factory-trace.js';
import { clamp } from './util.js';

const unit = v => { const l = Math.hypot(...v); return v.map(k => k / l); };
const WARM = [1, .66, .32], PALE = [1, .86, .58], COLD = [.62, .86, 1.1], SICK = [.72, 1, .58], HOT = [1, .44, .13], DEAD = 0, STRONG = .62;
/* [x, v, y, look, colour, brightness (DEAD: the lamp only hangs there), reach, worn: it stutters]; a tube and a cage hang under a low ceiling, a bell in a high hall */
const LAMPS = [
  [0, -2.2, 2.95, 'tube', PALE, 9, 9], [10, 48.4, 2.95, 'tube', COLD, 20, 10],
  /* dock */ [-3.4, 3, 5.7, 'bell', WARM, DEAD, 14], [3.6, 9.4, 5.7, 'bell', WARM, 62, 13], [9.6, 4, 5.7, 'bell', WARM, DEAD, 12], [-8.4, 10.9, 2.95, 'tube', PALE, 13, 8, 17],
  /* stores */ [-14.4, 1.2, 2.95, 'tube', PALE, 20, 9], [-18.4, 3.9, 2.95, 'tube', PALE, 15, 8, 11], [-13, 6.8, 2.95, 'tube', PALE, DEAD, 9], [-18, 10.2, 2.95, 'tube', WARM, 16, 9],
  /* offices, control room */ [-13.8, 4.4, 6.35, 'tube', COLD, DEAD, 10], [-19.4, 4.2, 6.35, 'tube', COLD, 15, 9, 23], [-14.4, 9.6, 6.35, 'tube', COLD, 17, 9], [-13.2, 15.6, 6.35, 'tube', SICK, 17, 9], [-18.9, 13.3, 6.35, 'tube', SICK, DEAD, 9], [-19.2, 19.4, 6.35, 'tube', SICK, 14, 8],
  /* boiler house */ [-16.4, 14, 2.95, 'cage', HOT, 24, 9], [-12.2, 17, 2.95, 'cage', WARM, DEAD, 9], [-20.6, 18.8, 2.95, 'cage', WARM, 18, 8, 7], [-15.4, 23.8, 5.9, 'bell', WARM, DEAD, 14], [-18.4, 32.4, 5.9, 'bell', WARM, 50, 12], [-12.2, 31.6, 5.9, 'bell', WARM, DEAD, 12],
  /* press hall, catwalks */ [0, 15, 7.4, 'bell', PALE, DEAD, 18], [-5, 19.4, 7.4, 'bell', WARM, 84, 15], [5.2, 22.6, 7.4, 'bell', PALE, DEAD, 17], [-4.6, 29.6, 7.4, 'bell', PALE, DEAD, 17], [4.6, 31, 7.4, 'bell', WARM, 78, 15], [-9.8, 23.4, 2.9, 'tube', COLD, 14, 8], [9.8, 26.6, 2.9, 'tube', COLD, 12, 8, 41], [0, 32.8, 2.9, 'tube', COLD, 13, 8, 31],
  /* tunnels */ [-8.6, 24.5, -.5, 'cage', SICK, 17, 9], [-9.8, 19.4, -.5, 'cage', SICK, DEAD, 8], [-15.6, 24.4, -.5, 'cage', SICK, 15, 8, 3], [6.6, 25.6, -.5, 'cage', SICK, 17, 9], [13, 25.8, -.5, 'cage', SICK, DEAD, 8],
  /* packing line */ [14.6, 5, 5.7, 'bell', WARM, 60, 13], [19, 10.4, 5.7, 'bell', WARM, DEAD, 14], [14.2, 15, 5.7, 'bell', WARM, 50, 12, 53], [18.8, 19.6, 5.7, 'bell', WARM, 60, 13], [15.8, 26, 5.7, 'bell', WARM, DEAD, 14], [17, 31.8, 6.3, 'tube', PALE, 18, 9], [14.2, 31.2, 2.9, 'tube', PALE, DEAD, 9], [19.6, 31.2, 2.9, 'tube', PALE, 15, 8],
  /* foundry */ [-8.6, 36.2, 7.4, 'bell', HOT, 74, 15], [-7.6, 43.6, 7.4, 'bell', WARM, DEAD, 17], [8.6, 38.2, 7.4, 'bell', WARM, DEAD, 17], [10.4, 43.8, 7.4, 'bell', PALE, 70, 14], [0, 36, 7.6, 'bell', HOT, DEAD, 15], [0, 35.8, 2.9, 'tube', PALE, 13, 8, 61],
];
export const hang = () => LAMPS.map(([x, v, y, kind, colour, power, reach, worn = 0]) => ({ x, y, z: -v, kind, colour, power: power * STRONG, reach, worn, dead: !power, size: { tube: .05, cage: .13, bell: .28 }[kind], half: kind === 'tube' ? [0, 0, .75] : [.07, 0, 0], beat: false }));
/* the fires: the light they give to the places around them, in the grid only */
const EMIT = { smelter: [.5, .16, .035], ladle: [.34, .11, .02], mould: [.4, .13, .025], furnace: [.24, .075, .015], console: [.012, .03, .034], rack: [.008, .02, .036] };
const PAINT = { wall: [.40, .37, .33], sill: [.40, .37, .33], roof: [.22, .21, .20], earth: [.30, .29, .27], lid: [.30, .29, .27], deck: [.20, .21, .21], step: [.24, .24, .23], container: [.42, .24, .14], crate: [.36, .28, .19], partition: [.55, .56, .55] }, OTHER = [.27, .24, .21], GROUND = [.24, .23, .21];
/* sun: where the moon stands; sunny: its light; sky: the night seen through the holes; fill: light that is always there */
export const LIGHT = { sun: unit([.34, .86, .30]), sunny: [.62, .92, 1.5], sky: [.10, .17, .30], fog: .011, fill: [.007, .010, .015] };

const RAYS = Array.from({ length: 40 }, (_, i) => { const y = 1 - 2 * (i + .5) / 40, a = i * 2.399963, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; }), AGAIN = 1.15, SQUARE = 2.2;
const STEP = { x: 1.1, y: 3.4 / 3, z: 1.1 };
/* An empty grid: points in the middle between the main walls and just above every floor; full of the light that is always there */
export function grid(level) {
  const n = [42, 12, 52], count = n[0] * n[1] * n[2]; return { x: -22.55, y: -3.2, z: -51.15, n, size: [(n[0] - 1) * STEP.x, (n[1] - 1) * STEP.y, (n[2] - 1) * STEP.z], sheets: [0, 1, 2].map(c => { const s = new Float32Array(count * 4); for (let i = 0; i < count; i++) s[i * 4] = LIGHT.fill[c] * 3; return s; }) };
}
/* Fills the grid, one row of points after another from the start inwards; yields the layer it is in and whether that is finished. */
export function* bake(level, g) {
  const boxes = lightBoxes(level).filter(b => !b.emit), N = boxes.length, B = new Float64Array(N * 6), { bounds: W } = level, w = Math.ceil((W.x1 - W.x0) / SQUARE), h = Math.ceil((W.z1 - W.z0) / SQUARE), squares = Array.from({ length: w * h }, () => []), hit = { t: 0, k: -1, a: 0 };
  boxes.forEach((b, k) => { B.set([b.x0, b.x1, b.y0, b.y1, b.z0, b.z1], k * 6); for (let j = Math.max(0, Math.floor((b.z0 - W.z0) / SQUARE)); j <= Math.min(h - 1, Math.floor((b.z1 - W.z0) / SQUARE)); j++) for (let i = Math.max(0, Math.floor((b.x0 - W.x0) / SQUARE)); i <= Math.min(w - 1, Math.floor((b.x1 - W.x0) / SQUARE)); i++) squares[j * w + i].push(k); });
  /* the nearest box along a ray: distance, which one, and through which side (0 x, 1 y, 2 z); `any`: is there one at all */
  const cast = (ox, oy, oz, dx, dy, dz, max, any) => {
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); let best = max, bk = -1, ba = 0, i = Math.floor((ox - W.x0) / SQUARE), j = Math.floor((oz - W.z0) / SQUARE); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, wi = Math.abs(ix) * SQUARE, wj = Math.abs(iz) * SQUARE; let ti = (W.x0 + (i + (dx > 0)) * SQUARE - ox) * ix, tj = (W.z0 + (j + (dz > 0)) * SQUARE - oz) * iz;
    while (i >= 0 && j >= 0 && i < w && j < h) {
      for (const k of squares[j * w + i]) {
        const q = k * 6; let p = (B[q] - ox) * ix, u = (B[q + 1] - ox) * ix, a = p < u ? p : u, z = p < u ? u : p, ax = 0; p = (B[q + 2] - oy) * iy; u = (B[q + 3] - oy) * iy; let lo = p < u ? p : u, hi = p < u ? u : p; if (lo > a) { a = lo; ax = 1; } if (hi < z) z = hi; if (a > z) continue;
        p = (B[q + 4] - oz) * iz; u = (B[q + 5] - oz) * iz; lo = p < u ? p : u; hi = p < u ? u : p; if (lo > a) { a = lo; ax = 2; } if (hi < z) z = hi; if (a > z || z < 0 || a >= best || a < 0) continue; best = a; bk = k; ba = ax; if (any) { hit.t = best; hit.k = bk; return true; }
      }
      if (Math.min(ti, tj) >= best) break; if (ti < tj) { i += si; ti += wi; } else { j += sj; tj += wj; }
    }
    hit.t = best; hit.k = bk; hit.a = ba; return bk >= 0;
  };
  /* direct light on a surface; neighbouring rays ask for nearly the same place, so answers are kept per half metre */
  const seen = new Map(), direct = (x, y, z, nx, ny, nz, key) => {
    const id = ((key * 7 + nx + 2 * ny + 3 * nz + 3) * 128 + Math.round(x * 2) + 50) * 32768 + (Math.round(-z * 2) + 12) * 32 + Math.round(y * 2) + 8, was = seen.get(id); if (was) return was; const c = [...LIGHT.fill]; x += nx * .02; y += ny * .02; z += nz * .02;
    for (const l of level.lamps) { if (l.dead) continue; const dx = l.x - x, dy = l.y - .06 - y, dz = l.z - z, d = Math.hypot(dx, dy, dz); if (d > l.reach || dy / d < CONE) continue; const nl = (dx * nx + dy * ny + dz * nz) / d; if (nl <= 0) continue; const far = (d / l.reach) ** 2, k = l.power * nl * clamp((dy / d - CONE) / (SOFT - CONE), 0, 1) * (1 - far * far) ** 2 / (d * d + .3); if (k < .01 || cast(x, y, z, dx / d, dy / d, dz / d, d - .1, true)) continue; for (let j = 0; j < 3; j++) c[j] += l.colour[j] * k; }
    const nl = nx * LIGHT.sun[0] + ny * LIGHT.sun[1] + nz * LIGHT.sun[2]; if (nl > 0 && !cast(x, y, z, ...LIGHT.sun, 40, true)) for (let j = 0; j < 3; j++) c[j] += LIGHT.sunny[j] * nl; seen.set(id, c); return c;
  };
  const [nx, ny, nz] = g.n, at = (a, b, c) => (c * ny + b) * nx + a, [R, G, Bl] = g.sheets, bad = [], done = new Uint8Array(nx * ny * nz);
  for (let c = nz - 1; c >= 0; c--) {
    for (let a = 0; a < nx; a++) {
      for (let b = 0; b < ny; b++) {
        const x = g.x + a * STEP.x, y = g.y + b * STEP.y, z = g.z + c * STEP.z, o = at(a, b, c) * 4, sq = squares[clamp(Math.floor((z - W.z0) / SQUARE), 0, h - 1) * w + clamp(Math.floor((x - W.x0) / SQUARE), 0, w - 1)];
        /* outside, above the roof or in something solid */
        if (!level.solid.some(q => q.kind === 'roof' && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && q.y0 > y) || sq.some(k => { const q = k * 6; return x > B[q] - .02 && x < B[q + 1] + .02 && y > B[q + 2] - .02 && y < B[q + 3] + .02 && z > B[q + 4] - .02 && z < B[q + 5] + .02; })) { bad.push([a, b, c]); continue; }
        const s = new Float64Array(12);
        for (const [dx, dy, dz] of RAYS) {
          const found = cast(x, y, z, dx, dy, dz, 60, false), down = dy < 0 ? (level.base - y) / dy : Infinity; let c0, c1, c2;
          if (down < hit.t) { const e = direct(x + dx * down, level.base, z + dz * down, 0, 1, 0, 999); c0 = e[0] * GROUND[0]; c1 = e[1] * GROUND[1]; c2 = e[2] * GROUND[2]; }
          else if (!found) { if (dy <= 0) continue; [c0, c1, c2] = LIGHT.sky; }
          else { const { t, k, a: ax } = hit, kind = boxes[k].kind, m = PAINT[kind] || OTHER, glow = EMIT[kind], e = direct(x + dx * t, y + dy * t, z + dz * t, ax === 0 ? -Math.sign(dx) : 0, ax === 1 ? -Math.sign(dy) : 0, ax === 2 ? -Math.sign(dz) : 0, k); c0 = e[0] * m[0]; c1 = e[1] * m[1]; c2 = e[2] * m[2]; if (glow) { c0 += glow[0]; c1 += glow[1]; c2 += glow[2]; } }
          s[0] += c0; s[1] += c0 * dx; s[2] += c0 * dy; s[3] += c0 * dz; s[4] += c1; s[5] += c1 * dx; s[6] += c1 * dy; s[7] += c1 * dz; s[8] += c2; s[9] += c2 * dx; s[10] += c2 * dy; s[11] += c2 * dz;
        }
        const f = AGAIN / RAYS.length; [R, G, Bl].forEach((q, n) => { for (let j = 0; j < 4; j++) q[o + j] = s[n * 4 + j] * (j ? 2 * f : f); const l = Math.hypot(q[o + 1], q[o + 2], q[o + 3]), most = .8 * q[o]; if (l > most) for (let j = 1; j < 4; j++) q[o + j] *= most / l; q[o] += LIGHT.fill[n]; }); done[o / 4] = 1;
      }
      yield { c, whole: false };
    }
    yield { c, whole: true };
  }
  /* points inside walls take the mean of their neighbours, or walls would have dark edges */
  for (let pass = 0; pass < 2; pass++) { const now = []; for (const q of bad) { const [a, b, c] = q; if (q.ok) continue; let n = 0; const s = new Float64Array(12); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (let e = -1; e <= 1; e++) { const A = a + e, D = b + v, C = c + u; if (A < 0 || D < 0 || C < 0 || A >= nx || D >= ny || C >= nz || !done[at(A, D, C)]) continue; const o = at(A, D, C) * 4; n++; for (let j = 0; j < 4; j++) { s[j] += R[o + j]; s[4 + j] += G[o + j]; s[8 + j] += Bl[o + j]; } } if (n) now.push([q, s, n]); }
    for (const [q, s, n] of now) { const o = at(...q) * 4; for (let j = 0; j < 4; j++) { R[o + j] = s[j] / n; G[o + j] = s[4 + j] / n; Bl[o + j] = s[8 + j] / n; } q.ok = true; done[o / 4] = 1; } }
}
/* the bounced light at a point, all sides together: for tests */
export const ambient = (g, x, y, z) => { const o = ((Math.round((z - g.z) / STEP.z) * g.n[1] + clamp(Math.round((y - g.y) / STEP.y), 0, g.n[1] - 1)) * g.n[0] + Math.round((x - g.x) / STEP.x)) * 4; return g.sheets.map(s => s[o]); };

/* Which lamps matter from a place: looks around in 72 directions and asks every lamp near what is seen there how much light it
   gives to it. The strongest first; [lamp, share] */
const LOOKS = Array.from({ length: 72 }, (_, i) => { const y = .75 - 1.55 * (i + .5) / 72, a = i * 2.399963, r = Math.sqrt(1 - y * y); return { x: Math.cos(a) * r, y, z: Math.sin(a) * r }; });
export function rank(level, eye, cast, clear) {
  const sum = new Map(); let all = 0;
  for (const f of LOOKS) { const d = Math.max(0, cast(eye.x, eye.y, eye.z, f.x, f.y, f.z, 30) - .05), p = { x: eye.x + f.x * d, y: eye.y + f.y * d, z: eye.z + f.z * d };
    for (const l of level.lamps) { if (l.dead) continue; const x = l.x - p.x, y = l.y - .1 - p.y, z = l.z - p.z, q = Math.hypot(x, y, z); if (q >= l.reach || y < q * CONE) continue; const far = (q / l.reach) ** 2, k = Math.min(3, l.power * clamp((y / q - CONE) / (SOFT - CONE), 0, 1) * (1 - far * far) ** 2 / (q * q + .3)); if (k < .03 || !clear(p, { x: l.x, y: l.y - .1, z: l.z })) continue; sum.set(l, (sum.get(l) || 0) + k); all += k; } }
  return [...sum].map(([l, k]) => [l, k / all]).sort((a, b) => b[1] - a[1]);
}
