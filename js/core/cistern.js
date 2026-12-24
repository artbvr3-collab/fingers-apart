/* Kelder Cistern: a drinking water reservoir under a town, drained years ago, and its pump station. As data; site.js puts it together and
   says what the tables mean. The dark one: few lamps work, each a landmark of its own colour, and between them it is black (`dark`).
   Two big places lie corner to corner: a wide forest of brick columns with a sunken channel through it, and a tall pump hall. Three rings lead
   round them, one on every level: the channel and the pit at BASE, the rooms at 0, the walks at UP. So every place has ways in that lie far apart.
   A team that roams (`roam`) belongs to the forest and walks through the rooms next to it. */
import { UP, BASE } from './site.js';
import { DEAD, unit } from './site-light.js';

const TOP = 6.8, HIGH = 9.9;   // roofs: nearly everything, the pump hall
const ZONES = [
  { id: 'porch', name: 'Street Stair', rect: [-22, 0, -11, 15.4, 0, TOP], at: [-13, 6.6], tint: '#5d6a52', crowd: 0,
    spots: [[-16.3, 6.7, 'low'], [-13, 5, 'low'], [-13.8, 10.2], [-18, 11.5, 'low'], [-21, 3.2], [-21, 14.4], [-17.6, 13.1, 'low', UP], [-12, 14.5, UP]] },
  { id: 'mess', name: 'Crew Room', rect: [-11, 0, 2.2, 15.4, 0, UP - .1], at: [-1.4, 7.2], tint: '#7a5a34', crowd: .2,
    spots: [[-9.8, 3.4], [-5.3, 5, 'low'], [-8.2, 1.9], [-.4, 1.8, 'low'], [1.4, 9.4], [-5.8, 12.3, 'low'], [-.9, 13], [-5, 9.8, 'low'], [-10.2, 8.6], [-3.2, 5.9]] },
  { id: 'gauges', name: 'Control Room', rect: [-11, 0, 2.2, 15.4, UP - .1, TOP], at: [-3.6, 5.2], y: UP, tint: '#3d6a55', crowd: .2,
    spots: [[-1.3, 7.8, 'low'], [1.4, 3.9], [-6.9, 5.4], [-9.1, 5.4, 'low'], [-2.7, 3.6, 'low'], [-1.5, 12.6, 'low'], [-6.7, 13.6, 'low'], [-10.2, 12.2], [-10.3, 9], [-3.6, 14.6]] },
  { id: 'forest', name: 'Column Hall', rect: [-22, 15.4, 8.8, 40.7, 0, UP - .1], at: [-10.8, 21], tint: '#6e5a44', crowd: .7, few: 3,
    spots: [[-17.6, 21.6], [-13.2, 19.2], [-11, 19.6], [-15.4, 21.2, 'low'], [-8.8, 21.6], [-21, 23.2], [-2.2, 21.2, 'low'], [4.4, 21.6], [.9, 23, 'low'], [-4.4, 24], [-10.6, 24.5], [-17.6, 32.2], [-15.4, 34.75], [-10.8, 34.3, 'low'], [-13.2, 34.6], [-2.1, 35.1], [2.2, 34.9, 'low'], [4.4, 32.2], [1.9, 36.5, 'low'], [-3.2, 39.7], [-19.3, 37.3, 'low'], [7.4, 39.6]] },
  { id: 'vaults', name: 'High Walk', rect: [-22, 15.4, 8.8, 40.7, UP - .1, TOP], at: [-6.6, 30], y: UP, tint: '#6e5a44', crowd: .3,
    spots: [[-7.3, 21.7, 'low'], [-7.3, 24.3, 'low'], [-.1, 33.6], [1.4, 32], [5.2, 33, 'low'], [-10.3, 32.2, 'low'], [-13.6, 34.4], [-7.3, 38.8, 'low'], [6.9, 34.5]] },
  { id: 'channel', name: 'Main Channel', rect: [-22, 14.3, 8.8, 30.25, BASE - .1, -.1], at: [-6.4, 27.2], doors: [[-7.8, 29.3], [7.9, 29], [6.8, 15]], y: BASE, tint: '#4c4a36', crowd: 0,
    spots: [[-18.5, 28.5, 'low'], [-20.6, 26.6], [-15, 29.5], [-4.9, 29.4], [-1.8, 29.4], [-10.6, 26.5, 'low'], [2, 26.6, 'low'], [5.9, 19.5, 'low'], [7.9, 21.6], [5.7, 16.6, 'low']] },
  { id: 'pumphall', name: 'Pump Hall', rect: [2.2, 0, 22, 15.4, BASE - .1, HIGH], at: [12.7, 5.6], y: BASE, tint: '#3f5f63', crowd: .4, few: 2,
    spots: [[8.4, 5.3], [8.4, 9.9], [10.6, 7.6], [14.7, 6.6], [16.9, 8.9], [12.7, 9.1, 'low'], [10.3, 12.6, 'low'], [17, 4.1, 'low'], [19.1, 3.4], [2.9, 10.6, 'low', 0], [16.5, 13.8, 'low', 0], [21.4, 7.7, 'low', 0], [17.2, .7, 0], [2.8, 10.1, 'low', UP], [13.2, 13.8, 'low', UP], [21.2, 13.9, UP]] },
  { id: 'filters', name: 'Filter Beds', rect: [8.8, 15.4, 22, 30.8, 0, TOP], at: [15.2, 22.8], tint: '#7b7248', crowd: .25,
    spots: [[12.5, 17.3, 'low'], [12.5, 22.4, 'low'], [17.9, 22.4, 'low'], [17.9, 17.3, 'low'], [17.9, 27.9], [20.4, 25.7], [9.6, 28.2], [9.6, 24.6], [12.5, 28.4, 'low'], [21, 24.8], [21.2, 21.8, 'low', UP], [21.2, 24.8, 'low', UP]] },
  { id: 'valves', name: 'Valve House', rect: [8.8, 30.8, 22, 46.2, 0, TOP], at: [14.8, 39.8], tint: '#7a4630', crowd: .25,
    spots: [[13.2, 39], [13.2, 35.8], [17.2, 36.6, 'low'], [17.2, 39.6, 'low'], [11.2, 40.6, 'low'], [11.2, 43.4, 'low'], [16, 44.4], [16, 41], [20.3, 41.8, 'low'], [13.6, 31.5, 'low'], [9.7, 35.2], [18.6, 32], [14.4, 33.1, 'low', UP], [9.6, 31.6, UP]] },
  { id: 'overflow', name: 'Overflow', rect: [-22, 40.7, 8.8, 46.2, 0, TOP], at: [-13.2, 42.4], tint: '#4f6468', crowd: .3,
    spots: [[-19.9, 42.5, 'low'], [-19.9, 45.3, 'low'], [-9.5, 44.8], [-12.1, 45.2], [-6.5, 44.1, 'low'], [-6.5, 41.5, 'low'], [3.7, 41.9, 'low'], [3.7, 44.6, 'low'], [8, 45.4], [-7.9, 43.9, 'low', UP], [-5.2, 45.2, UP]] },
];
const HOLES = [
  /* the rooms in the south-west */
  ['porch-mess', 'x -11', 3, 5.4, 'porch', 'mess'], ['porch-mess-low', 'x -11', 10.6, 12.8, 'porch', 'mess', { kind: 'under' }], ['porch-forest', 'v 15.4', -19.6, -17.2, 'porch', 'forest'], ['porch-gauges', 'x -11', 13, 14.9, 'porch', 'gauges', { y: UP }],
  ['mess-forest', 'v 15.4', -3.4, -1.2, 'mess', 'forest'], ['mess-forest-low', 'v 15.4', -9.6, -7.4, 'mess', 'forest', { kind: 'under' }], ['mess-pumps', 'x 2.2', 5.2, 7.4, 'mess', 'pumphall'], ['mess-pumps-low', 'x 2.2', 11, 13, 'mess', 'pumphall', { kind: 'under' }], ['bunks', 'v 7.7', -9.8, -7.8, 0, 0],
  ['gauges-vaults', 'v 15.4', -7.6, -5.6, 'gauges', 'vaults', { y: UP }], ['gauges-pumps', 'x 2.2', 12.4, 14.6, 'gauges', 'pumphall', { y: UP }], ['gauges-pumps-s', 'x 2.2', 1.2, 3.2, 'gauges', 'pumphall', { y: UP }], ['gauges-glass', 'x 2.2', 4.6, 11, 0, 0, { y: UP, kind: 'pane', tall: [.9, 2.8] }],
  ['records-s', 'v 9.9', -9.9, -7.9, 0, 0, { y: UP }], ['records-e', 'x -4.4', 11.4, 13.4, 0, 0, { y: UP }], ['records-glass', 'v 9.9', -7.2, -4.9, 0, 0, { y: UP, kind: 'pane', tall: [.9, 2.6] }],
  /* the pump hall and the filters */
  ['pumps-forest', 'v 15.4', 2.6, 4.6, 'pumphall', 'forest'], ['pumps-filters', 'v 15.4', 12, 14.2, 'pumphall', 'filters'], ['pumps-filters-low', 'v 15.4', 17.6, 19.6, 'pumphall', 'filters', { kind: 'under' }], ['pumps-filters-up', 'v 15.4', 19.4, 21.4, 'pumphall', 'filters', { y: UP }],
  ['pumps-channel', 'v 14.3', 5.7, 8, 'pumphall', 'channel', { y: BASE }],
  /* round the forest */
  ['forest-filters', 'x 8.8', 20, 22.2, 'forest', 'filters'], ['forest-valves', 'x 8.8', 36.2, 38.6, 'forest', 'valves'], ['forest-valves-low', 'x 8.8', 32, 34.2, 'forest', 'valves', { kind: 'under' }],
  ['forest-overflow', 'v 40.7', -18.6, -16.2, 'forest', 'overflow'], ['forest-overflow-e', 'v 40.7', -1.2, 1, 'forest', 'overflow'], ['forest-overflow-low', 'v 40.7', 4.4, 6.6, 'forest', 'overflow', { kind: 'under' }],
  ['vaults-overflow', 'v 40.7', -7.6, -5.6, 'vaults', 'overflow', { y: UP }], ['vaults-valves', 'x 8.8', 32.2, 34.2, 'vaults', 'valves', { y: UP }],
  /* the rooms in the east and the north */
  ['filters-valves', 'v 30.8', 10.4, 12.6, 'filters', 'valves'], ['filters-valves-low', 'v 30.8', 19.4, 21.4, 'filters', 'valves', { kind: 'under' }], ['filters-valves-up', 'v 30.8', 19.4, 21.4, 'filters', 'valves', { y: UP }], ['valves-overflow', 'x 8.8', 42.2, 44.4, 'valves', 'overflow'],
  ['start', 'v 0', -17.6, -15.6, 0, 0, { gate: true }], ['exit', 'v 46.2', -17, -14.6, 0, 0, { gate: true }],
];
/* ways without a wall: two stairs down to the channel, two up to the walk; those count as one, so that only one door of the walk may be shut */
const LINKS = [['forest', 'channel'], ['forest', 'channel'], ['forest', 'vaults']];
const OPTIONAL = ['porch-mess', 'porch-forest', 'porch-gauges', 'mess-forest', 'mess-pumps', 'gauges-vaults', 'gauges-pumps', 'gauges-pumps-s', 'pumps-forest', 'pumps-filters', 'pumps-filters-up', 'forest-filters', 'forest-valves', 'forest-overflow', 'forest-overflow-e', 'vaults-overflow', 'vaults-valves', 'filters-valves', 'filters-valves-up', 'valves-overflow'];

/* the shaft of light over the channel: a brick tube between the roof and the grating in the street */
const SHAFT = [-12.7, 26.4, -9.3, 29.7], [SX0, SV0, SX1, SV1] = SHAFT, W = .15;
const WALLS = [
  ['v 0', -22, 2.2, 0, TOP], ['v 0', 2.2, 22, 0, HIGH], ['x -22', 0, 46.2, 0, TOP], ['x 22', 0, 15.4, 0, HIGH], ['x 22', 15.4, 46.2, 0, TOP], ['v 46.2', -20.9, -9.9, 0, HIGH], ['v 46.2', -22, -20.9, 0, TOP], ['v 46.2', -9.9, 22, 0, TOP],
  ['x -11', 0, 15.4, 0, TOP], ['x 2.2', 0, 15.4, 0, HIGH], ['v 15.4', -22, 2.2, 0, TOP], ['v 15.4', 2.2, 22, 0, HIGH], ['x 8.8', 15.4, 46.2, 0, TOP], ['v 40.7', -22, 8.8, 0, TOP], ['v 30.8', 8.95, 22, 0, TOP],
  ['v 7.7', -11, -2.4, 0, UP - .25], ['v 9.9', -11, -4.4, UP, TOP], ['x -4.4', 9.9, 15.4, UP, TOP], ['v 14.3', 5, 8.65, BASE, -.25],
  ['v -4.4', -18.7, -14.5, 0, 3.4], ['x -18.7', -4.4, 0, 0, 3.4], ['x -14.5', -4.4, 0, 0, 3.4],                    // the foot of the stairs from the street
  ['x -20.9', 46.2, 50.6, 0, HIGH], ['x -9.9', 46.2, 50.6, 0, HIGH], ['v 50.6', -20.9, -9.9, 0, HIGH],               // the way out: another shaft
  ['x ' + (SX0 - W), SV0 - W, SV1 + W, TOP, HIGH], ['x ' + (SX1 + W), SV0 - W, SV1 + W, TOP, HIGH], ['v ' + (SV0 - W), SX0 - W, SX1 + W, TOP, HIGH], ['v ' + (SV1 + W), SX0 - W, SX1 + W, TOP, HIGH],
];
const ROOFS = [[SX0 - W, SV0 - W, SX1 + W, SV1 + W, HIGH], [-22, 0, 2.2, 15.4, TOP], [2.2, 0, 22, 15.4, HIGH], [-22, 15.4, 8.8, 46.2, TOP], [8.8, 15.4, 22, 46.2, TOP], [-18.7, -4.4, -14.5, 0, 3.2], [-20.9, 46.2, -9.9, 50.6, HIGH]];
const GROUND = [[-22, 0, 22, 46.2], [-18.7, -4.4, -14.5, 0], [-20.9, 46.2, -9.9, 50.6]];
/* the channel turns south along the east wall and runs under the wall into the pit of the pumps. What of it has a lid is a bridge */
const S = 25.85, N = 30.25, BRIDGES = [[-16.5, -14.3], [-7.7, -5.5], [1.1, 3.3]], CROSS = [19.5, 22.6], PIT = [5, 2.2, 19.8, 13.2], SPAN = [11.6, 13.8];
const DUG = [PIT, [5, 13.2, 8.65, S], [-21.85, S, 8.65, N]], OPEN = [[PIT[0], PIT[1], SPAN[0], PIT[3]], [SPAN[1], PIT[1], PIT[2], PIT[3]], [5, 15.55, 8.65, CROSS[0]], [5, CROSS[1], 8.65, S], [-21.85, S, BRIDGES[0][0], N], [BRIDGES[0][1], S, BRIDGES[1][0], N], [BRIDGES[1][1], S, BRIDGES[2][0], N], [BRIDGES[2][1], S, 8.65, N]];
const DECKS = [
  [-11, 0, 2.2, 15.4, UP], [-22, 12.1, -11, 15.4, UP],                                                   // the control room, the landing over the street stair
  [2.2, 0, 4.4, 15.4, UP], [4.4, 13.2, 22, 15.4, UP],                                                    // the catwalk of the pump hall
  [-7.9, 15.4, -5.3, 40.7, UP], [-5.3, 31.35, 8.8, 35.2, UP], [-14.3, 31.35, -7.9, 35.2, UP],            // the walk under the vaults
  [18.7, 15.4, 22, 30.8, UP], [8.8, 30.8, 22, 34.1, UP], [-8.8, 40.7, -4.4, 46.2, UP],
];
const R = UP / .6, STAIRS = [
  [-21.8, -20, 'v', 12.1 - R, 1, 0], [.2, 2, 'x', 4.4 + R, -1, 0], [18, 19.8, 'x', -5.3 + R, -1, 0], [36.7, 38.5, 'x', -7.9 - R, 1, 0], [19.9, 21.7, 'v', 34.1 + R, -1, 0], [44.2, 46, 'x', -4.4 + R, -1, 0], [28.85, 30.65, 'x', 18.7 - R, 1, 0],
  [28.45, N, 'x', BRIDGES[0][1] + R, -1, BASE], [7.15, 8.65, 'v', CROSS[1] + R, -1, BASE], [2.2, 4, 'x', 5 + R, -1, BASE], [11.4, 13.2, 'x', 19.8 - R, 1, BASE],
];
const RAILS = [
  [-20, 12.1, -11, 12.1, UP], [4.4, 2, 4.4, 13.2, UP], [4.4, 13.2, 22, 13.2, UP],
  [-7.9, 15.55, -7.9, 31.35, UP], [-5.3, 15.55, -5.3, 18, UP], [-5.3, 19.8, -5.3, 31.35, UP], [-7.9, 35.2, -7.9, 36.7, UP], [-7.9, 38.5, -7.9, 40.55, UP], [-5.3, 35.2, -5.3, 40.55, UP],
  [-5.3, 31.35, 8.65, 31.35, UP], [-5.3, 35.2, 8.65, 35.2, UP], [-14.3, 31.35, -7.9, 31.35, UP], [-14.3, 35.2, -7.9, 35.2, UP], [-14.3, 31.35, -14.3, 35.2, UP],
  [18.7, 15.55, 18.7, 28.85, UP], [8.95, 34.1, 19.9, 34.1, UP], [-8.8, 40.85, -8.8, 46.05, UP], [-4.4, 40.85, -4.4, 44.2, UP],
  /* round the pit and on its bridge */
  [5, 4, 5, 13.2, 0], [5, 2.2, 11.6, 2.2, 0], [13.8, 2.2, 19.8, 2.2, 0], [19.8, 2.2, 19.8, 11.4, 0], [5, 13.2, 11.6, 13.2, 0], [13.8, 13.2, 19.8, 13.2, 0], [11.6, 2.2, 11.6, 13.2, 0], [13.8, 2.2, 13.8, 13.2, 0],
  /* along the channel, with a gap on each side where one can drop in */
  [-21.85, S, -16.5, S, 0], [-14.3, S, -12.75, S, 0], [-9.25, S, -7.7, S, 0], [-5.5, S, 1.1, S, 0], [3.3, S, 5, S, 0], [-21.85, N, -16.5, N, 0], [-14.3, N, -7.7, N, 0], [-5.5, N, -3.95, N, 0], [-.45, N, 1.1, N, 0], [3.3, N, 8.65, N, 0],
  [-16.5, S, -16.5, N, 0], [-14.3, S, -14.3, 28.45, 0], [-7.7, S, -7.7, N, 0], [-5.5, S, -5.5, N, 0], [1.1, S, 1.1, N, 0], [3.3, S, 3.3, N, 0], [5, 15.55, 5, 19.5, 0], [5, 22.6, 5, S, 0], [5, 19.5, 8.65, 19.5, 0], [5, 22.6, 7.15, 22.6, 0],
];
/* the forest: brick columns 4.4 m apart, in four rows, with arches along the rows */
const COLS = [-17.6, -13.2, -8.8, -4.4, 0, 4.4], ROWS = [20.35, 25.3, 30.8, 35.75], K = .45, RISE = 6.15;
const PIERS = ROWS.flatMap(v => COLS.map(x => ['pier', x - K, v - K, x + K, v + K, TOP])), ARCHES = ROWS.flatMap(v => [-21.85, ...COLS].map((x, i) => ['arch', x, v - .35, COLS[i] ?? 8.65, v + .35, TOP - RISE, RISE]));
/* cover and machines, [kind, x0, v0, x1, v1, height, y of its floor]; 1.2 m high: low cover */
const THINGS = [
  ...PIERS, ...ARCHES,
  /* the street stair */
  ['desk', -17.9, 5, -14.7, 5.9, 1.2], ['cabinet', -21.82, .3, -20.9, 2.4, 2.2], ['sacks', -13.6, 2.6, -12.4, 4.2, 1.2], ['cabinet', -15, 8.6, -12.6, 9.4, 2.2], ['crates', -18.7, 9.4, -17.3, 10.7, 1.2], ['crates', -18.4, 13.9, -16.8, 14.8, 1.2, UP],
  /* the crew room */
  ['bunk', -10.82, 1.4, -8.9, 2.4, 2.2], ['bunk', -10.82, 5.6, -8.9, 6.6, 2.2], ['table', -6.4, 3, -4.2, 4.2, 1.2], ['lockers', -6.4, .18, -3.4, 1, 2.2], ['bench', -1, 2.6, .2, 4.6, 1.2], ['table', -7.4, 10.6, -4.2, 11.5, 1.2], ['heater', -1.5, 10.2, -.3, 12.2, 2.2], ['cabinet', -10.82, 13.6, -10.1, 15.2, 2.2],
  /* the control room */
  ['dials', -.5, 5.2, .6, 10.6, 1.2, UP], ['panel', -6.2, 3.4, -5.4, 7.2, 2.2, UP], ['desk', -9.6, 3.4, -7.6, 4.6, 1.2, UP], ['cabinet', -10.82, .2, -10, 2.1, 2.2, UP], ['desk', -3.6, 1.6, -1.8, 2.8, 1.2, UP], ['desk', -3.4, 11.6, -2.3, 13.6, 1.2, UP], ['crates', -7.4, 11.6, -6, 12.8, 1.2, UP],
  /* the forest, south of the channel */
  ['settler', -12.1, 16.6, -9.9, 18.8, 2.6], ['blocks', -16.2, 22, -14.6, 23.4, 1.2], ['pipestack', -11.6, 21.9, -9.8, 23.7, 2.2], ['blocks', -3.2, 21.9, -1.2, 23.1, 1.2], ['crates', 1.6, 22.2, 2.9, 23.8, 1.2], ['pipestack', -21.82, 23.9, -20.2, 25.4, 2.2],
  /* and north of it */
  ['settler', -16.5, 32.5, -14.3, 34.05, 2.6], ['blocks', -11.6, 32.4, -10, 33.6, 1.2], ['pipestack', -2.9, 32.2, -1.3, 34.4, 2.4], ['blocks', 1.4, 33, 3, 34.2, 1.2], ['crates', 1.2, 37.2, 2.6, 38.8, 1.2], ['settler', 5.2, 37.2, 6.9, 39, 2.6], ['pipestack', -4.2, 37.5, -2.2, 39, 2.4], ['sacks', -20, 38, -18.6, 39.3, 1.2],
  /* the walk under the vaults */
  ['winch', -7.8, 22.4, -6.7, 23.6, 1.2, UP], ['cabinet', -.9, 31.42, .7, 32.8, 2.2, UP], ['crates', 4.4, 33.7, 6, 35.12, 1.2, UP], ['winch', -12.2, 31.42, -11, 33, 1.2, UP], ['sacks', -7.8, 36.9, -6.7, 38.1, 1.2, UP],
  /* the channel */
  ['sluice', -21.82, 26.4, -21.3, 29.7, 3.2, BASE], ['blocks', -19.2, 26.4, -17.8, 27.8, 1.2, BASE], ['pipestack', -4.2, 28.4, -2.5, 30.2, 2.2, BASE], ['sacks', -11.4, 27.2, -9.9, 28.2, 1.2, BASE], ['blocks', 1.2, 27.3, 2.8, 28.5, 1.2, BASE], ['pipestack', 4.3, 25.9, 5.9, 27.1, 2.2, BASE], ['blocks', 5.05, 17.4, 6.5, 18.7, 1.2, BASE],
  /* the pit, its rim and the catwalk */
  ['bigpump', 6.9, 6, 9.9, 9.2, 4.6, BASE], ['bigpump', 15.4, 5, 18.4, 8.2, 4.6, BASE], ['crates', 12, 7.2, 13.4, 8.4, 1.2, BASE], ['drums', 9.6, 10.7, 11, 11.9, 1.2, BASE], ['drums', 16.2, 2.22, 17.8, 3.4, 1.2, BASE],
  ['crates', 2.38, 8.6, 3.5, 9.9, 1.2], ['bench', 15.8, 14.5, 17.2, 15.22, 1.2], ['drums', 21.1, 5.6, 21.82, 7, 1.2], ['panel', 14.6, .18, 16.6, .9, 2.2], ['crates', 2.38, 8, 3.1, 9.4, 1.2, UP], ['bench', 12.4, 14.5, 14, 15.22, 1.2, UP],
  /* the filter beds */
  ['bed', 10.9, 18, 14.1, 21.6, 1.2], ['bed', 16.3, 18, 19.5, 21.6, 1.2], ['bed', 10.9, 24, 14.1, 27.6, 1.2], ['vessel', 16.4, 24.2, 19.4, 27.2, 2.6], ['cabinet', 8.98, 25.4, 9.6, 27.4, 2.2], ['cabinet', 21, 22.4, 21.82, 24, 2.2], ['crates', 20.6, 22.6, 21.82, 24, 1.2, UP],
  /* the valve house */
  ['gatevalve', 12.4, 36.6, 14, 38.2, 2.6], ['main', 16, 37.4, 18.4, 38.8, 1.2], ['main', 10.2, 41.4, 12.2, 42.6, 1.2], ['gatevalve', 15, 41.8, 17, 43.6, 2.4], ['drums', 19.6, 42.6, 21, 44, 1.2], ['crates', 12.9, 32.2, 14.4, 33.4, 1.2], ['crates', 13.6, 31, 15.2, 32.3, 1.2, UP],
  /* the overflow */
  ['blocks', -20.6, 43.2, -19.2, 44.6, 1.2], ['weir', -11.4, 43.6, -10.2, 46.02, 2.4], ['sacks', -7.2, 42.2, -5.8, 43.4, 1.2], ['blocks', 3, 42.6, 4.4, 43.9, 1.2], ['pipestack', 6.2, 44.6, 7.4, 46.02, 2.2], ['crates', -8.6, 44.6, -7.2, 45.9, 1.2, UP],
];
const LOOSE = [
  ['crates', -14.2, 11.6, -12.9, 12.6, 1.2], ['sacks', -8, 13.2, -6.6, 14, 1.2], ['crates', -9.4, 7.2, -8.2, 8.4, 1.2, UP], ['sacks', -20.2, 19.8, -19, 21, 1.2], ['crates', 1.2, 17, 2.4, 18.2, 1.2], ['sacks', -8.3, 38.9, -7, 40, 1.2],
  ['sacks', -1.5, 26.1, -.2, 27.1, 1.2, BASE], ['drums', 13.4, 9.9, 14.6, 11, 1.2, BASE], ['drums', 20.7, 27.6, 21.8, 28.8, 1.2], ['drums', 9.8, 36.6, 11, 37.8, 1.2], ['crates', 18, 33.2, 19.2, 34.4, 1.2], ['sacks', -1.8, 41.6, -.6, 42.8, 1.2], ['crates', -15.6, 41.8, -14.2, 42.9, 1.2],
];
const SHELVES = [
  [4.2, 19.2, 0], [-16.2, 14.8, UP], [11.8, 14.8, UP], [-4.2, 12.8, UP], [-10.2, 10.8, UP], [-10.2, 2.8, UP], [-20.2, 0.8, 0], [-10.2, 0.8, 0], [-6.6, 45.6, UP], [5.4, 45.6, 0], [9.4, 45.6, 0], [21.4, 45.6, 0], [-2.6, 41.6, 0], [-5.4, 30.8, 0],
  [-20.6, 29.6, BASE], [-1, 25.2, 0], [4.2, 24.4, 0], [-21.4, 14.8, UP], [8.2, 41.6, 0], [-1.4, 32, UP], [8.2, 29.6, BASE], [-21.4, 16, 0], [15.4, 2.8, BASE], [1.4, 0.8, 0], [-21.4, 40, 0], [-16.6, 30.8, 0], [3.4, 30.8, 0], [-14.2, 25.2, 0],
  [1.4, 14.8, 0], [21.4, 14.8, 0], [-5, 41.6, UP], [13, 31.6, UP], [9.4, 30, 0], [-5.4, 25.2, 0], [9.4, 16, 0], [-11.8, 14.8, 0], [3.8, 34.4, UP], [-2.2, 26.4, BASE], [-8.2, 41.6, UP], [-21.4, 45.6, 0], [3, 8, 0], [13.8, 0.8, 0], [21.4, 0.8, 0],
];
const CHECKPOINTS = [
  [-16.6, -2.4, 0], [-1.8, 29.6, BASE], [-19.4, 29.6, BASE], [-9, 45.6, 0], [-7.8, 29.6, BASE], [-9.4, 6, UP], [-16.6, 45.6, 0], [-18.6, 36, 0], [19.4, 29.6, 0],
  [-15.8, 27.2, BASE], [-13.8, 16.4, 0], [-5.8, 14.4, 0], [-15.4, 12.4, 0], [-10.2, 0.8, 0], [-21.4, 44, 0], [-9.8, 36, 0], [-1.4, 35.6, 0], [20.2, 24.8, 0], [4.2, 18, 0], [-21, 14.8, 0], [0.6, 10.4, 0], [-13, 8, 0], [19, 5.6, BASE],
  [7, 5.2, BASE], [1, 3.6, UP], [-17, 0.8, 0], [-8.6, 32.4, UP], [9.4, 31.6, UP], [20.2, 28, UP], [-17.8, 24, 0], [4.2, 14.8, UP], [-16.2, 14, UP], [-9.4, 10.8, UP], [-1.8, 10.4, UP], [-6.2, 8.8, 0], [11.8, 3.6, BASE], [-9.4, 1.2, UP],
  [3, 0.8, 0], [3, 45.6, 0], [-4.2, 43.2, 0], [-5.4, 38.4, 0], [0.2, 34, UP], [-12.2, 22.4, 0], [-1.8, 17.2, 0], [9, 12.4, BASE], [-2.2, 1.6, 0], [-5.4, 45.6, UP], [8.2, 45.6, 0], [16.6, 45.2, 0], [-18.6, 31.2, 0], [-9.8, 31.2, 0],
  [0.2, 24.4, 0], [19.4, 23.2, UP], [-18.2, 19.2, 0], [-21.4, 14.8, UP], [9.4, 14.8, 0], [14.6, 14.8, 0], [-18.6, 7.6, 0], [-3, 0.8, UP], [-6.6, 18.4, UP], [21.4, 18, UP], [21.4, 16, 0], [14.6, 14.8, UP], [21.4, 4.8, 0], [-13.8, 40, 0],
  [13, 38.8, 0], [16.6, 32.4, UP], [-6.2, 23.6, 0], [21.4, 42, 0], [17.4, 35.2, 0], [9.8, 24, 0], [15.4, 10.4, BASE], [-5.8, 37.6, UP], [4.6, 32.8, 0], [11, 1.6, 0], [14.6, 26.8, 0], [-13.8, 34.4, UP], [9.4, 30, 0], [-6.6, 26, UP],
  [3.8, 8.4, UP], [3, 40, 0], [15.8, 20.4, 0], [13, 6.8, 0],
];

const SODIUM = [1.2, .56, .14], COLD = [.62, .86, 1.12], RED = [1.25, .10, .05], GREEN = [.30, 1.05, .48], PALE = [.95, .90, .74], WARM = [1.1, .72, .36];
const LAMPS = [
  /* the foot of the stairs, the shaft at the end */ [-16.6, -2.2, 2.95, 'tube', PALE, 9, 8], [-15.4, 49.8, 3, 'cage', RED, 9, 8],
  /* the street stair */ [-12.4, 6.4, 5.9, 'cage', PALE, 18, 9], [-17.5, 3.4, 5.9, 'cage', PALE, DEAD, 8], [-17.6, 13.8, 2.9, 'tube', PALE, DEAD, 7],
  /* the crew room; its stove burns too */ [-3.2, 6, 2.95, 'tube', WARM, 9, 7, 11], [-6.2, 12.6, 2.95, 'tube', WARM, DEAD, 7],
  /* the control room; the rest comes from the dials */ [-1.6, 13, 6.3, 'cage', GREEN, 9, 7], [-7.6, 6, 6.3, 'tube', PALE, DEAD, 8], [-1.4, 3, 6.3, 'tube', PALE, DEAD, 8],
  /* the forest: sodium over the eastern bridge and by the street stair, a bad cold one in the north, a small one at the end of the high walk */ [2.2, 28, 5.6, 'cage', SODIUM, 38, 11], [-19.7, 18, 5.4, 'cage', SODIUM, 24, 9], [-17.4, 38.2, 5.4, 'cage', COLD, 22, 9, 23],
  [-15.4, 23, 5.4, 'cage', SODIUM, DEAD, 8], [-2.2, 22.6, 5.6, 'cage', SODIUM, DEAD, 8], [-2.2, 33.3, 5.6, 'cage', SODIUM, DEAD, 8], [6.4, 33.4, 5.6, 'cage', SODIUM, 11, 7], [-6.6, 20.6, 5.7, 'cage', SODIUM, DEAD, 8], [6.6, 38, 5.4, 'cage', SODIUM, DEAD, 8],
  /* the channel: red */ [-20.4, 28, -.6, 'cage', RED, 13, 8], [6.8, 17.2, -.5, 'cage', RED, 9, 7], [-4.6, 27, -.5, 'cage', RED, DEAD, 7],
  /* the pump hall: one cold bell, high up */ [14.6, 9.6, 7.4, 'bell', COLD, 90, 13], [7, 4, 7.4, 'bell', COLD, DEAD, 13], [3.3, 9, 2.9, 'tube', COLD, DEAD, 7],
  /* the filters */ [11.6, 22.8, 5.9, 'tube', PALE, 18, 9, 31], [17.9, 19.8, 5.9, 'tube', PALE, DEAD, 8], [20.2, 24, 2.9, 'tube', PALE, DEAD, 7],
  /* the valve house */ [14.4, 40.8, 5.4, 'cage', SODIUM, 30, 10], [11, 34.8, 5.6, 'cage', SODIUM, DEAD, 8], [20.4, 32.4, 2.9, 'cage', SODIUM, DEAD, 7],
  /* the overflow */ [-13, 43.4, 5.9, 'tube', COLD, 22, 9], [3, 43.4, 5.9, 'tube', COLD, DEAD, 8], [-6.6, 42.6, 2.9, 'tube', COLD, DEAD, 7],
];

export const CISTERN = {
  id: 'cistern', name: 'Kelder Cistern', text: 'Ten areas in a drained reservoir and its pump station, dark: the flashlight matters; about six minutes', goal: 'Ten areas on three levels, in any order',
  zones: ZONES, holes: HOLES, links: LINKS, optional: OPTIONAL, shut: 4, walls: WALLS, roofs: ROOFS, ground: GROUND, dug: DUG, open: OPEN, decks: DECKS, gaps: [], stairs: STAIRS, rails: RAILS, panes: [], things: THINGS, loose: LOOSE,
  shelves: SHELVES, checkpoints: CHECKPOINTS, start: { x: -16.6, y: 0, z: 2.8 }, yard: { x: -15.8, y: 0, z: -48.6 }, high: HIGH, bounds: { x0: -22.4, x1: 22.4, z0: -51, z1: 4.8 },
  layered: true, dark: true, loud: ['porch', 'forest'], crew: { zone: 'overflow', at: [-17.4, -15.8, -14.2], watch: { x: -15.8, y: 0, z: -40 } }, roam: { from: 'forest', rooms: ['mess', 'filters', 'valves', 'overflow', 'pumphall', 'vaults'] },
  lamps: LAMPS, sky: [SHAFT, [-17.6, 47.2, -13.2, 49.6]], bars: { x: .42, z: 3 },
  light: { sun: unit([.16, .95, .13]), sunny: [3.2, 4.3, 5.8], sky: [.20, .29, .42], fog: .007, fill: [.0045, .0052, .0064] },
};
