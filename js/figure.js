/* The pose of a person: from the state of the player or an enemy to the bones of bones.js. Everything is worked out in the
   body's own directions and turned into the world at the end. Reads the game, never changes it. */
import { clamp, ease, lerp, smooth, wrap } from './core/util.js';
import { FEEL, SWAP, HANDS } from './core/player.js';
import { rampAt, stairAt, stepMid } from './core/world.js';
import { GUNS } from './core/combat.js';
import { RECOIL, recoilOf, pumpOf } from './core/recoil.js';
import { DRAW, BACK, SWING, AFTER } from './core/nades.js';
import { BATON } from './core/melee.js';
import { LEAD, aside, beside } from './core/muzzle.js';
import { bodyOf, through, tip as leant, lay as laid } from './core/vault.js';
import { clipAt } from './core/clip.js';
import { moving, armsOf, TROT } from './moves.js';
import { cape } from './cape.js';
import { coat } from './cloth.js';
import { boxesOf, freed, depth } from './clear.js';
import { ARM, LEG, BONE, BONES, REST, HEAD, NECK, CHEST, add, between, carry, cross, dot, frame, mix, spot, unit } from './bones.js';

const SLUNG = [.55, .835];   // across the back: the butt points to the right shoulder, the gun lies flat
/* A swap, seconds from its start: the old gun is on the body at `off`, the new one leaves it `on` before the end; between `from` and `to` the hand goes from one to the other, past a place beside the ribs, from the middle of the chest. wrist: radians it bends at most */
const STOW = { off: .22, on: .27, from: .12, to: .38, hip: .215, past: [.37, -.15, .03], wrist: 1.05 };
/* SMG, pistol, pump shotgun, rifle: metres from the grip to the muzzle, how high the barrel lies, metres to the other hand, and where that one loads */
const UP = [0, 1, 0], MUZZLE = [.52, .33, .66, .78], BORE = [.004, .017, .022, .020], HOLD = [.25, 0, .25, .24], WELL = [[0, -.13, .1], [0, -.03, .06], [0, -.05, .11], [0, .01, .06]], PISTOL = 1, SHOTGUN = 2, RIFLE = 3;
const STROKE = .085, BREAK = .62, HINGE = [0, -.012, .15];   // metres the pump goes back; radians the barrel of the rifle drops, and around what
/* the middle joint of a limb, pushed towards `pole` → its three frames' places and the direction it bends to */
function limb(a, b, l1, l2, pole) {
  let d = add(b, a, -1), L = Math.hypot(...d); const max = (l1 + l2) * .998; if (L > max) { b = add(a, d, max / L); L = max; d = add(b, a, -1); }
  const u = unit(d), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L || 1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), s = unit(add(pole, u, -dot(pole, u))), m = add(add(a, u, x), s, h), across = cross(add(m, a, -1), s.map(v => -v)), bend = q => cross(across, q), p = add(m, a, -1), q = add(b, m, -1); return { up: frame(a, p, bend(p)), low: frame(m, q, bend(q)), end: b };
}
/* a leg whose knee would go into what she climbs: it turns outwards (e) around the line from hip to ankle, as far as it has to. top, edge: metres to it; k: how much; least: radians it turns anyway, before the shin comes to the edge */
function kneeling(hip, foot, way, e, top, edge, k, least) {
  const u = unit(add(foot, hip, -1)), s = unit(add(way, u, -dot(way, u))), out = cross(s, u), side = out[0] * e < 0 ? -1 : 1, at = a => add(s.map(v => v * Math.cos(a)), out, side * Math.sin(a)), over = a => { const q = limb(hip, foot, ...LEG, at(a)).low.o; return q[2] - edge - 5 * smooth(top - .02, top + .14, q[1]); };
  if (k <= 0) return way; if (over(least) <= 0) return at(least * k); let lo = least, hi = 1.32; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (over(m) > 0) lo = m; else hi = m; } return at(hi * k);
}
/* a knee or an elbow never flips over: during a move the way it bends turns round the line from joint to end by TURNS radians a second at most. was: what is kept */
const TURNS = 13;
function steady(was, id, a, b, pole, dt, k) {
  const u = unit(add(b, a, -1)), flat = v => unit(add(v, u, -dot(v, u))), goal = flat(pole), old = was[id]; if (!old || k <= .001) { was[id] = goal; return pole; }
  const from = flat(old), side = cross(u, from), turn = Math.atan2(dot(goal, side), dot(goal, from)), most = TURNS * dt / Math.min(1, k * 1.5), t = clamp(turn, -most, most), now = add(from.map(v => v * Math.cos(t)), side, Math.sin(t)); was[id] = now; return now;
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
/* The snap hook in the right hand, from the shoulder in arm's lengths of metres: low before the body until it is needed; at an anchor or along the look; hanging from the rope. TOOL: from its grip to the mouth the rope comes out of */
const CALM = [[.09, -.36, .30], [-.12, -.30, .95]], POINTS = .52, HANGS = .56, HOLSTER = [.21, .02, .02], TOOL = [0, .015, .17];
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
  sole: [.08, .2],                      // metres a sole reaches behind and before the ankle
};
/* On stairs the body follows a slope, the feet the steps. Upwards and downwards against the level: more steps, a shorter way over each foot, how much of it
   lies ahead, how the foot comes down (> 0: the ball first), how the trunk leans, metres the hips stay lower */
const STAIRS = { steps: [.22, .2], reach: [.28, .24], front: [.66, .22], strike: [.06, .22], lean: [.13, -.05], low: [0, .10] };
/* Steps a second with which every step of a stair is met alike: each foot goes over one, two or three of them, as few as `most` steps a second allow, HASTE times those on the level. w: metres a second along the stair */
const HASTE = 1.65;
function treads(g, q, w, most) {
  if (!q || w < .3) { g.treads = 0; return 0; } const deep = Math.abs(q.b - q.a) / q.n, rate = n => w / n / deep; let n = g.treads || 1; if (rate(n) > most * 1.03) while (rate(n) > most) n++; else while (n > 1 && rate(n - 1) < most * .97) n--; g.treads = n; return rate(n);
}
/* seconds before the body reaches a stair, or its end, the gait begins to change: the landing of the foot in the air is right in time */
const AHEAD = .12;
/* Metres along a stair by which a foot that would come down at x, z has to move to stand on one step: its toes not in the next one, its heel not
   over the edge. `f` keeps to the step it has chosen, unless that is far off by now; just before it comes down it hardly changes its mind. under: the stair the body is on; past its ends it is as high as those */
function footing(f, x, z, y, yaw, under) {
  const tip = GAIT.sole[1], on = stairAt(x, z, y) || stairAt(x + Math.sin(yaw) * tip, z - Math.cos(yaw) * tip, y); if (!on) { f.step = null; return under ? { x: 0, z: 0, y: rampAt(under.q, x, z, 99), off: true } : null; } const { q } = on, X = q.along === 'x', dir = X ? Math.sin(yaw) : -Math.cos(yaw), [back, toe] = GAIT.sole, mid = (toe - back) / 2 * dir, deep = Math.abs(q.b - q.a) / q.n, half = (toe + back) / 2 * Math.abs(dir) + .05 * (1 - Math.abs(dir)), s = (X ? x : z) + mid;
  let k = Math.max(0, Math.min(q.n, Math.round((s - q.a) / (q.b - q.a) * q.n))); if (f.step?.q === q && Math.abs(stepMid(q, f.step.k) - s) < deep * (!f.down && f.t > .85 ? 1.2 : .75)) k = f.step.k; f.step = { q, k };
  const free = Math.max(0, deep / 2 - half), off = s - stepMid(q, k), low = k === 0 ? -9 : -free, high = k === q.n ? 9 : free, up = Math.sign(q.b - q.a), d = up * clamp(off * up, low, high) - off; return { x: X ? d : 0, z: X ? 0 : d, y: q.y0 + (q.y1 - q.y0) * k / q.n };
}
/* where the ankle is before and above a foot that rolls over its ball (a > 0) or its heel */
export const rollX = a => { const { ankle: h, ball: b, heel: e } = GAIT; return a > 0 ? b - b * Math.cos(a) + h * Math.sin(a) : e * Math.cos(a) - e + h * Math.sin(a); }, rollY = a => GAIT.ankle * Math.cos(a) + (a > 0 ? GAIT.ball : GAIT.heel) * Math.abs(Math.sin(a));
function gait(P, pos, dt, pose, crouch) {
  const g = pose.gait ??= { vx: P.v.x, vz: P.v.z, phase: .1, hips: 0, feet: [1, -1].map(e => ({ e, down: true, x: 0, z: 0, yaw: 0, ox: 0, oz: 0, oy: 0, off: 0, t: 0, span: 1, land: 0, side: 0, ahead: 0, turn: 0, lift: 0, toe: 0, y: pos.y, oh: pos.y, on: false, sx: 0, sz: 0, step: null })), up: 0, y: pos.y }, s = Math.sin(P.body), c = Math.cos(P.body), near = 1 - Math.exp(-dt * 20);
  const up = P.state === 'climb' ? smooth(.8, 1, P.time / P.move.time) : 1; g.vx += (P.v.x * up - g.vx) * near; g.vz += (P.v.z * up - g.vz) * near;   // on the way up nobody walks: the feet of the gait wait side by side, until she goes on
  const side = g.vx * c + g.vz * s, ahead = g.vx * s - g.vz * c, v = Math.hypot(side, ahead), go = smooth(.15, 1.3, v), hand = clamp(P.side, -1, 1);
  const calm = Math.max(P.ads, crouch) * smooth(3.4, 2.5, v), run = smooth(1.6, 2.6, v) * (1 - calm), fast = pose.run * smooth(3.1, 4.9, v), rate = ([a, b]) => a + b * v, by = (stand, walk, jog, sprint) => lerp(lerp(stand, lerp(walk, jog, run), go), sprint, fast);
  /* the hips turn towards the way, backwards the other way round, so that nobody has to cross the legs */
  const way = Math.atan2(side, ahead), far = Math.abs(way), goal = Math.sign(way) * (far * smooth(1.95, 1.65, far) - (Math.PI - far) * smooth(1.65, 1.95, far)) * lerp(.42, .52, fast) * go * (hand * way < 0 ? .85 : 1); g.hips += (goal - g.hips) * (1 - Math.exp(-dt * 11));
  const hs = Math.sin(g.hips), hc = Math.cos(g.hips), along = v > .01 ? (ahead * hc + side * hs) / v * go : 0, cross = v > .01 ? Math.abs(side * hc - ahead * hs) / v * go : 0;   // cross: how much of the way goes to the side of the hips
  const M = pose.manner, own = M ? clamp(along, 0, 1) * (1 - crouch) * go : 0, jog = own * (1 - fast);   // own: how much of a recorded manner shows, only forwards
  /* how steeply the way goes up or down, -1…1; the whole stair is one slope */
  const under = stairAt(pos.x, pos.z, pos.y), next = stairAt(pos.x + g.vx * AHEAD, pos.z + g.vz * AHEAD, pos.y), rising = next ? (next.q.along === 'x' ? g.vx : g.vz) * Math.sign(next.q.b - next.q.a) / Math.max(v, .3) : 0; g.up += (rising - g.up) * (1 - Math.exp(-dt * 12)); const upw = Math.max(0, g.up) * go, dnw = Math.max(0, -g.up) * go, steep = (k, a) => lerp(lerp(a, STAIRS[k][0], upw), STAIRS[k][1], dnw), less = k => STAIRS[k][0] * upw + STAIRS[k][1] * dnw;
  const strike0 = along > 0 ? lerp(.1, by(0, -.18, -.04, -.1), along) : lerp(.1, .4, -along) * go, off = (along > 0 ? lerp(.4, by(0, .85, .9, .95), along) : lerp(.4, .05, -along)) * go, strike = steep('strike', strike0);
  const level = by(3.4, Math.min(3.4, rate(GAIT.walk)), rate(GAIT.jog), rate(GAIT.run)) * (M ? lerp(1, M.pace, jog) : 1), free = (1 + less('steps')) * level + GAIT.side * cross, met = g.met = treads(g, (under || next)?.q, v * Math.abs(rising), level * HASTE) || g.met || free /* past the end the last one fades out */, steps = lerp(free, met, smooth(.3, .8, Math.abs(g.up)) * go), pace = steps / 2, duty = Math.min(.6, (1 - less('reach')) * (by(GAIT.reach[0], ...GAIT.reach) - .25 * cross - .06 * Math.max(0, -along)) * pace / Math.max(v, .01));
  const wide = (M ? lerp(by(...GAIT.wide), M.wide, own) : by(...GAIT.wide)) + crouch * (1 - go) * .035 + cross * .03, stagger = hand * (1 - go) * -(.10 + crouch * .03), out = M ? lerp(by(.12, .06, .05, .12), M.turned, own) : by(.12, .06, .05, .12), stay = duty / pace, front = steep('front', lerp(by(GAIT.front[0], ...GAIT.front), lerp(.38, .56, Math.max(0, -along)), Math.max(cross, -along, 0) * (1 - fast))) * stay, swing = (1 - duty) / pace;
  const loose = !P.grounded || P.state !== 'run' || P.down > 0, homeX = e => e * (wide * hc + stagger * hs), homeZ = e => e * (stagger * hc - wide * hs), keep = (f, x, z) => { f.x = pos.x + c * x + s * z; f.z = pos.z + s * x - c * z; f.yaw = P.body + g.hips + f.e * out; };
  /* down on the floor at this place, or on the step that is there */
  const set = (f, x, z) => { const hold = footing(f, pos.x + c * x + s * z, pos.z + s * x - c * z, pos.y, P.body + f.turn, under); f.on = !!hold && !hold.off; f.sx = hold?.x || 0; f.sz = hold?.z || 0; f.y = hold ? hold.y : pos.y; keep(f, f.side = x + f.sx * c + f.sz * s, f.ahead = z + f.sx * s - f.sz * c); };
  let away = v > .25; for (const f of g.feet) { const dx = f.x - pos.x, dz = f.z - pos.z; if (f.down) { f.side = dx * c + dz * s; f.ahead = dx * s - dz * c; f.turn = wrap(f.yaw - P.body); if (!under && !f.on) { f.y = pos.y; f.sx = f.sz = 0; } } f.mx = f.sx * c + f.sz * s; f.mz = f.sx * s - f.sz * c; if (!f.down || Math.hypot((f.side - homeX(f.e) - f.mx) / .09, (f.ahead - homeZ(f.e) - f.mz) / .19) > 1 || Math.abs(f.turn - g.hips - f.e * out) > .45) away = true; }
  /* somebody who stood still leaves with the foot that is further behind */
  if (away && g.rest) { const [a, b] = g.feet, back = f => v > .25 ? f.side * side + f.ahead * ahead : -Math.hypot(f.side - homeX(f.e), f.ahead - homeZ(f.e)) - Math.abs(f.turn - g.hips - f.e * out) * .2; g.phase = back(a) < back(b) ? duty : duty + .5; }
  g.rest = !away; if (away) g.phase = (g.phase + dt * pace) % 1;  if (P.state === 'vault' && pose.vault > .98 || P.state === 'climb' && pose.climb > .98) g.phase = P.move.e < 0 === !(P.state === 'climb' && !P.move.over && P.move.high > FEEL.vaultTo) ? 0 : .5;   // the outer foot is the one that comes down behind it; up on top the one that comes last
  const drop = pos.y - g.y; g.y = pos.y;
  for (const f of g.feet) {
    const { e } = f, p = (g.phase + (e < 0 ? .5 : 0)) % 1, hx = homeX(e), hz = homeZ(e), jump = !f.at || Math.hypot(f.side - hx, f.ahead - hz) > 1.7; f.at = true;
    if (loose || jump) { f.y = pos.y + (jump ? 0 : (f.y - pos.y + drop) * (1 - near)); f.on = false; f.sx = f.sz = 0; f.step = null; f.down = true; const t = p < duty ? front - p / pace : front - stay + smooth(duty, 1, p) * stay, k = jump ? 1 : near; keep(f, f.side += (hx + side * t - f.side) * k, f.ahead += (hz + ahead * t - f.ahead) * k); f.turn = g.hips + e * out; f.lift *= 1 - k; f.toe *= 1 - k; if (jump && !loose && under) set(f, f.side, f.ahead); continue; }
    if (f.down) {
      const late = -((f.side - hx) * side + (f.ahead - hz) * ahead) / (v || 1) > v * (stay - front) + .07;   // the body runs away from it: at a start, or when it turns round
      if (away && (p >= duty && p < .8 || late && v > .5) && (v > .25 || Math.hypot((f.side - hx - f.mx) / .07, (f.ahead - hz - f.mz) / .15) > 1 || Math.abs(f.turn - g.hips - e * out) > .12)) { f.down = false; f.t = 0; f.span = Math.max(.38, 1 - p); f.land = p + f.span - 1; f.ox = f.side; f.oz = f.ahead; f.oy = f.turn; f.off = f.toe; f.oh = f.y; f.step = null; f.stair = f.on; f.ramp = f.key = null; f.off3 = [0, 0, 0]; }
    } else if ((f.t += dt * pace / f.span) >= 1) { const t = front - (f.land + (f.t - 1) * f.span) / pace; f.turn = g.hips + e * out; set(f, hx + side * t, hz + ahead * t); f.down = true; }
    if (f.down) {
      const q = p > .8 ? 0 : clamp(p / duty, 0, 1), lag = clamp(f.turn - g.hips - e * out, -.7, .7); f.turn = g.hips + e * out + lag; f.yaw = P.body + f.turn; f.lift = 0; const toe = strike * smooth(.24, 0, q) + off * smooth(.45, 1, q) ** 1.3; f.toe += (toe - f.toe) * (1 - Math.exp(-dt * 60));
    } else {
      const { t } = f, u = 1 - t, k = 3 * t * t - 2 * t * t * t, m0 = t * u * u * lerp(Math.min(swing, .22) * (.8 - .6 * cross), swing * 1.15, upw), m1 = t * t * u * Math.min(swing, lerp(.17, .25, fast)), to = front - f.land / pace, goX = hx + side * to, goZ = hz + ahead * to, left = u * f.span / pace, bx = goX + side * left, bz = goZ + ahead * left, hold = footing(f, pos.x + c * bx + s * bz, pos.z + s * bx - c * bz, pos.y + (g.up ? g.up * v * left * .6 : 0), P.body + g.hips + e * out, under), aim = hold ? [hold.x, hold.y, hold.z] : [0, pos.y, 0], key = hold ? hold.off ? 'off' : f.step.k : 'floor';
      /* another step to land on in the middle of the swing: the foot goes over to it, it does not jump */
      f.off3 ||= [0, 0, 0]; if (f.key != null && f.key !== key) f.off3 = f.off3.map((o, i) => o + f.aim[i] - aim[i]); f.key = key; f.aim = aim; const fade = Math.exp(-dt * (14 + 45 * t)); f.off3 = f.off3.map(o => o * fade);
      const ax = aim[0] + f.off3[0], az = aim[2] + f.off3[2], lx = goX + ax * c + az * s, lz = goZ + ax * s - az * c, to0 = aim[1] + f.off3[1];
      f.side = f.ox + (lx - f.ox) * k - side * m0 + side * m1; f.ahead = f.oz + (lz - f.oz) * k - ahead * m0 + ahead * m1; f.turn = f.oy + wrap(g.hips + e * out - f.oy) * k;
      f.stair ||= !!(under || hold); f.y = f.stair ? to0 > f.oh ? lerp(f.oh, to0, smooth(0, .74, t)) : lerp(f.oh, to0, smooth(lerp(.35, .05, fast), 1, t)) : pos.y;
      f.lift = Math.sin(Math.PI * t ** .8) ** lerp(.95, 1.2, fast) * by(.05, .11, M ? lerp(.25, M.lift, own) : .25, M ? lerp(.33, .27, own) : .33) * (1 - .35 * Math.max(cross, -along, 0)) * (1 - .5 * upw - .55 * dnw); f.toe = lerp(f.off, strike, smooth(.12, .95, t)) + Math.sin(Math.PI * Math.min(1, t / .7)) * by(0, 0, M ? lerp(.3, M.kick, own) : .3, M ? lerp(.5, .32, own) : .5) * Math.max(0, along);
      /* over the edges of the steps, whose line lies half a step above the slope */
      if (f.stair) { const X = pos.x + c * f.side + s * f.ahead, Z = pos.z + s * f.side - c * f.ahead, yaw = P.body + f.turn, q = f.ramp = (under || hold && f.step || {}).q || f.ramp; if (q) { let least = 0; for (const n of [-GAIT.sole[0], GAIT.sole[1]]) least = Math.max(least, Math.min(rampAt(q, X + Math.sin(yaw) * n, Z - Math.cos(yaw) * n, 99) + Math.abs(q.y1 - q.y0) / q.n * .5, Math.max(f.oh, to0)) - f.y + .02); f.lift = Math.max(f.lift, least * smooth(0, .16, t) * smooth(1, lerp(.86, .89, dnw), t)); } }
    }
  }
  const beat = Math.cos(4 * Math.PI * (g.phase - duty / 2)), swayed = Math.cos(2 * Math.PI * g.phase); g.go = go; g.fore = ahead; g.tilt = less('lean'); { const q = under?.q, k = q ? (q.y1 - q.y0) / (q.b - q.a) : 0; g.grade = q ? (q.along === 'x' ? s : -c) * k : 0; } /* grade: how much higher the stair is a metre ahead */ g.sway = swayed * go;   // sway: 1 when the right foot comes down before the body
g.turn = by(0, .1, .08, .16); g.high = by(0, -.03, -.045, -.07) - go * beat * by(0, -.012, .03, .036); g.over = Math.cos(2 * Math.PI * (g.phase - duty / 2)) * by(0, .018, .012, .018); g.own = null;
  g.loose = ease(g.loose ?? run, run, 5, dt);   // 0 in a walk, 1 from a jog on; it follows slowly: the heavy gun does not jump away from the body
  if (M) { const m = g.own = moving(M, g.phase, duty, own, g.loose); g.knee = lerp(.1, M.knee, own); g.high = lerp(g.high, 0, own) + m.high; g.over = lerp(g.over, 0, own) + m.over; } g.high -= less('low') * (1 - 2 * crouch);
  g.aside = cross * go * Math.sign(side * hc - ahead * hs); g.weight = Math.cos(2 * Math.PI * (g.phase - duty / 2));   // aside: how much of the way goes to the side of the hips, to the right is positive; weight: 1 while the right leg carries, -1 the left one
  g.arm = e => armsOf(M?.free ? M : TROT, g.phase, duty, e, g.loose);   // free arms go like this, unless a manner has its own
  return g;
}
/* `max` is never reached: the way there gets slower and slower */
const soft = (v, max) => max * Math.tanh(v / max);

const HASTY = 4;   // m/s a part is moved out of a box at most
const SOFT = [['slide', 15], ['roll', 26], ['vault', 26], ['climb', 26]];   // how quickly the pose follows, 1/s
/* how much of a roll is done after the share t of its time: it gathers speed, turns evenly and brakes. In and out: shares of the time */
const IN = .22, OUT = .16, turned = t => { const v = 1 / (1 - (IN + OUT) / 2); return t < IN ? v * t * t / (2 * IN) : t > 1 - OUT ? 1 - v * (1 - t) ** 2 / (2 * OUT) : v * (t - IN / 2); };

/* A vault: where the ankles are at a share of the time, [away from the planted hand, up from the feet, forward]. The outer leg goes first, both pass beside
   the body, then it reaches for the floor. The ankles stay a good leg away from the hips and below them: closer, the knees fold up into the chest. PALM: how much the hand belongs to the top of the thing; CLEAR: metres an ankle stays over that top */
const OUTER = f => [[0, [.10, .12, .10]], [.09, [.34, .50, -.05]], [.22, [.64, .76, .04]], [.38, [.82, .80, .24]], [f, [.70, .79, .46]], [(1 + f) / 2, [.29, .42, .52]], [1, [.09, .08, .32]]], INNER = f => [[0, [-.06, .10, -.25]], [.09, [.10, .40, -.36]], [.22, [.40, .72, -.34]], [.38, [.60, .76, -.16]], [f, [.50, .76, .24]], [(1 + f) / 2, [.12, .62, .36]], [1, [-.04, .28, -.02]]];
const PALM = [[0, 0], [.16, 1], [.5, 1], [.88, 0]], CLEAR = .13, ankleAt = (keys, k) => [0, 1, 2].map(i => through(keys.map(([t, v]) => [t, v[i]]), k));

const REACHES = .22, OPENS = .3, NONE = [0, 0, 0], NOD = .25, STANDS = { up: { A: [.10, .19, .47, .54] }, pull: { A: [1.3, 1.8, 8, 9], B: [1.62, 2.2, 8, 9] } }, PROP = [1.16, 1.34], STRIDE = .45, TOES = .17;   // how far a hand is on its way to an edge when it opens; the share of the clip's nod the head takes; seconds of the clip between which its first foot (A) or the other one is on the top; the hands go from the edge onto the top; how much of the clip's stride she makes, who stops up there; metres from the ankle to the tip of the toes
/* Up onto something: where an ankle and the toes are at a share of the time, [sideways, up from the feet, forward, toes]. first: the leg that comes up before
   the other one; G: where it is anyway, F: its foot in the gait; top, edge: metres from the feet up to the top and forward to the edge; hip: height of the hips.
   Only how it begins and ends: low, one steps up and the other one pushes off the floor; tall, both go to the wall. The rest is recorded (clip.js).
   HOLDS: how much they belong to the edge; at a rail the free hand stays on it (stays) and the other one lets go earlier (leaves); DRAWN: from when the right hand, which fetches the gun, and the hand of the trigger are free; GRASP: when each goes from the edge of a floor up to its rail */
const HOLDS = { low: [[0, 0], [.20, 1], [.47, 1], [.66, 0]], tall: [[0, 0], [.16, 1], [.68, 1], [.84, 0]], stays: [[0, 0], [.16, 1], [.80, 1], [.98, 0]], leaves: [[0, 0], [.16, 1], [.62, 1], [.82, 0]] }, DRAWN = { tall: .76, stays: .96, leaves: .76 }, GRASP = { stays: [.38, .50], leaves: [.28, .40] };
/* Over a tall rail, the order of a real one: a knee is on its way up when the hands arrive, the outer leg swings up beside her and its foot steps on the rail,
   the other one is pulled through under her, both reach for the floor. outer: the leg away from the hand that stays; bar: the height of the rail at a place to the right */
function across(m, k, outer, e, G, bar, edge, hip) {
  const o = -m.e, x = e * .13, wall = u => [x, hip - u, edge - .2, .5], keys = outer ? [[0, G], [.17, wall(.78)], [.40, wall(.74)], [.53, [o * .56, bar(o * .56) + .16, edge - .12, .2]], [.59, [o * .54, bar(o * .54) + .09, edge, .1]], [.70, [o * .54, bar(o * .54) + .09, edge, .6]], [.88, [o * .30, .30, .12, .5]], [1, [o * .10, .08, .26, 0]]]
    : [[0, G], [.17, wall(.84)], [.46, wall(.80)], [.58, [o * .02, bar(0) - .28, edge - .24, .9]], [.67, [o * .10, bar(o * .10) + .15, edge - .04, .8]], [.74, [o * .10, bar(o * .10) + .13, edge + .26, .4]], [.84, [o * .04, .30, .38, .3]], [1, [-o * .05, .16, -.04, .4]]];
  return [0, 1, 2, 3].map(i => through(keys.map(([t, v]) => [t, v[i]]), k));
}
function climbing(m, k, first, e, G, F, top, edge, hip) {
  const x = e * .13, floor = top - m.high + .08, stand = [F.side, top + .08, edge + m.far + F.ahead, 0], wall = (u, z = -.15) => [x, Math.max(floor, hip - u), edge + z, -.5];
  const go = m.high <= FEEL.vaultTo ? first ? [[.14, G], [.32, [e * .24, top + .14, edge - .16, .2]]] : [[.16, [x, floor, edge - .42, .3]]] : [[.18, first ? wall(.50) : wall(.80)]], keys = [[0, G], ...go, [.80, stand], [1, stand]];   // in between the recorded leg plays
  return [0, 1, 2, 3].map(i => through(keys.map(([t, v]) => [t, v[i]]), k));
}

/* A step to the side: the trunk leans into the way, the hips go over the leg that carries and drop on the other side, the shoulders answer. Radians and metres; by eye */
const ASIDE = { lean: .085, over: .022, drop: .06, answer: .045, turn: .05 };

/* a hand around something: where that is, where the forearm and the thumb point */
const fist = (e, o, along, thumb, rod = .078, palm = .03) => { const f = frame(o, along, thumb); return { ...f, o: spot(f, -e * palm, -rod, 0) }; };
/* an arm with nothing in its hand: hanging while standing, swinging as recorded on the way */
function loosely(G, e, sh, walk, twist) {
  const k = G.go * walk, r = G.arm(e), hang = { hand: [.07, -.545, .05], elbow: [.06, -.28, -.03] }, s = Math.sin(twist), c = Math.cos(twist), to = n => { const [x, y, z] = mix(hang[n], r[n], k), a = x * e; return [a * c + z * s, y, z * c - a * s]; }, hand = to('hand'), elbow = to('elbow'), d = add(hand, elbow, -1);
  return { hand: frame(add(sh, hand), d, [-e * .35, .25, 1]), pole: add(elbow, [e * .05, 0, -.08]) };
}

/* The Anvil on the way, carried in one hand as in ARC Raiders (the owner's recording): the arm nearly straight, well away from the body and a little behind it,
   the barrel goes on from the arm, down, outwards and back. It is heavy: the arm swings little and late, sinks after every step, and the gun hangs behind
   whatever the body does. So in a jog and a sprint; in a walk (`near`, the owner's wish) the arm hangs close to the body and the barrel down beside the leg. `sway`: that lag, a weight on a spring: [to its own side, forward, up], metres. Places from the shoulder: [outwards, up, forward] */
const LADEN = { hand: [.30, -.435, -.11], near: [.145, -.505, -.03], nearElbow: [.10, -.255, -.06], nearBarrel: [.16, -.93, -.10], low: [.12, -.44, -.13], elbow: [.16, -.225, -.10], barrel: [.58, -.72, -.34], swing: .045, sink: .016, late: .11, tip: 2.6, spring: 90, damp: 9, pull: [.55, .8, 1.1], most: .09 };
function lag(P, G, pos, dt, pose, e, out) {
  const q = pose.weight ??= { at: [0, 0, 0], v: [0, 0, 0], was: null, out }, s = Math.sin(P.body), c = Math.cos(P.body), v = [(P.v.x * c + P.v.z * s) * e, P.v.x * s - P.v.z * c, P.grounded ? 0 : P.v.y], a = q.was && dt > 0 ? v.map((x, i) => clamp((x - q.was[i]) / Math.max(dt, .004), -26, 26)) : [0, 0, 0]; q.was = v; a[2] += clamp((out - q.out) / Math.max(dt, .004), -6, 6) * 5; q.out = out;
  for (let left = Math.min(dt, .1); left > 1e-6; left -= .008) { const h = Math.min(left, .008); for (let i = 0; i < 3; i++) { q.v[i] += (-LADEN.spring * q.at[i] - LADEN.damp * q.v[i] - a[i] * LADEN.pull[i]) * h; q.at[i] = clamp(q.at[i] + q.v[i] * h, -LADEN.most, LADEN.most); } } return q.at;
}
/* how much the gun of P.weapon is on the body, 0…1: there and back in a swap, there to stay when it is put away. pose.cross: how far the hand has gone from that gun to the other one */
function stowing(P, pose, dt, put, pace) {
  const t = SWAP - P.swap, on = P.swap > 0, first = P.swap > HANDS, k = smooth(STOW.from, STOW.to, t), was = pose.act ?? 0; pose.act = on ? first ? smooth(0, STOW.off, t) : smooth(0, STOW.on, P.swap) : ease(pose.act ?? 0, 0, 30, dt); pose.cross = on ? first ? k : 1 - k : ease(pose.cross ?? 0, 0, 14, dt);
  if (put) { pose.keep = Math.max(pose.keep ?? 0, was); pose.keepLead = Math.max(pose.keepLead ?? 0, was); } pose.keep = ease(pose.keep ?? 0, pose.keepLead = ease(pose.keepLead ?? 0, +put, pace, dt), pace, dt); return Math.max(pose.act, pose.keep);
}
/* a hand bent no further from the line of its forearm than `most` */
function wrist(h, along, most) {
  const a = Math.acos(clamp(dot(h.y, along), -1, 1)); if (a <= most) return h; const s = unit(cross(h.y, along)), y = swing(h.y, s, a - most), z = swing(h.z, s, a - most); return { ...h, y, z, x: cross(y, z) };
}
/* the elbow of the arm that puts a gun away or takes one: its hand passes close to the shoulder, where a small step of the hand is half a turn of the elbow, so that turns only as fast as an arm does */
function elbowed(pose, u, pole, on, dt) {
  const want = unit(add(pole, u, -dot(pole, u))), was = pose.elbow && unit(add(pose.elbow, u, -dot(pose.elbow, u))); if (!was || !on && !pose.turning) { pose.elbow = want; pose.turning = false; return pole; }
  const a = Math.atan2(dot(cross(was, want), u), dot(was, want)), most = 22 * dt; pose.turning = Math.abs(a) > most; return pose.elbow = pose.turning ? swing(was, u, Math.sign(a) * most) : want;
}
/* the arm with it: like loosely(). k: how much of all this there is, on the way 1, standing 0; fore: metres the shoulder leans ahead of the hips, the arm hangs back by most of it */
function laden(G, e, sh, k, twist, crouch, [x, z, y], plain, fore) {
  const p = G.phase + (e < 0 ? .5 : 0) - LADEN.late, w = Math.sin(2 * Math.PI * p), step = Math.cos(4 * Math.PI * p), s = Math.sin(twist * .3), c = Math.cos(twist * .3), by = (1 - G.loose) * (1 - crouch), place = (n, far) => { const [a, b, d] = mix(mix(LADEN[n], n === 'hand' ? LADEN.near : LADEN.nearElbow, by), LADEN.low, n === 'hand' ? crouch : 0), X = (a + x * far) * e, Z = d - Math.max(0, fore) * .75 * far + (w * LADEN.swing + z) * far; return add(sh, [X * c + Z * s, b + (y - step * LADEN.sink) * far, Z * c - X * s]); };
  const hand = place('hand', 1), elbow = place('elbow', .45), d = unit(add(hand, elbow, -1)), late = Math.sin(2 * Math.PI * (p - .07)), B = mix(LADEN.barrel, LADEN.nearBarrel, by), barrel = unit([(B[0] + x * LADEN.tip - crouch * .42) * e, B[1] + crouch * .10 + y * 1.5, B[2] + late * .10 + z * LADEN.tip]);
  return { hand: blend(plain.hand, frame(hand, d, [-e * .55, .1, .8]), k), pole: mix(plain.pole, [e * .35, -.25, -.9], k), barrel, k };
}

/* the pistol in a hand that hangs or swings: the barrel goes on from the forearm, a little forwards and always down; carried on the way it points where laden() says. `k`: 1 in the right hand, 0 in the left, between them it changes over before the belly */
function hanging(idle, k) {
  const [r, l] = idle.map(({ hand: h, barrel, k: much }, i) => { const e = i ? -1 : 1, own = unit(add(h.y, [0, -.4, .42])), z = barrel ? unit(mix(own, barrel, much)) : own, g = frame([0, 0, 0], add([-e * .12, .25, 1], z, -dot([-e * .12, .25, 1], z)), z), q = fist(e, spot(g, 0, -.075, -.012), g.z, g.y); return { ...g, o: add(h.o, q.o, -1) }; }), g = blend(l, r, k); return { ...g, o: add(g.o, [0, .1, .3], 4 * k * (1 - k)) };
}

/* Where a gun sits that is not in the hands: the pistol at the right hip, the barrel down; a long one across the back; of two long ones the second lies over the first the other way round */
function stowed(kind, other, chest, pelvis, pose) {
  if (kind === PISTOL) return frame(spot(pelvis, pose.hip ?? STOW.hip, .035, -.045), add(pelvis.z, pelvis.x, .1), add(add(pelvis.y.map(v => -v), pelvis.z, -.12), pelvis.x, .1));
  const over = other !== undefined && other !== PISTOL && kind > other, e = over ? -1 : 1, [a, b] = SLUNG; return frame(spot(chest, e * a * .14, b * .14 - .09, -(pose.sling ?? .36) - (over ? .06 : 0)), add(chest.y.map(v => v * a), chest.x, -b * e), add(chest.y.map(v => -v * b), chest.x, -a * e));
}
/* the part of a long gun that moves: the pump goes back by `rack`, the barrel of the rifle drops around its hinge by the share `open` */
function loosened(gun, open, rack) {
  if (!open) return rack ? { ...gun, o: spot(gun, 0, 0, -rack) } : gun; const a = open * BREAK, y = swing(gun.y, gun.x, a), z = swing(gun.z, gun.x, a), g = { o: [0, 0, 0], x: gun.x, y, z }, h = spot(g, ...HINGE); return { ...g, o: add(spot(gun, ...HINGE), h, -1) };
}

/* A long coat below the belt: three pieces that hang, trail behind on the way and are pushed by the legs. Angles around the belt, forwards is
   positive, against the pelvis. `along`: how much it simply goes along with the legs, sitting or rolled up; `aside`: they swing past beside the body, as high as the belt: the cloth stays below that */
const DRAPE = [.55, .3];   // radians the cloth may stand off from straight down in a climb or a vault: backwards, forwards
const HEM = .52, FLARE = .06, CALF = .11, HIGH = -.85, FOLD = .7;   // metres from the belt to the hem; how far the cloth stands off behind at rest, an angle; half as thick as a leg; no leg lifts the cloth further than this angle; how short it folds up near the floor
function skirts(M, P, pelvis, legs, pose, dt, along, v, grade, bent, aside, allowFold = along < .5, ledge = null, into = null) {
  if (!P.arms) { for (const b of BONE.coat) carry(M, b, pelvis, REST.pelvis); return; }
  const to = d => Math.atan2(dot(d, pelvis.z), aside > .001 ? Math.max(-dot(d, pelvis.y), Math.hypot(...d) * .5 * Math.min(1, aside * 4)) : -dot(d, pelvis.y)), hang = to([0, -1, 0]) - Math.min(.2, v * .04), at = legs.map(g => { const d = add(spot(g.low, 0, .1, 0), g.up.o, -1); const out = Math.atan2(dot(d, pelvis.x), Math.hypot(dot(d, pelvis.y), dot(d, pelvis.z))); return { a: to(d), out: aside > .001 ? clamp(out, -1.1, 1.1) : out }; }), mean = (at[0].a + at[1].a) / 2;
  /* crouched, a foot that swings behind lifts the cloth instead of going through it */
  const kicked = (a, from, g) => { const d = add(g.end, from, -1), far = Math.hypot(...d), to2 = to(d) - .16; return to2 < a ? lerp(a, Math.max(to2, Math.min(a, HIGH)), smooth(HEM + .12, HEM - .02, far) * (1 - along) * (1 - .65 * bent)) : a; };
  /* how far back a leg pushes the cloth: along all of it, as far as the cloth hangs down */
  const from = spot(pelvis, 0, 0, REST.coat[2].o[2]), need = legs.map(g => { let least = hang; for (let t = .4; t < 2; t += .15) { const d = add(t < 1 ? mix(g.up.o, g.low.o, t) : mix(g.low.o, g.end, t - 1), from, -1), far = Math.hypot(...d), k = smooth(HEM + .16, HEM + .04, far); if (k > 0) least = Math.min(least, lerp(hang, to(d) - CALF / Math.max(far, .2) + FLARE, k)); } return Math.max(least, Math.min(hang, HIGH)); });
  const side = at.map(({ a }, i) => lerp(a > hang ? hang + (a - hang) * .3 : Math.min(hang + (a - hang) * .45, need[i]), a, along)), behind = Math.min(...need), back = lerp(behind, mean, along), belt = REST.coat.map(r => spot(pelvis, r.o[0], 0, r.o[2])), want = [kicked(side[0], belt[0], legs[0]), kicked(side[1], belt[1], legs[1]), kicked(kicked(back, belt[2], legs[0]), belt[2], legs[1])], now = pose.coat ??= want.slice();
  /* over or up something the cloth hangs by its own weight: a leg that goes up comes out between the pieces instead of lifting them */
  const free = Math.min(1, aside * 3), down = to([0, -1, 0]);
  want.forEach((a, i) => {
    if (free) a = lerp(a, clamp(a, down - DRAPE[0], down + DRAPE[1]), free); now[i] = ease(now[i], a, lerp(a < now[i] ? 45 : 12, 10, free), dt); const rest = REST.coat[i], o = belt[i], out = i < 2 ? (i ? -1 : 1) * clamp((i ? -1 : 1) * at[i].out * .8, .03, lerp(lerp(.6, .06, bent), .22, free)) : (at[0].out + at[1].out) * .3 * (1 - bent); let t = now[i];
    const way = q => add(add(pelvis.y.map(k => -k * Math.cos(q)), pelvis.z, Math.sin(q)), pelvis.x, Math.tan(out)); /* near the floor or the steps behind the cloth folds up, and what is still too long slides back over them */
    const room = q => { const w = way(q), x = o[0] + w[0] * HEM, z = o[2] + w[2] * HEM; let floor = grade ? grade * z + .09 : 0; if (ledge && z >= ledge.z0 && z <= ledge.z1) { const top = ledge.y + ledge.tilt * (x - ledge.x); if (o[1] > top - .25) floor = Math.max(floor, top); } return (o[1] - .03 - floor) / Math.max(.01, -w[1] * HEM); }; if (allowFold) for (let n = 0; n < 9 && t > -.8 && room(t) < FOLD; n++) t -= .12;
    if (into) { const deep = q => { const w = way(q); return Math.max(...[.35, .7, 1].map(k => into(add(o, w, HEM * k)))); }; let best = t, least = deep(t); for (let q = t; least > 0 && q > -1.6; ) { q -= .1; const d = deep(q); if (d < least - .005) { least = d; best = q; } } t = best; }   // over what she climbs the cloth trails
    { const back = t - now[i], was = pose.tuck ??= [0, 0, 0]; was[i] = free ? ease(was[i], back, into && back < was[i] ? 60 : 25, dt) : back; t = now[i] + was[i]; }   // in a climb it slides there, not in steps
    const k = allowFold ? clamp(room(t), FOLD * .7, 1) : 1, f = frame(o, way(t), add(pelvis.z.map(k => k * Math.cos(t)), pelvis.y, Math.sin(t))); pose.fold ??= [1, 1, 1]; const long = pose.fold[i] = ease(pose.fold[i], k, k < pose.fold[i] ? 45 : 12, dt); carry(M, BONE.coat[i], { ...f, y: f.y.map(v => v * long) }, rest);
  });
}

/* pose keeps what goes on from frame to frame and takes the result: bones, muzzle and dir of the weapon, lamp (height and distance
   of the flashlight before the body), side of it, rough: capsules for the reflections */
export function figure(P, pos, dt, pose) {
  const s = Math.sin(P.body), c = Math.cos(P.body), local = ([x, y, z]) => [x * c + z * s, y, x * s - z * c], world = ([r, u, f]) => [pos.x + c * r + s * f, pos.y + u, pos.z + s * r - c * f], turn = ([r, u, f]) => [c * r + s * f, u, s * r - c * f];
  const want = { spring: +(P.spring > 0), slide: +(P.state === 'slide'), roll: +(P.state === 'roll'), vault: +(P.state === 'vault'), climb: +(P.state === 'climb'), air: +!P.grounded, down: +(P.down > 0), run: +!!(P.running || P.state === 'vault' && pose.run > .5) /* over it the run goes on */, heal: +!!P.healing, snap: +!!(P.hook && P.state === 'run'), tow: +!!P.hook?.line?.pulls, raise: P.hook ? P.hook.line ? 1 : (P.ads || 0) * .9 : 0, nade: +!!(P.nade || P.toss && P.toss.t < AFTER * .62) };
  /* going down into a slide or a roll and coming out of it gathers speed first: the way there is itself followed by the pose, which takes as long as one step would */
  for (const [k, rate] of SOFT) { const q = 1 - Math.exp(-dt * rate * 2), lead = pose[k + 'Lead'] = lerp(pose[k + 'Lead'] ?? 0, want[k], q); pose[k] = lerp(pose[k] ?? 0, lead, q); delete want[k]; }
  { const on = +(P.state === 'vault' || P.state === 'climb'), next = on && P.time < (pose.held ?? 0) && pose.graspLead > .01 /* from one straight to the next: the hand has to get there, too */; if (on) pose.held = P.time; if (next) pose.grasp = pose.graspLead = 0; pose.slow = on && (next || pose.slow); const fresh = !on || (pose.graspLead ?? 0) < .01, reach = pose.reach = next || (fresh ? pose.air > .5 : pose.reach) /* caught in the air: there is no crouch before it, so the arms take a moment to get there */, q = 1 - Math.exp(-dt * (on ? next || pose.slow ? 34 : reach ? 40 : 120 : 52)), lead = pose.graspLead = lerp(pose.graspLead ?? 0, on, q); pose.grasp = lerp(pose.grasp ?? 0, lead, q); }   // a hand is where it holds on, not on its way there
  /* an edge she is about to catch: the arms are on their way up to it while she flies, so the hands are there when she is */
  { const { soon } = P, caught = P.state === 'climb' && pose.soon; if (soon) { const h = soon.hand, w = pose.soon?.hand, q = 1 - Math.exp(-dt * 30); pose.soon = { ...soon, hand: w ? { x: lerp(w.x, h.x, q), y: lerp(w.y, h.y, q), z: lerp(w.z, h.z, q) } : { ...h } }; }
    const on = +!!(soon || caught && P.time < P.move.time * REACHES), q = 1 - Math.exp(-dt * (on ? 24 : 16)), lead = pose.aimLead = lerp(pose.aimLead ?? 0, on, q); pose.aim = lerp(pose.aim ?? 0, lead, q); if (!on && pose.aim < .002) { pose.aim = pose.aimLead = 0; pose.soon = null; } }
  for (const k in want) pose[k] = lerp(pose[k] ?? 0, want[k], 1 - Math.exp(-dt * (k === 'nade' || k === 'raise' ? 18 : k === 'spring' ? 40 : 15)));
  /* the end of a vault or a way up goes on while the run takes over; let go, the figure lets go as well */
  for (const k of ['leap', 'ascent']) if (P.state === (k === 'leap' ? 'vault' : 'climb')) pose[k] = { m: P.move, t: P.time }; else if (pose[k] && (pose[k].t += dt) > pose[k].m.time + .5) pose[k] = null;
  const { slide, air, down, roll } = pose, leap = pose.leap, vault = leap ? pose.vault : 0, share = leap ? clamp(leap.t / leap.m.time, 0, 1) : 0, B = leap && bodyOf(leap.m, share, [pos.y - leap.m.hand.y, -local([leap.m.hand.x - pos.x, 0, leap.m.hand.z - pos.z])[2]]), ascent = pose.ascent, climb = ascent ? pose.climb : 0, risen = ascent ? clamp(ascent.t / ascent.m.time, 0, 1) : 0, C = ascent && bodyOf(ascent.m, risen, [pos.y - ascent.m.hand.y - (ascent.m.rise || 0), -local([ascent.m.hand.x - pos.x, 0, ascent.m.hand.z - pos.z])[2]]), tall = ascent && ascent.m.high > FEEL.vaultTo, up = 1 - roll, crouch = (P.state === 'slide' ? 0 : smooth(0, 1, P.low) * (1 - slide)) + pose.spring * .45, dip = pose.dip = ease(pose.dip ?? 0, P.dip, 45, dt), G = gait(P, pos, dt, pose, crouch), walk = (1 - air) * up * (1 - slide) * (1 - down) * (1 - vault) * (1 - climb), sway = G.sway * walk, ahead = G.fore / FEEL.jog, still = (1 - G.go) * walk, mv = G.own, own = mv ? mv.k * walk : 0, calm = k => lerp(1, k, pose.run), sling = ascent && risen > .5 ? 11 : 22 /* on the way up it goes to the back at once; the hand fetches it as soon as it has let go */, stow = !!(P.bare || P.soon || tall && P.state === 'climb' && P.time < P.move.time * DRAWN[!P.move.over ? 'tall' : P.move.e < 0 && P.side > 0 ? 'leaves' : 'stays']) /* the gun goes to the body */, bare = pose.bare = ease(pose.bare ?? 0, pose.bareLead = ease(pose.bareLead ?? 0, +stow, sling, dt), sling, dt), striking = +!!(P.melee && (P.melee.t < .42 || P.buf.melee)), blow = (pose.blow = ease(pose.blow ?? 0, pose.blowLead = ease(pose.blowLead ?? 0, striking, striking ? 48 : 18, dt), striking ? 48 : 18, dt)) * up * (1 - down), club = blow > .001 ? pose.club = P.melee ? { ...clubbing(P.melee), e: P.melee.e, n: P.melee.n, t: P.melee.t } : pose.club : null, hangs = P.weapon === PISTOL && P.quiet > FEEL.quiet, pace = hangs ? 9 : P.cool > 0 ? 45 : 26 /* raised it has weight; a shot does not wait for it */, easy = Math.max(blow * (1 - bare), (pose.easy = ease(pose.easy ?? 0, pose.easyLead = ease(pose.easyLead ?? 0, +!!hangs, pace, dt), pace, dt)) * up * (1 - slide) * (1 - down) * (1 - bare) * (1 - vault) * (1 - climb)); pose.of = P; pose.at = pos;
  /* the look up and down: about a third of it is the trunk, a little late; the shoulders carry the grip round, the gun itself looks exactly there at once */
  pose.pitch = ease(pose.pitch ?? P.pitch, P.pitch, 16, dt);

  /* where the weapon looks: with the camera, not with the hips; turned far away from it, running, it is carried low */
  const cp = Math.cos(P.pitch), A = local([Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp]), off = wrap(P.yaw - P.body), low = Math.max(smooth(.7, 1.3, Math.abs(off)) * (P.ads > .3 ? 0 : 1), pose.run, down, bare, easy, vault, climb) * .999;
  if (P.reload > (pose.was || 0) + .02) pose.whole = P.reload; pose.was = P.reload; const load = P.reload > 0 ? 1 - P.reload / (pose.whole || P.reload) : 1, busy = P.reload > 0 ? smooth(0, .12, load) * smooth(1, .88, load) : 0, change = stowing(P, pose, dt, stow, sling), heal = pose.heal, hand = clamp(P.side, -1, 1), ready = (1 - low) * up;
  const shot = recoilOf(P), nade = pose.nade * (1 - down), toss = nade > .001 ? throwing(P) : null, wind = toss ? toss.wind * nade * up : 0, loose = ready * (1 - change) * (1 - nade), flick = shot.gun * loose, heave = shot.arms * loose * lerp(RECOIL.hip, 1, P.ads), give = P.arms ? shot.body * loose : 0;   // the enemies move only gun and arms: head and trunk stay where hits count

  /* trunk and head */
  const wide = Math.abs(G.aside) * walk * (P.arms ? 1 : .5) * lerp(1, .55, P.ads) * (1 - .4 * crouch), lay2 = ASIDE.lean * wide * Math.sign(G.aside), rock = G.weight * wide;
  const aim = ready * (1 - .5 * nade) * lerp(.7, 1, P.ads) * (P.arms ? 1 : .3), bend = (pose.pitch < 0 ? soft(-pose.pitch * .4, .55) : -soft(pose.pitch * .27, .34)) * aim, hips = G.hips * walk, twist = clamp(off, -1, 1) * .5 * (1 - low) * up + hand * (.5 * ready * (1 - .4 * pose.heal) + give * RECOIL.twist - wind * .55) - (club ? club.wind * club.e * blow * .8 : 0) + hips * .2, tilt = lerp(lerp((clamp(ahead, -1, 1.5) * .1 + pose.run * .34 * (1 - Math.max(0, G.up) * .4 - Math.max(0, -G.up) * .75) /* a sprint on stairs is slower and more upright */) * walk - slide * .62 + crouch * .42 + pose.tow * air * .30 + down * .62 - give * RECOIL.body + (wind + (club ? (club.wind + .5) * blow : 0)) * .16 + (mv ? mv.lean * walk : 0) + G.tilt * walk, B?.lean ?? 0, vault), C?.lean ?? 0, climb);
  let hip = [0, .93 - slide * .74 - crouch * .44 - down * .47 + (G.high + crouch * G.go * .1) * walk - dip * .8 - give * RECOIL.sink, -slide * .12 - give * RECOIL.sink * .7 - Math.sin(bend) * .16];
  /* a planted leg is never too short: the hips come down to it instead */
  let need = 0; for (const f of G.feet) if (f.down) { const d = Math.hypot(f.side + Math.sin(f.turn) * rollX(f.toe) - f.e * .1 * Math.cos(hips), f.ahead + Math.cos(f.turn) * rollX(f.toe) + f.e * .1 * Math.sin(hips) - hip[2]); need = Math.max(need, hip[1] - rollY(f.toe) - (f.y - pos.y) - Math.sqrt(Math.max(.1, GAIT.leg * GAIT.leg - d * d))); } pose.sag = ease(pose.sag ?? 0, Math.min(.3, need), need > (pose.sag ?? 0) ? 45 : 14, dt); hip[0] = G.over * walk + ASIDE.over * rock; hip[1] -= pose.sag * walk;
  /* what is recorded and plays now: a vault, or a way up; kw: how much of it shows */
  const V = B?.clip && vault * B.w >= climb * (C?.w || 0) ? B : null, K = V || C, kw = V ? vault * V.w : climb * (C?.w || 0), cw = V ? 0 : kw;
  hip = mix(hip, [0, .33, -.17], roll); const plant = leap ? leap.m.e * B.over * vault : 0; if (leap) hip = mix(hip, [-leap.m.e * .10 * B.over, B.hip, 0], vault); if (B?.clip) hip = mix(hip, [B.side, B.hip, B.fore], vault); if (ascent) hip = mix(hip, [C.side, C.hip, C.fore], climb); const lent = plant + (ascent ? ascent.m.e * C.over * climb * .6 : 0);   // the weight goes over the planted hand, the legs away from it
  const clip = id => clipAt(K.clip, id, K.t, K.e), flat0 = lerp(tilt, .8, roll), bow = lerp(tilt + bend, .8, roll), belly = facing(twist * .25 + hips - sway * G.turn * (1 - own) + (mv ? mv.yaw * walk * calm(.6) : 0), lerp(tilt * (mv ? .75 + .07 * pose.run : .75) + bend * .4, .6, roll)); let pelvis = frame(hip, add(belly.y, [1, 0, 0], (mv ? -mv.roll * walk : 0) + lent * .5 + lay2 * .5 - ASIDE.drop * rock), belly.z);
  let chestAt = add(add(hip, [0, Math.cos(bow), Math.sin(bow)], CHEST - .93), [1, 0, 0], P.lean * .05 * up + lay2 * (CHEST - .93) + lent * .10), shown = lerp(1, .45, ready), rib = facing(twist + ASIDE.turn * rock + sway * (.05 + .12 * pose.run) * (1 - own) + (mv ? mv.chestYaw * walk * shown * calm(.4) : 0), lerp(tilt * (1 - .25 * crouch) + bend * 1.3, 1.25, roll)), chest = frame(chestAt, add(rib.y, [1, 0, 0], P.lean * .08 + lent * .28 + lay2 + ASIDE.answer * rock - (mv ? mv.chestRoll * walk * shown * calm(.3) : 0)), rib.z);
  const nod = lerp(tilt * .6 + bend * 1.2, 1.5, roll); let neck = add(chestAt, [0, Math.cos(nod), Math.sin(nod)], NECK - CHEST);
  /* the recorded trunk; the head keeps looking where she looks, and only nods with it */
  let nods = 0; if (kw > 0) { const n = clip('neck'), turned = (id, at, f) => { const [y, z] = clip(id); return blend(f, frame(at, leant(y, K.bow), leant(z, K.bow)), kw); }; pelvis = turned('pelvis', hip, pelvis); chestAt = mix(chestAt, add(hip, leant(n, K.bow), .73), kw); chest = turned('chest', chestAt, chest); neck = mix(neck, add(hip, leant(n, K.bow)), kw); nods = NOD * kw * Math.atan2(clip('head')[0][2], clip('head')[0][1]); }
  if (C?.roll) { const a = C.roll * climb, over = (f, at, k) => frame(at, laid(f.y, a * k), laid(f.z, a * k)), swung = p => add(hip, laid(add(p, hip, -1), a)); pelvis = over(pelvis, hip, .6); chestAt = swung(chestAt); chest = over(chest, chestAt, 1); neck = swung(neck); }   // over the hand on the rail
  /* out of what she climbs (clear.js): this much each part is moved; it follows quickly, but does not jump */
  const boxes = P.arms === false ? null : boxesOf(P, pos, pose), shove = pose.shove ??= {}, clears = (id, balls, rate, up, list = boxes) => { const to = list?.length ? local(freed(balls.map(([p, r]) => [world(p), r]), list, up)) : NONE, was = shove[id] || NONE, q = 1 - Math.exp(-dt * rate); if (to === NONE && Math.hypot(...was) < 1e-4) { delete shove[id]; if (id === 'trunk') delete shove.soft; return NONE; } const d = to.map((v, i) => (v - was[i]) * q), far = Math.hypot(...d), most = HASTY * dt; const next = add(was, d, far > most ? most / far : 1); if (id !== 'trunk') return shove[id] = next; shove.trunk = next; return shove.soft = mix(shove.soft || NONE, next, 1 - Math.exp(-dt * 26)); /* the hips do not start with a kick */ };
  { const back = (pose.sling ?? .36) - .13, d = clears('trunk', [...[1, -1].flatMap(e => [[spot(pelvis, e * .09, -.01, -.06), .1], [spot(pelvis, e * .1, -.01, .02), .1], [spot(chest, e * .07, -.02, .03), .11], ...back > .1 ? [[spot(chest, e * .1, -.2, -back), .09], [spot(chest, e * .1, .06, -back), .09], ...back > .2 && ascent && !ascent.m.over ? [[spot(chest, e * .1, -.40, -back + .05), .09]] : [] /* the roll under the pack of the Scavenger */] : []]), [spot(chest, 0, -.2, .02), .12]], 40); if (d !== NONE) { hip = add(hip, d); chestAt = add(chestAt, d); neck = add(neck, d); pelvis = { ...pelvis, o: add(pelvis.o, d) }; chest = { ...chest, o: add(chest.o, d) }; } }
  const look = facing(clamp(off, -1.1, 1.1) * up * (1 - down), (soft(-pose.pitch * lerp(.55, .8, aim), pose.pitch < 0 ? 1.1 : .75) * (1 - down) + down * .7 + pose.run * .05 + nods) * up + roll * 1.9), head = frame(add(neck, mix([0, HEAD[1] - NECK, HEAD[2] + slide * .06], [0, .02, .12], roll)), look.y, look.z);

  /* the weapon */
  const sd = unit(local([Math.cos(P.yaw), 0, Math.sin(P.yaw)])), kind = P.weapon || 0, one = kind === PISTOL ? 1 : 0, long = kind > PISTOL, rack = pumpOf(P) * STROKE, rest = [-.62 * hand, -.42, .5], hang = Math.max(low, nade); let dir = unit([lerp(A[0], rest[0], hang), lerp(A[1], rest[1], hang) - busy * .3 - heal * .5 + (one ? 0 : P.kick * .06), lerp(A[2], rest[2], hang)]); const flat = unit(cross(dir, UP)), rise = Math.asin(clamp(dir[1], -1, 1)) * ready, reach = swing(dir, flat, heave * RECOIL.arms - rise * (rise > 0 ? .42 : .1)), above = swing(UP, flat, rise * (rise > 0 ? .2 : .9)); let grip = add(add(add(chestAt, sd, lerp(.19 - low * .05 + heave * RECOIL.out, -.15, nade) * hand), reach, lerp(lerp(.30, .24, low), .30, nade) + Math.min(0, rise) * .05 * (1 - P.ads) - (one ? shot.arms * loose * RECOIL.back : long ? (shot.arms * .7 + P.kick * .045) * loose : P.kick * .045)), above, P.ads * .15 * (1 - hang)); grip = add(grip, UP, -.02 - low * .06 * (1 - nade) - heal * .08 - nade * .30);
  if (one) grip = add(grip, reach, .08 * (1 - low)); if (roll > 0) { dir = unit(mix(dir, [-.85 * hand, .5, .2], roll)); grip = mix(grip, [.12 * hand, .40, .26], roll); }
  const tucked = Math.max(vault, climb); if (tucked > .001) { dir = unit(mix(dir, [-.45 * hand, .55, .7], tucked)); grip = mix(grip, add(chestAt, [.20 * hand, -.10, .24]), tucked); if (ascent && !tall) grip[1] += climb * soft(Math.max(0, ascent.m.hand.y - pos.y + .16 - grip[1]), .6); }   // before the chest, the barrel up: it must not poke into what she goes over, nor into what she gets up onto
  /* a wall in the way of the barrel: the arms lead the gun past the corner, or pull it in and let it look up (muzzle.js) */
  const handy = P.arms ? ready * (1 - nade) * (1 - change) : 0; if (handy > .01) {
    const line = beside(P, pos), dot3 = v => ({ x: v[0], y: v[1], z: v[2] }), past = add(add(local([line.x - pos.x, line.y - pos.y, line.z - pos.z]), UP, -LEAD.under), dir, LEAD.fore), to = aside(pos, line, dot3(turn(dir)), dot3(world(grip)), dot3(world(past)), MUZZLE[kind]), soft2 = (k, v, rate) => { const lead = pose[k + 'Lead'] = ease(pose[k + 'Lead'] ?? v, v, rate, dt); return pose[k] = ease(pose[k] ?? v, lead, rate, dt); };
    const k = soft2('past', to.k, 32) * handy, up = soft2('raised', to.up, 32) * handy, back = soft2('drawn', to.back, 32) * handy; if (k > .001) grip = mix(grip, past, k); if (up > .001 || back > .001) { grip = add(grip, dir, -back); dir = swing(dir, flat, up); }
  } else pose.past = pose.pastLead = pose.raised = pose.raisedLead = pose.drawn = pose.drawnLead = undefined;
  const lay = -hand * (busy * .5 + low * .35 * (1 - nade)), tip = Math.min(1.9, heave * RECOIL.arms + flick * RECOIL.wrist), over = swing(unit(add(swing(UP, flat, Math.asin(clamp(dir[1], -1, 1))), unit(cross(UP, dir)), lay)), flat, tip); if (tip) dir = unit(add(swing(dir, flat, tip), sd, flick * shot.turn * .16)); let gun = frame(grip, over, dir); const dead = one && P.arms ? lag(P, G, pos, dt, pose, hand < 0 ? -1 : 1, easy) : null, step = pose.laden = ease(pose.laden ?? 0, smooth(.1, .7, G.go), 9, dt), heavy = dead ? easy * step * (1 - air * .4) : 0, idle = bare > .001 || change > .001 || easy > .001 ? [1, -1].map(e => { const sh = spot(chest, e * .18, .06, 0), plain = loosely(G, e, sh, walk, twist); const much = heavy * smooth(.1, 1, e * hand); return much > .001 ? laden(G, e, sh, much, twist, crouch, dead, plain, sh[2] - hip[2] - .06) : plain; }) : null; if (easy > .001) gun = blend(gun, hanging(idle, smooth(0, 1, (hand + 1) / 2)), easy);
  if (change > .001) { gun = blend(gun, stowed(kind, P.other, chest, pelvis, pose), change); const round = 4 * change * (1 - change); gun = { ...gun, o: add(add(gun.o, chest.x, (one ? .10 : .32) * round), UP, (one ? 0 : .28) * round) }; }   // over the right shoulder, not through the chest
  if (boxes) { const d = clears('gun', [[spot(gun, 0, 0, MUZZLE[kind] - .02), .03], [spot(gun, 0, 0, MUZZLE[kind] / 2), .03], [spot(gun, 0, -.09, 0), .04]], 150); if (d !== NONE) gun = { ...gun, o: add(gun.o, d) }; }
  const spare = P.other === undefined || P.other === kind ? null : stowed(P.other, kind, chest, pelvis, pose);
  const at = (x, y, z) => spot(gun, x, y, z);   // gun.z looks out of the barrel, gun.y is its upper side

  /* hands: one on the grip, the other one before it or around it; for a reload that one takes the magazine to the belt and a new one back */
  const trigger = e => fist(e, at(0, -.075, -.012), gun.z, gun.y), support = e => one ? fist(e, at(e * .012, -.085, .004), add(gun.z, gun.x, -e * .55), gun.y, .085, .055) : long ? fist(e, at(0, -.020, HOLD[kind] - rack), add(add(gun.z, gun.x, -e * .55), gun.y, .25), add(gun.x.map(v => v * e), gun.y, .35), .078, .045) : fist(e, at(0, -.075, HOLD[0]), add(gun.z, gun.x, -e * .25), gun.y);
  const well = WELL[kind], R = kind === SHOTGUN && P.reload > 0 ? GUNS[SHOTGUN].rounds : null, cycle = R ? ((P.reload - R.shut) / R.each % 1 + 1) % 1 : 0, feeds = R && P.reload > R.shut;   // cycle: 1…0 from one shell to the next; the first one takes longer to get to
  const take = R ? smooth(0, .15, load) * smooth(R.shut * .6, R.shut + .15, P.reload) : smooth(.06, .2, load) * smooth(1, .84, load), away = R ? feeds ? smooth(.92, .62, cycle) * smooth(.12, .42, cycle) : 0 : smooth(.22, .42, load) * smooth(.74, .54, load);
  const free = e => { let f = support(e); if (take > 0 || heal > .01) { const m = fist(e, at(...well), add(gun.z, gun.x, -e * 1.6), gun.y), belt = frame(add(hip, [e * .19, .08, .1]), [e * -.1, -.75, .5], [0, .4, .9]), pouch = frame(add(chestAt, [e * .06, -.12 + .05 * Math.sin(P.time * 9), .2]), [-e * .8, .3, .3], UP); f = blend(blend(f, m, take), belt, away); f = blend(f, pouch, heal); } return f; };
  /* a grenade: the hand on the side of the camera takes it and throws, the other one holds the gun low before the body */
  const face = unit([A[0], 0, A[2]]), lob = e => { const [o, along, head] = toss.at, to = v => add(add([0, v[1], 0], sd, v[0] * hand), face, v[2]); return fist(e, add(chestAt, to(o)), to(along), to(head), .05, .045); };
  const hands = [1, -1].map(e => { const k = smooth(0, 1, (e * hand + 1) / 2), own = k >= 1 ? trigger(e) : k <= 0 ? free(e) : blend(free(e), trigger(e), k); return !toss ? own : blend(own, k >= 1 ? lob(e) : k <= 0 ? trigger(e) : blend(trigger(e), lob(e), k), nade); });

  /* the palm on top, fingers ahead, on that spot of the world whatever the body does */
  const m = leap?.m, spotAt = m && local([m.hand.x - pos.x, m.hand.y - pos.y, m.hand.z - pos.z]), palm = m && frame(add(spotAt, [m.e * .02, .028, -.07]), [m.e * .12, -.10, 1], [-m.e, 0, 0]);
  /* the edge she flies to, before she has it */
  const w = pose.aim > .001 ? P.state === 'climb' ? P.move : pose.soon : null, soonAt = w && local([w.hand.x - pos.x, w.hand.y - pos.y, w.hand.z - pos.z]), hover = e => frame(add(soonAt, [e * w.near, .026 + (w.tilt || 0) * e * w.near, w.over ? -.02 : -.04]), [-e * .10, .04, 1], [-e, 0, 0]);
  /* the same at the edge of what she gets up onto: the free hand, or both */
  const q = ascent?.m, edgeAt = q && local([q.hand.x - pos.x, q.hand.y - pos.y, q.hand.z - pos.z]), prop = C?.clip === 'pull' ? smooth(...PROP, C.t) : 0, hold = e => { const n = q.over ? smooth(...GRASP[e === q.e ? 'stays' : 'leaves'], risen) : 0, on = q.rise ? n : 1; return frame(add(edgeAt, [e * q.near, .026 + (q.rise || 0) * on + (q.tilt || 0) * e * q.near + .24 * prop * (1 - prop), (q.over ? -.02 : tall ? -.04 : .04) + .20 * prop - (q.rise ? .28 * n * (1 - n) : 0)]), [-e * .10, lerp(tall ? .04 : -.10, -.5, q.over ? smooth(.36, .56, risen) : 0), 1], [-e, 0, 0]); };

  /* the hook: the arm goes to where it holds, or to where she looks */
  let tool = null; if (pose.snap > .001 || P.hook) { const sh = spot(chest, .18, .06, 0), L = P.hook?.line, aims = L ? unit(add(local([L.to.x - pos.x, L.to.y - pos.y, L.to.z - pos.z]), sh, -1)) : unit(A), to = pose.points = unit(mix(pose.points || aims, aims, 1 - Math.exp(-dt * (L ? 26 : 60)))), k = smooth(0, 1, pose.raise), dir = unit(mix(CALM[1], to, k)), o = add(sh, mix(CALM[0], to.map(v => v * lerp(POINTS, HANGS, pose.tow)), k)); const lid = Math.abs(dir[1]) > .97 ? [0, 0, -Math.sign(dir[1])] : UP; tool = frame(o, add(lid, dir, -dot(lid, dir)), dir); }

  const M = pose.bones ??= new Float32Array(BONES * 12), { arm, leg } = BONE, rough = pose.rough ??= [], put = (i, a, b, r, kind) => { const q = rough[i] ??= { r: [r, r], kind }; q.a = a; q.b = b; }; carry(M, BONE.pelvis, pelvis, REST.pelvis); carry(M, BONE.chest, chest, REST.chest); carry(M, BONE.head, head, REST.head); between(M, BONE.spine, BONE.pelvis, BONE.chest, [0, 1.12, 0]); between(M, BONE.neck, BONE.chest, BONE.head, [0, NECK, 0]); carry(M, BONE.gun, gun, REST.gun); if (spare) for (const i of [0, 1]) carry(M, BONE.spare + i, spare, REST.gun); pose.spare = spare ? P.other : null; const other = hands[hand >= 0 ? 1 : 0]; carry(M, BONE.mag, long ? loosened(gun, kind === RIFLE ? smooth(.03, .14, load) * smooth(.97, .86, load) * +(P.reload > 0) : 0, rack) : P.reload > 0 && away > 0 ? blend(gun, { ...gun, o: add(spot(other, (hand >= 0 ? -1 : 1) * .03, .078, 0), spot({ ...gun, o: [0, 0, 0] }, ...well), -1) }, smooth(0, .25, away)) : gun, REST.gun);
  put(0, spot(pelvis, 0, .03, 0), spot(chest, 0, -.06, 0), .15, 'suit'); put(1, spot(chest, -.1, .02, 0), spot(chest, .1, .02, 0), .115, 'plate'); put(2, spot(chest, 0, -.22, -.17), spot(chest, 0, .03, -.17), .09, 'pack'); put(3, spot(head, 0, 0, -.01), spot(head, 0, .045, -.01), .125, 'head'); put(4, spot(head, -.04, .035, .1), spot(head, .04, .035, .1), .036, 'eyes'); put(5, at(0, 0, one ? -.03 : -.18), at(0, 0, MUZZLE[kind]), .024, 'gun');
  const legs = []; let right; for (const [i, e] of [[0, 1], [1, -1]]) {
    const Q = REST.limbs[i], b = arm[i], [out, lift, fore] = kw > 0 ? clip('shrug' + (e === K.e ? 'B' : 'A')) : NONE, sh = spot(chest, e * (.18 + out * kw), .06 + lift * kw, fore * kw); let open = 0, H = hands[i], held = 0, passing = 0, pole = add(add([0, -1, 0], [1, 0, 0], e * (.75 + .5 * roll - .48 * P.ads * ready)), [0, 0, 1], -.35);
    /* the hand at the gun goes to the back with it and lets go there; a grenade or something to heal with keeps the hand it is in */
    if (idle) {
      const mine = smooth(0, 1, (e * hand + 1) / 2), own = e > 0 ? bare : change, k = own + easy * (1 - own), f = idle[i], free = 1 - lerp(heal, nade, mine), gone = (e > 0 ? smooth(.45, .95, bare) : lerp(change, smooth(.45, .95, change), climb) /* up there the gun comes close to the chest: it is taken over sooner */) * free * up;
      /* the right hand puts the guns away and takes them, on whichever side they are carried; behind the back the elbow is up */
      if (e > 0 && change > .001) { const to = smooth(0, .5, change) * free, way = spare ? pose.cross : 0, back = lerp(+!one, +(P.other !== PISTOL), way), all = smooth(.3, .9, change) * free * (1 - gone), high = all * back, grab = g => fist(1, spot(g, 0, -.075, -.012), g.z, g.y); const A = grab(gun), B = spare ? grab(spare) : A, past = one || P.other === PISTOL ? 4 * way * (1 - way) : 0, Q = blend(A, B, way), aside = add(spot(chest, ...STOW.past), mix(A.o, B.o, .5), -1);
        H = blend(H, { ...Q, o: add(Q.o, aside, past) }, to); pole = add(mix(pole, [.45, .8, .5], high), [0, 0, 1], 4 * high * (1 - high)); pole = mix(pole, [.5, .1, -.9], all * (1 - back)); held = to * (1 - gone); passing = past * held; }
      H = blend(H, f.hand, Math.max(gone, easy * (1 - mine))); pole = mix(pole, f.pole, k * up * (1 - lerp(heal, nade, mine) * own));
    }
    const hit = club && e === club.e; if (hit) { const [o, along, rod] = club.at.map(v => add(add([0, v[1], 0], sd, v[0] * e), face, v[2])); H = blend(H, fist(e, add(chestAt, o), along, rod), blow); pole = mix(pole, add([0, -.8, 0], sd, e * .9), blow); club.rod = rod; }
    /* the clip's arm, unless this one holds the gun, takes it from the body or holds something else */
    const taken = Math.max(held, smooth(0, 1, (e * hand + 1) / 2) * (1 - smooth(.45, .95, bare)));
    if (kw > 0) { const n = e === K.e ? 'B' : 'A', k = kw * (1 - taken) * (1 - Math.max(heal, nade)) * (V && n === 'B' ? smooth(1.06, .88, V.t) : 1) /* the hand that held on goes back to the gun, it does not trail through the thing */, [y, z] = clip('grip' + n); H = blend(H, frame(add(sh, clip('hand' + n)), y, z), k); pole = mix(pole, clip('elbow' + n), k); }
    if (m && pose.grasp > .001 && e === m.e) { const k = open = pose.grasp * (V ? smooth(0, .15, share) * smooth(.92, .72, share) * V.holds : through(PALM, share)); H = blend(H, V ? { ...palm, o: add(palm.o, UP, .32 * (1 - k)) } : palm, k); pole = mix(pole, [e * .8, .1, -.6], k); }
    if (q && pose.grasp > .001 && (tall || e === q.e)) { const k = open = pose.grasp * through(HOLDS[!tall ? 'low' : !q.over ? 'tall' : e === q.e ? 'stays' : 'leaves'], risen) * (tall ? 1 - taken * smooth(.4, .6, risen) : 1) /* it lets go for the gun */; H = blend(H, hold(e), k); pole = mix(pole, cw > 0 ? mix([e * .9, -.5, tall ? -.2 : -.6], C.clip === 'pull' ? clip('elbow' + (e === C.e ? 'B' : 'A')).map((v, i) => i === 1 ? Math.min(v, lerp(-.45, 1, smooth(-.12, .08, sh[1] - H.o[1]))) : v) : clip('elbowB').map((v, i) => i || e === C.e ? v : -v), cw) : [e * .9, -.5, tall ? -.2 : -.6], k); }
    if (w) { const k = pose.aim * (1 - taken) * (1 - Math.max(heal, nade)); open = Math.max(open, k); H = blend(H, hover(e), k); pole = mix(pole, [e * .9, -.5, -.2], k); }
    const grips = e > 0 && tool ? pose.snap * up * (1 - Math.max(vault, climb)) * (1 - Math.max(heal, nade, blow)) : 0; if (grips > .001) { H = blend(H, fist(1, spot(tool, 0, -.075, -.012), tool.z, tool.y), grips); pole = mix(pole, mix([.45, -.8, -.4], [.28, -.95, -.1], pose.raise), grips); }
    if (pose.grasp > .001 || w) { const d = add(H.o, sh, -1), long = Math.hypot(...d), most = ARM[0] + ARM[1], free = most * .94; if (long > free) H = { ...H, o: add(sh, d, (free + (most - free) * (1 - Math.exp((free - long) / (most - free)))) / long) }; }   // an arm that does not reach yet stretches gently
    if (boxes) { const d = clears('hand' + i, [[H.o, .035], [spot(H, 0, .08, 0), .03], [spot(H, 0, .15, .01), .025]], 60, open > .5, open > .5 ? boxes.filter(b => b.y1 < pos.y + H.o[1] + .25) : boxes); /* a hand that holds an edge under a railing is not lifted over that */ if (d !== NONE) H = { ...H, o: add(H.o, d) }; }
    if (e > 0) pole = elbowed(pose, unit(add(H.o, sh, -1)), pole, change > .001, dt); const { up: u, low: l, end } = limb(sh, H.o, ...ARM, steady(pose.bend ??= {}, 'arm' + i, sh, H.o, pole, dt, Math.max(vault, climb, w ? pose.aim : 0))), h = wrist({ ...H, o: end }, l.y, lerp(lerp(Math.PI, lerp(STOW.wrist, 1.5, climb), held * (1 - open)), .2, passing * (1 - open))); if (!i) right = u.y; if (e > 0 && tool) pose.holds = { tool: { ...tool, o: add(add(tool.o, end), H.o, -1) }, k: grips }; if (toss && e === (hand >= 0 ? 1 : -1)) pose.grip = { o: spot(h, e * .045, .05, .034), up: h.z }; if (hit) pose.fist = { o: spot(h, e * .03, .078, 0), z: unit(mix(h.z, unit(club.rod), .7)) };
    carry(M, b + 1, u, Q.arm[0]); carry(M, b + 3, l, Q.arm[1]); carry(M, b + 4, h, Q.arm[2]); for (const [n, on] of [[BONE.fist[i], open <= OPENS], [BONE.palm[i], open > OPENS]]) for (let c = 0; c < 12; c++) M[n * 12 + c] = on ? M[(b + 4) * 12 + c] : c % 4 === 3 ? h.o[c >> 2] : 0; between(M, b, BONE.chest, b + 1, Q.arm[0].o); between(M, b + 2, b + 1, b + 3, Q.arm[1].o); put(6 + i, u.o, l.o, .06, 'suit'); put(8 + i, l.o, spot(h, 0, .08, 0), .046, 'suit');
    /* legs: heel first, over the ball and off with the toes */
    const F = G.feet[i], rolled = rollX(F.toe); let toe = F.toe, foot = [F.side + Math.sin(F.turn) * rolled, rollY(toe) + F.lift + F.y - pos.y, F.ahead + Math.cos(F.turn) * rolled];
    foot = mix(foot, [e * .13, hip[1] - (e > 0 ? .62 : .48), e > 0 ? .12 : -.22], air); toe = lerp(toe, e > 0 ? .25 : .7, air); if (pose.tow > .001) { const k = pose.tow * air; foot = mix(foot, [e * .11, hip[1] - (e > 0 ? .74 : .66), e > 0 ? -.20 : -.44], k); toe = lerp(toe, e > 0 ? .7 : 1.1, k); } foot = mix(foot, [e * .12, e > 0 ? .1 : .2, e > 0 ? .78 : .42], slide); toe = lerp(toe, e > 0 ? -.75 : -.2, slide); foot = mix(foot, [e * .13, .09, -.38], down); toe = lerp(toe, 1.35, down); foot = mix(foot, [e * .1, .15, .1], roll); toe = lerp(toe, .5, roll);
    let bent = null, flat = null, landed = 0;
    /* the recorded leg: where it was from the hips, as much higher as the thing is */
    if (B?.clip) { const n = e === B.e ? 'B' : 'A', p = clipAt(B.clip, 'foot' + n, B.t, B.e); foot = mix(foot, [p[0], p[1] + B.lift[n], p[2] - B.hips[2] + B.fore], vault * B.w); if (V) { bent = clip('knee' + n); flat = clip('sole' + n); } if (share > .6) { const past = spotAt[2] + m.far + .13; if (foot[2] < past) foot[2] = lerp(foot[2], past, vault * smooth(.10, -.10, foot[1] - spotAt[1])); } /* once over it no foot swings back through it */ }
    else if (vault > .001) { const outer = e !== m.e, [r, u, f] = ankleAt((outer ? OUTER : INNER)(Math.max(m.fall, .54)), share); foot = mix(foot, [-m.e * r, u, f], vault * (outer ? smooth(1, .8, share) : 1)); toe = lerp(toe, outer ? .1 : .7, vault); const over = spotAt[1] + CLEAR + (m.tilt || 0) * (foot[0] - spotAt[0]), near = smooth(.42, .06, Math.max(spotAt[2] - m.near - foot[2], foot[2] - spotAt[2] - m.far)); if (foot[1] < over) foot[1] = lerp(foot[1], over, near * vault * smooth(1, .85, share)); }
    /* the clip's leg: the first foot stands where it stands, the rest goes with the hips */
    const before = climb > .001 && (q.over || !tall) ? climb * (q.over ? smooth(.56, .46, risen) : smooth(1, .9, risen)) : 0;   // she is on the near side of it; the pull-up is made for a wall (tools/mantle.mjs)
    const recorded = () => { if (cw > 0) { const n = e === C.e ? 'B' : 'A', p = clipAt(C.clip, 'foot' + n, C.hang, C.e).map((v, i) => i && C.hang < C.t ? v + clip('hip')[i] - clipAt(C.clip, 'hip', C.hang, C.e)[i] : v), [a, b, c, d] = STANDS[C.clip][n] || [], loose = d ? 1 - smooth(a, b, C.t) * smooth(d, c, C.t) : 1, top = edgeAt[1] + (q.rise || 0) + (q.tilt || 0) * p[0]; landed = 1 - loose; foot = mix(foot, [p[0], top + p[1] + C.off[0] * loose, edgeAt[2] + C.set + (n === 'B' && !tall ? Math.min(p[2], .2 + (p[2] - .2) * STRIDE) : p[2]) + (C.land && C.t > .7 ? C.land * (1 - loose) : lerp(C.land, C.off[1], loose))], cw); bent = clipAt(C.clip, 'knee' + n, C.hang, C.e); flat = clipAt(C.clip, 'sole' + n, C.hang, C.e); }
      if (before > 0) { const top = edgeAt[1] + (q.rise || 0), tip = foot[1] - .045 + (flat ? .14 * cw * flat[1][1] : 0), least = edgeAt[2] - TOES + 1.6 * Math.max(0, tip - top + .01) + 2 * landed * smooth(top - .02, top + .09, tip); if (foot[2] > least) foot[2] = lerp(foot[2], least, before); }   // below the top the toes stay before it
    };
    if (climb > .001 && q.over) { const outer = e !== q.e, bar = x => edgeAt[1] + q.rise + q.tilt * x, [r, u, f, t] = across(q, risen, outer, e, [...foot, toe], bar, edgeAt[2], hip[1]); foot = mix(foot, [r, u, f], climb); toe = lerp(toe, t, climb); recorded(); const least = bar(foot[0]) + (outer ? .08 : CLEAR), on = smooth(.20, .06, Math.abs(foot[2] - edgeAt[2])) * climb * smooth(.44, .52, risen) * smooth(1, .9, risen); if (foot[1] < least) foot[1] = lerp(foot[1], least, on); }
    else if (climb > .001) { const first = (e === q.e) === tall, [r, u, f, t] = climbing(q, risen, first, e, [...foot, toe], F, edgeAt[1], edgeAt[2], hip[1]); foot = mix(foot, [r, u, f], climb); toe = lerp(toe, t, climb); recorded(); const on = smooth(-.16, -.02, foot[2] - edgeAt[2]) * climb; if (foot[1] < edgeAt[1] + .08) foot[1] = lerp(foot[1], edgeAt[1] + .08, on); }
    if (boxes) { const { y, z } = flat ? { y: flat[0], z: flat[1] } : facing(F.turn * walk, toe), d = clears('foot' + i, [[.14, -.04, .035], [.05, -.04, .035], [-.03, -.04, .035], [0, .02, .05]].map(([a, b, r]) => [add(add(foot, z, a), y, b), r]), 50); if (d !== NONE) foot = add(foot, d); }
    const j = spot(pelvis, e * .1, 0, 0), knee = lerp(0, (hips + F.turn) / 2, walk) + (1 - walk) * twist * .3, way = [Math.sin(knee) + e * (lerp(.10, G.knee ?? .10, walk) + .35 * crouch * still + .5 * roll) - (vault && m.e * .9 * vault * smooth(.40, .14, share)) + (climb && e * .35 * climb * smooth(1, .7, risen)), slide * 1.2 + roll * .6 + vault * lerp(.15, e === m?.e ? .04 : .5, smooth(.14, .40, share) * smooth(1, .6, share)), Math.cos(knee) * (1 - .5 * vault) * (1 - .6 * climb * smooth(.72, .6, risen))], aims = bent ? mix(way, bent, kw) : way, g = limb(j, foot, ...LEG, steady(pose.bend ??= {}, 'leg' + i, j, foot, before > 0 ? kneeling(j, foot, aims, e, edgeAt[1] + (q.rise || 0), edgeAt[2] - .09, smooth(0, .8, before), 0) : aims, dt, Math.max(vault, climb))), f = facing(F.turn * walk, toe), ft = blend(frame(g.end, f.y, f.z), frame(g.end, add(g.low.o, g.end, -1), [0, .3, 1]), vault * (B?.over ?? 0)), stands = flat ? blend(ft, frame(g.end, ...flat), kw) : ft, n = leg[i]; legs[i] = g;
    carry(M, n + 1, g.up, Q.leg[0]); carry(M, n + 3, g.low, Q.leg[1]); carry(M, n + 4, stands, Q.leg[2]); between(M, n, BONE.pelvis, n + 1, Q.leg[0].o); between(M, n + 2, n + 1, n + 3, Q.leg[1].o); put(10 + i, g.up.o, g.low.o, .078, 'legs'); put(12 + i, g.low.o, g.end, .058, 'legs'); put(14 + i, spot(stands, 0, -.02, -.02), spot(stands, 0, -.025, .12), .048, 'boots');
  }
  const ledge = leap && vault > .01 ? { x: spotAt[0], y: spotAt[1], z0: spotAt[2] - m.near - .04, z1: spotAt[2] + m.far + .04, tilt: m.tilt || 0 } : ascent && !q.over && climb > .01 ? { x: edgeAt[0], y: edgeAt[1], z0: edgeAt[2] - .04, z1: 1e3, tilt: q.tilt || 0 } : null;
  if (pose.caped && P.arms) cape(M, chest, right, local([P.v.x, P.v.y || 0, P.v.z]), pose, dt, Math.max(roll, down)); else skirts(M, P, pelvis, legs, pose, dt, Math.max(slide, roll, down, vault * .7, climb * .5), Math.max(0, G.fore), G.grade, crouch, Math.max(vault, climb), Math.max(slide, roll, down) < .5, ledge, boxes?.length ? p => depth(world(p), .03, boxes) : null);
  /* a roll turns all of it over forwards; then into the world */
  let ca = 1, sa = 0, drop = 0; if (P.state === 'roll') { const a = turned(Math.min(1, P.time / (P.dir?.time ?? FEEL.roll))) * Math.PI * 2; ca = Math.cos(a); sa = Math.sin(a); drop = .12 * Math.sin(clamp((a - 2) / 3.6, 0, 1) * Math.PI); }   /* drop: down on the pack */ const spin = ([r, u, f]) => [r, .48 - drop + (u - .48) * ca - f * sa, f * ca + (u - .48) * sa], over2 = sa || ca < 1;
  for (let b = 0; b < BONE.net; b++) { const k = b * 12; for (let j = 0; j < 4; j++) { let r = M[k + j], u = M[k + 4 + j], f = M[k + 8 + j]; if (over2) { const t = j === 3 ? .48 : 0, w = u - t; u = t + w * ca - f * sa - (j === 3 ? drop : 0); f = f * ca + w * sa; } M[k + j] = c * r + s * f + (j === 3 ? pos.x : 0); M[k + 4 + j] = u + (j === 3 ? pos.y : 0); M[k + 8 + j] = s * r - c * f + (j === 3 ? pos.z : 0); } }
  for (const q of rough) { q.a = world(over2 ? spin(q.a) : q.a); q.b = world(over2 ? spin(q.b) : q.b); }
  /* a long coat is cloth while she vaults or climbs, and for a moment after it; else it hangs as skirts() says. drape: how much */
  if (P.arms && !pose.caped) { const on = P.state === 'vault' || P.state === 'climb'; pose.drape = on ? 1 : Math.max(0, (pose.drape || 0) - dt / .28); if (pose.drape > 0) coat(M, rough.slice(10, 16).map(q => ({ a: q.a, b: q.b, r: q.r[0] })), on ? -Infinity : pos.y + .03, boxes, P.v, pose, dt); else pose.net = null; }
  /* where the grenade is, and its own direction upwards */
  const g = pose.grip; pose.palm = P.nade && nade > .05 ? { at: world(over2 ? spin(g.o) : g.o), up: turn(g.up), k: nade } : null;
  /* the hook, in the hand or on its way there from the belt, and the mouth of it */
  { const k = P.hook ? tool && pose.holds ? smooth(.15, .85, pose.holds.k) : 0 : 0, belt = P.hook && frame(spot(pelvis, ...HOLSTER), spot({ ...pelvis, o: [0, 0, 0] }, .15, .25, -.95), spot({ ...pelvis, o: [0, 0, 0] }, 0, -1, -.15)), f = belt && (k > 0 ? blend(belt, pose.holds.tool, k) : belt), out = v => world(over2 ? spin(v) : v); pose.tool = f ? { at: out(f.o), up: turn(f.y), dir: turn(f.z), mouth: out(spot(f, ...TOOL)) } : null; if (!P.hook) pose.holds = null; }
  const rod = pose.fist; pose.rod = club && blow > .04 ? { at: world(over2 ? spin(rod.o) : rod.o), dir: turn(rod.z), k: blow, open: (club.n ? 1 : smooth(.01, .09, club.t)) * smooth(.05, .5, blow), t: club.t, n: club.n } : null;
  pose.muzzle = world(at(0, BORE[kind], MUZZLE[kind])); pose.dir = turn(gun.z); pose.side = hand; /* the beam does not dip with the chest: the lamp as if the trunk were not bent by the look */ const straight = facing(twist + sway * (.05 + .12 * pose.run), lerp(tilt * (1 - .25 * crouch), 1.25, roll)), lamp = spot(frame(add([hip[0] + P.lean * .05 * up, hip[1], hip[2] + Math.sin(bend) * .16 * up], [0, Math.cos(flat0), Math.sin(flat0)], CHEST - .93), straight.y, straight.z), hand * .15, .16, .09); pose.lamp = [lerp(lamp[1], .7, roll), lerp(lamp[2], .1, roll), Math.abs(lamp[0])]; return pose;
}
