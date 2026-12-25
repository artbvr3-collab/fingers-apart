/* Grey Field: a plain test map, not one of the menu's buildings. It is there to try out what the big levels need (notes/plan-T-552.md): a place
   four times as large as the others with a yard of 44 x 55 m under the open sky, four buildings and four lots around it, a backpack, finite
   ammunition and crates (`pack`). The tables are those of site.js. The southern half is written down; the northern one is the same turned by half a circle. */
import { UP, SLAB } from './site.js';
import { WARM, PALE, COLD, unit } from './site-light.js';

const W = 44, V = 99, TOP = 6.8, LOW = UP - SLAB;
const turnBox = ([kind, a, b, c, d, ...more]) => [kind, -c, V - d, -a, V - b, ...more], turnRect = ([a, b, c, d, ...more]) => [-c, V - d, -a, V - b, ...more], both = (list, turn) => list.flatMap(q => [q, turn(q)]);
const turnLine = line => { const [axis, at] = line.split(' '); return axis === 'v' ? `v ${V - at}` : `x ${-at || 0}`; }, turnSpan = (line, a, b) => line[0] === 'v' ? [-b, -a] : [V - b, V - a];

/* what one hides behind, and on which side of it (n, s, e, w): behind low things one crouches, from behind high ones one steps out past a corner */
const behind = ([, a, b, c, d, h, y = 0], side) => {
  const low = h < 1.5, x = (a + c) / 2, v = (b + d) / 2, o = .65; if (low) return [...({ n: [x, d + o], s: [x, b - o], e: [c + o, v], w: [a - o, v] })[side], 'low', ...(y ? [y] : [])];
  return [...({ n: [c - .5, d + o, c + .8, d + o], s: [a + .5, b - o, a - .8, b - o], e: [c + o, b + .5, c + o, b - .8], w: [a - o, d - .5, a - o, d + .8] })[side], ...(y ? [y] : [])];
};
const AREAS = [
  { id: 'grey-gate', twin: 'grey-north', name: ['Gate House', 'North House'], rect: [-11, 0, 11, 22], at: [0, 11], tint: '#7d6a2a', doors: [], cover: [
    [['crate', -6, 6, -4.2, 7.2, 1.2], 'n'], [['crate', 3.5, 9, 5.3, 10.2, 1.2], 'n'], [['stack', -7, 12.6, -5, 14.4, 2.4], 'n'], [['barrier', 2, 15.6, 4.6, 16.1, 1.1], 'n'], [['crate', 7.6, 17.4, 9.4, 18.6, 1.2], 'n'], [['crate', -8.6, 18, -6.8, 19.2, 1.2], 'n']] },
  { id: 'grey-yard', twin: 'grey-field', name: ['South Yard', 'North Yard'], rect: [-22, 22, 22, 49.5], at: [2, 33], tint: '#2f7f80', crowd: .6, few: 2, cover: [
    [['container', -16, 27, -10, 29.6, 2.7], 'n'], [['container', 6, 30, 8.6, 36, 2.7], 'e'], [['container', -6, 36, -3.4, 42, 2.7], 'w'], [['container', -18, 38, -15.4, 44, 2.7], 'e'], [['stack', 14, 40, 16, 42, 2.4], 'n'], [['crate', 0, 29, 1.8, 30.2, 1.2], 'n'],
    [['crate', -12, 34, -10.2, 35.2, 1.2], 'n'], [['crate', 2, 43, 3.8, 44.2, 1.2], 'n'], [['barrier', 12, 27, 14.6, 27.5, 1.1], 'n'], [['barrier', -11, 45.5, -8.4, 46, 1.1], 'n'], [['crate', 18, 46, 19.8, 47.2, 1.2], 's']] },
  { id: 'grey-tank', twin: 'grey-fence', name: ['Tank Lot', 'Fence Lot'], rect: [-W, 0, -11, 22], at: [-22, 10], tint: '#a8482c', cover: [
    [['container', -40, 4, -34, 6.6, 2.7], 'n'], [['container', -28, 11, -25.4, 17, 2.7], 'w'], [['crate', -20, 6, -18.2, 7.2, 1.2], 'w'], [['stack', -34, 13, -31.6, 15, 2.4], 'w'], [['barrier', -21, 14, -18.4, 14.5, 1.1], 'n'], [['crate', -38, 16, -36.2, 17.2, 1.2], 'w']] },
  { id: 'grey-coach', twin: 'grey-back', name: ['Coach Lot', 'Back Lot'], rect: [11, 0, W, 44], at: [27, 26], tint: '#3f5e4b', crowd: .4, cover: [
    [['container', 17, 6, 19.6, 12, 2.7], 'e'], [['container', 28, 10, 34, 12.6, 2.7], 'n'], [['container', 37, 22, 39.6, 28, 2.7], 'e'], [['stack', 27, 19, 29, 21, 2.4], 'n'], [['crate', 22, 14, 23.8, 15.2, 1.2], 'e'], [['crate', 38, 14, 39.8, 15.2, 1.2], 'n'], [['barrier', 30, 29, 33, 29.5, 1.1], 'n'], [['crate', 26, 35, 27.8, 36.2, 1.2], 'e'], [['container', 33, 35, 39, 37.6, 2.7], 'n']] },
  { id: 'grey-store', twin: 'grey-pipes', name: ['Long Store', 'Pipe Store'], rect: [-W, 22, -22, 55], at: [-26, 38], tint: '#a8622a', crowd: .3, cover: [
    [['stack', -29, 32, -27, 34, 2.4], 'n'], [['crate', -27, 41, -25.2, 42.2, 1.2], 'n'], [['stack', -31, 46.4, -29, 48.4, 2.4], 'n'], [['crate', -39, 27, -37.2, 28.2, 1.2], 'n'], [['barrier', -36, 25.4, -33.4, 25.9, 1.1], 'n'], [['crate', -40, 38, -38.2, 39.2, 1.2], 'n'], [['crate', -37, 48, -35.2, 49.2, 1.2], 'n'],
    [['crate', -38, 41, -36.2, 42.2, 1.2, UP], 'n'], [['crate', -42, 50, -40.2, 51.2, 1.2, UP], 'n']] },
];
const turnSpot = s => { const n = s.filter(q => q !== 'low'), y = n.length % 2 ? [n.pop()] : [], p = []; for (let i = 0; i < n.length; i += 2) p.push(-n[i], V - n[i + 1]); return [...p, ...(s.includes('low') ? ['low'] : []), ...y]; };
const area = ({ id, twin, name, cover, at, rect, ...z }, far) => ({ ...z, id: far ? twin : id, name: name[+far], rect: [...(far ? turnRect(rect) : rect), -.1, 12], at: far ? [-at[0], V - at[1]] : at, doors: far ? (z.doors || []).map(([x, v]) => [-x, V - v]) : z.doors || [], crowd: z.crowd || 0, spots: cover.map(([t, side]) => behind(t, side)).map(s => far ? turnSpot(s) : s) });
/* the yard comes first: where it lies over a lot, it counts */
const ORDER = ['grey-gate', 'grey-yard', 'grey-store', 'grey-tank', 'grey-coach'], ZONES = ORDER.map(id => AREAS.find(a => a.id === id)).flatMap(a => [area(a, false), area(a, true)]);
const twinOf = id => { for (const a of AREAS) { if (a.id === id) return a.twin; if (a.twin === id) return a.id; } return id; };

const HOLES = [['start', 'v 0', -1, 1, 0, 0, { gate: true }], ['exit', `v ${V}`, -1, 1, 0, 0, { gate: true }], ...[
  ['gate-yard', 'v 22', -1.5, 1.5, 'grey-gate', 'grey-yard'], ['gate-tank', 'x -11', 15.4, 17.6, 'grey-gate', 'grey-tank'], ['gate-coach', 'x 11', 5, 7.2, 'grey-gate', 'grey-coach'],
  ['store-yard', 'x -22', 26, 29, 'grey-store', 'grey-yard'], ['store-field', 'x -22', 51, 53.6, 'grey-store', 'grey-field'], ['store-tank', 'v 22', -32, -29.4, 'grey-store', 'grey-tank'], ['store-back', 'v 55', -30, -27, 'grey-store', 'grey-back'], ['store-view', 'x -22', 36, 38.4, 'grey-store', 'grey-yard', { kind: 'window' }],
].flatMap(([id, wall, a, b, from, to, o]) => [[id, wall, a, b, from, to, o], [`${id}-2`, turnLine(wall), ...turnSpan(wall, a, b), twinOf(from), twinOf(to), o]])];
const WALLS = [['v 0', -W, W, 0, TOP], [`v ${V}`, -W, W, 0, TOP], [`x ${-W}`, 0, V, 0, TOP], [`x ${W}`, 0, V, 0, TOP],
  ...[['v 22', -11, 11, 0, TOP], ['x -11', 0, 22, 0, TOP], ['x 11', 0, 22, 0, TOP], ['x -22', 22, 55, 0, TOP], ['v 22', -W, -22, 0, TOP], ['v 55', -W, -22, 0, TOP], ['v -4.4', -3.3, 3.3, 0, UP], ['x -3.3', -4.4, 0, 0, UP], ['x 3.3', -4.4, 0, 0, UP]]
    .flatMap(([line, a, b, ...y]) => [[line, a, b, ...y], [turnLine(line), ...turnSpan(line, a, b), ...y]])];
const STAIRS = [[-42.5, -40.7, 'v', 33 - UP / .6, 1, 0], [40.7, 42.5, 'v', V - 33 + UP / .6, -1, 0]];
const RAILS = both([[-W + .15, 33, -42.5, 33, UP], [-40.7, 33, -33, 33, UP], [-33, 33, -33, 42, UP], [-33, 45, -33, 54.85, UP]], turnRect);
const THINGS = [...AREAS.flatMap(a => a.cover.map(([t]) => t)), ...[36, 40, 47, 52].map(v => ['column', -33.4, v, -33, v + .4, LOW])];
const LAMPS = [[-5.5, 6, 5.6, 'bell', WARM, 90, 11], [5.5, 14, 5.6, 'bell', PALE, 90, 11], [-26.5, 28, 5.6, 'bell', PALE, 100, 11], [-37, 28, 5.6, 'bell', WARM, 90, 11], [-27, 40, 5.6, 'bell', PALE, 100, 11], [-27, 50.4, 5.6, 'bell', WARM, 90, 11], [-39, 37, 2.9, 'tube', PALE, 24, 8], [-39, 46, 2.9, 'tube', PALE, 24, 8], [-39, 42, 6.2, 'tube', COLD, 30, 9], [0, -2.2, 2.95, 'tube', PALE, 14, 8]];
const TURNED = { n: 's', s: 'n', e: 'w', w: 'e' }, CHESTS = both([[10.4, 20.4, 0, 'w'], [-43.4, 36, 0, 'e'], [-43.4, 44, UP, 'e'], [-43.4, 19, 0, 'e'], [43.4, 40, 0, 'w'], [31, 13.1, 0, 'n'], [-13, 30.1, 0, 'n']], ([x, v, y, way]) => [-x, V - v, y, TURNED[way]]);
const SHELVES = [[-9.4, 2, 0], [9.2, 12, 0], [-9.6, 9.6, 0], [-20, 30, 0], [11, 38, 0], [-1, 46.6, 0], [18.6, 34, 0], [-13, 48, 0], [-42.4, 9, 0], [-24, 20.4, 0], [-13, 3, 0], [-30, 3, 0], [42.2, 3, 0], [13, 18, 0], [42.4, 33, 0], [24, 41.6, 0], [32, 17, 0], [-24, 24.6, 0], [-42.6, 24, 0], [-42.4, 53, 0], [-23.6, 45, 0], [-42, 40, UP], [-34.6, 53, UP]];

export const GREYFIELD = {
  id: 'greyfield', name: 'Grey Field', text: 'A plain test map: a big yard, a backpack, ammunition to look for', goal: '', trial: true, pack: true,
  zones: ZONES, holes: HOLES, links: both([['grey-yard', 'grey-field'], ['grey-yard', 'grey-tank'], ['grey-yard', 'grey-coach']], q => q.map(twinOf)).slice(1), optional: [], shut: 0, walls: WALLS,
  roofs: both([[-11, 0, 11, 22, TOP], [-W, 22, -22, 55, TOP], [-3.3, -4.4, 3.3, 0, 3.2]], turnRect), ground: [[-W, 0, W, V], [-3.3, -4.4, 3.3, 0], [-3.3, V, 3.3, V + 4.4]], dug: [], open: [], air: [-W, 0, W, V],
  decks: both([[-W, 33, -33, 55]], turnRect), gaps: [], stairs: STAIRS, rails: RAILS, things: both(THINGS, turnBox), loose: [], chests: CHESTS, shelves: SHELVES.flatMap(([x, v, y]) => [[x, v, y], [-x, V - v, y]]),
  checkpoints: [[0, 1.6, 0], [-41, 1.8, 0], [41.6, 1.8, 0], [-42.4, 25, 0], [20, 24, 0], [-13, 24, 0]].flatMap(([x, v, y]) => [[x, v, y], [-x, V - v, y]]), start: { x: 0, y: 0, z: 2.8 }, yard: { x: 0, y: 0, z: -V - 2.8 }, floors: [0, UP],
  high: TOP, bounds: { x0: -W - .4, x1: W + .4, z0: -V - 4.8, z1: 4.8 }, loud: ['grey-yard', 'grey-field'], crew: { zone: 'grey-north', at: [-1, 1, 0], watch: { x: 0, y: 0, z: -80 } },
  lamps: both(LAMPS, ([x, v, ...more]) => [-x, V - v, ...more]), sky: both([[-29, 35, -25, 38], [2, 4, 5, 7]], turnRect), bars: { x: 1, z: 2 },
  light: { sun: unit([.58, .66, .34]), sunny: [3.6, 3.2, 2.7], sky: [.62, .82, 1.1], fog: .0022, fill: [.012, .013, .016] },
};
