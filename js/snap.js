/* What is to be seen of the snap hook (core/hook.js): the launcher in the hand, the hook on its way, the rope with its slack until it pulls, how it comes
   back, and a ring where it would hold. One of these for every player. Reads the game, never changes it. */
import { lathe, box, hex, quad } from './shapes.js';
import { SNAP } from './core/rope.js';
import { clamp, lerp, smooth } from './core/util.js';

const STEEL = hex('#8f999e'), IRON = hex('#33383c'), DARK = hex('#1b1f23'), RED = hex('#c8402a'), SUN = hex('#e0a51c'), ROPE = hex('#d9a92e');
const PARTS = 14, BACK = .18, SLACK = .55, HELD = [1.9, 1.6, .5], DEAD = [.7, .7, .75], CLAWS = 3;   // pieces of the rope; seconds the hook takes to come home; metres it sags at most; the ring: it holds, there is no charge for it
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(k => k / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], along = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/* a square rod from a to b */
function bar(o, a, b, r, q, c) {
  const z = unit(b.map((v, i) => v - a[i])), x = unit(cross(Math.abs(z[1]) > .9 ? [1, 0, 0] : [0, 1, 0], z)), y = cross(z, x), at = (p, s, u, v) => p.map((k, i) => k + (x[i] * u + y[i] * v) * s), neg = v => v.map(k => -k); for (const [u0, v0, u1, v1, n] of [[-1, -1, 1, -1, neg(y)], [1, -1, 1, 1, x], [1, 1, -1, 1, y], [-1, 1, -1, -1, neg(x)]]) quad(o, at(a, r, u0, v0), at(a, r, u1, v1), at(b, q, u1, v1), at(b, q, u0, v0), n, c);
}
/* a lathe lies along z, or along x */
export const lying = (o, axis, [dx, dy, dz] = [0, 0, 0]) => { const out = [...o]; for (let i = 0; i < out.length; i += 10) for (const k of [0, 3]) { const [x, y, z] = [out[i + k], out[i + k + 1], out[i + k + 2]], p = axis === 'z' ? [x, -z, y] : [y, -x, z]; for (let j = 0; j < 3; j++) out[i + k + j] = p[j] + (k ? 0 : [dx, dy, dz][j]); } return out; };
/* the hand is around the grip, just under 0; the rope comes out ahead, at z .17 */
export function launcher() {
  const o = []; box(o, -.017, -.13, -.030, .017, -.005, .018, DARK); box(o, -.024, -.006, -.075, .024, .040, .075, IRON); box(o, -.019, .040, -.055, .019, .050, .045, RED); box(o, -.004, -.055, .032, .004, -.006, .040, IRON); box(o, -.004, -.060, .018, .004, -.054, .040, IRON);
  o.push(...lying(lathe([[0, -.030, IRON], [.040, -.030, IRON], [.043, -.026, STEEL], [.043, -.020, STEEL], [.030, -.018, ROPE], [.030, .018, ROPE], [.043, .020, STEEL], [.043, .026, STEEL], [.040, .030, IRON], [0, .030, IRON]], 18), 'x', [0, -.002, -.085]));
  o.push(...lying(lathe([[0, .07, IRON], [.019, .07, IRON], [.019, .150, STEEL], [.024, .152, SUN], [.024, .166, SUN], [.012, .168, DARK], [0, .160, DARK]], 14), 'z', [0, .015, 0])); return o;
}
/* the tip is ahead, at z .07; folded, or the claws out */
function head(open) {
  const o = lying(lathe([[0, -.06, IRON], [.007, -.06, IRON], [.007, .02, STEEL], [.013, .024, STEEL], [.013, .042, STEEL], [.004, .070, STEEL], [0, .070, STEEL]], 10), 'z');
  for (let i = 0; i < CLAWS; i++) { const a = i / CLAWS * 6.28319 + .5, at = (r, z) => [Math.cos(a) * r, Math.sin(a) * r, z], [mid, tip] = open ? [at(.062, .004), at(.074, .052)] : [at(.017, -.018), at(.013, -.050)]; bar(o, at(.009, .034), mid, .0065, .006, STEEL); bar(o, mid, tip, .006, .0018, RED); } return o;
}
const hoop = (n = 36, w = .13) => { const o = []; for (let i = 0; i < n; i++) { const p = [i, i + 1].flatMap(k => { const a = k / n * 6.28319; return [[Math.cos(a) * (1 - w), Math.sin(a) * (1 - w)], [Math.cos(a), Math.sin(a)]]; }); for (const j of [0, 1, 3, 0, 3, 2]) o.push(p[j][0], 0, p[j][1], 0, 1, 0, 1, 1, 1, 0); } return o; };
const matrix = (at, y, z, s = 1) => { const x = cross(y, z); return new Float32Array([...x.map(v => v * s), 0, ...y.map(v => v * s), 0, ...z.map(v => v * s), 0, ...at, 1]); };
/* a frame that looks along d, upright as far as it can */
const looks = (at, d, s) => { const z = unit(d), x = unit(cross(Math.abs(z[1]) > .95 ? [1, 0, 0] : [0, 1, 0], z)); return matrix(at, cross(z, x), z, s); };

let shared = null;   // the meshes, once for a renderer
export class Snap {
  constructor(r, cap) { this.cap = cap; if (shared?.r !== r) shared = { r, body: r.mesh(launcher()), shut: r.mesh(head(false)), open: r.mesh(head(true)), ring: r.mesh(hoop()) }; this.mesh = shared; this.reset(); }
  reset() { this.home = null; this.was = null; this.seen = 0; }
  /* n: P.hook, tool: figure.js tells where the launcher is; own: how much of the player is to be seen; target: what it would hold now, ready: there is charge for it */
  draw(items, n, tool, dt, eye, own = 1, target = null, ready = true) {
    const { mesh } = this, solid = own < .98 ? { alpha: own } : {}, L = n?.line; if (tool && own > .05) items.push({ mesh: mesh.body, m: matrix(tool.at, tool.up, tool.dir), size: [1, 1, 1], noShadow: true, ...solid });
    /* where the hook is: on its way, there, on its way back, or in the launcher */
    if (L && tool) { const to = [L.to.x, L.to.y, L.to.z], k = clamp(L.t / L.fly, 0, 1); this.way = unit(to.map((v, i) => v - tool.mouth[i])); this.at = along(tool.mouth, to, k); this.rope(items, tool.mouth, this.at, L.pulls ? 0 : k < 1 ? .18 * k : SLACK * smooth(SNAP.wait, L.fly + .05, L.t), eye, own); this.home = { from: this.at, t: 0 }; this.hook(items, this.at, this.way, k >= .98); }
    else if (this.home) { this.home.t += dt; const k = this.home.t / BACK; if (k >= 1 || !tool) this.home = null; else { const at = along(this.home.from, tool.mouth, k * k); this.rope(items, tool.mouth, at, .25 * (1 - k), eye, own); this.hook(items, at, this.way, false); } }
    if (tool && !L && !this.home && own > .05) items.push({ mesh: mesh.shut, m: matrix(tool.mouth.map((v, i) => v + tool.dir[i] * .012), tool.up, tool.dir), size: [1, 1, 1], noShadow: true, ...solid });
    const shows = target && !target.why && !L; this.seen = clamp(this.seen + (shows ? dt : -dt) / .12, 0, 1); if (shows) this.last = target; if (this.seen > 0 && this.last && n) this.mark(items, this.last, eye, this.seen, ready);
  }
  hook(items, at, way, open) { items.push({ mesh: open ? this.mesh.open : this.mesh.shut, m: looks(at.map((v, i) => v - way[i] * .05), way, 1.5), size: [1.5, 1.5, 1.5] }); }
  /* it is a little thicker far away, or nobody would see it */
  rope(items, a, b, slack, eye, own) {
    const at = k => { const p = along(a, b, k); p[1] -= slack * 4 * k * (1 - k); return p; }; let p = a; const n = slack > .01 ? PARTS : 4; for (let i = 1; i <= n; i++) { const q = at(i / n), far = Math.min(...[p, q].map(v => Math.hypot(...v.map((c, j) => c - eye[j])))), r = Math.min(.008 + far * .0011, .002 + far * .012); if (own > .3 || i > 2) items.push({ mesh: this.cap, a: p, b: q, r: [r, r], tint: ROPE, noShadow: i % 2 > 0 && far > 6 }); p = q; }
  }
  mark(items, { to, axis, sign }, eye, k, ready) {
    const n = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[axis].map(v => v * sign), at = [to.x, to.y, to.z].map((v, i) => v + n[i] * (.012 - SNAP.r)), far = Math.hypot(...at.map((v, i) => v - eye[i])), s = .07 + far * .011, side = axis === 'y' ? [1, 0, 0] : [0, 1, 0], c = ready ? HELD : DEAD, x = cross(n, side);
    for (const [r, w] of [[s, .95], [s * .3, .95]]) items.push({ mesh: this.mesh.ring, m: new Float32Array([...x.map(v => v * r), 0, ...n, 0, ...side.map(v => v * r), 0, ...at, 1]), size: [r, 1, r], glow: [...c, 1], alpha: w * k * (ready ? 1 : .5), noShadow: true });
  }
}
