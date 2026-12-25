/* How Vantry's looks: an auction house of oxblood, dark green and gilt, left in the middle of a sale. Lots with numbers everywhere, sheets over half of them. plant.js draws with it;
   what stands in the way is drawn as big as it is solid, everything of extras() hangs out of reach or lies flat on a wall or the floor. */
import { box, quad, hex, C, LID } from './shapes.js';
import { pipe, disc, belt, luck } from './house.js';
import { factoryDress } from './dress-factory.js';
import { quayDress } from './dress-quay.js';
import { cells, faces } from './dress-institute.js';
import { UP } from './core/site.js';
import { V, W, IN, FROM, TO, TOP, VANTRY as PLAN } from './core/vantry.js';

const E = 21, WOOD = 15, TILE = 22, METAL = 8, GLOSS = 9;   // materials of glsl.js: enamel, boards, terracotta, painted metal, polished
const blood = hex('#86303c'), wine = hex('#4f1a24'), green = hex('#34604f'), moss = hex('#2f5a4c'), cream = hex('#d9cba9'), gilt = hex('#b98a3a'), old = hex('#7f5f2a'), dark = hex('#1b1a1a'), walnut = hex('#74492c'), oak = hex('#7d5734'), marble = hex('#c9c4b8'), vein = hex('#8f8a80'), sheet = hex('#b9b3a4'), ink = hex('#34566f'), iron = hex('#33393c');
const GLOW = [2.3, 1.45, .6], DIM = [1.2, .72, .28], GLASS = [.05, .065, .07];
const LOOK = {
  'vantry-hall': { wall: [blood, E], floor: [hex('#6d4a30'), WOOD] }, 'vantry-foyer': { wall: [cream, E], floor: [hex('#8d5a48'), TILE] }, 'vantry-foyer-n': { wall: [cream, E], floor: [hex('#5d7068'), TILE] },
  'vantry-west': { wall: [hex('#8a7058'), 10], floor: [hex('#6f6a62'), 6] }, 'vantry-east': { wall: [hex('#6f7f7a'), 10], floor: [hex('#666a68'), 6] },
  'vantry-salon': { wall: [hex('#a8763f'), E], floor: [walnut, WOOD] }, 'vantry-salon-n': { wall: [ink, E], floor: [walnut, WOOD] }, 'vantry-gallery': { wall: [green, E], floor: [hex('#74512f'), WOOD] }, 'vantry-gallery-e': { wall: [hex('#5a4d78'), E], floor: [hex('#74512f'), WOOD] },
};
const STORES = new Set(['vantry-west', 'vantry-east']), PAINTS = [hex('#8a4a2c'), hex('#2f5560'), hex('#9a7a3a'), hex('#5a2c3a'), hex('#46603c'), hex('#c2a878'), hex('#23303c'), hex('#a35a48')], some = (b, k, list) => list[Math.floor(luck(b, k) * list.length) % list.length], longOf = b => b.x1 - b.x0 > b.z1 - b.z0;

/* a picture between two corners of a wall that looks along `axis` towards s: a landscape, a face or fields of colour, in a gilt frame; out: how far the frame stands off */
function picture(o, axis, c, s, a, b, y0, y1, k) {
  const q = { x0: a + k * .37, z0: b + k * 1.7 }, put = (p, r, u, v, d0, d1, col, m = E) => axis === 'x' ? box(o, Math.min(c + s * d0, c + s * d1), u, p, Math.max(c + s * d0, c + s * d1), v, r, col, m) : box(o, p, u, Math.min(c + s * d0, c + s * d1), r, v, Math.max(c + s * d0, c + s * d1), col, m), w = b - a, h = y1 - y0, f = Math.min(.11, w * .1), at = (p, r, u, v, d, col) => put(a + f + (w - 2 * f) * p, a + f + (w - 2 * f) * r, y0 + f + (h - 2 * f) * u, y0 + f + (h - 2 * f) * v, 0, d, col, 0);
  for (const [p, r, u, v] of [[a, b, y0, y0 + f], [a, b, y1 - f, y1], [a, a + f, y0 + f, y1 - f], [b - f, b, y0 + f, y1 - f]]) put(p, r, u, v, 0, .07, gilt, METAL); const g = f * .3; for (const [p, r, u, v] of [[a + g, b - g, y0 + g, y0 + 2 * g], [a + g, b - g, y1 - 2 * g, y1 - g]]) put(p, r, u, v, 0, .085, old, METAL);
  const back = some(q, 1, PAINTS), kind = Math.floor(luck(q, 2) * 3); at(0, 1, 0, 1, .02, back.map(v => v * .55));
  if (kind === 0) { for (let i = 0; i < 6; i++) at(0, 1, i / 9 + .33, (i + 1) / 9 + .33, .024, back.map((v, j) => v * (.6 + i * .16) + [.03, .02, .01][j] * i)); for (let i = 0; i < 7; i++) { const x = i / 7, t = .2 + luck(q, i + 5) * .24; at(x, x + 1 / 7, 0, t, .03, some(q, 9, PAINTS).map(v => v * (.3 + luck(q, i) * .25))); } at(.62, .72, .72, .72 + .1 * w / h, .034, cream); }
  else if (kind === 1) { at(.3, .7, 0, .42, .026, dark); at(.38, .62, .42, .78, .03, hex('#b98d6d')); at(.35, .65, .7, .86, .034, hex('#2c1c14')); at(.44, .56, .3, .42, .034, cream); at(.42, .46, .6, .63, .036, dark); at(.54, .58, .6, .63, .036, dark); }
  else { for (let i = 0; i < 6; i++) { const x = luck(q, i * 3) * .7, y = luck(q, i * 3 + 1) * .7; at(x, x + .16 + luck(q, i + 30) * .14, y, y + .14 + luck(q, i + 40) * .16, .024 + i * .003, some(q, i + 11, PAINTS)); } }
}
/* the number of a lot, a small card with two strokes */
const tag = (o, b, y) => { const c = cells(b, 9)[0]; faces(o, c, .44, .56, y, y + .12, .03, cream, E); faces(o, c, .47, .49, y + .03, y + .09, .034, blood, 0); faces(o, c, .51, .53, y + .03, y + .09, .034, blood, 0); };

const OWN = {
  /* the shaft of the goods lift: a cage of iron through all floors, dark inside; the car is drawn by bout-look.js */
  shaft(o, b) {
    const { x0, x1, z0, z1, y1: h } = b, p = .09; box(o, x0 + .16, 0, z0 + .16, x1 - .16, h, z1 - .16, [.012, .012, .013], 0); for (const x of [x0, x1 - p]) for (const z of [z0, z1 - p]) box(o, x, 0, z, x + p, h, z + p, gilt, METAL); for (const y of [0, 1.05, 2.5, UP - .25, UP + 1.05, UP + 2.5, h - .14]) belt(o, { x0: x0 + .012, x1: x1 - .012, z0: z0 + .012, z1: z1 - .012 }, y, y + .1, y === 2.5 || y === UP + 2.5 ? gilt : iron, METAL, 0);
    for (const [a, c] of [[0, UP - .25], [UP, h]]) for (let i = 1; i < 11; i++) { const x = x0 + (x1 - x0) * i / 11, z = z0 + (z1 - z0) * i / 11; for (const q of [z0 + .04, z1 - .04]) pipe(o, [x, a, q], [x, c, q], .014, iron, METAL, 5); for (const q of [x0 + .04, x1 - .04]) pipe(o, [q, a, z], [q, c, z], .014, iron, METAL, 5); }
    for (const y of [2.62, UP + 2.62]) for (const c of [...cells(b, 9), ...cells({ ...b, x1: b.x0 + (b.z1 - b.z0) - .001 }, 9).map(q => ({ ...b, long: !longOf(b), i: 0 }))]) faces(o, c, .3, .7, y, y + .26, .02, wine, E), faces(o, c, .34, .66, y + .05, y + .21, .03, DIM, 2);
  },
  /* somebody of stone on a plinth, some of them under a sheet */
  statue(o, b) {
    const { x0, x1, z0, z1, y1: h } = b, x = (x0 + x1) / 2, z = (z0 + z1) / 2, r = Math.min(x1 - x0, z1 - z0) / 2; box(o, x0, 0, z0, x1, .12, z1, vein, GLOSS); box(o, x0 + .06, .12, z0 + .06, x1 - .06, .8, z1 - .06, marble, GLOSS); box(o, x0, .8, z0, x1, .9, z1, vein, GLOSS); tag(o, { ...b, x0: x0 + .06, x1: x1 - .06, z0: z0 + .06, z1: z1 - .06 }, .42);
    if (luck(b) < .45) { const S = [[.9, .96], [1.15, .86], [1.5, .78], [1.8, .66], [2.02, .5], [2.2, .34], [2.34, .28], [h, .14]]; for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j < 14; j++) { const p = ([y, w], k) => { const a = k / 14 * 6.28319, f = r * w * (1 + (k % 2 ? .1 : -.06) * (1 - i / 8)); return [x + Math.cos(a) * f, y, z + Math.sin(a) * f]; }, P = [p(S[i], j), p(S[i + 1], j), p(S[i + 1], (j + 1) % 14), p(S[i], (j + 1) % 14)], a = (j + .5) / 14 * 6.28319; quad(o, ...P, [Math.cos(a) * .95, .3, Math.sin(a) * .95], sheet, 0); } return; }
    for (const s of [-1, 1]) { pipe(o, [x + s * .1, .9, z], [x + s * .09, 1.5, z], .095, marble, GLOSS, 10); pipe(o, [x + s * .24, 2, z], [x + s * .3, 1.62, z + .1], .06, marble, GLOSS, 8); pipe(o, [x + s * .3, 1.62, z + .1], [x + s * .12, 1.56, z + .26], .05, marble, GLOSS, 8); } pipe(o, [x, 1.44, z], [x, 1.75, z], .17, marble, GLOSS, 12); pipe(o, [x, 1.72, z], [x, 2.04, z], .22, marble, GLOSS, 12); disc(o, x, 2.04, z, .22, marble); pipe(o, [x, 2, z], [x, 2.14, z], .07, marble, GLOSS, 8); pipe(o, [x, 2.12, z], [x, h - .03, z], .115, marble, GLOSS, 12); pipe(o, [x, h - .03, z], [x, h, z], .08, marble, GLOSS, 12); disc(o, x, h, z, .08, marble); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28319; pipe(o, [x + Math.cos(a) * .2, .9, z + Math.sin(a) * .2], [x + Math.cos(a) * .15, 1.56, z + Math.sin(a) * .15], .05, marble, GLOSS, 6); }
  },
  /* the auctioneer's desk */
  rostrum(o, b) { const { x0, x1, z0, z1, y1: h } = b; box(o, x0, 0, z0, x1, .16, z1, dark, E); box(o, x0 + .05, .16, z0 + .05, x1 - .05, h - .1, z1 - .05, walnut, WOOD); box(o, x0, h - .1, z0, x1, h, z1, oak, GLOSS); for (const c of [...cells(b, .95), ...cells({ ...b, x1: x0 + .01 + (z1 - z0) * .4 }, .95).slice(0, 0)]) { faces(o, c, .1, .9, .28, h - .22, -.02, wine, E); faces(o, c, .1, .9, .28, .32, .0, gilt, METAL); faces(o, c, .1, .9, h - .26, h - .22, .0, gilt, METAL); faces(o, c, .4, .6, .55, .85, .0, gilt, METAL); } },
  /* two rows of chairs, back to back */
  chairs(o, b) {
    const { x0, x1, z0, z1, y1: h } = b, long = longOf(b), l = long ? x1 - x0 : z1 - z0, d = long ? z1 - z0 : x1 - x0, n = Math.round(l / .52), put = (a, e, y0, y1, c, f, col, m) => long ? box(o, x0 + a, y0, z0 + c, x0 + e, y1, z0 + f, col, m) : box(o, x0 + c, y0, z0 + a, x0 + f, y1, z0 + e, col, m);
    for (let i = 0; i < n; i++) { const a = l * i / n + .03, e = l * (i + 1) / n - .03; for (const s of [0, 1]) { const f = (p, q) => s ? [d - q, d - p] : [p, q]; for (const p of [.03, d / 2 - .1]) for (const x of [a, e - .05]) put(x, x + .05, 0, .42, ...f(p, p + .05), gilt, METAL); put(a, e, .42, .52, ...f(.02, d / 2 - .04), blood, 0); put(a, e, .52, h, ...f(d / 2 - .09, d / 2 - .02), gilt, METAL); put(a + .05, e - .05, .6, h - .07, ...f(d / 2 - .11, d / 2 - .02), wine, 0); } }
  },
  /* a case of glass with something precious in it */
  showcase(o, b) {
    const { x0, x1, z0, z1, y1: h } = b, q = luck(b, 4); box(o, x0 + .04, 0, z0 + .04, x1 - .04, .1, z1 - .04, dark, E); box(o, x0, .1, z0, x1, .74, z1, walnut, WOOD); belt(o, b, .68, .76, gilt, METAL, .008); box(o, x0 + .03, .76, z0 + .03, x1 - .03, h - .05, z1 - .03, GLASS, GLOSS); for (const x of [x0, x1 - .04]) for (const z of [z0, z1 - .04]) box(o, x, .76, z, x + .04, h - .04, z + .04, gilt, METAL); box(o, x0, h - .05, z0, x1, h, z1, gilt, METAL); tag(o, b, .36);
    for (const c of cells(b, .6)) { faces(o, c, .3, .7, .78, .8, .0, wine, 0); const col = q < .4 ? GLOW.map(v => v * .5) : q < .7 ? [.2, .9, .75] : [.9, .25, .3]; faces(o, c, .42, .58, .84, .98, .004, col, 2); }
  },
  sofa(o, b) {
    const { x0, x1, z0, z1, y1: h } = b, col = luck(b) < .5 ? moss : blood, deep = col.map(v => v * .7); box(o, x0 + .06, 0, z0 + .06, x1 - .06, .12, z1 - .06, dark, E); box(o, x0, .12, z0, x1, .5, z1, col, 0); const long = longOf(b); long ? box(o, x0 + .02, .5, (z0 + z1) / 2 - .14, x1 - .02, h, (z0 + z1) / 2 + .14, col, 0) : box(o, (x0 + x1) / 2 - .14, .5, z0 + .02, (x0 + x1) / 2 + .14, h, z1 - .02, col, 0); if (long) for (const x of [x0, x1 - .16]) box(o, x, .5, z0, x + .16, .82, z1, deep, 0); else for (const z of [z0, z1 - .16]) box(o, x0, .5, z, x1, .82, z + .16, deep, 0); belt(o, b, .1, .14, gilt, METAL, .006); for (const c of cells(b, .7)) faces(o, c, .04, .96, .2, .46, .012, deep, 0);
  },
  /* lots that wait for their turn: crates, a vase, a rolled carpet, a picture against them */
  lots(o, b) {
    const { x0, x1, z0, z1, y1: h } = b, w = x1 - x0, d = z1 - z0, plank = (a, y, c, e, f, g, col) => { box(o, a, y, c, e, f - LID, g, col, WOOD); const q = { x0: a, x1: e, z0: c, z1: g }; belt(o, q, y + .02, y + .1, col.map(v => v * .6), WOOD, .014); belt(o, q, f - .1, f, col.map(v => v * .6), WOOD, .014); }; const k = luck(b) < .5, rows = h > 2 ? 2 : 1, H = h / rows;
    for (let r = 0; r < rows; r++) { const t = r * H, cut = .45 + luck(b, r + 3) * .15; plank(x0 + .02, t, z0 + .02, x0 + w * cut - .02, t + H * (r === rows - 1 && !k ? .82 : 1), z1 - .02, some(b, r, [oak, hex('#9a7a50'), hex('#6d4e34')])); plank(x0 + w * cut + .02, t, z0 + .02, x1 - .02, t + H * (r === rows - 1 && k ? .82 : 1), z1 - .02, some(b, r + 5, [oak, hex('#9a7a50'), hex('#6d4e34')])); }
    picture(o, 'z', z0 + .02, -1, x0 + w * .1, x0 + w * .75, .06, .98, 3); picture(o, 'x', x1 - .02, 1, z0 + d * .15, z0 + d * .8, .06, .94, 5); tag(o, b, h - .4);
  },
  piano(o, b) {
    const { x0, x1, z0, z1, y1: h } = b, black = [.012, .012, .014], N = 14, S = i => { const t = i / N; return [x0 + (x1 - x0) * t, z0 + .5 + (z1 - z0 - .5) * (t < .35 ? 1 : 1 - Math.pow((t - .35) / .65, 1.6) * .62)]; }; for (const [x, z] of [[x0 + .25, z0 + .4], [x1 - .3, z0 + .5], [x0 + .4, z1 - .35]]) pipe(o, [x, 0, z], [x, .66, z], .07, black, GLOSS, 8);
    for (let i = 0; i < N; i++) { const [xa, za] = S(i), [xb, zb] = S(i + 1); box(o, xa, .62, z0 + .3, xb, h - .16, Math.min(za, zb), black, GLOSS); box(o, xa, h - .05, z0 + .3, xb, h, Math.min(za, zb), black, GLOSS); } box(o, x0, .62, z0, x1, .74, z0 + .34, black, GLOSS); box(o, x0 + .1, .74, z0 + .04, x1 - .1, .77, z0 + .26, cream, GLOSS); for (let i = 0; i < 24; i++) if (![2, 6].includes(i % 7)) { const x = x0 + .13 + i * (x1 - x0 - .26) / 24; box(o, x + .05, .77, z0 + .13, x + .08, .79, z0 + .26, black, 0); } belt(o, { x0: x0 + .02, x1: x1 - .02, z0: z0 + .32, z1: z0 + .5 }, h - .3, h - .27, gilt, METAL, .0); box(o, x0 + .3, .62, z0 + .3, x1 - .5, h - .06, z1 - .75, black, GLOSS);
  },
  /* a wall on feet with a picture on both sides */
  easel(o, b) {
    const { x0, x1, z0, z1, y1: h } = b, long = longOf(b); box(o, x0, .06, z0, x1, h - LID, z1, wine, E); belt(o, b, h - .06, h, gilt, METAL, .004); const m = long ? z0 : x0, n = long ? z1 : x1, a = (long ? x0 : z0) + .3, e = (long ? x1 : z1) - .3; picture(o, long ? 'z' : 'x', m, -1, a, e, .62, h - .28, 7); picture(o, long ? 'z' : 'x', n, 1, a, e, .62, h - .28, 11); for (const q of [.06, .9]) long ? box(o, x0 + (x1 - x0) * q, 0, z0 - .2, x0 + (x1 - x0) * (q + .04), .06, z1 + .2, gilt, METAL) : box(o, x0 - .2, 0, z0 + (z1 - z0) * q, x1 + .2, .06, z0 + (z1 - z0) * (q + .04), gilt, METAL);
  },
};

function extras({ level, at }) {
  const slab = (x0, v0, y0, x1, v1, y1, col, m) => box(at((x0 + x1) / 2, -(v0 + v1) / 2), x0, y0, -v1, x1, y1, -v0, col, m), run = (r, col, m, a, b) => { const [p, q] = [a, b].map(([x, v, y]) => [x, y, -v]); pipe(at((p[0] + q[0]) / 2, (p[2] + q[2]) / 2), p, q, r, col, m, 8); };
  const free = (axis, c, s, a, b, y0, y1) => !level.holes.some(h => { const [w, k] = h.wall.split(' '), [p, q] = w === 'v' ? [h.a, h.b] : [-h.b, -h.a]; return (w === 'v') === (axis === 'z') && Math.abs((w === 'v' ? -k : +k) - c) < .3 && q > a - .2 && p < b + .2 && h.y1 > y0 && h.y0 < y1; }) && !level.solid.some(q => !['wall', 'sill', 'roof', 'earth'].includes(q.kind) && q.y1 > y0 && q.y0 < y1 && (axis === 'x' ? q.x1 > Math.min(c + s * .2, c + s * .5) && q.x0 < Math.max(c + s * .2, c + s * .5) && q.z1 > a && q.z0 < b : q.z1 > Math.min(c + s * .2, c + s * .5) && q.z0 < Math.max(c + s * .2, c + s * .5) && q.x1 > a && q.x0 < b));
  /* pictures wherever there is room for one, closer on the galleries; a brass lamp over each */
  let k = 0; const row = (axis, c, s, from, to, y, step, tall) => { for (let q = from; q + step <= to + .01; q += step) { k++; const g = { x0: q, z0: c + y }, w = step * (.52 + luck(g) * .3), a = q + (step - w) / 2, b = a + w, y0 = y + 1.42, y1 = y0 + tall * (.6 + luck(g, 1) * .4); if (!free(axis, c, s, a - .05, b + .05, y0, y1)) continue; const o = axis === 'x' ? at(c + s * .3, (a + b) / 2) : at((a + b) / 2, c + s * .3); picture(o, axis, c + s * .15, s, a, b, y0, y1, k); const m = (a + b) / 2; if (luck(g, 6) < .5) axis === 'x' ? box(o, Math.min(c + s * .2, c + s * .32), y1 + .08, m - .2, Math.max(c + s * .2, c + s * .32), y1 + .12, m + .2, gilt, METAL) : box(o, m - .2, y1 + .08, Math.min(c + s * .2, c + s * .32), m + .2, y1 + .12, Math.max(c + s * .2, c + s * .32), gilt, METAL); } };
  for (const s of [-1, 1]) { row('x', s * W, -s, -V + .4, -.4, UP, 2.1, 1.5); row('x', s * IN, -s, -TO + .3, -FROM - .3, 0, 2.3, 1.2); row('x', s * IN, -s, -FROM + .2, -.3, UP, 2.1, 1.5); row('x', s * IN, -s, -V + .3, -TO - .2, UP, 2.1, 1.5); row('x', s * IN, s, -FROM + .2, -.3, UP, 2.1, 1.5); row('x', s * IN, s, -V + .3, -TO - .2, UP, 2.1, 1.5); }
  for (const [c, s] of [[0, -1], [-V, 1]]) { row('z', c, s, -IN + .3, IN - .3, UP, 2.4, 1.6); row('z', c, s, -W + .3, -IN - .2, UP, 2.1, 1.4); row('z', c, s, IN + .2, W - .3, UP, 2.1, 1.4); row('z', c, s, -IN + .3, IN - .3, 0, 2.3, 1.1); }
  for (const [c, s] of [[-FROM, -1], [-TO, 1]]) row('z', c, s, -IN + .3, IN - .3, 0, 2.2, 1.1);
  /* the carpet of the hall and of the galleries, a hand above nothing: painted on the floor */
  slab(-1.7, FROM + .3, .004, 1.7, TO - .3, .008, wine, 0); for (const s of [-1, 1]) { slab(s * 1.62 - .05, FROM + .3, .008, s * 1.62 + .05, TO - .3, .011, gilt, 0); const x = s * 9.9; slab(x - .8, 9.2, UP + .004, x + .8, TO - .4, UP + .008, s < 0 ? blood : ink, 0); for (const q of [-.72, .72]) slab(x + q - .04, 9.2, UP + .008, x + q + .04, TO - .4, UP + .011, gilt, 0); }
  /* beams and coffers under the roof, gilt mouldings along the edge of the ring */
  for (let v = 2.2; v < V; v += 2.86) slab(-W + .15, v - .1, TOP - .3, W - .15, v + .1, TOP, walnut, WOOD); for (const x of [-11, -IN, -3.8, 3.8, IN, 11]) slab(x - .1, .15, TOP - .24, x + .1, V - .15, TOP, walnut, WOOD);
  for (const [a, b, c, d] of [[-IN - .012, FROM, -IN + .06, TO], [IN - .06, FROM, IN + .012, TO], [-IN, FROM - .012, IN, FROM + .06], [-IN, TO - .06, IN, TO + .012]]) { slab(a, b, UP - .37, c, d, UP - .02, green, E); slab(a - .012, b - .012, UP - .1, c + .012, d + .012, UP - .05, gilt, METAL); slab(a - .012, b - .012, UP - .385, c + .012, d + .012, UP - .34, gilt, METAL); }
  /* two chandeliers over the hall, around the lamps that light it; they went on burning */
  for (const l of PLAN.lamps.filter(l => l[3] === 'bell')) { const [x, v, y] = l, o = at(x, -v); for (const [r, h, n] of [[1.05, .1, 12], [.68, .52, 8]]) { for (let i = 0; i < n * 2; i++) { const p = q => [x + Math.cos(q / n * 3.14159) * r, y + h, -v + Math.sin(q / n * 3.14159) * r]; pipe(o, p(i), p(i + 1), .028, gilt, METAL, 6); } for (let i = 0; i < n; i++) { const a = i / n * 6.28319, X = x + Math.cos(a) * r, Z = -v + Math.sin(a) * r; pipe(o, [X, y + h, Z], [X, y + h + .13, Z], .02, cream, 0, 6); pipe(o, [X, y + h + .13, Z], [X, y + h + .21, Z], .026, GLOW, 2, 6); pipe(o, [X, y + h, Z], [x, y + 1.15, -v], .01, gilt, METAL, 4); } } }
  /* the stores: pipes and a rail for the hoist */
  for (const s of [-1, 1]) { run(.08, s < 0 ? old : moss, METAL, [s * 13.9, .4, 3], [s * 13.9, V - .4, 3]); run(.05, iron, METAL, [s * 13.6, .4, 3.04], [s * 13.6, V - .4, 3.04]); slab(s * 9.2 - .07, .3, 2.98, s * 9.2 + .07, V - .3, 3.12, iron, METAL); }
}

export const vantryDress = {
  ...factoryDress, look: LOOK, plain: { wall: [hex('#8a7058'), 10], floor: [hex('#6f6a62'), 6] }, crown: undefined, extras, made: { ...factoryDress.made, ...quayDress.made, ...OWN, plate: factoryDress.made.plate }, glass: quayDress.glass, metal: [.14, .12, .10],
  body: { ...factoryDress.body, shaft: [.04, .035, .03], statue: [.5, .48, .44], rostrum: [.12, .07, .05], chairs: [.18, .06, .05], showcase: [.13, .09, .06], sofa: [.08, .08, .06], lots: [.24, .16, .1], piano: [.02, .02, .02], easel: [.12, .05, .05], kiosk: [.1, .13, .1], planter: [.18, .16, .08], roof: [.2, .15, .1] },
  foot(put, f, tint, id) { const w = LOOK[id].wall; if (STORES.has(id)) { put(f, f + .12, [dark, METAL], .02); put(f + .12, f + 1.2, [tint, E]); put(f + 1.2, f + 1.28, [cream, E], .008); return; } put(f, f + .2, [dark, WOOD], .03); put(f + .2, f + 1.06, [walnut, WOOD]); put(f + 1.06, f + 1.14, [oak, WOOD], .035); put(f + 1.14, f + 1.18, [gilt, METAL], .015); put(f + 1.18, f + 1.28, w); },
  paint: { ...factoryDress.paint, metal: E, sill: walnut, top: oak, deckUnder: [cream, WOOD], deckEdge: green, step: walnut, treads: [hex('#6d2430'), hex('#5c1e29')], hand: gilt, bar: hex('#3a2a1c'), roof: [hex('#b59a6a'), WOOD], hole: walnut, frame: walnut, sign: cream, low: gilt, slats: [gilt, old] },
  shine: [[-IN, FROM, IN, TO, 0, .30], [-IN, 0, IN, FROM, 0, .32], [-IN, TO, IN, V, 0, .32], [-W, 0, -IN, V, 0, -1], [IN, 0, W, V, 0, -1], [-W, 0, W, V, UP, .24]],
  grade: { much: 1.1, cold: [.90, .97, 1.12], warm: [1.05, 1, .92] },
};
