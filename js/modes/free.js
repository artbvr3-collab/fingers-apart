/* Free practice for tuning the settings: a slow buoy, nothing is measured or judged. */
import { Mode } from './mode.js';
export class Free extends Mode {
  id = 'free';
  constructor(eng, o) { super(eng, { ...o, level: 1, length: Infinity }); }
  step(h) { this.t += h; }
}
