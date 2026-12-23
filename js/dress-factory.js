/* How the factory looks: what its areas are made of, and what hangs out of reach there and stops nobody. plant.js draws with it. */
import { box, hex, C, LID } from './shapes.js';
import { pipe } from './house.js';
import { MADE, HANG, BODY, METAL } from './gear.js';

const HIGH = 9.2, TOP = 6.8;
const cream = hex('#d9d2bd'), orange = hex('#d9641e'), dark = hex('#24282b'), iron = hex('#4a5157'), rust = hex('#8a4526'), green = hex('#3f5e4b'), grey = hex('#8d8a82');
/* what an area is made of: wall and floor, [colour, material] */
const LOOK = {
  dock: { wall: [hex('#8d8a82'), 5], floor: [hex('#7d776c'), 6] }, stores: { wall: [hex('#8f6a52'), 10], floor: [hex('#7a7974'), 6] }, control: { wall: [hex('#c9ccc2'), 7], floor: [hex('#7f8a86'), 9] },
  boiler: { wall: [hex('#6a544a'), 10], floor: [hex('#6a625a'), 6] }, hall: { wall: [hex('#93928a'), 5], floor: [hex('#74746f'), 6] }, catwalk: { wall: [hex('#93928a'), 5], floor: [hex('#59626a'), 16] },
  tunnels: { wall: [hex('#7f8378'), 5], floor: [hex('#62655c'), 6] }, packing: { wall: [hex('#8f9690'), 11], floor: [hex('#85807a'), 6] }, foundry: { wall: [hex('#6e5a50'), 10], floor: [hex('#5f5850'), 6] },
}, PLAIN = { wall: [grey, 5], floor: [hex('#74746f'), 6] };


/* { at(x, z): the list of corners of that square, upright: a standing rectangle } */
function extras({ at, upright }) {
  /* high windows with the evening behind them */
  const pane = (axis, c, s, from, to, y0, y1) => { for (let q = from; q < to - 1.8; q += 2.2) { const a = q + .2, b = q + 2, o = axis === 'x' ? at(c, (a + b) / 2) : at((a + b) / 2, c); upright(o, axis, c + s * (.012 + LID), s, a, b, y0, y1, [[.030, .052, .095], 2]); for (const [p, r, u, v] of [[a, b, y0 - .06, y0], [a, b, y1, y1 + .06], [a - .05, a, y0, y1], [b, b + .05, y0, y1], [(a + b) / 2 - .02, (a + b) / 2 + .02, y0, y1], [a, b, (y0 + y1) / 2 - .02, (y0 + y1) / 2 + .02]]) axis === 'x' ? box(o, Math.min(c, c + s * .05), u, p, Math.max(c, c + s * .05), v, r, dark, 8) : box(o, p, u, Math.min(c, c + s * .05), r, v, Math.max(c, c + s * .05), dark, 8); } };
  pane('x', 21.85, -1, -33, -1, 4.6, 6); pane('x', -21.85, 1, -33, -21.5, 4.6, 6); pane('z', -.15, -1, -10, -2, 4.6, 6); pane('z', -.15, -1, 2.2, 10.5, 4.6, 6); pane('z', -46.05, 1, -13.5, 13.5, 5.4, 7.2); pane('x', -14.15, 1, -45.5, -35, 5.4, 7.2); pane('x', 14.15, -1, -45.5, -35, 5.4, 7.2); pane('x', -10.85, 1, -33.5, -13, 7.3, 8.6); pane('x', 10.85, -1, -33.5, -13, 7.3, 8.6);
  /* what carries the roofs, and the pipes under them */
  const truss = (x0, x1, v, y) => { const o = at((x0 + x1) / 2, -v), h = .75; for (const q of [y - .09, y - h]) box(o, x0, q, -v - .08, x1, q + .09, -v + .08, iron, 8); const n = Math.round((x1 - x0) / 1.4), w = (x1 - x0) / n; for (let i = 0; i < n; i++) pipe(o, [x0 + i * w, i % 2 ? y - .05 : y - h, -v], [x0 + (i + 1) * w, i % 2 ? y - h : y - .05, -v], .035, iron, 8, 5); };
  for (const v of [13.4, 17.6, 22, 26.4, 30.8]) truss(-10.85, 10.85, v, HIGH); for (const v of [35.4, 38.4, 41.6, 45]) truss(-14.15, 14.15, v, HIGH); for (const v of [2.2, 6, 9.8]) truss(-10.85, 10.85, v, TOP); for (const v of [3, 7.4, 11.8, 16.2, 20.8, 25, 30.4]) truss(11.15, 21.85, v, TOP); for (const v of [22.2, 26, 30.2]) truss(-21.85, -11.15, v, TOP);
  const line = (r, col, ...pts) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]].map(([x, v, y]) => [x, y, -v]); pipe(at((a[0] + b[0]) / 2, (a[2] + b[2]) / 2), a, b, r, col, 8, 10); } };
  line(.16, rust, [10.6, 12.4, 7], [10.6, 33.9, 7]); line(.1, green, [10.7, 12.4, 6.6], [10.7, 33.9, 6.6]); line(.2, hex('#a8782a'), [-10.55, 12.4, 6.9], [-10.55, 33.9, 6.9]); line(.18, iron, [21.6, .3, 6.3], [21.6, 28, 6.3]); line(.09, rust, [21.65, .3, 3.9], [21.65, 28, 3.9]); line(.18, rust, [-20.1, 23.7, 5.9], [-11.3, 23.7, 5.9]); line(.18, rust, [-20.1, 28.7, 5.9], [-11.3, 28.7, 5.9]); line(.14, iron, [-13.9, 34.4, 5], [-13.9, 45.9, 5]); line(.22, rust, [13.8, 34.4, 5.1], [13.8, 45.9, 5.1]); line(.14, green, [-10.6, .4, 6], [10.6, .4, 6]);
  line(.1, rust, [-17.2, 23.4, -.55], [-4.7, 23.4, -.55]); line(.07, iron, [-17.2, 23.6, -.45], [-4.7, 23.6, -.45]); line(.1, green, [4.6, 24.7, -.55], [14.5, 24.7, -.55]); line(.08, rust, [-10.75, 19, -.5], [-10.75, 23, -.5]);
  /* the crane of the press hall and that of the foundry, on rails along the walls */
  for (const [x, v0, v1, v] of [[10.55, 12.4, 33.9, 27.6], [13.85, 34.4, 45.9, 40]]) { for (const s of [-1, 1]) { const o = at(s * x, -(v0 + v1) / 2); box(o, s * x - .14, 7.75, -v1, s * x + .14, 7.95, -v0, iron, 8); } const o = at(0, -v); for (const d of [-.5, .5]) box(o, -x, 7.95, -v + d - .14, x, 8.35, -v + d + .14, hex('#c98a1e'), 8); box(o, 3, 7.7, -v - .7, 4.4, 8.6, -v + .7, dark, 8); pipe(o, [3.7, 6.3, -v], [3.7, 7.7, -v], .03, dark, 8, 5); box(o, 3.5, 5.9, -v - .16, 3.9, 6.3, -v + .16, C.sun, 8); }
}

export const factoryDress = {
  look: LOOK, plain: PLAIN, made: MADE, hang: HANG, body: BODY, metal: METAL, crown: [TOP, [hex('#7d8688'), 11]], extras,
  /* the foot of a wall that stands on a floor at f: put(from, to, look, how far it comes forward) */
  foot(put, f, tint) { put(f, f + .12, [dark, 8], .02); put(f + .12, f + 1.2, [tint, 8]); put(f + 1.2, f + 1.28, [C.sun, 8], .012); },
  paint: { sill: C.sun, top: grey, deckUnder: [hex('#4a4f52'), 11], lidUnder: [hex('#77776f'), 5], deckEdge: orange, lidEdge: grey, step: hex('#4d565c'), treads: [hex('#7d868a'), hex('#6b7478')], hand: C.sun, bar: iron, roof: [hex('#6e6a64'), 11], hole: rust, frame: iron, low: C.sun, slats: [C.steel, hex('#77848a')], sign: cream },
  /* floors that are wet or polished: [x0, v0, x1, v1, y, how much of a mirror, −1: puddles where material 6 has them] */
  shine: [[-60, -60, 60, 60, 0, -1], [-60, -60, 60, 60, -3.4, -1], [-60, -60, -11.15, 20.75, 3.4, .45]],
  /* the last pass: how much colour is left, the tone of the shadows and of the lights */
  grade: { much: 1.10, cold: [.86, .98, 1.14], warm: [1.03, 1, .96] },
};
