/* Plain tracking: nothing but the buoy and the reticle. The number to beat is the share of time on target. */
import { Mode } from './mode.js';
export class Hold extends Mode {
  id = 'hold';
  constructor(eng, o) { super(eng, { length: 60, ...o }); this.on = 0; this.all = 0; this.run = 0; this.best = 0; }
  step(h, pressed) {
    if (!super.step(h, pressed)) return; const { on, valid } = this.eng; if (!valid) return;
    this.all += h; if (on) { this.on += h; this.run += h; this.best = Math.max(this.best, this.run); } else this.run = 0;
  }
  pulse(share) { if (share >= .7) this.diff.hit(share > .9 ? 1.6 : 1); else if (share < .45) this.diff.miss(.6); }
  get share() { return this.all ? this.on / this.all : 0; }
  get score() { return `On target: ${Math.round(this.share * 100)}%`; }
  result() { return { ...super.result(), share: this.share, best: this.best }; }
}
