/* The Proving Ground: the shooting range, a place to try guns and movement in, alone or with a friend, as data (site.js says what the tables
   mean). A firing lane with bots at measured distances along the west side; east of it a course over, under and through things, and behind that
   one that goes up: boxes of every height she can climb, gaps to jump, a balcony with and without a rail. The bots, `bots`, only stand there:
   [x, v, y, 'low' if crouched]; they look at where a run begins or at `watch`. What happens to them: modes/proving.js. */
import { UP, SLAB } from './site.js';
import { WARM, PALE, COLD, unit } from './site-light.js';

export const V = 44, WEST = -16.5, EAST = 16.5, TOP = 7.8, MID = -5.5, LINE = 5; const LOW = UP - SLAB, DECK = 30.8, IN = 6.6;   // length, outer walls, roof, the wall between lane and course, where one stands to shoot; the balcony
export const MARKS = [5, 10, 15, 20, 30];   // metres from the line to the bots of the lane, written on its wall
const ZONES = [
  { id: 'proving-lane', name: 'Firing lane', rect: [WEST, 0, MID, V, -.1, TOP], at: [-11, LINE], tint: '#a8622a' },
  { id: 'proving-vaults', name: 'Vault course', rect: [MID, 0, EAST, 22, -.1, TOP], at: [0, 5], tint: '#2f7f80' },
  { id: 'proving-climbs', name: 'Climbing course', rect: [MID, 22, EAST, V, -.1, TOP], at: [3.4, 24], tint: '#7d6a2a' },
].map(z => ({ ...z, spots: [], crowd: 0 }));
const HOLES = [
  ['start', 'v 0', -1, 1, 0, 0, { gate: true }], ['exit', `v ${V}`, -1, 1, 0, 0, { gate: true }],   // the exit stays shut: nobody has to leave
  ['lane-vaults', `x ${MID}`, 11, 13.2, 'proving-lane', 'proving-vaults'], ['lane-climbs', `x ${MID}`, 28.6, 30.8, 'proving-lane', 'proving-climbs'],
  /* three ways through one wall: over a sill, upright, crouched */
  ['sill', 'v 11', 9.1, 10.9, 0, 0, { kind: 'window' }], ['door', 'v 11', 11.8, 13.6, 0, 0], ['gap', 'v 11', 14.5, 16.1, 0, 0, { kind: 'under' }],
];
const WALLS = [
  ['v 0', WEST, EAST, 0, TOP], [`v ${V}`, WEST, EAST, 0, TOP], [`x ${WEST}`, 0, V, 0, TOP], [`x ${EAST}`, 0, V, 0, TOP], [`x ${MID}`, 5.5, V, 0, LOW], ['v 11', 8.8, EAST, 0, LOW],
  ['v -4.4', -3.3, 3.3, 0, UP], ['x -3.3', -4.4, 0, 0, UP], ['x 3.3', -4.4, 0, 0, UP], [`v ${V + 2.2}`, -1.1, 1.1, 0, UP], ['x -1.1', V, V + 2.2, 0, UP], ['x 1.1', V, V + 2.2, 0, UP],
];
const STAIRS = [[14.5, 16.3, 'v', DECK - UP / .6, 1, 0]];
const RAILS = [
  [-4.3, 19.6, -1.3, 19.6, 0],                                                                      // the last thing of the vaults
  [9.2, DECK, 14.5, DECK, UP], [IN, DECK, IN, 34.4, UP], [IN, 40.2, IN, V - .2, UP],                // the balcony: open at its corner and where the jumps lead to
];
const THINGS = [
  /* the lane: a counter to shoot over, cover for some of the bots */
  ['barrier', -15.6, 5.8, -12, 6.3, 1.1], ['barrier', -10.2, 5.8, -6.8, 6.3, 1.1], ['crate', -10.3, 18.6, -8.5, 19.4, 1.2], ['stack', -14.6, 23.6, -13.1, 25, 2.4], ['barrier', -11.9, 33.6, -9.9, 34.1, 1.2],
  /* vaults, one after another at a run: every height from a step to the chest */
  ['crate', -4.3, 7.6, -1.3, 8.2, .6], ['crate', -4.3, 11.6, -1.3, 12.2, .9], ['barrier', -4.3, 15.6, -1.3, 16.2, 1.2],
  /* the same with depth: the last that is vaulted, one to get up on, a pair with a gap to jump */
  ['crate', .3, 7.6, 2.9, 8.9, 1], ['plate', .3, 11.6, 2.9, 14.4, 1.1], ['crate', .3, 16.4, 2.9, 17.8, 1.2], ['crate', .3, 19.8, 2.9, 21.2, 1.2],
  /* under: short, long, short. A crouch, a slide, a roll */
  ['scanner', 4.5, 7.6, 7.3, 8.4, 2.6], ['scanner', 4.5, 11.6, 7.3, 15, 2.6], ['scanner', 4.5, 18.4, 7.3, 19.2, 2.6],
  /* corners to look round behind the wall */
  ['pillar', 9.6, 14.2, 10.4, 15, TOP], ['pillar', 12.4, 16, 13.2, 16.8, TOP], ['pillar', 15.1, 14.2, 15.9, 15, TOP], ['crate', 8.9, 18.4, 10.5, 19.2, 1.2], ['stack', 14.2, 19.2, 15.6, 20.6, 2.4],
  /* up: a hand, both hands, as high as she can */
  ['crate', .5, 25.4, 2.1, 27, 1.5], ['stack', .5, 28.6, 2.1, 30.2, 2], ['container', .5, 31.8, 2.1, 34, 2.5],
  /* gaps: 2.2 m, 3 m, then higher and on to the balcony, an edge to catch */
  ['container', -4.3, 24.6, -1.5, 27.6, 2.4], ['container', -4.3, 29.8, -1.5, 32.8, 2.4], ['container', -4.3, 35.8, -1.5, 39.4, 2.4], ['container', .9, 36, 3.6, 39.4, 3.4],
  /* on to the balcony from below: its bare edge, and a rail to pull up on and get over */
  ['crate', 7, 29, 8.8, 30.4, 1.2], ['crate', 10.4, 29, 12.2, 30.4, 1.2],
  /* under it: posts, a low way, corners */
  ['column', 6.75, 35.6, 7.05, 35.9, LOW], ['column', 6.75, 39.8, 7.05, 40.1, LOW], ['column', 11.5, 31.1, 11.8, 31.4, LOW], ['partition', 10.6, 34, 10.9, 37, 2.5], ['partition', 12.4, 38.4, 14.8, 38.7, 2.5],
  /* on it */
  ['crate', 9.6, 33.2, 10.8, 34.4, 1.1, UP], ['stack', 12.6, 40.6, 14.2, 42.2, 2, UP],
];
const BOTS = [
  [-7.4, LINE + 5, 0], [-14.4, LINE + 10, 0], [-9.4, LINE + 15, 0, 'low'], [-12.6, LINE + 20, 0], [-10.9, LINE + 30, 0], [-7.6, LINE + 30, 0],   // the lane, by its marks: one crouched behind a crate, one half behind a stack, one behind a barrier and one beside it
  [-14.6, 2.2, 0],                                                                                  // for the baton
  [10, 20.6, 0], [15, 17.6, 0], [12.8, 18.8, 0, 'low'],                                             // round the corners
  [11.6, 36.6, UP], [9, 42, 0], [4.8, 41.6, 0],                                                     // on the balcony, under it, at the far end
];
/* no more than seven lamps may meet in one place (site-trace.js) */
const LAMPS = [
  [0, -2.2, 2.95, 'tube', PALE, 14, 8],
  ...[4.5, 16, 27.5, 39].map((v, i) => [-11, v, 6.6, 'bell', i % 2 ? PALE : WARM, 130, 11]),
  [.4, 5, 6.6, 'bell', PALE, 126, 11], [.4, 17, 6.6, 'bell', COLD, 126, 11], [-.6, 29, 6.6, 'bell', PALE, 126, 11], [1, 40, 6.6, 'bell', COLD, 126, 11],
  [12, 6, 6.6, 'bell', COLD, 112, 11], [12, 18, 6.6, 'bell', PALE, 118, 11], [11.4, 28, 6.6, 'bell', WARM, 112, 10], [11.4, 38, 7, 'bell', WARM, 86, 9],
  [9, 38.6, 2.85, 'tube', PALE, 24, 8], [13.6, 34, 2.85, 'tube', PALE, 24, 8],
];

export const PROVING = {
  id: 'proving', name: 'Proving Ground', text: 'Bots that stand still, and things to climb', goal: '', range: true, bots: BOTS,
  zones: ZONES, holes: HOLES, links: [], optional: [], shut: 0, walls: WALLS, roofs: [[WEST, 0, EAST, V, TOP], [-3.3, -4.4, 3.3, 0, 3.2], [-1.1, V, 1.1, V + 2.2, 3.2]], ground: [[WEST, 0, EAST, V], [-3.3, -4.4, 3.3, 0], [-1.1, V, 1.1, V + 2.2]], dug: [], open: [],
  decks: [[IN, DECK, EAST, V]], gaps: [], stairs: STAIRS, rails: RAILS, things: THINGS, loose: [], shelves: [], checkpoints: [[0, 1.6, 0], [-11, 3, 0], [3.8, 23.4, 0]], start: { x: 0, y: 0, z: 2.8 }, yard: { x: 0, y: 0, z: -V - 1.1 }, floors: [0, UP],
  high: TOP, bounds: { x0: WEST - .4, x1: EAST + .4, z0: -V - 2.6, z1: 4.8 }, loud: [], crew: { zone: 'proving-climbs', at: [0], watch: { x: 0, y: 0, z: 0 } },
  lamps: LAMPS, sky: [[-13.2, 20.4, -9.8, 23.6], [3.6, 9.4, 6.8, 12.6], [3.8, 31.6, 6.2, 35]], bars: { x: .85, z: 2 },
  light: { sun: unit([.34, .86, .30]), sunny: [.62, .92, 1.5], sky: [.10, .17, .30], fog: .006, fill: [.040, .043, .048] },   // light enough to look at hands and feet anywhere
};
