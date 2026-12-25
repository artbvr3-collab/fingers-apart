/* The Marrow: a freighter that lies aground on a sea that dried up, as data (site.js says what the tables mean). Five parts in a row for the contest Front line
   (notes/bouts.md): deck, cabins, hold, cabins, deck. The duel goes across the ship in each, from the port side to starboard. The ship looks the same when it is turned
   half round the middle (0, V / 2), and the decks and cabins are their own mirror as well, so nobody has the better side anywhere. */
import { UP, SLAB } from './site.js';
import { WARM, PALE, COLD, HOT, unit } from './site-light.js';

export const V = 46.2, W = 11, TOP = 6.8, LOW = 3.4, HULL = 2.6, CUTS = [11, 18.7, 27.5, 35.2]; const MID = V / 2, EDGE = 2.33, BOOM = 5.4;   // the bulkheads between the parts; the bridge over the hold; what the lamps of the decks hang from
const turn = ([x0, v0, x1, v1, ...more]) => [-x1, V - v1, -x0, V - v0, ...more], mirror = ([x0, v0, x1, v1, ...more]) => [-x1, v0, -x0, v1, ...more], both = (list, f) => list.flatMap(q => [q, f(q)]), kinded = f => ([kind, ...box]) => [kind, ...f(box)];
/* a thing of a deck or a cabin, on both sides of the keel and at both ends of the ship */
const four = list => both(both(list, kinded(mirror)), kinded(turn));
const NAMES = ['South deck', 'South cabins', 'The hold', 'North cabins', 'North deck'], TINTS = ['#a8622a', '#8a4b34', '#7d7a70', '#33646b', '#2f7f80'], IDS = ['marrow-deck', 'marrow-cabins', 'marrow-hold', 'marrow-berths', 'marrow-bow'], ENDS = [0, ...CUTS, V];
const ZONES = IDS.map((id, i) => ({ id, name: NAMES[i], rect: [-W, ENDS[i], W, ENDS[i + 1], -.1, 9], at: [i === 2 ? 5 : 3.4, i < 2 ? ENDS[i] + 6.2 : i > 2 ? ENDS[i + 1] - 6.2 : MID - .2], tint: TINTS[i], spots: [], crowd: 0 }));
/* two shutters in every bulkhead */
const SHUT = [[[-4.4, -2.2], [2.2, 4.4]], [[-10.4, -8.4], [2.2, 4.4]], [[-4.4, -2.2], [8.4, 10.4]], [[-4.4, -2.2], [2.2, 4.4]]];   // into the hold beside the stairs
const HOLES = CUTS.flatMap((v, i) => SHUT[i].map(([a, b], k) => [`s${i}${'ab'[k]}`, `v ${v}`, a, b, IDS[i], IDS[i + 1], { gate: true }])).concat([
  ['start', 'v 0', -1, 1, 0, 0, { gate: true }], ['exit', `v ${V}`, -1, 1, 0, 0, { gate: true }],
], [15.4, V - 15.4].flatMap((v, k) => [[8.6, 10.2], [.9, 2.5], [-2.5, -.9], [-10.2, -8.6]].map(([a, b], i) => [`hall${k}${i}`, `v ${v}`, a, b, 0, 0])),   // from the cabins to the corridor
[0, 1].flatMap(k => { const at = (a, b) => k ? [V - b, V - a] : [a, b]; return [[`west${k}`, 'x -5.5', ...at(12.9, 14.5), 0, 0], [`east${k}`, 'x 5.5', ...at(12.9, 14.5), 0, 0], [`crawl${k}`, 'x 0', ...at(12, 13.6), 0, 0, { kind: 'under' }]]; }));
const WALLS = [
  ...[0, V].map(v => [`v ${v}`, -W, W, 0, LOW]), ...CUTS.map((v, i) => [`v ${v}`, -W, W, 0, i % 3 ? TOP : LOW]),
  ...[-W, W].flatMap(x => [[0, 11, HULL], [11, 18.7, LOW], [18.7, 27.5, TOP], [27.5, 35.2, LOW], [35.2, V, HULL]].map(([a, b, h]) => [`x ${x}`, a, b, 0, h])),
  ...[15.4, V - 15.4].map(v => [`v ${v}`, -W, W, 0, LOW]), ...[-5.5, 0, 5.5].flatMap(x => [[`x ${x}`, 11, 15.4, 0, LOW], [`x ${x}`, V - 15.4, V - 11, 0, LOW]]),
  ['v -4.4', -3.3, 3.3, 0, UP], ['x -3.3', -4.4, 0, 0, UP], ['x 3.3', -4.4, 0, 0, UP], [`v ${V + 4.4}`, -3.3, 3.3, 0, UP], ['x -3.3', V, V + 4.4, 0, UP], ['x 3.3', V, V + 4.4, 0, UP],
];
const STAIRS = [[18.9, 20.3, 'x', -EDGE - UP / .6, 1, 0], [V - 20.3, V - 18.9, 'x', EDGE + UP / .6, -1, 0]];
/* the bridge over the hold: open where the stairs arrive, and at one corner on each side to jump down */
const RAILS = both([[-EDGE, 20.3, -EDGE, 25, UP]], turn);
const THINGS = [
  ...four([
    ['cargo', 4.2, 1.5, 5.8, 3, 1.2], ['drums', 7.6, 1.2, 8.8, 2.4, 1.2], ['bollards', 7, 4.6, 7.6, 6.4, 1.2], ['vent', 4.5, 7.6, 5.7, 8.8, 2.4], ['cargo', 7.4, 8.2, 9, 9.7, 1.2],
    ['bunk', 6, 11.25, 8, 12.15, 1.7], ['table', 2.4, 12.9, 4.2, 13.8, 1.2], ['lockers', 3.4, 14.75, 5.2, 15.2, 2.1], ['cabinet', 6.2, 14.75, 7.6, 15.2, 2], ['pipestack', 5.2, 17.5, 6.8, 18.5, 1.2],
  ]),
  ...both([['windlass', -1.6, 3.7, 1.6, 7.1, 2.4], ['boiler', -.6, 15.6, .6, 17.1, 2.4]], kinded(turn)),
  ['cargo', -1.3, 22, 1.3, 24.2, 2.4], ['plate', -.9, MID - .06, .9, MID + .06, 1.2, UP],
  ...both([['crate', -7.9, 22.4, -6.5, 23.8, 1.2], ['container', -10.2, 25.2, -5.2, 27.3, 2.6], ['cargo', -4.9, 21.6, -3.6, 22.9, 1.2]], kinded(turn)),
];
const CHECKPOINTS = [[-9.8, 9.9, 0], [9.8, 3.6, 0], [-9.6, 12.4, 0], [9.9, 17.2, 0], [-9.8, 21.4, 0], [0, 1.4, 0]].flatMap(([x, v, y]) => [[x, v, y], [-x, V - v, y]]);
const LAMPS = both([
  [0, -2.2, 2.95, 'tube', PALE, 24, 9], [-6.4, 5.5, 5, 'cage', WARM, 46, 9], [6.4, 5.5, 5, 'cage', WARM, 46, 9],
  [-8.2, 13.2, 3, 'tube', WARM, 26, 6.5], [-2.8, 13.2, 3, 'tube', PALE, 20, 6.5], [2.8, 13.2, 3, 'tube', PALE, 20, 6.5], [8.2, 13.2, 3, 'tube', WARM, 26, 6.5], [-7, 17, 3, 'cage', HOT, 22, 7], [7, 17, 3, 'cage', HOT, 22, 7],
  [-7.2, 23, 5.8, 'bell', WARM, 72, 9.5],
], ([x, v, y, kind, colour, ...more]) => [-x, V - v, y, kind, colour === WARM && v > 20 ? COLD : colour, ...more]).concat([[0, MID, 5.9, 'bell', PALE, 34, 8]]);

/* where a duel begins: the host always to port, the guest to starboard, as far from everything as each other: [x, v, y, yaw] */
const across = (x, v) => ({ host: [-x, v, 0, 90], guest: [x, v, 0, -90] }), POSTS = [across(9.8, 5.5), across(9.6, 12.7), { host: [-9.8, 23.1, 0, 90], guest: [9.8, 23.1, 0, -90] }, across(9.6, V - 12.7), across(9.8, V - 5.5)];
export const MARROW = {
  id: 'marrow', name: 'The Marrow', text: 'A freighter on the bed of a dry sea', goal: '', arena: true, about: 'A freighter on the bed of a dry sea: two decks, cabins, a hold',
  bout: { kind: 'front', text: 'Front line: win a duel and the fight moves one part of the ship towards their end. Break through the last one', gates: CUTS.map((_, i) => [`s${i}a`, `s${i}b`]), parts: POSTS.map((p, i) => ({ ...p, zone: IDS[i], name: NAMES[i] })) },
  zones: ZONES, holes: HOLES, links: [], optional: [], shut: 0, walls: WALLS,
  roofs: [[-W, 11, W, 18.7, LOW], [-W, 18.7, W, 27.5, TOP], [-W, 27.5, W, 35.2, LOW], [-3.3, -4.4, 3.3, 0, UP], [-3.3, V, 3.3, V + 4.4, UP], [-8, 5.3, 8, 5.7, BOOM], [-8, V - 5.7, 8, V - 5.3, BOOM]], ground: [[-W, 0, W, V], [-3.3, -4.4, 3.3, 0], [-3.3, V, 3.3, V + 4.4]], dug: [], open: [], air: [-W, 0, W, V],
  decks: [[-EDGE, 18.7, EDGE, 27.5]], gaps: [], stairs: STAIRS, rails: RAILS, things: THINGS, loose: [], shelves: [], checkpoints: CHECKPOINTS, start: { x: 0, y: 0, z: 2.8 }, yard: { x: 0, y: 0, z: -V - 2.8 }, floors: [0, UP],
  drop: -1.2, high: TOP, bounds: { x0: -W - .4, x1: W + .4, z0: -V - 4.8, z1: 4.8 }, loud: [], crew: { zone: 'marrow-hold', at: [0], watch: { x: 0, y: 0, z: 0 } },
  lamps: LAMPS, sky: both([[-6.6, 20.6, -3.6, 24.4]], turn), bars: { x: 1.5, z: 2 },
  light: { sun: unit([.10, .42, .62]), sunny: [3.1, 1.75, .85], sky: [.42, .36, .50], fog: .006, fill: [.036, .033, .038] },   // an evening that does not end; the sun stands over the bow, so it is in nobody's eyes in a duel
};
