/* What moves in the contests for two and is no part of the building: the car of the goods lift and the trophies somebody carries, the drill on its cell, the lights over the shutters
   of the ship. Only drawn: all of it follows the record (core/bout.js), nobody can walk into it. Marks of the corners: 0 plain, 2 shines by itself (yard-shapes.js says why no others). */
import { box, hex } from './shapes.js';
import { pipe, disc } from './house.js';
import { FAR, LANDINGS, LIFT } from './core/bout.js';
import { smooth } from './core/util.js';

const GILT = hex('#d9a441'), OLD = hex('#8a6424'), DARK = hex('#23292d'), STEEL = hex('#8d979c'), ORANGE = hex('#d9641e'), CREAM = hex('#d9cba9'), WINE = hex('#4f1a24');
const WARM = [2.6, 1.7, .7], MINT = [.15, 2.4, .9, 1], CORAL = [2.8, .5, .22, 1], AMBER = [2.6, 1.3, .2, 1], TRAVEL = 3, SHOWN = 7;   // seconds the car is on its way in sight; trophies drawn at most

/* the car, one metre wide here and drawn as wide as its shaft, its origin in the middle of its floor: panels that glow, a frame of brass, a rail */
const car = w => { const o = [], a = w / 2; box(o, -a, 0, -a, a, .1, a, OLD, 0); box(o, -a, 2.3, -a, a, 2.4, a, GILT, 0); box(o, -a + .02, .1, -a + .02, a - .02, 2.3, a - .02, WINE, 0); for (const s of [-1, 1]) for (const [p, q] of [[-a * .8, -.05], [.05, a * .8]]) { box(o, s > 0 ? a - .03 : -a + .005, .5, p, s > 0 ? a - .005 : -a + .03, 2.05, q, WARM, 2); box(o, p, .5, s > 0 ? a - .03 : -a + .005, q, 2.05, s > 0 ? a - .005 : -a + .03, WARM, 2); }
  for (const s of [-1, 1]) for (const c of [-1, 1]) box(o, s * (a - .04) - .04, .1, c * (a - .04) - .04, s * (a - .04) + .04, 2.3, c * (a - .04) + .04, GILT, 0); return o; };
/* a cup with two handles, 20 cm high */
const cup = () => { const o = []; box(o, -.05, 0, -.05, .05, .035, .05, DARK, 0); pipe(o, [0, .035, 0], [0, .08, 0], .014, GILT, 0, 8); pipe(o, [0, .075, 0], [0, .11, 0], .035, GILT, 0, 10); pipe(o, [0, .11, 0], [0, .2, 0], .055, GILT, 0, 12); pipe(o, [0, .19, 0], [0, .205, 0], .062, hex('#f2cf7a'), 0, 12); disc(o, 0, .204, 0, .05, [1.3, .8, .25], 2); for (const s of [-1, 1]) { pipe(o, [s * .05, .18, 0], [s * .09, .165, 0], .008, GILT, 0, 5); pipe(o, [s * .09, .165, 0], [s * .055, .12, 0], .008, GILT, 0, 5); } return o; };
/* the drill: a frame that clamps onto the lid of a cell, the motor over it, the lamp on top. The origin lies on the lid; the bit is a mesh of its own, because it turns */
const drill = () => { const o = []; for (const s of [-1, 1]) for (const c of [-1, 1]) { box(o, s * .5 - .1, 0, c * .5 - .1, s * .5 + .1, .09, c * .5 + .1, DARK, 0); pipe(o, [s * .5, .05, c * .5], [s * .2, .95, c * .2], .045, STEEL, 0, 7); } box(o, -.27, .86, -.27, .27, 1.02, .27, DARK, 0); box(o, -.2, 1.02, -.2, .2, 1.5, .2, ORANGE, 0); for (let i = 0; i < 5; i++) box(o, -.21, 1.08 + i * .08, -.21, .21, 1.11 + i * .08, .21, DARK, 0); for (const s of [-1, 1]) { pipe(o, [s * .2, 1.2, 0], [s * .42, 1.2, 0], .025, STEEL, 0, 6); pipe(o, [s * .42, 1.1, 0], [s * .42, 1.32, 0], .035, DARK, 0, 7); } box(o, -.08, 1.5, -.08, .08, 1.56, .08, DARK, 0); return o; };
const bit = () => { const o = []; pipe(o, [0, -.1, 0], [0, .9, 0], .05, STEEL, 0, 8); for (let i = 0; i < 14; i++) { const a = i * .9, c = Math.cos(a), s = Math.sin(a); box(o, c * .06 - .025, i * .065 - .1, s * .06 - .025, c * .06 + .025, i * .065 - .055, s * .06 + .025, i % 2 ? DARK : STEEL, 0); } return o; };

const KEPT = new WeakMap(), shapes = (r, key, make) => { let all = KEPT.get(r); if (!all) KEPT.set(r, all = {}); return all[key] ??= r.mesh(make()); };
const turned = (a, x, y, z, k = 1) => { const c = Math.cos(a) * k, s = Math.sin(a) * k; return new Float32Array([c, 0, s, 0, 0, k, 0, 0, -s, 0, c, 0, x, y, z, 1]); };

/* once a frame; scene: for its renderer and its plain block. level.plan.bout says where all of it is */
export function boutThings(items, scene, eng, flashes, calm = false) {
  const { mode, level, player: P } = eng, { bout: l, ages, goal } = mode, { r, cap2 } = scene, T = performance.now() / 1000, beat = calm ? 1 : .5 + .5 * Math.sin(T * 5), slab = (x, y, z, sx, sy, sz, more) => items.push({ mesh: cap2, m: new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, x, y, z, 1]), size: [sx, sy, sz], noShadow: true, ...more });
  if (l.kind === 'front') {   // over each shutter whose it is: the way to the own end, or the way to theirs
    const now = FAR - 1 + l.front; goal.gates.forEach((ids, i) => { const own = (i < now) === mode.host; for (const g of level.gates) if (ids.includes(g.id)) { const { x0, x1, z0, z1, y1 } = g.box, x = (x0 + x1) / 2; for (const s of [-1, 1]) slab(x, y1 + .14, s > 0 ? z1 + .05 : z0 - .05, (x1 - x0) * .8, .07, .05, { glow: own ? MINT : CORAL }); } }); return;
  }
  if (l.kind === 'lift') {
    const { away, stay } = LIFT, runs = l.phase === 'fight', { no, at, here } = l.lift, top = level.high - 2.6, shaft = i => { const p = mode.spot(goal.lifts[i]), b = level.solid.find(q => q.kind === 'shaft' && Math.hypot((q.x0 + q.x1) / 2 - p.x, (q.z0 + q.z1) / 2 - p.z) < 1); return { ...p, x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, sx: b.x1 - b.x0, sz: b.z1 - b.z0 }; }, put = (i, k) => { const p = shaft(i); items.push({ mesh: shapes(r, 'car', () => car(1)), m: new Float32Array([p.sx - .26, 0, 0, 0, 0, 1, 0, 0, 0, 0, p.sz - .26, 0, p.x, p.y + (top - p.y) * k + .02, p.z, 1]) }); };
    if (here) { put(at, 0); const p = shaft(at), { x: ex, z: ez } = P.p, d = Math.hypot(ex - p.x, ez - p.z) || 1, k = stay - ages.lift < 4 ? .55 + .45 * beat : 1; flashes.push({ at: [p.x + (ex - p.x) / d * 1.3, p.y + 1.7, p.z + (ez - p.z) / d * 1.3], dir: [(ex - p.x) / d, -.2, (ez - p.z) / d], reach: 7, colour: [2.4 * k, 1.55 * k, .6 * k] }); }
    else if (runs) { if (away - ages.lift < TRAVEL) put(at, smooth(0, 1, (away - ages.lift) / TRAVEL)); if (no > 0 && ages.lift < TRAVEL && mode.left >= 0) put(mode.left, smooth(0, 1, ages.lift / TRAVEL)); }
    for (let i = 0; i < LANDINGS; i++) { const p = shaft(i), glow = i !== at ? null : here ? MINT : AMBER.map((v, k) => k < 3 ? v * (.35 + .65 * beat) : v); if (glow) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) slab(p.x + dx * (p.sx / 2 + .03), p.y + 2.45, p.z + dz * (p.sz / 2 + .03), dx ? .06 : p.sx * .7, .08, dz ? .06 : p.sz * .7, { glow }); }
    /* what they carry goes round them, at the height of the belt; from three on it shines */
    for (const [who, n, R, big] of [[P, l.carry[mode.me], .42, .7], [eng.mate, l.carry[mode.you], .5, 1.1]]) if (who && n && !(who.down > 0)) { const m = Math.min(n, SHOWN), { p } = who; for (let i = 0; i < m; i++) { const a = i / m * 6.28319 + (calm ? 0 : T * 1.3); items.push({ mesh: shapes(r, 'cup', cup), m: turned(a * 2, p.x + Math.cos(a) * R, p.y + .82 + Math.sin(T * 2.2 + i) * .03, p.z + Math.sin(a) * R, big) }); } if (n >= 3) flashes.push({ at: [p.x, p.y + 1, p.z], dir: [0, 1, 0], reach: 2.6, colour: [.7, .46, .14] }); }
    return;
  }
  if (!l.drill) { for (const c of goal.cells) { const p = mode.spot(c.at), y = level.solid.find(b => b.kind === 'pod' && Math.abs((b.x0 + b.x1) / 2 - p.x) < 1.2)?.y1 ?? 3; if (l.phase === 'fight') for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) slab(p.x + dx * .7, y + .02, p.z + dz * .7, dx ? .06 : 1.46, .04, dz ? .06 : 1.46, { glow: AMBER.map((v, k) => k < 3 ? v * .6 : v) }); } return; }
  const c = goal.cells.find(q => q.id === l.drill), p = mode.spot(c.at), y = level.solid.find(b => b.kind === 'pod' && Math.abs((b.x0 + b.x1) / 2 - p.x) < 1.2)?.y1 ?? 3, live = l.phase === 'fight', shake = live && !calm ? Math.sin(T * 90) * .006 : 0;
  items.push({ mesh: shapes(r, 'drill', drill), m: turned(0, p.x + shake, y, p.z) }, { mesh: shapes(r, 'bit', bit), m: turned(live ? T * 26 : 0, p.x + shake, y - .02, p.z) }); const glow = live ? CORAL.map((v, k) => k < 3 ? v * (.3 + .9 * beat) : v) : MINT; slab(p.x, y + 1.63, p.z, .16, .14, .16, { glow }); if (!live) return;
  /* sparks out of the hole, thrown by a rule and not by chance, so that a still picture is the same twice; the light of them and that of the lamp */
  for (let i = 0; i < (calm ? 6 : 18); i++) { const t = (T * 2.1 + i * .137) % 1, a = i * 2.4 + Math.floor(T * 2.1 + i * .137) * 1.7, v = .7 + (i * 7 % 5) * .16, at = k => [p.x + Math.cos(a) * v * k * 1.5, y + .06 + k * 1.5 - k * k * 3.4, p.z + Math.sin(a) * v * k * 1.5], q = at(t), e = at(Math.max(0, t - .05)); items.push({ mesh: scene.cap, a: e, b: q, r: [.012 * (1 - t) + .003, .004], glow: [3, 1.6 * (1 - t) + .4, .3, 1], noShadow: true }); }
  const k = calm ? .8 : .7 + .3 * Math.sin(T * 47) * Math.sin(T * 31); flashes.push({ at: [p.x, y + .5, p.z], dir: [0, 1, 0], reach: 6.5, colour: [2.6 * k, 1.35 * k, .5 * k] });
}
