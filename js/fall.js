/* Somebody who has just been shot down: a step or two more the way they were going, looser with every one, then the body falls by itself.
   Only a picture: the game has done with them at the moment of the hit, nobody can be hit or held up by a body, and nothing here is told to it.
   A body is a handful of balls held together by lengths (POINTS, LINKS). During the last steps figure() goes on walking a ghost of them and
   springs pull the balls after it, the legs until the end, the trunk less and less, the arms and the head hardly at all; then nothing but
   weight, floor and walls is left. Everything is worked out in [x, y, −z] of the world, where the frames of bones.js keep their handedness. */
import { clamp, ease, lerp, smooth } from './core/util.js';
import { hits, rampAt, ramps, floor, resolve, support } from './core/world.js';
import { figure } from './figure.js';
import { cape } from './cape.js';
import { ARM, BONE, BONES, CHEST, LEG, NECK, REST, add, between, carry, cross, dot, frame, mix, spot, unit } from './bones.js';

/* time: seconds of the last steps, after a shot into the head, crouched; walk: metres a second somebody staggers who stood still, and at least somebody who
   was on the way; keeps: the share of the own speed that is left at the end; push: what the shot adds; bow: radians the trunk hangs over by then; tip: how quickly the whole body tips over its feet at the last step, 1/s, less the faster it goes: at that speed not at all;
   weight: metres a second squared, between the real one and that of the jumps; rub: how much floor and walls hold the trunk and the limbs; still: seconds without movement until it is left alone, at the latest after `over` */
export const FALL = { time: .68, head: .3, low: .12, walk: [1.25, 1.7], keeps: .5, push: .7, bow: .62, tip: [1.5, 3.6], weight: 13, rub: [.5, .25], still: .3, over: 7, step: 1 / 240 };
const SPRING = { foot: [55, 55], knee: [30, 16], hip: [24, 9], trunk: [15, 4], arm: [9, 0], head: [10, 1.5] }, LOOSE = .09, LETS = .55;   // how quickly the balls follow the ghost at the first and the last moment, 1/s; seconds in which the legs give way; the share of the steps after which the hand lets the gun go

/* how the joints of a loose body feel (after “Improving ragdolls forever” by Lincoln Margison): zone: metres before its limit where a joint begins to brake, and how hard, 1/s, so that nothing stops dead;
   pull, drag: 1/s², 1/s, the weak way back to the pose of somebody without any tension (RELAXED), far too weak to lift a limb; whirl: the share of a blast that arms and legs get on top, the arms with it, the legs against it, as the feet stay behind, every limb by another amount;
   turn: metres a joint bent the wrong way comes back at a time, so that an elbow somebody fell on goes round instead of jumping */
export const JOINT = { zone: .1, brake: 60, pull: 30, drag: 5, whirl: .3, turn: .003 };

/* the balls: the bone each comes from, its place on it at rest, radius, how easily it is moved, whose spring it follows */
const R = 0, L = 1, BELLY = 2, SR = 3, SL = 4, NAPE = 5, SKULL = 6, FRONT = 7, REAR = 8, ELBOW = [9, 10], WRIST = [11, 12], HAND = [13, 14], KNEE = [15, 16], ANKLE = [17, 18], TOE = [19, 20], BUTT = 21, TIP = 22, GRIP = 23;
const { pelvis, chest, head, arm, leg, gun } = BONE, HIP = REST.pelvis.o[1], limb = (i, k) => REST.limbs[i][k ? 'leg' : 'arm'];
const both = (bone, place, ...more) => [0, 1].map(i => [bone[i], place(i), ...more]);
const POINTS = [[pelvis, [.1, HIP, 0], .115, .5, 'hip'], [pelvis, [-.1, HIP, 0], .115, .5, 'hip'], [pelvis, [0, 1.12, 0], .12, .5, 'trunk'], [chest, [.18, 1.42, 0], .09, .7, 'trunk'], [chest, [-.18, 1.42, 0], .09, .7, 'trunk'], [chest, [0, NECK, 0], .06, .7, 'trunk'], [head, [0, 1.70, 0], .115, 1, 'head'], [chest, [0, 1.29, .05], .1, .7, 'trunk'], [chest, [0, 1.25, -.11], .12, .7, 'trunk'],
  ...both(arm.map(b => b + 3), i => limb(i)[1].o, .05, 1.8, 'arm'), ...both(arm.map(b => b + 4), i => limb(i)[2].o, .042, 2.2, 'arm'), ...both(arm.map(b => b + 4), i => spot(limb(i)[2], 0, .10, 0), .035, 3, 'arm'),
  ...both(leg.map(b => b + 3), i => limb(i, 1)[1].o, .075, 1, 'knee'), ...both(leg.map(b => b + 4), i => limb(i, 1)[2].o, .062, 1.4, 'foot'), ...both(leg.map(b => b + 4), i => spot(limb(i, 1)[2], 0, 0, .13), .055, 2, 'foot'),
  [gun, [0, -.03, -.17], .035, 2, 'arm'], [gun, [0, 0, .42], .025, 2, 'arm'], [gun, [0, -.12, 0], .025, 2, 'arm']], N = POINTS.length;
const far = (a, b) => Math.hypot(...add(POINTS[a][1], POINTS[b][1], -1)), stiff = g => g.flatMap((a, i) => g.slice(i + 1).map(b => [a, b, far(a, b), 0]));
/* [ball, ball, metres, 0: exactly, 1: never nearer, −1: never further] */
const LINKS = [...stiff([R, L, BELLY]), ...stiff([BELLY, SR, SL, NAPE, FRONT, REAR]), ...stiff([BUTT, TIP, GRIP]), [NAPE, SKULL, far(NAPE, SKULL), 0],
  [R, NAPE, .50, 1], [L, NAPE, .50, 1], [R, SL, .47, 1], [L, SR, .47, 1], [R, SR, .41, 1], [L, SL, .41, 1],   // the back bends and turns so far
  [SKULL, SR, .19, 1], [SKULL, SL, .19, 1], [SKULL, FRONT, .30, 1], [SKULL, REAR, .33, 1],
  ...[0, 1].flatMap(i => { const s = [SR, SL][i], h = [R, L][i]; return [[s, ELBOW[i], ARM[0], 0], [ELBOW[i], WRIST[i], ARM[1], 0], [WRIST[i], HAND[i], .10, 0], [s, WRIST[i], .17, 1], [ELBOW[i], HAND[i], .30, 1], [ELBOW[i], BELLY, .20, 1], [ELBOW[i], FRONT, .19, 1], [ELBOW[i], REAR, .21, 1], [ELBOW[i], BELLY, .54, -1], [WRIST[i], BELLY, .18, 1], [WRIST[i], FRONT, .16, 1], [WRIST[i], REAR, .20, 1], [WRIST[i], h, .16, 1], [HAND[i], BELLY, .17, 1], [WRIST[i], SKULL, .17, 1], [HAND[i], SKULL, .16, 1],
    [h, KNEE[i], LEG[0], 0], [KNEE[i], ANKLE[i], LEG[1], 0], [ANKLE[i], TOE[i], .13, 0], [KNEE[i], TOE[i], .40, 1], [KNEE[i], TOE[i], .545, -1], [h, ANKLE[i], .44, 1], [KNEE[i], FRONT, .32, 1], [KNEE[i], BELLY, .30, 1], [KNEE[i], REAR, .56, 1], [KNEE[i], [L, R][i], .33, 1], [ANKLE[i], KNEE[1 - i], .15, 1]]; }),
  [KNEE[0], KNEE[1], .17, 1], [ANKLE[0], ANKLE[1], .14, 1], [WRIST[0], WRIST[1], .09, 1]];
const LIMITS = LINKS.filter(l => l[3]), chord = ([a, b], deg) => Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(deg * Math.PI / 180));
/* [ball, ball, metres]: the posture a body takes without weight, as NASA measured it: elbows and knees half bent, upper arms and thighs a little forwards */
const RELAXED = [0, 1].flatMap(i => [[[SR, SL][i], WRIST[i], chord(ARM, 110)], [[R, L][i], ANKLE[i], chord(LEG, 133)], [ELBOW[i], FRONT, .30], [KNEE[i], FRONT, .62]]);

/* v turned the shortest way that takes a to b; v turned by `a` around the axis s */
const turned = (v, a, b) => { const h = add(a, b), l = Math.hypot(...h); if (l < 1e-3) return v; const u = h.map(k => k / l), w = add(a.map(k => k * 2 * dot(a, v)), v, -1); return add(u.map(k => k * 2 * dot(u, w)), w, -1); };
const spun = (v, s, a) => { const c = Math.cos(a), n = Math.sin(a), x = cross(s, v), k = dot(s, v) * (1 - c); return [0, 1, 2].map(i => v[i] * c + x[i] * n + s[i] * k); };
const minus = v => v.map(k => -k), half = (a, b) => mix(a, b, .5);
/* a bone's way from rest to now, out of the bones of figure(), which lie in the world; back again */
const flip = M => { for (let k = 8; k < M.length; k += 12) for (let j = 0; j < 4; j++) M[k + j] = -M[k + j]; };
const put = (M, b, [x, y, z]) => [0, 1, 2].map(r => M[b * 12 + r * 4] * x + M[b * 12 + r * 4 + 1] * y + M[b * 12 + r * 4 + 2] * z + M[b * 12 + r * 4 + 3]);
/* the same undone: where on the bone a place is */
const seat = (M, b, p) => { const d = [0, 1, 2].map(r => p[r] - M[b * 12 + r * 4 + 3]); return [0, 1, 2].map(c => d[0] * M[b * 12 + c] + d[1] * M[b * 12 + 4 + c] + d[2] * M[b * 12 + 8 + c]); };

export class Fall {
  /* P: who; at: where they are drawn; pose: theirs, it belongs to the fall from now on. dir: [x, z] away from what hit them; blast: metres a second a frag throws them */
  constructor(P, at, pose, { dir = [0, 0], head: skull = false, blast = 0, seed = Math.random() } = {}) {
    const { v } = P, speed = Math.hypot(v.x, v.z), free = P.state === 'run' && P.grounded && !blast, low = smooth(.2, .8, P.low || 0), own = free ? speed > .8 ? [v.x / speed, v.z / speed] : dir : [0, 0], pace = speed > .8 ? Math.max(FALL.walk[1], Math.min(speed, 4.6)) : FALL.walk[0];
    this.pose = pose; this.age = 0; this.calm = 0; this.done = false; this.long = free && (own[0] || own[1]) ? lerp(skull ? FALL.head : FALL.time * (.88 + .24 * seed), FALL.low, low) : 0; this.way = own; this.pace = pace; this.lean = (seed - .5) * .5; this.soft = own[0] * Math.sin(P.body) - own[1] * Math.cos(P.body) < -.3 ? .2 : .38;   // backwards the knees give way less, or they would sit down on their heels
    this.weapon = P.weapon || 0;
    const g = this.ghost = Object.create(P); for (const [k, value] of Object.entries({ p: { ...at }, v: { x: own[0] * pace, y: 0, z: own[1] * pace }, weapon: this.weapon, other: P.other, arms: P.arms, side: P.side, lean: 0, low: P.low || 0, ads: P.ads || 0, yaw: P.yaw, body: P.body, pitch: P.pitch, time: 0, stride: P.stride, state: 'run', grounded: true, down: 0, dead: 0, daze: 0, kick: 0, reload: 0, swap: 0, cool: 0, spring: 0, dip: 0, quiet: 0, running: false, healing: null, nade: null, toss: null, melee: null, move: null, soon: null, dir: null, bare: !!P.bare, buf: { melee: 0 }, shots: 0, ammo: [9, 9, 9, 9] })) Object.defineProperty(g, k, { value, writable: true, enumerable: true });
    if (!pose.bones) figure(g, at, 0, pose); const M = pose.bones; flip(M);
    this.x = POINTS.map(([b, p]) => put(M, b, p)); this.x[BELLY] = half(this.x[BELLY], put(M, chest, POINTS[BELLY][1])); this.was = this.x.map(p => p.slice()); this.to = this.x.map(p => p.slice()); this.near = this.x.map(() => []); this.slopes = [];
    const kick = blast ? [dir[0] * blast, blast * .55, -dir[1] * blast] : [dir[0] * FALL.push, 0, -dir[1] * FALL.push]; this.v = this.x.map((p, i) => { const up = p[1] - at.y, k = blast ? .75 + .35 * up : clamp((up - .6) / .8, 0, 1); return [v.x + kick[0] * k, (v.y || 0) + kick[1], -v.z + kick[2] * k]; });
    if (blast) for (const [n, [parts, way]] of [[ELBOW, WRIST, HAND], [KNEE, ANKLE, TOE]].flatMap((q, leg) => [0, 1].map(i => [q.map(b => b[i]), leg ? -1 : 1])).entries()) { const any = k => { const q = Math.sin((seed + n + k * 7.3) * 127.1) * 43758.5; return q - Math.floor(q); }, k = blast * JOINT.whirl * way * (.3 + 1.4 * any(1)), side = blast * JOINT.whirl * (any(2) - .5); parts.forEach((b, j) => { const f = [.45, .9, 1.1][j], a = this.v[b]; a[0] += (dir[0] * k + dir[1] * side) * f; a[1] += blast * JOINT.whirl * .5 * any(3) * f; a[2] += (dir[0] * side - dir[1] * k) * f; }); }
    this.held = (pose.bare ?? 0) < .5; this.hand = HAND[Math.hypot(...add(this.x[HAND[0]], this.x[GRIP], -1)) <= Math.hypot(...add(this.x[HAND[1]], this.x[GRIP], -1)) ? 0 : 1];
    /* what is fixed to something: the magazine to the gun, a gun that is put away to the body, the capsules for the mirrors to their bones */
    const tie = (b, to) => ({ b, to, m: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]].map(p => seat(M, to, put(M, b, p))) }); this.ties = [...(this.held ? [] : [tie(gun, chest)]), tie(BONE.mag, gun), ...(pose.spare != null ? [0, 1].map(i => tie(BONE.spare + i, pose.spare === 1 ? pelvis : chest)) : [])];
    const on = [[pelvis, chest], [chest, chest], [chest, chest], [head, head], [head, head], [gun, gun], ...arm.map(b => [b + 1, b + 1]), ...arm.map(b => [b + 3, b + 3]), ...leg.map(b => [b + 1, b + 1]), ...leg.map(b => [b + 3, b + 3]), ...leg.map(b => [b + 4, b + 4])], s = p => [p[0], p[1], -p[2]]; this.rough = pose.rough.map((q, i) => [seat(M, on[i][0], s(q.a)), seat(M, on[i][1], s(q.b)), ...on[i]]);
    this.twist = {}; this.frames(M, 0, true); flip(M); pose.palm = pose.rod = pose.boxes = null; pose.drape = 0; this.at = { x: at.x, y: at.y, z: at.z };
    for (let i = 0; i < 12; i++) this.hold(false); this.was = this.x.map(p => p.slice());
  }
  /* is anybody still on their feet? */
  get steps() { return this.age < this.long; }

  /* on by dt seconds; the bones of the pose are then those of the body */
  step(dt) {
    const { pose, ghost: g } = this; dt = Math.min(dt, .1); if (this.done || dt <= 0) return;
    if (this.steps) {
      const k = clamp((this.age + dt) / this.long, 0, 1), s = this.pace * lerp(1, FALL.keeps, k), old = this.to; g.v.x = this.way[0] * s; g.v.z = this.way[1] * s; resolve(g.p, g.v, .3, 1.5); g.p.x += g.v.x * dt; g.p.z += g.v.z * dt; const ground = support(g.p.x, g.p.z, g.p.y, .16); if (g.p.y - ground > .32) this.long = this.age; else g.p.y = ground;
      if (Math.hypot(g.v.x, g.v.z) < s * .35) this.long = Math.min(this.long, this.age + .05);   // against a wall nobody goes on
      g.time += dt; g.low = Math.max(g.low, this.soft * k * k); g.ads = ease(g.ads, 0, 7, dt); g.pitch = ease(g.pitch, -.5, 5, dt); figure(g, g.p, dt, pose); const M = pose.bones; flip(M); this.to = POINTS.map(([b, p]) => put(M, b, p));
      /* what is above the hips hangs over more and more, the way they go */
      const hip = half(this.to[R], this.to[L]), up = [0, 1, 0], ahead = unit([this.way[0] + this.way[1] * this.lean, 0, -this.way[1] + this.way[0] * this.lean]), axis = cross(up, ahead), a = FALL.bow * k * k; this.to = this.to.map((p, i) => ['foot', 'knee', 'hip'].includes(POINTS[i][4]) ? p : add(hip, spun(add(p, hip, -1), axis, a))); this.go = this.to.map((p, i) => add(p, old[i], -1).map(d => d / dt)); this.from = old;
    } else if (this.from) { this.from = this.to; this.go = this.go.map(d => d.map(k => k * Math.exp(-dt * 6))); this.to = this.to.map((p, i) => add(p, this.go[i], dt)); }   // the legs give way while they still go on
    /* what is near enough to be touched */
    this.near = this.x.map((p, i) => hits(p[0], -p[2], p[1] - 1.2, 2.2, POINTS[i][2] + .3).filter(b => !b.step)); this.slopes = ramps();
    const n = Math.ceil(dt / FALL.step - 1e-6), h = dt / n; for (let i = 1; i <= n && !this.done; i++) this.move(h, i / n);
    const { x } = this, M = pose.bones; this.frames(M, dt); for (const t of this.ties) { const [o, a, b, c] = t.m.map(p => put(M, t.to, p)); for (let r = 0; r < 3; r++) { M[t.b * 12 + r * 4] = a[r] - o[r]; M[t.b * 12 + r * 4 + 1] = b[r] - o[r]; M[t.b * 12 + r * 4 + 2] = c[r] - o[r]; M[t.b * 12 + r * 4 + 3] = o[r]; } }
    const w = p => [p[0], p[1], -p[2]]; this.rough.forEach(([a, b, i, j], n) => { const q = pose.rough[n]; q.a = w(put(M, i, a)); q.b = w(put(M, j, b)); }); if (pose.caped && g.arms) cape(M, this.trunk, this.sleeve, this.v[NAPE], pose, dt, 1); flip(M); pose.palm = pose.rod = pose.boxes = null; pose.drape = 0;
    const mid = half(half(x[R], x[L]), x[NAPE]); this.at = { x: mid[0], y: mid[1] - .95, z: -mid[2] };   // where person() in scene.js looks for the belt
  }

  move(h, share) {
    this.age += h; const { x, v, was } = this, k = this.long ? clamp(this.age / this.long, 0, 1) : 1, loose = this.long ? smooth(this.long + LOOSE, this.long, this.age) : 0, lying = this.age - this.long, damp = Math.exp(-h * (this.steps ? .6 : lerp(.5, 5, smooth(.9, 2.2, lying))));
    if (this.long && !this.tipped && !this.steps) { this.tipped = true; const n = FALL.tip[0] * clamp(1 - this.pace / FALL.tip[1], 0, 1), low = Math.min(x[ANKLE[0]][1], x[ANKLE[1]][1]); for (let i = 0; i < BUTT; i++) { const up = Math.max(0, x[i][1] - low) * n; v[i][0] += this.way[0] * up; v[i][2] -= this.way[1] * up; } }
    if (this.held && k >= LETS && this.hand >= 0) { this.hand = -1; }
    if (loose < 1) this.joints(h, 1 - loose); let top = 0;
    for (let i = 0; i < N; i++) {
      const [, , , , whose] = POINTS[i], [from, to] = SPRING[whose]; let w = lerp(from, to, k) * loose; if (i >= BUTT) w = this.hand >= 0 ? lerp(16, 5, k) * loose : 0;
      const a = v[i]; if (w > .01) { const pull = Math.min(1, w * w * h), drag = Math.min(1, 1.7 * w * h); for (let j = 0; j < 3; j++) a[j] += (lerp(this.from[i][j], this.to[i][j], share) - x[i][j]) * pull + (this.go[i][j] - a[j]) * drag; } a[1] -= FALL.weight * h * (1 - (whose === 'foot' ? loose : 0));
      const l = Math.hypot(...a), most = l > 11 ? 11 / l : 1; top = Math.max(top, l * damp * most); for (let j = 0; j < 3; j++) { a[j] *= damp * most; was[i][j] = x[i][j]; x[i][j] += a[j] * h; }
    }
    for (let n = 0; n < 6; n++) this.hold(true); let fast = 0; for (let i = 0; i < N; i++) { for (let j = 0; j < 3; j++) v[i][j] = (x[i][j] - was[i][j]) / h; const l = Math.hypot(...v[i]), most = lerp(1, Math.min(1, (top + .5) / (l || 1)), 1 - loose); for (let j = 0; j < 3; j++) v[i][j] *= most;   /* an arm caught under the trunk is let out, not shot out */ if (i !== BUTT && i !== TIP && i !== GRIP || this.held) fast = Math.max(fast, Math.hypot(...v[i])); }
    this.calm = !this.steps && fast < .12 ? this.calm + h : 0; if (this.calm > FALL.still || lying > FALL.over) this.done = true;
  }
  /* a joint brakes before its limit instead of stopping there, and a loose one drifts back to where nothing pulls at it. share: how much of the body is loose by now */
  joints(h, share) {
    const { zone, brake, pull, drag } = JOINT; for (const [a, b, l, only] of LIMITS) this.tug(a, b, (d, rate) => { const deep = (zone - (d - l) * only) / zone; return deep <= 0 || rate * only >= 0 ? 0 : -rate * Math.min(1, deep * deep * brake * h) * share; });
    for (const [a, b, l] of RELAXED) this.tug(a, b, (d, rate) => ((l - d) * pull - rate * drag) * h * share);
  }
  /* changes how fast two balls go apart by what `by` makes of their distance and speed; the two together keep their momentum */
  tug(a, b, by) {
    const p = this.x[a], q = this.x[b], A = this.v[a], B = this.v[b], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], d = Math.hypot(dx, dy, dz) || 1e-6, wa = POINTS[a][3], wb = POINTS[b][3], k = by(d, ((B[0] - A[0]) * dx + (B[1] - A[1]) * dy + (B[2] - A[2]) * dz) / d) / d / (wa + wb); if (!k) return;
    A[0] -= dx * k * wa; A[1] -= dy * k * wa; A[2] -= dz * k * wa; B[0] += dx * k * wb; B[1] += dy * k * wb; B[2] += dz * k * wb;
  }
  /* the lengths, the joints that bend one way only, floor and walls */
  hold(solid) {
    const { x } = this; for (const [a, b, l, only] of LINKS) this.link(a, b, l, only); if (this.held && this.hand >= 0) this.link(this.hand, GRIP, .05, -1);
    const P = this.basis(R, L, BELLY, 1), C = this.basis(SR, SL, NAPE, 1); for (const i of [0, 1]) { this.hinge([R, L][i], KNEE[i], ANKLE[i], P.y, P.z, 1); this.hinge([SR, SL][i], ELBOW[i], WRIST[i], C.y, C.z, -1); }
    if (solid) for (let i = 0; i < N; i++) this.touch(i);
  }
  link(a, b, l, only) {
    const p = this.x[a], q = this.x[b], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], d = Math.hypot(dx, dy, dz) || 1e-6; if (only > 0 && d >= l || only < 0 && d <= l) return; const wa = POINTS[a][3], wb = POINTS[b][3], k = (d - l) / d / (wa + wb) * (only ? .5 : 1);
    p[0] += dx * k * wa; p[1] += dy * k * wa; p[2] += dz * k * wa; q[0] -= dx * k * wb; q[1] -= dy * k * wb; q[2] -= dz * k * wb;
  }
  /* pelvis and chest: across from left to right, along the back, forwards */
  basis(a, b, top) { const { x } = this, o = half(x[a], x[b]), y = unit(add(x[top], o, -1)), r = add(x[a], x[b], -1), X = unit(add(r, y, -dot(r, y))); return { o, x: X, y, z: cross(X, y) }; }
  /* a knee bends forwards (way 1), an elbow backwards (−1), against how thigh or arm come out of the trunk */
  hinge(a, m, b, y, z, way) {
    const { x } = this, d = unit(add(x[b], x[a], -1)), ref = turned(z, minus(y), d), e = add(x[m], half(x[a], x[b]), -1), out = Math.max(-JOINT.turn, dot(add(e, d, -dot(e, d)), ref) * way); if (out >= 0) return; for (let j = 0; j < 3; j++) { x[m][j] -= ref[j] * way * out * .4; x[a][j] += ref[j] * way * out * .1; x[b][j] += ref[j] * way * out * .3; }
  }
  /* a ball against floors, boxes and stairs; what presses on them is held by them */
  touch(i) {
    const p = this.x[i], q = this.was[i], r = POINTS[i][2]; let nx = 0, ny = 0, nz = 0, deep = 0; const out = (a, b, c, d) => { p[0] += a * d; p[1] += b * d; p[2] += c * d; if (d > deep) { deep = d; nx = a; ny = b; nz = c; } };
    for (const b of this.near[i]) {
      const X = p[0], Y = p[1], Z = -p[2], cx = clamp(X, b.x0, b.x1), cy = clamp(Y, b.y0, b.y1), cz = clamp(Z, b.z0, b.z1), dx = X - cx, dy = Y - cy, dz = Z - cz, d = Math.hypot(dx, dy, dz); if (d >= r) continue;
      if (d > 1e-6) { out(dx / d, dy / d, -dz / d, r - d); continue; }
      const s = [[b.y1 - Y, 0, 1, 0], [Y - b.y0, 0, -1, 0], [X - b.x0, -1, 0, 0], [b.x1 - X, 1, 0, 0], [Z - b.z0, 0, 0, 1], [b.z1 - Z, 0, 0, -1]].sort((a, c) => a[0] - c[0])[0]; out(s[1], s[2], s[3], s[0] + r);
    }
    let low = floor(p[0], -p[2]); for (const s of this.slopes) { const y = rampAt(s, p[0], -p[2]); if (y > low && y < p[1] + .45) low = y; } if (p[1] - r < low) out(0, 1, 0, low + r - p[1]);
    if (!deep) return; const d = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], n = d[0] * nx + d[1] * ny + d[2] * nz, t = [d[0] - n * nx, d[1] - n * ny, d[2] - n * nz], l = Math.hypot(...t) || 1e-9, k = Math.min(1, FALL.rub[POINTS[i][3] < 1 ? 0 : 1] * deep / l + .01); for (let j = 0; j < 3; j++) p[j] -= t[j] * k;
  }

  /* from the balls to the bones. first: remembers how every limb was turned around itself, so that nothing jumps at the moment of the hit */
  frames(M, dt, first = false) {
    const { x } = this, P = this.basis(R, L, BELLY), C = this.basis(SR, SL, NAPE), T = this.trunk = { ...C, o: add(C.o, C.y, CHEST - POINTS[SR][1][1]) };
    /* the frame of a bone from a to b; it hangs at another one (its axis `y0` and side `z0`) and is turned around itself by an angle that goes over to `goal` with the share k */
    const bone = (id, b, a, end, y0, z0, goal, k, rate = 9) => { const y = unit(add(end, a, -1)), z = turned(z0, y0, y), side = unit(add(z, y, -dot(z, y))), angle = v => { const q = add(v, y, -dot(v, y)); return Math.atan2(dot(cross(side, q), y), dot(side, q)); }; if (first) { const rest = id[0] === 'a' ? limb(+id[1])[+id[2]] : limb(+id[1], 1)[+id[2]], z = [0, 1, 2].map(r => dot([M[b * 12 + r * 4], M[b * 12 + r * 4 + 1], M[b * 12 + r * 4 + 2]], rest.z)); this.twist[id] = angle(z); } else if (goal) { let d = angle(goal) - this.twist[id]; d = Math.atan2(Math.sin(d), Math.cos(d)); this.twist[id] += d * k * (1 - Math.exp(-dt * rate)); } else this.twist[id] *= Math.exp(-dt * 2); return frame(a, y, spun(side, y, this.twist[id])); };
    const all = []; for (const i of [0, 1]) {
      const s = [SR, SL][i], h = [R, L][i], bent = (a, m, b) => { const d = unit(add(x[b], x[a], -1)), e = add(x[m], x[a], -1), out = add(e, d, -dot(e, d)), l = Math.hypot(...out); return [minus(out), smooth(.03, .12, l)]; }, [ga, ka] = bent(s, ELBOW[i], WRIST[i]), [gl, kl] = bent(h, KNEE[i], ANKLE[i]);
      const a0 = bone(`a${i}0`, arm[i] + 1, x[s], x[ELBOW[i]], minus(C.y), C.z, ga, ka), a1 = bone(`a${i}1`, arm[i] + 3, x[ELBOW[i]], x[WRIST[i]], a0.y, a0.z, ga, ka), a2 = bone(`a${i}2`, arm[i] + 4, x[WRIST[i]], x[HAND[i]], a1.y, a1.z, null, 0), l0 = bone(`l${i}0`, leg[i] + 1, x[h], x[KNEE[i]], minus(P.y), minus(P.z), gl, kl), l1 = bone(`l${i}1`, leg[i] + 3, x[KNEE[i]], x[ANKLE[i]], l0.y, l0.z, gl, kl), toe = unit(add(x[TOE[i]], x[ANKLE[i]], -1)), l2 = frame(x[ANKLE[i]], add(minus(l1.y), toe, dot(l1.y, toe)), toe); all.push([a0, a1, a2, l0, l1, l2]);
    }
    if (first) return; const top = unit(add(x[SKULL], x[NAPE], -1)), face = turned(C.z, C.y, top); this.sleeve = all[0][0].y;
    carry(M, pelvis, P, REST.pelvis); carry(M, chest, T, REST.chest); carry(M, head, { ...frame(add(x[NAPE], top, REST.head.o[1] - NECK), top, face) }, { ...REST.head, o: [0, REST.head.o[1], 0] }); between(M, BONE.spine, pelvis, chest, [0, 1.12, 0]); between(M, BONE.neck, chest, head, [0, NECK, 0]);
    if (this.held) { const z = unit(add(x[TIP], x[BUTT], -1)), y = add(mix(x[BUTT], x[TIP], .3), x[GRIP], -1), g = frame([0, 0, 0], y, z), f = { ...g }; f.z = unit(add(z, g.y, -dot(z, g.y))); f.x = cross(f.y, f.z); f.o = add(x[GRIP], f.y, .12); carry(M, gun, f, REST.gun); }
    all.forEach(([a0, a1, a2, l0, l1, l2], i) => {
      const b = arm[i], n = leg[i], [A, G] = [limb(i), limb(i, 1)]; carry(M, b + 1, a0, A[0]); carry(M, b + 3, a1, A[1]); carry(M, b + 4, a2, A[2]); between(M, b, chest, b + 1, A[0].o); between(M, b + 2, b + 1, b + 3, A[1].o); const open = !this.held || this.hand !== HAND[i]; for (const [q, on] of [[BONE.fist[i], !open], [BONE.palm[i], open]]) for (let c = 0; c < 12; c++) M[q * 12 + c] = on ? M[(b + 4) * 12 + c] : c % 4 === 3 ? a2.o[c >> 2] : 0;
      carry(M, n + 1, l0, G[0]); carry(M, n + 3, l1, G[1]); carry(M, n + 4, l2, G[2]); between(M, n, pelvis, n + 1, G[0].o); between(M, n + 2, n + 1, n + 3, G[1].o);
    });
    /* a long coat lies along the legs */
    const down = [all[0][3].y, all[1][3].y]; BONE.coat.forEach((b, i) => { if (!this.ghost.arms) { carry(M, b, P, REST.pelvis); return; } const rest = REST.coat[i], y = unit(i < 2 ? down[i] : add(down[0], down[1])); carry(M, b, frame(add(P.o, add(P.x.map(k => k * rest.o[0]), P.z, rest.o[2])), y, turned(P.z, minus(P.y), y)), rest); });
  }
}
