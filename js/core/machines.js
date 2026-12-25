/* Machines a level may have (modes/level.js: machineKinds). The numbers here are those of the Freight Yard (notes/yard.md); another level gives its own to the constructor.
   The page of the host runs them; the other one shows them out of pack(). show() gives false when the picture is no good.
     Loader: a forklift without a driver. It drives to where it has a straight run at somebody, howls, and charges. It cannot turn then: a wall
       stops it hard and it stands dazed for a moment. Its front is armour, the battery at its back is not. Where it cannot go (the pit, the gallery, on
       top of things) one is safe, but it shows only its front from there.
     Watcher: a camera on a wall that looks to and fro. Whoever stays in its light for a moment is told to everybody it reports to. Without the
       floodlights it is blind. A few shots break it.
   Both are among the foes of the engine: p, shape, dead, struck({ n, by, weapon, blast, baton }) */
import { cast, clear, support } from './world.js';
import { clamp, wrap, lerp, ease } from './util.js';

export const LOADER = 20, WATCHERS = [{ id: 21, at: [-21.4, 34, 4.7], look: 100 }, { id: 22, at: [21.4, 58, 4.7], look: -110 }], PARK = { x: 31, v: 86, yaw: 180 };   // look: degrees, 0 north
const ROOM = { x0: 22, x1: 49.5, v0: 1, v1: 88, from: 4, den: 55 }, WIDE = 1.15, CELL = .75, HP = 380, HALF = Math.PI / 180;
const DRIVE = { hunt: 3.4, turn: 1.7, charge: 10.5, steer: .22, pull: 15, rev: .95, dazed: 2.8, rest: 1.1, line: .1, near: 3.4, far: 24, hit: 72, fling: 9 };   // metres and radians a second; seconds; how well it has to be in line; metres of a run; what being run over costs
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/* where something as wide as the loader can stand: squares of the ground of its room, asked once and again when a gate moves. room: { x0, x1, v0, v1: metres; from: it knows of nobody south of that;
   den: while it sleeps, nobody south of that wakes it } */
class Ground {
  constructor(room) { this.room = room; this.w = Math.ceil((this.room.x1 - this.room.x0) / CELL); this.h = Math.ceil((this.room.v1 - this.room.v0) / CELL); this.renew(); }
  renew() { this.free = new Uint8Array(this.w * this.h); for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) this.free[j * this.w + i] = +this.stands(this.room.x0 + (i + .5) * CELL, -(this.room.v0 + (j + .5) * CELL)); }
  stands(x, z) { if (Math.abs(support(x, z, .3, .1)) > .1) return false; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, dx = Math.sin(a), dz = Math.cos(a); if (cast(x, .5, z, dx, 0, dz, WIDE) < WIDE - .01 || cast(x, 1.4, z, dx, 0, dz, WIDE) < WIDE - .01 || support(x + dx * WIDE * .8, z + dz * WIDE * .8, .3, .05) < -.2) return false; } return true; }
  cell(x, z) { const i = Math.floor((x - this.room.x0) / CELL), j = Math.floor((-z - this.room.v0) / CELL); return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i; }
  at(x, z) { const c = this.cell(x, z); return c >= 0 && !!this.free[c]; }
  /* is the straight way free? */
  line(a, b) { const d = flat(a, b), n = Math.ceil(d / .4); for (let i = 1; i <= n; i++) if (!this.at(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; }
  /* steps from everywhere to the free square nearest to this point (within 2 m), or null */
  field(p) {
    let from = -1, best = 2.2; for (let dz = -2; dz <= 2; dz += .5) for (let dx = -2; dx <= 2; dx += .5) if (this.at(p.x + dx, p.z + dz) && Math.hypot(dx, dz) < best) { best = Math.hypot(dx, dz); from = this.cell(p.x + dx, p.z + dz); } if (from < 0) return null;
    const { w, h, free } = this, f = new Int16Array(w * h).fill(-1), q = [from]; f[from] = 0; for (let n = 0; n < q.length; n++) { const c = q[n], i = c % w; for (const [d, ok] of [[1, i < w - 1], [-1, i > 0], [w, c + w < w * h], [-w, c >= w]]) if (ok && free[c + d] && f[c + d] < 0) { f[c + d] = f[c] + 1; q.push(c + d); } } return f;
  }
  ahead(f, p, n = 4) { let c = this.cell(p.x, p.z); if (c < 0) return null; if (f[c] < 0) { let k = Infinity; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const o = c + j * this.w + i; if (f[o] >= 0 && Math.hypot(i, j) < k) { k = Math.hypot(i, j); c = o; } } if (f[c] < 0) return null; } for (let i = 0; i < n; i++) { let b = c; for (const d of [1, -1, this.w, -this.w, this.w + 1, this.w - 1, 1 - this.w, -1 - this.w]) if (f[c + d] >= 0 && f[c + d] < f[b]) b = c + d; if (b === c) break; c = b; } return { x: this.room.x0 + (c % this.w + .5) * CELL, z: -(this.room.v0 + (Math.floor(c / this.w) + .5) * CELL), left: f[c] }; }
}

export class Machine {
  machine = true; dead = 0; vis = false; met = null; shield = 0; down = 0; v = { x: 0, y: 0, z: 0 }; kick = 0; low = 0; height = 1.4; burst = 0; daze = 0;
  hit() {} hear() {} stun() {}
}
export const STATES = ['sleep', 'hunt', 'rev', 'charge', 'dazed', 'rest'];
export class Loader extends Machine {
  loader = true; hp = HP; shape = { r: 1.15, from: .3, to: 2.1, mid: 1.1 }; state = 'sleep'; t = 0; speed = 0; fork = 0; think = 0;
  constructor({ id = LOADER, park = PARK, room = ROOM } = {}) { super(); this.id = id; this.from = { id }; this.room = room; this.p = { x: park.x, y: 0, z: -park.v }; this.yaw = park.yaw * HALF; }
  get middle() { return { x: this.p.x, y: 1.1, z: this.p.z }; }
  get way() { return { x: Math.sin(this.yaw), z: -Math.cos(this.yaw) }; }
  /* 1 straight behind it, −1 before it */
  behind(q) { const { x, z } = this.way, l = flat(q, this.p) || 1; return -((q.x - this.p.x) * x + (q.z - this.p.z) * z) / l; }
  /* is this shot lost on the armour? (engine.js asks for the mark on the reticle) */
  dudFor(q) { return this.behind(q) < .25 && this.state !== 'dazed'; }
  enter(state) { this.state = state; this.t = 0; }
  struck({ n, by, blast, baton }) { if (this.dead > 0) return; const soft = this.behind(by.p) > .25, k = blast ? .8 : baton ? .5 : soft ? 1.4 : this.state === 'dazed' ? .5 : .06; this.hp -= n * k; if (this.state === 'sleep') this.wake = true; if (this.hp <= 0) { this.dead = .01; this.down = 1; this.beaten = true; } }
  /* w: { preys, noise(name, at, …), run(prey, dir): somebody is hit by it, beaten(this), gates: a number that changes when a gate moves } */
  step(h, k, w) {
    if (this.dead > 0) { if (this.beaten) { this.beaten = false; w.beaten?.(this); } this.dead -= h; return; } this.ground ??= new Ground(this.room); if (this.gates !== w.gates) { this.gates = w.gates; this.ground.renew(); }
    this.t += h; this.think -= h; const { p } = this, eye = { x: p.x, y: 1.8, z: p.z }, up = w.preys.filter(q => q.down <= 0), here = up.filter(q => q.p.x > this.room.x0 && q.p.x < this.room.x1 + 1 && q.p.y < 7 && q.p.y > -4 && -q.p.z > (this.state === 'sleep' ? this.room.den : this.room.from)), dir = this.way;
    if (this.state === 'sleep') { const seen = here.find(q => flat(q.p, p) < 26 && clear(eye, { x: q.p.x, y: q.p.y + 1.2, z: q.p.z })); if (seen || this.wake) { this.enter('hunt'); w.noise('rev', p, 1.2, 26); } return; }
    if (this.think <= 0) { this.think = .3; const near = q => flat(q.p, p) + (q === this.prey ? -3 : 0) + (q.p.y > 1.2 || q.p.y < -1 ? 30 : 0); this.prey = here.sort((a, b) => near(a) - near(b))[0] || null; this.path = this.prey && Math.abs(this.prey.p.y) < 1.2 ? this.ground.field(this.prey.p) : null; }
    const q = this.prey, to = q && Math.atan2(q.p.x - p.x, p.z - q.p.z), off = q ? wrap(to - this.yaw) : 0, far = q ? flat(q.p, p) : 99; let want = 0, turn = 0;
    if (this.state === 'hunt') {
      if (q && this.path) { const free = far > 1.7 && far < DRIVE.far && this.ground.line(p, q.p), s = free ? null : this.ground.ahead(this.path, p), a = free ? off : s ? wrap(Math.atan2(s.x - p.x, p.z - s.z) - this.yaw) : off; turn = clamp(a * 4, -DRIVE.turn, DRIVE.turn); want = free ? .6 : Math.abs(a) > .9 ? .5 : DRIVE.hunt; if (far < DRIVE.near) { turn = clamp(off * 4, -DRIVE.turn, DRIVE.turn); want = Math.abs(off) < .4 ? -1.2 : -2.6; } if (free && Math.abs(off) < DRIVE.line && this.t > .7) { this.enter('rev'); w.noise('rev', p, 1.5, 30); } }
      else if (q) { turn = clamp(off * 3, -DRIVE.turn, DRIVE.turn); want = far < 9 && Math.abs(off) < .6 ? -1.6 : 0; }   // out of its reach: it shows its front and backs away
    } else if (this.state === 'rev') { turn = clamp(off * 3, -.5, .5) * (this.t < DRIVE.rev * .6 ? 1 : 0); if (this.t > DRIVE.rev) { this.enter('charge'); this.ran = new Set(); } }
    else if (this.state === 'charge') { want = DRIVE.charge; turn = clamp(off, -DRIVE.steer, DRIVE.steer) * (Math.abs(off) < .8 ? 1 : 0); if (this.t > 3.2 || !q || this.t > .6 && Math.abs(off) > 1.7 && this.t > 1.5) this.enter('rest'); }
    else if (this.state === 'dazed') { if (this.t > DRIVE.dazed) this.enter('hunt'); } else if (this.t > DRIVE.rest) this.enter('hunt');
    this.speed += clamp(want - this.speed, -DRIVE.pull * h * (this.state === 'dazed' ? 3 : 1), DRIVE.pull * h * (this.state === 'charge' ? 1.2 : .5)); this.yaw = wrap(this.yaw + turn * h); this.fork = ease(this.fork, this.state === 'charge' || this.state === 'rev' ? .15 : .45, 5, h);
    const x = p.x + dir.x * this.speed * h, z = p.z + dir.z * this.speed * h; if (this.ground.at(x, z)) { p.x = x; p.z = z; } else { const hard = this.speed > 5; if (hard) { this.enter('dazed'); w.noise('crash', p, 1.6, 34); w.quake?.(p, .8); this.hp -= 25; if (this.hp <= 0) this.struck({ n: 1, by: { p } }); this.speed = 0; } else if (this.ground.at(x, p.z)) p.x = x; else if (this.ground.at(p.x, z)) p.z = z; else { if (!this.ground.at(p.x, p.z)) { const s = this.path && this.ground.ahead(this.path, p, 1); if (s) { p.x += clamp(s.x - p.x, -h, h); p.z += clamp(s.z - p.z, -h, h); } } this.speed *= .5; } }
    this.v.x = dir.x * this.speed; this.v.z = dir.z * this.speed; if (this.speed > 4) for (const o of up) if (!this.ran?.has(o) && o.p.y < 1.6 && o.p.y > -1) { const dx = o.p.x - p.x, dz = o.p.z - p.z, s = dx * dir.x + dz * dir.z, side = Math.abs(dx * dir.z - dz * dir.x); if (s > -.6 && s < 2.1 && side < 1.05) { (this.ran ??= new Set()).add(o); w.run(o, dir); } }
  }
  pack() { const r = v => Math.round(v * 1000) / 1000; return [r(this.p.x), r(this.p.z), r(this.yaw), STATES.indexOf(this.state), r(this.t), Math.ceil(this.hp), r(this.fork), r(this.speed)]; }
  show(a, b, k) { if (b.length !== 8 || !STATES[b[3]]) return false; if (a?.length !== 8) a = b; this.p.x = lerp(a[0], b[0], k); this.p.z = lerp(a[1], b[1], k); this.yaw = wrap(a[2] + wrap(b[2] - a[2]) * k); this.state = STATES[b[3]]; this.t = b[4]; this.hp = b[5]; this.fork = b[6]; this.speed = b[7]; return true; }
}
export const RUN_OVER = DRIVE.hit, FLING = DRIVE.fling;

const SEE = { range: 25, wide: 15 * HALF, swing: 55 * HALF, every: 11, find: 1.1, again: 9, pitch: -.32 };
export class Watcher extends Machine {
  watcher = true; hp = 45; shape = { r: .34, from: -.3, to: .3, mid: 0 }; height = 0; fill = 0; t = 0; pause = 0; on = true;
  constructor({ id, at: [x, v, y], look, heights = [-1, 5] }) { super(); this.id = id; this.from = { id }; this.p = { x, y, z: -v }; this.base = this.yaw = look * HALF; this.pitch = SEE.pitch; this.t = id * 3; this.heights = heights; }   // look: degrees, 0 north; heights: it sees whose feet are between these
  get middle() { return this.p; }
  dudFor() { return false; }
  struck({ n }) { if (this.dead > 0) return; this.hp -= n; if (this.hp <= 0) { this.dead = .01; this.down = 1; this.beaten = true; } }
  /* w: { lit: are the floodlights on, preys, spotted(this, prey), noise } */
  step(h, k, w) {
    if (this.dead > 0) { if (this.beaten) { this.beaten = false; w.beaten?.(this); } this.dead -= h; return; } this.on = w.lit; if (!w.lit) { this.fill = 0; this.pitch = ease(this.pitch, -.9, 3, h); return; } this.pause = Math.max(0, this.pause - h);
    const seen = w.preys.filter(q => q.down <= 0 && this.sees(q)).sort((a, b) => flat(a.p, this.p) - flat(b.p, this.p))[0]; if (seen) { this.yaw = wrap(this.yaw + clamp(wrap(Math.atan2(seen.p.x - this.p.x, this.p.z - seen.p.z) - this.yaw), -.9 * h, .9 * h)); this.pitch = ease(this.pitch, Math.atan2(seen.p.y + 1 - this.p.y, flat(seen.p, this.p)), 4, h); if (!this.fill) w.noise('servo', this.p, 1.2, 22); this.fill = Math.min(1, this.fill + h / SEE.find); if (this.fill >= 1 && !this.pause) { this.pause = SEE.again; w.spotted(this, seen); } }
    else { this.fill = Math.max(0, this.fill - h * .8); this.t += h; const to = this.base + Math.sin(this.t * Math.PI * 2 / SEE.every) * SEE.swing; this.yaw = wrap(this.yaw + clamp(wrap(to - this.yaw), -.8 * h, .8 * h)); this.pitch = ease(this.pitch, SEE.pitch, 2, h); }
  }
  sees(q) { const y = q.p.y + q.tall * .7, dx = q.p.x - this.p.x, dz = q.p.z - this.p.z, d = Math.hypot(dx, dz); if (d > SEE.range || q.p.y > this.heights[1] || q.p.y < this.heights[0]) return false; const a = wrap(Math.atan2(dx, -dz) - this.yaw), b = Math.atan2(y - this.p.y, d) - this.pitch; return Math.hypot(a * Math.cos(this.pitch), b) < SEE.wide && clear({ x: this.p.x + Math.sin(this.yaw) * .4, y: this.p.y, z: this.p.z - Math.cos(this.yaw) * .4 }, { x: q.p.x, y, z: q.p.z }); }
  pack() { const r = v => Math.round(v * 1000) / 1000; return [r(this.yaw), r(this.pitch), r(this.fill), +this.on, this.hp]; }
  show(a, b, k) { if (b.length !== 5) return false; if (a?.length !== 5) a = b; this.yaw = wrap(a[0] + wrap(b[0] - a[0]) * k); this.pitch = lerp(a[1], b[1], k); this.fill = lerp(a[2], b[2], k); this.on = !!b[3]; this.hp = b[4]; return true; }
}
export const SIGHT_OF = SEE;
