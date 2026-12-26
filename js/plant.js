/* The picture of a site: the building, its machines, stairs, railings, signs and lamps as one mesh, cut into squares
   (`parts`: { at, n and the box around it }) so that a lamp or the camera draws only what is near.
   Everything solid comes from the boxes of core/site.js; what is made of what, and what hangs out of reach and stops nobody (pipes,
   trusses, windows), comes from the dress of the place (dress-factory.js). Materials are the numbers of glsl.js. Every corner also
   knows where it lies on the sheet of traced light (core/site-trace.js). Glass and loose cover are meshes of their own. */
import { UP, BASE, zoneAt } from './core/site.js';
import { SIZE } from './core/rooms.js';
import { spot, holes as openings } from './core/site-trace.js';
import { box, quad, hex, C, SHEET, LID } from './shapes.js';
import { DRAW, pipe, disc } from './house.js';
import { factoryDress } from './dress-factory.js';
import { instituteDress } from './dress-institute.js';
import { quayDress } from './dress-quay.js';
import { cisternDress } from './dress-cistern.js';
import { crossdockDress } from './dress-crossdock.js';
import { provingDress } from './dress-proving.js';
import { greyDress } from './dress-greyfield.js';
import { freightDress } from './dress-freight.js';
import { ridgeDress } from './dress-ridge.js';
import { marrowDress } from './dress-marrow.js';
import { vantryDress } from './dress-vantry.js';
import { arkDress } from './dress-ark.js';

const DRESS = { factory: factoryDress, institute: instituteDress, quay: quayDress, cistern: cisternDress, crossdock: crossdockDress, proving: provingDress, greyfield: greyDress, freight: freightDress, ridge: ridgeDress, marrow: marrowDress, vantry: vantryDress, ark: arkDress };
export const dressOf = place => DRESS[place];
const SQUARE = 11, EDGE = 1.1, FEET = 1.2;
const dark = hex('#24282b'), iron = hex('#4a5157'), grey = hex('#8d8a82');

/* How a box of the tracer gives light back: the mean colour of what is drawn there */
const MEAN = { 5: .78, 6: .78, 10: .74, 11: .72, 16: .8, 7: .85, 9: .85, 8: .85, 19: .9, 21: .95, 15: .8, 22: .8, 23: .86, 24: .72, 25: .72, 26: .85, 27: .82, 28: .8, 29: .74 };
export function tone(level, b, side, at) {
  const D = dressOf(level.place), L = D.look[zoneAt(level.zones, at)] || D.plain, of = ([c, m]) => c.map(v => v * MEAN[m]); if (b.kind === 'ground' || ['earth', 'deck', 'lid'].includes(b.kind) && side === 3) return of(L.floor); if (['wall', 'sill', 'earth'].includes(b.kind)) return of(L.wall); return D.body[b.kind] || (b.kind === 'deck' || b.kind === 'lid' ? [.12, .12, .115] : D.metal); }

/* Everything that never changes, in small steps: yields now and then, and gives the meshes back at the end */
export function* planting(level, survey) {
  const dress = dressOf(level.place), { look: LOOK, plain: PLAIN, paint } = dress, tints = Object.fromEntries(level.plan.zones.map(z => [z.id, hex(z.tint)])), FLOORS = level.plan.floors || [BASE, 0, UP], M = paint.metal || 8;
  const lots = new Map(), ink = new Map(), panes = new Map(), lot = (map, x, z) => { const key = Math.floor((x + 22.01) / SQUARE) + 1000 * Math.floor((-z + 5) / SQUARE); let o = map.get(key); if (!o) map.set(key, o = []); return o; }, at = b => lot(lots, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
  const floors = level.solid.filter(b => ['earth', 'lid', 'deck'].includes(b.kind)), stands = (x, y, z) => y === BASE ? !floors.some(b => b.kind === 'earth' && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) : floors.some(b => Math.abs(b.y1 - y) < .01 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1), look = id => LOOK[id] || PLAIN;
  const near = (x, y, z) => zoneAt(level.zones, { x, y, z });
  /* writes for everything drawn since the last call where it lies on the sheet: on the side of box `i` that looks the same way.
     2 the side of a building part itself, shadows and all; 1 something on a machine: only the bounced light fits it; 0 nothing fits */
  const spots = new Map(), FLAT = new Set(['wall', 'sill', 'roof', 'earth', 'deck', 'lid', 'step', 'ground']), tag = (i, map = lots) => { for (const o of map.values()) { let l = spots.get(o); if (!l) spots.set(o, l = []); for (let k = l.length / 3 * 10; k < o.length; k += 30) {
    const a = i < 0 ? -1 : [0, 1, 2].find(a => Math.abs(o[k + 3 + a]) > .99) ?? -1, side = a * 2 + +(o[k + 3 + a] > 0), c = a < 0 ? null : survey.sheet.of.get(i * 6 + side), sure = c && FLAT.has(survey.boxes[i].kind) ? 2 : 1; for (const j of [k, k + 10, k + 20]) { if (!c) { l.push(0, 0, 0); continue; } const p = [o[j], o[j + 1], o[j + 2]], [u, v] = a === 0 ? [p[2], p[1]] : a === 1 ? [p[0], p[2]] : [p[0], p[1]]; l.push(...spot(survey.sheet, c, u, v), sure); } } } };
  const number = new Map(); survey.boxes.forEach((b, i) => { if (b.from && !number.has(b.from)) number.set(b.from, i); });
  /* a flat rectangle, by corner and the two ways along it */
  const plane = (o, x0, x1, y, z0, z1, up, [col, m]) => up ? quad(o, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [0, 1, 0], col, m) : quad(o, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0], col, m);
  const upright = (o, axis, c, s, a, b, y0, y1, [col, m]) => { if (y1 - y0 < .001) return; const p = axis === 'x' ? [[c, y0, a], [c, y0, b], [c, y1, b], [c, y1, a]] : [[a, y0, c], [b, y0, c], [b, y1, c], [a, y1, c]]; quad(o, ...((axis === 'x') === (s < 0) ? p : [p[1], p[0], p[3], p[2]]), axis === 'x' ? [s, 0, 0] : [0, 0, s], col, m); };
  /* the side of a wall, a column of it at a time: what is painted depends on the area in front of it and on where its floors are */
  const side = (axis, c, s, a, b, y0, y1, plain) => {
    let run = null; const cuts = [a]; for (let q = Math.floor(a / EDGE + 1.001) * EDGE; q < b - .01; q += EDGE) cuts.push(q); cuts.push(b);
    const flush = () => { if (!run) return; const [u, v, , bands] = run, mid = (u + v) / 2, o = lot(lots, axis === 'x' ? c : mid, axis === 'x' ? mid : c); for (const [p, q, look, out] of bands) { upright(o, axis, c + s * out, s, u, v, p, q, look); if (out) { const w = c + s * out, lip = axis === 'x' ? [Math.min(c, w), Math.max(c, w), u, v] : [u, v, Math.min(c, w), Math.max(c, w)]; plane(o, lip[0], lip[1], q, lip[2], lip[3], true, look); plane(o, lip[0], lip[1], p, lip[2], lip[3], false, look); } } run = null; };
    for (let i = 0; i + 1 < cuts.length; i++) {
      const m = (cuts[i] + cuts[i + 1]) / 2, x = axis === 'x' ? c + s * .4 : m, z = axis === 'x' ? m : c + s * .4, bands = []; let y = y0;
      const crown = dress.crown || [Infinity], feet = plain ? [] : FLOORS.filter(f => f + 2 > y0 && f < y1 - .01 && stands(x, f, z)), put = (p, q, look, out = 0) => { p = Math.max(p, y0); q = Math.min(q, y1); if (q - p > .001) bands.push([p, q, look, out]); };
      for (const [k, f] of feet.entries()) { const id = near(x, f + .5, z), next = feet[k + 1] ?? Infinity, l = look(id); if (!k) put(y0, f, look(near(x, y0 + .3, z)).wall); if (id) { dress.foot(put, f, tints[id], id); } else put(f, f + FEET + .08, PLAIN.wall); put(f + FEET + .08, Math.min(next, crown[0]), l.wall); if (next === Infinity) put(crown[0], y1, crown[1]); }
      if (!feet.length) put(y0, y1, look(near(x, Math.max(y0, BASE) + .2, z)).wall); const key = JSON.stringify(bands); if (run && run[2] === key) run[1] = cuts[i + 1]; else { flush(); run = [cuts[i], cuts[i + 1], key, bands]; }
    }
    flush();
  };
  const chunks = b => { const xs = [b.x0], zs = [b.z0]; for (let x = Math.ceil((b.x0 + 22) / SQUARE + .001) * SQUARE - 22; x < b.x1 - .01; x += SQUARE) xs.push(x); for (let z = Math.ceil((b.z0 - 5) / SQUARE + .001) * SQUARE + 5; z < b.z1 - .01; z += SQUARE) zs.push(z); xs.push(b.x1); zs.push(b.z1); const out = []; for (let i = 0; i + 1 < xs.length; i++) for (let k = 0; k + 1 < zs.length; k++) out.push({ ...b, x0: xs[i], x1: xs[i + 1], z0: zs[k], z1: zs[k + 1] }); return out; };
  /* the top of a floor, square by square of 1.1 m where it lies in several areas */
  const under = (id, y) => LOOK[id] || y > UP + 1 && dress.out || PLAIN;   // a high floor that belongs to no area lies in the open
  const tread = b => { const id = p => near(p[0], b.y1 + .3, p[1]) || '', X = (b.x0 + b.x1) / 2, Z = (b.z0 + b.z1) / 2, all = new Set([[b.x0 + .2, b.z0 + .2], [b.x1 - .2, b.z0 + .2], [b.x0 + .2, b.z1 - .2], [b.x1 - .2, b.z1 - .2], [X, Z]].map(id)); if (all.size === 1) { plane(at(b), b.x0, b.x1, b.y1, b.z0, b.z1, true, under(id([X, Z]), b.y1).floor); return; }
    const cut = (p, q) => { const c = [p]; for (let v = Math.floor(p / EDGE + 1.001) * EDGE; v < q - .01; v += EDGE) c.push(v); c.push(q); return c; }, xs = cut(b.x0, b.x1), zs = cut(b.z0, b.z1); for (let i = 0; i + 1 < xs.length; i++) for (let k = 0; k + 1 < zs.length; k++) plane(at(b), xs[i], xs[i + 1], b.y1, zs[k], zs[k + 1], true, look(id([(xs[i] + xs[i + 1]) / 2, (zs[k] + zs[k + 1]) / 2]), b.y1).floor); };

  let count = 0;   for (const b of level.solid) {
    if (b.kind === 'roof' || b.loose) continue; if (++count % 24 === 0) yield; const o = at(b), { kind, x0, x1, y0, y1, z0, z1 } = b;
    /* where a wall ends in the plane of a floor or of its underside, as at every door of an upper level, the floor is seen: the wall ends a hair before it */
    if (kind === 'wall' || kind === 'sill') { const meets = (side, y) => floors.some(f => Math.abs(f[side] - y) < .001 && f.x0 < x1 && f.x1 > x0 && f.z0 < z1 && f.z1 > z0) ? LID : 0; side('x', x0, -1, z0, z1, y0, y1); side('x', x1, 1, z0, z1, y0, y1); side('z', z0, -1, x0, x1, y0, y1); side('z', z1, 1, x0, x1, y0, y1); plane(o, x0, x1, y1 - meets('y1', y1), z0, z1, true, [kind === 'sill' ? paint.sill : paint.top, M]); plane(o, x0, x1, y0 + meets('y0', y0), z0, z1, false, PLAIN.wall); }
    else if (kind === 'under') { box(o, x0 - .03, y0, z0 - .03, x1 + .03, y0 + .14, z1 + .03, paint.low, M); for (let y = y0 + .14, i = 0; y < y1 - .01; y += .12, i++) { const s = (i % 2) * .03; box(o, x0 + (z1 - z0 > x1 - x0 ? s : 0), y, z0 + (z1 - z0 > x1 - x0 ? 0 : s), x1 - (z1 - z0 > x1 - x0 ? s : 0), Math.min(y1, y + .12), z1 - (z1 - z0 > x1 - x0 ? 0 : s), paint.slats[1 - i % 2], M); } }
    else if (kind === 'earth') { for (const q of chunks(b)) tread(q); for (const [a, c, s, p, q] of [['x', x0, -1, z0, z1], ['x', x1, 1, z0, z1], ['z', z0, -1, x0, x1], ['z', z1, 1, x0, x1]]) side(a, c, s, p, q, BASE, y1); }
    else if (kind === 'deck' || kind === 'lid') { for (const q of chunks(b)) { tread(q); plane(at(q), q.x0, q.x1, y0, q.z0, q.z1, false, kind === 'lid' ? paint.lidUnder : paint.deckUnder); } for (const [a, c, s, p, q] of [['x', x0, -1, z0, z1], ['x', x1, 1, z0, z1], ['z', z0, -1, x0, x1], ['z', z1, 1, x0, x1]]) upright(o, a, c, s, p, q, y0, y1, [kind === 'lid' ? paint.lidEdge : paint.deckEdge, M]); }
    else if (kind === 'step') { const along = z1 - z0 < x1 - x0 ? 'z' : 'x'; box(o, x0, y0, z0, x1, y1 - .05, z1, paint.step, M); box(o, x0 - (along === 'x' ? .015 : 0), y1 - .05, z0 - (along === 'z' ? .015 : 0), x1 + (along === 'x' ? .015 : 0), y1, z1 + (along === 'z' ? .015 : 0), (Math.round((y1 - y0) / .179) % 2) ? paint.treads[0] : paint.treads[1], 16); }
    else if (kind === 'banister') { const { along, a, b: e, y0: ya, y1: yb } = b.slope, h = q => ya + (yb - ya) * (q - a) / (e - a), c = along === 'x' ? (z0 + z1) / 2 : (x0 + x1) / 2, [p, q] = along === 'x' ? [x0, x1] : [z0, z1], pt = (v, up) => along === 'x' ? [v, h(v) + up, c] : [c, h(v) + up, v]; for (const [up, r, col] of [[1, .035, paint.hand], [.55, .02, paint.bar]]) pipe(o, pt(p, up), pt(q, up), r, col, M, 6); const m = pt((p + q) / 2, 0); pipe(o, m, [m[0], m[1] + 1, m[2]], .025, paint.bar, 8, 6); }
    else if (kind === 'glass') dress.glass(o, lot(panes, (x0 + x1) / 2, (z0 + z1) / 2), b);
    else if (kind === 'rail' && dress.rail) dress.rail(o, lot(panes, (x0 + x1) / 2, (z0 + z1) / 2), b);
    else if (kind === 'rail') { const long = x1 - x0 > z1 - z0, l = long ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, pt = (q, y) => long ? [x0 + q, y, cz] : [cx, y, z0 + q], n = Math.max(1, Math.round(l / 1.2)); for (const [y, r, col] of [[y1 - .035, .035, paint.hand], [y0 + .55, .02, paint.bar]]) pipe(o, pt(0, y), pt(l, y), r, col, M, 6); for (let i = 0; i <= n; i++) { const q = Math.min(l - .03, Math.max(.03, l * i / n)); pipe(o, pt(q, y0), pt(q, y1 - .03), .028, iron, 8, 6); } long ? box(o, x0, y0, cz - .015, x1, y0 + .12, cz + .015, iron, 8) : box(o, cx - .015, y0, z0, cx + .015, y0 + .12, z1, iron, 8); }
    else furnish(o, b, dress, level);
    tag(number.get(b) ?? -1);
  }
  /* the roof around its holes (its upper side only stops the moon: a sheet without thickness would let it in along the walls), the edges of the holes and the bars across them */
  survey.boxes.forEach((b, i) => { if (b.kind === 'roof') for (const q of chunks(b)) plane(at(q), q.x0, q.x1, q.y0, q.z0, q.z1, false, paint.roof), plane(at(q), q.x0, q.x1, q.y1, q.z0, q.z1, true, dress.top || [dark, 8]); else if (b.kind === 'bar') box(at(b), b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, iron, 8); else return; tag(b.kind === 'bar' ? -1 : i); });
  for (const h of openings(level.plan)) { const y = level.solid.find(b => b.kind === 'roof' && h.x0 > b.x0 && h.x1 < b.x1 && h.z0 > b.z0 && h.z1 < b.z1).y0, o = at(h); for (const [a, c, d, e] of [[h.x0 - .1, h.z0 - .1, h.x0, h.z1 + .1], [h.x1, h.z0 - .1, h.x1 + .1, h.z1 + .1], [h.x0, h.z0 - .1, h.x1, h.z0], [h.x0, h.z1, h.x1, h.z1 + .1]]) box(o, a, y - .12, c, d, y + .3, e, paint.hole, M); } tag(-1);
  survey.boxes.forEach((b, i) => { if (b.kind !== 'ground') return; for (const q of chunks(b)) tread(q); tag(i); });   // the floor of the tunnels, the lowest one there is
  /* frames around the openings, and what is written over them: the area behind, on both sides */
  const plate = (axis, c, s, mid, y, w, row, dim = 0) => {
    const h = w / 4, f = c + s * .19, g = f + s * .004, o = axis === 'v' ? lot(lots, mid, f) : lot(lots, f, mid), q = axis === 'v' ? lot(ink, mid, f) : lot(ink, f, mid), e = 1 / SHEET.rows, v = 1 - row * e, back = [[0, v - e], [1, v - e], [1, v], [0, v]];
    axis === 'v' ? box(o, mid - w / 2 - .06, y - .04, Math.min(c + s * .15, f), mid + w / 2 + .06, y + h + .04, Math.max(c + s * .15, f), paint.sign, 0) : box(o, Math.min(c + s * .15, f), y - .04, mid - w / 2 - .06, Math.max(c + s * .15, f), y + h + .04, mid + w / 2 + .06, paint.sign, 0);
    const d = axis === 'v' ? s : -s, P = [[-1, y], [1, y], [1, y + h], [-1, y + h]].map(([k, yy]) => axis === 'v' ? [mid + d * k * w / 2, yy, g] : [g, yy, mid + d * k * w / 2]), n = axis === 'v' ? [0, 0, s] : [s, 0, 0]; for (const j of [0, 1, 2, 0, 2, 3]) q.push(...P[j], ...n, ...back[j], dim, 12);
  };
  for (const [axis, c, s, mid, y, w, to] of level.plan.signs || []) plate(axis, axis === 'v' ? -c : c, s, axis === 'v' ? mid : -mid, y, w, SHEET.areas[to]);   // over a way that is no door, like a stair down: [axis, the wall, the side of it (1: south or east), the middle, height, width, area]
  const strips = [];
  for (const h of level.holes) {
    const [axis, k] = h.wall.split(' '), c = axis === 'v' ? -k : +k, [a, b] = axis === 'v' ? [h.a, h.b] : [-h.b, -h.a], mid = (a + b) / 2, col = h.kind === 'under' ? paint.low : paint.frame, top = h.kind === 'under' ? h.y + SIZE.doorHigh : h.y1, put = (p, q, y0, y1, out = .21) => axis === 'v' ? box(lot(lots, mid, c), p, y0, c - out, q, y1, c + out, col, M) : box(lot(lots, c, mid), c - out, y0, p, c + out, y1, q, col, M);
    for (const p of [a, b]) put(p - .06, p + .06, h.y0, top + .06); put(a - .06, b + .06, top - .05, top + .06); if (h.kind === 'window' || h.kind === 'pane') { put(a, b, h.y0 - .02, h.y0 + .05, .2); continue; }
    for (const s of [-1, 1]) {
      const here = axis === 'v' ? near(mid, h.y + .5, c + s * .8) : near(c + s * .8, h.y + .5, mid), to = h.id === 'exit' ? s < 0 ? null : 'exit' : h.id === 'start' ? null : here === h.from ? h.to : h.from; if (!to || level.plan.unsigned?.includes(h.id) || level.plan.arena || to === 'exit' && level.plan.range) continue; const row = to === 'exit' ? SHEET.exit : SHEET.areas[to], px = axis === 'v' ? mid : c + s * .4, pz = axis === 'v' ? c + s * .4 : mid;
      strips.push({ to, axis, x: axis === 'v' ? mid : c + s * .2, z: axis === 'v' ? c + s * .2 : mid, y: top + .1 });
      const free = !level.solid.some(q => ['deck', 'roof', 'pipes'].includes(q.kind) && q.y0 < h.y + 3.95 && q.y1 > h.y + 3 && px > q.x0 - .2 && px < q.x1 + .2 && pz > q.z0 - .2 && pz < q.z1 + .2);
      if (free) plate(axis, c, s, mid, h.y + 3.24, 2.3, row); else { const w = 1.5, ok = q => q - w / 2 > (axis === 'v' ? level.bounds.x0 : level.bounds.z0) && ![...level.holes].some(t => t !== h && t.wall === h.wall && Math.abs(t.y - h.y) < 1 && (axis === 'v' ? q + w / 2 > t.a - .1 && q - w / 2 < t.b + .1 : -q + w / 2 > t.a - .1 && -q - w / 2 < t.b + .1)) && (axis === 'v' ? near(q - w / 2, h.y + .5, c + s * .8) === here && near(q + w / 2, h.y + .5, c + s * .8) === here : near(c + s * .8, h.y + .5, q - w / 2) === here && near(c + s * .8, h.y + .5, q + w / 2) === here), q = [b + .95, a - .95].find(ok); if (q !== undefined) plate(axis, c, s, q, h.y + 2.05, w, row); }
    }
  }
  dress.extras({ level, at: (x, z) => lot(lots, x, z), upright, glass: (x, z) => lot(panes, x, z), near, plate });
  /* lamps; the worn ones are drawn by the scene, because they stutter */
  for (const l of level.lamps) lampBody(lot(lots, l.x, l.z), l, level);
  tag(-1); level.lamps.forEach((l, i) => { const o = lot(lots, l.x, l.z), t = spots.get(o); for (let k = 0; k < o.length; k += 10) if (o[k + 9] === 17 && Math.hypot(o[k] - l.x, o[k + 1] - l.y, o[k + 2] - l.z) < .9) t[k / 10 * 3] = i; });   // the glass knows its lamp

  yield; const join = map => meshOf(map, spots), A = join(lots), B = join(ink), G = join(panes);
  return { data: A.data, parts: A.parts, uv: A.uv, ink: B.data, inkParts: B.parts, glass: G.data, glassParts: G.parts, strips };
}
export const plant = (level, survey) => { const g = planting(level, survey); for (;;) { const r = g.next(); if (r.done) return r.value; } };

/* a machine or a piece of furniture, by its kind */
function furnish(o, b, dress, level) {
  const { kind, y0, y1 } = b, f = dress.made[kind] || DRAW[kind]; if (!f) throw new Error(`no picture of ${kind}`); if (dress.hang.has(kind)) { f(o, b); return; }
  const own = []; f(own, { ...b, y0: 0, y1: y1 - y0 }, { L: { wall: grey, wallM: 5 }, high: level.high, floor: y0 }); for (let i = 1; i < own.length; i += 10) own[i] += y0; for (let i = 0; i < own.length; i += 5000) o.push(...own.slice(i, i + 5000));
}
/* the loose cover of one run: a small mesh of its own, so that nothing big is made when a run starts */
export function loosePicture(level) {
  const dress = dressOf(level.place), map = new Map(); for (const b of level.solid) if (b.loose) { const o = []; furnish(o, b, dress, level); map.set(b, o); } const { data, parts } = meshOf(map, null); return { data, parts };
}

/* the lists of corners of all squares as one, with the place on the sheet for each corner */
function meshOf(map, spots) { const parts = [], uv = [], n = [...map.values()].reduce((a, o) => a + o.length, 0), data = new Float32Array(n); let k = 0; for (const o of map.values()) { if (!o.length) continue; data.set(o, k); uv.push(spots?.get(o) || []); const q = { at: k / 10, n: o.length / 10, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 }; for (let i = 0; i < o.length; i += 10) { q.x0 = Math.min(q.x0, o[i]); q.x1 = Math.max(q.x1, o[i]); q.y0 = Math.min(q.y0, o[i + 1]); q.y1 = Math.max(q.y1, o[i + 1]); q.z0 = Math.min(q.z0, o[i + 2]); q.z1 = Math.max(q.z1, o[i + 2]); } parts.push(q); k += o.length; } return { data, parts, uv: new Float32Array(uv.flat()) }; }
function lampBody(o, l, level) {
  const { x, y, z } = l, glow = l.dead ? [.10, .10, .095] : l.colour.map(v => v * 6), glass = l.dead ? 9 : 17, over = level.solid.filter(b => (b.kind === 'roof' || b.kind === 'deck' || b.kind === 'lid') && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y0 > y).reduce((m, b) => Math.min(m, b.y0), level.high);
  if (l.kind === 'tube') { box(o, x - .11, y + .07, z - .8, x + .11, y + .14, z + .8, C.steel, 8); for (const s of [-.06, .06]) pipe(o, [x + s, y + .02, z - .74], [x + s, y + .02, z + .74], .022, glow, glass, 6); if (over - y > .2) for (const s of [-.6, .6]) pipe(o, [x, y + .1, z + s], [x, over, z + s], .012, dark, 8, 4); }
  else if (l.kind === 'cage') { box(o, x - .17, y + .06, z - .17, x + .17, y + .16, z + .17, iron, 8); pipe(o, [x, y - .03, z], [x, y + .08, z], .09, glow, glass, 10); if (over - y > .2) pipe(o, [x, y + .1, z], [x, over, z], .03, dark, 8, 5); }
  else { pipe(o, [x, y + .3, z], [x, over, z], .016, dark, 8, 4); const n = 16, r0 = .32, r1 = .07; for (let i = 0; i < n; i++) { const p = (j, r, h) => { const a = j / n * 6.28319; return [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; }, a = (i + .5) / n * 6.28319; quad(o, p(i, r0, .08), p(i, r1, .36), p(i + 1, r1, .36), p(i + 1, r0, .08), [Math.cos(a) * .7, .7, Math.sin(a) * .7], iron, 8); } const at = o.length; disc(o, x, y + .07, z, .26, glow); for (let i = at; i < o.length; i += 10) { o[i + 4] = -1; o[i + 9] = glass; } }
}
