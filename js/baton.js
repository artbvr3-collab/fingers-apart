/* What is to be seen of the shock baton (core/melee.js): a handle that throws out two steel tubes, blue sparks that jump around its head, the light of a
   hit and what crawls over whoever it has stunned. Reads the game, never changes it. */
import { lathe, hex } from './shapes.js';
import { clamp, lerp, smooth } from './core/util.js';

const GRIP = hex('#1b1f23'), STEEL = hex('#8f999e'), BRASS = hex('#c98a1e'), IRON = hex('#33383c'), BLUE = [.55, 2.7, 4.2], CORE = [2.4, 4.2, 5];
const TIP = .53, LIT = .16;   // metres from the hand to the head of the open baton; seconds the light of a hit lasts
/* three pieces along their own y, the hand is around 0: a handle, and two tubes that slide out of it */
const HANDLE = [[0, -.085, IRON], [.015, -.085, BRASS], [.017, -.078, BRASS], [.0155, -.070, GRIP], [.0145, .065, GRIP], [.0175, .070, STEEL], [.0175, .082, STEEL], [.012, .086, STEEL], [0, .086, STEEL]];
const TUBE = [[.0105, 0, STEEL], [.0105, .20, STEEL], [.012, .205, IRON], [.012, .215, IRON], [0, .215, IRON]], HEAD = [[.0075, 0, STEEL], [.0075, .19, STEEL], [.0135, .195, IRON], [.0135, .212, BRASS], [.0135, .222, IRON], [.0135, .238, BRASS], [.009, .248, IRON], [0, .250, IRON]];
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(k => k / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dice = r => (Math.random() * 2 - 1) * r;

export class Baton {
  constructor(r, cap) { this.cap = cap; this.parts = [HANDLE, TUBE, HEAD].map(p => r.mesh(lathe(p, 12))); this.reset(); }
  reset() { this.hits = []; this.trail = []; this.embers = []; }
  event(e) {
    if (e.name !== 'zap') return; const at = [e.at.x, e.at.y, e.at.z]; this.hits.push({ at, t: 0 });
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, v = 1.5 + Math.random() * 4.5; this.embers.push({ p: [...at], v: [Math.cos(a) * v, Math.random() * 4 - .8, Math.sin(a) * v], t: 0, life: .15 + Math.random() * .3 }); }
  }
  /* a spark: a bent line of light from a to b */
  arc(items, a, b, wild, r, k = 1) {
    let from = a; const n = 4; for (let i = 1; i <= n; i++) { const to = i === n ? b : a.map((v, j) => lerp(v, b[j], i / n) + dice(wild)); items.push({ mesh: this.cap, a: from, b: to, r: [r, r], glow: [...CORE.map(v => v * k), 1], noShadow: true }); from = to; }
  }
  /* bodies: { p, tall, daze } of everybody who may be stunned; own: how much of the player is to be seen; eye: the camera, near it nothing gets thick; still: less flicker for who asked for it */
  draw(items, flashes, rod, bodies, dt, own, still, eye = null) {
    if (rod && own > .05) {
      const { at, dir, open } = rod, y = unit(dir), x = unit(cross(Math.abs(y[1]) > .95 ? [1, 0, 0] : [0, 1, 0], y)), z = cross(x, y), out = [0, lerp(-.11, .08, open), lerp(-.13, .28, open)], where = d => at.map((v, i) => v + y[i] * d), solid = own < .98 ? { alpha: own } : {};
      this.parts.forEach((mesh, i) => items.push({ mesh, m: new Float32Array([...x, 0, ...y, 0, ...z, 0, ...where(out[i]), 1]), size: [1, 1, 1], ...solid }));
      const live = smooth(.7, 1, open) * smooth(.4, .3, rod.t); if (live > .02) {
        const head = where(TIP - .02), a = Math.random() * 6.28, side = r => x.map((v, i) => (v * Math.cos(a) + z[i] * Math.sin(a)) * r), low = where(TIP - .13); items.push({ mesh: this.cap, a: where(TIP - .05), b: where(TIP), r: [.018, .022], glow: [...BLUE, 1], alpha: .55 * live, noShadow: true });
        this.arc(items, low.map((v, i) => v + side(.014)[i]), head.map((v, i) => v + side(-.02)[i]), .022, .0026, live); if (!still) this.arc(items, head, head.map((v, i) => v + side(.09)[i] + y[i] * dice(.05)), .02, .002, live);
        flashes.push({ at: head, dir: y, reach: 3.2, colour: BLUE.map(v => v * .55 * live * (still ? .8 : .6 + .4 * Math.random())) }); this.trail.push({ at: head, t: 0 });
      }
    }
    /* the way of the head stays for a moment */
    for (let i = 1; i < this.trail.length; i++) { const p = this.trail[i - 1], q = this.trail[i], k = 1 - q.t / .09, far = eye ? Math.hypot(...q.at.map((v, j) => v - eye[j])) : 9, r = Math.min(.004 + .009 * k, far * .0045); if (k > 0 && q.t < p.t && p.t - q.t < .06 && own > .5) items.push({ mesh: this.cap, a: p.at, b: q.at, r: [r * .8, r], glow: [...BLUE.map(v => v * .7), 1], alpha: .42 * k * smooth(.5, 1.1, far), noShadow: true }); }
    this.trail = this.trail.filter(q => (q.t += dt) < .12);
    this.hits = this.hits.filter(q => { const k = 1 - q.t / LIT; q.t += dt; if (k <= 0) return false; flashes.unshift({ at: q.at, dir: [0, 1, 0], reach: 6, colour: BLUE.map(v => v * 3.2 * k * k) }); for (let i = 0; i < (still ? 2 : 6); i++) this.arc(items, q.at, q.at.map(v => v + dice(.42)), .05, .0035, k); return true; });
    this.embers = this.embers.filter(q => { q.t += dt; if (q.t > q.life) return false; q.v[1] -= 11 * dt; for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt; const k = 1 - q.t / q.life; items.push({ mesh: this.cap, a: q.p, b: q.p.map((v, i) => v - q.v[i] * .014), r: [.006 * k + .001, .002], glow: [...CORE.map(v => v * k), 1], noShadow: true }); return true; });
    for (const { p, tall, daze } of bodies) { const k = clamp(daze * 3, 0, 1), spot = () => { const a = Math.random() * 6.28, y = .35 + Math.random() * (tall - .45), r = .17 + Math.random() * .06; return [p.x + Math.cos(a) * r, p.y + y, p.z + Math.sin(a) * r]; }; for (let i = 0; i < (still ? 1 : 3); i++) { const a = spot(), b = spot().map((v, j) => lerp(a[j], v, .55)); this.arc(items, a, b, .04, .003, .8 * k); } }
  }
}
