/* Balls for somebody who has outgrown one ball in front of the nose: several at once, on more than one side.
   Turnaround: a set here, the next one behind the back, so that turn, swap and reload fall together.
   Circuit: run from circle to circle, every circle sends up balls; they lose air much faster while the player stands.
   Near and far: a big ball that circles the player and has to be tracked for a whole burst, then small ones across the pool.
   The rules are those of balls.js: striped takes the pistol, yellow the SMG, small magazines, nothing reloads by itself. */
import { Mode } from './mode.js';
import { KIT, SMG, PISTOL } from './balls.js';
import { Ball } from '../core/enemy.js';
import { SWAP } from '../core/player.js';
import { BLOCKS, HALF_X, HALF_Z, cast } from '../core/world.js';
import { RAD, clamp, lerp, wrap } from '../core/util.js';
import { MAX } from '../core/difficulty.js';

const REST = .12, ZOOM = .25, TURN = .9, MORE = .55;         // seconds: between two sets; the zoom; half a turn; a further ball of a set, as a share of the life of one
const NEAR = { r: .42, hp: 45, gun: SMG, quick: 1.15 }, FAR = { hp: 24, gun: PISTOL };
const SEEN = 34 * RAD;                                       // nearer to the look than this a set needs no arrow
const way = (from, to) => Math.atan2(to.x - from.x, from.z - to.z);
/* how far it is from the player to a wall or a pillar in this direction */
const room = (p, yaw) => cast(p.x, p.y + 1.9, p.z, Math.sin(yaw), 0, -Math.cos(yaw), 60, .7);

class Drill extends Mode {
  kit = true;
  constructor(eng, o) {
    super(eng, { length: 90, ...o }); const P = eng.player; P.arms = KIT; P.strict = true; P.weapon = PISTOL; P.ammo = KIT.map(w => w.mag); this.rest = 0;
    Object.assign(this, { hits: 0, balls: 0, lost: 0, time: 0, fired: 0, landed: 0, wrong: 0, dry: 0, sets: 0, opened: 0, wait: 0 });
  }
  /* nothing is in the air during the countdown */
  spawn() { this.eng.flock = []; this.eng.enemy = null; }
  retune() { super.retune(); this.eng.tolerance = this.tune.exact; }
  get hard() { return this.diff.level / MAX; }
  /* sends up a ball; `spare`: seconds on top of the life the difficulty gives */
  add(yaw, far, kind, spare = 0) { const e = new Ball(this.eng.player.p, yaw, far, this.tune, this.rand, kind); e.life += spare; this.eng.flock.push(e); this.balls++; return e; }
  /* a new set is up: from here to the first hit is the time it took to find it */
  open() { this.sets++; this.since = this.t; this.found = false; const guns = this.eng.flock.map(e => e.gun); this.eng.emit('ball', { kind: 'set', swap: !guns.includes(this.eng.player.weapon) }); }
  step(h, pressed) {
    const live = super.step(h, pressed), { eng } = this, P = eng.player;
    if (this.t < 0) { P.ammo = KIT.map(w => w.mag); P.dry = P.reloads = P.quicks = 0; } if (!live) return false;
    if (P.dry > this.dry) { this.dry = P.dry; this.diff.miss(.3); }
    const late = eng.flock.filter(e => e.age > e.life); for (const e of late) { this.lost++; this.diff.miss(.6); this.drop(e); eng.emit('lost', {}); }
    return true;
  }
  drop(e) { const { eng } = this; eng.flock = eng.flock.filter(o => o !== e); if (eng.enemy === e) { eng.enemy = null; eng.on = eng.valid = false; } }
  hitEnemy(damage, weapon) {
    const { eng } = this, e = eng.enemy; if (this.t < 0 || this.over || !e) return; this.fired++; this.landed++;
    if (weapon !== e.gun) { this.wrong++; this.diff.miss(.1); return; }
    if (!this.found) { this.found = true; this.wait += this.t - this.since; this.opened++; }
    if ((e.hp -= damage) > 0) return;
    this.hits++; this.time += e.age; this.diff.hit(e.follow ? 1 : .6); this.popped(e); this.drop(e); eng.emit('kill', { at: { x: e.p.x, y: e.p.y - 1, z: e.p.z }, small: true });
  }
  popped() {}
  missed(weapon) { if (this.t < 0 || this.over || !this.eng.flock.length) return; this.fired++; this.diff.miss(weapon === PISTOL ? .3 : .04); }
  /* the arrow at the top: only while no ball is anywhere near the look */
  get way() {
    const P = this.eng.player, all = this.eng.flock; if (!all.length || all.some(e => Math.abs(wrap(way(P.p, e.p) - P.yaw)) < SEEN)) return null;
    const near = all.reduce((a, b) => Math.abs(wrap(way(P.p, a.p) - P.yaw)) < Math.abs(wrap(way(P.p, b.p) - P.yaw)) ? a : b), y = all.filter(e => e.gun === SMG).length, s = all.length - y;
    return { to: near, x: near.p.x, z: near.p.z, rise: 0, far: Math.hypot(near.p.x - P.p.x, near.p.z - P.p.z), name: [s && `${s} striped`, y && `${y} yellow`].filter(Boolean).join(', ') };
  }
  get score() { return `Popped: ${this.hits}`; }
  result() {
    const P = this.eng.player, { hits, balls, lost, fired, landed, wrong, dry, sets } = this;
    return { ...super.result(), hits, balls, lost, fired, landed, wrong, dry, sets, reloads: P.reloads, quicks: P.quicks, pace: hits ? this.time / hits : null, find: this.opened ? this.wait / this.opened : null };
  }
}

export const TURNS = { sides: 12, mixed: 40 };                // seconds into the run: every side has its own gun; both guns in one set
export class Turnaround extends Drill {
  id = 'turn';
  next() {
    const P = this.eng.player, R = this.rand, k = this.hard, old = this.look ?? P.yaw + Math.PI, wide = lerp(.15, .8, k);   // the first set is where the player looks
    /* behind the last one; near a wall the turn is a smaller one */
    let yaw = old, best = -1; for (let i = 0; i < 14; i++) { const off = (R() - .5) * 2 * (wide + i * .1), free = room(P.p, old + Math.PI + off), s = Math.min(free, 8) - Math.abs(off) * .8; if (s > best) { best = s; yaw = old + Math.PI + off; } if (free > 9) break; }
    this.look = wrap(yaw); this.gun = this.gun === SMG ? PISTOL : SMG; const n = k > .3 && R() < .5 ? 3 : 2, free = room(P.p, yaw), gap = lerp(13, 26, k) * RAD, turn = Math.abs(wrap(yaw - P.yaw)) / Math.PI * TURN;
    const guns = Array.from({ length: n }, (_, i) => this.t < TURNS.sides ? PISTOL : this.t < TURNS.mixed || R() < .5 ? this.gun : i % 2), spare = ZOOM + turn + this.tune.life * MORE * (n - 1) + (guns.includes(1 - P.weapon) ? SWAP : 0) + (new Set(guns).size > 1 ? SWAP : 0) + (guns.includes(SMG) ? .6 : 0);
    guns.forEach((gun, i) => { const near = gun === SMG; this.add(yaw + (i - (n - 1) / 2) * gap * (.8 + R() * .4), clamp(near ? 4.5 + R() * 2 : 7.5 + R() * 5, 3.5, Math.max(4, free)), near ? NEAR : FAR, spare); }); this.open();
  }
  step(h, pressed) { if (!super.step(h, pressed)) return; if (this.eng.flock.length) this.rest = REST; else if ((this.rest -= h) <= 0) this.next(); }
}

export const CIRCLE = 1.35, STILL = 2.6, SLOW = 1.1;          // metres; how much faster the air goes while the player is slower than SLOW, m/s
const MOST = 5;                                              // balls in the air at once
export class Circuit extends Drill {
  id = 'circuit'; laps = 0;
  /* the next circle: some way off, not straight on, not on a block; the first one in view */
  lay() {
    const { p } = this.eng.player, R = this.rand, first = !this.goal, from = this.leg ?? this.eng.player.yaw; let best = null, score = -Infinity;
    for (let i = 0; i < 40; i++) {
      const q = { x: (R() * 2 - 1) * (HALF_X - 2), z: (R() * 2 - 1) * (HALF_Z - 4) }; if (BLOCKS.some(b => q.x > b.x0 - 1.7 && q.x < b.x1 + 1.7 && q.z > b.z0 - 1.7 && q.z < b.z1 + 1.7)) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z), a = Math.abs(wrap(way(p, q) - from)), s = -Math.abs(d - 9) - ((first ? a > .45 : a < .7) ? 3 + a : 0) - (d < 6 ? 9 : 0); if (s > score) { score = s; best = q; }
    }
    this.leg = way(p, best); this.goal = best;
  }
  next() {
    const P = this.eng.player, R = this.rand, k = this.hard, side = R() < .5 ? -1 : 1, n = Math.min(k > .45 && R() < .5 ? 3 : 2, MOST - this.eng.flock.length);
    /* one beside the way to the next circle, one on the other side, a third anywhere */
    for (let i = 0; i < n; i++) { const near = this.t > 10 && (i + this.laps) % 2 === 0; let yaw, free = 0; for (let j = 0; j < 8 && free < 5; j++) { yaw = this.leg + (i === 0 ? side * lerp(.4, .9, R()) : i === 1 ? -side * lerp(.9, 1.9, R()) : (R() - .5) * 6.2); free = room(P.p, yaw); } this.add(yaw, clamp(near ? 5 + R() * 2 : 8 + R() * 5, 3.5, Math.max(4, free)), near ? NEAR : FAR, ZOOM + SWAP + lerp(2.8, 1.6, k) + i * this.tune.life * MORE + (near ? .6 : 0)); }
    if (n > 0) this.open();
  }
  step(h, pressed) {
    if (!this.goal) this.lay(); if (!super.step(h, pressed)) return; const { eng } = this, P = eng.player;
    this.still = P.speed < SLOW && P.down <= 0; if (this.still) for (const e of eng.flock) e.age += h * (STILL - 1);
    if (Math.hypot(this.goal.x - P.p.x, this.goal.z - P.p.z) < CIRCLE) { this.laps++; this.lay(); this.next(); eng.emit('reach', {}); }
  }
  get circles() { return this.goal ? [{ ...this.goal, r: CIRCLE }] : []; }
  /* the arrow leads to the circle; the balls are for the eyes and for whoever turns around */
  get way() { const P = this.eng.player, q = this.goal; return q && { to: q, x: q.x, z: q.z, rise: 0, far: Math.hypot(q.x - P.p.x, q.z - P.p.z), name: 'Circle' }; }
  get score() { return `Popped: ${this.hits}, circles: ${this.laps}`; }
  result() { return { ...super.result(), laps: this.laps }; }
}

export const TRACK = { hp: [90, 198], lift: [.35, .8], spare: 3.8 };   // the big ball: 10 to 22 hits of a magazine of 30; how far it goes up and down; seconds more to live
export class Range extends Drill {
  id = 'range'; on = 0; all = 0; longest = 0;
  next() {
    const P = this.eng.player, R = this.rand, k = this.hard; this.big = !this.big; const swap = gun => P.weapon === gun ? 0 : SWAP;
    if (this.big) {   // comes from the side and goes around the player, wherever they run
      const yaw = P.yaw + (R() < .5 ? -1 : 1) * lerp(.6, 2.4, R()), hp = Math.round(lerp(...TRACK.hp, k) / 9) * 9;
      this.add(yaw, 5.5 + R() * 2, { r: .42, hp, gun: SMG, quick: 1.2, follow: 2.2, lift: lerp(...TRACK.lift, k) }, TRACK.spare + ZOOM + swap(SMG));
    } else {          // across the pool: the longest ways there are from here, as far as the difficulty asks
      const want = lerp(15, 32, k) * (.85 + R() * .3); let yaw = 0, free = 0; for (let i = 0; i < 40; i++) { const a = R() * 2 * Math.PI, f = room(P.p, a); if (f > free) { free = f; yaw = a; } if (f > want + 1 && i > 3) break; }
      const n = k > .4 && R() < .5 ? 3 : 2, turn = Math.abs(wrap(yaw - P.yaw)) / Math.PI * TURN, far = Math.min(want, free);
      for (let i = 0; i < n; i++) { const a = yaw + (i - (n - 1) / 2) * lerp(5, 11, R()) * RAD; this.add(a, clamp(far * (.8 + R() * .25), 4, Math.max(4, room(P.p, a))), { ...FAR, quick: 1.1 }, ZOOM + .5 + turn + swap(PISTOL) + this.tune.life * MORE * (n - 1)); }
    }
    this.open();
  }
  step(h, pressed) {
    if (!super.step(h, pressed)) return; const { eng } = this, P = eng.player, e = eng.flock[0];
    if (e?.follow && P.weapon === SMG && !P.reload && !P.swap && e.hp < e.full) { this.all += h; if (eng.on) this.on += h; }   // from the first hit on
    if (eng.flock.length) this.rest = REST * 3; else if ((this.rest -= h) <= 0) this.next();
  }
  popped(e) { if (e.gun === PISTOL) { const c = this.eng.player.p; this.longest = Math.max(this.longest, Math.hypot(e.p.x - c.x, e.p.z - c.z)); } }
  result() { return { ...super.result(), share: this.all > 1 ? this.on / this.all : null, longest: this.longest }; }
}
