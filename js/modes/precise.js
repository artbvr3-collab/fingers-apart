/* Precise shots: a small ball appears away from the reticle, moves and leaves after a while.
   One ball, one good shot. Misses count, so spraying does not pay. The pistol is in hand and never runs dry. */
import { Mode } from './mode.js';
import { Ball } from '../core/enemy.js';
import { RAD, clamp } from '../core/util.js';
export class Precise extends Mode {
  id = 'precise';
  constructor(eng, o) { super(eng, { length: 60, ...o }); this.hits = 0; this.fired = 0; this.lost = 0; this.time = 0; eng.player.weapon = 1; }
  retune() { super.retune(); this.eng.tolerance = this.tune.exact; }
  spawn() {
    const P = this.eng.player, k = this.tune, side = this.rand() < .5 ? -1 : 1; let yaw = P.yaw + side * k.spread * RAD * (.6 + this.rand() * .7);
    if (Math.hypot(P.p.x, P.p.z) > 8) { const home = Math.atan2(-P.p.x, P.p.z), d = Math.atan2(Math.sin(home - P.yaw), Math.cos(home - P.yaw)); if (Math.abs(d) > .9) yaw = P.yaw + Math.sign(d) * k.spread * RAD; }   // near a wall: towards the open side
    this.eng.enemy = new Ball(P.p, yaw, clamp(6 + this.rand() * 5, 5, 12), k, this.rand); this.eng.emit('ball');
  }
  step(h, pressed) {
    const live = super.step(h, pressed), { eng } = this, e = eng.enemy, P = eng.player; P.ammo[1] = 8; P.ammo[0] = 24; if (this.t < 0) e.age = 0; if (!live) return;
    if (e.gone && e.dead <= 0) return this.spawn();
    if (!e.gone && e.age > e.life) { this.lost++; this.diff.miss(.8); e.gone = true; e.dead = .15; eng.emit('lost'); }
  }
  hitEnemy() { if (this.t < 0 || this.over) return; const e = this.eng.enemy; if (e.gone) return; this.fired++; this.hits++; this.time += e.age; this.diff.hit(1); e.gone = true; e.dead = .12; this.eng.emit('kill', { at: { x: e.p.x, y: e.p.y - 1, z: e.p.z }, small: true }); }
  missed() { if (this.t < 0 || this.over) return; this.fired++; this.diff.miss(.35); }
  get score() { return `Попаданий: ${this.hits} из ${this.fired}`; }
  result() { return { ...super.result(), hits: this.hits, fired: this.fired, lost: this.lost, pace: this.hits ? this.time / this.hits : null }; }
}
