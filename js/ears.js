/* From which side a sound comes. The head is the player's, it looks where the camera looks: the far ear hears a sound later,
   quieter and duller, and whatever is behind is duller for both. Made by hand instead of with the panner of the browser: that one
   lets the far ear go silent, and its other way (HRTF) says nothing until its tables have been loaded. */
const LATER = .00063, NEARER = .22, FARTHER = .6, DULL = .12, BACK = .35, OPEN = 18000;   // seconds from ear to ear; how much louder the near ear is, how much quieter the far one; the share of the highs it keeps; the same for what is behind
/* what each ear gets of something at `at`: [left, right], each { gain, low, delay }. ear: { x, y, z, f: where it looks } */
export function heard(ear, at) {
  const x = at.x - ear.x, y = (at.y ?? ear.y) - ear.y, z = at.z - ear.z, d = Math.max(1, Math.hypot(x, y, z)), l = Math.hypot(ear.f.x, ear.f.z) || 1, fx = ear.f.x / l, fz = ear.f.z / l;
  const side = (z * fx - x * fz) / d, back = Math.max(0, -(x * fx + z * fz) / d), dull = 1 - (1 - BACK) * back;
  return [-side, side].map(s => ({ gain: (s > 0 ? 1 + NEARER * s : 1 + FARTHER * s) * (1 - .15 * back), low: OPEN * dull * (s < 0 ? DULL ** -s : 1), delay: s < 0 ? -s * LATER : 0 }));
}
export class Ears {
  live = []; ear = { x: 0, y: 0, z: 0, f: { x: 0, z: -1 } };
  constructor(ctx) { this.ctx = ctx; }
  /* a way to `out` for one sound that is `at` a place for so many seconds; it follows when the head turns meanwhile */
  way(at, out, seconds = 3) {
    const { ctx } = this, start = ctx.createGain(), both = ctx.createChannelMerger(2), ears = heard(this.ear, at).map((q, i) => {
      const delay = ctx.createDelay(.01), low = ctx.createBiquadFilter(), g = ctx.createGain(); low.type = 'lowpass'; low.Q.value = 0; delay.delayTime.value = q.delay; low.frequency.value = q.low; g.gain.value = q.gain; start.connect(delay).connect(low).connect(g).connect(both, 0, i); return { delay: delay.delayTime, low: low.frequency, gain: g.gain };
    });
    both.connect(out); this.live.push({ at: { ...at }, ears, till: ctx.currentTime + seconds, both }); return start;
  }
  far(at) { const { ear } = this; return Math.hypot(at.x - ear.x, (at.y ?? ear.y) - ear.y, at.z - ear.z); }
  turn(ear) {
    this.ear = ear; const t = this.ctx.currentTime; this.live = this.live.filter(s => { if (t > s.till) { s.both.disconnect(); return false; } heard(ear, s.at).forEach((q, i) => { for (const k of ['delay', 'low', 'gain']) s.ears[i][k].setTargetAtTime(q[k], t, .02); }); return true; });
  }
}
