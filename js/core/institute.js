/* The Skarn Institute: a station in the mountains that bored for old ice, left in a hurry. As data; site.js puts it together and
   says what the tables mean. The idea of the place is the shaft: a hole through four levels with the drill rig standing in it,
   moonlight and snow falling through the broken skylight, and galleries around it on every level, from which all parts open.
   Heights: BASE the drill floor and the tunnels, 0 arrivals, clean rooms, servers, archive, chamber, UP the greenhouse and the lower
   gallery, PEAK the upper gallery and the observatory, where the way out is.
   Glass stops bodies and nothing else: whoever can be seen through it can be shot, and shoots back. */
import { UP, BASE } from './site.js';
import { DEAD, unit } from './site-light.js';

const TOP = 6.8, PEAK = 6.8, HIGH = 9.9;   // roofs of the wings; the highest floor; the roof over the shaft
const ZONES = [
  { id: 'arrivals', name: 'Arrivals', rect: [-8.8, 0, 8.8, 11, 0, TOP], at: [0, 9.4], tint: '#d8742a', crowd: .2,
    spots: [[-2.6, 4.3, 'low'], [3.2, 4.9, 'low'], [7.5, 1.4, 5.8, 1.5], [-7.6, 1.6, -5.6, 1.7], [-7.7, 7, -6.2, 6.8], [7.6, 9.6], [-7.6, 9.6, UP], [3.4, 9.8, 'low', UP]] },
  { id: 'clean', name: 'Clean rooms', rect: [-22, 0, -8.8, 19.8, 0, UP - .1], at: [-10.4, 12.6], tint: '#3f9fb5', crowd: .4,
    spots: [[-18.8, 5.6, 'low'], [-20.9, 2.2], [-14.3, 3.5, -14.3, 3.4], [-15.6, 9, 'low'], [-20.6, 11.2], [-15.4, 13.2, 'low'], [-18.3, 15.6, -18.3, 14], [-12.4, 18.6], [-20.8, 18.4], [-10, 17.9, 'low']] },
  { id: 'green', name: 'Greenhouse', rect: [-22, 0, -8.8, 19.8, UP - .1, TOP], at: [-10, 9.6], y: UP, tint: '#4f9a5a', crowd: .5,
    spots: [[-21.1, 4.2], [-18.6, 3.4, 'low'], [-15.6, 4.2], [-12.7, 9.8, 'low'], [-18.7, 8.6, 'low'], [-15.6, 14.4, 'low'], [-18.4, 13.8], [-12.8, 1.2], [-9.8, 7.7, 'low'], [-20.4, 18.4], [-11.6, 18.9]] },
  { id: 'servers', name: 'Server hall', rect: [-22, 19.8, -8.8, 34.1, 0, TOP], at: [-12.4, 23.2], tint: '#3b6fc0', crowd: .6,
    spots: [[-15, 24.4], [-12.5, 29.2], [-9.8, 29.4], [-17.6, 30.6], [-15, 31.6], [-20.9, 31.4], [-18.8, 23.4], [-11.4, 20.6, 'low'], [-19, 21, UP], [-10.1, 33, UP], [-10.4, 23.6, 'low', UP]] },
  { id: 'ring', name: 'Shaft ring', rect: [-8.8, 11, 8.8, 34.1, 0, UP - .1], at: [0, 12.6], tint: '#7d8a90', crowd: .4,
    spots: [[-7.9, 12], [-4.7, 11.6, 'low'], [7.9, 15.9, 'low'], [7.7, 27.2, 'low'], [-7.7, 20.3, 'low'], [-7.8, 32.8], [4.6, 32.9, 'low'], [0, 27.1], [-1.8, 23.5], [4.6, 15.6]] },
  { id: 'gallery', name: 'Galleries', rect: [-8.8, 11, 8.8, 34.1, UP - .1, HIGH], at: [7.2, 23.6], y: UP, tint: '#c9a43a', crowd: .8, few: 2,
    spots: [[-7.7, 12.2, 'low'], [7.8, 17.2, 'low'], [-7.8, 24.6, 'low'], [1.6, 32.8, 'low'], [7.8, 31.9], [-1.4, 12], [-7.8, 14.9, 'low', PEAK], [0, 18.7, PEAK], [7.8, 21, 'low', PEAK], [-7.8, 29.6, 'low', PEAK], [6.6, 32.9, PEAK]] },
  { id: 'drill', name: 'Drill floor', rect: [-22, 8.8, 22, 41.98, BASE - .1, -.1], at: [1.8, 20.6], doors: [[-12.6, 28.8], [12.4, 15.6], [-5.3, 34.6]], y: BASE, tint: '#a5622a', crowd: .8, few: 2,
    spots: [[-3, 16.1, 'low'], [4.9, 14.6], [7.6, 20.2], [5.6, 28.2, 'low'], [0, 31.6, 'low'], [-7.8, 25.2], [-7.7, 14], [0, 27.4], [-15.4, 28.7], [14.4, 15.4], [7.7, 31.9]] },
  { id: 'archive', name: 'Core archive', rect: [8.8, 8.8, 22, 34.1, 0, TOP], at: [12.2, 18.6], tint: '#5aa0d0', crowd: .7, few: 2,
    spots: [[15, 14], [20.4, 12.4], [15.6, 11, 'low'], [11.2, 17.2, 'low'], [18.6, 17.4], [21, 18.2], [18.7, 20.7], [14.4, 26.7], [20.9, 28.2], [13.4, 33.2, 'low'], [19, 33.1, 'low'], [10, 32.8, UP], [20.4, 32.6, UP], [20.2, 22, 'low', UP]] },
  { id: 'chamber', name: 'Test chamber', rect: [-13.2, 34.1, 13.2, 46.2, 0, TOP - .3], at: [4, 41.6], tint: '#2aa6a0', crowd: .6, few: 2,
    spots: [[6.2, 41, 'low'], [-9.1, 44.4, 'low'], [4.6, 45, 'low'], [0, 43.7], [-10.6, 40], [10.3, 44], [-8.4, 35.4], [9.2, 36.6], [-2.7, 35.4, 'low', UP], [5.2, 35.4, 'low', UP], [-10, 35.6, UP]] },
  { id: 'deck', name: 'Observatory', rect: [-13.2, 34.1, 13.2, 46.2, TOP - .3, HIGH], at: [6.4, 41.2], y: PEAK, tint: '#5d6fb0', crowd: .6, few: 2,
    spots: [[-7.3, 45, 'low'], [5.8, 45.2, 'low'], [-5.3, 36.5, 'low'], [6.2, 37.3, 'low'], [0, 43.4], [-9.9, 40.6], [11.9, 38.6], [12.2, 44.8], [-12.2, 36]] },
];
const HOLES = [
  /* arrivals */
  ['arrivals-ring', 'v 11', -1.2, 1.2, 'arrivals', 'ring'], ['arrivals-glass-w', 'v 11', -7.4, -2.4, 0, 0, { kind: 'pane', tall: [.5, 2.9] }], ['arrivals-glass-e', 'v 11', 2.4, 7.4, 0, 0, { kind: 'pane', tall: [.5, 2.9] }],
  ['arrivals-clean', 'x -8.8', 2.6, 4.6, 'arrivals', 'clean'], ['arrivals-clean-low', 'x -8.8', 8.3, 10.5, 'arrivals', 'clean', { kind: 'under' }], ['arrivals-archive', 'x 8.8', 9.05, 10.8, 'arrivals', 'archive'],
  ['arrivals-gallery', 'v 11', 3.8, 5.8, 'arrivals', 'gallery', { y: UP }], ['arrivals-gallery-glass', 'v 11', -5.6, 1.6, 0, 0, { y: UP, kind: 'pane', tall: [.9, 2.9] }], ['arrivals-green', 'x -8.8', 8.4, 10.4, 'arrivals', 'green', { y: UP }],
  ['storm', 'x 8.8', 1.1, 7.7, 0, 0, { kind: 'pane', tall: [.8, 5.8] }], ['storm-s', 'v 0', 3.4, 7.6, 0, 0, { kind: 'pane', tall: [3.6, 5.8] }], ['storm-w', 'v 0', -7.6, -3.4, 0, 0, { kind: 'pane', tall: [3.6, 5.8] }],
  /* around the shaft, level 0 */
  ['ring-clean', 'x -8.8', 12.6, 14.6, 'ring', 'clean'], ['ring-clean-glass', 'x -8.8', 15.8, 19, 0, 0, { kind: 'pane', tall: [.8, 2.7] }], ['ring-servers', 'x -8.8', 23.2, 25.2, 'ring', 'servers'], ['ring-servers-glass', 'x -8.8', 26.6, 31.8, 0, 0, { kind: 'pane', tall: [.8, 2.7] }],
  ['ring-archive', 'x 8.8', 18, 20, 'ring', 'archive'], ['ring-archive-low', 'x 8.8', 12, 14.2, 'ring', 'archive', { kind: 'under' }], ['ring-archive-glass', 'x 8.8', 22.6, 30.4, 0, 0, { kind: 'pane', tall: [.8, 2.7] }],
  ['ring-chamber', 'v 34.1', .6, 2.8, 'ring', 'chamber'], ['ring-chamber-low', 'v 34.1', -8.2, -6, 'ring', 'chamber', { kind: 'under' }], ['ring-chamber-glass', 'v 34.1', 4.2, 8, 0, 0, { kind: 'pane', tall: [.8, 2.7] }],
  /* between the wings */
  ['clean-servers', 'v 19.8', -14, -12, 'clean', 'servers'], ['clean-servers-low', 'v 19.8', -21.4, -19.2, 'clean', 'servers', { kind: 'under' }], ['servers-chamber', 'v 34.1', -12.4, -10.4, 'servers', 'chamber'], ['archive-chamber', 'v 34.1', 10, 12, 'archive', 'chamber'],
  /* level UP */
  ['green-gallery', 'x -8.8', 14, 16, 'green', 'gallery', { y: UP }], ['green-glass-s', 'x -8.8', 11.6, 13.4, 0, 0, { y: UP, kind: 'pane', tall: [.8, 2.9] }], ['green-glass-n', 'x -8.8', 16.6, 19.2, 0, 0, { y: UP, kind: 'pane', tall: [.8, 2.9] }],
  ['green-servers', 'v 19.8', -16.6, -14.6, 'green', 'servers', { y: UP }], ['servers-gallery', 'x -8.8', 27, 29, 'servers', 'gallery', { y: UP }], ['archive-gallery', 'x 8.8', 26, 28, 'archive', 'gallery', { y: UP }], ['archive-glass', 'x 8.8', 21.4, 25.2, 0, 0, { y: UP, kind: 'pane', tall: [.8, 2.9] }],
  ['chamber-gallery', 'v 34.1', 3.4, 5.4, 'chamber', 'gallery', { y: UP }], ['chamber-glass', 'v 34.1', -4.4, 1.6, 0, 0, { y: UP, kind: 'pane', tall: [.8, 2.9] }],
  /* level PEAK, above the roofs of the wings: windows on all sides */
  ['deck-gallery', 'v 34.1', -3.4, -1.2, 'deck', 'gallery', { y: PEAK }], ['deck-gallery-e', 'v 34.1', 5.8, 7.8, 'deck', 'gallery', { y: PEAK }],
  ['peak-w', 'x -8.8', 12.2, 21, 0, 0, { y: PEAK, kind: 'pane', tall: [.9, 2.5] }], ['peak-w-n', 'x -8.8', 23.2, 32, 0, 0, { y: PEAK, kind: 'pane', tall: [.9, 2.5] }], ['peak-e', 'x 8.8', 12.2, 21, 0, 0, { y: PEAK, kind: 'pane', tall: [.9, 2.5] }], ['peak-e-n', 'x 8.8', 23.2, 32, 0, 0, { y: PEAK, kind: 'pane', tall: [.9, 2.5] }], ['peak-s', 'v 11', -7, 7, 0, 0, { y: PEAK, kind: 'pane', tall: [.9, 2.5] }],
  ['view-n', 'v 46.2', -12, 7.4, 0, 0, { y: PEAK, kind: 'pane', tall: [.45, 2.75] }], ['view-w', 'x -13.2', 35.4, 45.2, 0, 0, { y: PEAK, kind: 'pane', tall: [.45, 2.75] }], ['view-e', 'x 13.2', 35.4, 45.2, 0, 0, { y: PEAK, kind: 'pane', tall: [.45, 2.75] }],
  ['cabin-w', 'x -3.3', -3.7, -.7, 0, 0, { kind: 'pane', tall: [.9, 2.5] }], ['cabin-e', 'x 3.3', -3.7, -.7, 0, 0, { kind: 'pane', tall: [.9, 2.5] }], ['cabin-s', 'v -4.4', -2.6, 2.6, 0, 0, { kind: 'pane', tall: [.9, 2.5] }],
  ['start', 'v 0', -1, 1, 0, 0, { gate: true }], ['exit', 'v 46.2', 8.8, 11.2, 0, 0, { y: PEAK, gate: true }],
];
/* ways without a wall: stairs and the open shaft; the broken floor of the greenhouse */
const LINKS = [['ring', 'drill'], ['ring', 'gallery'], ['servers', 'drill'], ['archive', 'drill'], ['chamber', 'drill'], ['chamber', 'deck'], ['clean', 'green']];
const OPTIONAL = ['arrivals-clean', 'arrivals-archive', 'arrivals-gallery', 'arrivals-green', 'ring-clean', 'ring-servers', 'ring-archive', 'ring-chamber', 'clean-servers', 'servers-chamber', 'archive-chamber', 'green-gallery', 'green-servers', 'servers-gallery', 'archive-gallery', 'chamber-gallery'];

const WALLS = [
  ['v 0', -22, 8.8, 0, TOP], ['x -22', 0, 34.1, 0, TOP], ['x -8.8', 0, 11, 0, TOP], ['x 8.8', 0, 11, 0, TOP], ['x -8.8', 11, 34.1, 0, HIGH], ['x 8.8', 11, 34.1, 0, HIGH], ['v 11', -8.8, 8.8, 0, HIGH],
  ['v 8.8', 8.8, 22, 0, TOP], ['x 22', 8.8, 34.1, 0, TOP], ['v 19.8', -22, -8.8, 0, TOP], ['v 34.1', -22, -13.2, 0, TOP], ['v 34.1', -13.2, 13.2, 0, HIGH], ['v 34.1', 13.2, 22, 0, TOP],
  ['x -13.2', 34.1, 46.2, 0, HIGH], ['x 13.2', 34.1, 46.2, 0, HIGH], ['v 46.2', -13.2, 13.2, 0, HIGH],
  ['v -4.4', -3.3, 3.3, 0, 3.4], ['x -3.3', -4.4, 0, 0, 3.4], ['x 3.3', -4.4, 0, 0, 3.4],   // the cabin of the cable car, where a run begins
];
const ROOFS = [[-22, 0, -8.8, 34.1, TOP], [-8.8, 0, 8.8, 11, TOP], [8.8, 8.8, 22, 34.1, TOP], [-8.8, 11, 8.8, 34.1, HIGH], [-13.2, 34.1, 13.2, 46.2, HIGH], [-3.3, -4.4, 3.3, 0, 3.2]];
const GROUND = [[-22, 0, 8.8, 34.1], [8.8, 8.8, 22, 34.1], [-13.2, 34.1, 13.2, 46.2], [-3.3, -4.4, 3.3, 0]];
/* the shaft goes down to the drill floor, which is wider; a tunnel with stairs to the servers, the archive and the chamber */
const SHAFT = [-5.5, 14.3, 5.5, 30.8], WELL_W = [-17.6, 21.83, -15.8, 27.5], WELL_E = [13.6, 16.9, 15.4, 22.57], WELL_N = [-6.6, 36.3, -4.8, 41.97];
const DUG = [[-8.8, 12.1, 8.8, 33], [-17.6, 27.5, -8.8, 30.1], WELL_W, [8.8, 14.3, 15.4, 16.9], WELL_E, [-6.6, 33, -4, 36.3], WELL_N], OPEN = [SHAFT, WELL_W, WELL_E, WELL_N];
const ring = y => [[-8.8, 11, -5.5, 34.1, y], [5.5, 11, 8.8, 34.1, y], [-5.5, 11, 5.5, 14.3, y], [-5.5, 30.8, 5.5, 34.1, y]];
const HOLE = [-21.4, 13.5, -19.4, 15.6, UP], RISE = [-13.2, 37.6, -11.2, 43.07, PEAK];   // the broken floor of the greenhouse; where the stairs come up into the observatory
const DECKS = [
  [-5.5, 19.8, -3.7, 22.33, 0], [3.7, 14.3, 5.5, 17, 0], [-2.4, 22.9, 2.4, 27.7, 0], [2.4, 24.2, 5.5, 26.4, 0],   // in the shaft at 0: two landings, the platform around the rig and the way to it
  ...ring(UP), [3.7, 22.67, 5.5, 25, UP], [-5.5, 28, -3.7, 30.8, UP], ...ring(PEAK), [-5.5, 17.6, 5.5, 19.8, PEAK], [-5.5, 19.8, -3.7, 22.33, PEAK],
  [-8.8, 8.2, 8.8, 11, UP], [-5.2, 6.4, -3.17, 8.2, UP], [-22, 0, -8.8, 19.8, UP], [-22, 19.8, -8.8, 22.2, UP], [-11.5, 22.2, -8.8, 34.1, UP],
  [8.8, 20.9, 11.2, 34.1, UP], [11.2, 20.9, 22, 23.1, UP], [18.67, 23.1, 22, 31.4, UP], [11.2, 31.4, 22, 34.1, UP], [-13.2, 34.1, 13.2, 37.4, UP], [-13.2, 34.1, 13.2, 46.2, PEAK], [6.6, 46.2, 13.4, 50.6, PEAK],
];
const STAIRS = [
  [-5.5, -3.7, 'v', 28, -1, BASE], [3.7, 5.5, 'v', 17, 1, 0], [-5.5, -3.7, 'v', 28, -1, UP],                                             // in the shaft
  [6.4, 8.2, 'x', 2.5, -1, 0], [-21.8, -20, 'v', 27.87, -1, 0], [-17.6, -15.8, 'v', 27.5, -1, BASE], [27.6, 29.4, 'x', 13, 1, 0], [13.6, 15.4, 'v', 16.9, 1, BASE],
  [11.2, 13, 'v', 43.07, -1, 0], [-6.6, -4.8, 'v', 36.3, 1, BASE], [-13, -11.2, 'v', 37.4, 1, UP],
];
const RAILS = [
  /* the shaft at 0, the platform */
  [-5.5, 14.3, -5.5, 19.8, 0], [-5.5, 22.33, -5.5, 30.8, 0], [-5.5, 14.3, -.8, 14.3, 0], [.8, 14.3, 3.7, 14.3, 0], [3.7, 14.3, 3.7, 17, 0], [-5.5, 30.8, 1.8, 30.8, 0], [3.4, 30.8, 5.5, 30.8, 0], [5.5, 17, 5.5, 24.2, 0], [5.5, 26.4, 5.5, 30.8, 0],
  [-5.5, 19.8, -3.7, 19.8, 0], [-3.7, 19.8, -3.7, 22.33, 0], [-2.4, 22.9, -2.4, 27.7, 0], [-2.4, 22.9, 2.4, 22.9, 0], [-2.4, 27.7, -.7, 27.7, 0], [.9, 27.7, 2.4, 27.7, 0], [2.4, 22.9, 2.4, 24.2, 0], [2.4, 26.4, 2.4, 27.7, 0], [2.4, 24.2, 5.5, 24.2, 0], [2.4, 26.4, 5.5, 26.4, 0],
  /* the galleries at UP and at PEAK, the bridge */
  [-5.5, 14.3, -5.5, 28, UP], [-3.7, 28, -3.7, 30.8, UP], [-3.7, 30.8, 5.5, 30.8, UP], [5.5, 14.3, 5.5, 22.67, UP], [5.5, 25, 5.5, 30.8, UP], [3.7, 22.67, 3.7, 25, UP], [3.7, 25, 5.5, 25, UP], [-5.5, 14.3, 3.9, 14.3, UP],
  [-5.5, 14.3, -5.5, 17.6, PEAK], [-5.5, 22.33, -5.5, 30.8, PEAK], [-5.5, 14.3, 5.5, 14.3, PEAK], [-5.5, 30.8, 5.5, 30.8, PEAK], [5.5, 14.3, 5.5, 17.6, PEAK], [5.5, 19.8, 5.5, 23, PEAK], [5.5, 24.6, 5.5, 30.8, PEAK], [-5.5, 17.6, 5.5, 17.6, PEAK], [-3.7, 19.8, 5.5, 19.8, PEAK], [-3.7, 19.8, -3.7, 22.33, PEAK],
  /* arrivals, servers, archive */
  [-8.8, 8.2, -5.2, 8.2, UP], [-5.2, 6.4, -5.2, 8.2, UP], [-5.2, 6.4, -3.17, 6.4, UP], [-3.17, 8.2, 6.4, 8.2, UP],
  [-11.5, 22.2, -11.5, 25.6, UP], [-11.5, 27.1, -11.5, 34.1, UP], [-20, 22.2, -11.5, 22.2, UP], [-17.6, 21.83, -17.6, 27.5, 0], [-15.8, 21.83, -15.8, 27.5, 0], [-17.6, 27.5, -15.8, 27.5, 0],
  [11.2, 23.1, 11.2, 31.4, UP], [11.2, 23.1, 18.67, 23.1, UP], [18.67, 23.1, 18.67, 27.6, UP], [18.67, 29.4, 18.67, 31.4, UP], [11.2, 31.4, 15.8, 31.4, UP], [17.2, 31.4, 18.67, 31.4, UP], [8.8, 20.9, 11.6, 20.9, UP], [13, 20.9, 22, 20.9, UP], [13.6, 16.9, 13.6, 22.57, 0], [15.4, 16.9, 15.4, 22.57, 0], [13.6, 16.9, 15.4, 16.9, 0],
  /* chamber, observatory, broken floor */
  [-11.2, 37.4, -9.4, 37.4, UP], [7.7, 37.4, 9.5, 37.4, UP], [-6.6, 36.3, -6.6, 41.97, 0], [-4.8, 36.3, -4.8, 41.97, 0], [-6.6, 36.3, -4.8, 36.3, 0], [-11.2, 37.6, -11.2, 43.07, PEAK], [-13.2, 37.6, -11.2, 37.6, PEAK],
];
const PANES = [
  /* the two glass rooms in the clean area, with gaps for doors */
  [-14.3, 4.4, -14.3, 6.6, 0, 3.15], [-14.3, 8.2, -14.3, 10, 0, 3.15], [-21.85, 4.4, -17.4, 4.4, 0, 3.15], [-15.8, 4.4, -14.3, 4.4, 0, 3.15], [-21.85, 10, -14.3, 10, 0, 3.15],
  [-11.6, 12.2, -11.6, 13.4, 0, 3.15], [-11.6, 15, -11.6, 17.2, 0, 3.15], [-19, 12.2, -11.6, 12.2, 0, 3.15], [-19, 17.2, -16.8, 17.2, 0, 3.15], [-15.2, 17.2, -11.6, 17.2, 0, 3.15], [-19, 12.2, -19, 17.2, 0, 3.15],
  [-7.7, 37.4, 7.7, 37.4, UP, 2.4],                                                                                                                       // the booth over the chamber
  [6.6, 46.35, 6.6, 50.6, PEAK, 2.6], [13.4, 46.35, 13.4, 50.6, PEAK, 2.6], [6.6, 50.6, 13.4, 50.6, PEAK, 2.6],                                              // the terrace, out of the wind
];
/* cover and machines, [kind, x0, v0, x1, v1, height, y of its floor]; 1.2 m high: low cover */
const THINGS = [
  ['rig', -1.1, 24.2, 1.1, 26.4, 13.3, BASE],
  /* arrivals */
  ['desk', -4, 4.8, -1.2, 5.7, 1.2], ['bench', 1.8, 3.2, 4.6, 4.1, 1.2], ['lockers', 6.2, 2.1, 7.1, 4.4, 2.2], ['lockers', -7, 2.1, -6.2, 5, 2.2], ['winch', -8.65, 5.6, -7, 6.4, 2.2], ['case', 2.4, 9, 4.2, 9.35, 1.2, UP],
  /* clean rooms */
  ['labbench', -20.6, 6.2, -17, 7.2, 1.2], ['cabinet', -21.85, 8.4, -20.9, 9.85, 2.2], ['labbench', -16.2, 7.6, -15.2, 8.5, 1.2], ['lockers', -19.6, 1.5, -16, 2.4, 2.2], ['lockers', -13.6, 2.4, -12.8, 5, 2.2],
  ['labbench', -16.6, 13.7, -14.2, 14.6, 1.2], ['cabinet', -17.6, 14.7, -16.9, 16.6, 2.2], ['airlock', -12.8, 9.6, -11.5, 10.9, 2.4], ['case', -10.8, 16.3, -9.4, 17.3, 1.2], ['cabinet', -21.85, 16.6, -21, 18, 2.2],
  /* greenhouse */
  ['growrack', -20.6, 1.8, -19.6, 6.4, 2.2, UP], ['planter', -18.2, 4, -17, 7.6, 1.2, UP], ['growrack', -15.2, 1.8, -14.2, 6.6, 2.2, UP], ['planter', -18.2, 9.2, -17, 12, 1.2, UP], ['planter', -13.3, 8.2, -12.1, 9.3, 1.2, UP], ['growrack', -17.8, 13.4, -16.8, 18, 2.2, UP],
  ['planter', -15.2, 10.4, -14, 13.8, 1.2, UP], ['growrack', -12.6, 13, -11.6, 17.6, 2.2, UP], ['tank', -12.9, 1.6, -11.1, 3.4, 2.1, UP], ['planter', -10.4, 5.1, -9.2, 7, 1.2, UP],
  /* servers */
  ['rack', -14.4, 22.6, -13.4, 26.6, 2.2], ['rack', -14.4, 28.2, -13.4, 32.6, 2.2], ['rack', -11.6, 27, -10.6, 31.4, 2.2], ['rack', -19.6, 29, -18.6, 32.8, 2.2], ['rack', -17, 29, -16, 32.6, 2.2], ['console', -12.4, 21, -10.6, 21.9, 1.2],
  ['console', -10.9, 24.1, -9.9, 25.1, 1.2, UP],
  /* the ring at 0, and what stands on the platform */
  ['case', 7, 14.6, 8.6, 15.4, 1.2], ['case', 6.2, 26, 7.4, 26.7, 1.2], ['drum', -7.2, 21, -6, 22.2, 1.2], ['drum', -5.2, 12, -4.2, 13, 1.2], ['case', 4, 31.6, 5.4, 32.3, 1.2],
  /* galleries */
  ['case', -8.6, 12.7, -7.2, 13.6, 1.2, UP], ['desk', 6.4, 17.8, 8.5, 18.6, 1.2, UP], ['case', -7, 25.2, -5.9, 26.4, 1.2, UP], ['desk', .6, 31.4, 2.6, 32.2, 1.2, UP], ['lockers', -.6, 11.2, .4, 12.1, 2.2, UP], ['lockers', 6.9, 29.8, 8.6, 30.8, 2.2, UP],
  ['case', -7, 15.4, -5.8, 16.4, 1.2, PEAK], ['desk', 6.6, 21.6, 8.5, 22.4, 1.2, PEAK], ['case', -8.6, 28, -7.2, 28.9, 1.2, PEAK], ['cabinet', 4.6, 32.4, 5.6, 33.9, 2.2, PEAK],
  /* drill floor */
  ['mud', -4.2, 16.8, -1.8, 18.4, 1.2, BASE], ['pump', 5.9, 14, 7.2, 16.4, 2.2, BASE], ['generator', 5.4, 21, 7, 24.6, 2.2, BASE], ['pipestack', 4.4, 27, 7.4, 27.6, 1.2, BASE], ['pipestack', -1.6, 29.8, 1.6, 30.7, 1.2, BASE], ['mud', -7, 25.6, -5.9, 27, 2.2, BASE], ['cabinet', -8.6, 14.7, -7.4, 16, 2.2, BASE], ['pump', 6.4, 29, 8.6, 30.6, 2.2, BASE], ['case', 2.4, 17.4, 3.8, 18.6, 1.2, BASE],
  /* archive */
  ['cores', 11.8, 12, 18.6, 13.1, 2.8], ['cores', 17.2, 15.2, 20.4, 16.3, 2.8], ['cores', 17.2, 18.6, 20.4, 19.7, 2.8], ['icebox', 14.4, 9.6, 16.8, 10.4, 1.2], ['icebox', 10.5, 15.4, 11.9, 16.4, 1.2], ['cores', 12.6, 24.9, 16.4, 25.9, 2.8], ['cores', 20.2, 23.4, 21.3, 27.2, 2.8],
  ['icebox', 12.4, 31.6, 14.4, 32.5, 1.2], ['icebox', 18, 31.4, 20, 32.4, 1.2], ['icebox', 19, 21.1, 21, 21.7, 1.2, UP], ['cores', 13.4, 33.2, 17.4, 33.95, 2.2, UP],
  /* chamber: the core, glowing through its windows; the booth */
  ['reactor', -2, 38.6, 2, 42.6, 6.5], ['console', 4.8, 39.4, 7.4, 40.3, 1.2], ['capacitor', -9.8, 38.4, -8.7, 41.6, 2.4], ['capacitor', 8.4, 42.6, 9.6, 45.2, 2.4], ['console', -10.2, 43, -7.8, 43.8, 1.2], ['case', 3.6, 43.6, 5.8, 44.4, 1.2],
  ['console', -3.9, 36.1, -1.6, 36.9, 1.2, UP], ['console', 4.2, 36.1, 6.4, 36.9, 1.2, UP], ['cabinet', -9.2, 34.3, -8.2, 35.3, 2.2, UP],
  /* observatory */
  ['scope', -1.7, 38.9, 1.7, 42.3, 2.7, PEAK], ['sofa', -8.6, 43.4, -6, 44.3, 1.2, PEAK], ['sofa', 4.4, 43.6, 7, 44.5, 1.2, PEAK], ['desk', -6.6, 37.2, -4.2, 38, 1.2, PEAK], ['desk', 5, 38, 7.4, 38.8, 1.2, PEAK], ['rack', 9.8, 37, 10.8, 40.4, 2.2, PEAK], ['lockers', .2, 34.3, 1.1, 36.2, 2.2, PEAK], ['lockers', 4.2, 34.3, 5.1, 36.4, 2.2, PEAK], ['cabinet', -9.2, 38.6, -8.2, 42.1, 2.2, PEAK],
];
const LOOSE = [
  ['case', -.6, 2, .8, 2.9, 1.2], ['case', -18.6, 11, -17.4, 11.8, 1.2], ['case', -10.6, 6.4, -9.6, 7.4, 1.2], ['case', -20.6, 21, -19.4, 22, 1.2, UP], ['drum', -7.9, 27, -6.8, 28.1, 1.2], ['case', -.6, 31.6, .6, 32.5, 1.2], ['case', 7.2, 26.9, 8.4, 27.8, 1.2, UP], ['case', -.8, 32.2, .6, 33.1, 1.2, PEAK],
  ['case', -4.9, 21.6, -3.6, 22.6, 1.2, BASE], ['drum', 1.6, 14.6, 2.7, 15.7, 1.2, BASE], ['icebox', 17.4, 24.6, 18.6, 25.6, 1.2], ['case', -4, 44.2, -2.6, 45.1, 1.2], ['case', 8.8, 38.6, 9.9, 39.6, 1.2], ['case', -11, 44.6, -9.6, 45.5, 1.2, PEAK], ['planter', -10.6, 17.4, -9.4, 18.4, 1.2, UP],
];
const SHELVES = [[7.8, .8, 0], [-8, 10.3, 0], [7.9, 10, UP], [-21.3, 1, 0], [-20.4, 9.2, 0], [-18, 13, 0], [-21.2, 19.2, 0], [-13, 16.6, 0], [-21.2, .9, UP], [-10, 1, UP], [-21.2, 17.6, UP], [-21, 33.4, 0], [-12.6, 33.4, 0], [-21.3, 20.6, UP], [-9.4, 26, UP], [-7.9, 33.3, 0], [7.9, 11.8, 0], [0, 23.4, 0],
  [7.9, 11.8, UP], [-4.6, 29.6, UP], [7.9, 12, PEAK], [-7.9, 33.3, PEAK], [4.6, 18.7, PEAK], [-8, 32.2, BASE], [7.9, 12.9, BASE], [-16.7, 29.4, BASE], [14.6, 14.9, BASE], [0, 13, BASE], [21.2, 9.6, 0], [21.2, 21.2, 0], [9.6, 33.4, 0], [21.2, 33.4, UP], [9.7, 21.7, UP], [-12.2, 45.4, 0], [12.4, 45.4, 0], [0, 45.4, 0], [-12.4, 34.9, UP], [12.4, 35.9, UP], [-12.3, 45.4, PEAK], [12.3, 35, PEAK], [3.2, 45.4, PEAK]];
const CHECKPOINTS = [[0, -2.4, 0], [-7.9, .9, 0], [7.9, 7.4, 0], [-8, 9.4, UP], [7.4, 9.6, UP], [-10, 1, 0], [-21.2, 3.2, 0], [-20.4, 11, 0], [-10, 19, 0], [-21.2, 18.9, 0], [-10, 2.6, UP], [-21.2, 7.6, UP], [-20.6, 18.8, UP], [-10, 11, UP], [-21.2, 28.6, 0], [-21, 33.3, 0], [-9.7, 22.4, 0], [-12.6, 33.3, 0], [-10, 21, UP], [-10, 30.4, UP],
  [-7.9, 13.4, 0], [7.9, 16.9, 0], [7.9, 24.6, 0], [-7.9, 29.8, 0], [7.9, 33.3, 0], [7.9, 14.8, UP], [-7.9, 20.6, UP], [-7.9, 32.8, UP], [7.4, 33.2, UP], [7.8, 14, PEAK], [-7.9, 24.6, PEAK], [7.9, 28, PEAK], [-7.7, 13, BASE], [7.9, 18, BASE], [-7.9, 22, BASE], [-7.8, 29, BASE], [-13.4, 28.7, BASE], [11.6, 15.4, BASE], [-5.2, 35.3, BASE],
  [9.8, 9.8, 0], [21.2, 14, 0], [10, 21.2, 0], [21.2, 30, 0], [11.4, 33.4, 0], [10, 23, UP], [21.2, 25.6, UP], [21.2, 33.3, UP], [-12.2, 36, 0], [12.4, 36, 0], [-12.3, 45.2, 0], [12.4, 44.4, 0], [6.6, 35, UP], [-6.6, 35, UP], [-12.4, 35, PEAK], [12.4, 41.6, PEAK], [-12.3, 44.6, PEAK], [2.6, 35, PEAK], [11.9, 37.4, PEAK], [-7.4, 41.4, PEAK], [-9.9, 35.2, PEAK], [-2.6, 44.9, PEAK], [7.9, 45.3, PEAK], [-7.9, 11.9, PEAK], [7.9, 33.2, PEAK]];

/* The light: cold tubes that still run on the emergency net, against a few sources with a colour of their own: magenta over the plants,
   ice blue among the cores, green and blue at the servers, cyan from the test chamber, amber where the drill floor works.
   [x, v, y, look, colour, brightness, reach, worn], as in factory.js */
const FROST = [.62, .86, 1.12], ICE = [.36, .72, 1.25], GROW = [1.15, .30, .95], CYAN = [.24, 1.05, 1.0], AMBER = [1.15, .60, .18], MINT = [.45, 1.1, .72], NIGHT = [.40, .56, 1.15];
const LAMPS = [
  [0, -2.2, 2.95, 'tube', FROST, 10, 9], [10, 48.4, 9.3, 'tube', FROST, DEAD, 10],
  /* arrivals */ [-4.6, 3, 5.9, 'bell', FROST, 44, 12], [4, 6, 5.9, 'bell', FROST, DEAD, 13], [7.2, 9.7, 2.95, 'tube', AMBER, 14, 7], [-6.4, 9.8, 2.95, 'tube', FROST, DEAD, 8], [6.6, 9.8, 6.3, 'tube', FROST, 14, 8, 19],
  /* clean rooms */ [-18, 7.2, 2.95, 'tube', FROST, 20, 9], [-15.2, 15.4, 2.95, 'tube', FROST, 18, 9, 13], [-11, 4.4, 2.95, 'tube', FROST, DEAD, 9], [-10.2, 11.4, 2.95, 'tube', AMBER, 14, 8], [-20.4, 15.4, 2.95, 'tube', FROST, DEAD, 9], [-19, 2.6, 2.95, 'tube', MINT, 12, 8], [-20, 18.6, 2.95, 'tube', MINT, DEAD, 7],
  /* greenhouse */ [-19, 3.4, 6.2, 'tube', GROW, 24, 9], [-13.2, 5.4, 6.2, 'tube', GROW, DEAD, 9], [-15.8, 10.4, 6.2, 'tube', GROW, 26, 10], [-14.4, 16.2, 6.2, 'tube', GROW, 22, 9, 29], [-20.2, 16.4, 6.2, 'tube', FROST, 13, 8], [-10.2, 3.2, 6.2, 'tube', FROST, 13, 8],
  /* servers */ [-15.4, 24.6, 5.9, 'bell', NIGHT, 40, 13], [-20.2, 30.6, 5.9, 'bell', MINT, 34, 11], [-12.4, 31.8, 5.9, 'bell', NIGHT, DEAD, 12], [-10.2, 21.6, 2.95, 'tube', FROST, DEAD, 7], [-20.6, 21, 2.95, 'tube', MINT, DEAD, 8], [-17, 33, 2.95, 'tube', FROST, DEAD, 8],
  /* the ring at 0 */ [-7.2, 18, 2.9, 'tube', FROST, DEAD, 8], [7.2, 21.6, 2.9, 'tube', FROST, 14, 8], [-7.2, 28.6, 2.9, 'tube', FROST, 14, 7, 41], [0, 12.6, 2.9, 'tube', FROST, 12, 7], [6.4, 32.6, 2.9, 'tube', FROST, DEAD, 8], [-7.2, 13.2, 2.9, 'tube', FROST, DEAD, 8],
  /* galleries */ [-7.2, 15.6, 6.25, 'tube', FROST, 13, 8], [7.2, 27.4, 6.25, 'tube', FROST, 13, 8], [1.4, 32.5, 6.25, 'tube', AMBER, 13, 8, 7], [7.2, 14.6, 6.25, 'tube', FROST, DEAD, 8], [-7.2, 30.8, 6.25, 'tube', FROST, DEAD, 8],
  [-7.2, 27, 9.3, 'tube', FROST, 13, 9], [7.2, 19.6, 9.3, 'tube', FROST, 13, 8], [0, 12.6, 9.3, 'tube', FROST, DEAD, 9],
  /* drill floor and tunnels */ [-6.9, 18.4, -.45, 'cage', AMBER, 30, 10], [6.9, 25.6, -.45, 'cage', AMBER, 28, 10, 31], [-6.9, 28.4, -.45, 'cage', AMBER, DEAD, 9], [7.2, 19, -.45, 'cage', AMBER, DEAD, 9], [0, 32, -.45, 'cage', AMBER, 18, 8], [2, 13.2, -.45, 'cage', AMBER, 18, 8], [-13, 28.8, -.45, 'cage', MINT, 14, 8], [12.4, 15.6, -.45, 'cage', ICE, 16, 8], [-5.3, 35, -.45, 'cage', CYAN, 13, 7],
  /* archive */ [15.2, 14.2, 5.9, 'bell', ICE, 58, 13], [19.4, 21, 5.9, 'bell', ICE, DEAD, 12], [15, 26.6, 5.9, 'bell', ICE, 58, 13], [20.4, 31.8, 6.3, 'tube', FROST, 14, 8, 23], [11, 32.6, 2.9, 'tube', FROST, 13, 8], [20.2, 10.4, 5.9, 'bell', ICE, DEAD, 12],
  /* chamber, booth */ [8, 44, 5.8, 'bell', CYAN, 40, 12], [-8, 41, 5.8, 'bell', CYAN, 40, 11], [-8.4, 35.8, 2.9, 'tube', AMBER, 13, 7], [6, 35.6, 6.1, 'tube', FROST, 13, 8], [-6, 35.6, 6.1, 'tube', FROST, DEAD, 8],
  /* observatory */ [-8, 37, 9.3, 'tube', AMBER, 14, 9], [8.4, 42.6, 9.3, 'tube', NIGHT, 14, 9], [0, 44.6, 9.3, 'tube', NIGHT, DEAD, 9],
];
const SKY = [[-2.2, 20.4, 4.4, 28.4], [-17.6, 7.4, -15.4, 10.2], [15.8, 21.6, 18.2, 24.4], [4, 38.4, 7.4, 41.4]];

export const INSTITUTE = {
  id: 'institute', name: 'Institute', text: 'Ten areas on four levels around a shaft in the ice, cleared in any order, about six minutes', goal: 'Ten areas on four levels, in any order',
  zones: ZONES, holes: HOLES, links: LINKS, optional: OPTIONAL, shut: 4, walls: WALLS, roofs: ROOFS, ground: GROUND, dug: DUG, open: OPEN, floors: [BASE, 0, UP, PEAK], decks: DECKS, gaps: [HOLE, RISE], stairs: STAIRS, rails: RAILS, panes: PANES, things: THINGS, loose: LOOSE,
  shelves: SHELVES, checkpoints: CHECKPOINTS, start: { x: 0, y: 0, z: 2.8 }, yard: { x: 10, y: PEAK, z: -48.6 }, high: HIGH, bounds: { x0: -22.4, x1: 22.4, z0: -51, z1: 4.8 },
  layered: true, loud: ['arrivals', 'ring'], crew: { zone: 'deck', at: [8.2, 11.8, 10], watch: { x: 10, y: PEAK, z: -40 } },
  lamps: LAMPS, sky: SKY, bars: { x: 1.1, z: 3 },
  snowfall: [-1.8, 20.8, 4, 28],   // flakes come in here, through the hole over the shaft
  light: { sun: unit([.36, .84, .30]), sunny: [.72, 1.02, 1.62], sky: [.13, .19, .30], fog: .012, fill: [.007, .010, .016] },
};
