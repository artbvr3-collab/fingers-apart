/* Adaptive difficulty: one number, 0 (slow and predictable) … 10. Successes in a row push
   it up a little faster, a failure takes back about two successes. */
import { clamp, lerp } from './util.js';
export const MAX = 10;

export class Difficulty {
  constructor(level = 0) { this.level = clamp(+level || 0, 0, MAX); this.peak = this.level; this.streak = 0; }
  hit(weight = 1) { this.streak++; this.level = clamp(this.level + weight * (.12 + .03 * Math.min(this.streak - 1, 5)), 0, MAX); this.peak = Math.max(this.peak, this.level); }
  miss(weight = 1) { this.streak = 0; this.level = clamp(this.level - weight * .35, 0, MAX); }
}
/* The next run starts a little easier than the last one ended: time to warm up. */
export const nextStart = last => clamp((+last || 0) * .8 - .3, 0, MAX);

/* What a level means for the enemy and the commands. */
export function tune(level) {
  const k = clamp(level / MAX, 0, 1), at = (a, b) => lerp(a, b, k);
  return {
    speed: at(1.5, 6.2), accel: at(9, 30),
    turnEvery: at(2.8, .55), turnSpread: at(.08, .6),       // seconds between changes, and how uneven they are
    weave: at(0, .75),                                      // how often it also goes nearer, away or at an angle
    jump: level < .8 ? 0 : at(.08, .38),                    // chance to jump at a change of direction
    tolerance: at(.36, .04),                                // metres of forgiveness around the body
    ball: at(1.1, 5), life: at(4.5, 1.7), spread: at(14, 48), exact: at(.07, 0),   // precise shots: m/s, seconds, degrees from the reticle, metres of forgiveness
    callEvery: at(2.8, 1.5), callWindow: at(2.2, .95),
    attackEvery: at(2.7, 1), warn: at(.85, .4), shotSpeed: at(13, 27), shots: Math.round(at(3, 6)), lead: level < 1.5 ? 0 : at(.1, .85), waveSpeed: at(8.5, 15),
    bombTime: at(1.25, .72), bombs: Math.round(at(1, 3)),   // seconds before a shell lands, shells in a volley
  };
}
/* Commands join one by one: first those that hardly touch the sticks. */
const ORDER = ['reload', 'swap', 'jump', 'shoulder', 'slide', 'roll', 'sprint', 'fire'];
export const unlocked = level => ORDER.slice(0, clamp(3 + Math.floor(level * 1.4), 3, ORDER.length));
/* One run asks for a few actions only, or none would be pressed often enough to be measured:
   the ones with the fewest presses so far (`counts`), so a couple of runs cover them all. */
export const PER_RUN = 4;
export const commandSet = (level, counts = {}) => unlocked(level).map((a, i) => [counts[a] || 0, i, a]).sort((p, q) => p[0] - q[0] || p[1] - q[1]).slice(0, PER_RUN).map(p => p[2]);
