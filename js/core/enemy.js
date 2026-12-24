/* The buoy: a target that never stands still. It circles the player, turns, goes nearer
   and away, and jumps; how fast and how unevenly comes from tune(level). */
import { ease } from './util.js';
import { HALF_X, HALF_Z, floor, support, resolve, BLOCKS } from './world.js';

export const BODY = { r: .42, from: .4, to: 1.5, mid: 1.1, tall: 1.95 }, BALL = { r: .3, from: 0, to: 0, mid: 0 };
const JUMP = 7.4, G = 22, NEAR = 7, FAR = 12.5, EDGE = 1.6;

export class Enemy {
  shape = BODY; shove = { x: 0, z: 0 };
  constructor(x, z, rand) { this.p = { x, y: floor(x, z), z }; this.v = { x: 0, y: 0, z: 0 }; this.rand = rand; this.side = rand() < .5 ? -1 : 1; this.radial = 0; this.timer = .8; this.grounded = true; this.home = 0; this.stuck = 0; this.tilt = { x: 0, z: 0 }; this.hp = this.full = 100; this.flash = 0; this.charge = 0; this.pop = 0; this.dead = 0; }
  turn(k) {
    const R = this.rand; this.timer = k.turnEvery * (1 + (R() - .5) * 2 * k.turnSpread);
    if (R() > k.weave * .3) this.side = -this.side;                         // at first it always turns back: easy to read
    this.radial = R() < k.weave ? (R() - .5) * 2.2 : 0;
    if (R() < k.jump) this.leap();
  }
  /* a bullet rocks it; the push is only for the eye, the path stays readable */
  hit(d, damage) { this.flash = 1; const l = Math.hypot(d.x, d.z) || 1, k = .1 + damage * .012; this.shove.x += d.x / l * k; this.shove.z += d.z / l * k; }
  leap() { if (this.grounded) { this.v.y = JUMP; this.grounded = false; } }
  step(h, k, from) {
    const { p, v } = this; this.pop += h; this.flash = Math.max(0, this.flash - h * 9); this.shove.x = ease(this.shove.x, 0, 11, h); this.shove.z = ease(this.shove.z, 0, 11, h); if (this.dead > 0) { this.dead -= h; return; }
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

/* A small ball for precise shots: thrown up at an angle from the reticle, always on the move,
   gone after `life` seconds. It sways across the line of sight, so the shot has to be led in time. */
export class Ball {
  shove = { x: 0, z: 0 };
  /* r, hp, gun (the weapon it takes), quick (times faster), sway (metres: swings around its place instead of roaming),
     follow (circles the player, not the place it came from: how quickly it goes along), lift (metres up and down) */
  constructor(from, yaw, far, k, rand, { r = BALL.r, hp = 1, gun, quick = 1, sway = 0, follow = 0, lift = .35 } = {}) {
    this.shape = { ...BALL, r }; this.hp = this.full = hp; this.follow = follow; this.lift = lift; this.gun = gun; this.quick = quick; this.sway = sway; this.middle = yaw;
    this.from = { x: from.x, z: from.z }; this.yaw = yaw; this.far = far; this.rand = rand; this.life = k.life; this.age = 0; this.phase = rand() * 6.28; this.side = rand() < .5 ? -1 : 1; this.high = 1 + rand() * 1.1; this.timer = .3 + rand() * k.turnEvery;
    this.v = { x: 0, y: 0, z: 0 }; this.flash = this.charge = this.dead = this.pop = 0; this.grounded = false; this.tilt = { x: 0, z: 0 }; this.p = { x: 0, y: 0, z: 0 }; this.place();
  }
  place() { const a = this.yaw, x = this.from.x + Math.sin(a) * this.far, z = this.from.z - Math.cos(a) * this.far, X = HALF_X - .7, Z = HALF_Z - .7, q = { x: Math.max(-X, Math.min(X, x)), z: Math.max(-Z, Math.min(Z, z)) }; this.p.x = q.x; this.p.z = q.z; this.p.y = support(q.x, q.z, 9, .3) + this.high + Math.sin(this.phase) * this.lift; }
  hit() { this.flash = 1; }
  step(h, k, at) {
    this.pop += h; this.flash = Math.max(0, this.flash - h * 9); if (this.dead > 0) { this.dead -= h; return; }
    this.age += h; if ((this.timer -= h) <= 0) { this.timer = k.turnEvery * (.5 + this.rand()); if (this.rand() < .65) this.side = -this.side; }
    if (this.follow) { this.from.x = ease(this.from.x, at.x, this.follow, h); this.from.z = ease(this.from.z, at.z, this.follow, h); }
    const was = { ...this.p }, want = this.side * k.ball * this.quick; this.rate = ease(this.rate ?? want, want, 7, h); if (this.sway) this.yaw = this.middle + Math.sin(this.age * 2.2) * this.sway / this.far; else this.yaw += this.rate / this.far * h; this.phase += h * 2.4; this.place();
    if ((this.p.x === was.x && Math.abs(this.p.x) > HALF_X - 1) || (this.p.z === was.z && Math.abs(this.p.z) > HALF_Z - 1)) { this.side = -this.side; this.rate = -this.rate; }
    this.v = { x: (this.p.x - was.x) / h, y: 0, z: (this.p.z - was.z) / h };
  }
}
