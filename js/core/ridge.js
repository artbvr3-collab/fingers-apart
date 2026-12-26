/* Hallam Ridge: the second level made to be played through by two (notes/sealed/T-564.md says what it is about; owner: do not read on before you have played it). The tables are those of
   site.js. What belongs to this level alone is at the end: `ridgeWorks`, read by core/ridge-works.js.
   Heights: −3.4, 0, 3.4, 6.8 and one nest at 10.7. A jump with a grab reaches 3.65 m: 3.4 is a way up, 6.8 is a lock. Outer walls end in glass wherever somebody can stand near their top.
   The lines of the net (a flat ray 1.3 m over its floor) run along v 24.2 from west to east, and along x −35.2, −26.4, 0 and 33: nothing stands in them, tests/ridge-map.test.mjs looks. */
import { UP, SLAB, BASE } from './site.js';
import { WARM, PALE, COLD, unit } from './site-light.js';

export const TOP = 6.8, ROOF = 10.2, HALL = 17, NEST = 10.7, FENCE = 4.2; const R = UP / .6, LOW = UP - SLAB, HUT = 9.8;
const minus = (list, [a, b, c, d]) => list.flatMap(([x0, v0, x1, v1]) => { if (a >= x1 || c <= x0 || b >= v1 || d <= v0) return [[x0, v0, x1, v1]]; const l = Math.max(x0, a), r = Math.min(x1, c); return [[x0, v0, l, v1], [r, v0, x1, v1], [l, v0, r, b], [l, d, r, v1]].filter(q => q[2] - q[0] > .001 && q[3] - q[1] > .001); });

/* what one hides behind, and on which side of it (n, s, e, w): behind low things one crouches, from behind high ones one steps out past a corner */
const behind = ([, a, b, c, d, h, y = 0], side) => {
  const low = h < 1.5, x = (a + c) / 2, v = (b + d) / 2, o = .65; if (low) return [...({ n: [x, d + o], s: [x, b - o], e: [c + o, v], w: [a - o, v] })[side], 'low', y];
  return [...({ n: [c - .5, d + o, c + .8, d + o], s: [a + .5, b - o, a - .8, b - o], e: [c + o, b + .5, c + o, b - .8], w: [a - o, d - .5, a - o, d + .8] })[side], y];
};
/* cover by its middle: low 1.2, high 2.4; long: along x or v */
const low = (x, v, along = 'x', y = 0, kind = 'crate') => { const a = along === 'x' ? .95 : .55, b = along === 'x' ? .55 : .95; return [kind, x - a, v - b, x + a, v + b, 1.2, y]; };
const high = (x, v, l = 2, w = 1.2, y = 0, kind = 'stack') => [kind, x - l / 2, v - w / 2, x + l / 2, v + w / 2, 2.4, y];
/* the areas with their cover: [thing, the sides somebody may hide on]. The ones that lie over or in others come first */
const AREAS = [
  { id: 'ridge-roofs', name: 'West Roofs', rect: [-46.4, 2, -22, 33.2, 6.7, 15], at: [-33, 20.4], y: TOP, tint: '#4f7f9a', cover: [
    [high(-43.4, 6.4, 2.4, 2.4, TOP, 'tank'), 'n'], [low(-42.6, 12, 'v', TOP), 'e'], [high(-31.4, 5.2, 1.2, 2.4, TOP), 'w'], [low(-31.6, 11.6, 'x', TOP), 'n'], [high(-32.4, 16.4, 1.2, 2.4, TOP), 'e'], [low(-24.6, 17.8, 'x', TOP), 'n'],
    [high(-38.6, 22.6, 2.4, 1.2, TOP), 's'], [low(-43.6, 26, 'v', TOP), 'e'], [high(-29.4, 28, 1.2, 1.4, TOP), 'w'], [high(-24, 27.6, 2.4, 1.2, TOP), 's'], [high(-25.2, 20.6, 1.2, 2, TOP), 'w'], [low(-24.4, 31, 'x', TOP), 'n'], [['frame', -31.2, 20, -30.4, 27.4, 2.4, TOP], 'w']] },
  { id: 'ridge-bridge', name: 'Long Bridge', rect: [-22, 21.8, 19.8, 26.6, 6.5, 15], at: [-2, 25.4], y: TOP, tint: '#c9ccc2', cover: [
    [low(-19, 22.9, 'x', TOP), 'e'], [low(-3.4, 22.8, 'x', TOP), 'ew'], [high(1.6, 22.8, 1.6, 1.3, TOP), 'w'], [low(7, 22.8, 'x', TOP), 'w'], [high(12, 22.8, 1.6, 1.3, TOP), 'w'], [low(16.4, 22.8, 'x', TOP), 'e']] },
  { id: 'ridge-pipes', name: 'Pipe Cellar', rect: [-33, 0, -4, 15.4, -4, -.1], at: [-14.6, 9], y: BASE, tint: '#7a5a3a', cover: [
    [high(-15.6, 10.2, 1.2, 1.2, BASE, 'tank'), 'e'], [low(-21.5, 10.6, 'x', BASE), 'e'], [low(-23.4, 5.9, 'x', BASE), 'e']] },
  { id: 'ridge-cellar', name: 'Salt Cellar', rect: [19.8, 8.6, 46.4, 35.4, -4, -.1], at: [28.6, 22], y: BASE, tint: '#4a8fb4', cover: [
    [high(24.6, 19.8, 1.4, 2, BASE, 'salt'), 'e'], [high(31.6, 24.4, 2, 1.6, BASE, 'salt'), 's'], [low(25.4, 24.6, 'v', BASE, 'salt'), 'e'], [low(31.4, 18.8, 'x', BASE, 'salt'), 'n'], [high(28.4, 26, 1.2, 1.6, BASE, 'salt'), 's'],
    [low(24.4, 11.4, 'v', BASE, 'salt'), 'e'], [high(41.2, 16.4, 1.6, 1.6, BASE, 'tank'), 'n'], [low(41.6, 10.6, 'x', BASE, 'salt'), 'n'], [high(42.8, 28.4, 2, 1.6, BASE, 'salt'), 'n'], [low(25.7, 34.2, 'x', BASE, 'salt'), 's']] },
  { id: 'ridge-cut', name: 'The Cut', rect: [-22, 15.4, 19.8, 33, -4, 6.5], at: [-4, 27], y: BASE, tint: '#a07a3c', cover: [
    [high(-11.4, 27, 1.4, 2.4, BASE, 'rock'), 'w'], [low(-20, 24.2, 'v', BASE, 'rock'), 'e'], [low(-15.4, 28, 'x', BASE, 'rock'), 's'], [low(-3.6, 19.2, 'x', BASE, 'rock'), 'n'], [high(6, 21, 2.2, 1.4, BASE, 'rock'), 'n'], [low(7, 27.8, 'x', BASE, 'rock'), 's'], [high(16.4, 27, 1.4, 2.2, BASE, 'rock'), 's'], [low(16.8, 21.8, 'v', BASE, 'rock'), 'w'], [low(-6, 27.8, 'v', BASE, 'rock'), 'e'],
    [high(-5.1, 31.2, 3, 1.2), 's'], [low(5.4, 31.8), 's'], [high(12.6, 31.4, 2.2, 1.2), 's'], [high(8.6, 30.8, 1.8, 1), ''], [low(17.4, 31, 'v'), 'w'], [['rock', -2, 22.2, -.8, 23.1, 1.2], 'e']] },
  { id: 'ridge-gate', name: 'Gate Yard', rect: [-11, 0, 11, 15.4, -.1, 6.7], at: [0, 8], tint: '#8a8f96', cover: [
    [['truck', -8.6, 9.6, -2.6, 12, 2.6], 's'], [low(4.4, 5.4), 'n'], [high(8.2, 8, 1.6, 2.4), 'w'], [low(1.6, 12.6), 's']] },
  { id: 'ridge-boiler', name: 'Boiler Hall', rect: [-46.2, 2.2, -11, 17.6, -.1, 6.7], at: [-30.6, 8.2], tint: '#a04a2c', cover: [
    [['boiler', -45.9, 3, -43.7, 5.2, 3], ''], [['boiler', -45.9, 6.4, -43.7, 8.6, 3], 'e'], [['boiler', -45.9, 9.8, -43.7, 12, 3], 'n'], [low(-38.2, 11.6), 'n'], [high(-31.2, 15.4, 2, 1.2), 's'], [low(-28, 15.2), 's'], [high(-23.4, 5.4, 1.2, 2.2), 's'], [low(-41, 15.4, 'v'), 'w'], [high(-16.6, 9.9, 1.6, 1.4), ''], [low(-36.4, 14.2, 'x', UP), 'n'], [low(-26, 16.4, 'x', UP), 's'], [low(-45.4, 11.6, 'v', UP), 's']] },
  { id: 'ridge-receiver', name: 'Receiver Hall', rect: [-46.2, 17.6, -22, 33, -.1, 6.7], at: [-31, 21.6], tint: '#d8d6cc', cover: [
    [high(-40.8, 20.6, 2.2, 1.2), 'n'], [low(-31, 26.4), 'n'], [high(-29.4, 19.9, 2.4, 1.2), 'n'], [low(-23.4, 21, 'v'), 'w'], [low(-39.4, 27), 's'], [high(-43.8, 29.6, 1.2, 2.2), 's'], [high(-32, 30.4, 1.2, 1.2), 'w'], [low(-24, 28.6, 'x'), 's'], [low(-38, 29.6, 'x', UP), 'n'], [low(-34.4, 30.2, 'v', UP), 'w'], [low(-45, 21.6, 'x', UP), 's']] },
  { id: 'ridge-gallery', name: 'Mirror Gallery', rect: [19.8, 8.6, 46.4, 35.4, -.1, 15], at: [30, 21], tint: '#5d6f9c', cover: [
    [high(29, 18, 3, 1), 'n'], [high(37, 18, 3, 1), 'n'], [high(29, 22, 3, 1), 's'], [high(37.4, 21.6, 3, 1), 's'], [low(24, 27.6, 'v'), 'e'], [high(28.6, 28.6, 3, 1), 's'], [low(36.4, 31.4), 's'], [low(22, 32.4), 's'], [low(42.6, 32.6), 's'], [high(22.6, 11.6, 1.2, 2.4), 'e'],
    [low(30, 13.2, 'x', UP), 's'], [high(37, 10.2, 2.4, 1.2, UP), 'n'], [low(42, 17.6, 'v', UP), 'e'], [low(44.6, 22, 'x', UP), 's'], [low(23.2, 10, 'v', UP), 'e'],
    [['frame', 23.6, 22.6, 24.2, 25.8, 2.4, TOP], ''], [low(25.2, 28.2, 'v', TOP), 'w'], [high(22, 31.6, 1.2, 2.4, TOP), 'e'], [low(28.6, 30.8, 'x', TOP), 'n'], [high(38.4, 33.4, 2.4, 1.2, TOP), 's'], [low(42.4, 30.9, 'x', TOP), 'n']] },
  { id: 'ridge-salt', name: 'Salt Works', rect: [-15.4, 33, 19.8, 50.6, -4, 6.7], at: [-9, 47.8], tint: '#c98d92', cover: [
    [high(-12.8, 40.2, 2.2, 1.2, 0, 'vat'), 's'], [['vat', -12.6, 42.6, -11.4, 46.6, 3], 'e'], [low(-8.2, 44.6, 'v', 0, 'vat'), 'w'], [low(-12.4, 48.8, 'x', 0, 'vat'), 's'], [high(-5, 48.8, 2.4, 1.2, 0, 'vat'), 's'], [high(5, 48.8, 2.4, 1.2, 0, 'vat'), 's'], [low(9.4, 47, 'v', 0, 'vat'), 'e'], [high(17, 45.4, 1.2, 2.4, 0, 'vat'), 's'], [low(16.8, 39.6, 'x', 0, 'vat'), 'n'], [low(8.6, 36.4, 'x', 0, 'vat'), 's'], [low(-4, 36, 'x', 0, 'vat'), 's'], [high(16.6, 35.4, 2.4, 1.2, 0, 'vat'), 'n'],
    [low(3.4, 41.4, 'v', BASE, 'salt'), 's'], [low(-3.5, 45, 'v', BASE, 'salt'), 's'], [low(17, 46.8, 'x', UP, 'vat'), 's'], [low(17, 37, 'x', UP, 'vat'), 'n'], [['vat', 3, 33.2, 5, 33.95, 1.2, UP], 'e'], [['vat', -6, 33.2, -4, 33.95, 1.2, UP], 'w'], [high(-12.5, 35.9, 1.4, 1.8, UP, 'vat'), 'w']] },
  { id: 'ridge-fins', name: 'Condenser Yard', rect: [-30.8, 33, -15.4, 59.4, -.1, 15], at: [-24.6, 50.4], tint: '#8c5a3a', cover: [
    [['fin', -29.4, 40, -28.6, 43.4, 4.4], 'e'], [['fin', -26.4, 38.6, -25.6, 42, 4.4], 'w'], [['fin', -23.8, 39.4, -23, 42.8, 4.4], 'w'], [['fin', -21.4, 45.2, -20.6, 48.6, 4.4], 'w'], [['fin', -28.4, 52.6, -27.6, 56, 4.4], 'e'], [['fin', -22, 50.4, -21.2, 53, 4.4], 'w'], [low(-24.6, 52.6), 'n'], [low(-26.6, 57.8), 's'], [low(-17, 50.4), 's'], [low(-17, 40.4), 'n'], [high(-20.2, 35.4, 1.2, 2, UP), 'e'], [low(-16.4, 47, 'v', UP), 'w']] },
  { id: 'ridge-hall', name: 'Furnace Hall', rect: [-15.4, 50.6, 15.4, 77, -.1, 15], at: [0, 57], tint: '#b08a3a', cover: [
    [low(-5.4, 55.8), 's'], [high(5.2, 57.4, 2, 1.2, 0, 'mould'), 's'], [high(-6.2, 61.1, 1.2, 2, 0, 'mould'), 'w'], [low(6.4, 61.4, 'v', 0, 'mould'), 'e'], [low(-6.2, 67.2, 'v', 0, 'mould'), 'w'], [high(4.6, 67.8, 2.4, 1.2, 0, 'mould'), 'n'], [high(-4.6, 72, 2.4, 1.2, 0, 'mould'), 's'], [low(7.4, 72, 'x', 0, 'mould'), 's'],
    [['boiler', 9.4, 54.2, 12, 57.8, 3], 'n'], [low(-13.8, 66.6, 'x'), 'n'], [low(13.6, 61, 'x'), 'n'], [high(-14, 58.6, 1.6, 1, UP), 'n'], [low(14.3, 60, 'x', UP), 'n'], [low(-14.7, 69.4, 'v', UP), 's'], [low(14.7, 70, 'v', UP), 's'], [low(-6, 75.8, 'x', UP), 's'], [low(6, 75.8, 'x', UP), 's']] },
];
const ZONES = AREAS.map(({ cover, ...z }) => ({ y: 0, doors: [], crowd: 0, ...z, spots: cover.flatMap(([t, sides]) => [...sides].map(s => behind(t, s))) }));

/* `pane`: glass; with `gate` a shield before the glass */
const HOLES = [
  ['start', 'v 0', -1, 1, 0, 0, { gate: true }], ['exit', 'v 77', -2.2, 2.2, 0, 0, { gate: true }],
  ['bolt-yard', 'v 15.4', 6.6, 8.8, 'ridge-gate', 'ridge-cut', { gate: true }], ['west-in', 'x -11', 8.8, 11, 'ridge-gate', 'ridge-boiler'], ['bolt-west', 'x -22', 8.8, 11, 'ridge-boiler', 'ridge-boiler', { gate: true }],
  ['steam-1', 'x -39.6', 4.4, 6.6, 'ridge-boiler', 'ridge-boiler', { gate: true }], ['arch', 'v 17.6', -36.3, -34.1, 'ridge-boiler', 'ridge-receiver'], ['tiles-west', 'v 17.6', -44, -41.8, 'ridge-boiler', 'ridge-receiver'], ['tiles-east', 'v 17.6', -25.3, -23.1, 'ridge-boiler', 'ridge-receiver'], ['tiles-high', 'v 17.6', -33, -30.8, 'ridge-boiler', 'ridge-receiver', { y: UP, tall: [0, 2.6] }],
  ['sun', 'x -46.2', 23.1, 25.3, 0, 'ridge-receiver', { kind: 'pane', tall: [.6, 2] }], ['west-port', 'x -22', 23.1, 25.3, 'ridge-receiver', 'ridge-cut', { kind: 'pane', tall: [.6, 2.8] }],
  ['bolt-roof', 'v 15.4', -37.9, -35.7, 'ridge-boiler', 'ridge-roofs', { gate: true, y: TOP, tall: [0, 2.6] }], ['nest-in', 'x -28.6', 9.9, 12.1, 'ridge-roofs', 'ridge-roofs', { y: TOP, tall: [0, 2.6] }],
  ['bridge-east', 'x 19.8', 22.55, 25.85, 'ridge-bridge', 'ridge-gallery', { y: TOP, tall: [0, 2.8] }], ['port', 'x 19.8', 23.1, 25.3, 'ridge-gallery', 'ridge-cut', { kind: 'pane', gate: true, tall: [.6, 2.8] }],
  ['seal-2', 'v 13.2', 31.9, 34.1, 'ridge-gallery', 'ridge-gallery', { gate: true, tall: [0, 2.8] }], ['steam-2', 'v 22', 42.9, 45.1, 'ridge-gallery', 'ridge-gallery', { gate: true, tall: [0, 2.8] }],
  ['salt-west', 'v 33', -6.6, -4.4, 'ridge-cut', 'ridge-salt'], ['salt-east', 'v 33', 8.8, 11, 'ridge-cut', 'ridge-salt'], ['salt-port', 'v 33', -1.1, 1.1, 'ridge-cut', 'ridge-salt', { kind: 'pane', tall: [.6, 2.4] }],
  ...[[4.4, 7.7], [8.8, 12.1], [18.7, 22], [28.6, 31.9]].map(([a, b], i) => [`day-${i + 1}`, 'x -46.2', a, b, 0, a < 17 ? 'ridge-boiler' : 'ridge-receiver', { kind: 'pane', y: UP, tall: [1, 2.9] }]), ...[[-44, -40.7], [-29.7, -26.4]].map(([a, b], i) => [`south-${i + 1}`, 'v 2.2', a, b, 0, 'ridge-boiler', { kind: 'pane', y: UP, tall: [1, 2.9] }]),   // high windows to the sun
  ['lantern', 'v 50.6', -4.4, 4.4, 0, 'ridge-hall', { kind: 'pane', tall: [9.4, 16.2] }],   // what we came for is seen from the first yard, over the roofs
  ['steam-3', 'x -15.4', 44, 46.2, 'ridge-salt', 'ridge-fins', { gate: true }], ['hot-in', 'v 38.5', 11, 13.2, 'ridge-salt', 'ridge-salt'], ['bolt-fins', 'x -15.4', 34.1, 36.3, 'ridge-salt', 'ridge-fins', { gate: true, y: UP, tall: [0, 2.6] }],
  ['drop', 'v 33', -20.9, -18.7, 'ridge-fins', 'ridge-cut', { y: UP, tall: [0, 2.6] }], ['seal-4', 'x -24.2', 46.2, 48.4, 'ridge-fins', 'ridge-fins', { gate: true }],
  ['seal-3', 'v 50.6', -2.2, 2.2, 'ridge-salt', 'ridge-hall', { gate: true, tall: [0, 5] }], ['bolt-hall', 'x -15.4', 55, 57.2, 'ridge-hall', 'ridge-fins', { gate: true, y: UP, tall: [0, 2.2] }],
];
const WALLS = [
  ['v 0', -11, 11, 0, TOP], ['x -11', 0, 15.4, 0, TOP], ['x 11', 0, 15.4, 0, TOP], ['v 15.4', -11, 5.5, 0, .9], ['v 15.4', 5.5, 9.9, 0, 5.5], ['v 15.4', 9.9, 11, 0, .9], ['v 15.4', -22, -11, 0, TOP], ['v 15.4', 11, 19.8, 0, TOP],
  ['v 7.7', -22, -11, 0, 4.4], ['v 12.1', -22, -11, 0, 4.4],
  ['v 2.2', -46.2, -22, 0, TOP], ['x -46.2', 2.2, 33, 0, TOP], ['x -22', 2.2, 37.4, 0, TOP], ['v 17.6', -46.2, -22, 0, TOP], ['v 33', -46.2, -22, 0, TOP], ['x -39.6', 2.2, 8.8, 0, TOP], ['x -34.1', 2.2, 8.8, 0, TOP], ['v 8.8', -39.6, -34.1, 0, TOP],
  ['v 15.4', -44, -35.2, TOP, HUT], ['v 17.6', -44, -35.2, TOP, HUT], ['x -22', 2.2, 22, TOP, TOP + 1.7], ['x -22', 26.4, 33, TOP, TOP + 1.7], ['x -44', 15.4, 17.6, TOP, HUT], ['x -35.2', 15.4, 17.6, TOP, HUT],
  ['x -28.6', 4.4, 13.2, TOP, NEST], ['x -24.2', 4.4, 13.2, TOP, NEST], ['v 4.4', -28.6, -24.2, TOP, NEST], ['v 8.8', -28.6, -24.2, TOP, NEST], ['v 13.2', -28.6, -24.2, TOP, NEST],
  ['x 19.8', 8.8, 35.2, 0, ROOF], ['x 46.2', 8.8, 35.2, 0, ROOF], ['v 8.8', 19.8, 46.2, 0, ROOF], ['v 35.2', 19.8, 46.2, 0, ROOF], ['x 28.6', 8.8, 13.2, 0, LOW], ['x 37.4', 8.8, 13.2, 0, LOW], ['v 13.2', 28.6, 37.4, 0, LOW],
  ['x 41.8', 14.3, 22, 0, LOW], ['v 14.3', 41.8, 46.2, 0, LOW], ['v 22', 41.8, 46.2, 0, LOW], ['x 30.8', 31.9, 35.2, 0, TOP], ['x 35.2', 31.9, 35.2, 0, TOP], ['v 31.9', 30.8, 35.2, 0, TOP],
  ['v 33', -22, 19.8, 0, TOP], ['x 19.8', 35.2, 50.6, 0, TOP], ['v 50.6', 15.4, 19.8, 0, TOP], ['x -15.4', 33, 50.6, 0, TOP], ['x 9.9', 38.5, 42.9, 0, LOW], ['x 14.3', 38.5, 42.9, 0, LOW], ['v 38.5', 9.9, 14.3, 0, LOW], ['v 42.9', 9.9, 14.3, 0, LOW],
  ['v 37.4', -30.8, -22, 0, TOP], ['x -30.8', 37.4, 59.4, 0, TOP], ['v 59.4', -30.8, -15.4, 0, TOP], ['x -28.6', 45.1, 49.5, 0, ROOF], ['x -24.2', 45.1, 49.5, 0, ROOF], ['v 45.1', -28.6, -24.2, 0, ROOF], ['v 49.5', -28.6, -24.2, 0, ROOF],
  ['v 50.6', -15.4, 15.4, 0, HALL], ['x -15.4', 50.6, 77, 0, HALL], ['x 15.4', 50.6, 77, 0, HALL], ['v 77', -15.4, 15.4, 0, HALL],
  ['v -4.4', -3.3, 3.3, 0, UP], ['x -3.3', -4.4, 0, 0, UP], ['x 3.3', -4.4, 0, 0, UP],
];
/* the ground; beside what is dug out rock has to lie, so it reaches a little under and past the walls */
const GROUND = [[-22, 0, 11, 15.4], [-3.3, -4.4, 3.3, 0], [11, 13.2, 19.8, 15.4], [-46.2, 2.2, -22, 33], [-22, 15.4, 19.8, 33], [19.8, 7.7, 47.3, 36.3], [-15.4, 33, 19.8, 50.6], [-30.8, 37.4, -15.4, 59.4], [-22, 33, -15.4, 37.4], [-15.4, 50.6, 15.4, 77], [-3.3, 77, 3.3, 81.4]].reduce((all, g) => [...all, ...all.reduce(minus, [g])], []);
/* what stays standing in the ravine: the landing of the stair, the pier, the rim before the salt works, rocks */
const ISLANDS = [[5.5, 15.4, 9.9, 17.6], [-2.2, 22, 2.2, 26.4], [2.2, 23.1, 4.4, 26.4], [-8.8, 29.7, 19.8, 33], [-18.7, 17.6, -14.3, 20.9], [-9.9, 18.7, -6.6, 23.1], [11, 22, 14.3, 25.3]], CUT = ISLANDS.reduce(minus, [[-22, 15.4, 19.8, 33]]);
const PIT = minus([[-6.6, 37.4, 6.6, 46.2]], [-2.2, 39.6, 2.2, 45.1]);
const DUG = [
  [-19.8, 2.2, -4.2, 5.5], [-17.6, 5.5, -12.1, 13.2], [-30, 9.9, -17.6, 13.2], [-32.1, 3.3, -19.8, 6.6], [-23.1, 6.6, -19.8, 9.9],   // the pipes
  ...CUT, [19.8, 18.7, 22, 20.9],
  [22, 8.8, 37.4, 14.3], [39.6, 8.8, 46.2, 22], [22, 16.5, 35.2, 27.5], [29.7, 29.7, 37.4, 35.2], [39.6, 24.2, 46.2, 33], [22, 29.7, 27.5, 35.2],   // the rooms of the cellar and what joins them
  [37.4, 9.9, 39.6, 12.1], [24.2, 14.3, 26.4, 16.5], [31.9, 14.3, 34.1, 16.5], [35.2, 18.7, 39.6, 20.9], [31.9, 27.5, 34.1, 29.7], [42.9, 22, 45.1, 24.2], [37.4, 29.7, 39.6, 31.9], [23.1, 27.5, 25.3, 29.7], [27.5, 30.8, 29.7, 33],
  ...PIT,
];
const OPEN = [[-10, 2.2, -4.2, 5.5], [-32.1, 3.3, -26.4, 6.6], [-30, 9.9, -24.2, 13.2], ...CUT, [28.9, 8.95, 34.7, 11.1], [30.95, 32.05, 35.05, 35.05], ...PIT];
const DECKS = [
  [-46.2, 13.2, -22, 17.6, UP], [-46.2, 2.2, -42.9, 13.2, UP], [-46.2, 17.6, -29.7, 20.9, UP], [-46.2, 20.9, -42.9, 28.6, UP], [-46.2, 28.6, -30.6, 33, UP],   // boiler hall, receiver hall
  [-46.2, 2.2, -22, 33, TOP], [-28.6, 4.4, -24.2, 8.8, NEST], [-22, 22, -15.4, 26.4, TOP], [-6.6, 22, 19.8, 26.4, TOP], [2.2, 26.4, 4.4, 29.7, 0],   // the roofs, the nest, the bridge without its leaf, the footbridge from the pier
  [19.8, 8.8, 46.2, 14.3, UP], [40.7, 14.3, 46.2, 29.7, UP], [19.8, 14.3 + R, 26.4, 35.2, TOP], [26.4, 29.7, 46.2, 35.2, TOP],   // the gallery
  [-15.4, 33, -11, 38.5, UP], [-11, 33, 14.3, 35.2, UP], [14.3, 33, 19.8, 50.6, UP], [.4 + R, 42.9, 14.3, 45, UP],   // the salt works
  [-22, 33, -15.4, 37.4, UP], [-18.7, 37.4, -15.4, 57.2, UP],   // the condensers
  [-15.4, 50.6, -12.1, 73.7, UP], [12.1, 50.6, 15.4, 73.7, UP], [-12.1, 50.6, -6.6, 53.9, UP], [6.6, 50.6, 12.1, 53.9, UP], [-15.4, 73.7, 15.4, 77, UP],   // the furnace hall
];
const GAPS = [[-39.44, 2.36, -34.26, 8.64, TOP], [-43.84, 15.56, -38.2, 17.44, TOP], [-26.95, 23.65, -25.85, 24.75, TOP], [-28.45, 8.95, -24.35, 13.05, TOP - 99], [30.95, 32.05, 35.05, 35.05, TOP]];
const STAIRS = [
  [2.3, 5.4, 'x', -4.2 - R, 1, BASE], [3.4, 6.5, 'x', -32.1 + R, -1, BASE], [10, 13.1, 'x', -30 + R, -1, BASE],
  [-33.9, -32.2, 'v', 13.2 - R, 1, 0], [15.55, 17.45, 'x', -38.2 - R, 1, UP], [30.9, 32.7, 'x', -30.6 + R, -1, 0],
  [15.7, 17.5, 'x', 9.9 + R, -1, BASE], [2.3, 4.1, 'v', 23.1 - R, 1, BASE], [30.2, 32.6, 'x', -8.8 - R, 1, BASE],
  [43.9, 45.7, 'v', 29.7 - R, 1, UP], [20, 21.8, 'v', 14.3, 1, UP], [24.4, 26.2, 'v', 14.3 + R, -1, 0], [26.2, 28, 'x', 40.7 - R, 1, 0], [9.1, 10.9, 'x', 34.7 - R, 1, BASE],
  [-10.9, -9.1, 'v', 35.2 + R, -1, 0], [43.2, 44.8, 'x', .4, 1, 0], [-6.5, -4.7, 'v', 46.2 - R, 1, BASE], [4.7, 6.5, 'v', 37.4 + R, -1, BASE],
  [-21.9, -20.1, 'v', 37.4 + R, -1, 0], [55, 56.8, 'x', -18.7 - R, 1, 0],
  [10.2, 12, 'v', 73.7 - R, 1, 0], [-9.9, -8.1, 'v', 53.9 + R, -1, 0],
];
const around = ([a, b, c, d], y, but = '') => [['s', [a, b, c, b, y]], ['n', [a, d, c, d, y]], ['w', [a, b, a, d, y]], ['e', [c, b, c, d, y]]].filter(([k]) => !but.includes(k)).map(([, r]) => r);
const RAILS = [
  ...around([-10, 2.2, -4.2, 5.5], 0, 'e'), ...around([-32.1, 3.3, -26.4, 6.6], 0, 'w'), ...around([-30, 9.9, -24.2, 13.2], 0, 'w'),
  [-42.9, 2.35, -42.9, 13.2, UP], [-42.9, 13.2, -34, 13.2, UP], [-32.1, 13.2, -22.15, 13.2, UP], [-42.9, 20.9, -29.7, 20.9, UP], [-29.7, 17.75, -29.7, 20.9, UP], [-42.9, 20.9, -42.9, 28.6, UP], [-42.9, 28.6, -30.6, 28.6, UP], [-30.6, 28.6, -30.6, 30.8, UP],
  ...around([-26.95, 23.65, -25.85, 24.75], TOP),
  [-2.2, 22, 2.2, 22, 0], [4.2, 23.1, 4.4, 23.1, 0], [2.2, 22, 2.2, 23, 0], [-2.2, 22, -2.2, 26.4, 0], [4.4, 23.1, 4.4, 26.4, 0], [-2.2, 26.4, 2.2, 26.4, 0], [2.2, 26.4, 2.2, 29.7, 0], [4.4, 26.4, 4.4, 29.7, 0], [5.5, 15.55, 5.5, 17.6, 0], [5.5, 17.6, 9.9, 17.6, 0],
  [21.9, 14.3 + R, 26.4, 14.3 + R, TOP], [26.4, 14.3 + R, 26.4, 29.7, TOP], [26.4, 29.7, 43.8, 29.7, TOP], [45.8, 29.7, 46.05, 29.7, TOP], [21.9, 14.3, 24.3, 14.3, UP], [26.3, 14.3, 40.7, 14.3, UP], [40.7, 14.3, 40.7, 26.1, UP], [40.7, 28.1, 40.7, 29.7, UP], [40.7, 29.7, 46.05, 29.7, UP],
  ...around([28.9, 8.95, 34.7, 11.1], 0, 'sew'), [28.9, 8.95, 28.9, 11.1, 0],
  [-9, 35.2, 14.3, 35.2, UP], [-11, 35.2, -11, 38.5, UP], [-15.25, 38.5, -11, 38.5, UP], [14.3, 35.2, 14.3, 42.9, UP], [14.3, 45, 14.3, 50.45, UP], [.4 + R, 45, 14.3, 45, UP], [.4 + R, 42.9, 9.9, 42.9, UP],
  [-6.6, 37.4, 4.6, 37.4, 0], [-6.6, 37.4, -6.6, 46.2, 0], [6.6, 37.4, 6.6, 46.2, 0], [-4.6, 46.2, 6.6, 46.2, 0], ...around([-2.2, 39.6, 2.2, 45.1], 0, 'e'), [2.2, 39.6, 2.2, 43.1, 0],
  [-20, 37.4, -18.7, 37.4, UP], [-18.7, 37.4, -18.7, 54.9, UP], [-18.7, 56.9, -18.7, 57.2, UP], [-18.7, 57.2, -15.55, 57.2, UP],
  [-12.1, 53.9, -12.1, 73.7, UP], [-12.1, 53.9, -10, 53.9, UP], [-8, 53.9, -6.6, 53.9, UP], [-6.6, 50.75, -6.6, 53.9, UP], [-12.1, 73.7, 10.1, 73.7, UP], [12.1, 58, 12.1, 73.7, UP], [8.4, 53.9, 12.1, 53.9, UP], [6.6, 50.75, 6.6, 53.9, UP],
];
/* glass over the outer walls and along the bridge, in fields of about five metres: x0, v0, x1, v1, y, height */
const fields = ([a, b, c, d, y, h = FENCE]) => { const n = Math.max(1, Math.round((c - a + d - b) / 5.5)); return Array.from({ length: n }, (_, i) => [a + (c - a) * i / n, b + (d - b) * i / n, a + (c - a) * (i + 1) / n, b + (d - b) * (i + 1) / n, y, h]); };
const PANES = [
  [-11, 15.4, 5.35, 15.4, .9, 4.6], [10.05, 15.4, 11, 15.4, .9, 4.6], [-46.2, 2.2, -22, 2.2, TOP], [-46.2, 2.2, -46.2, 33, TOP], [-46.2, 33, -22, 33, TOP], [-22, 2.2, -22, 22, TOP + 1.7, 2.5], [-22, 26.4, -22, 33, TOP + 1.7, 2.5], [-22, 22, 19.65, 22, TOP], [-22, 26.4, 19.65, 26.4, TOP],
  [-28.6, 4.4, -28.6, 13.2, NEST, 3], [-24.2, 4.4, -24.2, 13.2, NEST, 3], [-28.6, 4.4, -24.2, 4.4, NEST, 3], [-28.6, 13.2, -24.2, 13.2, NEST, 3],
  [-3.3, 77.15, -3.3, 81.4, 0], [3.3, 77.15, 3.3, 81.4, 0], [-3.3, 81.4, 3.3, 81.4, 0],
].flatMap(fields);

/* ---- what belongs to this level alone ---- */
export const LINE = 1.3;   // metres from its floor to a flat line of light
const mirror = (id, x, v, y, names, start = 0) => ({ id, x, v, y, names, start });
/* a receiver on the wall that is the last thing a line meets */
const plate = (id, kind, x, v, y, more) => ({ id, kind, x, v, y: y + LINE, ...more });
/* a shaft in which hot air carries people up: where, from which floor to which one */
const flue = (id, plate, at, y0, y1, more) => ({ id, plate, at, y0, y1, ...more });
/* what core/ridge-boss.js wants to know of its hall: the holds under the roof, the walls, the middle, and the posts on the floor to which the vats over them are tied */
export const KEEPER = { up: UP, xs: Array.from({ length: 9 }, (_, i) => (i - 4) * 2.2), vs: Array.from({ length: 9 }, (_, i) => 63.8 + (i - 4) * 2.2), y: 8.9, x0: -15.4, v0: 50.6, x1: 15.4, v1: 77, x: 0, v: 63.8, vats: [[-3.2, 58.6], [8.2, 59.4], [-8.4, 65.2], [7.8, 65.4], [-8, 70.4], [2.4, 71]].map(([x, v]) => ({ x, v })) };
export const RIDGE_WORKS = {
  source: { x: -46, v: 24.2, y: LINE, way: 'east' },
  /* the positions of a mirror are the ways it can send the light; the first one of `start` counts at the beginning. `up` ends at the mirror over it */
  mirrors: [
    mirror('m1', -35.2, 24.2, 0, ['east', 'north', 'south']), mirror('m2', -26.4, 24.2, 0, ['east', 'up']), mirror('m3', -26.4, 24.2, TOP, ['south', 'east', 'north']), mirror('m4', 33, 24.2, 0, ['east', 'south', 'north']),
    mirror('m5', 0, 24.2, 0, ['east', 'north']), mirror('m6', 0, 41.8, 0, ['east', 'north', 'west']), mirror('m7', 0, 63.8, 0, ['north', 'east', 'south', 'west', 'up']),
  ],
  cranks: [{ mirror: 'm7', x: -13, v: 63.8, y: UP }, { mirror: 'm5', x: 0, v: 25.6, y: TOP }, { mirror: 'm3', x: -27.8, v: 7, y: NEST }],   // a second place to turn one from; that of m5 is on the bridge over it, or somebody whose friend is lost beyond the ravine could never get the light back; that of m3 is in the nest, or both could ride up there and never come down: hot air lets nobody sink
  receivers: [
    plate('r1', 'steam', -35.2, 33, 0, { gate: 'steam-1' }), plate('r2', 'steam', 46.2, 24.2, 0, { gate: 'steam-2' }), plate('r3', 'steam', -15.4, 41.8, 0, { gate: 'steam-3' }),
    plate('f1', 'flue', -35.2, 8.8, 0), plate('f2', 'flue', 33, 31.9, 0), plate('f3', 'flue', 9.9, 41.8, 0), plate('f4', 'flue', -26.4, 13.2, TOP),
    plate('s1', 'solder', -15.7, 24.2, TOP, { gate: 'leaf' }), plate('s2', 'solder', 33, 13.2, 0, { gate: 'seal-2' }), plate('s3', 'solder', 0, 50.6, 0, { gate: 'seal-3' }), plate('s4', 'solder', -26.4, 45.1, TOP, { gate: 'seal-4' }),
    plate('core', 'core', 0, 63.8, 9.6 - LINE),
  ],
  flues: [
    flue('one', 'f1', [-39.45, 2.35, -34.25, 8.65], 0, TOP), flue('two', 'f2', [30.95, 32.05, 35.05, 35.05], BASE, TOP, { flap: 'flap-2' }), flue('three', 'f3', [10.05, 38.65, 14.15, 42.75], 0, UP), flue('nest', 'f4', [-28.45, 8.95, -24.35, 13.05], TOP, NEST),
  ],
  /* the gates of the steam open by hand from the side where somebody could be shut in: where the valve is */
  valves: { 'steam-1': { x: -38.9, v: 7.4, y: 0 }, 'steam-2': { x: 42.5, v: 21.2, y: 0 }, 'steam-3': { x: -16.2, v: 47, y: 0 } },
  /* opened by hand from one side, and open for good: where one stands to do it */
  bolts: { 'bolt-yard': { x: 7.7, v: 16.5, y: 0 }, 'bolt-west': { x: -23, v: 9.9, y: 0 }, 'bolt-roof': { x: -36.8, v: 14.4, y: TOP }, 'bolt-fins': { x: -16.4, v: 35.2, y: UP }, 'bolt-hall': { x: -14.4, v: 56.1, y: UP } },
  port: { gate: 'port', x: 20.8, v: 27.4, y: 0 },   // the lever of the shield before the glass
  keeper: KEEPER, leaf: { floor: 'leaf', gate: 'leaf' },   // the floor of the bridge that is only there when its leaf has come down (kind of the box; id of the gate that stands there before)
  /* lines of sight that are long on purpose: through the openings the light goes through, and along the bridge */
  long: { through: ['sun', 'west-port', 'port', 'salt-port', 'seal-3', 'bridge-east'], areas: [['ridge-bridge', 'ridge-bridge'], ['ridge-bridge', 'ridge-roofs']] },
  /* the main way, as somebody walks it who knows it: [x, v, y], 'up': the air carries */
  way: [[0, 3, 0], [-3, 3.9, 0], [-12, 4, BASE], [-14.6, 11.4, BASE], [-23, 11.5, BASE], [-31, 11.5, 0], [-35.2, 16, 0], [-36.6, 22.6, 0], [-43, 17.6, 0], [-41, 5.5, 0], [-37, 5.5, 0], [-37, 9.6, TOP, 'up'], [-31, 14, TOP], [-28, 23, TOP], [-18, 24.4, TOP], [2, 25, TOP], [22, 24.2, TOP], [28.6, 32.4, TOP], [44.8, 32, TOP], [44.8, 23.2, UP], [39, 11.8, UP], [25.3, 13.4, UP], [25.3, 21, 0], [32, 23, 0], [33, 14.6, 0], [35.8, 12, 0], [35.6, 10, 0], [27, 10, BASE],
    [25.3, 15.4, BASE], [28.6, 22, BASE], [20.9, 19.8, BASE], [3.2, 16.4, BASE], [3.2, 23.4, 0], [1.2, 23.4, 0], [3.3, 28, 0], [9.9, 33.8, 0], [9.6, 35.4, 0], [-8, 41.6, 0], [-10, 41.6, 0], [-10, 34.2, UP], [16, 34.2, UP], [15.4, 44, UP], [8, 44, UP], [.2, 44, 0], [-.8, 42.6, 0], [8, 44, UP], [16.6, 44, UP], [0, 34.2, UP], [-10, 34.2, UP], [-9.6, 42, 0], [0, 48.4, 0], [0, 57, 0], [0, 75, 0]],
};
const MIRRORS = RIDGE_WORKS.mirrors.filter(q => q.y < TOP).map(({ x, v, y }) => ['mirror', x - .4, v - .4, x + .4, v + .4, .85, y]);   // the pedestal is solid; the glass on it is not, a line of light has to end in its middle. m3 hangs in a frame over the shaft
const LEAF = [-15.4, 22, -6.6, 26.4];

const pillars = (list, y, top, w = .4) => list.map(([x, v]) => ['column', x - w / 2, v - w / 2, x + w / 2, v + w / 2, top - y, y]);
const THINGS = [...AREAS.flatMap(a => a.cover.map(([t]) => t)), ...MIRRORS, ['leaf', ...LEAF, SLAB, TOP - SLAB],
  ...pillars([[-42.7, 9], [-42.7, 13.4], [-37.4, 13.4], [-28.4, 13.4], [-42.7, 20.7], [-37.6, 20.7], [-29.9, 20.7], [-42.7, 28.8], [-37.4, 28.8], [-30.8, 28.8]], 0, LOW), ...pillars([[-16, 22.4], [-16, 26], [-6, 22.4], [-6, 26], [9, 22.4], [9, 26], [18.6, 22.4], [18.6, 26]], BASE, TOP - SLAB, .8),
  ...pillars([[26.2, 21.8], [26.2, 29.5], [40.5, 29.9]], 0, TOP - SLAB), ...pillars([[40.9, 14.1], [40.9, 24.9], [28.4, 14.1]], 0, LOW), ...pillars([[-11.2, 38.3], [-6.8, 35], [6, 35], [14.1, 35], [14.1, 45.2]], 0, LOW), ...pillars([[-18.5, 44], [-18.5, 50.6], [-18.5, 57]], 0, LOW),
  ...pillars([[-10.5, 61], [-10.5, 68.4], [10.5, 61], [10.5, 66.4]], 0, HALL - SLAB, .8), ['crucible', -2.2, 61.6, 2.2, 66, HALL - SLAB - 9.6, 9.6], ...KEEPER.vats.map(({ x, v }) => ['post', x - .25, v - .25, x + .25, v + .25, 1.1]),
  ...pillars([[-12.3, 57.2], [12.3, 57.2], [-12.3, 64.9], [12.3, 64.9]], 0, LOW)];
const LAMPS = [
  [-7.6, 3.85, 3.3, 'cage', WARM, 45, 9],
  [-14.6, 8, -.55, 'tube', WARM, 51, 9], [-14, 3.8, -.55, 'cage', WARM, 27, 7], [-21.4, 8, -.55, 'cage', WARM, 27, 7], [0, -2.2, 2.95, 'tube', PALE, 21, 8],
  [-30, 8, 5.8, 'bell', WARM, 225, 13], [-24.2, 16.2, 2.9, 'cage', WARM, 45, 7], [-35.2, 16.2, 2.9, 'cage', WARM, 45, 7], [-40, 11, 2.9, 'tube', PALE, 45, 9], [-40, 6, 5.8, 'bell', WARM, 135, 10], [-31, 15.9, 5.7, 'tube', WARM, 60, 9], [-41.6, 13, 5.7, 'cage', WARM, 45, 8], [-16.5, 9.9, 3.6, 'tube', PALE, 51, 8], [-34, 23, 5.8, 'bell', COLD, 255, 14], [-25, 28, 5.8, 'bell', COLD, 130, 12], [-36, 30.6, 2.9, 'tube', PALE, 45, 8],
  [28, 20, 9.4, 'bell', PALE, 300, 15], [38, 26, 9.4, 'bell', PALE, 300, 15], [33, 11, 2.9, 'tube', PALE, 36, 7], [24, 32, 9.6, 'tube', COLD, 90, 9], [38.6, 33, 9.6, 'tube', COLD, 75, 9], [43.6, 18.4, 2.9, 'tube', COLD, 36, 7], [26, 31.4, 2.9, 'cage', PALE, 36, 8], [43.4, 12, 2.9, 'cage', PALE, 36, 8],
  [28.4, 22, -.55, 'tube', COLD, 60, 9], [26, 11.4, -.55, 'tube', COLD, 51, 8], [42.4, 13, -.55, 'tube', COLD, 51, 8], [42.8, 27.4, -.55, 'cage', WARM, 27, 7], [24.8, 32.4, -.55, 'cage', COLD, 27, 7], [36.4, 31, -.55, 'cage', COLD, 27, 7],
  [-9, 44, 5.9, 'bell', PALE, 140, 14], [9.6, 47.4, 5.9, 'bell', PALE, 160, 13], [5, 36.4, 5.9, 'bell', PALE, 140, 12], [17, 41, 5.9, 'tube', WARM, 90, 9], [-26.4, 47.2, 3.2, 'cage', WARM, 27, 7], [-18.4, 36, 2.9, 'cage', WARM, 30, 7],
  [-12.6, 54.6, 2.9, 'cage', WARM, 36, 8], [12.6, 72.6, 2.9, 'cage', WARM, 36, 8], [13.6, 55.6, 2.9, 'cage', WARM, 27, 7], [-8.6, 58, 10.6, 'bell', WARM, 345, 16], [8.6, 70, 10.6, 'bell', WARM, 345, 16], [8.6, 58, 10.6, 'bell', PALE, 285, 14], [-8.6, 70, 10.6, 'bell', PALE, 285, 14],
];
/* crates, [x, v, y, the side they open to]. The better a thing, the more it is seen where it lies */
const CHESTS = [
  [10, 1.2, 0, 'w'], [-28.6, 3.2, 0, 'n'], [-16, 2.7, BASE, 'n'], [-45.4, 32.3, UP, 's'], [-45.4, 15.4, UP, 'e'], [-45.4, 32.2, TOP, 's'], [-26.4, 5.2, NEST, 'n'], [20.6, 34.4, 0, 'e'], [45.4, 34.4, 0, 'w'], [45.5, 9.7, UP, 'w'], [20.6, 34.4, TOP, 'e'], [45.4, 34.4, TOP, 'w'],
  [45.4, 32.2, BASE, 's'], [22.8, 34.4, BASE, 'e'], [45.4, 9.6, BASE, 'w'], [45.4, 16, 0, 'w'], [44, 15, 0, 'n'], [-21.2, 16.6, BASE, 'e'], [18.8, 28.8, BASE, 's'], [19, 49.8, 0, 's'], [-14.6, 49.8, 0, 'e'], [5.8, 45.4, BASE, 's'], [19, 49.8, UP, 's'], [-27.8, 47.3, 0, 'e'], [-26.4, 48.7, 0, 's'], [-30, 58.6, 0, 'e'], [-16.2, 34, 0, 'w'], [-14.6, 76.2, 0, 's'], [14.6, 52, 0, 'w'], [14.6, 76.2, UP, 'w'],
];
const SHELVES = [
  [-9.6, 14, 0], [9.6, 13.4, 0], [3, 1.4, 0], [-12, 4, BASE], [-13, 12, BASE], [-18, 12, BASE], [-25, 16.4, 0], [-23, 3.2, 0], [-41, 3, 0], [-40, 16.6, 0], [-32.8, 3, 0], [-24, 15, UP], [-40, 15.2, UP], [-23, 32, 0], [-45, 19, 0], [-40, 32, 0], [-33, 19, UP], [-40, 32, UP], [-23, 6, TOP], [-41, 3.6, TOP], [-37, 31.6, TOP], [-23.2, 15, TOP], [-30.4, 7, TOP],
  [-20.8, 25.4, TOP], [5, 22.8, TOP], [19, 25.5, TOP], [21, 21, 0], [30, 34, 0], [38, 34, 0], [45, 30.6, 0], [38.8, 12, 0], [27.4, 10, 0], [34, 10, UP], [45, 15.6, UP], [21, 27.6, TOP], [37, 34.4, TOP], [23, 26.6, BASE], [34.4, 17.4, BASE], [37, 13.4, BASE], [45, 21.2, BASE], [36.6, 34, BASE], [40.4, 25, BASE],
  [-21, 28.6, BASE], [-12.4, 17, BASE], [1, 28.6, BASE], [18.8, 16.6, BASE], [6, 18.6, BASE], [10.6, 28.6, BASE], [-8, 32.2, 0], [18.6, 32, 0], [-14.4, 34, 0], [18.8, 34, 0], [3, 47.6, 0], [18.8, 42, 0], [-3.4, 38.2, BASE], [-14.4, 36, UP], [18.8, 34, UP],
  [-29.8, 38.4, 0], [-24, 58.6, 0], [-16.4, 58.4, 0], [-29.8, 50.6, 0], [-16.2, 54, UP], [-17, 34, UP], [-14.4, 60, 0], [14.4, 70, 0], [-14.4, 51.6, UP], [14.4, 62, UP], [3, 74.6, 0],
];
const STARTS = [[0, -2.2, 0], [0, 2.4, 0], [9.6, 11.6, 0], [-14, 6.4, BASE], [-22.9, 3.2, 0], [-45, 13, 0], [-23, 32, 0], [-45.4, 31.4, 0], [-45, 3.4, TOP], [-23, 31.8, TOP], [-20.8, 25.4, TOP], [21, 28.6, TOP], [45, 10.4, 0], [21, 9.8, 0], [21, 30, 0], [23, 13.4, BASE], [36.6, 30.6, BASE], [40.4, 32, BASE], [18.8, 19.8, BASE], [-21, 30.6, BASE], [-3.4, 16.6, BASE], [18.8, 30.4, 0], [-7.6, 30.4, 0], [-14.4, 35, 0], [18.8, 36.8, 0], [18.8, 48, UP], [-29.8, 44.6, 0], [-20.8, 34.4, 0], [-14.4, 52, 0], [14.4, 53.4, 0], [-14.4, 74.6, UP], [13.4, 76, UP]];

export const RIDGE = {
  id: 'ridge', name: 'Hallam Ridge', text: 'A long level made for two, played through once, one to two hours', goal: '', big: true, pack: true, bare: true, ridgeWorks: RIDGE_WORKS,
  zones: ZONES, holes: HOLES, unsigned: ['west-in', ...HOLES.filter(h => h[4] === h[5]).map(h => h[0])], signs: [['v', 13.2, -1, 35.3, 2.45, 1.9, 'ridge-cellar'], ['x', -11, 1, 3.85, 1.75, 2.6, 'ridge-boiler']],   // the stair in the first yard is the way there, the door beside it is not
  links: [['ridge-gate', 'ridge-pipes'], ['ridge-pipes', 'ridge-boiler'], ['ridge-boiler', 'ridge-roofs'], ['ridge-receiver', 'ridge-roofs'], ['ridge-roofs', 'ridge-bridge'], ['ridge-gallery', 'ridge-cellar'], ['ridge-cellar', 'ridge-cut']], optional: [], shut: 0, walls: WALLS,
  moving: [{ id: 'leaf', kind: 'leaf-up', at: [LEAF[0] - .25, LEAF[1] + .1, LEAF[0], LEAF[3] - .1, TOP, TOP + 8.8] }, { id: 'flap-2', kind: 'flap', at: [30.95, 32.05, 35.05, 35.05, TOP - .12, TOP] }],
  roofs: [[-22, 7.7, -11, 12.1, 4.4], [-3.3, -4.4, 3.3, 0, UP], [-44, 15.4, -35.2, 17.6, HUT], [19.8, 8.8, 46.2, 35.2, ROOF], [-15.4, 33, 19.8, 50.6, TOP], [-28.6, 45.1, -24.2, 49.5, ROOF], [-15.4, 50.6, 15.4, 77, HALL]], ground: GROUND, dug: DUG, open: OPEN, air: [-46.2, 0, 46.2, 81.4],
  decks: DECKS, gaps: GAPS.filter(g => g[4] > 0), stairs: STAIRS, rails: RAILS, panes: PANES, things: THINGS, loose: [], chests: CHESTS, shelves: SHELVES, checkpoints: STARTS,
  start: { x: 0, y: 0, z: 2.8 }, yard: { x: 0, y: 0, z: -79.6 }, floors: [BASE, 0, UP, TOP], layered: true, high: ROOF, bounds: { x0: -46.6, x1: 47.7, z0: -81.8, z1: 4.8 }, loud: [], crew: { zone: 'ridge-salt', at: [-1, 1, 0], watch: { x: 0, y: 0, z: -40 } },
  lamps: LAMPS, sky: [[30.6, 15.6, 34, 23], [36, 15.6, 39.4, 23], [-5, 38.5, 2, 44], [-13.2, 58, -11.4, 70]], bars: { x: 1, z: 2 }, light: { sun: unit([-.62, .52, .40]), sunny: [2.75, 2.15, 1.42], sky: [.42, .62, .94], fog: .0016, fill: [.040, .050, .066] },
};
