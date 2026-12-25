/* The walking crane of the Freight Yard: what it wants (notes/yard.md). How it carries itself is core/strider.js. The page of the host runs it, the other one
   shows it out of pack(); whether somebody is hit by the block, a leg or the hull is decided on the page of whoever is hit (blow()).
     phase 1  no shot goes through its plates. Ballast that falls on it breaks a leg
           2  it tears out the power; with the crane on again, a second one breaks the next leg
           3  the plates hang open: at its sides and behind it shots hurt
     act: walk, and one heavy thing at a time, each told by movement and sound before it comes:
       reel → sweep   the arm comes out, then the block goes round at the height of a chest: crouch, jump, or stand close to it. Something tall stops it
       press → snap   somebody was behind it for a while: it swings round, its legs hit whoever is close, but not under the belly
       sink → slam    somebody was under the belly for a while; afterwards its vents stand open for a moment
       howl → charge → stuck   a gallop straight ahead; at a wall it gets stuck
       hurt, rip      ballast has hit it; it tears out the power
       enter, take    it comes out of the shed and takes the container; dying */
import { Machine } from './machines.js';
import { Strider, unpackStrider, mixStrider, SIZE } from './strider.js';
import { support, clear } from './world.js';
import { FREIGHT_YARD as Y } from './freight.js';
import { clamp, wrap } from './util.js';

export const BOSS = 30, ACTS = ['walk', 'reel', 'sweep', 'press', 'snap', 'sink', 'slam', 'howl', 'charge', 'stuck', 'hurt', 'rip', 'enter', 'take', 'dying'];
export const TIME = { reel: .95, sweep: 1.95, press: .6, snap: .9, sink: .8, slam: 2.7, howl: .95, charge: 3.4, stuck: 2.8, hurt: 3, rip: 1.6, take: 9, dying: 3.4 };   // seconds
const HP = 1100, PACE = [0, 3.1, 3.7, 6], SPIN = 4.3, GUN = { shots: 7, every: .1, rest: [0, 2.3, 1.9, 1.5], aim: .55, far: 46 }, REST = [0, 1.5, 1.2, .8], AGAIN = { sweep: 6.5, snap: 8, charge: 13, turn: 4.5 }, ASTRAY = .7;   // by phase; seconds
const BEHIND = 3, UNDER = 1.9, NEAR = 5.2, FAR = 9, CRUSHED = 3.4;   // seconds behind it, under it, until it does something; metres it wants to be from whom it hunts; ballast hits it that near
const BLOW = { sweep: 48, snap: 42, slam: 70, charge: 66 };
export const SHED = { x0: 12.8, x1: 20.2, v: 66 };
const AREA = { x0: -21, x1: 21, v0: 23, v1: 65 }, CELL = 1, ROOM = 2.25, START = { x: 16.5, z: -70 }, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), head = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);
const inShed = (x, z) => x > SHED.x0 && x < SHED.x1 && z < -65, inYard = p => p.x > -22 && p.x < 22 && p.z < -22 && p.z > -66.5;
/* what its feet find: the real top of whatever stands there; nothing outside the walls. The .06: floors meet in a seam, and a point on it is on neither */
export const footing = (x, z) => inShed(x, z) ? 0 : x < AREA.x0 || x > AREA.x1 || -z < AREA.v0 || -z > AREA.v1 ? NaN : support(x, z, 6.5, .06);

/* where its middle may be: squares of the yard that are far enough from everything it cannot step over */
class Ground {
  constructor() {
    const w = this.w = (AREA.x1 - AREA.x0) * 2 + 1, h = (AREA.v1 - AREA.v0) * 2 + 1, tall = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) tall[j * w + i] = +(support(AREA.x0 + i / 2, -(AREA.v0 + j / 2), 6.5, .2) > 1.45); this.tall = tall; const n = this.n = AREA.x1 - AREA.x0, m = this.m = AREA.v1 - AREA.v0, free = this.free = new Uint8Array(n * m), R = Math.ceil(ROOM * 2);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { let ok = i >= 2 && j >= 2 && i < n - 2 && j < m - 2; for (let b = -R; ok && b <= R; b++) for (let a = -R; a <= R; a++) { if (Math.hypot(a, b) / 2 > ROOM) continue; const x = i * 2 + 1 + a, y = j * 2 + 1 + b; if (x >= 0 && y >= 0 && x < w && y < h && tall[y * w + x]) { ok = false; break; } } free[j * n + i] = +ok; }
  }
  cell(x, z) { const i = Math.floor((x - AREA.x0) / CELL), j = Math.floor((-z - AREA.v0) / CELL); return i < 0 || j < 0 || i >= this.n || j >= this.m ? -1 : j * this.n + i; }
  mid(c) { return { x: AREA.x0 + c % this.n + .5, z: -(AREA.v0 + Math.floor(c / this.n) + .5) }; }
  at(x, z) { const c = this.cell(x, z); return c >= 0 && !!this.free[c]; }
  high(x, z) { const i = Math.round((x - AREA.x0) * 2), j = Math.round((-z - AREA.v0) * 2); return i < 0 || j < 0 || i >= this.w || j * this.w + i >= this.tall.length || !!this.tall[j * this.w + i]; }
  line(a, b) { const d = flat(a, b), n = Math.ceil(d / .5); for (let i = 1; i <= n; i++) if (!this.at(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; }
  nearest(p, field = null) { let best = -1, far = Infinity; for (let c = 0; c < this.free.length; c++) if (this.free[c] && (!field || field[c] >= 0)) { const d = flat(this.mid(c), p); if (d < far) { far = d; best = c; } } return best; }
  field(p) { const { n, m, free } = this, f = new Int16Array(n * m).fill(-1), from = this.at(p.x, p.z) ? this.cell(p.x, p.z) : this.nearest(p); if (from < 0) return f; const q = [from]; f[from] = 0; for (let k = 0; k < q.length; k++) { const c = q[k], i = c % n; for (const [d, ok] of [[1, i < n - 1], [-1, i > 0], [n, c + n < n * m], [-n, c >= n]]) if (ok && free[c + d] && f[c + d] < 0) { f[c + d] = f[c] + 1; q.push(c + d); } } return f; }
  /* off the squares, beside a wall: the one close by from which it is not far any more, not the nearest, which may lie behind it */
  rejoin(f, p) { let best = -1, least = Infinity; for (let c = 0; c < f.length; c++) if (f[c] >= 0) { const d = flat(this.mid(c), p); if (d < 2.4 && d * 1.2 + f[c] < least) { least = d * 1.2 + f[c]; best = c; } } return best < 0 ? this.nearest(p, f) : best; }
  ahead(f, p, k = 4) { let c = this.at(p.x, p.z) ? this.cell(p.x, p.z) : -1; if (c < 0 || f[c] < 0) c = this.rejoin(f, p); if (c < 0) return null; for (let i = 0; i < k; i++) { let b = c; for (const d of [1, -1, this.n, -this.n, this.n + 1, this.n - 1, 1 - this.n, -1 - this.n]) if (f[c + d] >= 0 && f[c + d] < f[b]) b = c + d; if (b === c) break; c = b; } return this.mid(c); }
}

export class Boss extends Machine {
  boss = true; id = BOSS; from = { id: BOSS }; hp = HP; most = HP; phase = 1; act = 'walk'; t = 0; load = true; broken = [false, false, false, false]; shape = { r: 1.7, from: -.15, to: 1, mid: .4 }; height = 2;
  rest = 2; hunted = 0; near = NEAR; since = { sweep: 0, snap: 0, charge: 5 }; under = 0; gun = { left: 0, wait: 2 }; think = 0; prey = null; sore = null;
  constructor(phase = 0, show = false) {
    super(); this.gunner = this.gun; delete this.gun; this.phase = Math.max(1, phase); if (this.phase > 1) this.broken[3] = true; if (this.phase > 2) this.broken[0] = true; if (show) return; const fresh = phase === 0, { x, v } = Y.slots[0];
    this.body = new Strider(fresh ? { ...START, yaw: Math.PI } : { x, z: -v, yaw: -Math.PI / 2 }, footing); this.pose = this.body; this.p = this.body.p; this.yaw = this.body.yaw; if (fresh) { this.act = 'enter'; this.load = false; }
  }
  get middle() { const { p } = this.pose; return { x: p.x, y: p.y + .4, z: p.z }; }
  get peace() { return this.act === 'enter' || this.act === 'take' || this.act === 'dying'; }
  get vents() { return this.act === 'slam' && this.t > .3 || this.act === 'stuck'; }
  /* is a shot from there lost on the plates? */
  dudFor(q) { return this.peace || !this.vents && (this.phase < 3 || Math.abs(wrap(head(this.p, q.p) - this.pose.yaw)) < .85); }
  struck({ n, by, blast, baton }) { if (this.dead > 0 || this.peace) return; this.sore = by; this.soreFor = 5; if (this.dudFor(by) && !blast) return; if (blast && this.phase < 3 && !this.vents) return; this.hp -= n * (baton ? .5 : blast ? .8 : 1); if (this.phase < 3) this.hp = Math.max(this.hp, HP * .55); else if (this.hp <= 0) this.enter('dying'); }
  enter(act) { this.act = act; this.t = 0; this.done = false; this.cue = true; }
  /* ballast came down there. true: it has hit it */
  crush(at) { if (this.peace || this.dead > 0 || flat(at, this.p) > CRUSHED) return false; const { body } = this, legs = body.legs.map((l, i) => [this.broken[i] ? 99 : flat(l.foot, at), i]).sort((a, b) => a[0] - b[0]); body.hit(1.6); if (this.phase < 3) { this.broken[legs[0][1]] = true; this.phase++; this.enter('hurt'); } else { this.hp -= 380; this.enter(this.hp <= 0 ? 'dying' : 'hurt'); } return true; }
  /* w: { preys, ground: a word that changes when a container has moved, hold: the crane has the container ready, noise(name, at, loud, reach), fire(boss, from, to), take(): lower it, rip(): the power is gone, beaten(this) } */
  step(h, k, w) {
    if (this.dead > 0) return; const { body, p } = this, up = w.preys.filter(q => q.down <= 0 && !q.away?.()), T = TIME[this.act]; this.t += h; if (this.key !== w.ground) { this.key = w.ground; this.ground = new Ground(); this.think = 0; } for (const a in this.since) this.since[a] += h; this.rest -= h; this.hunted += h; if ((this.soreFor -= h) <= 0) this.sore = null;
    const want = { limp: this.broken, yaw: null }, cue = this.cue; this.cue = false; const turn = this[this.act === 'enter' ? 'arrive' : this.act](h, k, w, want, up, T, cue); body.step(h, want); body.events.length = 0; this.yaw = body.yaw; if (turn) this.enter(turn);
  }
  /* ---- before the fight ---- */
  toward(q, want, pace, near = .5) { const { p } = this, d = flat(p, q); if (d < near) return true; const v = Math.min(pace, .8 + d * 1.2), a = head(p, q); want.vx = Math.sin(a) * v; want.vz = -Math.cos(a) * v; return false; }
  take(h, k, w, want, up, T, cue) { want.yaw = -Math.PI / 2; if (cue) { w.take(); w.noise('hydraulic', this.p, 1.6, 40); } if (w.given) { this.load = true; this.body.hit(1); w.noise('crane-land', this.p, 1.5, 40); w.ready(); this.rest = 1.5; return 'walk'; } if (this.t > T) { this.load = true; w.ready(); return 'walk'; } }
  /* ---- on its feet: it hunts one of them, the gun fires at whoever is before it ---- */
  walk(h, k, w, want, up) {
    const { p, body, phase } = this, here = up.filter(q => inYard(q.p)); this.think -= h; if (!up.length) { this.prey = null; return; }
    if (!up.includes(this.prey) || this.hunted > this.stay || this.sore && this.sore !== this.prey && this.hunted > 4 && up.includes(this.sore) || here.length && !here.includes(this.prey)) { const from = here.length ? here : up, others = from.filter(q => q !== this.prey); this.prey = from.includes(this.sore) && this.sore !== this.prey ? this.sore : others.length ? others.sort((a, b) => flat(a.p, p) - flat(b.p, p))[0] : from[0]; this.hunted = 0; this.stay = 8 + w.rand() * 4; this.near = w.rand() < .6 ? NEAR : FAR; this.think = 0; }
    const q = this.prey, far = flat(q.p, p), off = wrap(head(p, q.p) - body.yaw); if (this.think <= 0) { this.think = .35; this.path = this.ground.field(q.p); } this.shoot(h, k, w, want, q);
    const inside = up.find(o => flat(o.p, p) < 1.75 && o.p.y < 1.6); this.under = inside ? this.under + h : Math.max(0, this.under - h * 2); const back = here.find(o => flat(o.p, p) < 11 && flat(o.p, p) > 1.7 && Math.abs(wrap(head(p, o.p) - body.yaw)) > 1.35); this.behind = back ? (this.behind || 0) + h : Math.max(0, (this.behind || 0) - h);
    if (this.rest <= 0) {
      if (this.under > UNDER) { this.under = 0; return 'sink'; } if (back && this.behind > BEHIND && this.since.snap > AGAIN.snap) { this.behind = 0; this.to = head(p, back.p); return 'press'; }
      if (this.since.sweep > AGAIN.sweep && here.some(o => { const d = flat(o.p, p); return d > 4 && d < 7 && o.p.y < 2; })) { this.way = w.rand() < .5 ? -1 : 1; return 'reel'; }
      if (phase < 3 && this.since.charge > AGAIN.charge && far > 9 && far < 27 && Math.abs(off) < .4 && q.p.y < 2 && here.includes(q) && this.ground.line(p, { x: p.x + (q.p.x - p.x) * .7, z: p.z + (q.p.z - p.z) * .7 })) return 'howl';
    }
    const see = far < this.near + 1 && clear({ x: p.x, y: 2.6, z: p.z }, { x: q.p.x, y: q.p.y + 1.4, z: q.p.z }); if (far < this.near && see) { this.circle(want, q, far); return; } const to = this.ground.ahead(this.path, p); if (to && flat(to, p) > .4) {
      /* its way lies behind it: on its legs it would take ten seconds to turn, on a lame one it hardly walks meanwhile. So it swings round, told like every time */
      const way = head(p, to); this.astray = Math.abs(wrap(way - body.yaw)) > 1.4 ? (this.astray || 0) + h : 0; if (this.astray > ASTRAY && this.rest <= 0 && this.since.snap > AGAIN.turn) { this.astray = 0; this.to = way; return 'press'; }
      this.toward(to, want, PACE[phase], 0);
    } else if (Math.abs(off) > .6) want.yaw = head(p, q.p);
  }
  /* near enough: it goes round whoever it hunts, looking at him, and turns back where there is no room */
  circle(want, q, far) {
    const { p } = this, a = head(p, q.p), push = far < this.near * .6 ? -.5 : .15, go = side => { const b = a + side * Math.PI / 2, v = PACE[this.phase] * .62; return [Math.sin(b) * v + Math.sin(a) * push, -Math.cos(b) * v - Math.cos(a) * push]; }, room = ([x, z]) => this.ground.at(p.x + x * .8, p.z + z * .8); this.side ??= 1; let v = go(this.side); if (!room(v)) { v = go(-this.side); if (room(v)) this.side = -this.side; else v = [0, 0]; } [want.vx, want.vz] = v; want.yaw = a;
  }
  shoot(h, k, w, want, q) {
    const g = this.gunner, { cab } = this.pose, a = head(this.p, q.p), m = cab.muzzle, d = flat(q.p, this.p), free = Math.abs(wrap(a - this.pose.yaw)) < SIZE.field + .05 && d > 2.2 && d < GUN.far && m && clear(m, { x: q.p.x, y: q.p.y + q.tall * .7, z: q.p.z }); want.cab = m ? head(m, q.p) : a; if (Math.abs(wrap(want.cab - a)) > 1) want.cab = a; want.cabPitch = Math.atan2(q.p.y + 1 - (m?.y ?? 2), d);
    g.wait -= h; if (g.left) { if (g.wait <= 0) { g.left--; g.wait = g.left ? GUN.every : GUN.rest[this.phase]; if (Math.abs(wrap(want.cab - cab.yaw)) < .5) w.fire(this, m, q, k); } } else if (g.wait <= 0 && free) { if (!g.aim) w.noise('servo', this.p, 1, 26); if ((g.aim = (g.aim || 0) + h) > GUN.aim) { g.aim = 0; g.left = GUN.shots; g.wait = 0; } } else g.aim = 0;
  }
  over(name = null) { if (name) this.since[name] = 0; this.rest = REST[this.phase]; return 'walk'; }
  /* ---- the heavy things ---- */
  reel(h, k, w, want, up, T, cue) { if (cue) w.noise('hydraulic', this.p, 1.3, 30, .8); want.arm = this.pose.yaw + this.way * -.9; want.armSpeed = 2.5; want.reel = 1; if (this.t > T) return 'sweep'; }
  sweep(h, k, w, want, up, T, cue) { if (cue) w.noise('sweep', this.p, 1.6, 34); want.spin = SPIN * this.way; want.reel = 1; const { x, z } = this.pose.block; if (this.t > .25 && this.ground.high(x, z)) { w.noise('crash', { x, y: 1.5, z }, 1.4, 34); this.body.hit(.7); return this.over('sweep'); } if (this.t > T) return this.over('sweep'); }
  press(h, k, w, want, up, T, cue) { if (cue) w.noise('hydraulic', this.p, 1.7, 40); want.press = 1; const q = up.filter(o => inYard(o.p)).sort((a, b) => Math.abs(wrap(this.to - head(this.p, a.p))) - Math.abs(wrap(this.to - head(this.p, b.p))))[0]; if (q && this.t < T * .7) this.to = head(this.p, q.p); if (this.t > T) return 'snap'; }
  snap(h, k, w, want, up, T, cue) { if (cue) { w.noise('sweep', this.p, 1.3, 30, .8); w.noise('slam', this.p, .8, 30); } want.press = 1; want.snap = { yaw: this.to }; if (this.t > T) return this.over('snap'); }
  sink(h, k, w, want, up, T, cue) { if (cue) w.noise('hydraulic', this.p, 1.7, 30, 1.25); want.yaw = this.pose.yaw; want.crouch = this.t / T * .22; if (this.t > T) return 'slam'; }
  slam(h, k, w, want, up, T) { const down = this.t < T - .5; want.press = down ? 1 : 0; want.crouch = down ? 1 : 0; if (this.t < .5) this.body.vy -= 40 * h; if (this.t > .2 && !this.done) { this.done = true; w.noise('slam', this.p, 1.8, 40); w.quake(this.p, 1.1); } if (this.t > T) return this.over(); }
  howl(h, k, w, want, up, T, cue) { if (cue) w.noise('rev', this.p, 1.8, 45, .7); const q = this.prey; want.crouch = .25; if (q && this.t < T * .75) this.to = head(this.p, q.p); want.yaw = this.to ?? this.pose.yaw; if (this.t > T) { this.course = this.pose.yaw + clamp(wrap(want.yaw - this.pose.yaw), -.35, .35); return 'charge'; } }
  charge(h, k, w, want, up, T) { const s = Math.sin(this.course), c = -Math.cos(this.course), { p } = this; want.vx = s * 8; want.vz = c * 8; want.crouch = .15; if (!this.ground.at(p.x + s * 1.1, p.z + c * 1.1) && this.t > .3) { const fast = Math.hypot(this.body.v.x, this.body.v.z) > 3; this.since.charge = 0; if (!fast) return this.over('charge'); this.body.hit(1.6); w.noise('crash', p, 1.9, 45); w.quake(p, 1.1); return 'stuck'; } if (this.t > T) return this.over('charge'); }
  stuck(h, k, w, want, up, T) { want.press = this.t < T - .5 ? .8 : 0; want.yaw = this.pose.yaw; if (this.t > T) return this.over('charge'); }
  hurt(h, k, w, want, up, T, cue) { if (cue) { w.noise('break', this.p, 2, 50); w.noise('hydraulic', this.p, 1.4, 40, .6); } want.yaw = this.pose.yaw; want.crouch = .4 * (1 - this.t / T); if (this.t > T) { this.since.sweep = 9; return this.phase === 2 && !w.dark ? 'rip' : this.over(); } }
  rip(h, k, w, want, up, T) { want.yaw = this.pose.yaw; want.spin = 2.5; want.reel = .6; if (this.t > T * .7 && !this.done) { this.done = true; w.rip(); } if (this.t > T) return this.over(); }
  dying(h, k, w, want, up, T, cue) { if (cue) { w.noise('dying', this.p, 2, 60); this.gunner.left = 0; } want.dead = clamp(this.t / 1.6, 0, 1); if (this.t > 1.2 && !this.done) { this.done = true; w.noise('crash', this.p, 2, 60); w.quake(this.p, 1.2); } if (this.t > T) { this.dead = .01; w.beaten(this); } }
  /* what it does to somebody who is there right now: { n, dir, once: name of the blow } or null. Asked on his own page */
  blow(q) {
    const { p, yaw, block: b, v } = this.pose, dx = q.p.x - p.x, dz = q.p.z - p.z, d = Math.hypot(dx, dz) || 1, away = { x: dx / d, z: dz / d }, floor = this.pose.base ?? 0, y = q.p.y - floor;
    if (this.act === 'sweep' && Math.hypot(q.p.x - b.x, q.p.z - b.z) < SIZE.block + .5 && b.y < floor + 1.7 && y < .95 && y + q.tall > 1.25) { const a = this.pose.arm, s = this.way || 1; return { once: 'sweep', n: BLOW.sweep, dir: { x: Math.cos(a) * s * .8 + away.x * .6, z: Math.sin(a) * s * .8 + away.z * .6 } }; }
    if (this.act === 'snap' && this.t > .1 && d > 1.5 && d < 3.7 && y < 1.4) return { once: 'snap', n: BLOW.snap, dir: away };
    if (this.act === 'slam' && this.t > .15 && this.t < .5 && Math.abs(dx * Math.cos(yaw) + dz * Math.sin(yaw)) < 1.35 && Math.abs(dx * Math.sin(yaw) - dz * Math.cos(yaw)) < 2.6 && y < 1.5) return { once: 'slam', n: BLOW.slam, dir: away };
    if (this.act === 'charge' && this.t > .25 && d < 2.5 && y < 3) { const s = Math.sin(yaw), c = -Math.cos(yaw); return { once: 'charge', n: BLOW.charge, dir: { x: s * .8 + away.x * .5, z: c * .8 + away.z * .5 } }; } return null;
  }
  pack() { return [...this.body.pack(), ACTS.indexOf(this.act), Math.round(this.t * 100) / 100, this.phase, Math.max(0, Math.ceil(this.hp)), +this.load, this.broken.reduce((n, b, i) => n | b << i, 0), this.way || 1]; }
  show(a, b, k) { const q = b?.length === 33 && unpackStrider(b.slice(0, 26)); if (!q || !ACTS[b[26]] || !(b[28] >= 1 && b[28] <= 3)) return false; const o = a?.length === 33 && unpackStrider(a.slice(0, 26)); this.pose = o ? mixStrider(o, q, k) : q; this.p = this.pose.p; this.yaw = this.pose.yaw; this.act = ACTS[b[26]]; this.t = b[27]; this.phase = b[28]; this.hp = b[29]; this.load = !!b[30]; this.broken = [0, 1, 2, 3].map(i => !!(b[31] >> i & 1)); this.way = b[32] < 0 ? -1 : 1; return true; }
}
/* out of the shed, round to the east of the container and under it */
Boss.prototype.arrive = function (h, k, w, want) { const { x, v } = Y.slots[0], way = [{ x: 16.5, z: -59 }, { x: 8.5, z: -v }, { x, z: -v }], i = this.leg || 0; want.crouch = this.p.z < -61 ? .75 : 0; if (this.t < 1.2) return; if (i === 2) want.yaw = -Math.PI / 2; if (this.toward(way[i], want, 4.2, i === 2 ? .35 : 1.6)) this.leg = i + 1; if (this.leg > 2) { this.leg = 2; if (w.hold) return 'take'; } };
/* a place to stand out of the way of what is no box: its feet, and the hull where it is low. Changes p */
export function shoved(pose, p, r = .35) {
  let moved = false; for (const { foot: f, down } of pose.legs) if (down && p.y < f.y + 1.6 && p.y > f.y - 1) { const x = p.x - f.x, z = p.z - f.z, d = Math.hypot(x, z) || 1; if (d < .42 + r) { p.x = f.x + x / d * (.42 + r); p.z = f.z + z / d * (.42 + r); moved = true; } }
  if (pose.p.y - (pose.base ?? 0) < 1.5 && p.y < pose.p.y + .6) { const s = Math.sin(pose.yaw), c = Math.cos(pose.yaw), dx = p.x - pose.p.x, dz = p.z - pose.p.z, a = dx * c + dz * s, b = dx * s - dz * c, w = 1.1 + r, l = 2.35 + r; if (Math.abs(a) < w && Math.abs(b) < l) { let u = a, v = b; if (w - Math.abs(a) < l - Math.abs(b)) u = w * (Math.sign(a) || 1); else v = l * (Math.sign(b) || 1); p.x = pose.p.x + u * c + v * s; p.z = pose.p.z + u * s - v * c; moved = true; } } return moved;
}
