/* Tracking with commands: keep the reticle on the buoy while the game calls for actions. */
import { Mode } from './mode.js';
import { Judge } from '../core/judge.js';
import { commandSet } from '../core/difficulty.js';

export class Track extends Mode {
  id = 'track';
  constructor(eng, o) { super(eng, { length: 90, ...o }); this.judge = new Judge(); this.set = commandSet(this.diff.level, o.counts); this.asked = {}; this.next = 2.5; this.verdict = null; this.last = null; }
  metered(a) { return super.metered(a) || (a === 'fire' && this.judge.cmd?.action === 'fire' && !this.judge.hit); }
  /* standing up again is not an answer to anything */
  extra(a) { const P = this.eng.player; return a === 'slide' && !P.want && P.state !== 'slide' && this.judge.cmd?.action !== 'slide'; }
  pick() {   // the action asked for least so far, never the same twice in a row: every action gets enough presses
    const set = this.set.filter(a => a !== this.last && !(a === 'slide' && this.eng.player.want)), few = Math.min(...set.map(a => this.asked[a] || 0)), pool = set.filter(a => (this.asked[a] || 0) === few);
    return pool[Math.floor(this.rand() * pool.length)];
  }
  step(h, pressed) {
    if (!super.step(h, pressed)) return;
    const { eng, judge, t } = this; let v = null;
    for (const a of pressed) if (!this.extra(a)) v = judge.press(a, t) || v;
    v = judge.feed(t, h, eng.on) || v;
    if (v) {
      this.verdict = v; v.kind === 'ok' ? this.diff.hit() : this.diff.miss(.7);
      this.next = t + this.tune.callEvery * (.7 + this.rand() * .6); eng.emit('verdict', v);
    }
    if (!judge.open && t >= this.next && t < this.length - 3) {   // the moment never depends on the aim: calls that waited for a settled reticle fell right before the next turn and made harmless buttons look costly
      const a = this.pick(); this.last = a; this.asked[a] = (this.asked[a] || 0) + 1; judge.call(a, t, this.tune.callWindow); eng.emit('call', { action: a });
    }
  }
  pulse(share) { if (share >= .65) this.diff.hit(.5); else if (share < .35) this.diff.miss(.5); }
  get score() { return `Cleared: ${this.judge.counts.ok}`; }
  get command() { const c = this.judge.cmd; return c && { action: c.action, left: this.judge.hit ? null : Math.max(0, 1 - (this.t - c.t) / c.window) }; }
  result() { return { ...super.result(), counts: { ...this.judge.counts } }; }
}
