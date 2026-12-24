/* The pose of a person: from the state of the player or an enemy to the bones of bones.js. Everything is worked out in the
   body's own directions and turned into the world at the end. Reads the game, never changes it. */
import { clamp, ease, lerp, smooth, wrap } from './core/util.js';
import { FEEL, SWAP } from './core/player.js';
import { GUNS } from './core/combat.js';
import { RECOIL, recoilOf, pumpOf } from './core/recoil.js';
import { DRAW, BACK, SWING, AFTER } from './core/nades.js';
import { BATON } from './core/melee.js';
import { moving, armOf, TROT } from './moves.js';
import { ARM, LEG, BONE, BONES, REST, HEAD, NECK, CHEST, add, between, carry, cross, dot, frame, mix, spot, unit } from './bones.js';

const SLUNG = [.55, .835];   // across the back: the butt points to the right shoulder, the gun lies flat
/* SMG, pistol, pump shotgun, rifle: metres from the grip to the muzzle, how high the barrel lies, metres to the other hand, and where that one loads */
const UP = [0, 1, 0], MUZZLE = [.52, .33, .66, .78], BORE = [.004, .017, .022, .020], HOLD = [.25, 0, .25, .24], WELL = [[0, -.13, .1], [0, -.03, .06], [0, -.05, .11], [0, .01, .06]], PISTOL = 1, SHOTGUN = 2, RIFLE = 3;
const STROKE = .085, BREAK = .62, HINGE = [0, -.012, .15];   // metres the pump goes back; radians the barrel of the rifle drops, and around what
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
/* A blow with the baton, the same three things as above; the third is where the baton points. In turns from outside inwards and back again:
   drawn back beside the head, through the middle, across the body; then from there, and out to the side. wind as above */
const BLOWS = [[
  [0, [[.20, -.30, .10], [.25, -.75, .5], [.1, .5, .8]], 0], [.09, [[.40, .24, -.10], [.35, .85, -.25], [.25, .60, -.75]], -1], [BATON.hit, [[.06, .06, .52], [-.15, -.05, 1], [-.35, .22, .9]], .75], [.25, [[-.20, -.14, .36], [-.75, -.3, .55], [-.95, -.25, .15]], 1], [.38, [[-.18, -.20, .30], [-.75, -.35, .5], [-.8, .1, .2]], .7]], [
  [0, [[-.18, -.20, .30], [-.75, -.35, .5], [-.8, .1, .2]], .7], [.08, [[-.22, .10, .26], [-.85, .1, .3], [-.8, .5, -.35]], 1], [BATON.hit, [[.10, .06, .52], [.05, -.02, 1], [.25, .2, .95]], .1], [.25, [[.46, .02, .20], [.75, .05, .6], [.9, .15, -.05]], -.8], [.38, [[.40, -.10, .18], [.6, -.2, .6], [.6, .5, .3]], -.6]]];
function clubbing({ t, n }) {
  const B = BLOWS[n % 2]; let i = 1; while (i < B.length - 1 && t > B[i][0]) i++; const [t0, a, w0] = i === 1 && n ? [0, ...BLOWS[(n + 1) % 2].at(-1).slice(1)] : B[i - 1], [t1, b, w1] = B[i], k = clamp((t - t0) / (t1 - t0), 0, 1), s = t1 === BATON.hit ? k * k * (1.6 - .6 * k) : smooth(0, 1, k); return { at: key(a, b, s), wind: lerp(w0, w1, s) };
}
/* The gait. A planted foot is held in the world where it came down, so it cannot slide whatever the body does; the other one swings from where it left
   the floor to where the hip will need it. `phase` counts strides (two steps), the left foot is half a stride behind the right one: it is added up
   with a pace that follows the smoothed speed, so nothing jumps when a sprint starts. A foot is on the floor for the share `duty` of a stride:
   above a half is a walk, below it both are off the floor for a moment. */
export const GAIT = {
  reach: [.74, .68, .95],               // metres the body goes over a planted foot at most: walk, jog, sprint
  walk: [1.65, .57], jog: [2.2, .23], run: [2.15, .153], side: .75,   // steps a second: standing still, and more for every m/s; a sprint; more for steps to the side
  front: [.35, .28, .46],               // how much of that way lies ahead of the hips where the foot lands: walk, jog, sprint; backwards it is more than half
  wide: [.10, .062, .045, .075],        // metres from the middle to a foot: standing, walk, jog, sprint
  ankle: .075, ball: .12, heel: .055,   // metres: height of the ankle, and from under it to where the foot rolls off and lands
  leg: LEG[0] + LEG[1] - .006,
};
/* where the ankle is before and above a foot that rolls over its ball (a > 0) or its heel */
export const rollX = a => { const { ankle: h, ball: b, heel: e } = GAIT; return a > 0 ? b - b * Math.cos(a) + h * Math.sin(a) : e * Math.cos(a) - e + h * Math.sin(a); }, rollY = a => GAIT.ankle * Math.cos(a) + (a > 0 ? GAIT.ball : GAIT.heel) * Math.abs(Math.sin(a));
function gait(P, pos, dt, pose, crouch) {
  const g = pose.gait ??= { vx: P.v.x, vz: P.v.z, phase: .1, hips: 0, feet: [1, -1].map(e => ({ e, down: true, x: 0, z: 0, yaw: 0, ox: 0, oz: 0, oy: 0, off: 0, t: 0, span: 1, land: 0, side: 0, ahead: 0, turn: 0, lift: 0, toe: 0 })) }, s = Math.sin(P.body), c = Math.cos(P.body), near = 1 - Math.exp(-dt * 20);
  g.vx += (P.v.x - g.vx) * near; g.vz += (P.v.z - g.vz) * near; const side = g.vx * c + g.vz * s, ahead = g.vx * s - g.vz * c, v = Math.hypot(side, ahead), go = smooth(.15, 1.3, v), hand = clamp(P.side, -1, 1);
  const calm = Math.max(P.ads, crouch) * smooth(3.4, 2.5, v), run = smooth(1.6, 2.6, v) * (1 - calm), fast = pose.run * smooth(3.1, 4.9, v), rate = ([a, b]) => a + b * v, by = (stand, walk, jog, sprint) => lerp(lerp(stand, lerp(walk, jog, run), go), sprint, fast);
  /* the hips turn towards the way, backwards the other way round, so that nobody has to cross the legs */
  const way = Math.atan2(side, ahead), far = Math.abs(way), goal = Math.sign(way) * (far * smooth(1.95, 1.65, far) - (Math.PI - far) * smooth(1.65, 1.95, far)) * lerp(.42, .52, fast) * go * (hand * way < 0 ? .85 : 1); g.hips += (goal - g.hips) * (1 - Math.exp(-dt * 11));
  const hs = Math.sin(g.hips), hc = Math.cos(g.hips), along = v > .01 ? (ahead * hc + side * hs) / v * go : 0, cross = v > .01 ? Math.abs(side * hc - ahead * hs) / v * go : 0;   // cross: how much of the way goes to the side of the hips
  const M = pose.manner, own = M ? clamp(along, 0, 1) * (1 - crouch) * go : 0, jog = own * (1 - fast);   // own: how much of a recorded manner shows, only forwards
  const strike = along > 0 ? lerp(.1, by(0, -.18, -.04, -.1), along) : lerp(.1, .4, -along) * go, off = (along > 0 ? lerp(.4, by(0, .85, .9, .95), along) : lerp(.4, .05, -along)) * go;
  const steps = by(3.4, Math.min(3.4, rate(GAIT.walk)), rate(GAIT.jog), rate(GAIT.run)) * (M ? lerp(1, M.pace, jog) : 1) + GAIT.side * cross, pace = steps / 2, duty = Math.min(.6, (by(GAIT.reach[0], ...GAIT.reach) - .25 * cross - .06 * Math.max(0, -along)) * pace / Math.max(v, .01));
  const wide = (M ? lerp(by(...GAIT.wide), M.wide, own) : by(...GAIT.wide)) + crouch * (1 - go) * .035 + cross * .03, stagger = hand * (1 - go) * -(.10 + crouch * .03), out = M ? lerp(by(.12, .06, .05, .12), M.turned, own) : by(.12, .06, .05, .12), stay = duty / pace, front = lerp(by(GAIT.front[0], ...GAIT.front), lerp(.38, .56, Math.max(0, -along)), Math.max(cross, -along, 0) * (1 - fast)) * stay, swing = (1 - duty) / pace;
  const loose = !P.grounded || P.state !== 'run' || P.down > 0, homeX = e => e * (wide * hc + stagger * hs), homeZ = e => e * (stagger * hc - wide * hs), keep = (f, x, z) => { f.x = pos.x + c * x + s * z; f.z = pos.z + s * x - c * z; f.yaw = P.body + g.hips + f.e * out; };
  let away = v > .25; for (const f of g.feet) { const dx = f.x - pos.x, dz = f.z - pos.z; if (f.down) { f.side = dx * c + dz * s; f.ahead = dx * s - dz * c; f.turn = wrap(f.yaw - P.body); } if (!f.down || Math.hypot((f.side - homeX(f.e)) / .09, (f.ahead - homeZ(f.e)) / .19) > 1 || Math.abs(f.turn - g.hips - f.e * out) > .45) away = true; }
  /* somebody who stood still leaves with the foot that is further behind */
  if (away && g.rest) { const [a, b] = g.feet, back = f => v > .25 ? f.side * side + f.ahead * ahead : -Math.hypot(f.side - homeX(f.e), f.ahead - homeZ(f.e)) - Math.abs(f.turn - g.hips - f.e * out) * .2; g.phase = back(a) < back(b) ? duty : duty + .5; }
  g.rest = !away; if (away) g.phase = (g.phase + dt * pace) % 1;
  for (const f of g.feet) {
    const { e } = f, p = (g.phase + (e < 0 ? .5 : 0)) % 1, hx = homeX(e), hz = homeZ(e), jump = !f.at || Math.hypot(f.side - hx, f.ahead - hz) > 1.7; f.at = true;
    if (loose || jump) { f.down = true; const t = p < duty ? front - p / pace : front - stay + smooth(duty, 1, p) * stay, k = jump ? 1 : near; keep(f, f.side += (hx + side * t - f.side) * k, f.ahead += (hz + ahead * t - f.ahead) * k); f.turn = g.hips + e * out; f.lift *= 1 - k; f.toe *= 1 - k; continue; }
    if (f.down) {
      const late = -((f.side - hx) * side + (f.ahead - hz) * ahead) / (v || 1) > v * (stay - front) + .07;   // the body runs away from it: at a start, or when it turns round
      if (away && (p >= duty && p < .8 || late && v > .5) && (v > .25 || Math.hypot((f.side - hx) / .07, (f.ahead - hz) / .15) > 1 || Math.abs(f.turn - g.hips - e * out) > .12)) { f.down = false; f.t = 0; f.span = Math.max(.38, 1 - p); f.land = p + f.span - 1; f.ox = f.side; f.oz = f.ahead; f.oy = f.turn; f.off = f.toe; }
    } else if ((f.t += dt * pace / f.span) >= 1) { f.down = true; const t = front - (f.land + (f.t - 1) * f.span) / pace; keep(f, f.side = hx + side * t, f.ahead = hz + ahead * t); f.turn = g.hips + e * out; }
    if (f.down) {
      const q = p > .8 ? 0 : clamp(p / duty, 0, 1), lag = clamp(f.turn - g.hips - e * out, -.7, .7); f.turn = g.hips + e * out + lag; f.yaw = P.body + f.turn; f.lift = 0; const toe = strike * smooth(.24, 0, q) + off * smooth(.45, 1, q) ** 1.3; f.toe += (toe - f.toe) * (1 - Math.exp(-dt * 60));
    } else {
      const { t } = f, u = 1 - t, k = 3 * t * t - 2 * t * t * t, m0 = t * u * u * Math.min(swing, .22) * (.8 - .6 * cross), m1 = t * t * u * Math.min(swing, lerp(.17, .25, fast)), to = front - f.land / pace, lx = hx + side * to, lz = hz + ahead * to;
      f.side = f.ox + (lx - f.ox) * k - side * m0 + side * m1; f.ahead = f.oz + (lz - f.oz) * k - ahead * m0 + ahead * m1; f.turn = f.oy + wrap(g.hips + e * out - f.oy) * k;
      f.lift = Math.sin(Math.PI * t ** .8) ** lerp(.95, 1.2, fast) * by(.05, .11, M ? lerp(.25, M.lift, own) : .25, M ? lerp(.33, .27, own) : .33) * (1 - .35 * Math.max(cross, -along, 0)); f.toe = lerp(f.off, strike, smooth(.12, .95, t)) + Math.sin(Math.PI * Math.min(1, t / .7)) * by(0, 0, M ? lerp(.3, M.kick, own) : .3, M ? lerp(.5, .32, own) : .5) * Math.max(0, along);
    }
  }
  const beat = Math.cos(4 * Math.PI * (g.phase - duty / 2)), swayed = Math.cos(2 * Math.PI * g.phase); g.go = go; g.fore = ahead; g.sway = swayed * go;   // sway: 1 when the right foot comes down before the body
g.turn = by(0, .1, .08, .16); g.high = by(0, -.03, -.045, -.07) - go * beat * by(0, -.012, .03, .036); g.over = Math.cos(2 * Math.PI * (g.phase - duty / 2)) * by(0, .018, .012, .018); g.own = null;
  if (M) { const m = g.own = moving(M, g.phase, duty, own); g.knee = lerp(.1, M.knee, own); g.high = lerp(g.high, 0, own) + m.high; g.over = lerp(g.over, 0, own) + m.over; }
  g.arm = e => armOf(TROT, g.phase + (TROT.s.duty - duty) / 2 + (e < 0 ? .5 : 0));   // everybody's free arms go like this
  return g;
}
/* `max` is never reached: the way there gets slower and slower */
const soft = (v, max) => max * Math.tanh(v / max);

const SOFT = [['slide', 15], ['roll', 26]];   // how quickly the pose follows, 1/s
/* how much of a roll is done after the share t of its time: it gathers speed, turns evenly and brakes. In and out: shares of the time */
const IN = .22, OUT = .16, turned = t => { const v = 1 / (1 - (IN + OUT) / 2); return t < IN ? v * t * t / (2 * IN) : t > 1 - OUT ? 1 - v * (1 - t) ** 2 / (2 * OUT) : v * (t - IN / 2); };

/* a hand around something: where that is, where the forearm and the thumb point */
const fist = (e, o, along, thumb, rod = .078, palm = .03) => { const f = frame(o, along, thumb); return { ...f, o: spot(f, -e * palm, -rod, 0) }; };
/* an arm with nothing in its hand: hanging while standing, swinging as recorded on the way */
function loosely(G, e, sh, walk, twist) {
  const k = G.go * walk, r = G.arm(e), hang = { hand: [.07, -.545, .05], elbow: [.06, -.28, -.03] }, s = Math.sin(twist), c = Math.cos(twist), to = n => { const [x, y, z] = mix(hang[n], r[n], k), a = x * e; return [a * c + z * s, y, z * c - a * s]; }, hand = to('hand'), elbow = to('elbow'), d = add(hand, elbow, -1);
  return { hand: frame(add(sh, hand), d, [-e * .35, .25, 1]), pole: add(elbow, [e * .05, 0, -.08]) };
}

/* the pistol in a hand that hangs or swings: the barrel goes on from the forearm, a little forwards and always down. `k`: 1 in the right hand, 0 in the left, between them it changes over before the belly */
function hanging(idle, k) {
  const [r, l] = idle.map(({ hand: h }, i) => { const e = i ? -1 : 1, z = unit(add(h.y, [0, -.4, .42])), g = frame([0, 0, 0], add([-e * .12, .25, 1], z, -dot([-e * .12, .25, 1], z)), z), q = fist(e, spot(g, 0, -.075, -.012), g.z, g.y); return { ...g, o: add(h.o, q.o, -1) }; }), g = blend(l, r, k); return { ...g, o: add(g.o, [0, .1, .3], 4 * k * (1 - k)) };
}

/* the part of a long gun that moves: the pump goes back by `rack`, the barrel of the rifle drops around its hinge by the share `open` */
function loosened(gun, open, rack) {
  if (!open) return rack ? { ...gun, o: spot(gun, 0, 0, -rack) } : gun; const a = open * BREAK, y = swing(gun.y, gun.x, a), z = swing(gun.z, gun.x, a), g = { o: [0, 0, 0], x: gun.x, y, z }, h = spot(g, ...HINGE); return { ...g, o: add(spot(gun, ...HINGE), h, -1) };
}

/* A long coat below the belt: three pieces that hang, trail behind on the way and are pushed by the legs. Angles around the belt, forwards is
   positive, against the pelvis. `along`: how much it simply goes along with the legs, sitting or rolled up */
const HEM = .52, FLARE = .06, CALF = .11;   // metres from the belt to the hem; how far the cloth stands off behind at rest, an angle; half as thick as a leg
function skirts(M, P, pelvis, legs, pose, dt, along, v) {
  if (!P.arms) { for (const b of BONE.coat) carry(M, b, pelvis, REST.pelvis); return; }
  const to = d => Math.atan2(dot(d, pelvis.z), -dot(d, pelvis.y)), hang = to([0, -1, 0]) - Math.min(.2, v * .04), at = legs.map(g => { const d = add(spot(g.low, 0, .1, 0), g.up.o, -1); return { a: to(d), out: Math.atan2(dot(d, pelvis.x), Math.hypot(dot(d, pelvis.y), dot(d, pelvis.z))) }; }), mean = (at[0].a + at[1].a) / 2;
  /* crouched, a foot that swings behind lifts the cloth instead of going through it */
  const kicked = (a, from, g) => { const d = add(g.end, from, -1), far = Math.hypot(...d), to2 = to(d) - .16; return to2 < a ? lerp(a, to2, smooth(HEM + .12, HEM - .02, far) * (1 - along)) : a; };
  /* how far back a leg pushes the cloth: along all of it, as far as the cloth hangs down */
  const from = spot(pelvis, 0, 0, REST.coat[2].o[2]), need = legs.map(g => { let least = hang; for (let t = .4; t < 2; t += .15) { const d = add(t < 1 ? mix(g.up.o, g.low.o, t) : mix(g.low.o, g.end, t - 1), from, -1), far = Math.hypot(...d), k = smooth(HEM + .16, HEM + .04, far); if (k > 0) least = Math.min(least, lerp(hang, to(d) - CALF / Math.max(far, .2) + FLARE, k)); } return least; });
  const side = at.map(({ a }, i) => lerp(a > hang ? hang + (a - hang) * .3 : Math.min(hang + (a - hang) * .45, need[i]), a, along)), behind = Math.min(...need), back = lerp(behind, mean, along), belt = REST.coat.map(r => spot(pelvis, r.o[0], 0, r.o[2])), want = [kicked(side[0], belt[0], legs[0]), kicked(side[1], belt[1], legs[1]), kicked(kicked(back, belt[2], legs[0]), belt[2], legs[1])], now = pose.coat ??= want.slice();
  want.forEach((a, i) => {
    now[i] = ease(now[i], a, a < now[i] ? 45 : 12, dt); const rest = REST.coat[i], o = belt[i], out = i < 2 ? (i ? -1 : 1) * Math.max(.03, (i ? -1 : 1) * at[i].out * .8) : (at[0].out + at[1].out) * .3; let t = now[i];
    const way = q => add(add(pelvis.y.map(k => -k * Math.cos(q)), pelvis.z, Math.sin(q)), pelvis.x, Math.tan(out)); if (along < .5) for (let n = 0; n < 12 && o[1] + way(t)[1] * HEM < .03; n++) t -= .12;   // low down the hem slides back over the floor
    const y = way(t); carry(M, BONE.coat[i], frame(o, y, add(pelvis.z.map(k => k * Math.cos(t)), pelvis.y, Math.sin(t))), rest);
  });
}

/* pose keeps what goes on from frame to frame and takes the result: bones, muzzle and dir of the weapon, lamp (height and distance
   of the flashlight before the body), side of it, rough: capsules for the reflections */
export function figure(P, pos, dt, pose) {
  const s = Math.sin(P.body), c = Math.cos(P.body), local = ([x, y, z]) => [x * c + z * s, y, x * s - z * c], world = ([r, u, f]) => [pos.x + c * r + s * f, pos.y + u, pos.z + s * r - c * f], turn = ([r, u, f]) => [c * r + s * f, u, s * r - c * f];
  const want = { spring: +(P.spring > 0), slide: +(P.state === 'slide'), roll: +(P.state === 'roll'), air: +!P.grounded, down: +(P.down > 0), run: +!!P.running, heal: +!!P.healing, nade: +!!(P.nade || P.toss && P.toss.t < AFTER * .62) };
  /* going down into a slide or a roll and coming out of it gathers speed first: the way there is itself followed by the pose, which takes as long as one step would */
  for (const [k, rate] of SOFT) { const q = 1 - Math.exp(-dt * rate * 2), lead = pose[k + 'Lead'] = lerp(pose[k + 'Lead'] ?? 0, want[k], q); pose[k] = lerp(pose[k] ?? 0, lead, q); delete want[k]; }
  for (const k in want) pose[k] = lerp(pose[k] ?? 0, want[k], 1 - Math.exp(-dt * (k === 'nade' ? 18 : k === 'spring' ? 40 : 15)));
  const { slide, air, down, roll } = pose, up = 1 - roll, crouch = (P.state === 'slide' ? 0 : smooth(0, 1, P.low) * (1 - slide)) + pose.spring * .45, dip = pose.dip = ease(pose.dip ?? 0, P.dip, 45, dt), G = gait(P, pos, dt, pose, crouch), walk = (1 - air) * up * (1 - slide) * (1 - down), sway = G.sway * walk, ahead = G.fore / FEEL.jog, still = (1 - G.go) * walk, mv = G.own, own = mv ? mv.k * walk : 0, calm = k => lerp(1, k, pose.run), bare = pose.bare = ease(pose.bare ?? 0, pose.bareLead = ease(pose.bareLead ?? 0, +!!P.bare, 22, dt), 22, dt), striking = +!!(P.melee && (P.melee.t < .42 || P.buf.melee)), blow = (pose.blow = ease(pose.blow ?? 0, pose.blowLead = ease(pose.blowLead ?? 0, striking, striking ? 48 : 18, dt), striking ? 48 : 18, dt)) * up * (1 - down), club = blow > .001 ? pose.club = P.melee ? { ...clubbing(P.melee), e: P.melee.e, n: P.melee.n, t: P.melee.t } : pose.club : null, hangs = P.weapon === PISTOL && P.quiet > FEEL.quiet, pace = hangs ? 9 : 45, easy = Math.max(blow * (1 - bare), (pose.easy = ease(pose.easy ?? 0, pose.easyLead = ease(pose.easyLead ?? 0, +!!hangs, pace, dt), pace, dt)) * up * (1 - slide) * (1 - down) * (1 - bare)); pose.of = P; pose.at = pos;
  /* the look up and down: about a third of it is the trunk, a little late; the shoulders carry the grip round, the gun itself looks exactly there at once */
  pose.pitch = ease(pose.pitch ?? P.pitch, P.pitch, 16, dt);

  /* where the weapon looks: with the camera, not with the hips; turned far away from it, running, it is carried low */
  const cp = Math.cos(P.pitch), A = local([Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp]), off = wrap(P.yaw - P.body), low = Math.max(smooth(.7, 1.3, Math.abs(off)) * (P.ads > .3 ? 0 : 1), pose.run, down, bare, easy) * .999;
  if (P.reload > (pose.was || 0) + .02) pose.whole = P.reload; pose.was = P.reload; const load = P.reload > 0 ? 1 - P.reload / (pose.whole || P.reload) : 1, busy = P.reload > 0 ? smooth(0, .12, load) * smooth(1, .88, load) : 0, lowered = P.swap > 0 ? Math.sin(P.swap / SWAP * Math.PI) : 0, change = pose.change = lowered < (pose.change ?? 0) && (P.bare || P.drawing > 0) ? ease(pose.change, lowered, 12, dt) : lowered, heal = pose.heal, hand = clamp(P.side, -1, 1), ready = (1 - low) * up;
  const shot = recoilOf(P), nade = pose.nade * (1 - down), toss = nade > .001 ? throwing(P) : null, wind = toss ? toss.wind * nade * up : 0, loose = ready * (1 - change) * (1 - nade), flick = shot.gun * loose, heave = shot.arms * loose * lerp(RECOIL.hip, 1, P.ads), give = P.arms ? shot.body * loose : 0;   // the enemies move only gun and arms: head and trunk stay where hits count

  /* trunk and head */
  const aim = ready * (1 - .5 * nade) * lerp(.7, 1, P.ads) * (P.arms ? 1 : .3), bend = (pose.pitch < 0 ? soft(-pose.pitch * .4, .55) : -soft(pose.pitch * .27, .34)) * aim, hips = G.hips * walk, twist = clamp(off, -1, 1) * .5 * (1 - low) * up + hand * (.5 * ready * (1 - .4 * pose.heal) + give * RECOIL.twist - wind * .55) - (club ? club.wind * club.e * blow * .8 : 0) + hips * .2, tilt = (clamp(ahead, -1, 1.5) * .1 + pose.run * .34) * walk - slide * .62 + crouch * .42 + down * .62 - give * RECOIL.body + (wind + (club ? (club.wind + .5) * blow : 0)) * .16 + (mv ? mv.lean * walk : 0);
  let hip = [0, .93 - slide * .74 - crouch * .44 - down * .47 + (G.high + crouch * G.go * .1) * walk - dip * .8 - give * RECOIL.sink, -slide * .12 - give * RECOIL.sink * .7 - Math.sin(bend) * .16];
  /* a planted leg is never too short: the hips come down to it instead */
  let need = 0; for (const f of G.feet) if (f.down) { const d = Math.hypot(f.side + Math.sin(f.turn) * rollX(f.toe) - f.e * .1 * Math.cos(hips), f.ahead + Math.cos(f.turn) * rollX(f.toe) + f.e * .1 * Math.sin(hips) - hip[2]); need = Math.max(need, hip[1] - rollY(f.toe) - Math.sqrt(Math.max(.1, GAIT.leg * GAIT.leg - d * d))); } pose.sag = ease(pose.sag ?? 0, Math.min(.3, need), need > (pose.sag ?? 0) ? 45 : 14, dt); hip[0] = G.over * walk; hip[1] -= pose.sag * walk;
  hip = mix(hip, [0, .33, -.17], roll); const flat0 = lerp(tilt, .8, roll), bow = lerp(tilt + bend, .8, roll), belly = facing(twist * .25 + hips - sway * G.turn * (1 - own) + (mv ? mv.yaw * walk * calm(.6) : 0), lerp(tilt * (mv ? .75 + .07 * pose.run : .75) + bend * .4, .6, roll)), pelvis = frame(hip, add(belly.y, [1, 0, 0], mv ? -mv.roll * walk : 0), belly.z);
  const chestAt = add(add(hip, [0, Math.cos(bow), Math.sin(bow)], CHEST - .93), [1, 0, 0], P.lean * .05 * up), shown = lerp(1, .45, ready), rib = facing(twist + sway * (.05 + .12 * pose.run) * (1 - own) + (mv ? mv.chestYaw * walk * shown * calm(.4) : 0), lerp(tilt * (1 - .25 * crouch) + bend * 1.3, 1.25, roll)), chest = frame(chestAt, add(rib.y, [1, 0, 0], P.lean * .08 - (mv ? mv.chestRoll * walk * shown * calm(.3) : 0)), rib.z);
  const nod = lerp(tilt * .6 + bend * 1.2, 1.5, roll), neck = add(chestAt, [0, Math.cos(nod), Math.sin(nod)], NECK - CHEST), look = facing(clamp(off, -1.1, 1.1) * up * (1 - down), (soft(-pose.pitch * lerp(.55, .8, aim), pose.pitch < 0 ? 1.1 : .75) * (1 - down) + down * .7 + pose.run * .05) * up + roll * 1.9), head = frame(add(neck, mix([0, HEAD[1] - NECK, HEAD[2] + slide * .06], [0, .02, .12], roll)), look.y, look.z);

  /* the weapon */
  const sd = unit(local([Math.cos(P.yaw), 0, Math.sin(P.yaw)])), kind = P.weapon || 0, one = kind === PISTOL ? 1 : 0, long = kind > PISTOL, rack = pumpOf(P) * STROKE, rest = [-.62 * hand, -.42, .5], hang = Math.max(low, nade); let dir = unit([lerp(A[0], rest[0], hang), lerp(A[1], rest[1], hang) - busy * .3 - heal * .5 - change * .9 + (one ? 0 : P.kick * .06), lerp(A[2], rest[2], hang)]); const flat = unit(cross(dir, UP)), rise = Math.asin(clamp(dir[1], -1, 1)) * ready, reach = swing(dir, flat, heave * RECOIL.arms - rise * (rise > 0 ? .42 : .1)), above = swing(UP, flat, rise * (rise > 0 ? .2 : .9)); let grip = add(add(add(chestAt, sd, lerp(.19 - low * .05 + heave * RECOIL.out, -.15, nade) * hand), reach, lerp(lerp(.30, .24, low), .30, nade) + Math.min(0, rise) * .05 * (1 - P.ads) - (one ? shot.arms * loose * RECOIL.back : long ? (shot.arms * .7 + P.kick * .045) * loose : P.kick * .045)), above, P.ads * .15 * (1 - hang)); grip = add(grip, UP, -.02 - change * .25 - low * .06 * (1 - nade) - heal * .08 - nade * .30);
  if (one) grip = add(grip, reach, .08 * (1 - low)); if (roll > 0) { dir = unit(mix(dir, [-.85 * hand, .5, .2], roll)); grip = mix(grip, [.12 * hand, .40, .26], roll); }
  const lay = -hand * (busy * .5 + low * .35 * (1 - nade)), tip = Math.min(1.9, heave * RECOIL.arms + flick * RECOIL.wrist), over = swing(unit(add(swing(UP, flat, Math.asin(clamp(dir[1], -1, 1))), unit(cross(UP, dir)), lay)), flat, tip); if (tip) dir = unit(add(swing(dir, flat, tip), sd, flick * shot.turn * .16)); let gun = frame(grip, over, dir); const idle = bare > .001 || easy > .001 ? [1, -1].map(e => loosely(G, e, spot(chest, e * .18, .06, 0), walk, twist)) : null; if (easy > .001) gun = blend(gun, hanging(idle, smooth(0, 1, (hand + 1) / 2)), easy);
  if (bare > .001) { const [a, b] = SLUNG; gun = blend(gun, frame(spot(chest, a * .14, b * .14 - .05, -(pose.sling ?? .36)), add(chest.y.map(v => v * a), chest.x, -b), add(chest.y.map(v => -v * b), chest.x, -a)), bare); const round = 4 * bare * (1 - bare); gun = { ...gun, o: add(add(gun.o, sd, .24 * hand * round), UP, .20 * round) }; }   // over the shoulder, not through the chest
  const at = (x, y, z) => spot(gun, x, y, z);   // gun.z looks out of the barrel, gun.y is its upper side

  /* hands: one on the grip, the other one before it or around it; for a reload that one takes the magazine to the belt and a new one back */
  const trigger = e => fist(e, at(0, -.075, -.012), gun.z, gun.y), support = e => one ? fist(e, at(e * .012, -.085, .004), add(gun.z, gun.x, -e * .55), gun.y, .085, .055) : long ? fist(e, at(0, -.020, HOLD[kind] - rack), add(add(gun.z, gun.x, -e * .55), gun.y, .25), add(gun.x.map(v => v * e), gun.y, .35), .078, .045) : fist(e, at(0, -.075, HOLD[0]), add(gun.z, gun.x, -e * .25), gun.y);
  const well = WELL[kind], R = kind === SHOTGUN && P.reload > 0 ? GUNS[SHOTGUN].rounds : null, cycle = R ? ((P.reload - R.shut) / R.each % 1 + 1) % 1 : 0, feeds = R && P.reload > R.shut;   // cycle: 1…0 from one shell to the next; the first one takes longer to get to
  const take = R ? smooth(0, .15, load) * smooth(R.shut * .6, R.shut + .15, P.reload) : smooth(.06, .2, load) * smooth(1, .84, load), away = R ? feeds ? smooth(.92, .62, cycle) * smooth(.12, .42, cycle) : 0 : smooth(.22, .42, load) * smooth(.74, .54, load);
  const free = e => { let f = support(e); if (take > 0 || heal > .01) { const m = fist(e, at(...well), add(gun.z, gun.x, -e * 1.6), gun.y), belt = frame(add(hip, [e * .19, .08, .1]), [e * -.1, -.75, .5], [0, .4, .9]), pouch = frame(add(chestAt, [e * .06, -.12 + .05 * Math.sin(P.time * 9), .2]), [-e * .8, .3, .3], UP); f = blend(blend(f, m, take), belt, away); f = blend(f, pouch, heal); } return f; };
  /* a grenade: the hand on the side of the camera takes it and throws, the other one holds the gun low before the body */
  const face = unit([A[0], 0, A[2]]), lob = e => { const [o, along, head] = toss.at, to = v => add(add([0, v[1], 0], sd, v[0] * hand), face, v[2]); return fist(e, add(chestAt, to(o)), to(along), to(head), .05, .045); };
  const hands = [1, -1].map(e => { const k = smooth(0, 1, (e * hand + 1) / 2), own = k >= 1 ? trigger(e) : k <= 0 ? free(e) : blend(free(e), trigger(e), k); return !toss ? own : blend(own, k >= 1 ? lob(e) : k <= 0 ? trigger(e) : blend(trigger(e), lob(e), k), nade); });

  const M = pose.bones ??= new Float32Array(BONES * 12), { arm, leg } = BONE, rough = pose.rough ??= [], put = (i, a, b, r, kind) => { const q = rough[i] ??= { r: [r, r], kind }; q.a = a; q.b = b; }; carry(M, BONE.pelvis, pelvis, REST.pelvis); carry(M, BONE.chest, chest, REST.chest); carry(M, BONE.head, head, REST.head); between(M, BONE.spine, BONE.pelvis, BONE.chest, [0, 1.12, 0]); between(M, BONE.neck, BONE.chest, BONE.head, [0, NECK, 0]); carry(M, BONE.gun, gun, REST.gun); const other = hands[hand >= 0 ? 1 : 0]; carry(M, BONE.mag, long ? loosened(gun, kind === RIFLE ? smooth(.03, .14, load) * smooth(.97, .86, load) * +(P.reload > 0) : 0, rack) : P.reload > 0 && away > 0 ? blend(gun, { ...gun, o: add(spot(other, (hand >= 0 ? -1 : 1) * .03, .078, 0), spot({ ...gun, o: [0, 0, 0] }, ...well), -1) }, smooth(0, .25, away)) : gun, REST.gun);
  put(0, spot(pelvis, 0, .03, 0), spot(chest, 0, -.06, 0), .15, 'suit'); put(1, spot(chest, -.1, .02, 0), spot(chest, .1, .02, 0), .115, 'plate'); put(2, spot(chest, 0, -.22, -.17), spot(chest, 0, .03, -.17), .09, 'pack'); put(3, spot(head, 0, 0, -.01), spot(head, 0, .045, -.01), .125, 'head'); put(4, spot(head, -.04, .035, .1), spot(head, .04, .035, .1), .036, 'eyes'); put(5, at(0, 0, one ? -.03 : -.18), at(0, 0, MUZZLE[kind]), .024, 'gun');
  const legs = []; for (const [i, e] of [[0, 1], [1, -1]]) {
    const Q = REST.limbs[i], b = arm[i], sh = spot(chest, e * .18, .06, 0); let H = hands[i], pole = add(add([0, -1, 0], [1, 0, 0], e * (.75 + .5 * roll - .48 * P.ads * ready)), [0, 0, 1], -.35);
    /* the hand at the gun goes to the back with it and lets go there; a grenade or something to heal with keeps the hand it is in */
    if (idle) { const mine = smooth(0, 1, (e * hand + 1) / 2), k = bare + easy * (1 - bare), f = idle[i], gone = lerp(bare, smooth(.45, .95, bare), mine) * (1 - lerp(heal, nade, mine)) * up; H = blend(H, f.hand, Math.max(gone, easy * (1 - mine))); pole = mix(pole, f.pole, k * up * (1 - lerp(heal, nade, mine) * bare)); }
    const hit = club && e === club.e; if (hit) { const [o, along, rod] = club.at.map(v => add(add([0, v[1], 0], sd, v[0] * e), face, v[2])); H = blend(H, fist(e, add(chestAt, o), along, rod), blow); pole = mix(pole, add([0, -.8, 0], sd, e * .9), blow); club.rod = rod; }
    const { up: u, low: l, end } = limb(sh, H.o, ...ARM, pole), h = { ...H, o: end }; if (toss && e === (hand >= 0 ? 1 : -1)) pose.grip = { o: spot(h, e * .045, .05, .034), up: h.z }; if (hit) pose.fist = { o: spot(h, e * .03, .078, 0), z: unit(mix(h.z, unit(club.rod), .7)) };
    carry(M, b + 1, u, Q.arm[0]); carry(M, b + 3, l, Q.arm[1]); carry(M, b + 4, h, Q.arm[2]); between(M, b, BONE.chest, b + 1, Q.arm[0].o); between(M, b + 2, b + 1, b + 3, Q.arm[1].o); put(6 + i, u.o, l.o, .06, 'suit'); put(8 + i, l.o, spot(h, 0, .08, 0), .046, 'suit');
    /* legs: heel first, over the ball and off with the toes */
    const F = G.feet[i], rolled = rollX(F.toe); let toe = F.toe, foot = [F.side + Math.sin(F.turn) * rolled, rollY(toe) + F.lift, F.ahead + Math.cos(F.turn) * rolled];
    foot = mix(foot, [e * .13, hip[1] - (e > 0 ? .62 : .48), e > 0 ? .12 : -.22], air); toe = lerp(toe, e > 0 ? .25 : .7, air); foot = mix(foot, [e * .12, e > 0 ? .1 : .2, e > 0 ? .78 : .42], slide); toe = lerp(toe, e > 0 ? -.75 : -.2, slide); foot = mix(foot, [e * .13, .09, -.38], down); toe = lerp(toe, 1.35, down); foot = mix(foot, [e * .1, .15, .1], roll); toe = lerp(toe, .5, roll);
    const j = spot(pelvis, e * .1, 0, 0), knee = lerp(0, (hips + F.turn) / 2, walk) + (1 - walk) * twist * .3, g = limb(j, foot, ...LEG, [Math.sin(knee) + e * (lerp(.10, G.knee ?? .10, walk) + .35 * crouch * still + .5 * roll), slide * 1.2 + roll * .6, Math.cos(knee)]), f = facing(F.turn * walk, toe), ft = frame(g.end, f.y, f.z), n = leg[i]; legs[i] = g;
    carry(M, n + 1, g.up, Q.leg[0]); carry(M, n + 3, g.low, Q.leg[1]); carry(M, n + 4, ft, Q.leg[2]); between(M, n, BONE.pelvis, n + 1, Q.leg[0].o); between(M, n + 2, n + 1, n + 3, Q.leg[1].o); put(10 + i, g.up.o, g.low.o, .078, 'legs'); put(12 + i, g.low.o, g.end, .058, 'legs'); put(14 + i, spot(ft, 0, -.02, -.02), spot(ft, 0, -.025, .12), .048, 'boots');
  }
  skirts(M, P, pelvis, legs, pose, dt, Math.max(slide, roll, down), Math.max(0, G.fore));
  /* a roll turns all of it over forwards; then into the world */
  let ca = 1, sa = 0, drop = 0; if (P.state === 'roll') { const a = turned(Math.min(1, P.time / (P.dir?.time ?? FEEL.roll))) * Math.PI * 2; ca = Math.cos(a); sa = Math.sin(a); drop = .12 * Math.sin(clamp((a - 2) / 3.6, 0, 1) * Math.PI); }   /* drop: down on the pack */ const spin = ([r, u, f]) => [r, .48 - drop + (u - .48) * ca - f * sa, f * ca + (u - .48) * sa], over2 = sa || ca < 1;
  for (let b = 0; b < BONES; b++) { const k = b * 12; for (let j = 0; j < 4; j++) { let r = M[k + j], u = M[k + 4 + j], f = M[k + 8 + j]; if (over2) { const t = j === 3 ? .48 : 0, w = u - t; u = t + w * ca - f * sa - (j === 3 ? drop : 0); f = f * ca + w * sa; } M[k + j] = c * r + s * f + (j === 3 ? pos.x : 0); M[k + 4 + j] = u + (j === 3 ? pos.y : 0); M[k + 8 + j] = s * r - c * f + (j === 3 ? pos.z : 0); } }
  for (const q of rough) { q.a = world(over2 ? spin(q.a) : q.a); q.b = world(over2 ? spin(q.b) : q.b); }
  /* where the grenade is, and its own direction upwards */
  const g = pose.grip; pose.palm = P.nade && nade > .05 ? { at: world(over2 ? spin(g.o) : g.o), up: turn(g.up), k: nade } : null;
  const rod = pose.fist; pose.rod = club && blow > .04 ? { at: world(over2 ? spin(rod.o) : rod.o), dir: turn(rod.z), k: blow, open: (club.n ? 1 : smooth(.01, .09, club.t)) * smooth(.05, .5, blow), t: club.t, n: club.n } : null;
  pose.muzzle = world(at(0, BORE[kind], MUZZLE[kind])); pose.dir = turn(gun.z); pose.side = hand; /* the beam does not dip with the chest: the lamp as if the trunk were not bent by the look */ const straight = facing(twist + sway * (.05 + .12 * pose.run), lerp(tilt * (1 - .25 * crouch), 1.25, roll)), lamp = spot(frame(add([hip[0] + P.lean * .05 * up, hip[1], hip[2] + Math.sin(bend) * .16 * up], [0, Math.cos(flat0), Math.sin(flat0)], CHEST - .93), straight.y, straight.z), hand * .15, .16, .09); pose.lamp = [lerp(lamp[1], .7, roll), lerp(lamp[2], .1, roll), Math.abs(lamp[0])]; return pose;
}
