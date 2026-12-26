/* How Hallam Ridge looks: a works that lived off the sun, late on a clear day. White concrete, pale rock, black iron, copper gone green, blue glass; one strong colour a place, and one thing no other place has.
   plant.js draws with it. What stands in the way is drawn as big as it is solid. What hangs, lies flat or stands beyond the walls is in dress-ridge-rooms.js. What moves: ridge-look.js. */
import { box, quad, hex, LID } from './shapes.js';
import { pipe, disc, belt, luck, DRAW } from './house.js';
import { MADE, HANG, BODY, METAL, drum } from './gear.js';
import { factoryDress } from './dress-factory.js';
import { quayDress } from './dress-quay.js';
import { zoneAt } from './core/site.js';
import { RIDGE, RIDGE_WORKS as W } from './core/ridge.js';
import { INK, ROCK, SALT, shade, crag, turn, rivets } from './ridge-shapes.js';
import { rooms } from './dress-ridge-rooms.js';

/* figures out of seven bars, as on a clock: left, bottom, right, top in metres of the plate */
const BAR = { t: [-.12, .61, .12, .67], m: [-.12, .43, .12, .49], b: [-.12, .25, .12, .31], tl: [-.12, .46, -.06, .67], tr: [.06, .46, .12, .67], bl: [-.12, .25, -.06, .46], br: [.06, .25, .12, .46] }, BARS = { 1: ['tr', 'br'], 2: ['t', 'tr', 'm', 'bl', 'b'], 4: ['tl', 'm', 'tr', 'br'], 5: ['t', 'tl', 'm', 'br', 'b'], 6: ['t', 'tl', 'm', 'bl', 'br', 'b'], 7: ['t', 'tr', 'br'] };
const TOP = 6.8, STONE = 5, POLISH = 9, SHEET = 11, WOOD = 15, RIB = 16, E = 21, TILE = 23, BRICK = 25, PAINT = 27, NOTE = 28, SLAB = 29;   // materials of glsl.js
const K = INK, some = (b, k, list) => list[Math.floor(luck(b, k) * list.length) % list.length];

/* what an area is made of: wall and floor, [colour, material] */
const LOOK = {
  'ridge-gate': { wall: [hex('#bdbbb1'), STONE], floor: [hex('#918a7c'), SLAB] }, 'ridge-roofs': { wall: [hex('#bfc2be'), STONE], floor: [hex('#8b979d'), SLAB] }, 'ridge-bridge': { wall: [hex('#c4c6c2'), STONE], floor: [hex('#74828b'), RIB] },
  'ridge-pipes': { wall: [hex('#ad8568'), BRICK], floor: [hex('#8b8072'), SLAB] }, 'ridge-boiler': { wall: [hex('#a8674b'), BRICK], floor: [hex('#8a7768'), SLAB] }, 'ridge-receiver': { wall: [hex('#dcdbd2'), TILE], floor: [hex('#70716e'), SLAB] },
  'ridge-gallery': { wall: [hex('#7f95c4'), PAINT], floor: [hex('#7c8490'), 6] }, 'ridge-cellar': { wall: [hex('#a7c3d0'), STONE], floor: [hex('#94a9b4'), SLAB] }, 'ridge-cut': { wall: [hex('#bcae93'), STONE], floor: [hex('#a08457'), STONE] },
  'ridge-salt': { wall: [hex('#ddd5ce'), STONE], floor: [hex('#bfb2ad'), SLAB] }, 'ridge-fins': { wall: [hex('#a2603f'), SHEET], floor: [hex('#8b7f86'), SLAB] }, 'ridge-hall': { wall: [hex('#6a6358'), SHEET], floor: [hex('#7d7466'), SLAB] },
};
/* what stands about there: painted cases in two colours, or the kind that belongs only there */
const KIT = {
  'ridge-gate': { low: 'board', high: 'board', c: [K.white, K.ochre] }, 'ridge-roofs': { low: 'vent', high: 'cooler', c: [K.white, K.cobalt] }, 'ridge-bridge': { low: 'case', high: 'cabinet', c: [K.white, K.sky] }, 'ridge-pipes': { low: 'case', high: 'cabinet', c: [K.ochre, K.iron] },
  'ridge-boiler': { low: 'brick', high: 'cabinet', c: [K.copper, K.black] }, 'ridge-receiver': { low: 'case', high: 'cabinet', c: [K.white, K.ember] }, 'ridge-gallery': { low: 'board', high: 'glasses', c: [K.navy, K.silver] }, 'ridge-cellar': { low: 'case', high: 'cabinet', c: [K.ice, K.cobalt] },
  'ridge-cut': { low: 'board', high: 'cabinet', c: [K.sand, K.iron] }, 'ridge-salt': { low: 'case', high: 'cabinet', c: [K.rose, K.white] }, 'ridge-fins': { low: 'case', high: 'cabinet', c: [K.rust, K.violet] }, 'ridge-hall': { low: 'case', high: 'cabinet', c: [K.black, K.gold] },
};
const areaOf = (b, y) => zoneAt(RIDGE.zones, { x: (b.x0 + b.x1) / 2, y: (y || 0) + .5, z: (b.z0 + b.z1) / 2 }) || 'ridge-gate';

/* ---- shapes ---- */
const ends = b => b.x1 - b.x0 > b.z1 - b.z0, size = b => [Math.max(b.x1 - b.x0, b.z1 - b.z0), Math.min(b.x1 - b.x0, b.z1 - b.z0)];
/* a box in the measures of a long thing: a..e along it, c..d across it */
const along = (o, b) => (a, e, y0, y1, c, d, col, m = PAINT) => ends(b) ? box(o, b.x0 + a, y0, b.z0 + c, b.x0 + e, y1, b.z0 + d, col, m) : box(o, b.x0 + c, y0, b.z0 + a, b.x0 + d, y1, b.z0 + e, col, m);

/* ---- what one hides behind ---- */
const KINDS = {
  /* a painted case with a frame of steel, a lid, two catches and a sheet of paper on it */
  case(o, b, [main, trim]) {
    const [l, w] = size(b), h = b.y1, put = along(o, b), n = Math.max(1, Math.round(l / 1.1)); put(.08, l - .08, 0, .1, .08, w - .08, K.rubber); put(.02, l - .02, .1, h - .16, .02, w - .02, main); put(.02, l - .02, h - .15, h - LID, .02, w - .02, shade(main, .86)); put(.05, l - .05, h - .16, h - .15, .05, w - .05, K.black);
    for (let i = 0; i <= n; i++) { const a = Math.min(l - .08, Math.max(0, l * i / n - .04)); for (const [p, q] of [[0, .05], [w - .05, w]]) put(a, a + .08, .1, h, p, q, trim); put(a, a + .08, h - .05, h, .05, w - .05, trim); } for (const [p, q] of [[0, .05], [w - .05, w]]) for (const y of [.1, h - .22]) put(.08, l - .08, y, y + .06, p, q + 0, trim);
    for (let i = 0; i < n; i++) for (const s of [0, 1]) { const m = l * (i + .5) / n, p = s ? w - .024 : .004, q = s ? w - .004 : .024; for (const d of [-.28, .28]) put(m + d - .04, m + d + .04, h - .27, h - .09, p, q, K.steel); if (luck(b, i * 3 + s) < .7) put(m - .15, m + .15, h * .38, h * .38 + .22, p, q, K.white, NOTE); }
  },
  /* a crate of boards that glass came in: a frame, a slanting board, an arrow that says which way is up */
  board(o, b) {
    const [l, w] = size(b), h = b.y1, put = along(o, b), n = Math.max(1, Math.round(l / 1.2)), rows = Math.max(4, Math.round(h / .27)); for (let r = 0; r < rows; r++) { const c = some(b, r, [K.pine, K.oak, hex('#9a7a50')]); put(.03, l - .03, h * r / rows + .006, h * (r + 1) / rows - .006, .03, w - .03, shade(c, .86 + luck(b, r + 7) * .25), WOOD); } put(.05, l - .05, .01, h - .02, .05, w - .05, shade(K.oak, .35), WOOD); put(0, l, h - .05, h, 0, w, shade(K.oak, .8), WOOD);
    for (let i = 0; i <= n; i++) { const a = Math.min(l - .11, Math.max(0, l * i / n - .055)); for (const [p, q] of [[0, .034], [w - .034, w]]) put(a, a + .11, 0, h - .05, p, q, shade(K.oak, .72), WOOD); } for (const a of [0, l - .034]) for (const y of [0, h - .17]) put(a, a + .034, y, y + .12, .034, w - .034, shade(K.oak, .72), WOOD); for (const y of [0, h - .17]) for (const [p, q] of [[.002, .03], [w - .03, w - .002]]) put(.11, l - .11, y, y + .12, p, q, shade(K.oak, .66), WOOD);
    for (let i = 0; i < n; i++) for (const s of [0, 1]) { const m = l * (i + .5) / n, p = s ? w - .032 : .02, q = s ? w - .02 : .032; if (luck(b, i + s * 5) < .75) { put(m - .17, m + .17, h * .42, h * .42 + .26, p, q, K.white, NOTE); } else for (const d of [-.12, .1]) { put(m + d - .015, m + d + .015, h * .36, h * .62, p, q, K.black, 0); put(m + d - .05, m + d + .05, h * .56, h * .59, p, q, K.black, 0); } }
  },
  /* a duct that breathes through slats, as they stand on flat roofs */
  vent(o, b, [main, trim]) {
    const [l, w] = size(b), h = b.y1, put = along(o, b), n = Math.max(1, Math.round(l / .95)); put(0, l, 0, .14, 0, w, K.iron); put(.05, l - .05, .14, h - .12, .05, w - .05, K.black); for (const a of [0, l - .07]) for (const [p, q] of [[0, .07], [w - .07, w]]) put(a, a + .07, .14, h - .12, p, q, main);
    for (let y = .18; y < h - .2; y += .13) { for (const [p, q] of [[.012, .05], [w - .05, w - .012]]) put(.07, l - .07, y, y + .085, p, q, main); for (const [a, e] of [[.012, .05], [l - .05, l - .012]]) put(a, e, y, y + .085, .07, w - .07, main); } put(0, l, h - .12, h - .012, 0, w, trim); put(.04, l - .04, h - .012, h, .04, w - .04, shade(trim, .8));
    for (let i = 1; i < n; i++) for (const [p, q] of [[.006, .05], [w - .05, w - .006]]) put(l * i / n - .03, l * i / n + .03, .14, h - .12, p, q, main);
  },
  /* the same as high as a man and more, with fans in its long sides */
  cooler(o, b, [main, trim]) {
    const [l, w] = size(b), h = b.y1, put = along(o, b), n = Math.max(1, Math.round(l / 1.15)); put(0, l, 0, .16, 0, w, K.iron); put(.03, l - .03, .16, h - .2, .03, w - .03, main); put(0, l, h - .2, h - LID, 0, w, trim); put(0, l, 1.86, 2, 0, w, trim); put(.1, l - .1, h - LID, h + .001, .1, w - .1, K.iron);
    for (let i = 0; i < n; i++) for (const s of [0, 1]) { const m = l * (i + .5) / n, r = Math.min(.46, l / n / 2 - .1), p = s ? w - .032 : 0, c = s ? w - .016 : .016; put(m - r - .05, m + r + .05, .5, 1.6, p + .004, p + .028, shade(main, .8)); const at = ends(b) ? [b.x0 + m, 1.05, b.z0 + c] : [b.x0 + c, 1.05, b.z0 + m]; drum(o, ends(b) ? 'z' : 'x', ...at, r, .03, K.black, PAINT, 18); for (const t of [0, 1.05, 2.1]) { const u = Math.cos(t) * r, v = Math.sin(t) * r, d = s ? .013 : -.013, P = k => ends(b) ? [at[0] + u * k, at[1] + v * k, at[2] + d] : [at[0] + d, at[1] + v * k, at[2] + u * k]; pipe(o, P(-1), P(1), .012, K.steel, PAINT, 4); } }
    for (const [a, e] of [[.006, .03], [l - .03, l - .006]]) for (let y = .3; y < 1.7; y += .16) put(a, e, y, y + .1, .12, w - .12, shade(main, .72));
  },
  /* a steel cabinet: doors, handles, a dial and some lamps */
  cabinet(o, b, [main, trim]) {
    const [l, w] = size(b), h = b.y1, put = along(o, b), n = Math.max(1, Math.round(l / .85)); put(.04, l - .04, 0, .12, .04, w - .04, K.rubber); put(.02, l - .02, .12, h - .1, .02, w - .02, shade(main, .62)); put(0, l, h - .1, h, 0, w, trim); for (const [a, e] of [[0, .02], [l - .02, l]]) for (let y = .4; y < h - .4; y += .22) put(a + .004, e - .004, y, y + .1, .14, w - .14, K.black);
    for (let i = 0; i < n; i++) for (const s of [0, 1]) { const a = l * i / n + .03, e = l * (i + 1) / n - .03, m = (a + e) / 2, f = (y0, y1, u, v, col, mt, d = 0) => put(u, v, y0, y1, s ? w - .02 : .004 - d, s ? w - .004 + d : .02, col, mt); f(.18, h - .16, a, e, main, PAINT); f(h - .3, h - .24, a, e, trim, PAINT, .002); f(1.42, 1.78, m - .2, m + .2, K.black, POLISH, .002); f(1.0, 1.24, e - .1, e - .06, K.steel, 8, .003); for (const [k, c] of [[-.12, [.4, 1.6, 2]], [0, [2.2, 1.2, .3]], [.12, [.5, .5, .45]]]) f(1.3, 1.35, m + k - .02, m + k + .02, luck(b, i * 5 + k * 40 + s) < .5 ? c : shade(K.steel, .5), luck(b, i * 5 + k * 40 + s) < .5 ? 2 : PAINT, .003); for (const y of [.36, .46, .56]) f(y, y + .035, m - .2, m + .2, K.black, 0, .002); }
  },
  /* fire bricks on a pallet, some of them taken */
  brick(o, b) {
    const [l, w] = size(b), h = b.y1, put = along(o, b); for (const p of [0, w / 2 - .07, w - .14]) put(0, l, 0, .1, p, p + .14, K.oak, WOOD); put(0, l, .1, .14, 0, w, shade(K.oak, .8), WOOD); const rows = 6, t = (h - .14) / rows, n = Math.max(2, Math.round(l / .32)), k = Math.max(2, Math.round(w / .3)); for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { if (r < rows - 1 && i && i < n - 1 && j && j < k - 1) continue; const s = luck(b, r * 31 + i * 7 + j), top = r === rows - 1; put(l * i / n + .006, l * (i + 1) / n - .006, .14 + t * r + .003, .14 + t * (r + 1) - (top ? s * .05 : .003), w * j / k + .006, w * (j + 1) / k - .006, shade(s < .8 ? hex('#b98460') : hex('#cda37e'), .8 + s * .3), 0); } for (const q of [.22, .72]) put(l * q, l * q + .04, .1, h + .004, -.004, w + .004, K.black, 0);
  },
  /* mirrors that nobody has turned for a long time: they stand in a rack, silver, one of them broken */
  glasses(o, b, [main]) {
    const [l, w] = size(b), h = b.y1, put = along(o, b), n = Math.max(2, Math.round(l / 1)), dull = [hex('#7d8b99'), hex('#8fa0ad'), hex('#6c7a8a')]; put(0, l, 0, .16, 0, w, main); put(0, l, h - .1, h, 0, w, main); for (let i = 0; i <= n; i++) { const a = Math.min(l - .08, Math.max(0, l * i / n - .04)); for (const p of [0, w - .08]) put(a, a + .08, .16, h - .1, p, p + .08, main); } put(.05, l - .05, .16, h - .1, w / 2 - .03, w / 2 + .03, K.black);
    for (let i = 0; i < n; i++) for (const s of [0, 1]) { const a = l * i / n + .05, e = l * (i + 1) / n - .05, p = s ? w - .06 : .036, q = s ? w - .036 : .06; put(a, e, .2, h - .14, p, q, dull[Math.floor(luck(b, i * 2 + s) * 3)], POLISH); put(a, e, 1.26, 1.3, s ? q : p - .012, s ? q + .012 : p, K.steel); if (luck(b, i + s * 9) < .35) for (let c = 0; c < 4; c++) { const y = .5 + luck(b, c * 5 + i) * 1.4; put(a + .1 + c * .16, a + .13 + c * .16, y, y + .5, s ? q : p - .003, s ? q + .003 : p, K.black, 0); } }
  },
};
const kit = grade => (o, b, how) => { const k = KIT[areaOf(b, how?.floor)]; KINDS[k[grade]](o, b, k.c); };


const OWN = {
  crate: kit('low'), stack: kit('high'),
  tank(o, b, { floor }) {
    const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, r = (b.x1 - b.x0) / 2, h = b.y1, a = areaOf(b, floor); if (a === 'ridge-roofs') { turn(o, x, z, [[0, r * .8, K.iron], [.3, r * .8, K.iron], [.3, r, K.white, PAINT], [1.1, r, K.cobalt], [1.45, r, K.white], [h - .22, r, K.white], [h, r * .62, K.white], [h, 0, K.white]], 26); for (const y of [.32, .9, 1.62, h - .26]) turn(o, x, z, [[y, r - .01, K.steel], [y, r + .012, K.steel], [y + .06, r + .012, K.steel], [y + .06, r - .01, K.steel]], 26); for (const s of [-.17, .17]) pipe(o, [x + s, .1, z + r - .02], [x + s, h - .1, z + r - .02], .02, K.iron, PAINT, 5); for (let y = .4; y < h - .2; y += .3) pipe(o, [x - .17, y, z + r - .02], [x + .17, y, z + r - .02], .014, K.iron, PAINT, 4); return; }
    const ice = a === 'ridge-cellar', main = ice ? K.ice : hex('#7a5a45'), trim = ice ? K.cobalt : K.iron; turn(o, x, z, [[0, r, trim], [.18, r, main], [h - .3, r, main], [h - .1, r * .8, trim], [h, r * .4, trim], [h, 0, trim]], 20); for (const y of [.7, 1.5]) { turn(o, x, z, [[y, r - .01, trim], [y, r + .014, trim], [y + .1, r + .014, trim], [y + .1, r - .01, trim]], 20); rivets(o, x, z, y + .05, r + .006, 14, K.steel); } for (const s of [-1, 1]) { drum(o, 'x', x + s * (r - .03), 1.15, z, .11, .08, K.white, E, 14); box(o, x + s * (r + .008) - .003, 1.14, z - .005, x + s * (r + .008) + .003, 1.22, z + .005, K.black, 0); } pipe(o, [x, h - .05, z], [x, h + .5, z], .12, trim, PAINT, 10);
  },
  /* a boiler of copper: it stands on brick, a door with fire behind it, a gauge, and a pipe up into the floor above */
  boiler(o, b, { floor }) {
    const hall = areaOf(b, floor) === 'ridge-hall', { x0, x1, z0, z1, y1: h } = b, x = (x0 + x1) / 2, z = (z0 + z1) / 2, r = (x1 - x0) / 2, main = hall ? hex('#33302b') : K.copper, trim = hall ? K.gold : hex('#7a3d24'), s = hall ? -1 : 1, f = s > 0 ? x1 : x0;
    box(o, x0, 0, z0, x1, .5, z1, hall ? K.black : hex('#7d4a38'), BRICK); if (z1 - z0 > 3) box(o, x0 + .06, .5, z0 + .06, x1 - .06, h - .5, z1 - .06, main, PAINT), box(o, x0 + .3, h - .5, z0 + .3, x1 - .3, h, z1 - .3, main, PAINT); else turn(o, x, z, [[.5, r, main, PAINT], [h - .75, r, main], [h - .3, r * .82, main], [h - .06, r * .45, trim], [h, r * .2, trim], [h, 0, trim]], 24);
    for (const y of [.52, 1.32, h - .82]) { if (z1 - z0 > 3) belt(o, { x0: x0 + .06, x1: x1 - .06, z0: z0 + .06, z1: z1 - .06 }, y, y + .1, trim, PAINT, .03); else { turn(o, x, z, [[y, r - .01, trim], [y, r + .02, trim], [y + .1, r + .02, trim], [y + .1, r - .01, trim]], 24); rivets(o, x, z, y + .05, r + .012, 20, shade(trim, 1.3)); } }
    const put = (y0, y1, p, q, d, col, m = PAINT) => box(o, Math.min(f - s * .2, f + s * d), y0, z + p, Math.max(f - s * .2, f + s * d), y1, z + q, col, m); put(.6, 1.25, -.42, .42, .012, K.black); put(.68, 1.17, -.34, .34, .02, shade(K.iron, .8)); for (const y of [.76, .88, 1]) put(y, y + .06, -.26, .26, .024, [5.2, 1.7, .35], 2); drum(o, 'x', f - s * .03, 1.75, z, .17, .1, K.white, E, 16); drum(o, 'x', f - s * .035, 1.75, z, .2, .08, trim, PAINT, 16); box(o, Math.min(f, f + s * .025), 1.74, z - .006, Math.max(f, f + s * .025), 1.88, z + .006, K.ember, 0); if (hall) pipe(o, [x, h - .1, z], [x, h + .12, z], .28, K.black, PAINT, 12);
  },
  /* a lorry that brought mirrors and never left: cab to the east, sheets of glass in wooden frames on its bed, half under a cloth */
  truck(o, b) {
    const { x0, x1, z0, z1, y1: h } = b, cab = x1 - 1.7, z = (z0 + z1) / 2; for (const x of [x0 + .7, x0 + 1.7, x1 - .8]) for (const q of [z0 + .17, z1 - .17]) { drum(o, 'z', x, .46, q, .46, .3, K.rubber, PAINT, 18); drum(o, 'z', x, .46, q, .2, .32, K.steel, PAINT, 10); } box(o, x0 + .06, .5, z0 + .3, x1 - .2, .82, z1 - .3, K.iron, PAINT); box(o, x0 + .1, .12, z0 + .4, x1 - .3, .5, z1 - .4, K.black, PAINT); box(o, x0, .82, z0, cab - .14, .98, z1, hex('#6d5436'), WOOD);
    box(o, cab, .5, z0 + .04, x1, 1.5, z1 - .04, K.white, PAINT); box(o, cab, 1.5, z0 + .1, x1 - .22, h - .06, z1 - .1, K.white, PAINT); box(o, cab - .02, h - .06, z0 + .06, x1 - .16, h, z1 - .06, K.cobalt, PAINT); box(o, cab - .006, 1.02, z0 + .03, x1 + .006, 1.2, z1 - .03, K.cobalt, PAINT); box(o, x1 - .24, 1.58, z0 + .24, x1 - .206, h - .2, z1 - .24, hex('#1c2c3c'), POLISH); for (const [p, q] of [[z0 + .088, z0 + .11], [z1 - .11, z1 - .088]]) box(o, cab + .3, 1.6, p, x1 - .5, h - .25, q, hex('#1c2c3c'), POLISH); for (const q of [z0 + .2, z1 - .5]) box(o, x1 - .01, .74, q, x1 + .02, .94, q + .3, hex('#c9c6b4'), E); box(o, x1 - .06, .4, z0, x1 + .03, .62, z1, K.iron, PAINT);
    for (let i = 0; i < 5; i++) { const q = z0 + .12 + i * (z1 - z0 - .36) / 4; box(o, x0 + .1, .98, q, cab - .3, h - .16, q + .12, i % 4 ? K.silver : hex('#93a5b2'), POLISH); for (const x of [x0 + .06, x0 + 2, cab - .36]) box(o, x, .98, q - .012, x + .1, h - .08, q + .132, K.oak, WOOD); box(o, x0 + .06, h - .16, q - .012, cab - .26, h - .08, q + .132, K.oak, WOOD); }
    { const c = hex('#8a8567'), n = 7, X = i => x0 + (cab - .4 - x0) * .55 * i / n; for (let i = 0; i < n; i++) { const a = h - (i % 2 ? .05 : 0), e = h - (i % 2 ? 0 : .05), P = [[X(i), a, z0 + .01], [X(i), a, z1 - .01], [X(i + 1), e, z1 - .01], [X(i + 1), e, z0 + .01]]; quad(o, ...P, [0, 1, 0], shade(c, i % 2 ? .9 : 1.05), 0); for (const [q, s] of [[z0 + .004, -1], [z1 - .004, 1]]) { const low = k => 1.28 + luck(b, k) * .3, Q = [[X(i), low(i), q], [X(i + 1), low(i + 1), q], [X(i + 1), e, q], [X(i), a, q]]; quad(o, ...(s > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]]), [0, 0, s], shade(c, i % 2 ? .78 : .95), 0); } } }
  },
  column(o, b, { floor }) {
    const { x0, x1, z0, z1, y1: h } = b, w = x1 - x0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, a = areaOf(b, floor);
    if (h > 14) {   // the four that carry the roof of the hall: black, open, with gold bands where the girders meet them
      for (const p of [x0, x1 - .16]) for (const q of [z0, z1 - .16]) box(o, p, 0, q, p + .16, h, q + .16, K.black, PAINT); box(o, x0 + .06, 0, z0 + .06, x1 - .06, h, z1 - .06, hex('#2b2a28'), PAINT); for (let y = 1.2; y < h - 1; y += 1.3) for (const s of [0, 1]) { pipe(o, [x0 + .1, y, s ? z1 - .03 : z0 + .03], [x1 - .1, y + 1.3, s ? z1 - .03 : z0 + .03], .03, K.iron, PAINT, 4); pipe(o, [s ? x1 - .03 : x0 + .03, y, z0 + .1], [s ? x1 - .03 : x0 + .03, y + 1.3, z1 - .1], .03, K.iron, PAINT, 4); } for (const [y, d] of [[0, .5], [3.3, .16], [8.5, .5], [h - .5, .4]]) belt(o, b, y, y + d, K.gold, PAINT, .02); return;
    }
    if (a === 'ridge-cut') { box(o, x0 + .03, 0, z0 + .03, x1 - .03, h, z1 - .03, hex('#cfc9ba'), STONE); belt(o, b, 0, .5, hex('#a28a5e'), STONE, 0); belt(o, b, h - .5, h, hex('#cfc9ba'), STONE, .05); return; }
    const c = { 'ridge-boiler': hex('#5f3426'), 'ridge-receiver': K.white, 'ridge-gallery': K.navy, 'ridge-salt': K.blush, 'ridge-fins': K.rust, 'ridge-hall': hex('#2b2a28') }[a] || K.iron, band = { 'ridge-boiler': K.copper, 'ridge-receiver': K.steel, 'ridge-gallery': K.silver, 'ridge-salt': K.rose, 'ridge-hall': K.gold }[a] || K.steel;
    turn(o, x, z, [[0, w / 2 * 1.2, K.iron], [.1, w / 2 * 1.2, K.iron], [.16, w * .4, c], [h - .4, w * .4, c], [h - .12, w * .62, c], [h, w * .62, c]], 14); for (const q of [z0, z1 - .1]) box(o, x - w / 2, .1, q, x + w / 2, h - .12, q + .1, c, PAINT); belt(o, b, 1.3, 1.42, band, PAINT, .012);
  },
  /* the feet of the mirrors that turn: a drum on a square of brass, a ring one takes hold of. The glass is drawn by ridge-look.js */
  mirror(o, b) { const { x0, x1, z0, z1, y1: h } = b, x = (x0 + x1) / 2, z = (z0 + z1) / 2, r = (x1 - x0) / 2; box(o, x0, 0, z0, x1, .1, z1, K.iron, PAINT); turn(o, x, z, [[.1, r, K.gold], [.16, r, K.black], [.26, r * .74, K.black], [h - .22, r * .74, K.black], [h - .16, r, K.gold], [h - .06, r, K.gold], [h, r * .8, K.iron], [h, 0, K.iron]], 20); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28319; box(o, x + Math.cos(a) * r * .76 - .025, .3, z + Math.sin(a) * r * .76 - .025, x + Math.cos(a) * r * .76 + .025, h - .24, z + Math.sin(a) * r * .76 + .025, K.gold, PAINT); }
    /* its number on all four sides, white on enamel, big enough to read from the door */
    const n = W.mirrors.find(q => Math.abs(q.x - x) < .1 && Math.abs(q.v + z) < .1 && q.y < 1)?.id.slice(1); if (n) for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const P = (u, y0, w, y1, d, col) => { const a = [x + ux * (r + d) + uz * u, z + uz * (r + d) - ux * u], c = [x + ux * r * .7 + uz * w, z + uz * r * .7 - ux * w]; box(o, Math.min(a[0], c[0]), y0, Math.min(a[1], c[1]), Math.max(a[0], c[0]), y1, Math.max(a[1], c[1]), col, PAINT); }; P(-.2, .2, .2, .72, .01, K.cobalt); for (const k of BARS[n]) { const [a, b, c, d] = BAR[k]; P(a, b, c, d, .025, K.white); } } },
  frame(o, b) {   // carries a mirror over the shaft, or holds a dead one
    const [l, w] = size(b), h = b.y1, put = along(o, b); put(0, l, 0, .14, 0, w, K.iron); for (const a of [0, l - .1]) for (const p of [0, w - .1]) put(a, a + .1, .14, h, p, p + .1, K.cobalt); put(.1, l - .1, h - .1, h, 0, w, K.cobalt); const n = Math.max(1, Math.round(l / 1.6)); for (let i = 0; i < n; i++) { const a = .12 + (l - .24) * i / n + .03, e = .12 + (l - .24) * (i + 1) / n - .03; put(a, e, .3, h - .16, w / 2 - .06, w / 2 + .06, hex('#8b9caa'), POLISH); for (const y of [.24, h - .2]) put(a, e, y, y + .06, w / 2 - .08, w / 2 + .08, K.steel); put(e, e + .05, .14, h - .1, w / 2 - .06, w / 2 + .06, K.cobalt); }
    for (const a of [.04, l - .05]) { const P = (y, p) => ends(b) ? [b.x0 + a, y, b.z0 + p] : [b.x0 + p, y, b.z0 + a]; pipe(o, P(.2, .05), P(h - .15, w - .05), .02, K.steel, PAINT, 5); pipe(o, P(.2, w - .05), P(h - .15, .05), .02, K.steel, PAINT, 5); }
  },
  rock(o, b) { crag(o, b.x0, 0, b.z0, b.x1, b.y1, b.z1, ROCK, .36, .13, 30); }, salt(o, b) { crag(o, b.x0, 0, b.z0, b.x1, b.y1, b.z1, SALT, .62, .08, 30); },
  /* a tub for brine: staves and hoops, a crust over its rim */
  vat(o, b, { floor }) {
    const [l, w] = size(b), h = b.y1, put = along(o, b), n = Math.max(2, Math.round(l / .3)), k = Math.max(2, Math.round(w / .3)); put(.05, l - .05, 0, h - .1, .05, w - .05, shade(K.rose, .7)); for (let i = 0; i < n; i++) for (const [p, q] of [[.008, .05], [w - .05, w - .008]]) put(l * i / n + .008, l * (i + 1) / n - .008, .04, h - .05, p, q, shade(K.rose, .85 + luck(b, i) * .25), E); for (let i = 0; i < k; i++) for (const [a, e] of [[.008, .05], [l - .05, l - .008]]) put(a, e, .04, h - .05, Math.max(.054, w * i / k + .008), Math.min(w - .054, w * (i + 1) / k - .008), shade(K.rose, .85 + luck(b, i + 40) * .25), E);
    for (const y of [.16, h * .5, h - .3]) put(0, l, y, y + .07, 0, w, K.white); const own = []; crag(own, b.x0 + .02, h - .16, b.z0 + .02, b.x1 - .02, h, b.z1 - .02, [hex('#f0e3de'), hex('#e8d3cf'), hex('#fbf6f2')], .34, .09); for (let i = 0; i < own.length; i += 5000) o.push(...own.slice(i, i + 5000));
    for (let i = 0; i < n; i++) if (luck(b, i + 80) < .4) for (const [p, q] of [[-.002, .02], [w - .02, w + .002]]) put(l * i / n + .03, l * i / n + .16, h - .2 - luck(b, i) * h * .35, h - .1, p, q, hex('#f0e3de'), 0);
  },
  /* moulds for blocks of glass; the last ones were never emptied */
  mould(o, b) {
    const [l, w] = size(b), h = b.y1, put = along(o, b), n = Math.max(1, Math.round(l / 1)), rows = Math.max(1, Math.round(h / 1.2)); for (let r = 0; r < rows; r++) { const y = h * r / rows, t = h / rows; put(0, l, y, y + .14, 0, w, K.black); for (let i = 0; i <= n; i++) { const a = Math.min(l - .1, Math.max(0, l * i / n - .05)); put(a, a + .1, y + .14, y + t - .1, .0, w, K.black); } put(0, l, y + t - .1, y + t - LID * (r === rows - 1), 0, w, K.gold); for (let i = 0; i < n; i++) { const a = l * i / n + .07, e = l * (i + 1) / n - .07, q = luck(b, i + r * 4); put(a, e, y + .16, y + t - .12, .06, w - .06, q < .45 ? hex('#c77f34') : q < .75 ? hex('#5f4526') : hex('#2d2a26'), q < .75 ? POLISH : PAINT); if (q < .45) for (const [p, d] of [[.052, .06], [w - .06, w - .052]]) put(a + .1, e - .1, y + .26, y + .3, p, d, [1.5, .62, .14], 2); } }
  },
  /* where a chain from the vats over the hall is tied down */
  post(o, b) { const { x0, x1, z0, z1, y1: h } = b, x = (x0 + x1) / 2, z = (z0 + z1) / 2; box(o, x0, 0, z0, x1, .12, z1, K.black, PAINT); box(o, x0 + .06, .12, z0 + .06, x1 - .06, h - .12, z1 - .06, K.black, PAINT); for (let i = 0; i < 5; i++) belt(o, { x0: x0 + .06, x1: x1 - .06, z0: z0 + .06, z1: z1 - .06 }, .2 + i * .15, .28 + i * .15, i % 2 ? K.black : hex('#d9a02c'), PAINT, .012); pipe(o, [x0, h - .1, z], [x1, h - .1, z], .09, K.gold, PAINT, 10); },
  /* plates of rust that let the heat go, thin and high; between them it is always shade */
  fin(o, b) { const [l, w] = size(b), h = b.y1, put = along(o, b), n = Math.max(2, Math.round(l / .2)); put(0, l, 0, .2, 0, w, K.iron); put(0, l, h - .16, h, 0, w, K.rust); put(.1, l - .1, .2, h - .16, w / 2 - .1, w / 2 + .1, shade(K.violet, .7)); for (let i = 0; i < n; i++) { const a = l * (i + .5) / n; put(a - .025, a + .025, .2, h - .16, .02, w - .02, shade(some(b, i, [K.rust, hex('#9a5a36'), hex('#7a4030'), K.violet]), .8 + luck(b, i) * .35), PAINT); } for (const y of [1.1, 2.4, 3.6]) for (const p of [w * .28, w * .72]) { const P = a => ends(b) ? [b.x0 + a, y, b.z0 + p] : [b.x0 + p, y, b.z0 + a]; pipe(o, P(0), P(l), .06, K.copper, PAINT, 7); } },
  /* the bridge's missing piece once it has come down: ribbed plates between two blue beams */
  leaf() {},   // stands up or lies, so ridge-look.js draws it
  /* what the whole works was built around: a cage of black iron with gold bands under the roof. The melt behind its glass is drawn by ridge-look.js, it does not burn for ever */
  crucible(o, b) {
    const { x0, x1, z0, z1, y1: h } = b, x = (x0 + x1) / 2, z = (z0 + z1) / 2, r = (x1 - x0) / 2, k = .3826834, eight = (y0, y1, q, col, m = PAINT) => { for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4, c = (i + 1.5) * Math.PI / 4, R = q / Math.cos(Math.PI / 8), P = [[a, y0], [a, y1], [c, y1], [c, y0]].map(([t, y]) => [x + Math.cos(t) * R, y, z + Math.sin(t) * R]), n = (i + 1) * Math.PI / 4; quad(o, ...P, [Math.cos(n), 0, Math.sin(n)], col, m); } };
    eight(.5, h - 1.6, r * .86, hex('#241a12'), POLISH); turn(o, x, z, [[0, r * .34, K.black], [.0, r * .5, K.black], [.5, r * .94, K.black], [.72, r, K.gold], [.95, r, K.gold], [1, r * .86, K.black]], 24); turn(o, x, z, [[h - 1.6, r * .86, K.black], [h - 1.55, r, K.gold], [h - 1.25, r, K.black], [h, r * .7, K.black]], 24); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4, c = Math.cos(a) * r * .95, s = Math.sin(a) * r * .95; pipe(o, [x + c, .8, z + s], [x + c, h - 1.3, z + s], .09, K.black, PAINT, 6); } for (const y of [2.2, 3.7, 5.1]) if (y < h - 1.8) turn(o, x, z, [[y, r * .93, K.gold], [y, r * .97, K.gold], [y + .12, r * .97, K.gold], [y + .12, r * .93, K.gold]], 24);
    for (const s of [-1, 1]) for (const q of [-1, 1]) pipe(o, [x + s * r * .6, h - 1.2, z + q * r * .6], [x + s * r * .95, h, z + q * r * .95], .1, K.black, PAINT, 6);
  },
};
const OPEN = new Set(['ridge-gate', 'ridge-roofs', 'ridge-bridge', 'ridge-cut', 'ridge-fins']);
/* the lowest metre of a wall. Outside a plinth of darker stone; inside the strong colour of the place with a line over it */
function foot(put, f, tint, id) {
  const w = LOOK[id]?.wall || [K.chalk, STONE]; if (id === 'ridge-cut' || id === 'ridge-pipes') { put(f, f + .3, [shade(w[0], .7), w[1]], .02); put(f + .3, f + 1.28, w); return; } if (id === 'ridge-cellar') { put(f, f + .5, [hex('#dce8ec'), 0], .03); put(f + .5, f + 1.28, w); return; }
  if (OPEN.has(id)) { put(f, f + .42, [{ 'ridge-gate': hex('#8d897d'), 'ridge-fins': K.iron }[id] || hex('#8f989c'), STONE], .02); put(f + .42, f + 1.2, w); put(f + 1.2, f + 1.28, id === 'ridge-roofs' || id === 'ridge-bridge' ? [K.cobalt, PAINT] : w); return; }
  const c = { 'ridge-boiler': [K.copper, PAINT], 'ridge-receiver': [hex('#b8bcb8'), TILE], 'ridge-gallery': [hex('#35466e'), PAINT], 'ridge-salt': [K.rose, TILE], 'ridge-hall': [hex('#2b2a28'), PAINT] }[id] || [tint, PAINT], line = { 'ridge-boiler': hex('#5a2c1c'), 'ridge-receiver': K.ember, 'ridge-gallery': K.silver, 'ridge-salt': K.white, 'ridge-hall': K.gold }[id] || K.white; put(f, f + .12, [K.black, PAINT], .015); put(f + .12, f + 1.16, c); put(f + 1.16, f + 1.28, [line, PAINT], .01);
}
export const ridgeDress = {
  ...factoryDress, look: LOOK, plain: { wall: [hex('#c2c2bb'), STONE], floor: [hex('#a5a49c'), SLAB] }, made: { ...DRAW, ...MADE, ...OWN }, hang: HANG, glass: quayDress.glass, crown: undefined, foot, extras: rooms, metal: METAL,
  body: { ...BODY, crate: [.34, .30, .25], stack: [.36, .36, .36], tank: [.42, .42, .42], boiler: [.34, .13, .06], truck: [.4, .4, .38], rock: [.42, .30, .14], salt: [.70, .78, .80], vat: [.60, .36, .34], mould: [.10, .07, .03], fin: [.17, .08, .06], column: [.24, .22, .2], frame: [.2, .26, .34], leaf: [.26, .3, .33], mirror: [.12, .1, .06], crucible: [.10, .06, .03], post: [.2, .14, .05], roof: [.34, .34, .33], step: [.24, .25, .26] },
  paint: { ...factoryDress.paint, sill: K.chalk, top: hex('#c9c9c2'), deckUnder: [hex('#a9a7a0'), STONE], lidUnder: [hex('#a3978a'), STONE], deckEdge: K.iron, lidEdge: K.iron, step: hex('#77838b'), treads: [hex('#98a1a6'), hex('#848e94')], hand: K.sky, bar: K.iron, roof: [hex('#9a9890'), STONE], hole: K.iron, frame: hex('#4d5a62'), low: K.ochre, slats: [K.steel, hex('#77848a')], sign: K.white, metal: PAINT },
  stuffs: true, wind: { cloth: 1, clouds: .5 }, out: { upland: true, back: ['alps_field', -.057], floor: [hex('#8b979d'), SLAB] }, top: [hex('#9a9f9f'), SLAB], shine: [], grade: { crisp: 1.1, roll: .22, much: 1.04, cold: [.97, 1, 1.03], warm: [1.02, 1, .98] },
};
