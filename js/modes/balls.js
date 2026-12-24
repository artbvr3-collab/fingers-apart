/* Balls that need every button. A striped ball far away is for the pistol, a yellow one close by for
   the SMG, and some striped ones hide behind a pillar that only one shoulder looks past. Magazines are
   small and nothing reloads by itself: a reload with rounds left is quicker than one from empty.
   Nothing on the screen orders a press, the situation does. The kinds join one at a time in every run. */
import { Mode } from './mode.js';
import { Ball } from '../core/enemy.js';
import { FEEL, WEAPONS, HIP, SWAP, cameraOf } from '../core/player.js';
import { BLOCKS, HALF_X, HALF_Z, block, setCover, cast, clear, support } from '../core/world.js';
import { RAD, clamp, lerp } from '../core/util.js';
import { MAX } from '../core/difficulty.js';

export const SMG = 0, PISTOL = 1;
/* hip and aimed: the cones of the bullet in radians (spreadOf in player.js), heat: how much one shot adds to a long burst */
export const KIT = [{ ...WEAPONS[SMG], name: 'SMG', mag: 30, hip: HIP.smg, aimed: .003, heat: .3 }, { ...WEAPONS[PISTOL], mag: 6, hip: HIP.pistol, aimed: .001, heat: .4 }];
export const JOIN = { near: 10, corner: 25 };                   // seconds into the run
const GAP = .35, RISE = .2, NOTICE = .8, HALF = .6, ZOOM = .25; // between balls; a pillar comes up; time to get into cover; half a pillar; the zoom comes in
const NEAR = { r: .42, hp: 45, gun: SMG, quick: 1.25 }, FAR = { hp: 24, gun: PISTOL };

/* does the ball see the body? A little more than the pillar counts as cover */
const exposed = (P, q) => clear({ x: P.p.x, y: P.p.y + P.eye, z: P.p.z }, q, .12);

export class Balls extends Mode {
  id = 'balls'; kit = true;
  constructor(eng, o) {
    super(eng, { length: 90, ...o }); const P = eng.player; P.arms = KIT; P.strict = true; P.weapon = PISTOL; P.ammo = KIT.map(w => w.mag);
    Object.assign(this, { hits: 0, balls: 0, lost: 0, time: 0, fired: 0, landed: 0, corners: 0, peeked: 0, spotted: 0, wrong: 0, dry: 0 });
  }
  retune() { super.retune(); this.eng.tolerance = this.tune.exact; }
  pick() {
    if (this.t < JOIN.near) return 'far'; const R = this.rand();
    if (this.t >= JOIN.corner && this.kind !== 'corner' && R < .4) return 'corner';
    return this.rand() < .5 ? 'near' : 'far';
  }
  spawn() {
    const P = this.eng.player, k = this.tune, side = this.rand() < .5 ? -1 : 1; this.kind = this.pick(); this.seen = 0; this.side = 0;
    if (this.kind === 'corner' && !this.hide()) this.kind = 'far';
    if (this.kind !== 'corner') {
      const near = this.kind === 'near'; let yaw = P.yaw + side * k.spread * RAD * (.6 + this.rand() * .7);
      if (Math.hypot(P.p.x, P.p.z) > 8) { const home = Math.atan2(-P.p.x, P.p.z), d = Math.atan2(Math.sin(home - P.yaw), Math.cos(home - P.yaw)); if (Math.abs(d) > .9) yaw = P.yaw + Math.sign(d) * k.spread * RAD; }   // near a wall: towards the open side
      this.eng.enemy = new Ball(P.p, yaw, near ? 4.5 + this.rand() * 2 : 8 + this.rand() * 5, k, this.rand, near ? NEAR : FAR);
    }
    const e = this.eng.enemy; e.life += ZOOM; if (e.gun !== P.weapon) e.life += SWAP; if (e.gun === SMG) e.life += .6; if (this.side) e.life += 1.2;   // the time the buttons take is not taken from the aim
    this.counted = false; this.eng.emit('ball', { kind: this.kind, swap: e.gun !== P.weapon, shoulder: !!this.side && this.side !== P.shoulder });
  }
  /* a pillar between the player and the ball, so that one shoulder sees past it while the body stays hidden */
  hide() {
    const P = this.eng.player, side = this.rand() < .75 ? -P.shoulder : P.shoulder;
    for (let i = 0; i < 24; i++) {
      const yaw = P.yaw + (this.rand() - .5) * (.3 + i * .12), s = Math.sin(yaw), c = Math.cos(yaw), far = 8 + this.rand() * 3, q = { x: P.p.x + s * far, z: P.p.z - c * far };
      if (Math.abs(q.x) > HALF_X - 1 || Math.abs(q.z) > HALF_Z - 1) continue;
      const w = 1.7 + (i % 3) * .2, out = HALF * (Math.abs(c) + Math.abs(s)), e = .1 + (i % 4) * .04, at = side * (e - out), x = P.p.x + s * w + c * at, z = P.p.z - c * w + s * at;
      if (Math.abs(x) > HALF_X - HALF || Math.abs(z) > HALF_Z - HALF || Math.max(Math.abs(x - P.p.x), Math.abs(z - P.p.z)) < HALF + .45) continue;
      const b = block([x, z, HALF, HALF, 3.1]); if (BLOCKS.some(o => b.x0 < o.x1 && b.x1 > o.x0 && b.z0 < o.z1 && b.z1 > o.z0)) continue;
      setCover(b); const ball = new Ball(P.p, yaw, far, this.tune, this.rand, { ...FAR, sway: .22 }), y = support(q.x, q.z, 9, .3) + ball.high;
      const sees = (to, ads) => [-.22, 0, .22].map(d => clear(cameraOf({ p: P.p, yaw, pitch: 0, ads, eye: FEEL.eye, dip: 0, side: to, punch: { x: 0, y: 0 } }, cast), { x: q.x + c * d, y, z: q.z + s * d }));
      if ([0, 1].every(ads => sees(side, ads).every(Boolean) && !sees(-side, ads).some(Boolean)) && !exposed(P, { ...q, y })) { this.eng.enemy = ball; this.side = side; this.cover = { b, k: 0, up: true }; return true; }
      setCover(null);
    }
    return false;
  }
  end(e, wait) { e.gone = true; e.dead = wait; if (this.cover) { this.cover.up = false; setCover(null); } }
  lose(e, why) { this.lost++; this.diff.miss(.8); this.end(e, GAP); this.eng.emit('lost', { why }); }
  step(h, pressed) {
    const live = super.step(h, pressed), { eng } = this, e = eng.enemy, P = eng.player, v = this.cover;
    if (v) { v.k = clamp(v.k + (v.up ? h : -h) / RISE, 0, 1); if (!v.up && !v.k) this.cover = null; }
    if (this.t < 0) { e.age = 0; P.ammo = KIT.map(w => w.mag); P.dry = P.reloads = P.quicks = 0; }
    if (!live) return;
    if (P.dry > this.dry) { this.dry = P.dry; this.diff.miss(.3); }
    if (e.gone) { if (e.dead <= 0) this.spawn(); return; }
    if (!this.counted) { this.counted = true; this.balls++; if (this.side) this.corners++; }
    if (this.side && e.age > NOTICE) { this.seen = exposed(P, e.p) ? this.seen + h : Math.max(0, this.seen - h); if (this.seen > lerp(.9, .35, this.diff.level / MAX)) { this.spotted++; return this.lose(e, 'spotted'); } }
    if (e.age > e.life) this.lose(e);
  }
  hitEnemy(damage, weapon) {
    const e = this.eng.enemy; if (this.t < 0 || this.over || e.gone) return; this.fired++; this.landed++;
    if (weapon !== e.gun) { this.wrong++; this.diff.miss(.1); return; }
    if ((e.hp -= damage) > 0) return;
    this.hits++; if (this.side) this.peeked++; this.time += e.age; this.diff.hit(1); this.end(e, GAP); this.eng.emit('kill', { at: { x: e.p.x, y: e.p.y - 1, z: e.p.z }, small: true });
  }
  missed(weapon) { if (this.t < 0 || this.over || this.eng.enemy.gone) return; this.fired++; this.diff.miss(weapon === PISTOL ? .35 : .05); }
  get score() { return `Popped: ${this.hits}`; }
  result() { const P = this.eng.player, { hits, balls, lost, fired, landed, corners, peeked, spotted, wrong, dry } = this; return { ...super.result(), hits, balls, lost, fired, landed, corners, peeked, spotted, wrong, dry, reloads: P.reloads, quicks: P.quicks, pace: hits ? this.time / hits : null }; }
}
