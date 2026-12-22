/* Meshes built in code: the pool and what stands around it, the buoy, simple solids. Colours are linear. */
import { SIZE } from './core/rooms.js';
import { floor, slope, HALF_X, HALF_Z, RIM, BLOCKS } from './core/world.js';
export const hex = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
export const C = { tile: hex('#d3e9e6'), aqua: hex('#3f98a3'), navy: hex('#12345b'), red: hex('#e23d28'), sun: hex('#f2b820'), white: hex('#f6f7f2'), deck: hex('#c9cfc6'), grass: hex('#6f8f5a'), skin: hex('#c98f6b'), steel: hex('#8a979e') };

const tri = (o, a, b, c, n, col, m) => { for (const p of [a, b, c]) o.push(...p, ...n, ...col, m); };
const quad = (o, a, b, c, d, n, col, m = 0) => { tri(o, a, b, c, n, col, m); tri(o, a, c, d, n, col, m); };
export function box(o, x0, y0, z0, x1, y1, z1, col, m = 0, top = col) {
  quad(o, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], top, m); quad(o, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], col, m);
  quad(o, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col, m); quad(o, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], col, m);
  quad(o, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], col, m); quad(o, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col, m);
}
/* A turned solid: [radius, height, colour of the band above]. */
export function lathe(points, sides = 28) {
  const o = []; for (let k = 0; k + 1 < points.length; k++) { const [r0, y0, col] = points[k], [r1, y1] = points[k + 1], L = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / L, nr = (y1 - y0) / L;
    for (let i = 0; i < sides; i++) { const at = (j, r, y) => { const a = j / sides * 2 * Math.PI; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, n = j => { const a = j / sides * 2 * Math.PI; return [Math.cos(a) * nr, ny, Math.sin(a) * nr]; };
      const P = [at(i, r0, y0), at(i, r1, y1), at(i + 1, r1, y1), at(i + 1, r0, y0)], N = [n(i), n(i), n(i + 1), n(i + 1)]; for (const j of [0, 1, 2, 0, 2, 3]) o.push(...P[j], ...N[j], ...col, 0); } }
  return o;
}
/* A ball whose upper half carries mark 1: the shader stretches it into a capsule. */
export function capsule(sides = 14, rings = 5) {
  const o = [], v = (i, j, e) => { const a = i / sides * 2 * Math.PI, b = j / rings * Math.PI / 2; return [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b), e]; }, push = q => { for (const k of [0, 1, 2, 0, 2, 3]) { const [x, y, z, e] = q[k]; o.push(x, y, z, x, y, z, 1, 1, 1, e); } };
  for (let i = 0; i < sides; i++) { for (let j = 0; j < rings; j++) { push([v(i, j, 1), v(i, j + 1, 1), v(i + 1, j + 1, 1), v(i + 1, j, 1)]); push([v(i, -j - 1, 0), v(i, -j, 0), v(i + 1, -j, 0), v(i + 1, -j - 1, 0)]); } push([v(i, 0, 0), v(i, 0, 1), v(i + 1, 0, 1), v(i + 1, 0, 0)]); }
  return o;
}
export const cube = (col = [1, 1, 1]) => { const o = []; box(o, -.5, -.5, -.5, .5, .5, .5, col); return o; };
export const BUOY = [[.02, .0, C.navy], [.26, .04, C.navy], [.4, .28, C.navy], [.46, .46, C.red], [.47, .74, C.white], [.45, .98, C.red], [.36, 1.24, C.red], [.2, 1.4, C.navy], [.15, 1.46, C.navy], [.15, 1.56, C.navy], [.02, 1.6, C.navy], [0, 1.6, C.navy]];

/* a beach ball for the precise shots, radius 1 */
export const BEACH = Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - .5) * Math.PI; return [Math.max(0, Math.cos(a)), Math.sin(a), i < 1 || i > 10 ? C.navy : (i >> 1) % 2 ? C.red : C.white]; });
/* its bigger yellow sister, for the SMG */
export const YELLOW = BEACH.map(([r, y], i) => [r, y, i === 5 || i === 6 ? C.navy : C.sun]);

/* depth marks on the walls: one canvas, one row per mark */
export const MARKS = ['1.4 m', '2.2 m', '3.2 m', 'NO DIVING'];
export function markCanvas() { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; MARKS.forEach((t, i) => { let s = 104; do g.font = `700 ${s -= 4}px "Avenir Next", Bahnschrift, "Segoe UI", sans-serif`; while (g.measureText(t).width > 480); g.fillText(t, 256, 64 + i * 128); }); return c; }

export function pool() {
  const o = [], N = 60, X = HALF_X, Z = HALF_Z, z = i => -Z + i / N * 2 * Z;
  for (let i = 0; i < N; i++) { const a = z(i), b = z(i + 1), ya = floor(0, a), yb = floor(0, b), n = k => { const s = slope(k), l = Math.hypot(1, s); return [0, 1 / l, -s / l]; };
    const P = [[-X, ya, a], [-X, yb, b], [X, yb, b], [X, ya, a]], Q = [n(a), n(b), n(b), n(a)]; for (const j of [0, 1, 2, 0, 2, 3]) o.push(...P[j], ...Q[j], ...C.tile, 1);
    for (const s of [-1, 1]) { quad(o, [s * X, ya, a], [s * X, yb, b], [s * X, 2, b], [s * X, 2, a], [-s, 0, 0], C.tile, 1); quad(o, [s * X, 2, a], [s * X, 2, b], [s * X, 2.25, b], [s * X, 2.25, a], [-s, 0, 0], C.navy, 1); quad(o, [s * X, 2.25, a], [s * X, 2.25, b], [s * X, RIM, b], [s * X, RIM, a], [-s, 0, 0], C.tile, 1); } }
  const wall = C.tile; for (const s of [-1, 1]) { const y = floor(0, s * Z); quad(o, [-X, y, s * Z], [X, y, s * Z], [X, 2, s * Z], [-X, 2, s * Z], [0, 0, -s], wall, 1); quad(o, [-X, 2, s * Z], [X, 2, s * Z], [X, 2.25, s * Z], [-X, 2.25, s * Z], [0, 0, -s], C.navy, 1); quad(o, [-X, 2.25, s * Z], [X, 2.25, s * Z], [X, RIM, s * Z], [-X, RIM, s * Z], [0, 0, -s], wall, 1); }
  /* marks */
  const mark = (row, at, w, s, side) => { const u = [[0, 1 - row / 4 - .25], [1, 1 - row / 4 - .25], [1, 1 - row / 4], [0, 1 - row / 4]], y0 = 1.05, y1 = 1.05 + w / 4, P = side === 'x' ? [[s * (X - .012), y0, at + s * w / 2], [s * (X - .012), y0, at - s * w / 2], [s * (X - .012), y1, at - s * w / 2], [s * (X - .012), y1, at + s * w / 2]].map(p => s > 0 ? [p[0], p[1], 2 * at - p[2]] : [p[0], p[1], 2 * at - p[2]]) : [[at + s * w / 2, y0, s * (Z - .012)], [at - s * w / 2, y0, s * (Z - .012)], [at - s * w / 2, y1, s * (Z - .012)], [at + s * w / 2, y1, s * (Z - .012)]];
    const n = side === 'x' ? [-s, 0, 0] : [0, 0, -s]; for (const j of [0, 1, 2, 0, 2, 3]) o.push(...P[j], ...n, ...u[j], .5, 3); };
  for (const s of [-1, 1]) { mark(0, 16, 3.2, s, 'x'); mark(1, 0, 3.2, s, 'x'); mark(2, -16, 3.2, s, 'x'); } mark(3, 0, 6, 1, 'z'); mark(2, 0, 3.6, -1, 'z');
  /* rim, deck, lawn */
  const D = 9; for (const [x0, z0, x1, z1] of [[-X - .5, -Z - .5, -X, Z + .5], [X, -Z - .5, X + .5, Z + .5], [-X, -Z - .5, X, -Z], [-X, Z, X, Z + .5]]) box(o, x0, RIM - .3, z0, x1, RIM + .1, z1, C.white);
  for (const [x0, z0, x1, z1] of [[-X - D, -Z - D, -X - .5, Z + D], [X + .5, -Z - D, X + D, Z + D], [-X - .5, -Z - D, X + .5, -Z - .5], [-X - .5, Z + .5, X + .5, Z + D]]) box(o, x0, RIM - .3, z0, x1, RIM, z1, C.deck);
  for (const [x0, z0, x1, z1] of [[-90, -90, -X - D, 90], [X + D, -90, 90, 90], [-X - D, -90, X + D, -Z - D], [-X - D, Z + D, X + D, 90]]) box(o, x0, RIM - .5, z0, x1, RIM - .1, z1, C.grass);
  /* stands on the left, a diving tower at the deep end, trees and masts to find the way by */
  for (let i = 0; i < 6; i++) box(o, -X - D - 1.4 * i - 1.4, RIM - .3, -18, -X - D - 1.4 * i, RIM + .55 * (i + 1), 18, C.white, 0, i % 2 ? C.aqua : C.white);
  box(o, -2.6, RIM, -Z - 6, -1.9, 12, -Z - 5, C.white); box(o, 1.9, RIM, -Z - 6, 2.6, 12, -Z - 5, C.white); for (const [y, w] of [[6, 1.8], [9, 1.8], [12, 2.6]]) { box(o, -w, y, -Z - 6.4, w, y + .22, -Z + .6, C.white, 0, C.aqua); box(o, -w, y + .22, -Z - 6.4, -w + .06, y + 1.1, -Z - .8, C.sun); box(o, w - .06, y + .22, -Z - 6.4, w, y + 1.1, -Z - .8, C.sun); }
  for (const x of [-X - 3, X + 3]) for (const q of [-27, 27]) { box(o, x - .12, RIM, q - .12, x + .12, 15, q + .12, C.steel); box(o, x - 1.4, 14.4, q - .2, x + 1.4, 15.6, q + .2, C.white); }
  for (let i = 0; i < 46; i++) { const a = i * 2.399, r = 46 + (i * 37 % 34), x = Math.cos(a) * r * .8, q = Math.sin(a) * r, h = 5 + i * 13 % 6; if (x < -20 && Math.abs(q) < 24) continue; const g = C.grass.map(k => k * (.45 + (i % 5) * .08)); const P = lathe([[.25, 0, C.steel], [.25, 1.6, g], [1.9, 2.2, g], [2.3, h * .55, g], [1.3, h * .85, g], [0, h, g]], 9); for (let k = 0; k < P.length; k += 10) { P[k] += x; P[k + 1] += RIM; P[k + 2] += q; } o.push(...P); }
  /* flags over the lanes */
  for (const q of [-10, 14]) { box(o, -X - .3, 5.32, q - .01, X + .3, 5.34, q + .01, C.navy); for (const s of [-1, 1]) box(o, s * (X + .3) - .05, RIM, q - .05, s * (X + .3) + .05, 5.4, q + .05, C.steel); for (let i = 0; i < 50; i++) { const x = -X + (i + .5) * .5, c = [C.red, C.white, C.sun, C.white][i % 4]; for (const n of [1, -1]) tri(o, [x - .17, 5.32, q], [x + .17, 5.32, q], [x, 4.92, q], [0, 0, n], c, 0); } }
  for (const b of BLOCKS) { const t = Math.min(.1, .1); box(o, b.x0, b.y0, b.z0, b.x1, b.y1 - t, b.z1, C.aqua, 1); box(o, b.x0 - .03, b.y1 - t, b.z0 - .03, b.x1 + .03, b.y1, b.z1 + .03, C.white); }
  return o;
}

/* the building of the rooms: tiles with a navy line, a coloured foot that changes from room to room, beams instead of a ceiling */
export function house(level) {
  const o = [], foot = [C.aqua, hex('#7fb7a6'), hex('#5f8fb8')], line = SIZE.low, { high } = SIZE;
  const wall = (b, col) => { box(o, b.x0, 0, b.z0, b.x1, line, b.z1, col, 1); box(o, b.x0 - .012, line, b.z0 - .012, b.x1 + .012, line + .09, b.z1 + .012, C.navy); box(o, b.x0, line + .09, b.z0, b.x1, high, b.z1, C.tile, 1, C.white); };
  /* a shutter that stopped half way: slats, a heavy white rail at the bottom to see where the gap begins; tiles above */
  const shutter = b => { const top = 2.75, rail = .13; box(o, b.x0 - .03, b.y0, b.z0 - .03, b.x1 + .03, b.y0 + rail, b.z1 + .03, C.white); box(o, b.x0, b.y0 + rail, b.z0, b.x1, b.y0 + rail + .07, b.z1, C.navy); for (let y = b.y0 + rail + .07, i = 0; y < top - .01; y += .11, i++) box(o, b.x0 + (i % 2) * .025, y, b.z0 + (i % 2) * .025, b.x1 - (i % 2) * .025, Math.min(top, y + .11), b.z1 - (i % 2) * .025, i % 2 ? C.steel : hex('#a9b9bd')); box(o, b.x0, top, b.z0, b.x1, high, b.z1, C.tile, 1, C.white); };
  for (const r of level.rooms) {
    const col = foot[r.i % 3], X = r.w; quad(o, [-X, 0, r.z0], [-X, 0, r.z1], [X, 0, r.z1], [X, 0, r.z0], [0, 1, 0], C.tile, 4);
    for (const b of [...r.front, ...r.solids]) if (b.kind === 'head') box(o, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, C.tile, 1, C.white); else if (b.kind === 'under') shutter(b); else if (b.kind === 'low') { box(o, b.x0, 0, b.z0, b.x1, b.y1 - .1, b.z1, C.aqua, 1); box(o, b.x0 - .03, b.y1 - .1, b.z0 - .03, b.x1 + .03, b.y1, b.z1 + .03, C.white); } else wall(b, col);
    for (let z = r.z1 - 1.7; z > r.z0 + .5; z -= 2.6) box(o, -X, high - .02, z - .07, X, high + .16, z + .07, C.white);
  }
  for (const { box: b, z } of level.gates) {   // thick white frames, tiles over a door
    const door = b.y1 === SIZE.doorHigh, y = door ? 0 : line; if (door) box(o, b.x0, b.y1, z - .15, b.x1, high, z + .15, C.tile, 1, C.white);
    for (const x of [b.x0, b.x1]) box(o, x - .07, y, z - .24, x + .07, b.y1 + .07, z + .24, C.white); box(o, b.x0 - .07, b.y1 - .07, z - .24, b.x1 + .07, b.y1 + .07, z + .24, C.white);
  }
  return o;
}
