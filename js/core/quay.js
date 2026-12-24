/* Orrin Quay: the ferry terminal of a cold coast, minutes after sunrise. As data; site.js puts it together and says what the tables mean.
   The idea of the place is the ferry hall: 46 m long, with big cover on its floor and a balcony all round. Rooms lie along both long
   sides, so the hall can be passed on the left, on the right, above and below, and every important place has two ways in that lie far apart.
   The sun stands low over the sea in the east: it comes in over the flat roof of the promenade and falls across the hall.
   Heights: BASE the pump room under the hall, 0 the hall and the rooms, UP the balcony and the offices.
   A team that roams (`roam`) belongs to the hall and walks through the rooms next to it. */
import { UP, BASE } from './site.js';
import { DEAD, unit } from './site-light.js';

const TOP = 6.8, HIGH = 9.9, EAST = 3.4;   // roofs: the west wing, the hall, the promenade and the café
const ZONES = [
  { id: 'landing', name: 'Arrivals', rect: [-22, 0, -9.9, 12.1, 0, TOP], at: [-12, 6.6], tint: '#a8482c', crowd: 0,
    spots: [[-16.2, 6.6, 'low'], [-11.7, 3.2, 'low'], [-13.5, 9.7], [-17.9, 9.9, 'low'], [-20.9, 2.9], [-20.8, 11.3], [-18.2, 10.5, 'low', UP], [-12.4, 11.4, UP]] },
  { id: 'customs', name: 'Customs', rect: [-22, 12.1, -9.9, 22, 0, UP - .1], at: [-12, 15.6], tint: '#2f5f52', crowd: .2,
    spots: [[-12.6, 17.4, 'low'], [-15.1, 16.3, 'low'], [-20.2, 15.5], [-16.3, 15.5], [-16.5, 20.6, 'low'], [-15.7, 13.8], [-21.1, 20.9], [-11, 20.3, 'low'], [-21, 12.9]] },
  { id: 'luggage', name: 'Luggage store', rect: [-22, 22, -9.9, 34.1, 0, UP - .1], at: [-12.4, 28.4], tint: '#b98a3a', crowd: .2,
    spots: [[-18.55, 25.2], [-21, 26.6], [-18.55, 31.6], [-18.9, 33.2], [-16.1, 32], [-11.7, 32.8, 'low'], [-11.8, 26, 'low'], [-16.1, 23], [-10.7, 23]] },
  { id: 'slip', name: 'Boat shed', rect: [-22, 34.1, -9.9, 46.2, 0, TOP], at: [-11.6, 40.2], tint: '#3f6f7a', crowd: .3,
    spots: [[-18.5, 39.8, 'low'], [-15.1, 39.9, 'low'], [-13.3, 42.1], [-11.9, 38.4], [-12.8, 45.4, 'low'], [-16.4, 45.3], [-21, 45.2, 'low'], [-21, 35.2], [-13.4, 35.8, 'low', UP], [-20.9, 35, UP]] },
  { id: 'offices', name: 'Harbour office', rect: [-22, 12.1, -9.9, 34.1, UP - .1, TOP], at: [-11, 24.8], y: UP, tint: '#6b4a34', crowd: .3,
    spots: [[-17.9, 16.4, 'low'], [-14.1, 16.4], [-11.6, 14.4], [-18.7, 19, 'low'], [-16, 23.4, 'low'], [-21.2, 23.2], [-12.2, 25, 'low'], [-18.3, 31, 'low'], [-14.7, 30.4], [-12.2, 32.6], [-20.2, 31.6, 'low']] },
  { id: 'concourse', name: 'Ferry hall', rect: [-9.9, 0, 14.3, 46.2, 0, UP - .1], at: [2.2, 23.8], tint: '#8f3f28', crowd: .8, few: 3,
    spots: [[-4.2, 12.2], [2.9, 12.2], [-2.6, 5.7, 'low'], [-2.2, 20.1, 'low'], [-.8, 16.3, 'low'], [8, 17.2], [5.8, 12.4, 'low'], [-3.2, 29.2], [1.6, 30.6], [-5, 26.3], [6.5, 34.6], [4.4, 36.9], [3.4, 40.2, 'low'], [-5.3, 41.3, 'low'], [8.9, 40.9], [-7.7, 35.1, 'low'], [-8.4, 10.5, 'low'], [11.7, 13.5, 'low'], [12.6, 33.9, 'low'], [11.6, 24.3], [9.2, 2.7, 'low'], [3.4, 28.1, 'low']] },
  { id: 'balcony', name: 'Balcony', rect: [-9.9, 0, 14.3, 46.2, UP - .1, HIGH], at: [12.4, 24.4], y: UP, tint: '#c79a45', crowd: .6, few: 2,
    spots: [[12.7, 13.4, 'low'], [12.7, 34.4, 'low'], [13.5, 19.7], [-8.2, 13.2, 'low'], [-9, 25.1], [-8.2, 38.2, 'low'], [-.9, 2.2], [1.4, 2.8, 'low'], [10.8, 1.4, 'low'], [2.9, 43.6, 'low'], [10.3, 45.2], [-5.6, 45.2, 'low'], [3.4, 21.4]] },
  { id: 'promenade', name: 'Promenade', rect: [14.3, 0, 22, 23.1, 0, UP - .1], at: [18.4, 11.4], tint: '#3f6f7a', crowd: .5,
    spots: [[21.2, 5.6, 'low'], [18.7, 5.6, 'low'], [17.5, 3.5, 'low'], [17.4, 11], [17.4, 7.2], [20.2, 12.6, 'low'], [21.2, 16.6, 'low'], [14.9, 19.1], [19.2, 22.4, 'low'], [15.1, 1]] },
  { id: 'cafe', name: 'Tide Café', rect: [14.3, 23.1, 22, 46.2, 0, UP - .1], at: [18.2, 28], tint: '#a8482c', crowd: .6, few: 2,
    spots: [[21.3, 26.4, 'low'], [21.3, 29.7, 'low'], [17, 27.8, 'low'], [16.8, 32, 'low'], [18, 34.5, 'low'], [15.4, 30.4], [18.4, 42.6, 'low'], [15, 39.8], [21.2, 41.4], [19.6, 43.2, 'low'], [15.5, 44, 'low'], [21.2, 37.2]] },
  { id: 'pumps', name: 'Pump room', rect: [-22, 12, 22, 34, BASE - .1, -.1], at: [3, 27.6], doors: [[-9, 31.6], [11.6, 20]], y: BASE, tint: '#b4552d', crowd: .3,
    spots: [[2.3, 24.4], [-2.1, 24], [-4.3, 18.6], [-5.8, 22.4], [5.4, 20.6], [-4.5, 28.2], [-1.8, 30.4, 'low'], [3.4, 30.7, 'low'], [7.9, 32.2], [-13.2, 31.7], [15, 20.4]] },
];
const HOLES = [
  /* the hall and the rooms west of it */
  ['landing-hall', 'x -9.9', 2.6, 5.4, 'landing', 'concourse'], ['landing-hall-low', 'x -9.9', 8.4, 10.6, 'landing', 'concourse', { kind: 'under' }], ['customs-hall', 'x -9.9', 14.4, 16.6, 'customs', 'concourse'], ['customs-glass', 'x -9.9', 17.8, 21, 0, 0, { kind: 'pane', tall: [.9, 2.8] }],
  ['luggage-hall', 'x -9.9', 25.4, 28.2, 'luggage', 'concourse'], ['luggage-hatch', 'x -9.9', 30.2, 32.6, 'luggage', 'concourse', { kind: 'window' }], ['slip-hall', 'x -9.9', 38.4, 41.2, 'slip', 'concourse'], ['slip-hatch', 'x -9.9', 43.2, 45.2, 'slip', 'concourse', { kind: 'window' }],
  /* along the west wing */
  ['landing-customs', 'v 12.1', -13.4, -11.2, 'landing', 'customs'], ['landing-customs-low', 'v 12.1', -20.4, -18.2, 'landing', 'customs', { kind: 'under' }], ['customs-luggage', 'v 22', -20.8, -18.6, 'customs', 'luggage'], ['customs-luggage-low', 'v 22', -13.4, -11.2, 'customs', 'luggage', { kind: 'under' }],
  ['luggage-slip', 'v 34.1', -12.6, -10.4, 'luggage', 'slip'], ['luggage-slip-low', 'v 34.1', -19.4, -17.2, 'luggage', 'slip', { kind: 'under' }],
  /* east of the hall */
  ['promenade-hall', 'x 14.3', 4.4, 7.2, 'promenade', 'concourse'], ['promenade-hall-n', 'x 14.3', 16.4, 18.6, 'promenade', 'concourse'], ['promenade-glass', 'x 14.3', 8.6, 12, 0, 0, { kind: 'pane', tall: [.9, 2.8] }], ['cafe-hall', 'x 14.3', 26.4, 29.2, 'cafe', 'concourse'], ['cafe-glass', 'x 14.3', 31.2, 35.4, 0, 0, { kind: 'pane', tall: [.9, 2.8] }], ['kitchen-hall', 'x 14.3', 40.4, 42.6, 'cafe', 'concourse'],
  ['promenade-cafe', 'v 23.1', 15.8, 18, 'promenade', 'cafe'], ['promenade-cafe-low', 'v 23.1', 19.4, 21.4, 'promenade', 'cafe', { kind: 'under' }], ['kitchen', 'v 36.3', 15.6, 17.6, 0, 0], ['kitchen-hatch', 'v 36.3', 18.8, 21.2, 0, 0, { kind: 'window' }],
  /* level UP */
  ['landing-balcony', 'x -9.9', 10.1, 11.9, 'landing', 'balcony', { y: UP }], ['landing-offices', 'v 12.1', -15.4, -13.4, 'landing', 'offices', { y: UP }], ['offices-balcony', 'x -9.9', 14.6, 16.6, 'offices', 'balcony', { y: UP }], ['offices-balcony-n', 'x -9.9', 28.8, 30.8, 'offices', 'balcony', { y: UP }],
  ['offices-glass', 'x -9.9', 20.6, 25.6, 0, 0, { y: UP, kind: 'pane', tall: [.9, 2.8] }], ['offices-slip', 'v 34.1', -17.4, -15.4, 'offices', 'slip', { y: UP }], ['slip-balcony', 'x -9.9', 34.5, 36.2, 'slip', 'balcony', { y: UP }],
  ['office-a', 'v 19.8', -21, -19, 0, 0, { y: UP }], ['office-b', 'v 19.8', -12.8, -10.8, 0, 0, { y: UP }], ['office-ab', 'v 19.8', -17.6, -14.2, 0, 0, { y: UP, kind: 'pane', tall: [.9, 2.6] }], ['office-c', 'v 26.4', -18.4, -16.4, 0, 0, { y: UP }], ['office-d', 'v 26.4', -12.6, -10.6, 0, 0, { y: UP }],
  /* windows of the hall: the row towards the sea lets the sun in, the one over the offices only the blue of the sky */
  ...[1.1, 7.7, 14.3, 20.9, 27.5, 34.1, 40.7].map((v, i) => ['sea-' + i, 'x 14.3', v + .3, v + (i < 6 ? 6.3 : 4.1), 0, 0, { kind: 'pane', tall: [4.2, 9.2] }]), ...[1.1, 8.8, 16.5, 24.2, 31.9, 39.6].map((v, i) => ['land-' + i, 'x -9.9', v + .3, v + (i < 5 ? 6.6 : 5.2), 0, 0, { kind: 'pane', tall: [7.6, 9.2] }]),
  ['hall-s', 'v 0', -6.6, 11, 0, 0, { kind: 'pane', tall: [4.6, 9.2] }], ['hall-n', 'v 46.2', -6.6, 11, 0, 0, { kind: 'pane', tall: [4.6, 9.2] }],
  /* windows of the wings */
  ['landing-s-w', 'v 0', -21, -18.4, 0, 0, { kind: 'pane', tall: [1, 5.4] }], ['landing-s-e', 'v 0', -13.4, -11, 0, 0, { kind: 'pane', tall: [1, 5.4] }], ['customs-w', 'x -22', 13.2, 17.8, 0, 0, { kind: 'pane', tall: [1.25, 2.85] }], ['luggage-w', 'x -22', 23, 29.8, 0, 0, { kind: 'pane', tall: [1.25, 2.85] }], ['landing-w', 'x -22', 2.6, 8.4, 0, 0, { kind: 'pane', tall: [3.8, 6] }], ['slip-w', 'x -22', 36.6, 42.4, 0, 0, { kind: 'pane', tall: [3.8, 6] }], ['office-w-a', 'x -22', 13.4, 18.6, 0, 0, { y: UP, kind: 'pane', tall: [.9, 2.7] }], ['office-w-b', 'x -22', 21, 25.2, 0, 0, { y: UP, kind: 'pane', tall: [.9, 2.7] }], ['office-w-c', 'x -22', 27.6, 33, 0, 0, { y: UP, kind: 'pane', tall: [.9, 2.7] }],
  ['slip-n', 'v 46.2', -20.4, -11.4, 0, 0, { kind: 'pane', tall: [2.4, 5.8] }],
  ...[1.1, 6.6, 12.1, 17.6].map((v, i) => ['shore-' + i, 'x 22', v + .3, v + 5.2, 0, 0, { kind: 'pane', tall: [.5, 2.9] }]), ['shore-s', 'v 0', 15.6, 20.8, 0, 0, { kind: 'pane', tall: [.5, 2.9] }], ['cafe-e', 'x 22', 24.2, 29.4, 0, 0, { kind: 'pane', tall: [.9, 2.9] }], ['cafe-e-n', 'x 22', 30, 35.4, 0, 0, { kind: 'pane', tall: [.9, 2.9] }], ['kitchen-e', 'x 22', 41.2, 45, 0, 0, { kind: 'pane', tall: [1.3, 2.7] }],
  ['bus-w', 'x -19.3', -3.7, -.7, 0, 0, { kind: 'pane', tall: [.9, 2.5] }], ['bus-e', 'x -12.7', -3.7, -.7, 0, 0, { kind: 'pane', tall: [.9, 2.5] }], ['bus-s', 'v -4.4', -18.6, -13.4, 0, 0, { kind: 'pane', tall: [.9, 2.5] }],
  ['start', 'v 0', -17, -15, 0, 0, { gate: true }], ['exit', 'v 46.2', 3.4, 5.8, 0, 0, { gate: true }],
];
/* ways without a wall: the two great stairs of the hall, three stairs down to the pumps */
const LINKS = [['concourse', 'balcony'], ['concourse', 'pumps'], ['luggage', 'pumps'], ['promenade', 'pumps']];
const OPTIONAL = ['landing-hall', 'customs-hall', 'luggage-hall', 'slip-hall', 'landing-customs', 'customs-luggage', 'luggage-slip', 'promenade-hall', 'promenade-hall-n', 'cafe-hall', 'kitchen-hall', 'promenade-cafe', 'landing-balcony', 'landing-offices', 'offices-balcony', 'offices-balcony-n', 'offices-slip', 'slip-balcony'];

const WALLS = [
  ['v 0', -22, -9.9, 0, TOP], ['v 0', -9.9, 14.3, 0, HIGH], ['v 0', 14.3, 22, 0, EAST], ['x -22', 0, 46.2, 0, TOP], ['x 22', 0, 46.2, 0, EAST], ['v 46.2', -22, -9.9, 0, TOP], ['v 46.2', -9.9, 14.3, 0, HIGH], ['v 46.2', 14.3, 22, 0, EAST],
  ['x -9.9', 0, 46.2, 0, HIGH], ['x 14.3', 0, 46.2, 0, HIGH], ['v 12.1', -22, -9.9, 0, TOP], ['v 22', -22, -9.9, 0, UP - .25], ['v 34.1', -22, -9.9, 0, TOP], ['v 19.8', -22, -9.9, UP, TOP], ['v 26.4', -22, -9.9, UP, TOP], ['v 23.1', 14.3, 22, 0, EAST], ['v 36.3', 14.3, 22, 0, EAST],
  ['v -4.4', -19.3, -12.7, 0, 3.4], ['x -19.3', -4.4, 0, 0, 3.4], ['x -12.7', -4.4, 0, 0, 3.4],   // the shelter where the bus stops and a run begins
];
const ROOFS = [[-22, 0, -9.9, 46.2, TOP], [-9.9, 0, 14.3, 46.2, HIGH], [14.3, 0, 22, 46.2, EAST], [-19.3, -4.4, -12.7, 0, 3.2]];
const GROUND = [[-22, 0, 22, 46.2], [-19.3, -4.4, -12.7, 0], [-1, 46.2, 10.2, 50.6]];
/* the pump room lies under the hall; two passages lead out of it, to the luggage store and to the promenade */
const WELL_W = [-15.4, 24.73, -13.6, 30.4], WELL_E = [16.5, 13.03, 18.3, 18.7], WELL_M = [6.4, 23.5, 8.2, 29.17];
const DUG = [[-6.6, 17.6, 8.8, 33], [-15.4, 30.4, -6.6, 33], WELL_W, [8.8, 18.7, 18.3, 21.3], WELL_E], OPEN = [WELL_W, WELL_E, WELL_M];
const DECKS = [
  [-9.9, 0, -6.6, 46.2, UP], [11, 0, 14.3, 46.2, UP], [-6.6, 0, 11, 3.3, UP], [-6.6, 42.9, 11, 46.2, UP], [-6.6, 19.8, 11, 23.1, UP],   // round the hall, and the bridge across it
  [-22, 9.9, -9.9, 12.1, UP], [-22, 12.1, -9.9, 34.1, UP], [-22, 34.1, -9.9, 36.3, UP],
];
const STAIRS = [
  [4, 6.2, 'v', 8.97, -1, 0], [-3, -.8, 'v', 37.23, 1, 0], [-21.8, -20, 'v', 4.23, 1, 0], [-21.8, -20, 'v', 41.97, -1, 0],
  [6.4, 8.2, 'v', 23.5, 1, BASE], [-15.4, -13.6, 'v', 30.4, -1, BASE], [16.5, 18.3, 'v', 18.7, -1, BASE],
];
const RAILS = [
  /* the balcony and the bridge */
  [-6.6, 3.3, -6.6, 19.8, UP], [-6.6, 23.1, -6.6, 42.9, UP], [11, 3.3, 11, 19.8, UP], [11, 23.1, 11, 42.9, UP], [-6.6, 3.3, 4, 3.3, UP], [6.2, 3.3, 11, 3.3, UP], [-6.6, 42.9, -3, 42.9, UP], [-.8, 42.9, 11, 42.9, UP], [-6.6, 19.8, 11, 19.8, UP], [-6.6, 23.1, 11, 23.1, UP],
  /* the landings of the west wing */
  [-20, 9.9, -9.9, 9.9, UP], [-20, 36.3, -9.9, 36.3, UP],
  /* round the stairs down */
  [6.4, 23.5, 6.4, 29.17, 0], [8.2, 23.5, 8.2, 29.17, 0], [6.4, 23.5, 8.2, 23.5, 0], [-15.4, 24.73, -15.4, 30.4, 0], [-13.6, 24.73, -13.6, 30.4, 0], [-15.4, 30.4, -13.6, 30.4, 0], [16.5, 13.03, 16.5, 18.7, 0], [18.3, 13.03, 18.3, 18.7, 0], [16.5, 18.7, 18.3, 18.7, 0],
];
const PANES = [
  [-1, 46.35, -1, 50.6, 0, 2.6], [10.2, 46.35, 10.2, 50.6, 0, 2.6], [-1, 50.6, 10.2, 50.6, 0, 2.6],   // screens against the wind on the quay
];
/* the iron columns under the balcony */
const COLUMNS = [...[8.8, 14.3, 25.3, 30.8, 36.3].flatMap(v => [[-6.6, v], [11, v]]), [-6.6, 3.3], [11, 3.3], [-6.6, 42.9], [11, 42.9], [-6.6, 19.8], [11, 19.8], [-1.4, 3.3], [4.8, 42.9], [-1.6, 21.45]].map(([x, v]) => ['post', x - .18, v - .18, x + .18, v + .18, UP - .25]);
/* cover and machines, [kind, x0, v0, x1, v1, height, y of its floor]; 1.2 m high: low cover */
const THINGS = [
  ...COLUMNS,
  /* the hall, from south to north */
  ['seats', -4.6, 6.4, -.8, 7.5, 1.2], ['kiosk', -3.4, 10.6, 2.2, 13.8, 2.7], ['cargo', 6.6, 13.2, 9.4, 16.4, 2.6], ['parcels', 5.1, 10.4, 6.6, 11.7, 1.2], ['carousel', -4.6, 17, 3, 19.4, 1.2], ['booth', 4.4, 19.9, 7.4, 22.2, 3.15], ['boat', -2.4, 25.4, .8, 33.4, 3], ['cargo', -5.8, 27, -4, 29.4, 2.4], ['trolley', 2.8, 28.8, 4.3, 30.2, 1.2], ['cargo', 2.6, 33.4, 5.8, 36.2, 2.6], ['parcels', 8.6, 32.2, 10, 33.6, 1.2],
  ['seats', 1.6, 38.4, 5.2, 39.5, 1.2], ['news', 7.8, 38, 10.1, 40.2, 2.4], ['parcels', -6, 39, -4.6, 40.6, 1.2],
  ['parcels', -9.2, 11.2, -7.7, 12.7, 1.2], ['cargo', -8.9, 21.4, -6.9, 23.4, 2.4], ['parcels', -8.4, 33, -7.0, 34.4, 1.2], ['parcels', 11, 11.4, 12.4, 12.8, 1.2], ['cargo', 10.6, 21.6, 12.6, 23.6, 2.4], ['trolley', 12.2, 31.8, 13.6, 33.2, 1.2], ['vending', 13.4, 34.8, 14.12, 37, 2.2], ['parcels', 8.4, .7, 10, 2, 1.2], ['board', -9.72, 6.3, -9.3, 7.8, 2.2],
  /* the balcony */
  ['seats', 12.2, 9.8, 13.3, 12.7, 1.2, UP], ['seats', 12.2, 30.8, 13.3, 33.7, 1.2, UP], ['news', 12.5, 20.3, 14.1, 22.5, 2.2, UP], ['parcels', -8.9, 11.9, -7.6, 12.5, 1.2, UP], ['news', -9.72, 25.8, -8.2, 27.8, 2.2, UP], ['seats', -8.8, 36.8, -7.7, 37.6, 1.2, UP], ['board', -1.6, .18, -.2, 1.5, 2.2, UP], ['seats', 1.1, 1.1, 3.2, 2.1, 1.2, UP], ['parcels', 11.6, .8, 13.1, 2, 1.2, UP], ['seats', 1.8, 44.3, 4.4, 45.3, 1.2, UP], ['board', 7.6, 44.7, 9.6, 46.02, 2.2, UP], ['parcels', -7.6, 44.4, -6.3, 45.6, 1.2, UP], ['clock', 1.7, 21, 2.7, 21.9, 2.8, UP], ['timetable', -2.4, 19.5, 7, 19.72, 2.6, 4.4],
  /* arrivals */
  ['counter', -17.8, 5, -14.6, 5.9, 1.2], ['seats', -13.4, 1.7, -12.4, 4.7, 1.2], ['board', -14.8, 8.2, -12.4, 8.9, 2.2], ['trolley', -18.6, 7.9, -17.2, 9.2, 1.2], ['lockers', -21.82, .3, -20.9, 2.3, 2.2], ['seats', -19, 11.1, -17.4, 11.9, 1.2, UP],
  /* customs */
  ['counter', -14.4, 14.8, -13.3, 18.2, 1.2], ['scan', -19.5, 14.6, -17, 16.4, 2.2], ['trolley', -17.2, 18.6, -15.8, 19.9, 1.2], ['cabinet', -17, 12.28, -15, 13.1, 2.2], ['shelves', -21.82, 18.2, -20.9, 20.2, 2.2], ['parcels', -11.7, 18.4, -10.4, 19.6, 1.2],
  /* the luggage store */
  ['shelves', -20.3, 24.4, -19.3, 28.4, 2.4], ['shelves', -17.8, 24.4, -16.8, 28.4, 2.4], ['shelves', -20.3, 30, -19.3, 32.6, 2.4], ['shelves', -17.8, 30, -16.8, 32.6, 2.4], ['trolley', -12.4, 30.7, -11, 32.1, 1.2], ['parcels', -12.4, 24.1, -11.2, 25.3, 1.2],
  /* the boat shed */
  ['dinghy', -17.8, 38, -15.8, 42, 1.2], ['boatrack', -14, 37.8, -12.6, 41.4, 2.4], ['workbench', -14, 43.6, -11.6, 44.7, 1.2], ['cabinet', -19.4, 45.2, -17.1, 46.02, 2.2], ['drums', -21.7, 43.2, -20.4, 44.5, 1.2], ['parcels', -14, 34.3, -12.6, 35.1, 1.2, UP],
  /* the offices */
  ['desk', -19.4, 14.6, -16.4, 15.7, 1.2, UP], ['cabinet', -13.4, 15.2, -12.4, 17.8, 2.2, UP], ['desk', -19.6, 17.3, -17.8, 18.3, 1.2, UP], ['desk', -17.6, 21.6, -14.4, 22.7, 1.2, UP], ['cabinet', -20.5, 22, -19.6, 24.6, 2.2, UP], ['desk', -12.8, 22.6, -11.6, 24.3, 1.2, UP], ['desk', -19.8, 29.2, -16.8, 30.3, 1.2, UP], ['cabinet', -14, 29, -13, 31.8, 2.2, UP], ['parcels', -21, 32.3, -19.5, 33.3, 1.2, UP],
  /* the promenade */
  ['seats', 19.4, 4, 20.5, 7.2, 1.2], ['planter', 16.7, 1.6, 18.2, 2.8, 1.2], ['news', 16.4, 7.9, 18.4, 10.3, 2.4], ['trolley', 19.7, 10.7, 21, 12, 1.2], ['seats', 19.5, 15, 20.5, 18, 1.2], ['vending', 14.48, 19.8, 15.3, 21.9, 2.2], ['planter', 18.6, 20.4, 19.9, 21.6, 1.2],
  /* the café and its kitchen */
  ['seats', 19.4, 25.3, 20.6, 27.4, 1.2], ['seats', 19.4, 28.8, 20.6, 30.7, 1.2], ['seats', 16.4, 25.1, 17.6, 27, 1.2], ['counter', 16.2, 32.6, 19.7, 33.8, 1.2], ['stove', 16.2, 29.4, 17.4, 31, 2.2],
  ['range', 17.6, 39.2, 19.4, 41.9, 1.2], ['cabinet', 21.1, 38.2, 21.82, 40.6, 2.2], ['shelves', 14.48, 36.9, 15.3, 39.1, 2.2], ['counter', 18.6, 44, 20.8, 45, 1.2], ['parcels', 14.52, 44.7, 16, 46, 1.2],
  /* the pump room */
  ['boiler', -1.4, 22.4, 1.6, 26, 2.8, BASE], ['pump', -5, 19.4, -3.5, 21.7, 2.2, BASE], ['pump', 3.2, 19.6, 4.7, 21.8, 2.2, BASE], ['tank', -5.4, 25.4, -3.6, 27.4, 2.1, BASE], ['drums', -3, 28.5, -.6, 29.7, 1.2, BASE], ['parcels', 2.6, 28.9, 4.2, 30, 1.2, BASE],
];
const LOOSE = [
  ['parcels', -4.8, 1, -3.4, 2.2, 1.2], ['trolley', 7.8, 8.4, 9.2, 9.9, 1.2], ['trolley', 8.4, 17.9, 9.6, 19.3, 1.2], ['parcels', -8.4, 27.4, -7.2, 28.6, 1.2], ['parcels', 11.6, 28, 12.8, 29.2, 1.2], ['parcels', 12, 44.2, 13.2, 45.4, 1.2], ['parcels', 12, 26.2, 13.2, 27.4, 1.2, UP], ['parcels', -8.6, 29.6, -7.6, 30.2, 1.2, UP], ['parcels', -11.9, 10.6, -10.8, 11.2, 1.2],
  ['parcels', -14, 20.1, -13, 20.9, 1.2], ['parcels', -15.4, 22.6, -14.2, 23.4, 1.2], ['parcels', -11.8, 35, -10.5, 36.2, 1.2], ['parcels', -17, 32.2, -15.8, 33, 1.2, UP], ['parcels', 15.4, 11.8, 16.5, 12.6, 1.2], ['parcels', -8.6, 30.8, -7.4, 31.8, 1.2, BASE],
];
const SHELVES = [[-21.2, 3.5, 0], [-10.7, .8, 0], [-10.7, 7.6, 0], [-21, 11.4, UP], [-21.2, 13.2, 0], [-10.7, 13, 0], [-14.4, 20.9, 0], [-21.2, 23, 0], [-21.2, 33.3, 0], [-10.7, 33.3, 0], [-14.6, 33.2, 0], [-21.2, 45.4, 0], [-10.7, 45.4, 0], [-10.7, 41.8, 0], [-21, 35, UP], [-21.2, 13, UP], [-10.7, 18.9, UP], [-21.2, 20.7, UP], [-14, 25.5, UP], [-21.2, 27.2, UP], [-10.7, 33.3, UP],
  [-9.1, .8, 0], [13.4, .8, 0], [2.8, 9.8, 0], [-5.4, 20.2, 0], [9.9, 24.6, 0], [1.6, 24.8, 0], [-9.1, 45.4, 0], [13.4, 43.6, 0], [6.4, 37.2, 0], [13.4, 19.4, 0], [-9.1, .8, UP], [13.5, 3.4, UP], [-9.1, 19, UP], [13.5, 17.6, UP], [13.5, 28.4, UP], [-9.1, 43, UP], [13.4, 45.4, UP], [5.4, 45.4, UP],
  [15.1, 2.6, 0], [21.2, .8, 0], [15.1, 14.6, 0], [21.2, 13.4, 0], [21.2, 22.4, 0], [15.1, 24, 0], [21.2, 24, 0], [21.2, 35.4, 0], [15.1, 35.4, 0], [21.2, 45.4, 0], [17.4, 45.6, 0], [19.6, 37.2, 0], [-5.8, 18.4, BASE], [8, 18.4, BASE], [-5.8, 29.4, BASE], [8, 32.3, BASE], [-14.6, 32.3, BASE], [17.6, 20.6, BASE], [.4, 21, BASE]];
const CHECKPOINTS = [[-16, -2.4, 0], [-19.2, 1.2, 0], [-10.8, 7.2, 0], [-10.8, .9, 0], [-20.6, 10.9, 0], [-16, 11, UP], [-10.8, 11, UP], [-21.2, 14, 0], [-10.8, 13.2, 0], [-18.4, 21, 0], [-10.8, 21.2, 0], [-15, 21, 0], [-21.2, 24, 0], [-21.2, 29.2, 0], [-14.6, 33.3, 0], [-12.6, 29.4, 0], [-10.8, 23.4, 0], [-21.2, 33.4, 0], [-12.2, 35.2, 0], [-21.2, 35.2, 0], [-10.8, 42.4, 0], [-15.4, 45.4, 0], [-10.8, 45.4, 0], [-19, 43.6, 0], [-20.8, 35.2, UP], [-11, 35.4, UP],
  [-21.2, 13.2, UP], [-10.8, 13, UP], [-15.4, 18.8, UP], [-21.2, 20.8, UP], [-13.6, 20.8, UP], [-10.8, 25.5, UP], [-21.2, 27.4, UP], [-14.4, 27.6, UP], [-10.8, 33.2, UP], [-21.2, 31.1, UP],
  [-8.6, 2, 0], [2.2, 1.6, 0], [12.6, 1.4, 0], [7.8, 6.6, 0], [-8.4, 18.6, 0], [12.6, 17, 0], [-8.2, 25.4, 0], [9.6, 27.2, 0], [12.8, 30.8, 0], [-8.4, 32.6, 0], [-8.4, 42.2, 0], [9.8, 36.4, 0], [12.6, 41.4, 0], [0, 44.6, 0], [9.8, 45, 0], [1, 36.4, 0], [-5, 15.2, 0], [4.4, 16.2, 0],
  [-8.4, 1.4, UP], [6.8, 1.4, UP], [12.7, 5.6, UP], [12.7, 16.4, UP], [12.7, 25.2, UP], [13.6, 23.1, UP], [9.4, 20.6, UP], [13.5, 29.6, UP], [-9.2, 28.4, UP], [-5, 1, UP], [-9.3, 24.9, UP], [7.2, 45.4, UP], [13.6, 34.6, UP], [-2.5, 1, UP], [-11.6, 29.6, UP], [-20.9, 25.4, UP], [-13.8, 18.7, UP], [12.7, 37.6, UP], [12.7, 44.4, UP], [-.8, 45.2, UP], [-8.4, 41, UP], [-8.4, 33, UP], [-8.4, 21.6, UP], [-8.4, 8, UP],
  [15.2, 3.6, 0], [21.1, 2.2, 0], [15.2, 13.6, 0], [15.2, 15.4, 0], [21.1, 9.2, 0], [21.1, 13.8, 0], [21.1, 19.6, 0], [17.2, 21.8, 0], [15.2, 25.2, 0], [21.2, 24.2, 0], [15.2, 33.6, 0], [21.2, 32, 0], [18.6, 37.4, 0], [15.4, 41.4, 0], [21.2, 43.4, 0], [17.8, 45.4, 0],
  [-5.8, 24, BASE], [7.8, 21.8, BASE], [0, 18.4, BASE], [0, 32, BASE], [-10.6, 31.6, BASE], [12.4, 20, BASE], [5.2, 24.6, BASE], [-14.4, 31.8, BASE],
  [-21.3, 24.4, UP], [-12.6, 14.8, UP], [5.4, 2.8, 0], [-5, 41.6, 0], [-14.2, 32.8, UP], [-7.8, 40, 0], [-12.6, 31.6, UP], [3, 40.4, 0], [-20.6, 28.8, UP], [-3, 32, 0]];

/* The light: the sun does most of it. Lamps are warm brass globes and old tubes that still burn since the night, and some that gave up.
   [x, v, y, look, colour, brightness, reach, worn], as in factory.js */
const WARM = [1.15, .74, .40], PALE = [.92, .92, .86], SEA = [.42, .74, 1.05], AMBER = [1.15, .55, .20];
const LAMPS = [
  [-16, -2.2, 2.95, 'tube', PALE, 9, 8], [4.6, 48.4, 3, 'cage', AMBER, 8, 8],
  /* arrivals */ [-16.2, 4, 5.9, 'bell', WARM, 32, 10], [-12, 8.6, 5.9, 'bell', WARM, DEAD, 12], [-19, 11, 2.95, 'tube', PALE, 12, 7, 11],
  /* customs */ [-18.2, 17.4, 2.95, 'tube', PALE, 24, 9], [-12.4, 16.4, 2.95, 'tube', PALE, DEAD, 9], [-15.4, 20.8, 2.95, 'tube', PALE, DEAD, 8],
  /* luggage */ [-18.5, 23.4, 2.95, 'tube', WARM, 14, 8], [-18.5, 29.2, 2.95, 'tube', WARM, 16, 9, 23], [-11.8, 29.4, 2.95, 'tube', WARM, DEAD, 8], [-13, 23.2, 2.95, 'tube', PALE, DEAD, 8],
  /* boat shed */ [-16.8, 40.6, 5.9, 'bell', PALE, 34, 9], [-12.4, 44.4, 2.95, 'cage', AMBER, 16, 8], [-20.6, 35.2, 2.95, 'tube', PALE, DEAD, 7],
  /* offices */ [-17.4, 16, 6.3, 'tube', WARM, DEAD, 9], [-15.8, 23, 6.3, 'tube', WARM, 15, 9], [-17.6, 30, 6.3, 'tube', WARM, 15, 9, 37], [-11.4, 28.2, 6.3, 'tube', PALE, DEAD, 8],
  /* under the balcony, all round the hall */ [-8.3, 6.6, 2.9, 'tube', WARM, 11, 7], [-8.3, 18.6, 2.9, 'tube', WARM, 12, 6], [-8.3, 30.4, 2.9, 'tube', WARM, 11, 6], [-8.3, 41, 2.9, 'tube', WARM, DEAD, 7], [12.7, 9, 2.9, 'tube', WARM, 11, 7], [12.7, 20.4, 2.9, 'tube', WARM, 11, 7, 5], [12.7, 31.6, 2.9, 'tube', WARM, DEAD, 7], [12.7, 41.6, 2.9, 'tube', WARM, 11, 7], [2.2, 1.6, 2.9, 'tube', WARM, DEAD, 7], [1.6, 44.8, 2.9, 'tube', WARM, 11, 7],
  /* the ticket island, the hall */ [-.6, 9.6, 5.6, 'bell', WARM, DEAD, 13], [5.6, 17, 5.6, 'bell', WARM, DEAD, 9], [-2.6, 24.2, 5.6, 'bell', WARM, DEAD, 13], [4.8, 31, 5.6, 'bell', WARM, DEAD, 13], [-3.4, 36, 5.6, 'bell', WARM, 26, 9],
  /* the balcony */ [-8.3, 13.6, 6.3, 'cage', WARM, DEAD, 8], [-8.3, 40, 6.3, 'cage', WARM, 12, 7],
  /* the promenade */ [18.4, 4.8, 3, 'cage', WARM, DEAD, 7], [18.6, 12, 3, 'cage', WARM, DEAD, 7], [18.2, 20.2, 3, 'cage', WARM, 9, 7],
  /* the café, the kitchen */ [18.6, 27.6, 3, 'cage', AMBER, 14, 8], [18, 33, 3, 'cage', AMBER, 14, 7], [18.4, 40.6, 2.95, 'tube', PALE, 16, 8, 17], [17.6, 45, 2.95, 'tube', PALE, DEAD, 7],
  /* the pump room */ [-3, 20, -.45, 'cage', AMBER, 24, 9], [3.6, 24.2, -.45, 'cage', AMBER, 26, 9, 31], [-3.6, 31, -.45, 'cage', AMBER, 20, 8], [5.4, 31.4, -.45, 'cage', SEA, 12, 7], [-12.4, 31.8, -.45, 'cage', SEA, 14, 8], [13, 20, -.45, 'cage', SEA, 14, 8],
];
const SKY = [[-1.1, 7.2, 5.5, 10.2], [-1.1, 34, 5.5, 37]];

export const QUAY = {
  id: 'quay', name: 'Orrin Quay', text: 'Ten areas around the great hall of a ferry terminal, cleared in any order, about six minutes', goal: 'Ten areas on three levels, in any order',
  zones: ZONES, holes: HOLES, links: LINKS, optional: OPTIONAL, shut: 4, walls: WALLS, roofs: ROOFS, ground: GROUND, dug: DUG, open: OPEN, decks: DECKS, gaps: [], stairs: STAIRS, rails: RAILS, panes: PANES, things: THINGS, loose: LOOSE,
  shelves: SHELVES, checkpoints: CHECKPOINTS, start: { x: -16, y: 0, z: 2.8 }, yard: { x: 4.6, y: 0, z: -48.6 }, high: HIGH, bounds: { x0: -22.4, x1: 22.4, z0: -51, z1: 4.8 },
  layered: true, loud: ['landing', 'concourse'], crew: { zone: 'concourse', at: [3, 6.6, 4.6], watch: { x: 4.6, y: 0, z: -40 } }, roam: { from: 'concourse', rooms: ['customs', 'luggage', 'slip', 'promenade', 'cafe', 'balcony'] },
  lamps: LAMPS, sky: SKY, bars: { x: 1.1, z: 3 },
  light: { sun: unit([.88, .40, .27]), sunny: [4.5, 3.35, 2.25], sky: [.62, .92, 1.38], fog: .0033, fill: [.010, .012, .016] },
};
