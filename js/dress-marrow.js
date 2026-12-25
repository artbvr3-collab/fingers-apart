/* How the Marrow looks: a freighter of the fifties, painted white and ox-blood, that has stood on dry ground for longer than anybody sailed her. Low red sun on the decks, tungsten
   and pipes below. plant.js draws with it; what stands in the way is drawn as big as it is solid, everything of extras() hangs out of reach or lies beyond the hull. */
import { box, quad, hex, C, LID } from './shapes.js';
import { pipe, disc, belt, luck } from './house.js';
import { drum } from './gear.js';
import { factoryDress } from './dress-factory.js';
import { quayDress } from './dress-quay.js';
import { cisternDress } from './dress-cistern.js';
import { cells, faces } from './dress-institute.js';
import { V, W, TOP, LOW, HULL } from './core/marrow.js';

const E = 21, WOOD = 15, PAINT = 27, SHEETS = 11, RIVET = 8;   // materials of glsl.js: enamel, boards, paint in the weather, corrugated steel, painted metal
const white = hex('#b3ab98'), bone = hex('#b8ad97'), red = hex('#7d3326'), dark = hex('#22272a'), iron = hex('#454d53'), rust = hex('#7a4329'), steel = hex('#8b979d'), teak = hex('#8f6a45'), green = hex('#3c5a50'), sea = hex('#31555f'), brass = hex('#b5843a'), sun = hex('#b98f35'), sand = hex('#a5764c'), dune = hex('#8a5c3c');
const LAMP = [2.3, 1.35, .5], ROOM = [1.3, .72, .26];
const LOOK = {
  'marrow-deck': { wall: [white, PAINT], floor: [teak, WOOD] }, 'marrow-bow': { wall: [white, PAINT], floor: [hex('#7f6a52'), WOOD] },
  'marrow-cabins': { wall: [hex('#c9b48c'), E], floor: [hex('#7a4a35'), 22] }, 'marrow-berths': { wall: [hex('#9fb3ab'), E], floor: [hex('#4e6560'), 22] },
  'marrow-hold': { wall: [hex('#8a5a44'), PAINT], floor: [hex('#6b6862'), 6] },
}, OPEN = new Set(['marrow-deck', 'marrow-bow']);

const OWN = {
  /* the windlass of the anchors: two drums on a bed, the chain over them */
  windlass(o, b) {
    const { x0, x1, z0, z1, y1: h } = b, x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0; box(o, x0, 0, z0, x1, .34, z1, dark, RIVET); belt(o, b, .26, .34, sun, RIVET, .012);
    for (const s of [-1, 1]) { const c = z + s * (z1 - z0) * .27, r = (z1 - z0) * .22; drum(o, 'x', x, 1.18, c, r, w - .7, rust, RIVET, 20); for (const d of [-1, 0, 1]) drum(o, 'x', x + d * (w / 2 - .42), 1.18, c, r + .12, .1, iron, RIVET, 22); for (let i = 0; i < 9; i++) drum(o, 'x', x - w * .34 + i * w * .085, 1.18, c, r + .045, .11, i % 2 ? steel : iron, RIVET, 14); }
    for (const q of [x0, x1 - .16]) { box(o, q, .34, z0 + .1, q + .16, 1.3, z1 - .1, green, RIVET); drum(o, 'x', q + .08, 1.5, z, .48, .2, green, RIVET, 18); drum(o, 'x', q + .08, 1.5, z, .16, .24, brass, RIVET, 12); }
    box(o, x0 + .2, .34, z - .42, x1 - .2, h - .34, z + .42, red, RIVET); box(o, x0 + .05, h - .34, z - .56, x1 - .05, h, z + .56, white, RIVET); for (let i = 0; i < 6; i++) box(o, x0 + .4 + i * .42, 1.2, z - .435, x0 + .62 + i * .42, 1.8, z + .435, dark, RIVET);
  },
  /* a ventilator with its mouth over the deck */
  vent(o, b) {
    const { x0, x1, z0, z1, y1: h } = b, x = (x0 + x1) / 2, z = (z0 + z1) / 2, r = (x1 - x0) / 2, s = x > 0 ? -1 : 1, N = 9; pipe(o, [x, 0, z], [x, .16, z], r, dark, RIVET, 18); pipe(o, [x, .16, z], [x, h - .75, z], r * .84, white, PAINT, 18); for (const y of [.5, 1.3]) pipe(o, [x, y, z], [x, y + .07, z], r * .88, iron, RIVET, 18);
    for (let i = 0; i < N; i++) { const a = i / N * 1.5, c = (i + 1) / N * 1.5, p = t => [x + s * (1 - Math.cos(t)) * r * .55, h - .76 + Math.sin(t) * .3, z]; pipe(o, p(a), p(c + .1), r * .84, white, PAINT, 16); } pipe(o, [x + s * r * .42, h - .56, z], [x + s * r * .96, h - .56, z], r * .92, red, PAINT, 18); pipe(o, [x + s * r * .5, h - .56, z], [x + s * r * .97, h - .56, z], r * .76, [.012, .012, .014], 0, 18); box(o, x - .3, h - .16, z - .3, x + .3, h, z + .3, white, PAINT);
  },
  /* two bollards on one plate, a rope round them in eights */
  bollards(o, b) {
    const { x0, x1, z0, z1, y1: h } = b, x = (x0 + x1) / 2, r = (x1 - x0) / 2 - .02, l = z1 - z0; box(o, x0, 0, z0, x1, .12, z1, dark, RIVET); for (const t of [.22, .78]) { const z = z0 + l * t; pipe(o, [x, .12, z], [x, h - .12, z], r * .86, iron, RIVET, 16); pipe(o, [x, h - .12, z], [x, h, z], r, red, RIVET, 16); disc(o, x, h, z, r, red); for (let i = 0; i < 5; i++) pipe(o, [x, .3 + i * .1, z], [x, .38 + i * .1, z], r * .97, hex('#b89a68'), 0, 14); }
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) pipe(o, [x + s * r * .8 * (i % 2 ? 1 : -1), .34 + i * .1, z0 + l * .22], [x - s * r * .8 * (i % 2 ? 1 : -1), .34 + i * .1, z0 + l * .78], .04, hex('#b89a68'), 0, 5); box(o, x0 + .05, .12, z0 + l * .34, x1 - .05, h - .22, z0 + l * .66, green, RIVET); box(o, x0 + .02, h - .22, z0 + l * .32, x1 - .02, h - .1, z0 + l * .68, white, RIVET);
  },
};

function extras({ level, at, upright }) {
  const slab = (x0, v0, y0, x1, v1, y1, col, m) => box(at((x0 + x1) / 2, -(v0 + v1) / 2), x0, y0, -v1, x1, y1, -v0, col, m), run = (r, col, m, ...p) => { for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]].map(([x, v, y]) => [x, y, -v]); pipe(at((a[0] + b[0]) / 2, (a[2] + b[2]) / 2), a, b, r, col, m, 8); } };
  /* twice: this end and the other one, half round the middle */
  for (const k of [0, 1]) {
    const X = x => k ? -x : x, Y = v => k ? V - v : v, put = (x0, v0, y0, x1, v1, y1, col, m) => slab(Math.min(X(x0), X(x1)), Math.min(Y(v0), Y(v1)), y0, Math.max(X(x0), X(x1)), Math.max(Y(v0), Y(v1)), y1, col, m), line = (r, col, m, ...p) => run(r, col, m, ...p.map(([x, v, y]) => [X(x), Y(v), y])), tone = k ? sea : red;
    /* the bulwark: ribs, a handrail of teak along its top, scuppers */
    for (const s of [-1, 1]) { for (let v = .9; v < 10.8; v += 1.1) { put(s * (W - .15), v - .04, .1, s * (W - .33), v + .04, HULL - .1, white, PAINT); } put(s * (W - .22), 0, HULL, s * (W + .22), 11, HULL + .09, teak, WOOD); put(s * (W - .15), .2, .12, s * (W - .2), 10.8, .3, tone, PAINT); }
    /* the mast with its derrick over the deck, the lamps hang from the boom; wires down to the hull */
    for (const s of [-1, 1]) { line(.15, white, PAINT, [s * 7.9, 5.5, HULL], [s * 7.9, 5.5, 9.4]); for (const v of [.3, 10.7]) line(.018, dark, 0, [s * 7.9, 5.5, 9.2], [s * (W - .1), v, HULL + .1]); put(s * 7.9 - .3, 5.2, 5.7, s * 7.9 + .3, 5.8, 5.95, iron, RIVET); line(.02, dark, 0, [s * 7.9, 5.5, 9.3], [0, 5.5, 6]); }
    line(.09, white, PAINT, [-7.9, 5.5, 9], [7.9, 5.5, 9]); line(.24, white, PAINT, [0, 5.5, 5.8], [0, 5.5, 14.5]); for (const [y, w] of [[10.4, 2.6], [12.4, 1.8]]) line(.07, white, PAINT, [-w, 5.5, y], [w, 5.5, y]); for (const s of [-1, 1]) { line(.014, dark, 0, [s * 2.6, 5.5, 10.4], [0, 5.5, 14.3]); line(.014, dark, 0, [s * 1.8, 5.5, 12.4], [s * 7.9, 5.5, 9.3]); }
    { const o = at(X(0), -Y(5.5)); pipe(o, [X(0), 14.5, -Y(5.5)], [X(0), 14.72, -Y(5.5)], .12, [3, .16, .06], 2, 8); }
    /* the deckhouse in front of the bulkhead: round windows with somebody's light still on, a ladder painted on, lifebelts */
    for (const x of [-9.4, -7.4, -5.6, 5.6, 7.4, 9.4]) { const c = Y(11) + (k ? 1 : -1) * .15, n = k ? -1 : 1, z = -c, o = at(X(x), z), on = luck({ x0: x, z0: k }) < .6; for (const [r, d, col, m] of [[.34, .05, brass, RIVET], [.25, .06, on ? ROOM : [.03, .05, .07], on ? 2 : 9]]) pipe(o, [X(x), 1.95, z], [X(x), 1.95, z + n * d], r, col, m, 18), face(o, X(x), 1.95, z + n * d, r, n, col, m); }
    for (const x of [-1.2, 1.2]) ring(at(X(x), -Y(10.8)), X(x), 1.75, -(Y(10.85) + (k ? .1 : -.1)), tone);
    put(-W, 10.72, LOW + .02, W, 10.85, LOW + .16, tone, PAINT);
    /* over the cabins: a rail, two boats under their davits, vents */
    for (const s of [-1, 1]) { line(.03, white, PAINT, [s * (W - .1), 11.2, LOW + 1.3], [s * (W - .1), 18.4, LOW + 1.3]); for (let v = 11.2; v < 18.5; v += 1.44) line(.022, white, PAINT, [s * (W - .1), v, LOW + .3], [s * (W - .1), v, LOW + 1.3]); const b = { x0: X(s * 7) - .95, x1: X(s * 7) + .95, z0: -Y(k ? 12.6 : 17), z1: -Y(k ? 17 : 12.6), y1: 1.2 }; const own = []; quayDress.made.dinghy(own, { ...b, z0: Math.min(b.z0, b.z1), z1: Math.max(b.z0, b.z1) }); for (let i = 1; i < own.length; i += 10) own[i] += LOW + .3; at(X(s * 7), -Y(14.8)).push(...own); for (const v of [13.2, 16.4]) line(.05, white, PAINT, [s * 9, v, LOW + .3], [s * 9, v, LOW + 2.1], [s * 8.2, v, LOW + 2.6], [s * 7, v, LOW + 2.6]); }
    /* the pipes and the cables of the cabins, under the ceiling */
    line(.09, rust, RIVET, [-10.7, 18.35, 3.1], [10.7, 18.35, 3.1]); line(.06, brass, RIVET, [-10.7, 18.1, 3.14], [10.7, 18.1, 3.14]); line(.05, green, RIVET, [-10.7, 15.75, 3.12], [10.7, 15.75, 3.12]); for (const x of [-10.65, -5.8, -.35, .35, 5.8, 10.65]) line(.05, steel, RIVET, [x, 11.3, 3.1], [x, 15.2, 3.1]);
    for (const s of [-1, 1]) for (const v of [12.4, 13.9, 17]) { const c = X(s * (W - .15)), n = c > 0 ? -1 : 1, o = at(c, -Y(v)); upright(o, 'x', c + n * (.02 + LID), n, -Y(v) - .27, -Y(v) + .27, 1.72, 2.26, [[1.25, .52, .20], 2]); for (const [p, q, a, b] of [[-.34, .34, 1.64, 1.72], [-.34, .34, 2.26, 2.34], [-.34, -.27, 1.72, 2.26], [.27, .34, 1.72, 2.26]]) box(o, Math.min(c, c + n * .06), a, -Y(v) + p, Math.max(c, c + n * .06), b, -Y(v) + q, brass, RIVET); }
    /* the hold: ribs of the hull, a stringer, chains from the hatch, a painted number */
    for (const s of [-1, 1]) { for (const v of [19.8, 21.4, 23]) { put(s * (W - .15), v - .07, 0, s * (W - .42), v + .07, TOP - .5, rust, PAINT); for (let i = 0; i < 5; i++) { const t = i / 5, u = (i + 1) / 5; line(.07, rust, PAINT, [s * (W - .3 - t * t * 1.5), v, TOP - 1.4 + t * 1.2], [s * (W - .3 - u * u * 1.5), v, TOP - 1.4 + u * 1.2]); } } }
    for (const v of [19.8, 21.4, 23]) put(-W + .2, v - .08, TOP - .3, W - .2, v + .08, TOP, iron, PAINT);
    for (const [x, v] of [[-6.5, 20.8], [-3.7, 24.2]]) for (let i = 0; i < 9; i++) line(.026, steel, RIVET, [x + (i % 2) * .03, v, TOP - .1 - i * .16], [x - (i % 2) * .03, v, TOP - .22 - i * .16]);
    for (const s of [-1, 1]) put(s * (W - .15), 18.9, 3.3, s * (W - .24), 23.1, 3.46, sun, PAINT);
    /* her hull under the edge, and what is left of the sea */
    for (const s of [-1, 1]) { put(s * (W + .15), -4.6, -7, s * (W + .3), 23.1, HULL - .5, k ? sea : red, PAINT); }
  }
  /* the bridge house and the funnel over the hold */
  slab(-4.4, 20.4, TOP + .3, -7.6, 25.8, TOP + 2.9, white, PAINT); slab(4.4, 20.4, TOP + .3, 7.6, 25.8, TOP + 2.9, white, PAINT); for (const s of [-1, 1]) for (const n of [-1, 1]) { const x = s * 6, z = -(V / 2) + n * 2.74, o = at(x, z); box(o, x - 1.3, TOP + 1.5, Math.min(z, z - n * .04), x + 1.3, TOP + 2.3, Math.max(z, z + n * .02), [.95, .5, .2], 2); }
  { const o = at(0, -V / 2); pipe(o, [0, TOP + .3, -V / 2], [0, TOP + 6.4, -V / 2], 1.5, red, PAINT, 22); pipe(o, [0, TOP + 4.1, -V / 2], [0, TOP + 5.1, -V / 2], 1.54, white, PAINT, 22); pipe(o, [0, TOP + 6.2, -V / 2], [0, TOP + 6.8, -V / 2], 1.62, dark, PAINT, 22); disc(o, 0, TOP + 6.8, -V / 2, 1.6, [.01, .01, .01]); }
  /* the bed of the sea: dunes to the horizon, other ships that did not get away, a rock */
  const o = at(0, -V / 2), R = [[24, -6.6], [46, -5.4], [80, -3.4], [130, 3], [190, 17]], N = 40; for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < N; j++) { const p = (q, a) => { const [r, y] = R[q], t = a / N * 6.28319; return [Math.sin(t) * r, y + (q ? Math.sin(a * 1.7 + q * 2.1) * (.5 + q * .75) + Math.sin(a * .63 + q) * q * .7 : 0), -V / 2 + Math.cos(t) * r]; }, P = [p(i, j), p(i, j + 1 === N ? 0 : j + 1), p(i + 1, j + 1 === N ? 0 : j + 1), p(i + 1, j)]; quad(o, ...P, [0, 1, 0], i % 2 ? sand : dune, 0); }
  const wreck = (x, v, l, h, turn, col) => { const c = Math.cos(turn), s = Math.sin(turn), p = (a, b, y) => [x + a * c - b * s, y, -v + a * s + b * c], w = l * .13, S = [[-.5, .9, 1], [.25, 1, .92], [.42, .6, 1.1], [.5, .04, 1.3]]; for (let i = 0; i + 1 < S.length; i++) for (const e of [-1, 1]) { const [A, B] = [S[i], S[i + 1]], P = [p(A[0] * l, e * w * A[1] * .6, -7), p(B[0] * l, e * w * B[1] * .6, -7), p(B[0] * l, e * w * B[1], h * B[2]), p(A[0] * l, e * w * A[1], h * A[2])]; quad(o, ...(e > 0 ? P : P.reverse()), [-s * e, 0, c * e], col, PAINT); quad(o, ...(e > 0 ? [...P].reverse() : P.slice().reverse()), [s * e, 0, -c * e], col, PAINT); }
    for (const [a, y, r] of [[-.3, h + 7, .3], [.1, h + 10, .22]]) pipe(o, p(a * l, 0, 0), p(a * l, 0, y), r, dark, PAINT, 6); const [bx, , bz] = p(-.32 * l, 0, 0); box(o, bx - w * .7, 0, bz - w * .7, bx + w * .7, h + 4.5, bz + w * .7, bone, PAINT); };
  wreck(-58, 12, 46, 9, .5, rust); wreck(66, 44, 54, 11, 2.5, hex('#4b3b36')); wreck(30, 112, 40, 9, 1.2, hex('#5a4a44')); wreck(-44, 96, 34, 7, -.6, red); wreck(20, -62, 38, 8, 2.0, hex('#54423a'));
}
/* a round face towards n along z; a lifebelt */
const face = (o, x, y, z, r, n, col, m) => { for (let i = 0; i < 18; i++) { const p = k => { const a = k / 18 * 6.28319; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }, [a, b] = n > 0 ? [i, i + 1] : [i + 1, i]; o.push(x, y, z, 0, 0, n, ...col, m, ...p(a), 0, 0, n, ...col, m, ...p(b), 0, 0, n, ...col, m); } };
const ring = (o, x, y, z, col) => { for (let i = 0; i < 18; i++) { const p = t => [x + Math.cos(t) * .28, y + Math.sin(t) * .28, z]; pipe(o, p(i / 18 * 6.28319), p((i + 1) / 18 * 6.28319), .06, Math.floor(i / 4.5) % 2 ? white : col, E, 7); } };

export const marrowDress = {
  ...factoryDress, look: LOOK, plain: { wall: [bone, PAINT], floor: [hex('#6b6862'), 16] }, out: { floor: [hex('#6e5b49'), WOOD], dawn: true }, top: [hex('#7d6a55'), WOOD], crown: undefined, extras,
  made: { ...factoryDress.made, ...quayDress.made, bunk: cisternDress.made.bunk, table: cisternDress.made.table, lockers: cisternDress.made.lockers, cabinet: cisternDress.made.cabinet, pipestack: cisternDress.made.pipestack, plate: factoryDress.made.plate, ...OWN }, hang: factoryDress.hang, glass: quayDress.glass, metal: factoryDress.metal,
  body: { ...factoryDress.body, cargo: [.28, .19, .11], drums: [.14, .12, .1], bunk: [.18, .14, .1], table: [.2, .13, .07], lockers: [.17, .1, .04], cabinet: [.05, .08, .07], pipestack: [.1, .06, .04], windlass: [.2, .11, .08], vent: [.5, .46, .38], bollards: [.12, .1, .08], boiler: [.16, .1, .07] },
  foot(put, f, tint, id) { const w = LOOK[id].wall; if (OPEN.has(id)) { put(f, f + .14, [dark, PAINT], .03); put(f + .14, f + .9, [tint, PAINT]); put(f + .9, f + .98, [white, PAINT], .012); put(f + .98, f + 1.28, w); return; } put(f, f + .12, [dark, E], .02); put(f + .12, f + 1.16, [tint, id === 'marrow-hold' ? PAINT : E]); put(f + 1.16, f + 1.24, [id === 'marrow-hold' ? sun : brass, E], .012); put(f + 1.24, f + 1.28, w); },
  paint: { ...factoryDress.paint, sill: teak, top: teak, deckUnder: [rust, SHEETS], deckEdge: sun, step: iron, treads: [hex('#7d868a'), hex('#6b7478')], hand: brass, bar: white, roof: [hex('#a39a86'), PAINT], hole: rust, frame: hex('#6a4a34'), sign: white, low: sun, slats: [steel, iron] },
  shine: [[-W, 11, W, 18.7, 0, .30], [-W, 27.5, W, 35.2, 0, .30], [-W, 18.7, W, 27.5, 0, -1]],
  grade: { much: 1.12, cold: [.90, .96, 1.12], warm: [1.06, 1, .91] },
};
