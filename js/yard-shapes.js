/* The shapes of what moves in the Freight Yard: its three containers, the crane with trolley, grab and masts, the ballast, the levers. Baked into meshes once for as long as the page
   is open. All wear is in the colours of the corners: a pattern of the shader lies still in the world and would swim over whatever moves (marks: 0 plain, 2 shines by itself). */
import { box, hex } from './shapes.js';
import { pipe } from './house.js';

const RUST = hex('#5d3018'), DARK = hex('#23292d'), IRON = hex('#454d53'), STEEL = hex('#8d979c'), YELLOW = hex('#a37d2c'), DEEP = hex('#7f5c16'), CREAM = hex('#d9d0b6'), LAMP = [2.6, 1.7, .7];
const luck = k => { const v = Math.sin(k * 127.1 + 11.3) * 43758.5453; return v - Math.floor(v); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/* a bar cut along its height (or length), each piece a little different, rusty towards the foot */
const worn = (o, x0, y0, z0, x1, y1, z1, col, k, foot = .5) => { const n = Math.max(1, Math.round((y1 - y0) / .65)); for (let i = 0; i < n; i++) { const q = luck(k * 7.3 + i * 3.1), low = Math.max(0, 1 - i / Math.max(1, n - 1)); box(o, x0, y0 + (y1 - y0) * i / n, z0, x1, y0 + (y1 - y0) * (i + 1) / n, z1, mix(col.map(v => v * (.84 + q * .26)), RUST, q > .8 ? .55 : low * foot * q), 0); } };

/* 6 x 2.4 x 2.6 m, its long side along x, the origin under its middle */
function container(col, goal) {
  const o = [], X = 3, Z = 1.2, H = 2.6, d = col.map(v => v * .5); box(o, -X + .1, .1, -Z + .1, X - .1, H - .1, Z - .1, col.map(v => v * .55), 0);
  for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const x = -X + .22 + i * .2545, a = s > 0 ? Z - .1 : -Z + .03, b = s > 0 ? Z - .03 : -Z + .1; worn(o, x, .16, a, x + .15, H - .16, b, col, i + s * 40); }
  for (const s of [-1, 1]) for (const c of [-1, 1]) worn(o, s > 0 ? X - .18 : -X, 0, c > 0 ? Z - .18 : -Z, s > 0 ? X : -X + .18, H, c > 0 ? Z : -Z + .18, d, s * 3 + c);
  for (const y of [0, H - .16]) { for (const c of [-1, 1]) box(o, -X + .18, y, c > 0 ? Z - .12 : -Z, X - .18, y + .16, c > 0 ? Z : -Z + .12, d, 0); for (const s of [-1, 1]) box(o, s > 0 ? X - .12 : -X, y, -Z + .18, s > 0 ? X : -X + .12, y + .16, Z - .18, d, 0); }
  for (const s of [-1, 1]) for (const c of [-1, 1]) for (const y of [0, H - .14]) box(o, s > 0 ? X - .2 : -X - .004, y - .002, c > 0 ? Z - .2 : -Z - .004, s > 0 ? X + .004 : -X + .2, y + .142, c > 0 ? Z + .004 : -Z + .2, STEEL.map(v => v * .7), 0);   // the corners a crane takes hold of
  for (let i = 0; i < 8; i++) worn(o, -X + .03, .18, -Z + .22 + i * .25, -X + .1, H - .18, -Z + .37 + i * .25, col, i + 90); for (const z of [-Z + .2, .03]) worn(o, X - .1, .18, z, X - .045, H - .18, z + .97, col, z * 9 + 70);
  for (const z of [-.86, -.32, .32, .86]) { pipe(o, [X - .02, .2, z], [X - .02, H - .2, z], .028, STEEL, 0, 6); box(o, X - .05, 1.08, z - .04, X + .01, 1.2, z + .3 * (z < 0 ? 1 : -1) + .04 * Math.sign(z), DARK, 0); for (const y of [.4, 2.1]) box(o, X - .06, y, z - .07, X, y + .09, z + .07, DARK, 0); }
  for (let i = 0; i < 11; i++) box(o, -X + .2 + i * .52, H - .1, -Z + .13, -X + .5 + i * .52, H - .02, Z - .13, col.map(v => v * (.62 + luck(i + 60) * .2)), 0);
  for (const s of [-1, 1]) { const f = s * (Z - .012), put = (x0, y0, x1, y1, c, m = 0) => box(o, x0, y0, Math.min(f, f - s * .05), x1, y1, Math.max(f, f - s * .05), c, m);
    if (goal) { put(-1.5, 1.02, 1.5, 1.66, hex('#a33422')); put(-.18, .78, .18, 1.9, CREAM); put(-.56, 1.16, .56, 1.52, CREAM); put(-2.7, .3, -2.2, .4, [2.4, 1.7, .4], 2); put(2.2, .3, 2.7, .4, [2.4, 1.7, .4], 2); }   // a red band with a cross, two small lamps
    else { put(-2.3, 1.7, -.7, 2.16, CREAM.map(v => v * .8)); put(-2.2, 1.78, -1.5, 1.86, DARK); put(-2.2, 1.94, -.9, 2.02, DARK); put(1.7, .5, 2.4, .86, CREAM.map(v => v * .7)); } }
  return o;
}
/* the bridge: two lattice girders 43 m long, rails on top, a walk along one side; the end carriages with their wheels */
function bridge() {
  const o = [], X = 21.5; for (const z of [-.5, .5]) { for (const y of [0, .7]) for (let i = 0; i < 20; i++) box(o, -X + i * 2.15, y, z - .11, -X + (i + 1) * 2.15, y + .1, z + .11, mix(YELLOW.map(v => v * (.86 + luck(i + y * 9 + z) * .2)), RUST, luck(i * 3 + z) > .82 ? .4 : 0), 0); for (let i = 0; i < 40; i++) { const x = -X + i * 1.075; pipe(o, [x, i % 2 ? .1 : .7, z], [x + 1.075, i % 2 ? .7 : .1, z], .045, DEEP, 0, 5); } box(o, -X, .8, z - .04, X, .84, z + .04, STEEL, 0); }
  for (let i = 0; i < 14; i++) box(o, -X + 1.5 + i * 3, .02, -.4, -X + 1.62 + i * 3, .1, .4, IRON, 0); box(o, -20, .02, .62, 20, .07, 1.1, IRON, 0); for (let i = 0; i <= 16; i++) pipe(o, [-20 + i * 2.5, .07, 1.08], [-20 + i * 2.5, 1, 1.08], .02, YELLOW, 0, 5); for (const y of [.55, 1]) pipe(o, [-20, y, 1.08], [20, y, 1.08], .022, YELLOW, 0, 5);
  for (const s of [-1, 1]) { box(o, s * 21 - .28, -1.05, -1.5, s * 21 + .28, -.02, 1.5, IRON, 0); for (const z of [-1.1, 1.1]) { pipe(o, [s * 21 - .2, -1.25, z], [s * 21 + .2, -1.25, z], .28, DARK, 0, 14); box(o, s * 21 - .32, -.5, z - .2, s * 21 + .32, -.3, z + .2, YELLOW, 0); } for (let i = 0; i < 6; i++) box(o, s * 21 - .29, -.9 + i * .13, -.5, s * 21 + .29, -.84 + i * .13, .5, i % 2 ? DARK : YELLOW, 0); }
  return o;
}
const mast = () => { const o = []; for (const z of [-.45, .45]) for (const x of [-.2, .2]) for (let i = 0; i < 6; i++) box(o, x - .05, i * 2, z - .05, x + .05, i * 2 + 2, z + .05, mix(YELLOW, RUST, luck(i + z * 3 + x) * .35), 0); for (let i = 0; i < 12; i++) { for (const x of [-.2, .2]) pipe(o, [x, i, i % 2 ? -.45 : .45], [x, i + 1, i % 2 ? .45 : -.45], .025, DEEP, 0, 4); box(o, -.2, i, -.03, .2, i + .04, .03, IRON, 0); } box(o, -.35, 12, -.75, .35, 12.1, .75, IRON, 0); return o; };
const trolley = () => { const o = []; box(o, -.95, 0, -.85, .95, .16, .85, IRON, 0); for (const x of [-.7, .7]) for (const z of [-.5, .5]) pipe(o, [x, -.02, z - .06], [x, -.02, z + .06], .14, DARK, 0, 12); for (const x of [-.5, .5]) { pipe(o, [x, .42, -.55], [x, .42, .55], .22, STEEL, 0, 14); for (let i = 0; i < 9; i++) pipe(o, [x, .42, -.45 + i * .1], [x, .42, -.4 + i * .1], .245, DARK, 0, 12); } box(o, -.28, .16, -.75, .28, .72, -.1, YELLOW, 0); for (let i = 0; i < 5; i++) box(o, -.29, .24 + i * .09, -.7, .29, .28 + i * .09, -.15, DARK, 0); return o; };
/* what holds a container, along x, the origin where it touches the top of it */
const grab = () => { const o = []; for (const z of [-.42, .42]) box(o, -2.5, .06, z - .09, 2.5, .24, z + .09, YELLOW, 0); for (const x of [-2.5, 2.3]) box(o, x, .04, -1.1, x + .2, .22, 1.1, DEEP, 0); for (const x of [-2.4, 2.4]) for (const z of [-1.05, 1.05]) box(o, x - .1, -.08, z - .08, x + .1, .1, z + .08, STEEL, 0); box(o, -.7, .2, -.5, .7, .42, .5, IRON, 0); for (const x of [-.5, .5]) pipe(o, [x, .5, -.45], [x, .5, .45], .13, STEEL, 0, 12); return o; };
/* the ballast: a block of concrete in a cage of steel, 2.3 m wide */
const ballast = () => { const o = []; for (let i = 0; i < 3; i++) box(o, -1.05, .08 + i * .68, -1.05, 1.05, .72 + i * .68, 1.05, hex('#7d7a72').map(v => v * (.8 + luck(i + 5) * .3)), 0); for (const x of [-1, 1]) for (const z of [-1, 1]) worn(o, x * 1.08 - .08, 0, z * 1.08 - .08, x * 1.08 + .08, 2.16, z * 1.08 + .08, YELLOW, x * 3 + z, .8); for (const y of [0, 2.04]) for (const s of [-1, 1]) { box(o, -1.08, y, s * 1.08 - .07, 1.08, y + .12, s * 1.08 + .07, DEEP, 0); box(o, s * 1.08 - .07, y, -1.08, s * 1.08 + .07, y + .12, 1.08, DEEP, 0); } for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { box(o, -.9 + i * .38, .9, s * 1.07 - .01, -.72 + i * .38, 1.26, s * 1.07 + .01, i % 2 ? DARK : YELLOW, 0); box(o, s * 1.07 - .01, .9, -.9 + i * .38, s * 1.07 + .01, 1.26, -.72 + i * .38, i % 2 ? DARK : YELLOW, 0); } return o; };
/* a switch on a wall, seen from +z: a cast box with a slot, a plate for its name in the colour of its line; the arm turns about its own origin */
const panel = () => { const o = []; box(o, -.27, .88, -.06, .27, 1.82, .05, IRON, 0); box(o, -.23, .92, .05, .23, 1.78, .07, hex('#5c676d'), 0); box(o, -.06, 1.02, .068, .06, 1.66, .085, DARK, 0); for (const x of [-.19, .19]) for (const y of [.97, 1.73]) pipe(o, [x, y, .06], [x, y, .09], .022, STEEL, 0, 6); box(o, -.2, 1.84, -.05, .2, 2.06, .06, DARK, 0); return o; };
const arm = () => { const o = []; box(o, -.045, -.05, 0, .045, .05, .1, STEEL, 0); pipe(o, [0, 0, .08], [0, .27, .2], .028, STEEL, 0, 8); pipe(o, [-.1, .28, .2], [.1, .28, .2], .038, hex('#a33422'), 0, 10); return o; };

const MAKE = { a: () => container(hex('#7a4231'), false), b: () => container(hex('#3c5c6b'), false), goal: () => container(hex('#c9ccc6'), true), bridge, mast, trolley, grab, ballast, panel, arm };
const made = new WeakMap(); export function yardShapes({ r }) { let m = made.get(r); if (!m) { m = {}; for (const [k, f] of Object.entries(MAKE)) m[k] = r.mesh(f()); made.set(r, m); } return m; }
/* at a place, turned by quarters about the upright; tilted about its own x for the arm of a lever */
export const put = (x, y, z, turn = 0, tilt = 0) => { const c = Math.cos(turn), s = Math.sin(turn), a = Math.cos(tilt), b = Math.sin(tilt); return new Float32Array([c, 0, -s, 0, s * b, a, c * b, 0, s * a, -b, c * a, 0, x, y, z, 1]); };
export const shapeSizes = () => Object.fromEntries(Object.entries(MAKE).map(([k, f]) => [k, f().length / 30]));
