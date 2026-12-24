/* A manner of moving: how the hips, shoulders and free arms go while somebody runs forward, out of recordings of a person (js/strides.js).
   Only a manner: speeds, the step on the floor and where the gun looks stay those of figure.js. */
import { STRIDES } from './strides.js';

const TAU = Math.PI * 2;
/* a curve of a stride at the share `p` of it: a mean and a few waves */
export function wave(c, p) { let v = c[0]; for (let h = 1; h * 2 < c.length; h++) v += c[h * 2 - 1] * Math.cos(TAU * h * p) + c[h * 2] * Math.sin(TAU * h * p); return v; }
/* a light trot, the Detective's. pace: steps a second against those of figure.js; lift, kick: metres a foot goes up and how far its toes hang behind while it swings, in a jog;
   wide: metres from the middle to a foot; turned: how far the toes point outwards; knee: the same of the knees; arms: how far free arms swing against the recording */
export const TROT = { s: STRIDES.calm, wide: STRIDES.calm.wide, turned: STRIDES.calm.turned, pace: 1.05, lift: .15, kick: .12, knee: .04, arms: 1.25 };
/* the enemies': broad and heavy, the shoulders work, the feet land wider and turned out, longer steps. Theirs for every look, so it says nothing about how one fights.
   sway: how much of the hips and shoulders is shown: the hits count where the calm body is */
export const MARCH = { s: STRIDES.march, wide: .095, turned: .14, pace: .94, lift: .19, kick: .2, knee: .09, arms: 1, sway: .7 };
/* the men's: the Scavenger's and Andromeda's. Upright, quiet hips, feet wider and turned out, longer steps; walking the shoulders work.
   walk: a recording of its own for a walk, and how much of its hips and shoulders and of its arms is shown; free: free arms go like this too */
export const STRIDE = { s: STRIDES.proud, walk: { s: STRIDES.walk, sway: .42, arms: .62 }, wide: .09, turned: .15, pace: .93, lift: .17, kick: .2, knee: .09, arms: 1.15, free: true };
/* the trunk and the arms of a manner at a phase of the gait. `duty`: the share of a stride a foot stands now; the middle of
   standing falls together with that of the recording. `k`: how much of it counts; run: 0 in a walk, 1 from a jog on */
export function moving(M, phase, duty, k, run = 1) {
  if (M.walk && run < 1) { const a = moving({ ...M, ...M.walk, walk: null }, phase, duty, k), b = moving(M, phase, duty, k), r = { k, arm: e => armsOf(M, phase, duty, e, run) }; for (const id of ['over', 'high', 'yaw', 'roll', 'chestYaw', 'chestRoll', 'lean']) r[id] = a[id] + (b[id] - a[id]) * run; return r; }
  const { s } = M, p = phase + (s.duty - duty) / 2, k2 = k * (M.sway ?? 1), at = id => wave(s[id], p) * k2;
  return { k, over: at('over'), high: at('high'), yaw: at('yaw'), roll: at('roll'), chestYaw: at('chestYaw'), chestRoll: at('chestRoll'), lean: at('chestLean') - s.chestLean[0] * k2, arm: e => armOf(M, p + (e < 0 ? .5 : 0)) };
}
/* a free arm, from the shoulder to the hand and to the elbow: [outwards, up, forward] */
export function armOf({ s, arms }, p) { const far = id => s[id][0] + (wave(s[id], p) - s[id][0]) * arms, v = n => [far(n + 'X'), far(n + 'Y'), far(n + 'Z')]; return { hand: v('hand'), elbow: v('elbow') }; }
/* the same at a phase of the gait, e: 1 the right arm, -1 the left one; between a walk and a jog something of both */
export function armsOf(M, phase, duty, e, run = 1) {
  const at = q => armOf(q, phase + (q.s.duty - duty) / 2 + (e < 0 ? .5 : 0)); if (!M.walk || run >= 1) return at(M); const a = at({ ...M, ...M.walk }), b = at(M), mid = n => a[n].map((v, i) => v + (b[n][i] - v) * run); return { hand: mid('hand'), elbow: mid('elbow') };
}
