/* The Freight Yard: the first level made to be played through by two (notes/plan-T-558.md; where things are and why: notes/yard.md). The tables
   are those of site.js. What belongs to this level alone is at the end: `yard`, read by core/yard-log.js and modes/yard.js.
   Every roof is a floor at TOP, and nothing else that can be stood on lies between a jump with a grab (3.65 m) and TOP: up there one gets
   only with the hook. Over the outer walls stands a barrier of glass, on which the hook slips. */
import { UP, SLAB, BASE } from './site.js';
import { WARM, PALE, COLD, unit } from './site-light.js';

export const TOP = 6.8, FENCE = 4.2; const W = 49.5, V = 99, R = UP / .6, LOW = UP - SLAB, HUT = 9.7;

/* what one hides behind, and on which side of it (n, s, e, w): behind low things one crouches, from behind high ones one steps out past a corner */
const behind = ([, a, b, c, d, h, y = 0], side) => {
  const low = h < 1.5, x = (a + c) / 2, v = (b + d) / 2, o = .65; if (low) return [...({ n: [x, d + o], s: [x, b - o], e: [c + o, v], w: [a - o, v] })[side], 'low', ...(y ? [y] : [])];
  return [...({ n: [c - .5, d + o, c + .8, d + o], s: [a + .5, b - o, a - .8, b - o], e: [c + o, b + .5, c + o, b - .8], w: [a - o, d - .5, a - o, d + .8] })[side], ...(y ? [y] : [])];
};
/* the areas with their cover: [thing, the sides somebody may hide on]. The ones that lie over or in others come first */
const AREAS = [
  { id: 'yard-control', name: 'Control Room', rect: [-11, 66, 11, 77, 6.7, 12], at: [4, 69], y: TOP, tint: '#416d6d', cover: [
    [['console', -4.6, 67.1, 4.6, 68, 1.05, TOP], ''], [['rack', 7.4, 74.6, 9.6, 75.4, 2.2, TOP], 's'], [['crate', -9.6, 67.2, -8.2, 68.4, 1.2, TOP], 'n'], [['crate', 5.6, 71.6, 7, 72.8, 1.2, TOP], 'e']] },
  { id: 'yard-roofs', name: 'Roofs', rect: [-W - 1, -1, W + 1, V + 1, 6.7, 12], at: [-36, 40], y: TOP, tint: '#7d7a70', cover: [
    [['stack', -33, 38, -31, 40, 2.4, TOP], 'n'], [['crate', -42, 45, -40.2, 46.2, 1.2, TOP], 'n'], [['tank', -31, 52, -28.6, 54.4, 2.4, TOP], 's'], [['crate', -27, 63, -25.2, 64.2, 1.2, TOP], 's'], [['stack', -44, 60, -42, 62, 2.4, TOP], 'e'], [['crate', -28, 81, -26.2, 82.2, 1.2, TOP], 's'],
    [['crate', -5, 14, -3.2, 15.2, 1.2, TOP], 'e'], [['stack', 4, 17, 6, 19, 2.4, TOP], 'w'], [['crate', 20.7, 30, 22, 31.4, 1.2, TOP], 'n'], [['stack', 20.9, 43, 22, 45, 2, TOP], ''], [['crate', 20.7, 56, 22, 57.4, 1.2, TOP], 'n'], [['crate', 14, 70, 15.8, 71.2, 1.2, TOP], 'n']] },
  { id: 'yard-stairs', name: 'Stair Hall', rect: [-11, 66, 11, 77, -.1, 6.7], at: [6, 70], tint: '#865a38', cover: [[['crate', 6.4, 73, 8.2, 74.2, 1.2], 's'], [['rack', -10.6, 68, -9.8, 70.2, 2.2], 'n']] },
  { id: 'yard-store', name: 'Hook Store', rect: [38.5, 88, W, V, -.1, 6.7], at: [44, 91.4], tint: '#865a38', cover: [[['shelf', 39, 92, 40, 97, 2.4], ''], [['shelf', 47.6, 90.4, 48.6, 95.4, 2.4], ''], [['crate', 41, 96.8, 42.8, 98, 1.2], '']] },
  { id: 'yard-depot', name: 'Depot', rect: [22, 55, W, V, -4, 6.7], at: [29.5, 70], tint: '#7a4636', cover: [
    [['train', 41.8, 64, 44.4, 76, 3], 'e'], [['stack', 24, 90, 26, 92, 2.4], 's'], [['crate', 28.4, 95, 30.2, 96.2, 1.2], 's'], [['crate', 46.6, 60, 48.4, 61.2, 1.2], 'n'], [['column', 28.6, 78, 29.4, 78.8, TOP - SLAB], ''], [['column', 28.6, 66, 29.4, 66.8, TOP - SLAB], ''], [['crate', 23, 84, 24.8, 85.2, 1.2, UP], 's']] },
  { id: 'yard-tunnel', name: 'Tunnel', rect: [-W, 0, W, V, -4, -.1], at: [1.6, 62], y: BASE, tint: '#3f5e4b', cover: [[['crate', 6.8, 61, 8.4, 62.2, 1.2, BASE], '']] },
  { id: 'yard-gate', name: 'Gatehouse', rect: [-11, 0, 11, 22, -.1, 6.7], at: [0, 11], tint: '#746641', cover: [
    [['crate', -7, 5, -5.2, 6.2, 1.2], 'n'], [['crate', 4.6, 11, 6.4, 12.2, 1.2], 'n'], [['stack', -7.4, 12.6, -5.4, 14.6, 2.4], 'n'], [['barrier', 4, 17.4, 6.6, 17.9, 1.1], 'n'], [['desk', 0, 0, 0, 0, 0], '']] },
  { id: 'yard-yard', name: 'Yard', rect: [-22, 22, 22, 66, -.1, 6.7], at: [0, 38], tint: '#416d6d', cover: [
    [['container', -14.4, 26.6, -12, 32.6, 2.7], 'e'], [['container', 8, 27.4, 14, 29.8, 2.7], 'n'], [['container', -17.6, 46, -11.6, 48.4, 2.7], 's'], [['container', 11, 50, 13.4, 56, 2.7], 'w'], [['container', -9.4, 55.4, -7, 61.4, 2.7], 'e'],
    [['crate', -5.4, 29, -3.6, 30.2, 1.2], 'n'], [['crate', 14.4, 36, 16.2, 37.2, 1.2], 'w'], [['barrier', -12, 38, -9.4, 38.5, 1.1], 'n'], [['crate', 5.4, 60, 7.2, 61.2, 1.2], 's'], [['stack', -18.8, 56, -16.8, 58, 2.4], 's'], [['crate', 7, 38.6, 8.8, 39.8, 1.2], 's'], [['barrier', 1.6, 55, 4.2, 55.5, 1.1], 's'], [['stack', 16.4, 60.4, 18.4, 62.4, 2.4], 's']] },
  { id: 'yard-lane', name: 'North Lane', rect: [-22, 66, -11, V, -.1, 6.7], at: [-16.5, 80], tint: '#3f5e4b', cover: [[['crate', -21, 74, -19.2, 75.2, 1.2], 'n'], [['stack', -15.4, 82, -13.4, 84, 2.4], 'n'], [['crate', -18.6, 91, -16.8, 92.2, 1.2], 's']] },
  { id: 'yard-ware', name: 'Warehouse', rect: [-W, 33, -22, 77, -.1, 6.7], at: [-35.6, 54], tint: '#865a38', cover: [
    [['shelf', -42.4, 40.4, -41.2, 48.4, 2.4], 'e'], [['shelf', -37.6, 40.4, -36.4, 46, 2.4], 'w'], [['shelf', -32.8, 45, -31.6, 53, 2.4], 'w'], [['shelf', -42.4, 53.6, -41.2, 61.6, 2.4], 'e'], [['shelf', -37.6, 57, -36.4, 65, 2.4], 'e'], [['shelf', -32.8, 58.6, -31.6, 66.6, 2.4], 'w'],
    [['crate', -36, 50.4, -34.2, 51.6, 1.2], 's'], [['crate', -30, 70, -28.2, 71.2, 1.2], 's'], [['crate', -40.4, 70.4, -38.6, 71.6, 1.2], 's'], [['crate', -48.6, 54, -47, 55.8, 1.2, UP], 'n'], [['crate', -25, 57, -23.4, 58.8, 1.2, UP], 's'], [['crate', -38, 75, -36.2, 76.2, 1.2, UP], 'w'], [['crate', -34, 34, -32.2, 35.2, 1.2, UP], 'e']] },
  { id: 'yard-sub', name: 'Substation', rect: [-W, 77, -22, V, -.1, 6.7], at: [-36, 88], tint: '#416d6d', cover: [
    [['tank', -47.6, 82, -44.6, 85, 3], 'e'], [['tank', -47.6, 88, -44.6, 91, 3], 'e'], [['rack', -40.4, 97.6, -31.6, 98.5, 2.2], ''], [['crate', -27, 94, -25.2, 95.2, 1.2], 's'], [['rack', -41, 84, -40.2, 88, 2.2], 'e']] },
  { id: 'yard-apron', name: 'Loading Apron', rect: [-W, 0, -11, 33, -.1, 6.7], at: [-30, 16], tint: '#7a4636', cover: [
    [['truck', -42, 9, -39.4, 16, 3], 'e'], [['container', -28.4, 5, -22.4, 7.4, 2.7], 'n'], [['container', -34, 19, -31.6, 25, 2.7], 'e'], [['crate', -20, 13, -18.2, 14.2, 1.2], 'w'], [['crate', -37.4, 27, -35.6, 28.2, 1.2], 's'], [['stack', -26, 27, -24, 29, 2.4], 's'], [['barrier', -27.6, 15, -25, 15.5, 1.1], 'n'], [['crate', -46.6, 23, -44.8, 24.2, 1.2], 's']] },
  { id: 'yard-sidings', name: 'Sidings', rect: [11, 0, W, 55, -.1, 6.7], at: [36, 30], tint: '#746641', cover: [
    [['train', 29.6, 8, 32.2, 20, 3], 'e'], [['train', 38.4, 24, 41, 36, 3], 'w'], [['stack', 17, 4, 19, 6, 2.4], 'n'], [['container', 20, 13, 26, 15.4, 2.7], 's'], [['crate', 45, 12, 46.8, 13.2, 1.2], 'n'], [['crate', 26, 31, 27.8, 32.2, 1.2], 'n'], [['stack', 45.8, 43, 47.8, 45, 2.4], 's'], [['crate', 35, 45, 36.8, 46.2, 1.2], 's']] },
];
const ZONES = AREAS.map(({ cover, ...z }) => ({ y: 0, doors: [], crowd: 0, ...z, spots: cover.flatMap(([t, sides]) => [...sides].map(s => behind(t, s))) }));

const HOLES = [
  ['start', 'v 0', -1, 1, 0, 0, { gate: true }], ['exit', 'v 0', 4.4, 8.8, 0, 0, { gate: true, tall: [0, 4.2] }], ['call', `v ${V}`, -18.6, -14.4, 0, 0, { gate: true, tall: [0, 3.2] }],
  ['gate-yard', 'v 22', -2.2, 2.2, 'yard-gate', 'yard-yard', { tall: [0, 5] }], ['gate-apron', 'x -11', 14.4, 16.6, 'yard-gate', 'yard-apron'], ['bolt-sidings', 'x 11', 7.6, 9.8, 'yard-gate', 'yard-sidings', { gate: true }],
  ['apron', 'x -22', 23.2, 29.8, 'yard-apron', 'yard-yard', { gate: true, tall: [0, 4.2] }], ['ware-south', 'v 33', -41.8, -38.4, 'yard-ware', 'yard-apron', { tall: [0, 3.1] }], ['ware-south-2', 'v 33', -28, -25.8, 'yard-ware', 'yard-apron'],
  ['ware-yard', 'x -22', 53, 55.2, 'yard-ware', 'yard-yard'], ['ware-view', 'x -22', 42, 44.4, 'yard-ware', 'yard-yard', { kind: 'window', y: UP }], ['ware-sub', 'v 77', -44, -41.8, 'yard-ware', 'yard-sub'],
  ['sub-lane', 'x -22', 90.2, 92.4, 'yard-sub', 'yard-lane'], ['lane-gap', 'v 66', -18.7, -14.3, 'yard-lane', 'yard-yard', { tall: [0, 5] }], ['bolt-stairs', 'v 66', -1.1, 1.1, 'yard-stairs', 'yard-yard', { gate: true }],
  ['shed', 'v 66', 12.8, 20.2, 0, 'yard-yard', { gate: true, tall: [0, 5.6] }], ['yard-east', 'x 22', 38.5, 44, 'yard-yard', 'yard-sidings', { tall: [0, 5] }], ['bolt-depot', 'x 22', 57.2, 59.4, 'yard-depot', 'yard-yard', { gate: true }],
  ['depot', 'v 55', 39.6, 46.2, 'yard-sidings', 'yard-depot', { gate: true, tall: [0, 4.2] }], ['depot-view', 'v 55', 24.4, 30.8, 'yard-sidings', 'yard-depot', { kind: 'pane', tall: [.9, 2.7] }], ['store', 'v 88', 42.9, 45.1, 'yard-depot', 'yard-store'],
  ['high', 'v 33', -36.4, -34.2, 0, 'yard-roofs', { y: TOP }], ['control-west', 'x -11', 70.4, 72.6, 'yard-control', 'yard-roofs', { y: TOP }], ['control-east', 'x 11', 70.4, 72.6, 'yard-control', 'yard-roofs', { y: TOP }],
  ...[[-10.4, -5.4], [-4.8, .2], [.8, 5.2], [5.8, 10.4]].map(([a, b], i) => [`glass-s${i}`, 'v 66', a, b, 'yard-control', 'yard-roofs', { kind: 'pane', y: TOP, tall: [.7, 2.6] }]), ...['x -11', 'x 11'].flatMap((w, i) => [[`glass-${i}a`, w, 66.6, 69.8, 'yard-control', 'yard-roofs', { kind: 'pane', y: TOP, tall: [.7, 2.6] }], [`glass-${i}b`, w, 73.2, 76.4, 'yard-control', 'yard-roofs', { kind: 'pane', y: TOP, tall: [.7, 2.6] }]]),
];
const WALLS = [
  ['v 0', -W, W, 0, TOP], [`v ${V}`, -W, W, 0, TOP], [`x ${-W}`, 0, V, 0, TOP], [`x ${W}`, 0, V, 0, TOP],
  ['x -11', 0, 22, 0, TOP], ['x 11', 0, 22, 0, TOP], ['v 22', -22, 22, 0, TOP], ['x -22', 22, V, 0, TOP], ['x 22', 22, V, 0, TOP], ['v 33', -W, -22, 0, TOP], ['v 77', -W, -22, 0, TOP], ['v 55', 22, W, 0, TOP],
  ['v 66', -22, 22, 0, TOP], ['x -11', 66, V, 0, TOP], ['x 11', 66, V, 0, TOP], ['v 77', -11, 11, 0, TOP], ['v 88', 11, 22, 0, TOP], ['v 88', 38.5, W, 0, TOP], ['x 38.5', 88, V, 0, TOP],
  ['v 33', -W, -22, TOP, 9.4], ['v 66', -11, 11, TOP, HUT], ['v 77', -11, 11, TOP, HUT], ['x -11', 66, 77, TOP, HUT], ['x 11', 66, 77, TOP, HUT],
  ['v -4.4', -3.3, 11, 0, 4.4], ['x -3.3', -4.4, 0, 0, 4.4], ['x 3.3', -4.4, 0, 0, 4.4], ['x 11', -4.4, 0, 0, 4.4], [`v ${V + 4.4}`, -19.8, -13.2, 0, UP], ['x -19.8', V, V + 4.4, 0, UP], ['x -13.2', V, V + 4.4, 0, UP],
];
/* the ways down into the tunnel, the tunnel, a side chamber under the yard; the pit of the depot */
const DUG = [[-35.2, 79.2, 3.3, 82.5], [0, 50.6, 3.3, 79.2], [3.3, 50.6, 33, 53.9], [3.3, 60.5, 8.8, 64.9], [33, 62.7, 37.4, 84.7]], OPEN = [[-35.2, 79.2, -28.6, 82.5], [26.4, 50.6, 33, 53.9], [33, 62.7, 37.4, 84.7]];
const GALLERY = [[-W, 33, -22, 37.4], [-W, 72.6, -22, 77], [-W, 37.4, -45.1, 72.6], [-26.4, 37.4, -22, 72.6]], FLIGHT = -2.2 - R;   // the gallery of the warehouse; where the stairs of the stair hall begin
const DECKS = [
  ...GALLERY, [22, 77, 26.4, V, UP], [-2.2, 72.6, 4.4, 77, UP],
  [-11, 0, 11, 22, TOP], [-W, 33, -22, V, TOP], [22, 55, W, V, TOP], [-11, 66, 11, V, TOP], [11, 66, 22, V, TOP],   // the roofs
  [-22, 22, -19.8, 66, TOP], [19.8, 22, 22, 66, TOP], [-39.6, 30.8, -30.8, 33, TOP], [-14.3, 68.2, -11, 74.8, TOP],   // the crane rails, the balcony of the high door, that of the control room
];
const STAIRS = [
  [66, 67.8, 'x', -45.1 + R, -1, 0], [42.2, 44, 'x', -26.4 - R, 1, 0], [22.2, 24, 'v', 77 - R, 1, 0], [74.9, 76.7, 'x', FLIGHT, 1, 0], [72.7, 74.5, 'x', -2.2, -1, UP],
  [79.9, 81.7, 'x', -35.2 + R, -1, BASE], [51.4, 53.2, 'x', 33 - R, 1, BASE], [33.1, 34.9, 'v', 62.7 + R, -1, BASE], [35.5, 37.3, 'v', 84.7 - R, 1, BASE],
];
const RAILS = [
  [-45.1, 37.4, -26.4, 37.4, UP], [-45.1, 72.6, -26.4, 72.6, UP], [-45.1, 37.4, -45.1, 66, UP], [-45.1, 67.8, -45.1, 72.6, UP], [-26.4, 37.4, -26.4, 42.2, UP], [-26.4, 44, -26.4, 72.6, UP],
  [26.4, 77, 26.4, 98.85, UP], [24, 77, 26.4, 77, UP], [-2.2, 74.5, -2.2, 74.9, UP], [-2.2, 72.6, 4.4, 72.6, UP], [4.4, 72.6, 4.4, 76.85, UP],
  [FLIGHT, 72.6, -1.8, 72.6, TOP], [-1.8, 72.6, -1.8, 76.85, TOP], [FLIGHT, 74.6, FLIGHT, 76.85, TOP],
  [-35.2, 79.2, -28.6, 79.2, 0], [-28.6, 79.2, -28.6, 82.5, 0], [-35.2, 82.5, -28.6, 82.5, 0], [-35.2, 79.2, -35.2, 79.9, 0], [-35.2, 81.7, -35.2, 82.5, 0], [26.4, 50.6, 33, 50.6, 0], [26.4, 50.6, 26.4, 53.9, 0], [26.4, 53.9, 33, 53.9, 0], [33, 50.6, 33, 51.4, 0], [33, 53.2, 33, 53.9, 0],
  [19.8, 32, 19.8, 41, TOP], [19.8, 46, 19.8, 55, TOP],
];
const FEET = [22.4, 36.4, 50.4, 65.2];
const THINGS = [...AREAS.flatMap(a => a.cover.map(([t]) => t)).filter(t => t[0] !== 'desk'), ...FEET.flatMap(v => [['column', -20.4, v, -20, v + .4, TOP - SLAB], ['column', 20, v, 20.4, v + .4, TOP - SLAB]]), ...[45, 56, 65].flatMap(v => [['column', -45.5, v, -45.1, v + .4, LOW], ['column', -26.4, v, -26, v + .4, LOW]]), ...[82, 90].map(v => ['column', 26, v, 26.4, v + .4, LOW]),
  ['column', -39.4, 31, -39, 31.4, TOP - SLAB], ['column', -31.4, 31, -31, 31.4, TOP - SLAB], ['column', -14.1, 68.4, -13.7, 68.8, TOP - SLAB], ['column', -14.1, 74.2, -13.7, 74.6, TOP - SLAB]];
const SODIUM = [1, .74, .43];   // warm, but not so orange that every wall looks alike
const FROST = [.80, .93, 1];   // mercury lamps
const LAMPS = [
  [-5.5, 6, 5.6, 'bell', SODIUM, 187, 13], [5.5, 14, 5.6, 'bell', SODIUM, 187, 13], [1, -2.2, 3.6, 'tube', PALE, 34, 8], [7, -2.2, 3.6, 'tube', DIMMED(), 34, 8],
  [-39, 43, 5.8, 'bell', SODIUM, 245, 15], [-34.6, 56, 5.8, 'bell', SODIUM, 274, 16], [-39, 68, 5.8, 'bell', SODIUM, 245, 15], [-29, 41, 5.8, 'bell', PALE, 202, 14], [-29, 67, 5.8, 'bell', PALE, 202, 14], [-47.4, 55, 5.9, 'tube', PALE, 60, 9], [-24, 60, 5.9, 'tube', PALE, 70, 10], [-47.4, 38, 5.9, 'tube', PALE, 70, 10], [-24, 47, 5.9, 'tube', PALE, 70, 10], [-36, 35.2, 5.9, 'tube', PALE, 70, 10], [24.2, 88, 5.9, 'tube', PALE, 60, 9], [-35, 74.8, 5.9, 'tube', WARM, 60, 9],
  [-37, 88, 5.8, 'bell', FROST, 190, 15], [-26, 86, 5.8, 'bell', PALE, 187, 13], [-45, 95, 5.8, 'bell', FROST, 160, 13],
  [29, 61, 5.8, 'bell', SODIUM, 216, 14], [43, 60, 5.8, 'bell', SODIUM, 216, 14], [30.6, 82, 5.8, 'bell', SODIUM, 230, 15], [45.6, 80, 5.8, 'bell', PALE, 202, 14], [32, 94, 5.8, 'bell', SODIUM, 202, 14], [44, 94, 5.6, 'bell', SODIUM, 166, 11],
  [4, 69, 5.8, 'bell', SODIUM, 137, 11], [4, 70.6, 9.4, 'tube', PALE, 64, 10], [-5, 70, 9.4, 'tube', PALE, 64, 10],
  [-20, 80.8, -.55, 'tube', PALE, 34, 9], [-6, 80.8, -.55, 'tube', COLD, 32, 9], [1.6, 70, -.55, 'tube', PALE, 34, 9], [1.6, 56, -.55, 'tube', PALE, 34, 9], [14, 52.2, -.55, 'tube', COLD, 34, 9], [6, 62.7, -.55, 'cage', WARM, 16, 6],
];
function DIMMED() { return [1, .5, .3]; }
/* over the outer walls: x0, v0, x1, v1, y, height */
const PANES = [[-W, 0, W, 0, TOP, FENCE], [-W, V, W, V, TOP, FENCE], [-W, 0, -W, V, TOP, FENCE], [W, 0, W, V, TOP, FENCE]].flatMap(([a, b, c, d, y, h]) => Array.from({ length: 9 }, (_, i) => [a + (c - a) * i / 9, b + (d - b) * i / 9, a + (c - a) * (i + 1) / 9, b + (d - b) * (i + 1) / 9, y, h]));

/* crates, [x, v, y, the side they open to]; the first one is the chest with the two hooks. The better a thing, the more it is seen where it lies */
export const HOOKS = 0;
const CHESTS = [
  [44, 97, 0, 's'], [-10.2, 20.6, 0, 'e'], [-48.6, 18, 0, 'e'], [-30.4, 1, 0, 'n'], [-48.6, 35.4, UP, 'e'], [-23, 75.4, UP, 'w'], [-34.6, 60.8, 0, 's'], [-47.6, 97.8, 0, 's'], [-12, 97.4, 0, 'w'], [21, 24, 0, 'w'], [7.9, 64, BASE, 's'],
  [48.4, 2, 0, 'w'], [23.2, 97.6, UP, 's'], [35.2, 74, BASE, 'n'], [-32.6, 33.9, TOP, 'n'], [-47.6, 97.4, TOP, 's'], [48.6, 76, 0, 'w'], [10.2, 76.2, TOP, 's'], [20.9, 24, TOP, 'n'],
];
const SHELVES = [
  [-9.4, 2, 0], [9.6, 20.4, 0], [-9.6, 9.6, 0], [-13, 2, 0], [-44, 6, 0], [-29.6, 13, 0], [-13, 20, 0], [-46, 31, 0], [-23.4, 31, 0], [-40, 38.6, 0], [-34.6, 47, 0], [-39, 58, 0], [-34.4, 68.6, 0], [-28, 48, 0], [-44, 62, 0], [-47, 50, UP], [-24, 48, UP], [-34, 75.4, UP],
  [-47, 79, 0], [-34, 94, 0], [-24, 97, 0], [-13, 70, 0], [-20.4, 86, 0], [-19, 26, 0], [6.8, 34, 0], [18, 48, 0], [-19, 62, 0], [2, 63.4, 0], [16.6, 33, 0], [13, 12, 0], [27, 4, 0], [47.6, 20, 0], [24.6, 28, 0], [43.4, 40, 0], [24.6, 48, 0], [36, 2, 0],
  [24, 63, 0], [47, 66, 0], [39.4, 82, 0], [30, 90, 0], [36.4, 96, 0], [24, 93, UP], [-16, 81, BASE], [12, 52.2, BASE], [1.6, 74, BASE], [40.6, 90, 0], [9, 68, 0], [-46, 40, TOP], [-25, 72, TOP], [-24.6, 90, TOP], [0, 6, TOP], [21, 61, TOP], [30, 70, TOP], [-6, 69.2, TOP],
];
const STARTS = [[0, -2.2, 0], [0, 3, 0], [-13, 9, 0], [-47.6, 34.6, 0], [-46.4, 71, 0], [-36, 92, 0], [-24, 79, 0], [-12.6, 88, 0], [13, 3, 0], [47.6, 40, 0], [30, 58, 0], [44, 90, 0], [-47, 36, TOP], [-46, 90, TOP], [16, 84, TOP], [8, 69.4, 0], [-9.6, 74, TOP], [1.6, 58, BASE], [18.6, 24, 0], [-20.6, 64, 0]];

/* ---- what belongs to this level alone ---- */
export const LINES = ['flood', 'gates', 'vent', 'crane'], BOX = [6, 2.4, 2.6];   // the lines of the power; a container: long, wide, high
/* a place for a container: its middle, the height of its foot, and which way it lies */
const slot = (id, x, v, y = 0, along = 'x', name = '') => ({ id, x, v, y, along, name });
export const FREIGHT_YARD = {
  /* the levers stand on a wall and look along `way` (degrees, 0 north): in the substation, and again in the control room */
  levers: LINES.flatMap((line, i) => [{ line, x: -38.4 + i * 1.7, v: 96.9, y: 0, way: 180 }, { line, x: 2.8 + i * 1.3, v: 76.2, y: TOP, way: 180 }]),
  desk: { x: 0, v: 68.6, y: TOP }, pull: { x: -18.9, v: 43.8, y: 0, way: 90 },   // the desk of the crane; the lever at its foot in the yard, that lets the load go
  slots: [slot('goal', 0, 44.2), slot('s1', 0, 44.2, 2.6, 'x', 'On the goal'), slot('s2', 0, 44.2, 5.2, 'x', 'On the goal'), slot('lane', -16.5, 64.6, 0, 'x', 'Before the lane'), slot('mid', 0, 35, 0, 'x', 'Middle of the yard'), slot('east', 19, 41.25, 0, 'v', 'Before the sidings')],
  loads: { a: 's2', b: 's1' }, pads: [{ x: -6, v: 51 }, { x: 6.5, v: 47 }, { x: 5, v: 33.6 }],   // which container stands where at the start; where the crane can hold one over the yard to drop it
  gates: { gates: ['apron', 'depot'] }, bolts: { 'bolt-sidings': 'yard-sidings', 'bolt-stairs': 'yard-stairs', 'bolt-depot': 'yard-depot' },   // which gates hang on a line; which are bolted, and from where they can be opened
  gas: [[-28.6, 79.2, 3.3, 82.5], [0, 50.6, 3.3, 79.2], [3.3, 50.6, 26.4, 53.9], [3.3, 60.5, 8.8, 64.9]], bridge: { v: 44.2, y0: 8.5, y1: 9.3, wide: 1.2 },   // where the gas lies; the beam of the crane, where it stands at the start
};
const slotBox = ({ id, x, v, y, along }) => { const [l, w, h] = BOX, a = along === 'x' ? l / 2 : w / 2, b = along === 'x' ? w / 2 : l / 2; return { id: `slot-${id}`, kind: 'container', at: [x - a, v - b, x + a, v + b, y, y + h] }; };
export const FREIGHT = {
  id: 'freight', name: 'Freight Yard', text: 'For two, one to two hours: a dead crane, and a container buried under two others', goal: '', big: true, pack: true, bare: true, yardWorks: FREIGHT_YARD,
  zones: ZONES, holes: HOLES, links: [['yard-apron', 'yard-gate'], ['yard-tunnel', 'yard-sub'], ['yard-tunnel', 'yard-sidings'], ['yard-stairs', 'yard-control']], optional: [], shut: 0, roam: { from: 'yard-lane', rooms: ['yard-yard'] }, walls: WALLS, moving: FREIGHT_YARD.slots.map(slotBox),
  roofs: [[-11, 66, 11, 77, HUT], [-3.3, -4.4, 11, 0, 4.4], [-19.8, V, -13.2, V + 4.4, UP]], ground: [[-W, 0, W, V], [-3.3, -4.4, 11, 0], [-19.8, V, -13.2, V + 4.4]], dug: DUG, open: OPEN, air: [-W, 0, W, V],
  decks: DECKS, gaps: [[FLIGHT, 72.6, -1.8, 77, TOP]], stairs: STAIRS, rails: RAILS, panes: PANES, things: THINGS, loose: [], chests: CHESTS, shelves: SHELVES, checkpoints: STARTS,
  start: { x: 0, y: 0, z: 2.8 }, yard: { x: 6.6, y: 0, z: 2.8 }, floors: [BASE, 0, UP, TOP], layered: true, ledge: TOP, high: HUT, bounds: { x0: -W - .4, x1: W + .4, z0: -V - 4.8, z1: 4.8 }, loud: [], crew: { zone: 'yard-lane', at: [-1, 1, 0], watch: { x: 0, y: 0, z: -40 } },
  lamps: LAMPS, sky: [], bars: { x: 1, z: 2 }, light: { sun: unit([.42, .8, .36]), sunny: [1.86, 1.72, 1.48], sky: [.072, .080, .094], fog: .0026, fill: [.047, .047, .049] },
};
