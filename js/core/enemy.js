/* The buoy: a target that never stands still. It circles the player, turns, goes nearer
   and away, and jumps; how fast and how unevenly comes from tune(level). */
import { ease } from './util.js';
import { HALF_X, HALF_Z, floor, support, resolve, BLOCKS } from './world.js';

export const BODY = { r: .42, from: .4, to: 1.5, tall: 1.95 };
const JUMP = 7.4, G = 22, NEAR = 7, FAR = 12.5, EDGE = 1.6;

export class Enemy {
  constructor(x, z, rand) { this.p = { x, y: floor(x, z), z }; this.v = { x: 0, y: 0, z: 0 }; this.rand = rand; this.side = rand() < .5 ? -1 : 1; this.radial = 0; this.timer = .8; this.grounded = true; this.home = 0; this.stuck = 0; this.tilt = { x: 0, z: 0 }; this.hp = this.full = 100; this.flash = 0; this.charge = 0; this.pop = 0; this.dead = 0; }
  turn(k) {
    const R = this.rand; this.timer = k.turnEvery * (1 + (R() - .5) * 2 * k.turnSpread);
    if (R() > k.weave * .3) this.side = -this.side;                         // at first it always turns back: easy to read
    this.radial = R() < k.weave ? (R() - .5) * 2.2 : 0;
    if (R() < k.jump) this.leap();
  }
  leap() { if (this.grounded) { this.v.y = JUMP; this.grounded = false; } }
  step(h, k, from) {
    const { p, v } = this; this.pop += h; this.flash = Math.max(0, this.flash - h * 6); if (this.dead > 0) { this.dead -= h; return; }
    if ((this.timer -= h) <= 0) this.turn(k);
    let dx = p.x - from.x, dz = p.z - from.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    let rad = this.radial; if (d < NEAR) rad = Math.max(rad, .9); else if (d > FAR) rad = Math.min(rad, -.9);
    let wx = -dz * this.side + dx * rad, wz = dx * this.side + dz * rad;
    /* walls: turn back before reaching them */
    const X = HALF_X - EDGE, Z = HALF_Z - EDGE, ax = p.x + v.x * .35, az = p.z + v.z * .35;
    if ((Math.abs(ax) > X && ax * wx > 0) || (Math.abs(az) > Z && az * wz > 0)) {
      const tx = -dz * this.side, tz = dx * this.side;
      if ((Math.abs(ax) > X && ax * tx > 0) || (Math.abs(az) > Z && az * tz > 0)) { this.side = -this.side; this.timer = Math.max(this.timer, k.turnEvery * .6); wx = -dz * this.side; wz = dx * this.side; } else { this.radial = 0; wx = tx; wz = tz; }
      if (Math.abs(ax) > X && ax * wx > 0) wx = -Math.sign(ax) * .5; if (Math.abs(az) > Z && az * wz > 0) wz = -Math.sign(az) * .5;
    }
    if (this.home > 0) { this.home -= h; wx = this.hx - p.x; wz = this.hz - p.z; }
    const n = Math.hypot(wx, wz) || 1; wx = wx / n * k.speed; wz = wz / n * k.speed;
    const ex = wx - v.x, ez = wz - v.z, e = Math.hypot(ex, ez), a = k.accel * (this.grounded ? 1 : .35) * h; if (e > 0) { const q = Math.min(1, a / e); v.x += ex * q; v.z += ez * q; }
    if (this.grounded) for (const b of BLOCKS) if (b.y1 - p.y < 1.2 && p.x + v.x * .32 > b.x0 - .5 && p.x + v.x * .32 < b.x1 + .5 && p.z + v.z * .32 > b.z0 - .5 && p.z + v.z * .32 < b.z1 + .5 && p.y < b.y1 - .3) this.leap();   // over a low block
    if (!this.grounded) { p.y += v.y * h - G * h * h / 2; v.y -= G * h; }
    p.x += v.x * h; p.z += v.z * h; resolve(p, v, BODY.r, BODY.tall);
    const g = support(p.x, p.z, p.y, .2);
    if (this.grounded) { if (p.y - g > .32) { this.grounded = false; v.y = 0; } else p.y = g; } else if (v.y <= 0 && p.y <= g) { p.y = g; v.y = 0; this.grounded = true; }
    /* pressed into a corner: head for open space */
    this.stuck = Math.hypot(v.x, v.z) < k.speed * .4 ? this.stuck + h : 0;
    if (this.stuck > .35) { this.stuck = 0; this.home = 1; this.hx = (this.rand() - .5) * 10; this.hz = p.z * .5 + (this.rand() - .5) * 8; }
    this.tilt.x = ease(this.tilt.x, v.x * .075, 9, h); this.tilt.z = ease(this.tilt.z, v.z * .075, 9, h);
  }
}
