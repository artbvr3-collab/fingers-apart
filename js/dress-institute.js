/* How the Skarn Institute looks: white panels and concrete with one stripe of colour per area, glass, cold machines, snow where the
   roof is broken. plant.js draws with it. Cover is drawn exactly as high as it is solid. */
import { box, quad, hex, C } from './shapes.js';
import { pipe, disc, belt, luck } from './house.js';
import { MADE, HANG, BODY, METAL, drum, stripes } from './gear.js';

const UP = 3.4, PEAK = 6.8, BASE = -3.4, TOP = 6.8, HIGH = 9.9;
const white = hex('#e3e8e9'), pale = hex('#c3ccd0'), slate = hex('#6f7d85'), dark = hex('#1f262c'), iron = hex('#48535b'), orange = hex('#dd7328'), teal = hex('#2c8f96'), blue = hex('#2f62a8'), leaf = hex('#3f8a45'), young = hex('#7fae4c'), soil = hex('#3a2c22'), hose = hex('#c9992c'), ice = hex('#bfe4f2');
const snow = hex('#e9f1f7'), E = 21;   // enamel, a material of glsl.js
const GLOW = { cyan: [.35, 2.6, 2.5], ice: [.5, 1.7, 3], grow: [2.7, .5, 2.2], amber: [2.4, 1.1, .2], mint: [.3, 2, 1], blue: [.3, .8, 2.6] };
/* what an area is made of: wall and floor, [colour, material] */
const LOOK = {
  arrivals: { wall: [hex('#cdd4d5'), 7], floor: [hex('#7e8b91'), 9] }, clean: { wall: [hex('#e0e6e7'), 7], floor: [hex('#a9b7bc'), 9] }, green: { wall: [hex('#b9c4bd'), 7], floor: [hex('#6a7871'), 6] },
  servers: { wall: [hex('#7b8a94'), 7], floor: [hex('#55626b'), 9] }, ring: { wall: [hex('#a4adb1'), 5], floor: [hex('#7d878c'), 6] }, gallery: { wall: [hex('#cbd3d6'), 7], floor: [hex('#6f7c84'), 9] },
  drill: { wall: [hex('#838d92'), 5], floor: [hex('#646e73'), 6] }, archive: { wall: [hex('#b3c8d2'), 7], floor: [hex('#7f929c'), 9] }, chamber: { wall: [hex('#9caab0'), 7], floor: [hex('#56636a'), 9] }, deck: { wall: [hex('#bcc7cd'), 7], floor: [hex('#5f6c75'), 9] },
}, PLAIN = { wall: [hex('#b4bfc4'), 7], floor: [hex('#66727a'), 16] }, OUT = { floor: [snow, 19] };

const lights = (o, x0, y, z0, x1, z1, n, k, h = .05) => { const long = x1 - x0 > z1 - z0; for (let i = 0; i < n; i++) { const s = (i + .2) / n, e = (i + .8) / n; long ? box(o, x0 + (x1 - x0) * s, y, z0, x0 + (x1 - x0) * e, y + h, z1, k, 2) : box(o, x0, y, z0 + (z1 - z0) * s, x1, y + h, z0 + (z1 - z0) * e, k, 2); } };
/* legs or a plinth, a body, a top: what most furniture is */
const body = (o, b, col, top = dark, m = E) => { box(o, b.x0 + .06, 0, b.z0 + .06, b.x1 - .06, .1, b.z1 - .06, dark, E); box(o, b.x0 + .02, .1, b.z0 + .02, b.x1 - .02, b.y1 - .05, b.z1 - .02, col, m); box(o, b.x0, b.y1 - .05, b.z0, b.x1, b.y1, b.z1, top, E); };
const LID = .004;   // how far the body of a thing ends under its lid or rim: two faces in one plane fight for every pixel (tests/faces.test.mjs)
const cells = (b, size) => { const long = b.x1 - b.x0 > b.z1 - b.z0, l = long ? b.x1 - b.x0 : b.z1 - b.z0, n = Math.max(1, Math.round(l / size)); return Array.from({ length: n }, (_, i) => long ? { ...b, x0: b.x0 + l * i / n, x1: b.x0 + l * (i + 1) / n, i, long } : { ...b, z0: b.z0 + l * i / n, z1: b.z0 + l * (i + 1) / n, i, long }); };
/* a plate on both long sides: from the left and the right share, bottom and top, how far it stands out */
const faces = (o, c, a, e, y0, y1, out, col, m) => { if (c.long) { const w = c.x1 - c.x0; for (const [p, q] of [[c.z0 - out, c.z0 + .03], [c.z1 - .03, c.z1 + out]]) box(o, c.x0 + w * a, y0, p, c.x0 + w * e, y1, q, col, m); } else { const w = c.z1 - c.z0; for (const [p, q] of [[c.x0 - out, c.x0 + .03], [c.x1 - .03, c.x1 + out]]) box(o, p, y0, c.z0 + w * a, q, y1, c.z0 + w * e, col, m); } };

/* a leaf that rises from a point, bends outwards and ends in a tip: direction, height, how far out */
const leafs = (o, x, y, z, a, h, r, col) => { const c = Math.cos(a), s = Math.sin(a), w = .045, n = [c * .5, .8, s * .5], at = (k, d, u) => [x + c * k * r - s * d, y + u * h, z + s * k * r + c * d]; quad(o, at(.05, -w * .4, 0), at(.05, w * .4, 0), at(.6, w, .7), at(.6, -w, .7), n, col, 0); quad(o, at(.6, -w, .7), at(.6, w, .7), at(1.5, .004, .97), at(1.5, -.004, .97), n, col, 0); };

const OWN = {
  rig(o, b) {   // the drill: a lattice tower around the string of pipes, through all levels
    const { x0, x1, z0, z1, y1: h } = b, x = (x0 + x1) / 2, z = (z0 + z1) / 2, S = 7, col = hex('#c96a24');
    box(o, x0, 0, z0, x1, 1.1, z1, slate, 8); stripes(o, x0 - .01, .95, z0 - .01, x1 + .01, z1 + .01, .16); box(o, x0 + .22, 1.1, z0 + .22, x1 - .22, h, z1 - .22, hex('#39444c'), 11); pipe(o, [x, 1, z], [x, h, z], .3, C.steel, 8, 12);
    for (const a of [x0 + .1, x1 - .1]) for (const c of [z0 + .1, z1 - .1]) box(o, a - .09, 1.1, c - .09, a + .09, h, c + .09, col, 8);
    for (let i = 0; i < S; i++) { const ya = 1.1 + (h - 1.1) * i / S, yb = 1.1 + (h - 1.1) * (i + 1) / S; belt(o, { x0: x0 + .04, x1: x1 - .04, z0: z0 + .04, z1: z1 - .04 }, ya, ya + .12, col, 8, 0); for (const c of [z0 + .08, z1 - .08]) pipe(o, [i % 2 ? x0 + .1 : x1 - .1, ya, c], [i % 2 ? x1 - .1 : x0 + .1, yb, c], .045, col, 8, 5); for (const c of [x0 + .08, x1 - .08]) pipe(o, [c, ya, i % 2 ? z0 + .1 : z1 - .1], [c, yb, i % 2 ? z1 - .1 : z0 + .1], .045, col, 8, 5); }
    for (const y of [4.6, 8, 11.4]) for (const [p, q, r, s] of [[x0 - .02, z - .25, x0, z + .25], [x1, z - .25, x1 + .02, z + .25], [x - .25, z0 - .02, x + .25, z0], [x - .25, z1, x + .25, z1 + .02]]) box(o, p, y, q, r, y + .12, s, GLOW.amber, 2);
  },
  desk(o, b) { body(o, b, white, slate, 7); for (const c of cells(b, 1)) { faces(o, c, .08, .92, .25, .8, .012, pale, 7); faces(o, c, .1, .9, .92, .97, .02, luck(c, c.i) < .5 ? GLOW.ice : GLOW.mint, 2); } },
  bench(o, b) { body(o, b, slate, dark); for (const c of cells(b, .7)) { faces(o, c, .06, .94, .2, .95, .03, orange, E); } },
  sofa(o, b) { body(o, b, hex('#3c4a63'), hex('#2a3446'), 0); for (const c of cells(b, .8)) { faces(o, c, .04, .96, .16, .55, .03, hex('#55678a'), 0); faces(o, c, .04, .96, .6, 1.12, .02, hex('#4a5a7a'), 0); } },
  case(o, b) { const c0 = luck(b), col = c0 < .4 ? white : c0 < .7 ? orange : c0 < .85 ? teal : hose; body(o, b, col, dark); for (const c of cells(b, .7)) { faces(o, c, .05, .12, .1, 1.13, .025, dark, E); faces(o, c, .88, .95, .1, 1.13, .025, dark, E); faces(o, c, .38, .62, .72, .8, .035, C.steel, E); } belt(o, b, .5, .55, dark, E, .012); },
  drum(o, b) { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, r = (b.x1 - b.x0) / 4 + .02, col = luck(b) < .5 ? blue : orange; for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = x + i * r * .98, q = z + k * r * .98; pipe(o, [p, .05, q], [p, b.y1, q], r - .02, col, 8, 14); disc(o, p, b.y1, q, r - .02, col.map(v => v * .7)); for (const y of [.4, .8]) pipe(o, [p, y, q], [p, y + .04, q], r, dark, 8, 14); } box(o, b.x0, 0, b.z0, b.x1, .06, b.z1, dark, 8); },
  rack(o, b) { box(o, b.x0 + .03, 0, b.z0, b.x1 - .03, b.y1 - LID, b.z1, dark, E); for (const c of cells(b, .85)) faces(o, c, .06, .94, .12, b.y1 - .1, .005, hex('#1d2226'), 14); belt(o, b, b.y1 - .06, b.y1, iron, E, .01); },
  lockers(o, b) { box(o, b.x0, 0, b.z0, b.x1, b.y1 - LID, b.z1, white, 7); belt(o, b, 0, .12, dark, E, .01); belt(o, b, b.y1 - .08, b.y1, slate, E, .015); for (const c of cells(b, .55)) { faces(o, c, .06, .94, .16, 2.06, .018, luck(c, c.i) < .22 ? orange : pale, E); faces(o, c, .3, .7, 1.7, 1.86, .026, dark, E); faces(o, c, .8, .86, .95, 1.2, .04, dark, E); } },
  cabinet(o, b) { box(o, b.x0, 0, b.z0, b.x1, b.y1, b.z1, slate, E); belt(o, b, 0, .12, dark, E, .01); for (const c of cells(b, .9)) { faces(o, c, .06, .94, .16, 1.0, .015, white, E); faces(o, c, .06, .94, 1.08, b.y1 - .1, .015, [.05, .08, .095], 9); faces(o, c, .1, .9, b.y1 - .16, b.y1 - .12, .03, luck(c, c.i) < .5 ? GLOW.ice : [.2, .24, .26], 2); for (const y of [1.4, 1.75]) faces(o, c, .1, .9, y, y + .02, .02, C.steel, E); } },
  labbench(o, b) { body(o, b, white, slate, 7); for (const c of cells(b, .8)) { faces(o, c, .06, .94, .18, .5, .015, pale, E); faces(o, c, .06, .94, .54, .86, .015, pale, E); faces(o, c, .4, .6, .74, .77, .04, dark, E); faces(o, c, .4, .6, .38, .41, .04, dark, E); } belt(o, b, 1, 1.08, teal, E, .012); },
  airlock(o, b) { const { x0, x1, z0, z1, y1: h } = b; box(o, x0, 0, z0, x1, h - LID, z1, white, 7); for (const [p, q] of [[x0 - .02, x0], [x1, x1 + .02]]) { box(o, p, .1, z0 + .2, q, 2.1, z1 - .2, [.06, .10, .12], 9); box(o, p, 2.16, z0 + .3, q, 2.22, z1 - .3, GLOW.cyan, 2); } stripes(o, x0 - .015, 0, z0 - .015, x1 + .015, z1 + .015, .12); belt(o, b, h - .12, h, teal, E, .02); },
  winch(o, b) { const { x0, x1, z0, z1, y1: h } = b, z = (z0 + z1) / 2; box(o, x0, 0, z0, x1, .5, z1, slate, 8); drum(o, 'x', (x0 + x1) / 2, 1.2, z, (z1 - z0) / 2, x1 - x0 - .3, orange, 8, 18); drum(o, 'x', (x0 + x1) / 2, 1.2, z, (z1 - z0) / 2 - .08, x1 - x0 - .26, C.steel, 8, 14); for (const x of [x0, x1 - .12]) box(o, x, .5, z0 + .05, x + .12, h - .3, z1 - .05, dark, 8); box(o, x0, h - .3, z0 + .05, x1, h, z1 - .05, hose, 8); },
  planter(o, b) {   // a trough; the leaves stay under the height of the cover
    const { x0, x1, z0, z1, y1: h } = b; box(o, x0, 0, z0, x1, .72, z1, white, 7); belt(o, b, 0, .08, dark, E, .01); belt(o, b, .62, .72, leaf, E, .015); box(o, x0 + .05, .72, z0 + .05, x1 - .05, .78, z1 - .05, soil); const nx = Math.round((x1 - x0) / .3), nz = Math.round((z1 - z0) / .3);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const q = luck(b, i * 17 + k), x = x0 + (i + .5) * (x1 - x0) / nx, z = z0 + (k + .5) * (z1 - z0) / nz, t = h - .02 - q * .12, col = q < .6 ? leaf : young; for (let j = 0; j < 6; j++) leafs(o, x, .78, z, q * 6 + j * 1.05, t - .78 - (j % 3) * .07, .10 + (j % 2) * .06, col.map(v => v * (.75 + (j % 3) * .2))); }
  },
  growrack(o, b) {   // shelves of seedlings under magenta tubes
    const { x0, x1, z0, z1, y1: h } = b; for (const x of [x0, x1 - .06]) for (const z of [z0, (z0 + z1) / 2 - .03, z1 - .06]) box(o, x, 0, z, x + .06, h, z + .06, white, E); box(o, x0 + .2, 0, z0 + .06, x1 - .2, h - .06, z1 - .06, [.10, .10, .11], E); box(o, x0, h - .06, z0, x1, h, z1, white, E);
    for (const y of [.12, .82, 1.5]) { box(o, x0 + .01, y, z0 + .02, x1 - .01, y + .12, z1 - .02, white, E); for (const x of [x0 + .11, x1 - .11]) { box(o, x - .015, y + .55, z0 + .1, x + .015, y + .58, z1 - .1, GLOW.grow, 2); const n = Math.round((z1 - z0) / .22); for (let i = 0; i < n; i++) { const q = luck(b, i + y * 99 + x), z = z0 + (i + .5) * (z1 - z0) / n, a = q * 9; leafs(o, x, y + .12, z, a, .17 + q * .1, .07, q < .5 ? leaf : young); leafs(o, x, y + .12, z, a + 2.5, .13 + q * .1, .07, leaf); } } }
  },
  mud(o, b) { const { x0, x1, z0, z1, y1: h } = b; box(o, x0, 0, z0, x1, h - .04, z1, hex('#7b4a24'), 8); belt(o, b, h - .14, h, dark, 8, .02); box(o, x0 + .1, h - .06, z0 + .1, x1 - .1, h - .02, z1 - .1, hex('#5c6a70'), 9); for (const c of cells(b, .7)) faces(o, c, .1, .18, .1, h - .16, .03, dark, 8); },
  generator(o, b) { const { x0, x1, z0, z1, y1: h } = b; box(o, x0, 0, z0, x1, h - .3, z1, hex('#b98a22'), 8); box(o, x0 + .1, h - .3, z0 + .1, x1 - .1, h, z1 - .1, dark, 8); belt(o, b, 0, .2, dark, 8, .015); for (const c of cells(b, .9)) { faces(o, c, .1, .9, .4, 1.5, .015, dark, 11); } for (const s of [x0 - .015, x1]) box(o, s, 1.58, z0 + .3, s + .015, 1.7, z0 + .8, GLOW.amber, 2); },
  pipestack(o, b) { const long = b.x1 - b.x0 > b.z1 - b.z0, r = .15, n = Math.floor((long ? b.z1 - b.z0 : b.x1 - b.x0) / (r * 2)), rows = Math.round(b.y1 / (r * 2)); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const y = r + j * r * 2, w = (long ? b.z0 : b.x0) + r + i * r * 2 + .02; long ? drum(o, 'x', (b.x0 + b.x1) / 2, y, w, r, b.x1 - b.x0, C.steel, 8, 10) : drum(o, 'z', w, y, (b.z0 + b.z1) / 2, r, b.z1 - b.z0, C.steel, 8, 10); } for (const q of [.12, .8]) long ? box(o, b.x0 + (b.x1 - b.x0) * q, 0, b.z0 - .02, b.x0 + (b.x1 - b.x0) * q + .1, b.y1, b.z1 + .02, orange, 8) : box(o, b.x0 - .02, 0, b.z0 + (b.z1 - b.z0) * q, b.x1 + .02, b.y1, b.z0 + (b.z1 - b.z0) * q + .1, orange, 8); },
  cores(o, b) {   // the archive: ends of ice cores behind frosted hatches
    const { x0, x1, z0, z1, y1: h } = b; box(o, x0, 0, z0, x1, h - LID, z1, hex('#8fa4af'), E); belt(o, b, 0, .14, dark, E, .01); belt(o, b, h - .1, h, white, E, .02 + LID); const rows = Math.round((h - .3) / .42);
    for (const c of cells(b, .42)) for (let j = 0; j < rows; j++) { const y = .2 + j * .42, q = luck(c, c.i * 7 + j); faces(o, c, .1, .9, y, Math.min(y + .36, h - .05), .02, q < .12 ? dark : q < .8 ? ice : white, q < .12 ? 8 : 9); faces(o, c, .4, .6, y + .15, y + .19, .035, dark, E); } for (const c of cells(b, 1.1)) faces(o, c, .05, .95, h - .16, h - .125, .035, GLOW.ice, 2);
  },
  icebox(o, b) { body(o, b, white, slate, 7); for (const c of cells(b, .9)) { faces(o, c, .1, .9, .2, .9, .02, hex('#9fc3d4'), E); faces(o, c, .15, .85, .96, 1.0, .03, GLOW.ice, 2); } },
  reactor(o, b) {   // the test chamber: a column of light behind struts
    const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, h = b.y1, R = (b.x1 - b.x0) / 2, r = R * .72; box(o, b.x0, 0, b.z0, b.x1, .9, b.z1, slate, E); stripes(o, b.x0 - .01, .74, b.z0 - .01, b.x1 + .01, b.z1 + .01, .16); box(o, b.x0, h - 1.1, b.z0, b.x1, h, b.z1, slate, E); pipe(o, [x, .9, z], [x, h - 1.1, z], r, hex('#35d5cf'), 13, 28);
    for (const y of [.9, 2.3, 3.7, 5.1]) { pipe(o, [x, y, z], [x, y + .22, z], r + .12, C.steel, E, 28); disc(o, x, y + .22, z, r + .12, C.steel); } for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.28319, c = Math.cos(a) * (r + .2), s = Math.sin(a) * (r + .2); pipe(o, [x + c, .9, z + s], [x + c, h - 1.1, z + s], .09, white, E, E); }
    for (const p of [b.x0 + .2, b.x1 - .2]) for (const q of [b.z0 + .2, b.z1 - .2]) box(o, p - .2, .9, q - .2, p + .2, h - 1.1, q + .2, white, 7);
  },
  capacitor(o, b) { const { x0, x1, z0, z1, y1: h } = b; box(o, x0, 0, z0, x1, .4, z1, dark, E); box(o, x0 + .1, .4, z0, x1 - .1, h, z1, slate, E); for (const c of cells(b, .8)) { const z = (c.z0 + c.z1) / 2; for (const x of [x0 + .12, x1 - .12]) { pipe(o, [x, .4, z], [x, h - .1, z], .24 > (x1 - x0) / 2 ? .2 : .24, white, E, 12); for (const y of [.8, 1.5, 2.1]) pipe(o, [x, y, z], [x, y + .06, z], .27, GLOW.cyan.map(v => v * .5), 2, 12); } } },
  scope(o, b) {   // the telescope, looking out through the roof
    const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, R = (b.x1 - b.x0) / 2, h = b.y1; box(o, b.x0, 0, b.z0, b.x1, .5, b.z1, slate, E); belt(o, b, .38, .5, hose, E, .01); pipe(o, [x, .5, z], [x, 1.1, z], R * .98, white, 7, 28); disc(o, x, 1.1, z, R * .98, pale); for (const s of [-1, 1]) box(o, x + s * 1.15 - .16, 1.1, z - .6, x + s * 1.15 + .16, h, z + .6, white, E); box(o, x - 1, 1.1, z - 1, x + 1, h - .3, z + 1, hex('#50606b'), E);
    drum(o, 'x', x, h - .5, z, .5, 2.5, slate, E, 18); pipe(o, [x, h - .7, z + .9], [x, h + .28, z - 1.1], .66, white, E, 22); pipe(o, [x, h + .2, z - .95], [x, h + .34, z - 1.24], .72, dark, E, 22);
  },
};

/* a pane: the glass itself goes into `q`, its frame into `o`; corners carry where they are on the pane and how high it is */
function glass(o, q, b) {
  const { x0, x1, y0, y1, z0, z1 } = b, long = x1 - x0 > z1 - z0, a = long ? x0 : z0, e = long ? x1 : z1, c = long ? (z0 + z1) / 2 : (x0 + x1) / 2, n = Math.max(1, Math.round((e - a) / 1.9)), put = (p, r, u, v, t) => long ? box(o, p, u, c - t, r, v, c + t, dark, E) : box(o, c - t, u, p, c + t, v, r, dark, E);
  const P = [[a, y0], [e, y0], [e, y1], [a, y1]].map(([p, y]) => long ? [p, y, c] : [c, y, p]), U = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const j of [0, 1, 2, 0, 2, 3]) q.push(...P[j], ...(long ? [0, 0, 1] : [1, 0, 0]), ...U[j], y1 - y0, 18);
  for (let i = 0; i <= n; i++) { const p = Math.min(e - .034, Math.max(a + .034, a + (e - a) * i / n)); put(p - .03, p + .03, y0, y1, .04); } put(a, e, y0, y0 + .07, .05); put(a, e, y1 - .07, y1, .05);
}
/* a railing: glass between posts, a rail of steel on top */
function rail(o, q, b) {
  const { x0, x1, y0, y1, z0, z1 } = b, long = x1 - x0 > z1 - z0, a = long ? x0 : z0, e = long ? x1 : z1, c = long ? (z0 + z1) / 2 : (x0 + x1) / 2, n = Math.max(1, Math.round((e - a) / 1.5)), pt = (p, y) => long ? [p, y, c] : [c, y, p], put = (p, r, u, v, t, col) => long ? box(o, p, u, c - t, r, v, c + t, col, E) : box(o, c - t, u, p, c + t, v, r, col, E);
  const P = [pt(a, y0 + .1), pt(e, y0 + .1), pt(e, y1 - .06), pt(a, y1 - .06)], U = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const j of [0, 1, 2, 0, 2, 3]) q.push(...P[j], ...(long ? [0, 0, 1] : [1, 0, 0]), ...U[j], .94, 18);
  for (let i = 0; i <= n; i++) { const p = Math.min(e - .025, Math.max(a + .025, a + (e - a) * i / n)); put(p - .022, p + .022, y0 + LID, y1 - .02, .03, iron); } put(a, e, y1 - .05, y1, .035, C.steel); put(a, e, y0 + LID, y0 + .1, .03, iron);
}
/* a drift of snow, a flat heap with a soft rim */
function drift(o, x, y, z, rx, rz, h, seed) {
  const N = 26, R = 5, at = (i, j) => { const a = i / N * 6.28319, w = 1 + .22 * Math.sin(a * 3 + seed) + .12 * Math.sin(a * 7 + seed * 2.3), k = j / R; return [x + Math.cos(a) * rx * w * k, y + .012 + h * (1 - k * k) * (.8 + .2 * Math.sin(a * 2 + seed + k * 4)) * (j < R ? 1 : 0), z + Math.sin(a) * rz * w * k]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const p = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], m = (i + .5) / N * 6.28319, s = h / Math.max(rx, rz) * 2 * (j + .5) / R; quad(o, ...p, [Math.cos(m) * s, 1, Math.sin(m) * s], snow, 19); }
}
/* { at(x, z): the list of corners of that square } */
function extras({ at, level }) {
  const line = (r, col, ...pts) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]].map(([x, v, y]) => [x, y, -v]); pipe(at((a[0] + b[0]) / 2, (a[2] + b[2]) / 2), a, b, r, col, E, 10); } };
  const slab = (x0, v0, x1, v1, y0, y1, col, m = E) => box(at((x0 + x1) / 2, -(v0 + v1) / 2), x0, y0, -v1, x1, y1, -v0, col, m);
  /* beams under the roofs: white, flat, close together */
  const beams = (x0, x1, list, y) => { for (const v of list) { slab(x0, v - .1, x1, v + .1, y - .42, y - .3, pale); slab(x0, v - .03, x1, v + .03, y - .3, y, slate); } };
  beams(-8.65, 8.65, [2.2, 4.4, 6.6, 8.8], TOP); beams(-21.85, -8.95, [2.2, 5.5, 12.1, 14.3, 17.6], TOP); beams(-21.85, -8.95, [22, 25.3, 28.6, 31.9], TOP); beams(8.95, 21.85, [11, 14.3, 17.6, 20.9, 25.3, 28.6, 31.9], TOP); beams(-8.65, 8.65, [12.6, 15.4, 18.7, 29.7, 32.4], HIGH); beams(-13.05, 13.05, [36.3, 43, 45], HIGH);
  /* ducts and pipes */
  line(.24, white, [-21.4, .4, 6.05], [-21.4, 19.6, 6.05]); line(.2, C.steel, [-8.4, .4, 6.1], [-8.4, 8.1, 6.1]); line(.26, white, [-21.3, 20.2, 6], [-21.3, 33.8, 6]); line(.1, blue, [-9.3, 20.2, 6.2], [-9.3, 33.8, 6.2]); line(.1, blue, [-9.3, 20.2, 5.95], [-9.3, 33.8, 5.95]);
  line(.3, white, [21.3, 9.2, 5.9], [21.3, 33.8, 5.9]); line(.12, teal, [21.55, 9.2, 5.4], [21.55, 33.8, 5.4]); line(.14, white, [-12.7, 34.5, 5.9], [-12.7, 45.9, 5.9]); line(.14, orange, [12.7, 34.5, 5.9], [12.7, 45.9, 5.9]); line(.3, slate, [-12.9, 45.7, 5.8], [12.9, 45.7, 5.8]);
  line(.12, hose, [-17.3, 29.9, -.5], [-8.9, 29.9, -.5]); line(.09, iron, [-17.3, 29.65, -.45], [-8.9, 29.65, -.45]); line(.12, teal, [8.9, 14.6, -.5], [15.2, 14.6, -.5]); line(.1, hose, [-4.25, 33.1, -.5], [-4.25, 36.2, -.5]);
  for (const s of [-1, 1]) { line(.15, s < 0 ? orange : teal, [s * 8.45, 12.4, -.6], [s * 8.45, 32.8, -.6]); line(.08, C.steel, [s * 8.5, 12.4, -.95], [s * 8.5, 32.8, -.95]); }
  /* the edge of the shaft: a white band with a line of light on every level, which shows how deep it is; it stands 12 mm out from the side of the floor */
  for (const y of [0, UP, PEAK]) for (const [x0, v0, x1, v1] of [[-5.56, 14.3, -5.488, 30.8], [5.488, 14.3, 5.56, 30.8], [-5.5, 14.24, 5.5, 14.312], [-5.5, 30.788, 5.5, 30.86]]) slab(x0, v0, x1, v1, y - .42, y - .02, white, E);
  for (const y of [UP, PEAK]) for (const [x0, v0, x1, v1] of [[-5.62, 14.6, -5.58, 30.5], [5.58, 14.6, 5.62, 30.5]]) slab(x0, v0, x1, v1, y - .30, y - .26, y === UP ? [.55, .85, 1.2] : [.4, .62, .95], 2);
  /* snow that came in: under the broken skylight on every level that catches it, in the greenhouse, on the terrace */
  const heap = (x, v, y, rx, rv, h, s) => drift(at(x, -v), x, y, -v, rx, rv, h, s); heap(-1.6, 21, BASE, 2, 1.5, .16, 1); heap(2.9, 29.4, BASE, 1.8, 1.1, .12, 2); heap(-4.3, 24.3, BASE, 1.1, 1.8, .12, 3); heap(1.5, 23.5, 0, .8, .5, .07, 4); heap(-1.7, 26.7, 0, .6, .8, .07, 5); heap(-6.4, 23.4, UP, .7, 1.3, .06, 6); heap(-4.7, 18.6, PEAK, .8, .7, .07, 7);
  heap(-19.8, 9.6, UP, .9, .7, .08, 8); heap(16.6, 23.4, 0, 1.1, 1, .1, 9); heap(4.4, 40.8, PEAK, 1.1, 1.2, .1, 10); heap(7.6, 47.2, PEAK, .8, .7, .16, 11); heap(12.2, 49.4, PEAK, 1, 1, .2, 12); heap(9.9, 45.3, PEAK, .9, .8, .07, 13);
  /* the big numbers of the levels on the wall of the shaft are signs of the plan; the cable the cabin hangs on */
  line(.05, dark, [-.6, -4.4, 3.38], [-.6, -.2, 3.38]);
}

export const instituteDress = {
  look: LOOK, plain: PLAIN, out: OUT, top: OUT.floor, made: { ...MADE, ...OWN }, hang: HANG, metal: METAL, extras, glass, rail,
  body: { ...BODY, roof: [.34, .37, .39], step: [.30, .33, .35], rig: [.20, .13, .07], desk: [.5, .53, .54], bench: [.3, .2, .1], sofa: [.05, .07, .12], case: [.4, .35, .3], drum: [.2, .15, .15], lockers: [.52, .54, .55], cabinet: [.36, .4, .42], labbench: [.6, .63, .64], airlock: [.6, .63, .64], winch: [.3, .2, .08], planter: [.22, .38, .2], growrack: [.32, .36, .3], mud: [.2, .12, .06], generator: [.3, .22, .05], pipestack: [.25, .28, .3], cores: [.42, .6, .68], icebox: [.5, .6, .66], reactor: [.2, .3, .32], capacitor: [.4, .44, .46], scope: [.5, .53, .55] },
  /* dark skirting, the wall, a stripe in the colour of the area at the height of the hip and a thin one over it */
  foot(put, f, tint, id) { const w = LOOK[id].wall; put(f, f + .1, [dark, E], .015); put(f + .1, f + .96, w); put(f + .96, f + 1.16, [tint, E]); put(f + 1.16, f + 1.21, w); put(f + 1.21, f + 1.25, [tint, E]); put(f + 1.25, f + 1.28, w); },
  paint: { metal: E, sill: slate, top: pale, deckUnder: [hex('#aab4b9'), 7], lidUnder: [hex('#8d979b'), 5], deckEdge: white, lidEdge: pale, step: slate, treads: [hex('#aab5ba'), hex('#98a4aa')], hand: C.steel, bar: iron, roof: [hex('#a7b1b6'), 7], hole: slate, frame: hex('#39444c'), low: orange, slats: [white, pale], sign: white },
  shine: [[-8.8, 0, 8.8, 11, 0, .42], [-22, 0, -8.8, 19.8, 0, .32], [-22, 19.8, -8.8, 34.1, 0, .42], [8.8, 8.8, 22, 34.1, 0, .40], [-13.2, 34.1, 13.2, 46.2, 0, .50], [-8.8, 11, 8.8, 34.1, 0, -1], [-60, -60, 60, 60, BASE, -1],
    [-22, 0, -8.8, 19.8, UP, -1], [-8.8, 11, 8.8, 34.1, UP, .30], [-8.8, 11, 8.8, 34.1, PEAK, .30], [-13.2, 34.1, 13.2, 46.2, PEAK, .42]],
  grade: { much: 1.04, cold: [.84, .97, 1.18], warm: [1, 1, 1.02] },
};
