/* How the shooting range looks: the materials of the factory, a colour for each of its three parts, and the distances on the wall of the lane. */
import { box, hex, SHEET } from './shapes.js';
import { pipe } from './house.js';
import { factoryDress } from './dress-factory.js';
import { V, WEST, EAST, MID, TOP, LINE, MARKS } from './core/proving.js';

const iron = hex('#4a5157'), rust = hex('#8a4526'), green = hex('#3f5e4b');
const LOOK = { 'proving-lane': { wall: [hex('#a08a72'), 5], floor: [hex('#85796a'), 6] }, 'proving-vaults': { wall: [hex('#7d959a'), 5], floor: [hex('#6c787a'), 6] }, 'proving-climbs': { wall: [hex('#93928a'), 5], floor: [hex('#74746f'), 6] } };
function extras({ at, plate }) {
  for (const far of MARKS) { const z = -(LINE + far); plate('x', WEST, 1, z, 2.1, 1.7, SHEET.far[far]); plate('x', MID, -1, z, 2.1, 1.7, SHEET.far[far]); }
  for (let v = 3.3; v < V - 1; v += 5.5) for (const [x0, x1] of [[WEST + .15, 0], [0, EAST - .15]]) { const h = .6, n = 12, w = (x1 - x0) / n, o = at((x0 + x1) / 2, -v); for (const y of [TOP - .09, TOP - h]) box(o, x0, y, -v - .08, x1, y + .09, -v + .08, iron, 8); for (let i = 0; i < n; i++) pipe(o, [x0 + i * w, i % 2 ? TOP - .05 : TOP - h, -v], [x0 + (i + 1) * w, i % 2 ? TOP - h : TOP - .05, -v], .035, iron, 8, 5); }
  for (const [x, col] of [[WEST + .4, rust], [EAST - .4, green]]) for (let v = .3; v < V - 1; v += 11) pipe(at(x, -v - 5), [x, 5.4, -v], [x, 5.4, -Math.min(V - .3, v + 11)], .14, col, 8, 10);
}
export const provingDress = { ...factoryDress, look: LOOK, crown: [TOP - 1, [hex('#7d8688'), 11]], extras, shine: [[-60, -60, 60, 60, 0, -1]] };
