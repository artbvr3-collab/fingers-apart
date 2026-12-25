/* The Ark: a seed vault that has grown over from inside, as data (site.js says what the tables mean). For the contest The drill (notes/bouts.md): two sealed cells, west and
   east, at the same distance from both ends. The one who attacks comes from the airlock in the south through the garden or along the aisles, the one who defends from the
   north. West and east are each other's mirror; the sides are changed every round. */
import { UP, SLAB } from './site.js';
import { WARM, PALE, COLD, unit } from './site-light.js';

export const V = 37.4, W = 14.3, IN = 5.5, TOP = 7.4, LOCK = 7.7, SEAL = 18.7, BACK = 29.7; const FLAT = UP - SLAB, STEP = 9.4, HIGH = STEP + UP / .6;   // half the width, half of the garden; the roof; where the airlock ends, the cells begin and end; the stairs in the garden
const mirror = ([x0, v0, x1, v1, ...more]) => [-x1, v0, -x0, v1, ...more], both = (list, f = mirror) => list.flatMap(q => [q, f(q)]), things = list => both(list, ([kind, ...box]) => [kind, ...mirror(box)]);
const hole = ([id, wall, a, b, ...more]) => { const [axis, at] = wall.split(' '); return axis === 'v' ? [`${id}-e`, wall, -b, -a, ...more] : [`${id}-e`, `x ${-at}`, a, b, ...more]; }, wall = ([line, a, b, ...more]) => { const [axis, at] = line.split(' '); return axis === 'v' ? [line, -b, -a, ...more] : [`x ${-at}`, a, b, ...more]; };
export const PINK = [1.0, .30, .78], GREEN = [.42, 1.0, .55];   // what the lamps over the plants shine with
const zone = (id, name, rect, at, tint, low = -.1, top = 9) => ({ id: `ark-${id}`, name, rect: [...rect, low, top], at, tint, spots: [], crowd: 0, ...low > 1 ? { y: UP } : {} });
const ZONES = [
  zone('lock', 'Airlock', [-W, 0, W, LOCK], [0, 5.2], '#a8622a'), zone('garden', 'The garden', [-IN, LOCK, IN, 26.4], [2.4, 20], '#3d6b3a'),
  zone('west', 'Seed racks', [-W, LOCK, -IN, SEAL], [-10, 11], '#7a3d68', -.1, FLAT), zone('east', 'Cold racks', [IN, LOCK, W, SEAL], [10, 11], '#33646b', -.1, FLAT),
  zone('high', 'West gallery', [-W, LOCK, -IN, SEAL], [-10, 13], '#7a3d68', UP - .1), zone('high-e', 'East gallery', [IN, LOCK, W, SEAL], [10, 13], '#33646b', UP - .1),
  zone('a', 'Cell A', [-W, SEAL, -IN, BACK], [-7.4, 22], '#8a3a5c'), zone('b', 'Cell B', [IN, SEAL, W, BACK], [7.4, 22], '#2f7f80'), zone('back', 'Roots', [-W, 26.4, W, V], [0, 33], '#7d7a70'),
];
const HOLES = both([
  ['aisle', `v ${LOCK}`, -11.2, -9.2, 0, 0], ['middle', `v ${LOCK}`, -3.4, -1.2, 0, 0], ['branch', `x ${-IN}`, 10.6, 12.4, 0, 0], ['seal', `v ${SEAL}`, -9, -7.2, 0, 0], ['squeeze', `v ${SEAL}`, -13.4, -11.8, 0, 0, { kind: 'under' }],
  ['side', `x ${-IN}`, 21.4, 23.2, 0, 0], ['rear', `v ${BACK}`, -9.4, -7.6, 0, 0], ['rear-far', `v ${BACK}`, -13.4, -11.8, 0, 0], ['up', `x ${-IN}`, 15.6, 17.4, 0, 0, { y: UP }],
], hole).concat([['north-w', 'v 26.4', -3.8, -2, 0, 0], ['north-e', 'v 26.4', 2, 3.8, 0, 0], ['start', 'v 0', -1, 1, 0, 0, { gate: true }], ['exit', `v ${V}`, -1, 1, 0, 0, { gate: true }]]);
const WALLS = [
  ['v 0', -W, W, 0, TOP], [`v ${V}`, -W, W, 0, TOP], [`x ${-W}`, 0, V, 0, TOP], [`x ${W}`, 0, V, 0, TOP], [`v ${LOCK}`, -W, W, 0, TOP], ['v 26.4', -IN, IN, 0, TOP],
  ...both([[`x ${-IN}`, LOCK, BACK, 0, TOP], [`v ${SEAL}`, -W, -IN, 0, FLAT], [`v ${BACK}`, -W, -IN, 0, TOP]], wall),
  ['v -4.4', -3.3, 3.3, 0, UP], ['x -3.3', -4.4, 0, 0, UP], ['x 3.3', -4.4, 0, 0, UP], [`v ${V + 4.4}`, -3.3, 3.3, 0, UP], ['x -3.3', V, V + 4.4, 0, UP], ['x 3.3', V, V + 4.4, 0, UP],
];
const STAIRS = [[-5.2, -3.7, 'v', STEP, 1, 0], [3.7, 5.2, 'v', STEP, 1, 0]];
const RAILS = [[-3.7, HIGH, 3.7, HIGH, UP], [-IN, 17.9, -1.4, 17.9, UP], [1.4, 17.9, IN, 17.9, UP], ...both([[-W, SEAL, -11.6, SEAL, UP], [-9.4, SEAL, -IN, SEAL, UP]])];
const THINGS = [
  ['tree', -1.2, 10.6, 1.2, 13, TOP], ['planter', -1.5, 20, 1.5, 21.4, 1.2], ['rootwall', -1.6, 30.4, 1.6, 31.4, 2.4], ['lockdesk', -1.4, 3.6, 1.4, 4.8, 1.2], ['planter', -.9, 23.4, .9, 24.6, 1.2],
  ...things([
    ['crate', -6.4, 2.4, -5, 3.8, 1.2], ['suits', -13.9, 2, -13.1, 5.4, 2.2], ['mud', -9.2, 5, -7.6, 6.4, 1.2],
    ['growrack', -13.9, 9.4, -12.9, 13.4, 2.4], ['growrack', -8.7, 8.4, -7.7, 9.8, 2.4], ['growrack', -11, 14, -8.4, 15, 2.4], ['planter', -8.2, 11.9, -6.9, 13.1, 1.2], ['crate', -13.9, 16, -12.6, 17.2, 1.2],
    ['planter', -9.6, 9.6, -7.4, 10.8, 1.2, UP], ['cores', -13.6, 11.4, -12.4, 13.6, 2.2, UP], ['planter', -10.2, 14.6, -8.2, 15.7, 1.2, UP],
    ['pod', -11, 23.4, -9, 25.4, 3], ['crate', -8.4, 26, -7, 27.3, 1.2], ['icebox', -13.9, 20.2, -12.7, 22, 1.2], ['planter', -13.8, 27, -12.6, 28.4, 1.2], ['growrack', -11.2, 20.3, -9.4, 21.2, 1.2],
    ['roots', -5.2, 33.2, -3.4, 34.6, 1.2], ['growrack', -11.4, 32.6, -8.6, 33.6, 2.4], ['crate', -13.6, 34.6, -12.2, 36, 1.2],
  ]),
];
const CHECKPOINTS = [[-12.4, 1.2, 0], [12.4, 1.2, 0], [-7, 6.6, 0], [7, 6.6, 0], [-13.4, 8.6, UP], [13.4, 8.6, UP], [-6.6, 28.6, 0], [6.6, 28.6, 0], [-10, 36, 0], [10, 36, 0]];
const LAMPS = [
  [0, -2.2, 2.95, 'tube', PALE, 24, 8], [0, V + 2.2, 2.95, 'tube', PALE, 24, 8], [0, 3, 5.8, 'bell', WARM, 78, 8], [0, 22.6, 6, 'cage', GREEN, 51, 8.5], [0, 34, 5.6, 'bell', PALE, 75, 8.5],
  ...[[-10, 11.4, 2.85, 'tube', PINK, 41, 7], [-9.4, 16.6, 2.85, 'tube', PINK, 24, 6], [-9.8, 12.6, 6.4, 'tube', PINK, 44, 7.5], [-10, 22.4, 6.4, 'bell', WARM, 82, 8.5], [-9.6, 34.4, 5.2, 'cage', PALE, 37, 7], [-9.4, 3.6, 5.6, 'cage', PALE, 34, 7]].flatMap(([x, v, y, kind, colour, ...more]) => [[x, v, y, kind, colour, ...more], [-x, v, y, kind, colour === PINK ? COLD : colour, ...more]]),
];
export const ARK = {
  id: 'ark', name: 'The Ark', text: 'A seed vault, overgrown from inside', goal: '', arena: true, about: 'A seed vault, overgrown from inside: a garden between two sealed cells',
  bout: { kind: 'drill', text: 'The drill: one brings a drill to either of two cells and holds the place, the other one has to stop it. Nobody gets up again before the round is over', cells: [{ id: 'a', name: 'Cell A', at: [-10, 24.4, 0] }, { id: 'b', name: 'Cell B', at: [10, 24.4, 0] }], attack: [0, 1.6, 0, 0], defend: [0, 35.8, 0, 180] },
  zones: ZONES, holes: HOLES, links: [], optional: [], shut: 0, walls: WALLS, roofs: [[-W, 0, W, V, TOP], [-3.3, -4.4, 3.3, 0, UP], [-3.3, V, 3.3, V + 4.4, UP]], ground: [[-W, 0, W, V], [-3.3, -4.4, 3.3, 0], [-3.3, V, 3.3, V + 4.4]], dug: [], open: [],
  decks: [[-W, LOCK, -IN, SEAL], [IN, LOCK, W, SEAL], [-IN, HIGH, IN, 17.9]], gaps: [], stairs: STAIRS, rails: RAILS, things: THINGS, loose: [], shelves: [], checkpoints: CHECKPOINTS, start: { x: 0, y: 0, z: 2.8 }, yard: { x: 0, y: 0, z: -V - 2.8 }, floors: [0, UP],
  high: TOP, bounds: { x0: -W - .4, x1: W + .4, z0: -V - 4.8, z1: 4.8 }, loud: [], crew: { zone: 'ark-garden', at: [0], watch: { x: 0, y: 0, z: 0 } },
  lamps: LAMPS, sky: [[-3, 9, 3, 14.6], [-2.2, 19, 2.2, 23.4]], bars: { x: 1.5, z: 3 },
  light: { sun: unit([.16, .90, -.20]), sunny: [3.4, 2.9, 1.9], sky: [.26, .36, .34], fog: .010, fill: [.036, .042, .041] },
};
