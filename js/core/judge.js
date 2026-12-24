/* Judges answers to commands. An answer counts only when it is the right action, in time,
   and the aim stayed on the target before and after the press.
   feed() must be called every step; it returns a verdict once, when it is known. */
import { FEEL } from './player.js';
export const BEFORE = 0.15, AFTER = 0.4, STEADY = 0.7;
const FREE = new Set(['aim', 'fire', 'sprint', 'heal', 'pause']);   // never a mistake by themselves

export class Judge {
  constructor() { this.cmd = null; this.hit = null; this.half = null; this.trace = []; this.counts = { ok: 0, wrong: 0, late: 0, aim: 0 }; }
  call(action, t, window) { this.cmd = { action, t, window }; this.hit = this.half = null; }
  get open() { return !!this.cmd; }
  press(action, t) {
    if (!this.cmd || this.hit || (!this.half && t > this.cmd.t + this.cmd.window)) return null;
    if (action === this.cmd.action) { this.hit = { t }; return null; }
    if (action === 'slide' && this.cmd.action === 'roll') { this.half = { t }; return null; }   // the first half of a double press: a mistake only if nothing follows
    return FREE.has(action) ? null : this.end('wrong', t);
  }
  feed(t, dt, on) {
    this.trace.push([t, dt, on]);
    while (this.trace.length && this.trace[0][0] < t - BEFORE - AFTER - .1) this.trace.shift();
    if (!this.cmd) return null;
    if (this.hit) {
      if (t < this.hit.t + AFTER) return null;
      let all = 0, good = 0;
      for (const [s, d, o] of this.trace) if (s >= this.hit.t - BEFORE && s <= this.hit.t + AFTER) { all += d; if (o) good += d; }
      return this.end(all && good / all >= STEADY ? 'ok' : 'aim', t);
    }
    if (this.half) return t > this.half.t + FEEL.double ? this.end('wrong', t) : null;
    return t > this.cmd.t + this.cmd.window ? this.end('late', t) : null;
  }
  end(kind, t) {
    const v = { kind, action: this.cmd.action, t, reaction: this.hit ? this.hit.t - this.cmd.t : null };
    this.counts[kind]++; this.cmd = this.hit = this.half = null;
    return v;
  }
}
