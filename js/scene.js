/* Turns the state of the engine into things to draw. Reads the game, never changes it. */
import { Renderer, STRIDE } from './gl.js';
import { C, hex, pool, capsule, cube, lathe, BUOY, markCanvas } from './shapes.js';
import { figure } from './figure.js';
import { floor } from './core/world.js';
import { WAVE } from './modes/duel.js';
import { clamp, smooth } from './core/util.js';
import { verticalFov } from './core/settings.js';

const WARN = { burst: hex('#ff4a22'), low: hex('#ffb400'), high: hex('#0d3fd0') }, RING = 72;

export class Scene {
  constructor(canvas) { this.canvas = canvas; this.r = new Renderer(canvas, markCanvas()); this.pool = this.r.mesh(pool()); this.cap = this.r.mesh(capsule()); this.cube = this.r.mesh(cube()); this.buoy = this.r.mesh(lathe(BUOY)); this.rings = []; this.reset(); }
  reset() { this.pose = {}; this.sparks = []; this.tracers = []; }
  event(e) {
    if (e.name === 'shot') { this.tracers.push({ a: this.pose.muzzle, to: e.to, t: 0 }); if (e.hit) this.burst(e.to, 4, 3); }
    if (e.name === 'kill') this.burst({ x: e.at.x, y: e.at.y + 1, z: e.at.z }, 26, 7);
  }
  burst(p, n, v) { for (let i = 0; i < n && this.sparks.length < 60; i++) { const a = Math.random() * 6.28, u = Math.random() * 1.6 - .5; this.sparks.push({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v * (.4 + Math.random()), vy: u * v, vz: Math.sin(a) * v * (.4 + Math.random()), t: 0, c: [C.red, C.white, C.sun][i % 3] }); } }

  draw(eng, dt, { fov, hideTarget = false } = {}) {
    const { p, e, cam } = eng.view(), P = eng.player, items = [{ mesh: this.pool }], cap = this.cap, E = eng.enemy, m = eng.mode;
    if (cam.far > .55) figure(items, cap, P, p, dt, this.pose); else this.pose.muzzle = [p.x, p.y + 1.3, p.z];
    if (e && !(E.dead > 0) && !hideTarget) this.target(items, E, e, m, P);
    for (const s of m?.shots || []) { const k = Math.min(s.t, .03); items.push({ mesh: cap, a: [s.x - s.vx * k, s.y - s.vy * k, s.z - s.vz * k], b: [s.x, s.y, s.z], r: [.05, .13], glow: [1.5, .16, .03, 1], noShadow: true }); }
    this.tracers = this.tracers.filter(t => { t.t += dt; const k = t.t / .06; if (k > 1) return false; const a = t.a || [p.x, p.y + 1.2, p.z], b = [t.to.x, t.to.y, t.to.z], at = q => a.map((v, i) => v + (b[i] - v) * q); items.push({ mesh: cap, a: at(clamp(k - .3, 0, 1)), b: at(clamp(k + .25, 0, 1)), r: [.012, .02], glow: [2, 1.7, .9, 1], noShadow: true }); return true; });
    this.sparks = this.sparks.filter(s => { s.t += dt; s.vy -= 16 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const f = floor(s.x, s.z) + .05; if (s.y < f) { s.y = f; s.vy *= -.4; s.vx *= .6; s.vz *= .6; } const k = 1 - s.t / .8; if (k <= 0) return false; items.push({ mesh: cap, a: [s.x, s.y, s.z], b: [s.x - s.vx * .02, s.y - s.vy * .02, s.z - s.vz * .02], r: [.05 * k, .04 * k], tint: s.c, noShadow: true }); return true; });
    (m?.waves || []).forEach((w, i) => { const mesh = this.rings[i] ??= this.r.mesh([], true); this.r.update(mesh, ring(w)); items.push({ mesh, glow: [...WARN[w.kind], .85], alpha: .82 * smooth(26, 20, w.r), noShadow: true }); });
    this.r.frame({ eye: [cam.x, cam.y, cam.z], f: [cam.f.x, cam.f.y, cam.f.z], fovY: verticalFov(fov ?? eng.s.fov, P.ads), focus: [p.x + cam.f.x * 8, p.y, p.z + cam.f.z * 8], items });
  }
  target(items, E, e, m, P) {
    const grow = smooth(0, .35, E.pop), charge = E.charge || 0, kind = m?.attack?.kind, sq = 1 - (kind === 'low' ? .22 : kind === 'high' ? -.16 : 0) * charge, w = grow / Math.sqrt(sq), h = grow * sq, bob = E.grounded ? Math.abs(Math.sin(E.pop * 7)) * .05 : 0;
    /* leans into its movement: the lean is the warning before a turn */
    let ax = clamp(E.tilt.x, -.42, .42), az = clamp(E.tilt.z, -.42, .42); const n = Math.hypot(ax, 1, az), up = [ax / n, 1 / n, az / n], x = [up[1], -up[0], 0], l = Math.hypot(...x), X = x.map(k => k / l), Z = [X[1] * up[2] - X[2] * up[1], X[2] * up[0] - X[0] * up[2], X[0] * up[1] - X[1] * up[0]], y = e.y + .1 + bob;
    const flash = E.flash > 0 ? [2, 2, 1.8, E.flash * .28] : charge > 0 ? [...WARN[kind || 'burst'].map(k => k * 1.6), charge * .55] : undefined;
    items.push({ mesh: this.buoy, m: new Float32Array([...X.map(k => k * w), 0, ...up.map(k => k * h), 0, ...Z.map(k => k * w), 0, e.x, y, e.z, 1]), size: [w, h, w], glow: flash });
    const top = [e.x + up[0] * 1.76 * h, y + up[1] * 1.76 * h, e.z + up[2] * 1.76 * h], fx = P.p.x - e.x, fz = P.p.z - e.z, d = Math.hypot(fx, fz) || 1; items.push({ mesh: this.cap, a: top, b: top, r: [.2 * grow, .2 * grow], tint: C.white }, { mesh: this.cap, a: [top[0] + fx / d * .1, top[1], top[2] + fz / d * .1], b: [top[0] + fx / d * .12, top[1], top[2] + fz / d * .12], r: [.12 * grow, .11 * grow], tint: C.navy, glow: charge > 0 ? [...WARN[kind || 'burst'].map(k => k * 2.4), .4 + .6 * charge] : [0, 0, 0, 0] });
  }
}
/* an expanding hoop that follows the slope of the floor */
function ring(w) {
  const { from, to } = WAVE[w.kind], o = new Float32Array(RING * 6 * STRIDE); let k = 0; const v = (a, y, r) => { const x = w.x + Math.cos(a) * r, z = w.z + Math.sin(a) * r, u = [x, floor(clamp(x, -12.5, 12.5), z) + y, z, Math.cos(a), .3, Math.sin(a), 1, 1, 1, 0]; o.set(u, k); k += STRIDE; };
  for (let i = 0; i < RING; i++) { const a = i / RING * 2 * Math.PI, b = (i + 1) / RING * 2 * Math.PI, y0 = from + .03, y1 = to; for (const [q, y, r] of [[a, y0, w.r], [b, y0, w.r], [b, y1, w.r - .25], [a, y0, w.r], [b, y1, w.r - .25], [a, y1, w.r - .25]]) v(q, y, r); }
  return o;
}
