/* One run of the game without any picture or sound: player, enemy, camera, reticle.
   frame(dt, input) may be called at any rate; inside, time goes in equal steps of 1/240 s.
   The mode gets step(h, pressed) after everybody has moved and never touches the drawing. */
import { Player, WEAPONS, cameraOf } from './player.js';
import { BODY } from './enemy.js';
import { cast } from './world.js';
import { lookRate, deadzone } from './stick.js';
import { clamp, lerp, wrap, RAD } from './util.js';

export const STEP = 1 / 240;
const LOOK_UP = 62 * RAD, LOOK_DOWN = -58 * RAD;

export class Engine {
  constructor(settings) { this.s = settings; this.player = new Player(); this.enemy = null; this.mode = null; this.left = 0; this.events = []; this.tolerance = .4; this.on = false; this.valid = false; this.snap(); }
  emit = (name, data) => { this.events.push({ name, ...data }); };
  snap() { const { p, eye, dip, ads } = this.player, e = this.enemy; this.prev = { p: { ...p }, eye, dip, ads, e: e && { ...e.p }, ref: e }; }

  frame(dt, input) {
    const P = this.player, dead = P.down > 0;
    const rate = dead ? { yaw: 0, pitch: 0 } : lookRate(input.rx, input.ry, this.s, P.ads);
    const y0 = P.yaw, p0 = P.pitch, y1 = y0 + rate.yaw * dt, p1 = clamp(p0 + rate.pitch * dt, LOOK_DOWN, LOOK_UP);
    const m = deadzone(input.lx, input.ly, this.s.deadLeft), move = { x: m.x, y: m.y, held: input.held, pressed: input.pressed };
    this.moving = m.m > .3; this.left += dt;
    const n = Math.floor(this.left / STEP + 1e-9); this.left = Math.max(0, this.left - n * STEP);
    if (!n && input.pressed.length) this.late = [...(this.late || []), ...input.pressed];   // a very fast screen: keep the press for the next step
    for (let i = 1; i <= n; i++) {
      this.snap(); P.yaw = lerp(y0, y1, i / n); P.pitch = lerp(p0, p1, i / n);
      if (i === 1 && this.late) { move.pressed = [...this.late, ...move.pressed]; this.late = null; }
      this.step(STEP, move); move.pressed = [];
    }
    P.yaw = wrap(y1); P.pitch = p1;
  }
  step(h, input) {
    const alive = this.player.down <= 0, shot = this.player.step(h, input, this.emit);
    if (this.enemy) this.enemy.step(h, this.mode.tune, this.player.p);
    this.cam = cameraOf(this.player, cast); this.look();
    if (shot) this.shoot();
    this.mode?.step(h, alive ? input.pressed : []);
  }
  /* is the reticle on the target? `tolerance` metres of forgiveness around the body */
  look() {
    const e = this.enemy; this.valid = !!e && e.dead <= 0 && this.player.down <= 0; this.on = false; if (!this.valid) return;
    const c = this.cam, d = rayToPost(c, c.f, e.p.x, e.p.y + BODY.from, e.p.y + BODY.to, e.p.z), bx = e.p.x - c.x, by = e.p.y + 1.1 - c.y, bz = e.p.z - c.z, L = Math.hypot(bx, by, bz);
    if (cast(c.x, c.y, c.z, bx / L, by / L, bz / L, L, 0, false) < L - .6) { this.valid = false; return; }
    this.gap = d; this.on = d < BODY.r + this.tolerance;
  }
  shoot() {
    const hit = this.on, c = this.cam, w = WEAPONS[this.player.weapon], e = this.enemy;
    const far = hit ? Math.hypot(e.p.x - c.x, e.p.z - c.z) : Math.min(60, cast(c.x, c.y, c.z, c.f.x, c.f.y, c.f.z, 60));
    this.emit('shot', { hit, weapon: this.player.weapon, to: hit ? { x: e.p.x, y: e.p.y + 1.05, z: e.p.z } : { x: c.x + c.f.x * far, y: c.y + c.f.y * far, z: c.z + c.f.z * far } });
    if (hit) { e.flash = 1; this.mode.hitEnemy?.(w.damage); }
  }
  /* the state between two steps, for a picture without jitter */
  view() {
    const a = clamp(this.left / STEP, 0, 1), P = this.player, q = this.prev, mix = (u, w) => ({ x: lerp(u.x, w.x, a), y: lerp(u.y, w.y, a), z: lerp(u.z, w.z, a) });
    const p = mix(q.p, P.p), e = this.enemy && (q.ref === this.enemy ? mix(q.e, this.enemy.p) : this.enemy.p);
    const cam = cameraOf({ p, yaw: P.yaw, pitch: P.pitch, ads: lerp(q.ads, P.ads, a), eye: lerp(q.eye, P.eye, a), dip: lerp(q.dip, P.dip, a) }, cast);
    return { p, e, cam };
  }
}

/* Shortest distance between a ray and an upright segment. */
export function rayToPost(o, d, x, y0, y1, z) {
  let best = Infinity;
  const near = t => { t = Math.max(0, t); const py = o.y + d.y * t; best = Math.min(best, Math.hypot(o.x + d.x * t - x, py - clamp(py, y0, y1), o.z + d.z * t - z)); };
  const flat = d.x * d.x + d.z * d.z; if (flat > 1e-9) near(((x - o.x) * d.x + (z - o.z) * d.z) / flat);
  for (const y of [y0, y1]) near((x - o.x) * d.x + (y - o.y) * d.y + (z - o.z) * d.z);
  return best;
}
