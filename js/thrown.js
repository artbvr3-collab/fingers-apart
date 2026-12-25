/* What is to be seen of grenades: in the hand, on their way, the arc before the throw, and the blast. Reads the game, never changes it. */
import { lathe, box, hex, C } from './shapes.js';
import { FUSE, FLY } from './core/nades.js';
import { FRAG, SMOKE } from './core/heal.js';
import { cast } from './core/world.js';
import { clamp, lerp, smooth } from './core/util.js';

const OLIVE = hex('#59683a'), DARK = hex('#2c3322'), BAND = hex('#f2b820'), CAN = hex('#a9b4b8'), STEEL = hex('#8f999e'), IRON = hex('#33383c');
const LINE = { [FRAG]: [1.9, 1.05, .22], [SMOKE]: [.55, 1.35, 1.55] };   // the arc, by the kind of grenade
const EMBERS = 70, LIT = .55, LAST = 1.4, BIG = 1.2;   // glowing splinters of a blast; seconds its light and its smoke last; how much bigger than life a grenade is in the air, or nobody would find it

/* both stand upright around 0, about 12 cm high: a body with a band in the colour of its kind, a fuse, a lever down the side and a ring */
function fuse(o, y, r) { box(o, -.012, y, -.012, .012, y + .022, .012, STEEL); box(o, -.017, y + .018, -.012, r + .010, y + .027, .012, STEEL); box(o, r + .003, y - .062, -.009, r + .011, y + .022, .009, STEEL); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, b = (i + 1) / 8 * 6.2832, q = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)].map(v => v * .016); box(o, -.030 + Math.min(q[0], q[2]) - .002, y + .012 + Math.min(q[1], q[3]) - .002, -.004, -.030 + Math.max(q[0], q[2]) + .002, y + .012 + Math.max(q[1], q[3]) + .002, 0, BAND); } }
export function frag() { const p = [[0, -.052, DARK]]; for (let i = 0; i <= 10; i++) { const a = (i / 10 - .5) * 2.7, r = Math.cos(a) * .038, y = Math.sin(a) * .050 - .004; p.push([r * (i % 2 ? 1 : .90), y, i === 7 || i === 8 ? BAND : i % 2 ? OLIVE : DARK]); } p.push([.014, .046, STEEL], [.014, .058, STEEL], [0, .058, STEEL]); const o = lathe(p, 14); fuse(o, .054, .032); return o; }
export function can() { const c = hex('#1f9fb0'), o = lathe([[0, -.060, IRON], [.031, -.060, IRON], [.033, -.054, CAN], [.033, -.008, c], [.033, .016, CAN], [.033, .044, IRON], [.027, .050, IRON], [.014, .052, STEEL], [.014, .060, STEEL], [0, .060, STEEL]], 16); fuse(o, .056, .033); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4, x = Math.cos(a) * .022, z = Math.sin(a) * .022; box(o, x - .004, .048, z - .004, x + .004, .053, z + .004, [.01, .01, .01]); } return o; }
/* a flat ring on the floor, radius 1 */
function hoop(n = 40, w = .16) { const o = []; for (let i = 0; i < n; i++) { const p = [i, i + 1].flatMap(k => { const a = k / n * 6.28319; return [[Math.cos(a) * (1 - w), Math.sin(a) * (1 - w)], [Math.cos(a), Math.sin(a)]]; }); for (const j of [0, 1, 3, 0, 3, 2]) o.push(p[j][0], 0, p[j][1], 0, 1, 0, 1, 1, 1, 0); } return o; }
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(k => k / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dice = (a, b) => a + Math.random() * (b - a);
const stand = (at, up, s) => { const y = unit(up), x = unit(cross(Math.abs(y[1]) > .95 ? [1, 0, 0] : [0, 1, 0], y)), z = cross(x, y); return new Float32Array([...x.map(v => v * s), 0, ...y.map(v => v * s), 0, ...z.map(v => v * s), 0, ...at, 1]); };

export class Thrown {
  constructor(r, cap) { this.cap = cap; this.body = { [FRAG]: r.mesh(frag()), [SMOKE]: r.mesh(can()) }; this.ring = r.mesh(hoop()); this.reset(); }
  /* smoke and the fire of a blast, for gl-site.js; null: there is none. The first pictures of a run draw one that nobody can see: a program
     that is used for the first time stops the game for a moment */
  haze(nades, p) {
    if (!nades) return null; const me = [p.x, p.y + 1.1, p.z], puffs = this.blasts.map(b => { const k = b.t / LAST; return { at: [b.at[0], b.at[1] + .25 + b.t * .55, b.at[2]], r: .9 + 2.1 * (1 - Math.exp(-b.t * 11)) + b.t * .5, thick: 1.5 * (1 - smooth(.1, .85, k)), hot: 2.1 * Math.exp(-b.t * 6.5) }; });
    if (this.warm > 0 && !puffs.length) { this.warm--; puffs.push({ at: me, r: 3, thick: .02, hot: 0 }); } return nades.clouds.length || puffs.length ? { clouds: nades.clouds, puffs, me } : null;
  }
  reset() { this.warm = 3; this.blasts = []; this.embers = []; this.puffs = []; this.from = null; this.shown = 0; }
  put(items, i, at, up, s, alpha = 1) { items.push({ mesh: this.body[i], m: stand(at, up, s), size: [s, s, s], ...(alpha < .98 ? { alpha } : {}) }); }
  /* the small lamp on the head: a frag blinks faster and faster, a can only glows */
  lamp(items, i, at, up, s, t) { const p = unit(up), q = at.map((v, k) => v + p[k] * .076 * s), left = Math.max(0, FUSE - t), beat = lerp(.09, .42, left / FUSE), on = i === FRAG ? t === 0 ? .55 : (left / beat) % 1 > .5 ? 1 : .12 : .6, c = i === FRAG ? [4.5, .35, .12] : [.3, 2.4, 2.9]; items.push({ mesh: this.cap, a: q, b: q, r: [.011 * s, .011 * s], glow: [...c.map(v => v * on), 1], noShadow: true }); return on; }

  event(e, pose) { if (e.name === 'toss') this.from = pose.palm?.at || null; if (e.name === 'blast') this.boom(e.at); }
  draw(items, flashes, eng, pose, cam, dt, own) {   // own: how much of the player is to be seen, nothing with the camera at the back of the head
    const N = eng.mode.nades; if (!N) return; const { nade } = eng.player, eye = [cam.x, cam.y, cam.z];
    this.held(items, nade, pose, own);
    this.shown = nade && nade.t > .12 ? Math.min(1, this.shown + dt / .14) : 0; if (this.shown) this.arc(items, N.arc(nade.i), LINE[nade.i], this.shown, eye);
    for (const n of N.live) {
      const p = N.at(n), k = n.t < .11 && this.from && !n.mate ? smooth(0, .11, n.t) : 1, at = k < 1 ? p.map((v, i) => lerp(this.from[i], v, k)) : p, flat = Math.hypot(n.v.x, n.v.z); if (flat > .05) n.way = [n.v.x / flat, n.v.z / flat]; const [x, z] = n.way || [1, 0], low = n.floor && Math.abs(n.v.y) < .6, a = 1.1 - n.t * 13, up = low ? [-z, .12, x] : [Math.cos(a) * x, Math.sin(a), Math.cos(a) * z];
      const far = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]), c = LINE[n.i], seen = smooth(.9, 1.7, far); if (seen < .05) continue;
      this.put(items, n.i, low ? [at[0], at[1] - FLY.r + .042, at[2]] : at, up, BIG, seen); if (seen < .9) continue; const on = this.lamp(items, n.i, at, up, BIG, n.t);
      if (!n.rest && n.was) { const v = Math.hypot(n.v.x, n.v.y, n.v.z), l = Math.min(n.t, .055), tail = at.map((q, i) => q - [n.v.x, n.v.y, n.v.z][i] * l); if (v > 2) items.push({ mesh: this.cap, a: tail, b: at, r: [.004, .012 + far * .0012], glow: [...c, 1], alpha: .34, noShadow: true }); }
      if (n.i === FRAG) items.push({ mesh: this.cap, a: at, b: at, r: Array(2).fill(.045 + far * .004), glow: [3, .3, .1, 1], alpha: .28 * on, noShadow: true });
    }
    this.fire(items, flashes, dt);
  }
  /* one in a hand */
  held(items, nade, pose, own = 1) { if (pose.palm && nade && own > .05) { this.put(items, nade.i, pose.palm.at, pose.palm.up, 1.25, own); if (own > .9) this.lamp(items, nade.i, pose.palm.at, pose.palm.up, 1.25, 0); } }
  /* dashes along the way, as thick on the screen near by as far away, and a ring where it ends */
  arc(items, { at, end }, c, k, eye) {
    let run = 0, dash = 0, from = null; const put = (a, b) => { const far = Math.hypot(b[0] - eye[0], b[1] - eye[1], b[2] - eye[2]), r = Math.min(.0035 + far * .0014, far * .0026); items.push({ mesh: this.cap, a, b, r: [r, r], glow: [...c, 1], alpha: .82 * k * smooth(.25, 1.1, run) * smooth(.7, 1.6, far) * (1 - .55 * clamp((run - 9) / 14, 0, 1)), noShadow: true }); };
    for (let i = 1; i < at.length; i++) { const a = at[i - 1], b = at[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); run += l; dash += l; from ??= a; const long = .20 + run * .012; if (dash > long) { put(from, b); from = null; dash = -long * .8; } else if (dash < 0) from = null; }
    const low = cast(end[0], end[1], end[2], 0, -1, 0, 3), y = low < 2.9 ? end[1] - low + .03 : end[1], s = .30 + Math.hypot(end[0] - eye[0], end[2] - eye[2]) * .012; for (const [r, w] of [[s, .9], [s * .34, .9]]) items.push({ mesh: this.ring, m: new Float32Array([r, 0, 0, 0, 0, 1, 0, 0, 0, 0, r, 0, end[0], y, end[2], 1]), size: [r, 1, r], glow: [...c, 1], alpha: w * k, noShadow: true });
  }

  boom({ x, y, z }) {
    const top = cast(x, y, z, 0, 1, 0, 1.2) - .15, low = y - cast(x, y, z, 0, -1, 0, 6); this.blasts.push({ at: [x, y, z], lamp: [x, y + Math.max(.1, top), z], t: 0 });
    for (let i = 0; i < EMBERS; i++) { const a = dice(0, 6.283), up = dice(.05, 1), v = dice(5, 17), flat = Math.sqrt(1 - up * up * .8); this.embers.push({ p: [x, y + .1, z], v: [Math.cos(a) * flat * v, up * v * .75, Math.sin(a) * flat * v], t: 0, life: dice(.35, 1.1), low, r: dice(.010, .024) }); }
  }
  fire(items, flashes, dt) {
    this.blasts = this.blasts.filter(b => { b.t += dt; if (b.t > LAST) return false; if (b.t > LIT) return true; const k = b.t < .05 ? 1 : Math.exp(-(b.t - .05) * 9), hot = Math.exp(-b.t * 12); flashes.unshift({ at: b.lamp, dir: [0, -1, 0], reach: 19, colour: [150, 78 + 30 * hot, 26 + 40 * hot].map(v => v * k), big: true }); return true; });
    this.embers = this.embers.filter(e => { e.t += dt; if (e.t > e.life) return false; e.v[1] -= 13 * dt; const drag = Math.exp(-1.6 * dt); for (let i = 0; i < 3; i++) { e.v[i] *= drag; e.p[i] += e.v[i] * dt; } if (e.p[1] < e.low + .03) { e.p[1] = e.low + .03; e.v[1] *= -.35; e.v[0] *= .6; e.v[2] *= .6; } const k = 1 - e.t / e.life; items.push({ mesh: this.cap, a: e.p, b: e.p.map((v, i) => v - e.v[i] * .022), r: [e.r * (.4 + .6 * k), e.r * .25], glow: [5 * k + .6, 2.3 * k * k + .12, .7 * k * k * k, 1], noShadow: true }); return true; });
  }
}
