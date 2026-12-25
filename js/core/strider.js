/* The body of the walking crane, the boss of the Freight Yard: how it carries itself, not what it wants (that is core/boss.js) and not what it looks like (strider-look.js).
   The gait is that of notes/sketches/walker.html, number for number, and is to stay so: a foot stands still on the ground until the body has moved on, then it steps to where it will be
   needed, two opposite legs at a time, onto things too; the feet carry the body, which sinks at every step and leans on slopes. No clips, no dice, no clock: steps of 1/240 s.
     const s = new Strider({ x, z, yaw }, ground); s.step(h, want); s.p, s.yaw, s.legs, s.block, s.cab … ; s.events: feet that came down, emptied by whoever reads them
   ground(x, z, y): how high the floor, or the top of the thing that stands there, is; y is the highest it could step on. Something higher has to be told as what it is (or as NaN): then the
   foot looks for another place. Told as the floor under it, the foot would stand inside the thing.
   In its own frame a place is [right, up from the belly, ahead]; place(pose, at) gives it in the world. Legs: 0 left ahead, 1 right ahead, 2 left behind, 3 right behind. */
import { clamp, lerp, wrap } from './util.js';

export const SIZE = {
  long: 4.4, wide: 2, high: .72,   // the hull without what hangs on it
  belly: 2.55, crouched: 1.15, dead: .85,   // how high the belly is when it stands, when it is right down, when it lies there
  tall: 6.23, load: { long: 6, wide: 2.4, high: 2.6, y: 1.08 },   // the top of the container when it stands; the container, and where its floor is
  thigh: 2.2, shin: 2.6, foot: .5, ankle: .22, reach: 4.75, step: [2, 2.2], hip: [.98, .34, 1.35],   // where a foot belongs beside and ahead of the middle, and where its leg begins
  arm: 5.6, out: 1.1, block: .5, knuckle: [3.38, .88], jib: 2.5,   // metres from the middle to the tip of the arm; the block over the floor, and half of how big it is; where the arm bends, and how long it is from there on
  gun: [0, -.6, 2.6], barrel: 1.25, field: Math.PI / 3,   // where the gun turns, how long it is, how far to either side
  core: [[1.02, .34, 0], [-1.02, .34, 0], [0, .34, -2.24]],   // behind the plates: both sides and the back
};
const SIDE = [-1, 1, -1, 1], WAY = [1, 1, -1, -1], OTHERS = [[1, 2], [0, 3], [0, 3], [1, 2]], CLIMB = 1.4, FALL = 1.8, STRAIN = 4.45, FASTEST = 8;   // steps up and down it takes; metres from hip to foot at which the body has to wait for the foot
const SNAP = .82, HOP = .15, EARLY = .25;   // the snap turn: seconds, seconds of a hop, the share of it that goes into starting and stopping
const HANG = 60, DRAG = 5, LOOSE = 1.1;   // the block: how hard it is drawn under the tip, what slows it, metres it gets away at most
const near = (from, to, most) => from + clamp(to - from, -most, most), D3 = v => Math.round(v * 1000) / 1000;

/* the three directions of the hull in the world: right, up, ahead. nose up and right side up are positive */
export function frame({ yaw, pitch, roll }) {
  const s = Math.sin(yaw), c = Math.cos(yaw), p = Math.sin(pitch), q = Math.cos(pitch), r = Math.sin(roll), k = Math.cos(roll), F = [q * s, p, -q * c], u = [-p * s, q, p * c];
  return { R: [c * k + u[0] * r, u[1] * r, s * k + u[2] * r], U: [u[0] * k - c * r, u[1] * k, u[2] * k - s * r], F };
}
export function place(pose, [x, y, z], f = pose.axes || frame(pose)) { const { p } = pose, { R, U, F } = f; return { x: p.x + R[0] * x + U[0] * y + F[0] * z, y: p.y + R[1] * x + U[1] * y + F[1] * z, z: p.z + R[2] * x + U[2] * y + F[2] * z }; }
/* the arm in the frame of the hull: the tip [away from the middle, up] for how far it is let out */
export function boom(reel) { const [r, y] = SIZE.knuckle, a = lerp(1.32, .475, reel); return [r + Math.cos(a) * SIZE.jib, y + Math.sin(a) * SIZE.jib]; }
export function tip(pose, f) { const [r, y] = boom(pose.reel), a = pose.arm - pose.yaw; return place(pose, [Math.sin(a) * r, y, Math.cos(a) * r], f); }

/* everything that follows from where the hull and the feet are: hips, knees, the mouth of the gun */
function limbs(pose) {
  const f = pose.axes = frame(pose), { R, F } = f, [hx, hy, hz] = SIZE.hip, a = SIZE.thigh, b = SIZE.shin;
  for (let i = 0; i < 4; i++) {
    const l = pose.legs[i], s = SIDE[i], t = WAY[i], hip = place(pose, [s * hx, hy, t * hz], f), x = l.foot.x - hip.x, y = l.foot.y + SIZE.ankle - hip.y, z = l.foot.z - hip.z, d = Math.hypot(x, y, z) || 1e-6, D = clamp(d, .5, SIZE.reach), nx = x / d, ny = y / d, nz = z / d;
    const m = (a * a - b * b + D * D) / (2 * D), h = Math.sqrt(Math.max(0, a * a - m * m)); let ox = R[0] * s + F[0] * t * .7, oy = R[1] * s + F[1] * t * .7 + 1.5, oz = R[2] * s + F[2] * t * .7; const o = ox * nx + oy * ny + oz * nz; ox -= nx * o; oy -= ny * o; oz -= nz * o; const q = h / (Math.hypot(ox, oy, oz) || 1);
    l.hip = hip; l.knee = { x: hip.x + nx * m + ox * q, y: hip.y + ny * m + oy * q, z: hip.z + nz * m + oz * q };
  }
  const { cab } = pose, g = place(pose, SIZE.gun, f), c = Math.cos(cab.pitch) * SIZE.barrel; cab.muzzle = { x: g.x + Math.sin(cab.yaw) * c, y: g.y + Math.sin(cab.pitch) * SIZE.barrel, z: g.z - Math.cos(cab.yaw) * c }; return pose;
}

export class Strider {
  constructor({ x, z, yaw = 0 }, ground) {
    Object.assign(this, { ground, yaw, pitch: 0, roll: 0, arm: wrap(yaw + Math.PI), reel: 0, events: [], turn: null, base: 0, ahead: 0, aside: 0, vy: 0, lurch: 0, round: 0, snapped: null, held: 0, from: 0, by: 0 }); this.p = { x, y: 0, z }; this.cab = { yaw, pitch: 0, muzzle: null };
    const s = Math.sin(yaw), c = Math.cos(yaw), first = ground(x, z, CLIMB); this.base = Number.isFinite(first) ? first : 0;
    this.legs = SIDE.map((e, i) => { const u = e * SIZE.step[0], w = WAY[i] * SIZE.step[1], q = { x: x + c * u + s * w, z: z + s * u - c * w }, y = this.height(q.x, q.z) ?? this.base; return { foot: { x: q.x, y, z: q.z }, hip: null, knee: null, down: true, k: 1, a: null, b: null, up: y, frozen: false, went: false }; });
    this.base = this.legs.reduce((v, l) => v + l.foot.y / 4, 0); this.p.y = this.base + SIZE.belly; limbs(this); const t = tip(this); this.block = { x: t.x, y: t.y - .95, z: t.z }; this.swing = { x: 0, z: 0 }; this.was = t;
  }
  /* what a foot would stand on, or null: too high, too deep, nothing there */
  height(x, z) { const y = this.ground(x, z, this.base + CLIMB); return Number.isFinite(y) && y <= this.base + CLIMB + .01 && y >= this.base - FALL ? y : null; }
  /* the place for the foot: where it is needed, or as near to that as it can stand, or where it was */
  spot(l, o) {
    const { p } = this, y = this.height(o.x, o.z); if (y !== null) return { x: o.x, y, z: o.z }; const x = p.x - o.x, z = p.z - o.z, d = Math.hypot(x, z) || 1;
    for (const [i, j] of [[.4, 0], [.3, .6], [.3, -.6], [.8, 0], [.7, 1], [.7, -1], [1.3, 0], [0, 1], [0, -1]]) { const a = o.x + (x * i - z * j) / d, b = o.z + (z * i + x * j) / d, h = this.height(a, b); if (h !== null) return { x: a, y: h, z: b }; } return { ...l.a };
  }
  /* a hard hit: it staggers, as in the sketch */
  hit(k = 1) { this.lurch = Math.max(this.lurch, k); this.vy -= 2.6 * k; this.ahead *= 1 - .8 * k; this.aside *= 1 - .8 * k; }
  /* how far the worst of the feet on the ground is from its hip, if the hull stood there */
  strain(x, z, yaw) { const s = Math.sin(yaw), c = Math.cos(yaw), [hx, , hz] = SIZE.hip; let far = 0; for (let i = 0; i < 4; i++) { const { foot, down } = this.legs[i]; if (!down) continue; const u = SIDE[i] * hx, w = WAY[i] * hz; far = Math.max(far, Math.hypot(foot.x - x - c * u - s * w, foot.z - z - s * u + c * w, foot.y + SIZE.ankle - this.p.y - SIZE.hip[1])); } return far; }
  /* the heading in the snap turn at its share k: quickly up to speed, evenly, quickly to a stop. The feet hop to where the hull will be when they carry it */
  swung(k) { const q = EARLY, m = 1 / (1 - q); return wrap(this.from + this.by * (k < q ? m * k * k / (2 * q) : k > 1 - q ? 1 - m * (1 - k) ** 2 / (2 * q) : m * (k - q / 2))); }
  step(h, { vx = 0, vz = 0, yaw = null, crouch = 0, press = 0, snap = null, arm = null, armSpeed = 2, spin = 0, reel = 0, cab = null, cabPitch = 0, limp = null, dead = 0 } = {}) {
    const { p, legs } = this, hurt = i => !!limp?.[i], lame = legs.reduce((n, _, i) => n + hurt(i), 0), still = dead > .02 || press > .5; if (!snap) this.snapped = null; else if (this.turn === null && this.snapped !== snap.yaw && dead <= .02) { this.snapped = snap.yaw; this.turn = this.held = 0; this.from = this.yaw; this.by = wrap(snap.yaw - this.yaw); }
    /* the heading: slowly with the legs, or swung round at once */
    let rate = 0, top = Math.min(FASTEST, Math.hypot(vx, vz)) * (lame ? .62 ** lame : 1), e = 0; const was = this.yaw;
    if (this.turn !== null) {
      const k = Math.min(1, this.turn + h / SNAP), now = this.swung(k), far = this.strain(p.x, p.z, now); top = 0; if (far < STRAIN || far <= this.strain(p.x, p.z, was)) { this.turn = k; rate = wrap(now - was) / h; this.yaw = now; } else this.held += h; if (k === 1 || this.held > .4) this.turn = null;   // a foot that finds no place holds it up; not for ever
    } else if (!still) {
      const to = yaw ?? (top > .01 ? Math.atan2(vx, -vz) : null); if (to !== null) { e = wrap(to - was); let r = clamp(e * 1.2, -.42, .42) * Math.min(1.7, .6 + Math.max(top, yaw === null ? 0 : 1.4) * .3); if (lame) { const side = r > 0 ? [1, 3] : [0, 2]; r *= side.some(hurt) ? .45 : .8; } const next = wrap(was + r * h); if (this.strain(p.x, p.z, next) < STRAIN || this.strain(p.x, p.z, next) <= this.strain(p.x, p.z, was)) this.yaw = next; }
    }
    /* the body moves on, but never leaves a foot behind */
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), l0 = Math.hypot(vx, vz) || 1, gx = vx / l0 * top, gz = vz / l0 * top, go = still || this.turn !== null ? 0 : 1, ahead = go * (yaw === null ? top * Math.max(.12, Math.cos(e) ** 3) : gx * s - gz * c), aside = go * (yaw === null ? 0 : gx * c + gz * s), k2 = Math.min(1, h * (still || this.turn !== null ? 6 : 2.2));
    this.ahead += (ahead - this.ahead) * k2; this.aside += (aside - this.aside) * k2; let mx = s * this.ahead + c * this.aside, mz = -c * this.ahead + s * this.aside; const pace = Math.hypot(mx, mz);
    { const old = this.strain(p.x, p.z, this.yaw), bad = (x, z) => { const q = this.strain(x, z, this.yaw); return q > STRAIN && q > old; }; if (pace > 1e-4 && bad(p.x + mx * h, p.z + mz * h)) { if (!bad(p.x + mx * h, p.z)) mz = 0; else if (!bad(p.x, p.z + mz * h)) mx = 0; else mx = mz = 0; } } p.x += mx * h; p.z += mz * h; this.v = { x: mx, z: mz };
    /* the feet, two opposite ones at a time */
    const hop = this.turn !== null, T = hop ? HOP : Math.max(.2, .52 - .06 * pace), lead = T * .9;
    const goal = i => { const l = legs[i], a = hop ? this.swung(Math.min(1, this.turn + HOP * (l.down ? 1.5 : 1.5 - l.k) / SNAP)) : this.yaw, s = Math.sin(a), c = Math.cos(a), u = SIDE[i] * SIZE.step[0], w = WAY[i] * SIZE.step[1]; return { x: p.x + c * u + s * w + mx * lead, z: p.z + s * u - c * w + mz * lead }; }, late = i => { const { foot } = legs[i], o = goal(i); return Math.hypot(foot.x - o.x, foot.z - o.z) > (hurt(i) ? .72 : hop ? .35 : .5); };
    for (let i = 0; i < 4; i++) {
      const l = legs[i], bad = hurt(i), time = bad && !hop ? T * 1.55 : T;
      if (l.down) {
        if (still && !hop || OTHERS[i].some(n => !legs[n].down) || !late(i) || l.went && OTHERS[i].some(late)) continue;   // they take turns: when both pairs are late, the one that has waited goes
        l.down = false; l.k = 0; l.a = l.foot; l.b = this.spot(l, goal(i)); l.up = l.b.y; l.frozen = false; l.foot = { ...l.foot }; l.went = true; for (const n of OTHERS[i]) legs[n].went = false; continue;
      }
      const k = l.k = Math.min(1, l.k + h / time); if (k < .6) { const q = this.spot(l, goal(i)); l.b = { x: l.b.x + (q.x - l.b.x) * .25, y: q.y, z: l.b.z + (q.z - l.b.z) * .25 }; } else if (!l.frozen) { l.frozen = true; l.b = this.spot(l, l.b); } l.up += (l.b.y - l.up) * .25;
      if (k === 1) { l.foot = l.b; l.down = true; const force = bad ? .4 : hop ? 1.4 : Math.min(1.5, .85 + pace * .1); this.vy -= .55 * (bad ? .7 : 1); this.events.push({ name: 'stomp', x: l.foot.x, y: l.foot.y, z: l.foot.z, force }); continue; }
      const q = k * k * (3 - 2 * k), { a: A, b: B } = l; l.foot.x = lerp(A.x, B.x, q); l.foot.z = lerp(A.z, B.z, q); l.foot.y = lerp(A.y, l.up, q) + Math.sin(Math.PI * k ** .8) * ((bad ? .07 : hop ? .45 : .65) + Math.abs(l.up - A.y) * .5);
    }
    /* the hull is carried by the feet: it follows their height, sinks at every step, leans on slopes and towards a broken leg, most of all when the others are in the air */
    const y = legs.map((l, i) => (l.down ? l.foot.y : lerp(l.a.y, l.b.y, l.k)) - (hurt(i) ? .3 + (OTHERS[i].every(n => legs[n].down) ? 0 : .22) : 0)), mean = (y[0] + y[1] + y[2] + y[3]) / 4; this.base = legs.reduce((v, l) => v + (l.down ? l.foot.y : lerp(l.a.y, l.b.y, l.k)) / 4, 0);
    const high = lerp(Math.max(SIZE.crouched, lerp(SIZE.belly, SIZE.crouched, clamp(crouch, 0, 1)) - .45 * clamp(press, 0, 1) * (hop ? .5 : 1)), SIZE.dead, clamp(dead, 0, 1)); this.vy += ((mean + high - p.y) * 38 - this.vy * 8) * h; { let most = Infinity; for (let i = 0; i < 4; i++) { const { foot, hip, down } = legs[i]; if (down) most = Math.min(most, foot.y + SIZE.ankle - (hip.y - p.y) + Math.sqrt(Math.max(1, (STRAIN + .15) ** 2 - (foot.x - hip.x) ** 2 - (foot.z - hip.z) ** 2))); } p.y = Math.min(most, Math.max(this.base + .6, p.y + this.vy * h)); }   // no higher than its legs reach
    this.lurch *= Math.exp(-3.2 * h);
    const air = legs.findIndex(l => !l.down), wide = SIZE.step[0] * 2, long = SIZE.step[1] * 2, k7 = Math.min(1, h * 7), nose = (y[0] + y[1] - y[2] - y[3]) / (2 * long) * .8 - this.lurch * .22 + .07 * dead, lean = (y[1] + y[3] - y[0] - y[2]) / (2 * wide) * .8 + (air < 0 ? 0 : SIDE[air] * -.03 * Math.sin(Math.PI * legs[air].k)) - (hop ? clamp(rate * .02, -.09, .09) : 0) + .13 * dead;
    this.pitch += (clamp(nose, -.5, .5) - this.pitch) * k7; this.roll += (clamp(lean, -.5, .5) - this.roll) * k7;
    /* the arm turns by itself: to a heading the short way, or round and round (spin, rad/s); without a wish it lies over the back */
    { const d = wrap((arm ?? this.yaw + Math.PI) - this.arm), most = arm === null ? 1.2 : Math.abs(armSpeed), want = dead > .02 ? 0 : spin || clamp(d * 5, -most, most); this.round = near(this.round, want, 9 * h); this.arm = wrap(this.arm + this.round * h); this.reel = near(this.reel, clamp(dead > .02 ? .75 : reel, 0, 1), 1.1 * h); }
    /* the gun: it follows quickly, but only what is before it */
    { const { cab: g } = this, d = clamp(wrap((cab ?? this.yaw) - this.yaw), -SIZE.field, SIZE.field), now = clamp(wrap(g.yaw - this.yaw), -SIZE.field, SIZE.field); g.yaw = wrap(this.yaw + (dead > .02 ? now : near(now, d, 2.6 * h))); g.pitch = near(g.pitch, dead > .02 ? -.3 : clamp(cabPitch, -.6, .7), 1.6 * h); }
    limbs(this);
    /* the block hangs under the tip and comes after it */
    { const t = tip(this), { block: b, swing: v, was: o } = this, ux = (t.x - o.x) / h, uz = (t.z - o.z) / h; this.was = t; v.x += ((t.x - b.x) * HANG - (v.x - ux * .6) * DRAG) * h; v.z += ((t.z - b.z) * HANG - (v.z - uz * .6) * DRAG) * h; b.x += v.x * h; b.z += v.z * h; const x = b.x - t.x, z = b.z - t.z, d = Math.hypot(x, z); if (d > LOOSE) { const q = LOOSE / d; b.x = t.x + x * q; b.z = t.z + z * q; const out = ((v.x - ux) * x + (v.z - uz) * z) / (d * d); if (out > 0) { v.x -= x * out; v.z -= z * out; } }
      const r = Math.min(1, d / LOOSE), want = lerp(t.y - .95, this.base + SIZE.out, this.reel * this.reel * (3 - 2 * this.reel)) + r * r * .14; b.y = near(b.y, dead > .3 ? this.base + SIZE.block : Math.max(want, this.base + SIZE.block), 6 * h); }
  }
  /* for the other machine and for the picture: 26 plain numbers */
  pack() {
    const { p, yaw, pitch, roll, legs, arm, reel, block: b, cab } = this; return [p.x, p.y, p.z, yaw, pitch, roll, ...legs.flatMap(({ foot: f }) => [f.x, f.y, f.z]), legs.reduce((n, l, i) => n | l.down << i, 0), arm, reel, b.x, b.y, b.z, cab.yaw, cab.pitch].map(D3);
  }
}
const COUNT = 26, TURN = Math.PI + .001;
/* a pose out of what came over the line, or null: it was made elsewhere, so nothing of it is believed */
export function unpackStrider(q) {
  if (!Array.isArray(q) || q.length !== COUNT || !q.every(v => typeof v === 'number' && Number.isFinite(v))) return null; const [x, y, z, yaw, pitch, roll] = q, [down, arm, reel, bx, by, bz, gun, tilt] = q.slice(18), far = (a, b, c, d) => Math.hypot(a - x, b - y, c - z) > d;
  if (Math.abs(x) > 500 || Math.abs(z) > 500 || y < -20 || y > 40 || [yaw, arm, gun].some(v => Math.abs(v) > TURN) || Math.abs(pitch) > .8 || Math.abs(roll) > .8 || Math.abs(tilt) > 1 || reel < 0 || reel > 1 || !Number.isInteger(down) || down < 0 || down > 15 || far(bx, by, bz, 11)) return null;
  const legs = [0, 1, 2, 3].map(i => ({ foot: { x: q[6 + i * 3], y: q[7 + i * 3], z: q[8 + i * 3] }, hip: null, knee: null, down: !!(down >> i & 1) })); if (legs.some(({ foot: f }) => far(f.x, f.y, f.z, 9))) return null;
  return limbs({ p: { x, y, z }, yaw, pitch, roll, legs, arm, reel, block: { x: bx, y: by, z: bz }, cab: { yaw: gun, pitch: tilt, muzzle: null } });
}
/* between two poses; angles go the short way round */
export function mixStrider(a, b, k) {
  const v = (p, q) => lerp(p, q, k), at = (p, q) => ({ x: v(p.x, q.x), y: v(p.y, q.y), z: v(p.z, q.z) }), turn = (p, q) => wrap(p + wrap(q - p) * k), late = k >= .5 ? b : a;
  return limbs({ p: at(a.p, b.p), yaw: turn(a.yaw, b.yaw), pitch: v(a.pitch, b.pitch), roll: v(a.roll, b.roll), legs: a.legs.map((l, i) => ({ foot: at(l.foot, b.legs[i].foot), hip: null, knee: null, down: late.legs[i].down })), arm: turn(a.arm, b.arm), reel: v(a.reel, b.reel), block: at(a.block, b.block), cab: { yaw: turn(a.cab.yaw, b.cab.yaw), pitch: v(a.cab.pitch, b.cab.pitch), muzzle: null } });
}
