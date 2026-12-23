/* The factory: one connected building on three levels, as data. site.js puts it together and says what the tables mean.
   Heights: BASE the tunnels, 0 the halls, UP the catwalks and offices.
   What stays the same in every run: the building, the machines, the lamps, the signs. What changes: who waits where, what
   lies around, which areas are quiet, a few shut gates (`optional`) and some loose cover (`loose`). */
import { UP, BASE, SLAB, RAIL } from './site.js';
import { WARM, PALE, COLD, SICK, HOT, DEAD, unit } from './site-light.js';

const TOP = 6.8, HIGH = 9.2;   // roofs
/* The areas. rect: [x0, v0, x1, v1, y0, y1]; at: where the pointer leads; tint: the painted foot of the walls;
   crowd: how likely one more enemy is, few: never fewer than that.
   doors: where somebody may come from, if there is no hole in a wall;
   spots: hiding places, [x, v] or [x, v, x2, v2] with the place to look out from, or [x, v, 'low'] behind low cover; the level is `y` or the last number */
const ZONES = [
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
const OPTIONAL = ['dock-stores', 'dock-packing', 'boiler-hall', 'boiler-hall-far', 'hall-packing', 'hall-foundry', 'hall-foundry-mid', 'packing-foundry', 'boiler-foundry', 'dock-catwalk', 'catwalk-packing', 'catwalk-foundry'];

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
const DUG = [PIT, [-17.5, 23.1, -4.4, 25.7], [-11, 18.7, -6, 23.1], [-6, 19, -4.4, 21], WELL_W, [4.4, 24.4, 14.8, 27], WELL_E], OPEN = [PIT, WELL_W, WELL_E];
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
const SHELVES = [[-9.8, 5.2, 0], [9.8, 7.6, 0], [-20.8, 1.2, 0], [-20.8, 6.8, 0], [-12.4, 8.8, 0], [-21, 4.6, UP], [-12.2, 12.9, UP], [-20.9, 19.8, UP], [-20.9, 33.2, 0], [-12, 32.8, 0], [-16.4, 18.4, 0], [-6.8, 31, 0], [10, 32.6, 0], [-7.7, 21, 2.4], [-1.4, 23, 2.4], [-10.2, 33, UP], [10.1, 32.8, UP], [-3.5, 22.4, BASE], [-10.4, 20.8, BASE], [-15, 24.9, BASE], [6.4, 25.6, BASE], [20.8, 1.4, 0], [16.8, 10, 0], [21, 15.2, 0], [12.2, 26.6, 0], [21, 30, UP], [-13.2, 45, 0], [-1.4, 45, 0], [12.9, 43, 0], [-5.4, 34.9, UP], [0, 35.6, 0]];
/* after a knockdown: the nearest of these that nobody can see */
const CHECKPOINTS = [[0, -2.4, 0], [-9.7, 7.6, 0], [9.9, 1.4, 0], [-12.3, 2, 0], [-21, 10.6, 0], [-12.6, 9, UP], [-17.6, 1.6, UP], [-20.9, 12.9, UP], [-12.2, 20, UP], [-20.9, 20.6, 0], [-21, 33, 0], [-12.2, 33, 0], [-10, 13.2, 0], [10, 33, 0], [-10, 31, 0], [9.9, 21.9, 0], [-9.8, 13, UP], [-10, 33.2, UP], [10, 33, UP], [-10.3, 21.6, BASE], [-16.6, 24.4, BASE], [13.9, 26, BASE], [-3.5, 18.3, BASE], [21, 7.2, 0], [12, 11, 0], [21, 21, 0], [12, 31, 0], [20.8, 33, UP], [-13.2, 35.4, 0], [13.2, 35.4, 0], [13.2, 41.6, 0], [-13.2, 44.8, 0], [0, 45, 0]];
/* [x, v, y, look, colour, brightness (DEAD: the lamp only hangs there), reach, worn: it stutters]; a tube and a cage hang under a low ceiling, a bell in a high hall */
const LAMPS = [
  [0, -2.2, 2.95, 'tube', PALE, 9, 9], [10, 48.4, 2.95, 'tube', COLD, 20, 10],
  /* dock */ [-3.4, 3, 5.7, 'bell', WARM, DEAD, 14], [3.6, 9.4, 5.7, 'bell', WARM, 62, 13], [9.6, 4, 5.7, 'bell', WARM, DEAD, 12], [-8.4, 10.9, 2.95, 'tube', PALE, 13, 8, 17],
  /* stores */ [-14.4, 1.2, 2.95, 'tube', PALE, 20, 9], [-18.4, 3.9, 2.95, 'tube', PALE, 15, 8, 11], [-13, 6.8, 2.95, 'tube', PALE, DEAD, 9], [-18, 10.2, 2.95, 'tube', WARM, 16, 9],
  /* offices, control room */ [-13.8, 4.4, 6.35, 'tube', COLD, DEAD, 10], [-19.4, 4.2, 6.35, 'tube', COLD, 15, 9, 23], [-14.4, 9.6, 6.35, 'tube', COLD, 17, 9], [-13.2, 15.6, 6.35, 'tube', SICK, 17, 9], [-18.9, 13.3, 6.35, 'tube', SICK, DEAD, 9], [-19.2, 19.4, 6.35, 'tube', SICK, 14, 8],
  /* boiler house */ [-16.4, 14, 2.95, 'cage', HOT, 24, 9], [-12.2, 17, 2.95, 'cage', WARM, DEAD, 9], [-20.6, 18.8, 2.95, 'cage', WARM, 18, 8, 7], [-15.4, 23.8, 5.9, 'bell', WARM, DEAD, 14], [-18.4, 32.4, 5.9, 'bell', WARM, 50, 12], [-12.2, 31.6, 5.9, 'bell', WARM, DEAD, 12],
  /* press hall, catwalks */ [0, 15, 7.4, 'bell', PALE, DEAD, 18], [-5, 19.4, 7.4, 'bell', WARM, 84, 15], [5.2, 22.6, 7.4, 'bell', PALE, DEAD, 17], [-4.6, 29.6, 7.4, 'bell', PALE, DEAD, 17], [4.6, 31, 7.4, 'bell', WARM, 78, 15], [-9.8, 23.4, 2.9, 'tube', COLD, 14, 8], [9.8, 26.6, 2.9, 'tube', COLD, 12, 8, 41], [0, 32.8, 2.9, 'tube', COLD, 13, 8, 31],
  /* tunnels */ [-8.6, 24.5, -.5, 'cage', SICK, 17, 9], [-9.8, 19.4, -.5, 'cage', SICK, DEAD, 8], [-15.6, 24.4, -.5, 'cage', SICK, 15, 8, 3], [6.6, 25.6, -.5, 'cage', SICK, 17, 9], [13, 25.8, -.5, 'cage', SICK, DEAD, 8],
  /* packing line */ [14.6, 5, 5.7, 'bell', WARM, 60, 13], [19, 10.4, 5.7, 'bell', WARM, DEAD, 14], [14.2, 15, 5.7, 'bell', WARM, 50, 12, 53], [18.8, 19.6, 5.7, 'bell', WARM, 60, 13], [15.8, 26, 5.7, 'bell', WARM, DEAD, 14], [17, 31.8, 6.3, 'tube', PALE, 18, 9], [14.2, 31.2, 2.9, 'tube', PALE, DEAD, 9], [19.6, 31.2, 2.9, 'tube', PALE, 15, 8],
  /* foundry */ [-8.6, 36.2, 7.4, 'bell', HOT, 74, 15], [-7.6, 43.6, 7.4, 'bell', WARM, DEAD, 17], [8.6, 38.2, 7.4, 'bell', WARM, DEAD, 17], [10.4, 43.8, 7.4, 'bell', PALE, 70, 14], [0, 36, 7.6, 'bell', HOT, DEAD, 15], [0, 35.8, 2.9, 'tube', PALE, 13, 8, 61],
];
/* Holes in the roof for the moon, [x0, v0, x1, v1], between the trusses. The light goes a bit west and inwards on its way down. */
const SKY = [[.6, 2.7, 3.2, 5.4], [1.4, 18.1, 5.2, 21.5], [5.6, 26.9, 8.2, 30.2], [8.4, 35.9, 11, 38], [17.2, 21.3, 19.8, 24.5], [18.4, 7.9, 20.6, 11.2], [-15.2, 22.7, -12.8, 25.5], [-18.8, 6.6, -16.9, 8.8]];
const START = { x: 0, y: 0, z: 2.8 }, YARD = { x: 10, y: 0, z: -48.6 };

export const FACTORY = {
  id: 'factory', name: 'Factory', text: 'Nine areas on three levels, cleared in any order, about six minutes', goal: 'Nine areas on three levels, in any order',
  zones: ZONES, holes: HOLES, links: LINKS, optional: OPTIONAL, shut: 4, walls: WALLS, roofs: ROOFS, ground: GROUND, dug: DUG, open: OPEN, decks: DECKS, gaps: [HOLE], stairs: STAIRS, rails: RAILS, things: THINGS, loose: LOOSE,
  shelves: SHELVES, checkpoints: CHECKPOINTS, start: START, yard: YARD, high: HIGH, bounds: { x0: -22.4, x1: 22.4, z0: -51, z1: 4.8 },
  loud: ['dock', 'hall'], crew: { zone: 'foundry', at: [8.2, 11.8, 10], watch: { x: 10, y: 0, z: -40 } },
  lamps: LAMPS, sky: SKY, bars: { x: .85, z: 2 },
  /* sun: where the moon stands; sunny: its light; sky: the night seen through the holes; fill: light that is always there */
  light: { sun: unit([.34, .86, .30]), sunny: [.62, .92, 1.5], sky: [.10, .17, .30], fog: .011, fill: [.007, .010, .015] },
};
