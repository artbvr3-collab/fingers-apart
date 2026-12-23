/* The pose of a person: from the state of the player or an enemy to the bones of bones.js. Everything is worked out in the
   body's own directions and turned into the world at the end. Reads the game, never changes it. */
import { clamp, lerp, smooth, wrap } from './core/util.js';
import { FEEL, SWAP } from './core/player.js';
import { RECOIL, recoilOf } from './core/recoil.js';
import { DRAW, BACK, SWING, AFTER } from './core/nades.js';
import { ARM, LEG, BONE, BONES, REST, HEAD, NECK, CHEST, add, between, carry, cross, dot, frame, mix, spot, unit } from './bones.js';

const UP = [0, 1, 0], MUZZLE = [.52, .245], HOLD = [.25, 0];   // SMG, pistol: metres from the grip to the muzzle and to the other hand
/* the middle joint of a limb, pushed towards `pole` → its three frames' places and the direction it bends to */
function limb(a, b, l1, l2, pole) {
  let d = add(b, a, -1), L = Math.hypot(...d); const max = (l1 + l2) * .998; if (L > max) { b = add(a, d, max / L); L = max; d = add(b, a, -1); }
  const u = unit(d), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L || 1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), s = unit(add(pole, u, -dot(pole, u))), m = add(add(a, u, x), s, h), across = cross(add(m, a, -1), s.map(v => -v)), bend = q => cross(across, q), p = add(m, a, -1), q = add(b, m, -1); return { up: frame(a, p, bend(p)), low: frame(m, q, bend(q)), end: b };
}
const blend = (a, b, k) => k <= 0 ? a : k >= 1 ? b : frame(mix(a.o, b.o, k), mix(a.y, b.y, k), mix(a.z, b.z, k));
/* a direction turned by `a` around the axis `s`, a unit vector */
const swing = (v, s, a) => { const c = Math.cos(a), x = cross(s, v), k = dot(s, v) * (1 - c), n = Math.sin(a); return [0, 1, 2].map(i => v[i] * c + x[i] * n + s[i] * k); };
/* a direction by its turn to the right and its lean forwards */
const facing = (yaw, lean) => { const f = [Math.sin(yaw), 0, Math.cos(yaw)], s = Math.sin(lean), c = Math.cos(lean); return { y: [f[0] * s, c, f[2] * s], z: [f[0] * c, -s, f[2] * c] }; };

/* The hand with a grenade, from the middle of the chest: [away from the body on its own side, up, forward], then where the forearm points and where
   the head of the grenade does. Out of the belt, ready beside the shoulder, back behind the head, over it and down across the body */
const BELT = [[.22, -.36, .04], [.2, -.9, .2], [-.6, .2, .7]], HELD = [[.30, .02, .30], [-.1, .8, .5], [-.35, .75, -.5]], COCK = [[.31, .20, -.25], [.05, .80, -.55], [-.15, .75, .75]], LEAVE = [[.27, .42, .40], [-.05, .45, .9], [-.6, .75, -.2]], DOWN = [[-.04, -.26, .44], [-.5, -.65, .55], [-.6, .2, -.6]];
const key = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
/* { at: one of these, wind: -1 the shoulder is far back, 1 it is far ahead } */
function throwing(P) {
  const n = P.nade, t = P.toss; if (!n) { const k = t ? t.t / AFTER : 1, s = smooth(0, .75, k); return { at: key(LEAVE, DOWN, s), wind: 1 - smooth(.2, 1, k) }; }
  const out = smooth(0, 1, Math.min(1, n.t / DRAW)), back = smooth(0, 1, Math.min(1, n.arm / BACK)), go = Math.min(1, n.go / SWING), at = key(key(BELT, HELD, out), COCK, back); return { at: go ? key(at, LEAVE, go) : at, wind: go ? lerp(-back, 1, go) : -back };
}
/* pose keeps what goes on from frame to frame and takes the result: bones, muzzle and dir of the weapon, lamp (height and distance
   of the flashlight before the body), side of it, rough: capsules for the reflections */
export function figure(P, pos, dt, pose) {
  const s = Math.sin(P.body), c = Math.cos(P.body), local = ([x, y, z]) => [x * c + z * s, y, x * s - z * c], world = ([r, u, f]) => [pos.x + c * r + s * f, pos.y + u, pos.z + s * r - c * f], turn = ([r, u, f]) => [c * r + s * f, u, s * r - c * f];
  const v = local([P.v.x, 0, P.v.z]), side = v[0] / FEEL.jog, ahead = v[2] / FEEL.jog, go = clamp(P.speed / FEEL.jog, 0, 1.4), want = { slide: +(P.state === 'slide'), roll: +(P.state === 'roll'), air: +!P.grounded, down: +(P.down > 0), run: +!!P.running, heal: +!!P.healing, nade: +!!(P.nade || P.toss && P.toss.t < AFTER * .62) };
  for (const k in want) pose[k] = lerp(pose[k] ?? 0, want[k], 1 - Math.exp(-dt * (k === 'roll' ? 26 : k === 'nade' ? 18 : 15)));
  const { slide, air, down, roll } = pose, up = 1 - roll, crouch = P.state === 'slide' ? 0 : smooth(0, 1, P.low) + (P.spring ? .45 : 0), step = P.stride * (P.running ? 1.75 : 2.15), walk = Math.min(1, go) * (1 - air) * up * (1 - slide), bounce = Math.abs(Math.sin(step)) * .05 * go * (1 - air), still = (1 - Math.min(1, go * 2)) * (1 - air) * (1 - slide) * (1 - down) * up;

  /* where the weapon looks: with the camera, not with the hips; turned far away from it, running, it is carried low */
  const cp = Math.cos(P.pitch), A = local([Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp]), off = wrap(P.yaw - P.body), low = Math.max(smooth(.7, 1.3, Math.abs(off)) * (P.ads > .3 ? 0 : 1), pose.run, down) * .999;
  if (P.reload > (pose.was || 0) + .02) pose.whole = P.reload; pose.was = P.reload; const load = P.reload > 0 ? 1 - P.reload / (pose.whole || P.reload) : 1, busy = P.reload > 0 ? smooth(0, .12, load) * smooth(1, .88, load) : 0, change = P.swap > 0 ? Math.sin(P.swap / SWAP * Math.PI) : 0, heal = pose.heal, hand = clamp(P.side, -1, 1), ready = (1 - low) * up;
  const shot = recoilOf(P), nade = pose.nade * (1 - down), toss = nade > .001 ? throwing(P) : null, wind = toss ? toss.wind * nade * up : 0, loose = ready * (1 - change) * (1 - nade), flick = shot.gun * loose, heave = shot.arms * loose * lerp(RECOIL.hip, 1, P.ads), give = P.arms ? shot.body * loose : 0;   // the enemies move only gun and arms: head and trunk stay where hits count

  /* trunk and head */
  const sway = Math.sin(step) * walk, twist = clamp(off, -1, 1) * .5 * (1 - low) * up + hand * (.5 * ready * (1 - .4 * pose.heal) + give * RECOIL.twist - wind * .55), tilt = clamp(ahead, -1, 1.5) * .1 + pose.run * .16 - slide * .62 + crouch * .42 + down * .62 - give * RECOIL.body + wind * .16;
  let hip = [0, .93 - slide * .74 - crouch * .44 - down * .47 + bounce * (1 - down) - P.dip * .8 - give * RECOIL.sink, -slide * .12 - give * RECOIL.sink * .7]; hip = mix(hip, [0, .33, -.17], roll); const bow = lerp(tilt, .8, roll), belly = facing(twist * .35 - sway * .07, bow * .75), pelvis = frame(hip, belly.y, belly.z);
  const chestAt = add(add(hip, [0, Math.cos(bow), Math.sin(bow)], CHEST - .93), [1, 0, 0], P.lean * .05 * up), rib = facing(twist + sway * (.06 + .06 * pose.run), lerp(bow * (1 - .25 * crouch), 1.25, roll)), chest = frame(chestAt, add(rib.y, [1, 0, 0], P.lean * .08), rib.z);
  const nod = lerp(tilt * .6, 1.5, roll), neck = add(chestAt, [0, Math.cos(nod), Math.sin(nod)], NECK - CHEST), look = facing(clamp(off, -1.1, 1.1) * up * (1 - down), clamp(-P.pitch * .55 + down * .7 + pose.run * .05, -.45, .8) * up + roll * 1.9), head = frame(add(neck, mix([0, HEAD[1] - NECK, HEAD[2] + slide * .06], [0, .02, .12], roll)), look.y, look.z);

  /* the weapon */
  const sd = unit(local([Math.cos(P.yaw), 0, Math.sin(P.yaw)])), one = P.weapon ? 1 : 0, rest = [-.62 * hand, -.42, .5], hang = Math.max(low, nade); let dir = unit([lerp(A[0], rest[0], hang), lerp(A[1], rest[1], hang) - busy * .3 - heal * .5 - change * .9 + (one ? 0 : P.kick * .06), lerp(A[2], rest[2], hang)]); const flat = unit(cross(dir, UP)), reach = swing(dir, flat, heave * RECOIL.arms); let grip = add(add(add(chestAt, sd, lerp(.19 - low * .05 + heave * RECOIL.out, -.15, nade) * hand), reach, lerp(lerp(.30, .24, low), .30, nade) - (one ? shot.arms * loose * RECOIL.back : P.kick * .045)), UP, P.ads * .15 * (1 - hang) - .02 - change * .25 - low * .06 * (1 - nade) - heal * .08 - nade * .30);
  if (one) grip = add(grip, reach, .08 * (1 - low)); if (roll > 0) { dir = unit(mix(dir, [-.85 * hand, .5, .2], roll)); grip = mix(grip, [.12 * hand, .40, .26], roll); }
  const lay = -hand * (busy * .5 + low * .35 * (1 - nade)), tip = Math.min(1.9, heave * RECOIL.arms + flick * RECOIL.wrist), over = swing(unit(add(UP, unit(cross(UP, dir)), lay)), flat, tip); if (tip) dir = unit(add(swing(dir, flat, tip), sd, flick * shot.turn * .16)); const gun = frame(grip, over, dir), at = (x, y, z) => spot(gun, x, y, z);   // gun.z looks out of the barrel, gun.y is its upper side

  /* hands: one on the grip, the other one before it or around it; for a reload that one takes the magazine to the belt and a new one back */
  const fist = (e, o, along, thumb, rod = .078, palm = .03) => { const f = frame(o, along, thumb); return { ...f, o: spot(f, -e * palm, -rod, 0) }; };
  const trigger = e => fist(e, at(0, -.075, -.012), gun.z, gun.y), support = e => one ? fist(e, at(e * .012, -.085, .004), add(gun.z, gun.x, -e * .55), gun.y, .085, .055) : fist(e, at(0, -.075, HOLD[0]), add(gun.z, gun.x, -e * .25), gun.y);
  const take = smooth(.06, .2, load) * smooth(1, .84, load), away = smooth(.22, .42, load) * smooth(.74, .54, load), well = one ? [0, -.03, .06] : [0, -.13, .1];
  const free = e => { let f = support(e); if (take > 0 || heal > .01) { const m = fist(e, at(...well), add(gun.z, gun.x, -e * 1.6), gun.y), belt = frame(add(hip, [e * .19, .08, .1]), [e * -.1, -.75, .5], [0, .4, .9]), pouch = frame(add(chestAt, [e * .06, -.12 + .05 * Math.sin(P.time * 9), .2]), [-e * .8, .3, .3], UP); f = blend(blend(f, m, take), belt, away); f = blend(f, pouch, heal); } return f; };
  /* a grenade: the hand on the side of the camera takes it and throws, the other one holds the gun low before the body */
  const face = unit([A[0], 0, A[2]]), lob = e => { const [o, along, head] = toss.at, to = v => add(add([0, v[1], 0], sd, v[0] * hand), face, v[2]); return fist(e, add(chestAt, to(o)), to(along), to(head), .05, .045); };
  const hands = [1, -1].map(e => { const k = smooth(0, 1, (e * hand + 1) / 2), own = k >= 1 ? trigger(e) : k <= 0 ? free(e) : blend(free(e), trigger(e), k); return !toss ? own : blend(own, k >= 1 ? lob(e) : k <= 0 ? trigger(e) : blend(trigger(e), lob(e), k), nade); });

  const M = pose.bones ??= new Float32Array(BONES * 12), { arm, leg } = BONE, rough = pose.rough ??= [], put = (i, a, b, r, kind) => { const q = rough[i] ??= { r: [r, r], kind }; q.a = a; q.b = b; }; carry(M, BONE.pelvis, pelvis, REST.pelvis); carry(M, BONE.chest, chest, REST.chest); carry(M, BONE.head, head, REST.head); between(M, BONE.spine, BONE.pelvis, BONE.chest, [0, 1.12, 0]); between(M, BONE.neck, BONE.chest, BONE.head, [0, NECK, 0]); carry(M, BONE.gun, gun, REST.gun); const other = hands[hand >= 0 ? 1 : 0]; carry(M, BONE.mag, P.reload > 0 && away > 0 ? blend(gun, { ...gun, o: add(spot(other, (hand >= 0 ? -1 : 1) * .03, .078, 0), spot({ ...gun, o: [0, 0, 0] }, ...well), -1) }, smooth(0, .25, away)) : gun, REST.gun);
  put(0, spot(pelvis, 0, .03, 0), spot(chest, 0, -.06, 0), .15, 'suit'); put(1, spot(chest, -.1, .02, 0), spot(chest, .1, .02, 0), .115, 'plate'); put(2, spot(chest, 0, -.22, -.17), spot(chest, 0, .03, -.17), .09, 'pack'); put(3, spot(head, 0, 0, -.01), spot(head, 0, .045, -.01), .125, 'head'); put(4, spot(head, -.04, .035, .1), spot(head, .04, .035, .1), .036, 'eyes'); put(5, at(0, 0, one ? -.03 : -.18), at(0, 0, MUZZLE[one]), .024, 'gun');
  for (const [i, e] of [[0, 1], [1, -1]]) {
    const Q = REST.limbs[i], b = arm[i], sh = spot(chest, e * .18, .06, 0), H = hands[i], { up: u, low: l, end } = limb(sh, H.o, ...ARM, add(add([0, -1, 0], [1, 0, 0], e * (.75 + .5 * roll - .3 * P.ads * ready)), [0, 0, 1], -.35)), h = { ...H, o: end }; if (toss && e === (hand >= 0 ? 1 : -1)) pose.grip = { o: spot(h, e * .045, .05, .034), up: h.z };
    carry(M, b + 1, u, Q.arm[0]); carry(M, b + 3, l, Q.arm[1]); carry(M, b + 4, h, Q.arm[2]); between(M, b, BONE.chest, b + 1, Q.arm[0].o); between(M, b + 2, b + 1, b + 3, Q.arm[1].o); put(6 + i, u.o, l.o, .06, 'suit'); put(8 + i, l.o, spot(h, 0, .08, 0), .046, 'suit');
    /* legs: the foot is ahead when it lands, the heel leaves the floor first */
    const ph = step + (e > 0 ? Math.PI : 0), cos = Math.cos(ph), lift = Math.max(0, -Math.sin(ph)) * (.16 + .2 * pose.run) * Math.min(1, go), way = Math.abs(ahead) + Math.abs(side) > .1 ? cos * .36 * go : 0, back = clamp(cos * Math.sign(ahead || 1), -1, 1); let toe = walk * Math.min(1, Math.abs(ahead)) * (.75 * smooth(.1, -1, back) - .3 * smooth(.45, 1, back)) + lift * .8, foot = [e * (.1 + still * .035 + crouch * .035) + way * side * .8, .075 + lift + Math.max(0, toe) * .07 * walk, way * ahead + still * -.10 * e * hand + crouch * (1 - Math.min(1, go)) * -.13 * e * hand];
    foot = mix(foot, [e * .13, hip[1] - (e > 0 ? .62 : .48), e > 0 ? .12 : -.22], air); toe = lerp(toe, e > 0 ? .25 : .7, air); foot = mix(foot, [e * .12, e > 0 ? .1 : .2, e > 0 ? .78 : .42], slide); toe = lerp(toe, e > 0 ? -.75 : -.2, slide); foot = mix(foot, [e * .13, .09, -.38], down); toe = lerp(toe, 1.35, down); foot = mix(foot, [e * .1, .15, .1], roll); toe = lerp(toe, .5, roll);
    const j = spot(pelvis, e * .1, 0, 0), g = limb(j, foot, ...LEG, [e * (.10 + .35 * crouch * still + .5 * roll) + twist * .3, slide * 1.2 + roll * .6, 1]), f = facing(twist * .3 + e * .12 * (still + crouch * .5), toe), ft = frame(g.end, f.y, f.z), n = leg[i];
    carry(M, n + 1, g.up, Q.leg[0]); carry(M, n + 3, g.low, Q.leg[1]); carry(M, n + 4, ft, Q.leg[2]); between(M, n, BONE.pelvis, n + 1, Q.leg[0].o); between(M, n + 2, n + 1, n + 3, Q.leg[1].o); put(10 + i, g.up.o, g.low.o, .078, 'legs'); put(12 + i, g.low.o, g.end, .058, 'legs'); put(14 + i, spot(ft, 0, -.02, -.02), spot(ft, 0, -.025, .12), .048, 'boots');
  }
  /* a roll turns all of it over forwards; then into the world */
  let ca = 1, sa = 0, drop = 0; if (P.state === 'roll') { const a = Math.min(1, P.time / FEEL.roll) * Math.PI * 2; ca = Math.cos(a); sa = Math.sin(a); drop = .12 * Math.sin(clamp((a - 2) / 3.6, 0, 1) * Math.PI); }   /* drop: down on the pack */ const spin = ([r, u, f]) => [r, .48 - drop + (u - .48) * ca - f * sa, f * ca + (u - .48) * sa], over2 = sa || ca < 1;
  for (let b = 0; b < BONES; b++) { const k = b * 12; for (let j = 0; j < 4; j++) { let r = M[k + j], u = M[k + 4 + j], f = M[k + 8 + j]; if (over2) { const t = j === 3 ? .48 : 0, w = u - t; u = t + w * ca - f * sa - (j === 3 ? drop : 0); f = f * ca + w * sa; } M[k + j] = c * r + s * f + (j === 3 ? pos.x : 0); M[k + 4 + j] = u + (j === 3 ? pos.y : 0); M[k + 8 + j] = s * r - c * f + (j === 3 ? pos.z : 0); } }
  for (const q of rough) { q.a = world(over2 ? spin(q.a) : q.a); q.b = world(over2 ? spin(q.b) : q.b); }
  /* where the grenade is, and its own direction upwards */
  const g = pose.grip; pose.palm = P.nade && nade > .05 ? { at: world(over2 ? spin(g.o) : g.o), up: turn(g.up), k: nade } : null;
  pose.muzzle = world(at(0, one ? .017 : .004, MUZZLE[one])); pose.dir = turn(gun.z); pose.side = hand; const lamp = spot(chest, hand * .15, .16, .09); pose.lamp = [lerp(lamp[1], .7, roll), lerp(lamp[2], .1, roll), Math.abs(lamp[0])]; return pose;
}
