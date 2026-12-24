/* How the Cross Dock looks: the materials of the factory, warm in the south and cool in the north. */
import { box, hex, C, LID } from './shapes.js';
import { pipe } from './house.js';
import { factoryDress } from './dress-factory.js';
import { V } from './core/crossdock.js';

const dark = hex('#24282b'), iron = hex('#4a5157'), rust = hex('#8a4526'), green = hex('#3f5e4b'), W = 10.85, TOP = 6.8;
const LOOK = { 'cross-south': { wall: [hex('#a08a72'), 5], floor: [hex('#85796a'), 6] }, 'cross-mid': { wall: [hex('#93928a'), 5], floor: [hex('#74746f'), 6] }, 'cross-north': { wall: [hex('#7d959a'), 5], floor: [hex('#6c787a'), 6] } };
function extras({ at, upright }) {
  /* high windows with the night behind them, on both long sides */
  for (const [c, s] of [[-W, 1], [W, -1]]) for (let q = -V + 1.4; q < -2.4; q += 2.4) { const a = q, b = q + 1.8, o = at(c, (a + b) / 2), r = (u, v, p, w) => box(o, Math.min(c, c + s * .05), u, p, Math.max(c, c + s * .05), v, w, dark, 8); upright(o, 'x', c + s * (.012 + LID), s, a, b, 5, 6.08, [[.030, .052, .095], 2]); r(4.94, 5, a, b); r(6.08, 6.14, a, b); r(5, 6.08, a - .05, a); r(5, 6.08, b, b + .05); r(5, 6.08, (a + b) / 2 - .02, (a + b) / 2 + .02); }
  for (const v of [2.4, 6.6, 11, V - 11, V - 6.6, V - 2.4]) { const o = at(0, -v), h = .6, n = 16, w = 2 * W / n; for (const y of [TOP - .09, TOP - h]) box(o, -W, y, -v - .08, W, y + .09, -v + .08, iron, 8); for (let i = 0; i < n; i++) pipe(o, [-W + i * w, i % 2 ? TOP - .05 : TOP - h, -v], [-W + (i + 1) * w, i % 2 ? TOP - h : TOP - .05, -v], .035, iron, 8, 5); }
  for (const [x, col, r] of [[-10.6, rust, .14], [10.6, green, .14]]) pipe(at(x, -V / 2), [x, 4.5, -.3], [x, 4.5, -V + .3], r, col, 8, 10);
}
export const crossdockDress = { ...factoryDress, look: LOOK, crown: [TOP, [hex('#7d8688'), 11]], extras, shine: [[-60, -60, 60, 60, 0, -1]] };
