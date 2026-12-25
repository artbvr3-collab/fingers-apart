/* Vantry's: an auction house on the night it was left, as data (site.js says what the tables mean). A hall of two storeys with a ring of rooms around it on both floors,
   and three shafts of the goods lift for the contest Last lift (notes/bouts.md): in the middle of the hall, and on the west and the east gallery. It looks the
   same when it is turned half round the middle (0, V / 2). */
import { UP, SLAB } from './site.js';
import { WARM, PALE, COLD, unit } from './site-light.js';

export const V = 33, W = 14.3, IN = 7.7, FROM = 8.8, TO = V - FROM, TOP = 7.2; const MID = V / 2, FLAT = UP - SLAB;   // length, half the width, half of the hall; where the hall begins and ends; the roof
const turn = ([x0, v0, x1, v1, ...more]) => [-x1, V - v1, -x0, V - v0, ...more], both = (list, f = turn) => list.flatMap(q => [q, f(q)]), things = list => both(list, ([kind, ...box]) => [kind, ...turn(box)]);
const hole = ([id, wall, a, b, from, to, o]) => { const [axis, at] = wall.split(' '); return [`${id}-n`, axis === 'v' ? `v ${Math.round((V - at) * 10) / 10}` : `x ${-at}`, ...(axis === 'v' ? [-b, -a] : [V - b, V - a]), from, to, ...o ? [o] : []]; }, wall = ([line, a, b, y0, y1]) => { const [axis, at] = line.split(' '); return axis === 'v' ? [`v ${Math.round((V - at) * 10) / 10}`, -b, -a, y0, y1] : [`x ${-at}`, V - b, V - a, y0, y1]; };
const zone = (id, name, rect, at, tint, y = 0) => ({ id: `vantry-${id}`, name, rect: [...rect, y ? UP - .1 : -.1, y ? 9 : FLAT], at, tint, spots: [], crowd: 0, ...y ? { y } : {} });
const ZONES = [
  { ...zone('hall', 'The hall', [-IN, FROM, IN, TO], [3, 13], '#6d2430'), rect: [-IN, FROM, IN, TO, -.1, 9] },
  zone('foyer', 'South foyer', [-IN, 0, IN, FROM], [0, 5], '#a8622a'), zone('foyer-n', 'North foyer', [-IN, TO, IN, V], [0, V - 5], '#2f7f80'),
  zone('west', 'West stores', [-W, 0, -IN, V], [-10, 16.5], '#8a4b34'), zone('east', 'East stores', [IN, 0, W, V], [10, 16.5], '#33646b'),
  zone('salon', 'South salon', [-IN, 0, IN, FROM], [0, 5], '#a8622a', UP), zone('salon-n', 'North salon', [-IN, TO, IN, V], [0, V - 5], '#2f7f80', UP),
  zone('gallery', 'West gallery', [-W, 0, -IN, V], [-9.4, 16.5], '#8a4b34', UP), zone('gallery-e', 'East gallery', [IN, 0, W, V], [9.4, 16.5], '#33646b', UP),
];
const HOLES = both([
  ['front', `v ${FROM}`, -1.1, 1.1, 0, 0], ['side', `v ${FROM}`, 4.2, 6.2, 0, 0], ['cloak', `x ${-IN}`, 3, 4.8, 0, 0], ['till', `x ${IN}`, 4.6, 6.4, 0, 0],
  ['store', `x ${-IN}`, 12.2, 14, 0, 0], ['stage', `x ${-IN}`, 19.2, 21, 0, 0], ['store-in', 'v 11', -10.6, -8.9, 0, 0], ['store-up', 'v 22', -11.6, -9.9, 0, 0],
  ['salon-w', `x ${-IN}`, 5.4, 7.2, 0, 0, { y: UP }], ['salon-e', `x ${IN}`, 5.4, 7.2, 0, 0, { y: UP }], ['long-s', `v ${FROM}`, -10.6, -8.9, 0, 0, { y: UP }], ['long-n', `v ${TO}`, -11.8, -10.1, 0, 0, { y: UP }],
], hole).concat([['start', 'v 0', -1, 1, 0, 0, { gate: true }], ['exit', `v ${V}`, -1, 1, 0, 0, { gate: true }]]);
const WALLS = [
  ['v 0', -W, W, 0, TOP], [`v ${V}`, -W, W, 0, TOP], [`x ${-W}`, 0, V, 0, TOP], [`x ${W}`, 0, V, 0, TOP], [`x ${-IN}`, 0, V, 0, FLAT], [`x ${IN}`, 0, V, 0, FLAT],
  ...both([[`v ${FROM}`, -IN, IN, 0, FLAT], ['v 11', -W, -IN, 0, FLAT], ['v 22', -W, -IN, 0, FLAT], [`x ${-IN}`, 0, FROM, UP, TOP], [`x ${IN}`, 0, FROM, UP, TOP], [`v ${FROM}`, -W, -IN, UP, TOP], [`v ${TO}`, -W, -IN, UP, TOP]], wall),
  ['v -4.4', -3.3, 3.3, 0, UP], ['x -3.3', -4.4, 0, 0, UP], ['x 3.3', -4.4, 0, 0, UP], [`v ${V + 4.4}`, -3.3, 3.3, 0, UP], ['x -3.3', V, V + 4.4, 0, UP], ['x 3.3', V, V + 4.4, 0, UP],
];
/* one stair out of the hall to the gallery, a second one through the stores */
const FOOT = -IN + UP / .6, BACK = 30.2, STAIRS = [[9.1, 10.7, 'x', FOOT, -1, 0], [V - 10.7, V - 9.1, 'x', -FOOT, 1, 0], [-13.9, -12.4, 'v', BACK, -1, 0], [12.4, 13.9, 'v', V - BACK, 1, 0]];
const GAPS = both([[-W, BACK - UP / .6, -12.3, BACK + .4]]);
const RAILS = both([[-IN, 10.7, -IN, 15, UP], [-IN, 17.4, -IN, TO, UP], [-IN, FROM, 1.6, FROM, UP], [4, FROM, IN, FROM, UP], [-12.3, BACK - UP / .6, -12.3, BACK + .4, UP], [-W, BACK + .4, -12.3, BACK + .4, UP]]);
const SHAFT = [-1.1, MID - 1.1, 1.1, MID + 1.1], LEFT = [-14.1, 13.4, -12.1, 15.6];
const THINGS = [
  ['shaft', ...SHAFT, TOP], ['shaft', ...LEFT, TOP], ['shaft', ...turn(LEFT), TOP],
  ...things([
    ['statue', -4.4, 14.4, -3.2, 15.6, 2.4], ['rostrum', 3.4, 11.6, 5.4, 12.8, 1.2], ['chairs', -5.6, 18.6, -2.6, 19.8, 1.2], ['showcase', 4.8, 15.4, 6, 17.2, 1.2], ['chairs', -.4, 11.6, 1.6, 12.6, 1.2],          // the hall
    ['kiosk', -5, 3, -3, 5.2, 2.6], ['sofa', 2.9, 1.6, 5.1, 2.6, 1.2], ['planter', 5.6, 7.2, 6.8, 8.4, 1.2], ['statue', -6.9, 7.2, -5.9, 8.2, 2.4],                                                                     // the foyer
    ['lots', -11.2, 1.4, -9.2, 2.8, 1.2], ['shelf', -13.9, 4.2, -12.9, 8.2, 2.4], ['lots', -10.6, 6.2, -9.2, 8, 2.4], ['lots', -10.4, 16.8, -9, 18.4, 1.2], ['shelf', -13.9, 17.6, -12.9, 21, 2.4], ['lots', -10.6, 25.4, -9, 27, 1.2], ['crate', -9.4, 30.4, -8.1, 31.7, 1.2],
    ['piano', -2, 3, .2, 4.8, 1.2, UP], ['easel', 3, 3.4, 5.2, 3.6, 2.2, UP], ['sofa', 3, 6.2, 5, 7.2, 1.2, UP], ['showcase', -5.6, 5.6, -4.4, 7.4, 1.2, UP],                                                             // the salon over it
    ['easel', -11.8, 3.6, -9.6, 3.8, 2.2, UP], ['showcase', -10.8, 11.2, -9.4, 12.4, 1.2, UP], ['easel', -10.6, 16.7, -10.4, 18.7, 2.2, UP], ['showcase', -12, 20.6, -10.6, 21.8, 1.2, UP], ['statue', -10, 26.6, -9, 27.6, 2.4, UP], ['sofa', -10.4, 30.6, -8.4, 31.6, 1.2, UP],
  ]),
];
const CHECKPOINTS = [[-6.4, 1.4, 0], [-9.4, 9.6, 0], [6.4, 1.4, UP], [-13.2, 1.6, UP], [-13.2, 9.8, UP], [-9, 23.2, 0], [-11, 31.8, 0]].flatMap(([x, v, y]) => [[x, v, y], [-x, V - v, y]]);
const LAMPS = both([
  [0, -2.2, 2.95, 'tube', PALE, 29, 8], [-3.8, 12.4, 5.6, 'bell', WARM, 78, 9.5], [-1.4, 5, 2.85, 'cage', WARM, 32, 7.5], [4.6, 4.4, 2.85, 'cage', WARM, 25, 6.5], [-10.4, 4.6, 2.85, 'tube', PALE, 25, 6.5], [-10, 15.2, 2.85, 'tube', WARM, 23, 6.5], [-10, 25, 2.85, 'tube', PALE, 25, 6.5],
  [1, 4.6, 6.4, 'cage', WARM, 62, 8.5], [-10.6, 5, 6.4, 'cage', COLD, 46, 8], [-10.4, 14.6, 6.4, 'cage', WARM, 54, 8], [-10, 27.4, 6.4, 'cage', PALE, 46, 8],
], ([x, v, ...more]) => [-x, V - v, ...more]);
export const VANTRY = {
  id: 'vantry', name: 'Vantry’s', text: 'An auction house on the night it was left', goal: '', arena: true, about: 'An auction house on two floors, a gallery around the hall',
  bout: { kind: 'lift', text: 'Last lift: knockdowns bring trophies, but only what goes down with the lift counts. Whoever falls loses all they carry', lifts: [[0, MID, 0], [-13.1, 14.5, UP], [13.1, V - 14.5, UP]], names: ['Main hall', 'West gallery', 'East gallery'] },
  zones: ZONES, holes: HOLES, links: [], optional: [], shut: 0, walls: WALLS, roofs: [[-W, 0, W, V, TOP], [-3.3, -4.4, 3.3, 0, UP], [-3.3, V, 3.3, V + 4.4, UP]], ground: [[-W, 0, W, V], [-3.3, -4.4, 3.3, 0], [-3.3, V, 3.3, V + 4.4]], dug: [], open: [],
  decks: [[-W, 0, -IN, V], [IN, 0, W, V], [-IN, 0, IN, FROM], [-IN, TO, IN, V]], gaps: GAPS, stairs: STAIRS, rails: RAILS, things: THINGS, loose: [], shelves: [], checkpoints: CHECKPOINTS, start: { x: 0, y: 0, z: 2.8 }, yard: { x: 0, y: 0, z: -V - 2.8 }, floors: [0, UP], layered: true,
  high: TOP, bounds: { x0: -W - .4, x1: W + .4, z0: -V - 4.8, z1: 4.8 }, loud: [], crew: { zone: 'vantry-hall', at: [0], watch: { x: 0, y: 0, z: 0 } },
  lamps: LAMPS, sky: both([[-5.4, 11, -2, 15.4]]).concat(both([[2.4, 11, 5.8, 15.4]])), bars: { x: .85, z: 3 },
  light: { sun: unit([.30, .86, .26]), sunny: [.62, .98, 1.7], sky: [.14, .21, .36], fog: .007, fill: [.045, .042, .044] },
};
