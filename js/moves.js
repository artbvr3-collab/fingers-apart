/* Manners of moving: how the hips, shoulders and free arms go while somebody runs forward, out of recordings of a person (js/strides.js).
   Only a manner: speeds, the step on the floor and where the gun looks stay those of figure.js. */
import { STRIDES } from './strides.js';

const TAU = Math.PI * 2;
/* a curve of a stride at the share `p` of it: a mean and a few waves */
export function wave(c, p) { let v = c[0]; for (let h = 1; h * 2 < c.length; h++) v += c[h * 2 - 1] * Math.cos(TAU * h * p) + c[h * 2] * Math.sin(TAU * h * p); return v; }
const calmLean = STRIDES.calm.chestLean[0];
/* pace: steps a second against those of figure.js; lift, kick: metres a foot goes up and how far its toes hang behind while it swings, in a jog;
   wide: metres from the middle to a foot; knee: how far the knees point outwards; hips, tip, sway, chest: how much of what was recorded is shown: the hips turning, tipping and going to the sides, the shoulders turning; arms: how far free arms swing against the recording, `swing`: the one they are taken from (in the springy one an arm was flung up) */
const manner = (id, name, o) => ({ id, name, lean: STRIDES[id].chestLean[0] - calmLean, wide: STRIDES[id].wide, turned: STRIDES[id].turned, s: STRIDES[id], pace: 1.05, lift: .15, kick: .12, knee: .04, hips: 1, tip: 1, sway: 1, chest: 1, arms: 1.25, swing: id, ...o });
export const MANNERS = [
  manner('calm', 'Easy trot', {}),
  manner('hips', 'Hips', { wide: .035, turned: .04, knee: 0, chest: .9, tip: 1.7, sway: 1.3 }),
  manner('proud', 'Proud', { lift: .18, kick: .2, wide: .04 }),
  manner('springy', 'Springy', { lift: .2, kick: .16, wide: .055, pace: 1, swing: 'proud', arms: 1.7 }),
];
/* the trunk and the arms of a manner at a phase of the gait. `duty`: the share of a stride a foot stands now; the middle of
   standing falls together with that of the recording. `k`: how much of it counts */
export function moving(M, phase, duty, k) {
  const { s } = M, p = phase + (s.duty - duty) / 2, at = id => wave(s[id], p) * k;
  return { k, over: at('over') * M.sway, high: at('high'), yaw: at('yaw') * M.hips, roll: at('roll') * M.tip, chestYaw: at('chestYaw') * M.chest, chestRoll: at('chestRoll') * M.chest, lean: (wave(s.chestLean, p) - calmLean) * k,
    /* from the shoulder of a side to the hand and to the elbow: [outwards, up, forward] */
    arm: e => { const a = STRIDES[M.swing], q = p + (e < 0 ? .5 : 0), far = id => a[id][0] + (wave(a[id], q) - a[id][0]) * M.arms, v = n => [far(n + 'X'), far(n + 'Y'), far(n + 'Z')]; return { hand: v('hand'), elbow: v('elbow') }; } };
}
