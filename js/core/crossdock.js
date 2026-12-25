/* The Cross Dock: the small map for two players against each other, as data (site.js says what the tables mean). One hall with three lanes and
   a bridge across them. It looks the same from both ends: every wall, thing and lamp has its twin, turned half round the middle (0, V / 2), so
   nobody has the better side. Both halves have a colour of their own, so that one knows where one is. Rules of the fight: modes/versus.js. */
import { UP, SLAB } from './site.js';
import { WARM, PALE, COLD, unit } from './site-light.js';

export const V = 26.4; const W = 11, TOP = 6.8, IN = 5.5, FROM = 11.27, TO = V - FROM;   // length, half the width, roof; the walls between the lanes; the bridge
const turn = (a, b) => [-b, -a], over = (a, b) => [V - b, V - a];
/* a thing and its twin */
const pair = ([kind, x0, v0, x1, v1, ...rest]) => { const [a, c] = turn(x0, x1), [b, d] = over(v0, v1); return [[kind, x0, v0, x1, v1, ...rest], [kind, a, b, c, d, ...rest]]; };
const ZONES = [
  { id: 'cross-south', name: 'South bay', rect: [-W, 0, W, FROM, -.1, TOP], at: [0, 6], tint: '#a8622a' },
  { id: 'cross-mid', name: 'The bridge', rect: [-W, FROM, W, TO, -.1, TOP], at: [3.4, V / 2], tint: '#7d7a70' },
  { id: 'cross-north', name: 'North bay', rect: [-W, TO, W, V, -.1, TOP], at: [0, V - 6], tint: '#2f7f80' },
].map(z => ({ ...z, spots: [], crowd: 0 }));
const HOLES = [
  ['west', `x ${-IN}`, V / 2 - 1.1, V / 2 + 1.1, 0, 0], ['east', `x ${IN}`, V / 2 - 1.1, V / 2 + 1.1, 0, 0],                               // under the bridge from lane to lane
  ['west-window', `x ${-IN}`, 15.8, 17.6, 0, 0, { kind: 'window' }], ['east-window', `x ${IN}`, V - 17.6, V - 15.8, 0, 0, { kind: 'window' }],
  ['start', 'v 0', -1, 1, 0, 0, { gate: true }], ['exit', `v ${V}`, -1, 1, 0, 0, { gate: true }],                                         // the two cabins where a match begins
];
const WALLS = [
  ['v 0', -W, W, 0, TOP], [`v ${V}`, -W, W, 0, TOP], [`x ${-W}`, 0, V, 0, TOP], [`x ${W}`, 0, V, 0, TOP], [`x ${-IN}`, 8.4, 18, 0, UP - SLAB], [`x ${IN}`, 8.4, 18, 0, UP - SLAB],
  ['v -4.4', -3.3, 3.3, 0, UP], ['x -3.3', -4.4, 0, 0, UP], ['x 3.3', -4.4, 0, 0, UP], [`v ${V + 4.4}`, -3.3, 3.3, 0, UP], ['x -3.3', V, V + 4.4, 0, UP], ['x 3.3', V, V + 4.4, 0, UP],
];
const FOOT = FROM - UP / .6, STAIRS = [[-10.8, -9, 'v', FOOT, 1, 0], [9, 10.8, 'v', V - FOOT, -1, 0]];
/* the edges of the bridge: open where one may jump down */
const RAILS = [[-9, FROM, -6.4, FROM, UP], [-4.2, FROM, 2, FROM, UP], [4.4, FROM, 10.8, FROM, UP]].flatMap(([a, v, b, , y]) => [[a, v, b, v, y], [-b, V - v, -a, V - v, y]]);
const THINGS = [
  ['container', -1.3, V / 2 - 2.6, 1.3, V / 2 + 2.6, 2.7],                                       // the middle: nobody looks from cabin to cabin
  ...[
    ['crate', -3.5, 3.6, -2.1, 4.7, 1.2], ['barrier', 1.9, 6.6, 3.7, 7.2, 1.2], ['stack', 7, 3.4, 8.4, 4.8, 2.4], ['crate', 5.6, 3.6, 6.9, 4.7, 1.2], ['crate', -7.7, 8.4, -6.4, 9.5, 1.2],
    ['crate', 7.4, 8.8, 8.7, 9.9, 1.2], ['crate', -3.9, 9, -2.7, 10.1, 1.2], ['plate', -8.4, FROM + .03, -6.6, FROM + .15, 1.2, UP], ['plate', 3, FROM + 1.4, 3.12, FROM + 2.5, 1.2, UP],
  ].flatMap(pair),
];
/* where one gets up again: the farthest from the other one that they cannot see */
const CHECKPOINTS = [[-9.8, 1.4, 0], [9.6, 1.4, 0], [0, 1.5, 0], [9.8, 12, 0]].flatMap(([x, v, y]) => [[x, v, y], [-x, V - v, y]]);
const LAMPS = [
  ...[[0, -2.2, 2.95, 'tube', PALE, 14, 9], [-7.6, 4.2, 5.7, 'bell', WARM, 72, 10], [3.4, 5.2, 5.7, 'bell', WARM, 70, 10], [-3.4, 13.2, 2.85, 'tube', PALE, 15, 8], [-8.2, 13.2, 2.85, 'tube', PALE, 13, 8]].flatMap(l => [l, [-l[0], V - l[1], l[2], l[3], l[4] === WARM ? COLD : l[4], ...l.slice(5)]]),
  [0, V / 2, 5.9, 'bell', PALE, 46, 10],   // over the bridge. No more than seven lamps may meet in one place (site-trace.js), so the others do not reach far
];
const SKY = [[-5.2, 8, -2.6, 10.6], [2.6, V - 10.6, 5.2, V - 8]];

export const CROSSDOCK = {
  id: 'crossdock', name: 'Cross Dock', text: 'One against one, three lanes and a bridge', goal: '', arena: true, about: 'Three lanes and a bridge, made for one against one',
  zones: ZONES, holes: HOLES, links: [], optional: [], shut: 0, walls: WALLS, roofs: [[-W, 0, W, V, TOP], [-3.3, -4.4, 3.3, 0, 3.2], [-3.3, V, 3.3, V + 4.4, 3.2]], ground: [[-W, 0, W, V], [-3.3, -4.4, 3.3, 0], [-3.3, V, 3.3, V + 4.4]], dug: [], open: [],
  decks: [[-W, FROM, W, TO]], gaps: [], stairs: STAIRS, rails: RAILS, things: THINGS, loose: [], shelves: [], checkpoints: CHECKPOINTS, start: { x: 0, y: 0, z: 2.8 }, yard: { x: 0, y: 0, z: -V - 2.8 }, floors: [0, UP],
  high: TOP, bounds: { x0: -W - .4, x1: W + .4, z0: -V - 4.8, z1: 4.8 }, loud: [], crew: { zone: 'cross-mid', at: [0], watch: { x: 0, y: 0, z: 0 } },
  lamps: LAMPS, sky: SKY, bars: { x: .85, z: 2 },
  light: { sun: unit([.34, .86, .30]), sunny: [.62, .92, 1.5], sky: [.10, .17, .30], fog: .008, fill: [.016, .019, .024] },   // more light than in the factory: here nobody may be missed for want of it
};
