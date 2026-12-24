/* What a shot of the big pistol (`jolt` in the tables of weapons) looks like, after the Anvil in the owner's video of ARC Raiders
   (notes/anvil.md). Only the picture: the bullet has left, the aim itself is moved by `punch` alone, and nothing can be fired before
   all of this is over.
   HOW STRONG: `power` is the whole of it, 0.5 is half, 1.5 half as much again; below it every part has a number of its own. */
import { GUNS } from './combat.js';
import { lerp, clamp, smooth } from './util.js';

export const RECOIL = {
  power: 1,
  wrist: .95, arms: .42, back: .085, out: .05,    // the gun: radians it tips up in the hands, radians the arms swing up with it, metres it comes back and to the side
  hip: 1.75,                                      // times `arms` and `out` when it is not aimed: there it has to come out from behind the body to be seen at all
  body: .10, twist: .16, sink: .02,               // the trunk leans back and turns the shoulder away, radians; the knees give, metres
  reticle: 0, open: .040, drift: 0,               // the reticle: it stays in the middle, the view jumps instead (`kick` in combat.js); how much its circle opens, share of the screen height
  flash: 2.1,                                     // light of the fire on what is around; the fire itself is in powder.js
  push: .015, roll: .010, shake: .30,             // the camera, times the setting “Camera shake”: along the look, swinging around it, trembling. It never turns the look
  lag: .006,                                      // seconds the arms are later, and the body twice that
  over: 1.25, done: .65, small: .6,               // seconds until everything is still again, and until the gun is level; a gun that fires faster than every `small` seconds gets less of all of it, in less time
};
/* [seconds after the shot, share]. The gun stays level inside the fire, flies up in two pictures, stands there for a while and comes down with
   weight; then the thumb cocks the hammer and the barrel nods once more. The circle of the reticle opens at once and closes until the next shot. */
const THROW = [[.045, 0], [.083, 1], [.125, .80], [.25, .78], [.333, .56], [.40, .36], [.467, .20], [.533, .08], [.62, 0]], COCK = [[.83, 0], [.905, .42], [1, .42], [1.13, 0]];
const RING = [[0, 0], [.012, 1], [.05, .97], [.15, .70], [.45, .62], [.70, .45], [.95, .20], [1.2, 0]];
/* a smooth way through the points that never leaves the span between two of them; 0 before and after */
function course(q, t) {
  const n = q.length - 1; if (t <= q[0][0] || t >= q[n][0]) return 0; let i = 0; while (t > q[i + 1][0]) i++;
  const rate = j => j < 0 || j >= n ? 0 : (q[j + 1][1] - q[j][1]) / (q[j + 1][0] - q[j][0]), lean = j => { const a = rate(j - 1), b = rate(j); return a * b > 0 ? 2 * a * b / (a + b) : 0; }, h = q[i + 1][0] - q[i][0], s = (t - q[i][0]) / h, r = 1 - s;
  return q[i][1] * (1 + 2 * s) * r * r + q[i + 1][1] * s * s * (3 - 2 * s) + h * (lean(i) * s * r * r - lean(i + 1) * s * s * r);
}
/* how much of it a gun with this many seconds between two shots gets */
export const strength = every => RECOIL.power * lerp(.3, 1, clamp(every / RECOIL.small, 0, 1));
const STILL = { gun: 0, arms: 0, body: 0, turn: 0, ring: 0 };
/* shares of the numbers above for the last shot of a player or an enemy: the gun first, then the arms, then the body; `ring` is the circle of
   the reticle, `turn` −1…1 the side it goes to. A fast gun runs through it in less time and leaves out the hammer, as an empty one does */
export function recoilOf(P) {
  const w = (P.arms || GUNS)[P.weapon]; if (!w.jolt || !P.cool) return STILL;
  const slow = w.every > RECOIL.over, fast = slow ? 1 : w.every * .9 / RECOIL.over, short = slow ? 1 : Math.min(1, w.every * .9 / RECOIL.done), k = strength(w.every) * (w.toss ?? 1), t = w.every - P.cool, left = P.ammo?.[P.weapon] ?? P.ammo;
  const at = late => k * course(THROW, (t - late) / short), cock = slow && left && !w.toss ? k * course(COCK, t) : 0; return { gun: at(0) + cock, arms: at(RECOIL.lag) + cock * .3, body: at(RECOIL.lag * 2), turn: Math.sin((P.shots || 0) * 2.4), ring: strength(w.every) * course(RING, t / fast) };
}
/* a pump shotgun is racked by hand: after a shot, if something is left to load, and at the end of a reload from empty. 0 the handle is in front,
   1 all the way back. PUMP: seconds after the shot when it begins, how long it takes */
export const PUMP = { from: .55, time: .5 };
export function pumpOf(P) {
  const w = (P.arms || GUNS)[P.weapon]; if (!w.pump) return 0; const left = P.ammo?.[P.weapon] ?? P.ammo, back = t => t <= 0 || t >= 1 ? 0 : t < .45 ? smooth(0, .4, t) : smooth(1, .55, t);
  if (P.reload > 0) return P.reload < w.rounds.shut && !P.fast && !P.cut ? back(1 - P.reload / w.rounds.shut) : 0; return P.cool > 0 && left ? back((w.every - P.cool - PUMP.from) / PUMP.time) : 0;
}
