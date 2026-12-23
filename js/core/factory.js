/* The factory: one connected building on three levels. Data first, then factory() puts it together.
   Plans are drawn in x (west is negative) and v, metres from the south wall inwards (z = −v). Everything solid is an
   axis-aligned box { x0, x1, y0, y1, z0, z1, kind }, floors and roofs too; world.js explains `thin`, `step`, ramps and gates.
   Heights: BASE the tunnels, 0 the halls, UP the catwalks and offices. The main walls stand on multiples of 1.1 m, so that
   the points of the bounced light (lamps.js) fall on both sides of them and never inside.
   What stays the same in every run: the building, the machines, the lamps, the signs. What changes: who waits where, what
   lies around, which areas are quiet, a few shut gates (OPTIONAL) and some loose cover (LOOSE).
   Rules for a change, all tested in tests/factory.test.mjs: every hiding place, thing and checkpoint can be reached and left;
   every area keeps at least WAYS open ways in; 1.25 m between things, 1.2 m high cover, 1.45 m openings to crouch under. */
import { Index } from './world.js';
import { CAMERA, SIZE } from './rooms.js';
import { hang } from './factory-lamps.js';

export const UP = 3.4, BASE = -3.4, SLAB = .25, WAYS = 3;
const TOP = 6.8, HIGH = 9.2, T = SIZE.wall / 2, RUN = .6, TREAD = .3, RAIL = 1.1;   // roofs; half a wall; slope of the stairs; depth of a step; height of a railing

/* The areas. rect: [x0, v0, x1, v1, y0, y1]; at: where the pointer leads; tint: the painted foot of the walls;
   crowd: how likely one more enemy is, few: never fewer than that.
   doors: where somebody may come from, if there is no hole in a wall;
   spots: hiding places, [x, v] or [x, v, x2, v2] with the place to look out from, or [x, v, 'low'] behind low cover; the level is `y` or the last number */
export const ZONES = [
  { id: 'dock', name: 'Loading dock', rect: [-11, 0, 11, 12.1, 0, TOP], at: [0, 9.6], tint: '#8a6a2c', crowd: .3,
    spots: [[-2.9, 6.35, 'low'], [2.3, 8.25, 'low'], [6.5, 9, 4.5, 9], [9.4, 11, 'low'], [-7.3, 8.1, -5.3, 7.9], [-9.8, 2, -9.8, 3.6], [9.6, 1.6, 9.4, 3], [-6.4, 11.2, -6.4, 9.6, UP], [-9.4, 9.8, UP]] },
  { id: 'stores', name: 'Stores', rect: [-22, 0, -11, 12.1, 0, UP - .1], at: [-12.4, 6.6], tint: '#7d5a3a', crowd: 0,
    spots: [[-17, 1.2], [-20.9, 3.9], [-15.4, 4.2, -13, 4.1], [-18, 6.5, -15.1, 6.6], [-14.1, 6.75, 'low'], [-20.9, 8.3], [-16.6, 9.4, -12.9, 9.4], [-12.2, 1.1], [-12.4, 11]] },
  { id: 'control', name: 'Control room', rect: [-22, 0, -11, 20.9, UP - .1, TOP], at: [-14.4, 10.4], y: UP, tint: '#2f7f80', crowd: .7,
    spots: [[-13.8, 1.55, 'low'], [-13.8, 5.6, 'low'], [-17.7, 1.2, -17.6, 4.5], [-19.8, 1.75, 'low'], [-20.9, 7.4], [-17.4, 7.2, -15.6, 9.4], [-16.4, 15.5, 'low'], [-20.1, 18.6, -18.9, 19.7], [-18.7, 14.9], [-11.8, 15.3, 'low'], [-12.6, 19.6]] },
  { id: 'boiler', name: 'Boiler house', rect: [-22, 12.1, -11, 34.1, 0, TOP], at: [-14, 21.6], tint: '#55604e', crowd: .6,
    spots: [[-18.4, 14.2, -16.2, 14.3], [-14.1, 19.1, -12.3, 19.2], [-16.8, 23.55, 'low'], [-20.1, 26.2, -18.4, 26.2], [-20.1, 30.8, -18.4, 31], [-14.1, 30.6, -12.2, 30.8], [-21, 13.2], [-14.2, 32.95, 'low'], [-20.6, 19.4]] },
  { id: 'hall', name: 'Press hall', rect: [-11, 12.1, 11, 34.1, 0, UP - .1], at: [0, 16.2], tint: '#4f6470', crowd: .8, few: 2,
    spots: [[-.5, 15.95, 'low'], [-6.8, 18, -5.2, 18.1], [-6.8, 25.2, -5.1, 25.3], [-6.8, 29.4, -4.9, 29.3], [2.5, 30.85, 'low'], [-2.6, 31.05, 'low'], [6.8, 29.5, 5, 29.5], [6.6, 21.1, 5.1, 21.2], [6.6, 16.8, 4.9, 16.4], [9.9, 24.2], [-10, 21.4]] },
  { id: 'catwalk', name: 'Catwalks', rect: [-11, 12.1, 11, 34.1, UP - .1, HIGH], at: [-9.8, 23.1], y: UP, tint: '#4f6470', crowd: .2,
    spots: [[-9.8, 14.4, -9, 14.5], [-9.3, 27, 'low'], [-9.6, 32.9], [0, 32.8, .4, 31.9], [5, 32, 'low'], [9.3, 26.6, 'low'], [10, 30.2], [3.2, 23.1], [-10.4, 31]] },
  { id: 'tunnels', name: 'Tunnels', rect: [-22, 0, 22, 34.1, BASE - .1, -.1], at: [1.1, 25.9], doors: [[3.4, 23.6], [-16.6, 25.4], [13.9, 24.8], [-3.5, 20]], y: BASE, tint: '#5b6b46', crowd: .4,
    spots: [[-8.6, 19.3, -10.2, 19.6], [-10.3, 22.3], [-14, 24.65, 'low'], [-16.6, 23.8], [1.2, 26.6], [-3.5, 26.5, -2.2, 26.6], [-3.5, 18.6], [8.6, 25.2, 'low'], [13.9, 25.7], [-7, 24.4]] },
  { id: 'packing', name: 'Packing line', rect: [11, 0, 22, 34.1, 0, TOP], at: [15.1, 16.8], tint: '#a8782a', crowd: .8, few: 2,
    spots: [[13.3, 3.65, 'low'], [18, 5.4, 'low'], [20.4, 6.1, 18.8, 6.4], [13.7, 9.5, 12.2, 9.4], [18, 14, 'low'], [20.3, 19.1, 18.7, 19.2], [15.7, 12.4], [19.1, 23.4, 'low'], [16.4, 25.2], [12, 32.6], [20.4, 32.4], [16.4, 29.6, 'low', UP], [12.6, 32.4, UP], [20.6, 31.8, UP]] },
  { id: 'foundry', name: 'Foundry', rect: [-14.3, 34.1, 14.3, 46.2, 0, HIGH], at: [8.4, 41.5], tint: '#3f5560', crowd: .8, few: 2,
    spots: [[-8.5, 41.2, -10.3, 41], [-11.7, 43.15, 'low'], [-5.7, 45.1, 'low'], [0, 44.1, 2.2, 44.2], [-4.2, 41.4, -4.3, 39], [10, 41, 'low'], [11.3, 38.8, 9.6, 38.6], [9.3, 44.8, 'low'], [13.3, 45], [-13.2, 38], [-5.6, 35.4, -5, 36.6, UP], [2.6, 36.4, UP]] },
];
/* Holes in the walls: [name, wall, from, to, area, area, options]. wall: 'v 12.1' runs along x, 'x -11' runs along v.
   y: the floor it stands on; kind: door (default), under (crouch), window (over a sill), both without a gate */
const HOLES = [
  ['dock-hall', 'v 12.1', 3, 5, 'dock', 'hall'], ['dock-hall-low', 'v 12.1', -9.4, -7, 'dock', 'hall', { kind: 'under' }], ['dock-hall-window', 'v 12.1', 7, 9.4, 0, 0, { kind: 'window' }],
  ['dock-stores', 'x -11', 4, 6, 'dock', 'stores'], ['dock-packing', 'x 11', 4, 6.6, 'dock', 'packing'],
  ['stores-boiler', 'v 12.1', -20, -18, 'stores', 'boiler'], ['stores-boiler-low', 'v 12.1', -14.4, -12.4, 'stores', 'boiler', { kind: 'under' }],
  ['boiler-hall', 'x -11', 14.3, 16.3, 'boiler', 'hall'], ['boiler-hall-far', 'x -11', 28.2, 30.2, 'boiler', 'hall'],
  ['hall-packing', 'x 11', 12.9, 14.9, 'hall', 'packing'], ['hall-packing-low', 'x 11', 28.2, 30.4, 'hall', 'packing', { kind: 'under' }],
  ['hall-foundry', 'v 34.1', -9.6, -7.6, 'hall', 'foundry'], ['hall-foundry-mid', 'v 34.1', 1, 3.4, 'hall', 'foundry'],
  ['packing-foundry', 'v 34.1', 11.8, 13.8, 'packing', 'foundry'], ['boiler-foundry', 'v 34.1', -13.8, -11.8, 'boiler', 'foundry'],
  ['dock-control', 'x -11', 9.4, 11.4, 'dock', 'control', { y: UP }], ['dock-catwalk', 'v 12.1', -10.7, -8.8, 'dock', 'catwalk', { y: UP }],
  ['control-catwalk', 'x -11', 18.4, 20.4, 'control', 'catwalk', { y: UP }], ['control-window', 'x -11', 13.2, 17.4, 0, 0, { y: UP, kind: 'window' }],
  ['control-boiler', 'v 20.9', -13.1, -11.2, 'control', 'boiler', { y: UP }], ['boiler-window', 'v 20.9', -20.4, -14.6, 0, 0, { y: UP, kind: 'window' }],
  ['catwalk-packing', 'x 11', 31.6, 33.6, 'catwalk', 'packing', { y: UP }], ['catwalk-foundry', 'v 34.1', -1, 1, 'catwalk', 'foundry', { y: UP }],
  ['start', 'v 0', -1, 1, 0, 0, { gate: true }], ['exit', 'v 46.2', 8.8, 11.2, 0, 0, { gate: true }],
];
/* ways without a wall: stairs, and the open edge of the pit */
const LINKS = [['hall', 'catwalk'], ['hall', 'tunnels'], ['boiler', 'tunnels'], ['packing', 'tunnels'], ['hall', 'tunnels'], ['control', 'stores']];
/* any of these may be shut at the start of a run; it opens when one of its two areas is clear */
export const OPTIONAL = ['dock-stores', 'dock-packing', 'boiler-hall', 'boiler-hall-far', 'hall-packing', 'hall-foundry', 'hall-foundry-mid', 'packing-foundry', 'boiler-foundry', 'dock-catwalk', 'catwalk-packing', 'catwalk-foundry'];
const SHUT = 4;

/* walls: [line, from, to, bottom, top] */
const WALLS = [
  ['v 0', -22, 22, 0, TOP], ['x -22', 0, 34.1, 0, TOP], ['x 22', 0, 34.1, 0, TOP], ['x -11', 0, 12.1, 0, TOP], ['x 11', 0, 12.1, 0, TOP], ['x -11', 12.1, 34.1, 0, HIGH], ['x 11', 12.1, 34.1, 0, HIGH],
  ['v 12.1', -22, -11, 0, TOP], ['v 12.1', -11, 11, 0, HIGH], ['v 20.9', -22, -11, UP - SLAB, TOP], ['v 34.1', -22, -14.3, 0, TOP], ['v 34.1', -14.3, 14.3, 0, HIGH], ['v 34.1', 14.3, 22, 0, TOP],
  ['x -14.3', 34.1, 46.2, 0, HIGH], ['x 14.3', 34.1, 46.2, 0, HIGH], ['v 46.2', -14.3, 14.3, 0, HIGH],
  ['v -4.4', -3.3, 3.3, 0, 3.4], ['x -3.3', -4.4, 0, 0, 3.4], ['x 3.3', -4.4, 0, 0, 3.4], ['v 50.6', 6.6, 13.4, 0, 3.4], ['x 6.6', 46.2, 50.6, 0, 3.4], ['x 13.4', 46.2, 50.6, 0, 3.4],   // the places before the start and behind the exit
];
const ROOFS = [[-22, 0, -11, 34.1, TOP], [-11, 0, 11, 12.1, TOP], [11, 0, 22, 34.1, TOP], [-11, 12.1, 11, 34.1, HIGH], [-14.3, 34.1, 14.3, 46.2, HIGH], [-3.3, -4.4, 3.3, 0, 3.2], [6.6, 46.2, 13.4, 50.6, 3.2]];
/* the ground, what is dug out of it (rooms of the tunnels) and where it is open to above */
const GROUND = [[-22, 0, 22, 34.1], [-14.3, 34.1, 14.3, 46.2], [-3.3, -4.4, 3.3, 0], [6.6, 46.2, 13.4, 50.6]];
const PIT = [-4.4, 17.6, 4.4, 27.5], WELL_W = [-17.5, 25.7, -15.7, 31.4], WELL_E = [13, 18.73, 14.8, 24.4];
export const DUG = [PIT, [-17.5, 23.1, -4.4, 25.7], [-11, 18.7, -6, 23.1], [-6, 19, -4.4, 21], WELL_W, [4.4, 24.4, 14.8, 27], WELL_E], OPEN = [PIT, WELL_W, WELL_E];
/* floors at UP: [x0, v0, x1, v1]; HOLE: the broken floor of the office, a way down into the stores */
const HOLE = [-21, 9, -19, 11], DECKS = [[-22, 0, -11, 20.9], [-11, 8.8, -4.4, 12.1], [-11, 12.1, -8.6, 34.1], [-8.6, 31.4, 11, 34.1], [8.6, 21.27, 11, 31.4], [-8.6, 22, 8.6, 24.2], [11, 28.6, 22, 34.1], [-6.6, 34.1, 6.6, 37.4]];
/* stairs: [across0, across1, axis, foot, direction it climbs, y at the foot] */
const STAIRS = [[10.1, 11.9, 'x', 1.27, -1, 0], [9, 10.8, 'v', 15.6, 1, 0], [-13, -11.2, 'v', 26.57, -1, 0], [2.5, 4.3, 'v', 23.27, -1, BASE], [-17.5, -15.7, 'v', 25.7, 1, BASE], [13, 14.8, 'v', 24.4, -1, BASE], [20, 21.8, 'v', 22.93, 1, 0], [4.7, 6.5, 'v', 43.07, -1, 0]];
/* railings: [x0, v0, x1, v1, y]; the gaps between them are the places to jump down */
const RAILS = [
  [-4.4, 8.8, -4.4, 10.1, UP], [-11, 8.8, -8.4, 8.8, UP], [-6.6, 8.8, -4.4, 8.8, UP],                                                                  // dock balcony
  [-8.6, 12.3, -8.6, 20.4, UP], [-8.6, 24.2, -8.6, 31.4, UP], [-8.6, 31.4, -2.6, 31.4, UP], [-1, 31.4, 8.6, 31.4, UP], [8.6, 21.3, 8.6, 22, UP], [8.6, 24.2, 8.6, 27.6, UP], [8.6, 29.2, 8.6, 31.4, UP], [-8.6, 22, -3.2, 22, UP], [.4, 22, 8.6, 22, UP], [-8.6, 24.2, 8.6, 24.2, UP],
  [-4.4, 17.6, -4.4, 19.6, 0], [-4.4, 21.2, -4.4, 27.5, 0], [4.4, 17.6, 4.4, 27.5, 0], [-4.4, 17.6, 2.5, 17.6, 0], [-4.4, 27.5, -1.6, 27.5, 0], [.2, 27.5, 4.4, 27.5, 0], [2.42, 17.6, 2.42, 23.3, 0],          // the pit
  [-17.5, 25.7, -17.5, 31.4, 0], [-15.7, 25.7, -15.7, 31.4, 0], [-17.5, 25.7, -15.7, 25.7, 0], [13, 18.73, 13, 24.4, 0], [14.8, 18.73, 14.8, 24.4, 0], [13, 24.4, 14.8, 24.4, 0],
  [11.2, 28.6, 14.2, 28.6, UP], [18.6, 28.6, 20, 28.6, UP],                                                                                              // packing gallery
  [-6.6, 34.3, -6.6, 35.6, UP], [-6.6, 37.4, 4.7, 37.4, UP], [6.6, 34.3, 6.6, 37.4, UP],                                                               // foundry deck
];
/* Machines and cover: [kind, x0, v0, x1, v1, height, y of its floor]. 1.2 m is cover to stand up behind, 2.4 m can be climbed from 1.2 m. */
const THINGS = [
  /* dock */ ['container', -8.5, 2.4, -6.1, 7.4, 2.7], ['truck', 5.2, 1.6, 7.8, 8.2, 3], ['crate', -3.6, 4.6, -2.2, 5.7, 1.2], ['crate', 1.6, 6.5, 3, 7.6, 1.2], ['stack', -.9, 7, .5, 8.2, 2.4], ['barrier', 8.6, 9.7, 10.2, 10.3, 1.2], ['column', -4.8, 8.9, -4.5, 9.2, UP - SLAB],
  /* stores */ ['shelf', -19.8, 2.2, -13.6, 3, 2.7], ['shelf', -21.85, 4.8, -16.4, 5.6, 2.7], ['shelf', -19.4, 7.4, -13.6, 8.2, 2.7], ['crate', -14.8, 5.1, -13.4, 6.1, 1.2],
  /* offices */ ['partition', -16.65, 0, -16.45, 3.4, 3.4, UP], ['partition', -16.65, 5.6, -16.45, 8.4, 3.4, UP], ['partition', -21.85, 6, -18.7, 6.2, 3.4, UP], ['console', -14.8, 2.2, -12.8, 2.9, 1.2, UP], ['console', -14.7, 6.3, -13, 7, 1.2, UP], ['console', -20.6, 2.4, -19, 3.1, 1.2, UP],
  /* control */ ['console', -15.7, 13.9, -14.9, 17.1, 1.2, UP], ['rack', -20.7, 13.8, -19.7, 17.6, 2.4, UP], ['rack', -18.1, 15.8, -17.1, 18.8, 2.4, UP],
  /* boiler */ ['furnace', -19.6, 15, -17.4, 17.4, UP - SLAB], ['furnace', -15.2, 15.6, -13, 18.2, UP - SLAB], ['pipes', -17.4, 16.2, -15.2, 16.8, UP - SLAB], ['boiler', -21.2, 22.6, -19, 24.8, 5], ['boiler', -21.2, 27.6, -19, 29.8, 5], ['boiler', -15.2, 27.6, -13, 29.8, 4.4], ['crate', -17.6, 21.8, -16, 22.9, 1.2], ['crate', -15, 31.6, -13.4, 32.3, 1.2],
  /* hall */ ['press', -7.8, 14.8, -5.8, 17.2, 4.6], ['press', -7.8, 26, -5.8, 28.6, 4.6], ['press', 5.8, 26.2, 7.8, 28.8, 4.6], ['press', 5.7, 17.6, 7.5, 20.4, 4.6], ['flywheel', -2.6, 20.6, -.2, 24.8, 5.8, BASE], ['crate', -8.3, 18.9, -7, 20.1, 1.2], ['stack', -8.4, 20.3, -7, 21.7, 2.4],
  ['crate', -1.3, 14.2, .4, 15.3, 1.2], ['conveyor', 1.6, 29.4, 3.4, 30.2, 1.2], ['conveyor', -3.4, 29.6, -1.8, 30.4, 1.2], ['column', -8.6, 15.1, -8.2, 15.5, HIGH], ['column', -8.6, 25, -8.2, 25.4, HIGH], ['column', 8.2, 25, 8.6, 25.4, HIGH], ['column', 8.2, 21.4, 8.6, 21.8, HIGH],
  /* catwalks */ ['plate', -8.72, 26, -8.6, 28, 1.2, UP], ['plate', 4, 31.4, 6, 31.52, 1.2, UP], ['plate', 8.6, 25.6, 8.72, 27.6, 1.2, UP],
  /* tunnels */ ['pump', -9.4, 20, -7.8, 21.6, 1.9, BASE], ['pipes', -5.4, 19, -5, 21, UP - SLAB, BASE], ['crate', -14.6, 23.1, -13.4, 24, 1.2, BASE], ['crate', 8, 25.85, 9.2, 27, 1.2, BASE],
  /* packing */ ['conveyor', 16.2, 2, 17.4, 9, 1.2], ['conveyor', 16.2, 11, 17.4, 17.6, 1.2], ['scanner', 15.8, 9, 17.8, 11, 2.7], ['conveyor', 17.2, 20.2, 18.4, 27, 1.2], ['stack', 19.6, 4, 21.1, 5.4, 2.4], ['stack', 13, 7.4, 14.4, 8.8, 2.4], ['crate', 12.6, 2, 14, 3, 1.2], ['crate', 19.4, 12.2, 20.8, 13.3, 1.2], ['stack', 19.6, 17, 21, 18.4, 2.4], ['plate', 15.4, 28.6, 17.4, 28.72, 1.2, UP], ['column', 15.4, 28.7, 15.7, 29, UP - SLAB], ['crate', 15.4, 32.2, 16.8, 33.2, 1.2],
  /* foundry */ ['smelter', -3.4, 39.6, 3.4, 43.2, 6.4], ['ladle', -9.6, 38.2, -7.4, 40.4, 3], ['ingots', -12.4, 41.4, -11, 42.5, 1.2], ['ingots', -6.4, 43.3, -5, 44.4, 1.2], ['mould', 9, 39.4, 11, 40.3, 1.2], ['stack', 10.6, 36.6, 12, 38, 2.4], ['ingots', 8.5, 43.1, 10.1, 44.1, 1.2], ['column', -6.4, 37, -6.1, 37.3, UP - SLAB],
];
/* cover that is there in about half of the runs */
const LOOSE = [['crate', -.9, 2.4, .4, 3.5, 1.2], ['crate', -21.5, 11, -20.6, 11.9, 1.2], ['crate', -19.6, 32.4, -18.4, 33.5, 1.2], ['crate', .2, 29.3, 1.2, 30.3, 1.2], ['crate', 5.2, 13.3, 6.4, 14.4, 1.2], ['crate', 20.2, 9, 21.4, 10.1, 1.2], ['crate', 12.4, 16, 13.6, 17.1, 1.2], ['ingots', -11.6, 36, -10.4, 37.1, 1.2]];
/* things to find lie here: [x, v, y]; the ones off the way are worth a jump or a crouch */
export const SHELVES = [[-9.8, 5.2, 0], [9.8, 7.6, 0], [-20.8, 1.2, 0], [-20.8, 6.8, 0], [-12.4, 8.8, 0], [-21, 4.6, UP], [-12.2, 12.9, UP], [-20.9, 19.8, UP], [-20.9, 33.2, 0], [-12, 32.8, 0], [-16.4, 18.4, 0], [-6.8, 31, 0], [10, 32.6, 0], [-7.7, 21, 2.4], [-1.4, 23, 2.4], [-10.2, 33, UP], [10.1, 32.8, UP], [-3.5, 22.4, BASE], [-10.4, 20.8, BASE], [-15, 24.9, BASE], [6.4, 25.6, BASE], [20.8, 1.4, 0], [16.8, 10, 0], [21, 15.2, 0], [12.2, 26.6, 0], [21, 30, UP], [-13.2, 45, 0], [-1.4, 45, 0], [12.9, 43, 0], [-5.4, 34.9, UP], [0, 35.6, 0]];
/* after a knockdown: the nearest of these that nobody can see */
export const CHECKPOINTS = [[0, -2.4, 0], [-9.7, 7.6, 0], [9.9, 1.4, 0], [-12.3, 2, 0], [-21, 10.6, 0], [-12.6, 9, UP], [-17.6, 1.6, UP], [-20.9, 12.9, UP], [-12.2, 20, UP], [-20.9, 20.6, 0], [-21, 33, 0], [-12.2, 33, 0], [-10, 13.2, 0], [10, 33, 0], [-10, 31, 0], [9.9, 21.9, 0], [-9.8, 13, UP], [-10, 33.2, UP], [10, 33, UP], [-10.3, 21.6, BASE], [-16.6, 24.4, BASE], [13.9, 26, BASE], [-3.5, 18.3, BASE], [21, 7.2, 0], [12, 11, 0], [21, 21, 0], [12, 31, 0], [20.8, 33, UP], [-13.2, 35.4, 0], [13.2, 35.4, 0], [13.2, 41.6, 0], [-13.2, 44.8, 0], [0, 45, 0]];

/* ---- putting it together ---- */
const box = (kind, x0, v0, x1, v1, y0, y1, more) => ({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: -Math.max(v0, v1), z1: -Math.min(v0, v1), y0, y1, kind, ...more });
/* rectangles without a rectangle */
const minus = (list, [a, b, c, d]) => list.flatMap(([x0, v0, x1, v1]) => { if (a >= x1 || c <= x0 || b >= v1 || d <= v0) return [[x0, v0, x1, v1]]; const l = Math.max(x0, a), r = Math.min(x1, c); return [[x0, v0, l, v1], [r, v0, x1, v1], [l, v0, r, b], [l, d, r, v1]].filter(q => q[2] - q[0] > .001 && q[3] - q[1] > .001); });
const tall = { door: [0, SIZE.doorHigh], under: [0, SIZE.under], window: [SIZE.low, SIZE.windowHigh] };
const holes = HOLES.map(([id, wall, a, b, from, to, o = {}]) => { const kind = o.kind || 'door', y = o.y || 0; return { id, wall, a, b, from, to, kind, y, y0: y + tall[kind][0], y1: y + tall[kind][1], gate: !!o.gate || OPTIONAL.includes(id) }; });

function walls(solid) {
  for (const [line, from, to, bottom, top] of WALLS) {
    const [axis, at] = line.split(' '), c = +at, put = (a, b, y0, y1, kind = 'wall') => { if (b - a > .001 && y1 - y0 > .001) solid.push(axis === 'v' ? box(kind, a, c - T, b, c + T, y0, y1) : box(kind, c - T, a, c + T, b, y0, y1)); };
    const here = holes.filter(h => h.wall === line && h.a >= from && h.b <= to && h.y0 < top), cuts = [...new Set([from - T, to + T, ...here.flatMap(h => [h.a, h.b])])].sort((p, q) => p - q);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i], b = cuts[i + 1]; let y = bottom;
      for (const h of here.filter(q => q.a <= a && q.b >= b).sort((p, q) => p.y0 - q.y0)) { put(a, b, y, h.y0, h.kind === 'window' && h.y0 - y < 1.3 ? 'sill' : 'wall'); if (h.kind === 'under') { put(a, b, h.y1, h.y + SIZE.doorHigh, 'under'); y = h.y + SIZE.doorHigh; } else y = h.y1; }
      put(a, b, y, top);
    }
  }
}
/* steps are boxes down to the floor; the ramp carries the feet from half a step before the first one; a railing on both sides */
function stairs(solid, ramps, list) {
  for (const [a, b, axis, foot, dir, y] of list) {
    const n = Math.round(UP / RUN / TREAD), t = UP / RUN / n, rise = UP / n, along = axis === 'x' ? 'x' : 'z', sign = axis === 'x' ? dir : -dir, start = axis === 'x' ? foot : -foot, put = (kind, p, q, l, r, y0, y1, more) => { const m = [start + sign * p, start + sign * q].sort((u, w) => u - w); solid.push(axis === 'x' ? { x0: m[0], x1: m[1], z0: -r, z1: -l, y0, y1, kind, ...more } : { x0: l, x1: r, z0: m[0], z1: m[1], y0, y1, kind, ...more }); };
    for (let i = 0; i < n; i++) put('step', i * t, (i + 1) * t, a, b, y, y + (i + 1) * rise, { step: true });
    for (const [l, r] of [[a - .04, a + .04], [b - .04, b + .04]]) for (let i = 0; i < 6; i++) put('banister', i * UP / RUN / 6, (i + 1) * UP / RUN / 6, l, r, y, y + (i + 1) * UP / 6 + 1, { thin: true, slope: { along, a: start, b: start + sign * UP / RUN, y0: y, y1: y + UP } });
    const s0 = start - sign * t / 2, s1 = start + sign * (n * t - t / 2), e = [s0, s1 + sign * (t / 2 + .1)].sort((u, w) => u - w); ramps.push(axis === 'x' ? { along, x0: e[0], x1: e[1], z0: -b, z1: -a, a: s0, b: s1, y0: y, y1: y + UP } : { along, x0: a, x1: b, z0: e[0], z1: e[1], a: s0, b: s1, y0: y, y1: y + UP });
  }
}
const thing = ([kind, x0, v0, x1, v1, h, y = 0]) => kind === 'pipes' ? box(kind, x0, v0, x1, v1, y + SIZE.under, y + h) : kind === 'scanner' ? box(kind, x0, v0, x1, v1, SIZE.under, h) : box(kind, x0, v0, x1, v1, y, y + h);
const spotOf = (zone, q) => { const s = [...q], low = s.includes('low'), n = s.filter(v => v !== 'low'), y = n.length % 2 ? n.pop() : zone.y || 0, p = { x: n[0], y, z: -n[1] }; return { ...p, low, zone: zone.id, out: n.length > 2 ? { x: n[2], y, z: -n[3] } : p, done: false }; };

export const START = { x: 0, y: 0, z: 2.8 }, YARD = { x: 10, y: 0, z: -48.6 };
export function zoneAt(p) { const v = -p.z; return ZONES.find(({ rect: [a, b, c, d, e, f] }) => p.x >= a && p.x < c && v >= b && v < d && p.y >= e && p.y < f)?.id; }

/* What changes from run to run comes from `rand`; without it the whole building stands open and has all its loose cover. */
export function factory(rand = null) {
  const solid = [], ramps = []; walls(solid); for (const [a, b, c, d, y] of ROOFS) solid.push(box('roof', a - T, b - T, c + T, d + T, y, y + .3));
  let earth = GROUND; for (const d of DUG) earth = minus(earth, d); for (const r of earth) solid.push(box('earth', ...r, BASE - .3, 0)); let lids = [], dug = []; for (const d of DUG) { let own = [d]; for (const p of dug) own = minus(own, p); dug.push(...own); let part = [d]; for (const o of OPEN) part = minus(part, o); for (const p of lids) part = minus(part, p); lids.push(...part); } for (const r of lids) solid.push(box('lid', ...r, -SLAB, 0));
  for (const d of DECKS) for (const r of minus([d], HOLE)) solid.push(box('deck', ...r, UP - SLAB, UP)); stairs(solid, ramps, STAIRS);
  for (const [a, b, c, d, y] of RAILS) solid.push(box('rail', a === c ? a - .04 : a, b === d ? b - .04 : b, a === c ? a + .04 : c, b === d ? b + .04 : d, y, y + RAIL, { thin: true }));
  for (const t of THINGS) solid.push(thing(t)); for (const t of LOOSE) if (!rand || rand() < .5) solid.push({ ...thing(t), loose: true });

  /* gates: a shutter in the hole, `k` 1 is open */
  const gates = holes.filter(h => h.gate).map(h => { const [axis, at] = h.wall.split(' '), c = +at; return { ...h, axis, open: true, k: 1, x: axis === 'v' ? (h.a + h.b) / 2 : c, z: axis === 'v' ? -c : -(h.a + h.b) / 2, box: axis === 'v' ? box('gate', h.a, c - .06, h.b, c + .06, h.y0, h.y1) : box('gate', c - .06, h.a, c + .06, h.b, h.y0, h.y1) }; }), gate = id => gates.find(g => g.id === id);
  for (const id of ['start', 'exit']) Object.assign(gate(id), { open: false, k: 0 });
  const ways = {}; for (const [a, b] of [...holes.filter(h => h.from).map(h => [h.from, h.to]), ...LINKS]) for (const z of [a, b]) ways[z] = (ways[z] || 0) + 1;
  if (rand) { const pool = [...OPTIONAL]; for (let n = 0; n < SHUT && pool.length;) { const g = gate(pool.splice(Math.floor(rand() * pool.length), 1)[0]); if (ways[g.from] <= WAYS || ways[g.to] <= WAYS) continue; ways[g.from]--; ways[g.to]--; g.open = false; g.k = 0; n++; } }

  const zones = ZONES.map(z => ({ ...z, y: z.y || 0, at: { x: z.at[0], y: z.y || 0, z: -z.at[1] }, spots: z.spots.map(s => spotOf(z, s)), doors: holes.filter(h => h.from === z.id || h.to === z.id).map(h => { const [axis, at] = h.wall.split(' '); return axis === 'v' ? { x: (h.a + h.b) / 2, y: h.y, z: -at } : { x: +at, y: h.y, z: -(h.a + h.b) / 2 }; }).concat((z.doors || []).map(([x, v]) => ({ x, y: z.y, z: -v }))), clear: false }));
  const bounds = { x0: -22.4, x1: 22.4, z0: -51, z1: 4.8 }, level = { place: 'factory', base: BASE, bounds, solid, ramps, index: new Index(solid, bounds), shut: [], gates, holes, zones, loot: [], camera: { ...CAMERA, rise: true }, lamps: hang(), high: HIGH, dug, checkpoints: CHECKPOINTS.map(([x, v, y]) => ({ x, y, z: -v })) };
  close(level); return level;
}
/* takes the gates as they stand now */
export const close = level => { level.shut = level.gates.filter(g => g.k < .6).map(g => g.box); };
