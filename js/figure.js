/* The runner as capsules: poses come from the state of the player, limbs find their joints themselves. */
import { C } from './shapes.js';
import { clamp, lerp, smooth, wrap } from './core/util.js';
import { FEEL, SWAP } from './core/player.js';

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(k => k / l); };
/* middle joint of a two-part limb, bent towards `pole` */
function joint(a, b, l1, l2, pole) {
  let d = sub(b, a), L = len(d); const max = (l1 + l2) * .998; if (L > max) { b = add(a, d, max / L); L = max; d = sub(b, a); } const u = d.map(k => k / (L || 1)), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L || 1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), k = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2], s = unit(add(pole, u, -k)); return [add(add(a, u, x), s, h), b];
}
/* what the player wears; the enemies bring colours of their own */
const SUIT = { suit: C.navy, cap: C.sun, pack: C.red, eyes: C.navy, shoes: C.white };
export function figure(items, mesh, P, pos, dt, pose, K = SUIT) {
  const s = Math.sin(P.body), c = Math.cos(P.body), F = [s, 0, -c], R = [c, 0, s], U = [0, 1, 0], at = (r, u, f) => [pos.x + R[0] * r + F[0] * f, pos.y + u, pos.z + R[2] * r + F[2] * f];
  const v = [P.v.x, 0, P.v.z], sp = P.speed, ahead = (v[0] * F[0] + v[2] * F[2]) / FEEL.jog, side = (v[0] * R[0] + v[2] * R[2]) / FEEL.jog;
  const want = { slide: P.state === 'slide' ? 1 : 0, roll: P.state === 'roll' ? 1 : 0, air: P.grounded ? 0 : 1, down: P.down > 0 ? 1 : 0, run: P.running ? 1 : 0 };
  for (const k in want) pose[k] = lerp(pose[k] ?? 0, want[k], 1 - Math.exp(-dt * (k === 'roll' ? 26 : 15)));
  const { slide, air, down } = pose, crouch = P.state === 'slide' ? 0 : smooth(0, 1, P.low) + (P.spring ? .45 : 0), go = clamp(sp / FEEL.jog, 0, 1.4), step = P.stride * (P.running ? 1.75 : 2.15), bounce = Math.abs(Math.sin(step)) * .05 * go * (1 - air);
  const limb = (a, b, r0, r1, tint) => items.push({ mesh, a, b, r: [r0, r1], tint });

  if (want.roll) {   // a tight ball turning over forwards
    const a = Math.min(1, P.time / FEEL.roll) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), q = (r, u, f) => at(r, .48 + u * ca - f * sa, f * ca + u * sa);
    limb(q(0, -.16, -.12), q(0, .2, -.06), .19, .2, K.suit); limb(q(0, .33, .1), q(0, .35, .12), .135, .13, K.cap); for (const e of [-1, 1]) { const k = q(e * .13, .06, .3), h = q(e * .11, -.22, -.04), f = q(e * .12, -.32, .2); limb(h, k, .1, .085, K.suit); limb(k, f, .08, .06, K.suit); limb(q(e * .24, .2, 0), q(e * .22, -.02, .26), .06, .05, C.skin); }
    return;
  }
  const hipY = .93 - slide * .62 - crouch * .44 - down * .5 + bounce - P.dip * .8, hip = at(0, hipY, -slide * .12), tilt = clamp(ahead, -1, 1.5) * .1 + pose.run * .16 - slide * .62 + crouch * .42 + down * .5;
  const chest = add(add(add(hip, U, .43 * Math.cos(tilt)), F, .43 * Math.sin(tilt)), R, P.lean * .05), neck = add(add(chest, U, .16 * Math.cos(tilt * .6)), F, .16 * Math.sin(tilt * .6)), head = add(add(neck, U, .15), F, .03 - slide * -.06);
  limb(hip, add(hip, U, .07), .15, .15, K.suit); limb(add(hip, U, .1), chest, .15, .185, K.suit); limb(neck, add(neck, U, .05), .06, .06, C.skin); limb(head, add(head, U, .04), .115, .115, C.skin); limb(add(add(head, U, .055), F, -.018), add(add(head, U, .075), F, -.022), .122, .112, K.cap);
  limb(add(add(head, F, .1), R, -.045), add(add(head, F, .1), R, .045), .034, .034, K.eyes); limb(add(chest, F, -.17), add(hip, add(U.map(k => k * .16), F, -.17)), .1, .1, K.pack);   // goggles and a float on the back
  /* legs */
  for (const e of [-1, 1]) {
    const h = add(hip, R, e * .1), ph = step + (e > 0 ? Math.PI : 0), swing = Math.cos(ph) * .36 * go, lift = Math.max(0, -Math.sin(ph)) * (.16 + .2 * pose.run) * Math.min(1, go);
    let foot = at(e * .1 + swing * side * .8, .075 + lift, swing * ahead * (Math.abs(ahead) + Math.abs(side) > .1 ? 1 : 0)); const up = at(e * .13, hipY - (e > 0 ? .62 : .48), e > 0 ? .12 : -.22), out = at(e * .12, e > 0 ? .1 : .2, e > 0 ? .78 : .42);
    foot = foot.map((k, i) => lerp(lerp(k, up[i], air), out[i], slide)); const [knee, end] = joint(h, foot, .45, .45, add(F, U, slide * 1.2)); limb(h, knee, .098, .075, K.suit); limb(knee, end, .072, .052, K.suit); const toe = add(add(end, F, .15), U, slide * .12 - .01); limb(add(end, U, -.015), toe, .058, .05, K.shoes);
  }
  /* weapon and arms: the barrel looks where the camera looks, not where the hips do */
  const cp = Math.cos(P.pitch), A = [Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp], side2 = [Math.cos(P.yaw) * P.side, 0, Math.sin(P.yaw) * P.side], turned = Math.abs(wrap(P.body - P.yaw)), low = smooth(.7, 1.3, turned) * (P.ads > .3 ? 0 : 1) * .999;
  const busy = P.healing ? 1 : P.reload > 0 ? Math.sin(Math.min(1, P.reload / .3) * Math.PI / 2) : 0, change = P.swap > 0 ? Math.sin(P.swap / SWAP * Math.PI) : 0, dir = unit([lerp(A[0], F[0] * .4 + R[0] * -.6, low), lerp(A[1], -.55, low) - busy * .35 - change * .9 + P.kick * .09, lerp(A[2], F[2] * .4 + R[2] * -.6, low)]);
  const shoulder = add(add(chest, side2, .17), U, .06), grip = add(add(add(chest, side2, .24 - low * .16), dir, .3 - P.kick * .11), U, lerp(.0, .15, P.ads) - change * .25), long = P.weapon ? .24 : .52, muzzle = add(grip, dir, long);
  limb(add(grip, dir, P.weapon ? -.04 : -.2), add(grip, dir, long * .6), .036, .034, C.navy); limb(add(grip, dir, long * .5), muzzle, .02, .018, C.steel); limb(grip, add(grip, U, -.11), .026, .024, C.navy); if (!P.weapon) limb(add(add(grip, dir, .14), U, -.03), add(add(grip, dir, .17), U, -.17 - busy * .1), .026, .024, C.sun);
  const hold = P.weapon ? add(add(grip, U, -.05), side2, -.04) : add(add(grip, dir, .3), U, -.045), belt = add(hip, R, -.2 * P.side), left = hold.map((k, i) => lerp(k, belt[i], busy * (.5 + .5 * Math.sin(P.reload * 7))));
  for (const [sh, hand, e] of [[shoulder, add(grip, U, -.06), 1], [add(add(chest, side2, -.18), U, .06), left, -1]]) { const [el, end] = joint(sh, hand, .29, .27, add(add([0, -1, 0], side2, e * .7), F, -.2)); limb(sh, el, .068, .052, K.suit); limb(el, end, .05, .04, C.skin); limb(end, add(end, dir, .04), .045, .04, C.skin); }
  pose.muzzle = muzzle; pose.dir = dir;
}
