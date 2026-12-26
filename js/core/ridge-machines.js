/* The machines of Hallam Ridge besides its keeper (ridge-boss.js), made as those of machines.js are. The page of the host runs them, the other one shows them out of pack().
     Cutter: a saw on tracks. It stops, winds up for half a second, and shoots forward; the disc before it stops bullets, what is behind it does not. A wall jams it for a moment.
     Mender: never fights. As long as one is left, whatever of its crew falls only lies there (`wreck`), and five seconds beside it put it on its feet again.
     Glint: a dish that hangs beside a burning line. It slips into it, hums, and throws the light at whoever it sees; then it has to cool, and lies open. Without a line near it falls down.
   w, beside what every machine gets: { nav, lines(): the light (ridge-works.js: segments), hit(prey, n, dir, quiet), foes, mended(this): is there somebody who will put it up again }
   What pretend players (tests/bench.mjs) are told, as a person sees it: shun(q): a yaw to get out of its way, 'cover', or null; first: shoot this one before the others; chases: it comes along, there is no hiding from it */
import { Machine } from './machines.js';
import { cast, clear, resolve, support } from './world.js';
import { onRay } from './ridge-boss.js';
import { clamp, ease, lerp, wrap } from './util.js';

export const CUTTERS = [41, 42, 43, 47, 48, 49], MENDER = 44, GLINTS = [45, 46];
export const CUT = { hp: 400, hunt: 4.2, turn: 5, wind: .5, lunge: 9.5, steer: 1.3, long: .75, jam: 1.6, rest: .8, near: 4.2, hurt: 16, every: .3, reach: .75, front: 55, share: .4, wake: 14 };   // health; m/s, radians a second; seconds; metres from where it lunges; what the disc takes, how often, how near; degrees the disc covers; the share of its health one jam may take; metres it is woken from, if its place says nothing else
export const MEND = { hp: 200, fast: 3.6, time: 5, back: .3, shy: 7 };   // seconds beside a wreck; the share of its health that comes back; metres it keeps from people
export const RAY = { hp: 240, line: 6, fast: 4.4, hum: 1.8, ray: 2, rest: 3, cool: 2, turn: 35, hurt: 12, every: .25, see: 26, front: 62, share: .4, open: 4 };   // metres to a line it can use; seconds; degrees a second its ray follows with; the first seconds of its rest, and after a fall, in which it lies open, and the share of its health one of these may take
const DEG = Math.PI / 180, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r3 = v => Math.round(v * 1000) / 1000, chest = q => ({ x: q.p.x, y: q.p.y + q.tall * .6, z: q.p.z }), to = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);

/* what goes on the floor: by the ways everybody walks (nav.js) */
class Rover extends Machine {
  t = 0; speed = 0; think = 0; path = null; prey = null; heard = 0; gate = 0;
  constructor({ id, at: [x, v, y], yaw = 0, room, awake = false, wake = CUT.wake }) { super(); this.id = id; this.from = { id }; this.p = { x, y, z: -v }; this.home = { ...this.p }; this.yaw = this.base = yaw * DEG; this.room = room; this.wake = wake; if (awake) this.heard = 60; }   // room: [x0, v0, x1, v1, y0, y1], it never leaves it; awake: somebody has sent it
  get middle() { return { x: this.p.x, y: this.p.y + this.shape.mid, z: this.p.z }; }
  get way() { return { x: Math.sin(this.yaw), z: -Math.cos(this.yaw) }; }
  /* degrees between where it looks and this point */
  off(q) { return Math.abs(wrap(to(this.p, q) - this.yaw)) / DEG; }
  inside(p, more = 0) { const [a, b, c, d, y0, y1] = this.room; return p.x > a - more && p.x < c + more && -p.z > b - more && -p.z < d + more && p.y > y0 && p.y < y1; }
  enter(state) { this.state = state; this.t = 0; }
  hear(at) { if (Math.hypot(at.x - this.p.x, at.y - this.p.y, at.z - this.p.z) < this.wake) this.heard = 3; }
  sees(q) { return clear({ x: this.p.x, y: this.p.y + .9, z: this.p.z }, chest(q)); }
  turned(h, yaw, rate) { const off = wrap(yaw - this.yaw); this.yaw = wrap(this.yaw + clamp(off, -rate * h, rate * h)); return off; }
  /* one step towards a point; gives the metres it has really gone */
  drive(h, w, goal, fast, rate) {
    const { nav } = w, { p } = this; this.nav = nav; let q = null; if (goal) { if ((this.think -= h) <= 0) { this.think = .25; this.straight = nav.direct(p, goal); this.path = this.straight ? null : nav.field(goal.x, goal.z, goal.y); } q = this.straight ? goal : this.path && nav.ahead(this.path, p.x, p.z, p.y); }
    const off = q ? this.turned(h, to(p, q), rate) : 0; return this.roll(h, q ? fast * clamp(Math.cos(off) * 1.2, .1, 1) : 0);
  }
  /* It fits below stairs where nobody could follow it, so it keeps to what can be walked from its place. `known`: every such cell, gates and light aside */
  ways(p) {
    const { nav } = this; if (!nav) return true; if (!this.known) { const { walk } = nav, s = nav.cell(this.home.x, this.home.z, this.home.y), k = this.known = new Uint8Array(nav.X.length), q = [s]; if (s >= 0) k[s] = 1; for (let n = 0; n < q.length && q[n] >= 0; n++) for (let i = 0; i < 4; i++) { const o = walk[q[n] * 4 + i]; if (o >= 0 && !k[o]) { k[o] = 1; q.push(o); } } }
    const c = nav.cell(p.x, p.z, p.y); return c >= 0 && !!this.known[c];
  }
  roll(h, want, pull = 14) {
    const { p, v, way } = this, { x, z } = p; this.speed += clamp(want - this.speed, -pull * 2 * h, pull * h); v.x = way.x * this.speed; v.z = way.z * this.speed; p.x += v.x * h; p.z += v.z * h; resolve(p, v, .42, 1);
    if (!this.inside(p) || !this.ways(p)) { p.x = x; p.z = z; } const y = support(p.x, p.z, p.y, .2); if (p.y - y > .5) { p.x = x; p.z = z; } else p.y = y; return Math.hypot(p.x - x, p.z - z);   // never over an edge
  }
  over(w) { if (this.beaten) { this.beaten = false; w.beaten?.(this); } }
}

export const CUTS = ['sleep', 'hunt', 'wind', 'lunge', 'jam', 'rest', 'home', 'wreck'];
export class Cutter extends Rover {
  cutter = true; chases = true; hp = CUT.hp; full = CUT.hp; shape = { r: .5, from: .05, to: 1.05, mid: .55 }; height = .9; state = 'sleep'; spin = 0; took = 0; since = 0;
  get wreck() { return this.state === 'wreck'; }
  get disc() { const { way, p } = this; return { x: p.x + way.x * .7, y: p.y + .5, z: p.z + way.z * .7 }; }
  dudFor(q) { return this.wreck || (this.state === 'jam' ? this.took >= CUT.hp * CUT.share : this.off(q.p) < CUT.front); }
  shun(q) { if (this.state !== 'wind' && this.state !== 'lunge') return null; const { way, p } = this, x = q.p.x - p.x, z = q.p.z - p.z, s = x * way.x + z * way.z, side = x * -way.z + z * way.x; if (s < -.3 || s > 8 || Math.abs(side) > 1.6) return null; const k = side < 0 ? -1 : 1; return Math.atan2(-way.z * k, -way.x * k); }
  struck({ n, by, blast, baton, light }) {
    if (this.dead > 0 || this.wreck || this.fallen) return; if (this.state === 'sleep' || this.state === 'home') this.heard = 6; const dud = by && this.dudFor(by); if (baton) { if (this.state !== 'jam') { this.took = 0; this.enter('jam'); } n *= .6; } else if (dud && !blast && !light) return;
    if (this.state === 'jam' && !light) { n = Math.min(n, CUT.hp * CUT.share - this.took); this.took += n; } this.hp -= n; if (this.hp <= 0) { this.hp = 0; this.fallen = true; }
  }
  rise(share) { this.hp = this.full * share; this.fallen = false; this.enter('hunt'); }
  step(h, k, w) {
    if (this.dead > 0) { this.over(w); this.dead -= h; return; } this.t += h; this.since += h; this.heard = Math.max(0, this.heard - h);
    if (this.fallen) { if (!this.wreck) { this.enter('wreck'); this.speed = 0; w.noise('break', this.p, 1.2, 30); } this.spin = ease(this.spin, 0, 2, h); if (!w.mended?.(this)) { this.dead = .01; this.down = 1; this.beaten = true; } return; }
    const { p } = this, up = w.preys.filter(q => q.down <= 0 && this.inside(q.p, .6)), near = up.map(q => [flat(q.p, p) + Math.abs(q.p.y - p.y) * 4 - (q === this.prey ? 2.5 : 0), q]).sort((a, b) => a[0] - b[0])[0]; this.spin = ease(this.spin, this.state === 'sleep' ? 0 : this.state === 'jam' ? .1 : this.state === 'hunt' || this.state === 'home' ? .55 : 1, this.state === 'jam' ? 12 : 5, h);
    if (this.state === 'sleep' || this.state === 'home') {
      if (near && (this.heard || flat(near[1].p, p) < this.wake && this.sees(near[1]))) { this.prey = near[1]; this.enter('hunt'); w.noise('rev', p, 1.1, 24); return; }
      if (this.state === 'home') { this.drive(h, w, this.home, 2.2, 3); if (flat(p, this.home) < .6 || this.t > 25) this.enter('sleep'); } else { this.turned(h, this.base, 2); this.roll(h, 0); } return;
    }
    this.prey = near?.[1] || null; const q = this.prey, d = q ? flat(q.p, p) : 99, level = q && Math.abs(q.p.y - p.y) < 1.1;
    if (this.state === 'hunt') {   // two never jump at the same one at once: he could not get out of the way of both
      if (!q) { this.drive(h, w, null, 0, 0); if (this.t > 3) this.enter('home'); return; } this.drive(h, w, q.p, CUT.hunt * (d < 1.6 ? .3 : 1), CUT.turn);
      if (level && this.t > .5 && !w.foes.some(o => o !== this && o.cutter && o.prey === q && (o.state === 'wind' || o.state === 'lunge')) && d < CUT.near && this.off(q.p) < 16 && this.straight) { this.enter('wind'); w.noise('servo', p, 1.3, 26); }
    } else if (this.state === 'wind') { this.roll(h, -.6); if (q && this.t < CUT.wind * .7) this.turned(h, to(p, q.p), CUT.turn * .6); if (this.t >= CUT.wind) { this.enter('lunge'); w.noise('rev', p, 1.5, 28); } }
    else if (this.state === 'lunge') { if (q) this.turned(h, to(p, q.p), CUT.steer); const gone = this.roll(h, CUT.lunge, 60); if (this.t > .12 && gone < CUT.lunge * h * .3) { this.took = 0; this.speed = 0; this.enter('jam'); w.noise('crash', this.disc, 1.2, 28); w.quake?.(p, .3); } else if (this.t > CUT.long) this.enter('rest'); }
    else { this.roll(h, 0, 20); if (this.t > (this.state === 'jam' ? CUT.jam : CUT.rest)) this.enter('hunt'); return; }
    if (this.since > CUT.every && this.state === 'lunge') { const c = this.disc; for (const o of up) if (Math.abs(o.p.y - p.y) < 1 && flat(o.p, c) < CUT.reach) { this.since = 0; w.hit(o, CUT.hurt, this.way); } }
  }
  pack() { const { p } = this; return [r3(p.x), r3(p.y), r3(p.z), r3(this.yaw), CUTS.indexOf(this.state), r3(Math.min(this.t, 99)), Math.ceil(this.hp), r3(this.spin), r3(this.speed), Math.round(this.took)]; }
  show(a, b, k) { if (b.length !== 10 || !CUTS[b[4]]) return false; if (a?.length !== 10) a = b; const f = i => lerp(a[i], b[i], k); this.p = { x: f(0), y: f(1), z: f(2) }; this.yaw = wrap(a[3] + wrap(b[3] - a[3]) * k); this.state = CUTS[b[4]]; this.t = b[5]; this.hp = b[6]; this.spin = b[7]; this.speed = b[8]; this.took = b[9]; return true; }
}

export const MENDS = ['hide', 'go', 'mend'];
export class Mender extends Rover {
  mender = true; first = true; hp = MEND.hp; shape = { r: .4, from: .05, to: 1.25, mid: .7 }; height = 1; state = 'hide'; den = null; look = 0; work = 0; buzz = 0;
  dudFor() { return false; }
  struck({ n }) { if (this.dead > 0) return; this.hp -= n; this.look = 0; this.work = Math.max(0, this.work - .4); if (this.hp <= 0) { this.dead = .01; this.down = 1; this.beaten = true; } }
  /* a place of its room that nobody looks into, far from people and near to its machines */
  hide(w) {
    const { nav } = w, { room } = this, up = w.preys.filter(q => q.down <= 0), mates = w.foes.filter(f => f.cutter && f.crew === this.crew && !(f.dead > 0)); let best = null, score = -Infinity; if (!up.length) return this.home;
    for (let x = room[0] + 1; x < room[2]; x += 2.2) for (let v = room[1] + 1; v < room[3]; v += 2.2) { const c = nav.cell(x, -v, this.p.y); if (c < 0 || Math.abs(nav.Y[c] - this.p.y) > .5) continue; const s = { x: nav.X[c], y: nav.Y[c], z: nav.Z[c] }; if (!this.inside(s)) continue; const near = Math.min(...up.map(q => flat(q.p, s))), n = Math.min(near, 14) - flat(this.p, s) * .35 - (mates.length ? Math.min(...mates.map(f => flat(f.p, s))) * .3 : 0) - (up.some(q => clear(chest(q), { ...s, y: s.y + .9 })) ? 9 : 0) - (near < 4 ? 20 : 0); if (n > score) { score = n; best = s; } } return best || this.home;
  }
  step(h, k, w) {
    if (this.dead > 0) { this.over(w); this.dead -= h; return; } this.t += h; const { p } = this, wreck = w.foes.filter(f => f.wreck && f.crew === this.crew && !(f.dead > 0)).sort((a, b) => flat(a.p, p) - flat(b.p, p))[0], close = w.preys.some(q => q.down <= 0 && flat(q.p, p) < 2.6 && Math.abs(q.p.y - p.y) < 1.5);
    if (wreck && !(close && this.work < MEND.time * .6)) {
      if (flat(wreck.p, p) > 1.25) { if (this.state !== 'go') this.enter('go'); this.drive(h, w, wreck.p, MEND.fast, 5); return; } if (this.state !== 'mend') { this.enter('mend'); this.work = 0; }
      this.turned(h, to(p, wreck.p), 5); this.roll(h, 0); this.work += h; if ((this.buzz -= h) < 0) { this.buzz = .7; w.noise('hiss', wreck.p, 1.2, 26); } if (this.work >= MEND.time) { this.work = 0; wreck.rise(MEND.back); w.noise('power-up', wreck.p, 1.2, 30); } return;
    }
    if (this.state !== 'hide') { this.enter('hide'); this.look = 0; } if ((this.look -= h) <= 0) { this.look = 1.2; if (w.preys.some(q => q.down <= 0 && this.inside(q.p, 12))) this.den = this.hide(w); } if (this.den && flat(this.den, p) > .5) this.drive(h, w, this.den, MEND.fast, 5); else this.roll(h, 0);
  }
  pack() { const { p } = this; return [r3(p.x), r3(p.y), r3(p.z), r3(this.yaw), MENDS.indexOf(this.state), r3(this.work), Math.ceil(this.hp), r3(this.speed)]; }
  show(a, b, k) { if (b.length !== 8 || !MENDS[b[4]]) return false; if (a?.length !== 8) a = b; const f = i => lerp(a[i], b[i], k); this.p = { x: f(0), y: f(1), z: f(2) }; this.yaw = wrap(a[3] + wrap(b[3] - a[3]) * k); this.state = MENDS[b[4]]; this.work = b[5]; this.hp = b[6]; this.speed = b[7]; return true; }
}

export const GLOWS = ['idle', 'slip', 'hum', 'ray', 'rest', 'fallen'];
export class Glint extends Machine {
  glint = true; hp = RAY.hp; shape = { r: .55, from: -.5, to: .5, mid: 0 }; height = 0; state = 'idle'; t = 0; took = 0; tick = 0; calm = 0; prey = null; dir = { x: 0, y: 0, z: -1 }; awake = 0;
  constructor({ id, at: [x, v, y], yaw = 0, room }) { super(); this.id = id; this.from = { id }; this.p = { x, y, z: -v }; this.home = { ...this.p }; this.yaw = yaw * DEG; this.room = room; this.dir = { x: Math.sin(this.yaw), y: 0, z: -Math.cos(this.yaw) }; }
  get middle() { return this.p; }
  /* it lies open: to shots from everywhere, for as long and as deep as one opening goes */
  get open() { return this.state === 'fallen' && this.t < RAY.open || this.state === 'rest' && this.t < RAY.cool; }
  dudFor(q) { if (this.open) return this.took >= RAY.hp * RAY.share; return Math.abs(wrap(to(this.p, q.p) - this.yaw)) < RAY.front * DEG; }
  /* its ray: { from, dir, far } */
  get ray() { const { dir, p } = this, from = { x: p.x + dir.x * .45, y: p.y + dir.y * .45, z: p.z + dir.z * .45 }; return { from, dir, far: cast(from.x, from.y, from.z, dir.x, dir.y, dir.z, 40) }; }
  shun(q) { if (this.state !== 'ray' && !(this.state === 'hum' && this.t > RAY.hum * .4)) return null; return clear(this.p, chest(q)) ? 'cover' : null; }
  enter(state) { this.state = state; this.t = 0; }
  hear(at) { if (Math.hypot(at.x - this.p.x, at.y - this.p.y, at.z - this.p.z) < RAY.see) this.awake = 6; }
  struck({ n, by, blast, baton, light }) {
    if (this.dead > 0 || light) return; this.awake = 8; if (by && this.dudFor(by) && !blast && !baton) return; if (this.open) { n = Math.min(n, RAY.hp * RAY.share - this.took); this.took += n; }
    this.hp -= n * (blast ? .7 : 1); if (this.hp <= 0) { this.dead = .01; this.down = 1; this.beaten = true; }
  }
  /* the nearest burning line it can hang in: { at: the point on it, along: 'x' | 'z' } or null. want: whom it would like to be opposite to */
  line(w, want = this.p) {
    let best = null, far = Infinity; const [x0, v0, x1, v1] = this.room; for (const { from: a, to: b, axis, thin } of w.lines()) {
      if (thin || axis === 'y') continue; const c = (k, lo, hi) => { const l = Math.max(Math.min(a[k], b[k]) + .8, lo), m = Math.min(Math.max(a[k], b[k]) - .8, hi); return l > m ? null : clamp(want[k], l, m); }, x = axis === 'x' ? c('x', x0, x1) : a.x, z = axis === 'z' ? c('z', -v1, -v0) : a.z; if (x === null || z === null || x < x0 || x > x1 || -z < v0 || -z > v1) continue;
      const own = { x: axis === 'x' ? clamp(this.p.x, Math.min(a.x, b.x), Math.max(a.x, b.x)) : a.x, z: axis === 'z' ? clamp(this.p.z, Math.min(a.z, b.z), Math.max(a.z, b.z)) : a.z }, d = Math.hypot(own.x - this.p.x, own.z - this.p.z); if (d < RAY.line && d < far && Math.abs(a.y - this.p.y) < 6) { far = d; best = { at: { x, y: a.y, z }, along: axis }; } } return best;
  }
  sees(q) { return Math.hypot(q.p.x - this.p.x, q.p.y - this.p.y, q.p.z - this.p.z) < RAY.see && clear(this.p, chest(q)); }
  fly(h, goal, fast) { const { p, v } = this, x = goal.x - p.x, y = goal.y - p.y, z = goal.z - p.z, l = Math.hypot(x, y, z), s = l > .02 ? Math.min(fast, l * 5) / l : 0; v.x = ease(v.x, x * s, 7, h); v.y = ease(v.y, y * s, 7, h); v.z = ease(v.z, z * s, 7, h); p.x += v.x * h; p.y += v.y * h; p.z += v.z * h; const feet = { x: p.x, y: p.y - .4, z: p.z }; resolve(feet, v, .42, .8); p.x = feet.x; p.z = feet.z; return l; }
  aim(h, at, rate) {   // turns its ray towards a point
    const { p, dir } = this, x = at.x - p.x, y = at.y - p.y, z = at.z - p.z, l = Math.hypot(x, y, z) || 1, a = { x: x / l, y: y / l, z: z / l }, off = Math.acos(clamp(a.x * dir.x + a.y * dir.y + a.z * dir.z, -1, 1)), s = off > 1e-4 ? Math.min(1, rate * h / off) : 1, m = { x: lerp(dir.x, a.x, s), y: lerp(dir.y, a.y, s), z: lerp(dir.z, a.z, s) }, n = Math.hypot(m.x, m.y, m.z); if (n > .05) this.dir = { x: m.x / n, y: m.y / n, z: m.z / n }; else this.dir = a; this.yaw = Math.atan2(this.dir.x, -this.dir.z); return off;
  }
  step(h, k, w) {
    if (this.dead > 0) { if (this.beaten) { this.beaten = false; w.beaten?.(this); } this.dead -= h; return; } this.t += h; this.awake = Math.max(0, this.awake - h); const { p } = this, up = w.preys.filter(q => q.down <= 0), seen = up.filter(q => this.sees(q)).map(q => [flat(q.p, p) - (q === this.prey ? 4 : 0), q]).sort((a, b) => a[0] - b[0])[0]?.[1];
    if (seen) { this.awake = 6; if (this.state === 'idle' || this.state === 'rest' || this.state === 'fallen') this.prey = seen; } if (this.prey?.down > 0) this.prey = seen || null; const q = this.prey, line = this.line(w, this.state === 'idle' && q ? q.p : p);
    if (!line && this.state !== 'fallen') { this.took = 0; this.enter('fallen'); this.v.y = 0; w.noise('power-down', p, 1.3, 34); this.hit = false; }
    if (this.state === 'fallen') {
      const y = support(p.x, p.z, p.y, .2) + .5; this.v.x *= Math.exp(-3 * h); this.v.z *= Math.exp(-3 * h); p.x += this.v.x * h; p.z += this.v.z * h; if (p.y > y) { this.v.y -= 14 * h; p.y = Math.max(y, p.y + this.v.y * h); if (p.y === y && !this.lies) { this.lies = true; w.noise('crash', p, 1, 30); } }
      if (this.t > RAY.open && q) this.aim(h, chest(q), 1.1); if (line && this.t > RAY.open) { this.lies = false; this.v.y = 0; this.enter('idle'); w.noise('power-up', p, 1, 26); } return;
    }
    if (this.state === 'idle' || this.state === 'rest') {
      /* something beside the line holds it up: over to the other side */
      const s = this.side ||= 1, off = line.along === 'x' ? { x: 0, z: s * 1.7 } : { x: s * 1.7, z: 0 }, drift = Math.sin(this.t * .7) * .5, goal = { x: line.at.x + off.x + (line.along === 'x' ? drift : 0), y: line.at.y + .9 + Math.sin(this.t * 2) * .1, z: line.at.z + off.z + (line.along === 'z' ? drift : 0) }; { const { x, z } = p, l = this.fly(h, goal, this.awake ? RAY.fast : 1.4); this.held = l > .8 && Math.hypot(p.x - x, p.z - z) < .3 * h ? (this.held || 0) + h : 0; if (this.held > .5) { this.held = 0; this.side = -s; } } if (q && this.awake) this.aim(h, chest(q), 1.5); else this.aim(h, { x: p.x + Math.sin(this.t * .4) * 5, y: p.y - 1, z: p.z + Math.cos(this.t * .4) * 5 }, .8);
      if (this.t > (this.state === 'rest' ? RAY.rest : .6) && seen) { this.enter('slip'); w.noise('servo', p, 1.3, 30); this.slot = this.line(w, p); } else if (this.state === 'rest' && this.t > RAY.rest) this.enter('idle'); return;
    }
    if (this.state === 'slip') { const l = this.fly(h, this.slot.at, RAY.fast * 1.3); if (q) this.aim(h, chest(q), 2.4); if (l < .15) { this.enter('hum'); w.noise('power-up', p, 1.6, 34); } else if (this.t > 2) this.enter('idle'); return; }
    this.fly(h, this.slot.at, 1); const c = q ? chest(q) : null;
    if (this.state === 'hum') { const k = 1 - this.t / RAY.hum, a = this.t * 5 + this.id; if (c) this.aim(h, { x: c.x + Math.sin(a) * (1 + 2 * k), y: c.y - .5, z: c.z + Math.cos(a) * (1 + 2 * k) }, 2.6); if (this.t >= RAY.hum) { this.enter('ray'); this.tick = 0; w.noise('gas', p, 1.5, 34); } return; }
    if (c && this.t < RAY.ray) this.aim(h, c, RAY.turn * DEG); if ((this.tick -= h) <= 0) { this.tick = RAY.every; const { ray } = this; for (const o of up) if (onRay(ray, o.p, o.tall)) w.hit(o, RAY.hurt, { x: 0, y: 0, z: 0 }, true); }
    if (this.t >= RAY.ray) { this.took = 0; this.enter('rest'); w.noise('hiss', p, 1.3, 30); this.side = this.side === 1 ? -1 : 1; }
  }
  pack() { const { p, dir } = this; return [r3(p.x), r3(p.y), r3(p.z), r3(this.yaw), GLOWS.indexOf(this.state), r3(Math.min(this.t, 99)), Math.ceil(this.hp), r3(dir.x), r3(dir.y), r3(dir.z), Math.round(this.took)]; }
  show(a, b, k) { if (b.length !== 11 || !GLOWS[b[4]] || Math.abs(Math.hypot(b[7], b[8], b[9]) - 1) > .05) return false; if (a?.length !== 11) a = b; const f = i => lerp(a[i], b[i], k); this.p = { x: f(0), y: f(1), z: f(2) }; this.yaw = wrap(a[3] + wrap(b[3] - a[3]) * k); this.state = GLOWS[b[4]]; this.t = b[5]; this.hp = b[6]; const l = Math.hypot(f(7), f(8), f(9)) || 1; this.dir = { x: f(7) / l, y: f(8) / l, z: f(9) / l }; this.took = b[10]; return true; }
}
