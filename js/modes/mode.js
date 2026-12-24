/* What all modes share: time, the button tax meter, difficulty and the record of the run.
   A mode knows the engine; the engine knows only step(), hitEnemy() and `tune`. */
import { TaxMeter } from '../core/tax.js';
import { Difficulty, tune } from '../core/difficulty.js';
import { FEEL } from '../core/player.js';
import { Enemy } from '../core/enemy.js';

export class Mode {
  constructor(eng, { level = 0, rand = Math.random, length }) {
    this.eng = eng; this.rand = rand; this.length = length; this.t = -3; this.diff = new Difficulty(level); this.meter = new TaxMeter(); this.over = false;
    this.moved = 0; this.tick = { on: 0, all: 0, t: 0 }; eng.mode = this; this.retune(); this.spawn();
  }
  /* Shooting and aiming are part of holding the target, and a player shoots exactly when the
     reticle is on it: their presses would spoil both the baseline and their own number. */
  metered(a) { return a !== 'pause' && a !== 'heal' && a !== 'grenade' && a !== 'melee' && a !== 'aim' && a !== 'fire'; }
  /* the hands are at something else than aiming: such time says nothing about buttons */
  get occupied() { return false; }
  retune() { this.tune = tune(this.diff.level); this.eng.tolerance = this.tune.tolerance; }
  spawn() { const p = this.eng.player.p; this.eng.enemy = new Enemy((this.rand() - .5) * 8, p.z > 0 ? p.z - 10 : p.z + 10, this.rand); }
  step(h, pressed) {
    if (this.over) return false;
    this.t += h; this.retune(); if (this.t < 0) return false;                // the countdown is not measured
    const { on, moving } = this.eng, valid = this.eng.valid && !this.occupied;
    for (const a of pressed) if (this.metered(a)) { if (a === 'roll') this.meter.open = this.meter.open.filter(w => w.action !== 'slide' || this.t - w.t > FEEL.double); this.meter.press(a, this.t); }   // a double press is one press, the roll
    this.meter.sample(this.t, h, on, valid, moving); if (moving) this.moved += h;
    const k = this.tick; k.t += h; if (valid) { k.all += h; if (on) k.on += h; }
    if (k.t >= 2) { if (k.all > 1) this.pulse?.(k.on / k.all); this.tick = { on: 0, all: 0, t: 0 }; }
    if (this.t >= this.length) { this.over = true; return false; }
    return true;
  }
  result() { return { mode: this.id, level: this.diff.level, peak: this.diff.peak, moved: this.t > 0 ? this.moved / this.t : 0, seconds: Math.max(0, this.t), tax: this.meter.finish() }; }
}
