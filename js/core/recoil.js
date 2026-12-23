/* What a shot of the big pistol (`jolt` in the tables of weapons) looks like. Only the picture: the bullet has left, the aim itself is
   moved by `punch` alone, and nothing can be fired before all of this is over.
   HOW STRONG: `power` is the whole of it, 0.5 is half, 1.5 half as much again; below it every part has a number of its own. */
import { GUNS } from './combat.js';
import { smooth, lerp, clamp } from './util.js';

export const RECOIL = {
  power: 1,
  wrist: .80, arms: .38, back: .085, out: .05,    // the gun: radians it tips up in the hands, radians the arms swing up with it, metres it comes back and to the side
  hip: 1.75,                                      // times `arms` and `out` when it is not aimed: there it has to come out from behind the body to be seen at all
  body: .15, twist: .22, sink: .035,              // the trunk leans back and turns the shoulder away, radians; the knees give, metres
  reticle: .115, open: .016, drift: .3,           // the reticle: how far it is thrown up and how much its circle opens, shares of the screen height; how much of the throw may go sideways
  flash: 2.1,                                     // size of the fire at the muzzle
  push: .055, roll: .02, shake: .42,              // the camera, times the setting “Camera shake”: along the look, around it, trembling. It never turns the look
  rise: .046, lag: .022, swing: .43, dip: .1,     // seconds: up to the top, how much later the arms are there, and the body twice that; from the top down to the lowest point; how far it dips below zero there, share of the throw
  over: .95, small: .6,                           // seconds until everything is still again; a gun that fires faster than every `small` seconds gets less of all of it, in less time
};
/* up at once, a moment at the top, down with weight, a little too far and back: 0 at the start, exactly 0 from `over` on. `fast` below 1 shortens the way down for a gun
   that fires sooner, and the way up only where there is no room for it */
function throwOf(t, late, fast, R = RECOIL) {
  const over = R.over * fast, rise = Math.min(R.rise + late, over * .3); if (t <= 0 || t >= over) return 0; if (t < rise) return smooth(0, rise, t);
  const w = Math.PI / R.swing, d = -Math.log(R.dip) / R.swing, s = (t - rise) / fast; return Math.exp(-d * s) * (Math.cos(w * s) + d / w * Math.sin(w * s)) * (1 - smooth(.6, 1, t / over));
}
/* how much of it a gun with this many seconds between two shots gets */
export const strength = every => RECOIL.power * lerp(.3, 1, clamp(every / RECOIL.small, 0, 1));
const STILL = { gun: 0, arms: 0, body: 0, turn: 0 };
/* shares of the numbers above for the last shot of a player or an enemy: the gun and the reticle together first, then the arms, then the body; `turn` −1…1 is the side it goes to */
export function recoilOf(P) {
  const w = (P.arms || GUNS)[P.weapon]; if (!w.jolt || !P.cool) return STILL;
  const fast = Math.min(1, w.every * .9 / RECOIL.over), k = strength(w.every), t = w.every - P.cool, at = late => k * throwOf(t, late, fast); return { gun: at(0), arms: at(RECOIL.lag), body: at(RECOIL.lag * 2), turn: Math.sin((P.shots || 0) * 2.4) };
}
