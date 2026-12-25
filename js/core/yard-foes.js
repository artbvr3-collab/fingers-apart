/* The people of the Freight Yard and how two machines see the same ones (notes/yard.md). The page of the host runs them (`Hand`, `Sniper`: enemies like everywhere,
   foe.js, who choose between two players); the guest shows them a moment in the past (`Puppet`) out of the pictures that come some twenty times a
   second (`Film`), and says whom it has hit. No DOM, no network: what comes from the other machine goes through cleanScene.
     CREWS: who stands where, by hand: a fight is hard because of the places, never because of numbers. `id` is what the record calls them (yard-log.js: gone) */
import { Foe } from './foe.js';
import { STITCHER, ANVIL, TORO, FERRO, GUNS } from './combat.js';
import { FEEL } from './player.js';
import { TOP } from './freight.js';
import { UP } from './site.js';
import { cast } from './world.js';
import { clamp, ease, lerp, wrap } from './util.js';

/* kind, gun, area, the place they keep to (x, v, y: the nearest hiding place of the area) and the point they look at */
export const FOLK = [
  { id: 1, crew: 'ware', kind: 'camper', weapon: STITCHER, zone: 'yard-ware', at: [-24, 56.4, UP], watch: [-38, 36] },
  { id: 2, crew: 'ware', kind: 'runner', weapon: STITCHER, zone: 'yard-ware', at: [-36, 49.6, 0], watch: [-40, 34] },
  { id: 3, crew: 'ware', kind: 'pusher', weapon: TORO, zone: 'yard-ware', at: [-39.4, 69.6, 0], watch: [-40, 50] },
  { id: 4, crew: 'roam', kind: 'runner', weapon: STITCHER, zone: 'yard-lane', at: [-20, 76, 0], watch: [-16, 60] },
  { id: 5, crew: 'roam', kind: 'pusher', weapon: ANVIL, zone: 'yard-lane', at: [-14.6, 85, 0], watch: [-16, 60] },
  { id: 6, crew: 'control', kind: 'camper', weapon: ANVIL, zone: 'yard-control', at: [-9, 69, TOP], watch: [9, 71] },
  { id: 7, crew: 'control', kind: 'pusher', weapon: TORO, zone: 'yard-control', at: [7.6, 71, TOP], watch: [-10, 71] },
  { id: 8, crew: 'control', kind: 'runner', weapon: STITCHER, zone: 'yard-control', at: [8.5, 73.8, TOP], watch: [0, 70] },
  { id: 9, crew: 'call', kind: 'pusher', weapon: STITCHER, zone: 'yard-lane', at: [-17.4, 101.4, 0], watch: [-16.5, 80], free: true, when: l => l.call > 0 },
  { id: 10, crew: 'call', kind: 'runner', weapon: ANVIL, zone: 'yard-lane', at: [-15.6, 101.4, 0], watch: [-16.5, 80], free: true, when: l => l.call > 0 },
  { id: 11, crew: 'sniper', kind: 'camper', weapon: FERRO, zone: 'yard-roofs', at: [20.35, 52, TOP], watch: [0, 40], free: true, sniper: true },
];
export const here = (log, c) => log.tune.foes && !log.gone.includes(c.id) && (!c.when || c.when(log));
/* after a knockdown of both: whoever was beaten out of a crew that is not beaten yet */
export const again = log => FOLK.filter(c => log.gone.includes(c.id) && FOLK.some(o => o.crew === c.crew && !log.gone.includes(o.id))).map(c => c.id);
/* where somebody of the table stands: a hiding place of the area, or a place of his own */
export const post = (c, zone) => { const [x, v, y] = c.at, p = { x, y, z: -v }; return c.free ? { ...p, out: p, zone: zone.id } : zone.spots.reduce((a, s) => Math.hypot(s.x - x, (s.y || 0) - y, s.z + v) < Math.hypot(a.x - x, (a.y || 0) - y, a.z + v) ? s : a); };

/* One of the players, as the enemies know them. who: the own player (player.js) or the figure of the other one (mate.js); gone(): not to be seen or hurt at all */
export class Prey {
  loading = false;
  constructor(who, gone) { this.who = who; this.gone = gone; }
  get p() { return this.who.p; } get v() { return this.who.v; } get yaw() { return this.who.yaw; } get speed() { return this.who.speed; } get running() { return this.who.running; } get reload() { return this.who.reload; }
  get down() { return this.gone() ? 1 : +this.who.down || 0; }
  get tall() { const { who } = this; return who.tall ?? (who.state === 'roll' || who.state === 'slide' ? FEEL.low : lerp(FEEL.tall, FEEL.squat, who.low || 0)); }
}

const DARK = 15, TWICE = .25, KEEP = 4, BLAME = 14, LONG = 3;   // metres anybody is seen under the open sky without the floodlights; seconds between two choices; metres somebody has to be nearer to be chosen instead; metres less for whoever has just hurt him, and for how many seconds
/* an enemy who chooses whom he is after, and sees less in the dark. w: that of foe.js and { preys, dark(a, b) } */
export class Hand extends Foe {
  prey = null; choice = 0; blame = null; since = 9;
  look(P, w) { if (w.dark?.(this.p, P.p) && Math.hypot(P.p.x - this.p.x, P.p.z - this.p.z) > (this.range ?? DARK)) { this.blind = 0; return false; } return super.look(P, w); }
  hurtBy(prey) { this.blame = prey; this.since = 0; this.choice = 0; }
  pick(h, w) {
    this.since += h; if ((this.choice -= h) > 0 && this.prey && this.prey.down <= 0) return this.prey; this.choice = TWICE * (.8 + .4 * this.rand()); const up = w.preys.filter(q => q.down <= 0); if (up.length < 2) return this.prey = up[0] || this.prey || w.preys[0];
    const { aim, blind } = this; let best = null, score = Infinity; for (const q of up) { const s = Math.hypot(q.p.x - this.p.x, (q.p.y - this.p.y) * 2, q.p.z - this.p.z) + (this.look(q, w) ? 0 : 40) - (q === this.prey ? KEEP : 0) - (q === this.blame && this.since < LONG ? BLAME : 0); if (s < score) { score = s; best = q; } }
    this.aim = aim; this.blind = blind; if (best !== this.prey) { this.prey = best; this.eye = 0; } return best;
  }
}

/* The one on the rails of the crane. He says what he is going to do: a thin beam finds somebody, follows him, stands still for a moment, then he shoots
   along it. Without the floodlights he sees no further than RANGE. Hit, he crouches and goes to his other place. */
export const BEAM = { time: 1.5, lock: .32, rest: 2.3, turn: 1.5, damage: 64, wide: .34, range: 20, posts: [52, 34.4] };
export class Sniper extends Hand {
  sniper = true; range = BEAM.range; charge = 0; still = 1; post = 0; moving = false; shy = 0;
  hit() { super.hit(); if (!this.moving) { this.moving = true; this.post = 1 - this.post; this.charge = 0; } }
  step(h, k, w) {
    if (this.dead > 0 || this.daze > 0) { this.charge = 0; return super.step(h, k, w); } this.kick = ease(this.kick, 0, 9, h); this.time += h; const P = this.pick(h, w); w.P = P;
    if ((this.tick -= h) <= 0) { this.tick += 1 / 30; this.see = P.down <= 0 && this.look(P, w); if (this.see) { this.alert = true; this.at = { ...P.p }; this.lost = 0; } } this.lost += h; const { p, v } = this, goal = -BEAM.posts[this.post], off = goal - p.z;
    if (this.moving) { const s = clamp(off * 6, -3.4, 3.4); v.z = ease(v.z, s, 10, h); p.z += v.z * h; this.yaw = this.body = wrap(this.yaw + clamp(wrap((off < 0 ? 0 : Math.PI) - this.yaw), -7 * h, 7 * h)); this.stride += Math.abs(v.z) * h; this.low = Math.max(0, this.low - h * 3); if (Math.abs(off) < .15) { this.moving = false; v.z = 0; this.still = .8; } this.charge = 0; this.fit(); return; }
    this.still = Math.max(0, this.still - h); const hide = this.still > .6; this.low = clamp(this.low + (hide ? h / .3 : -h / .35), 0, 1); const locked = this.charge > 1 - BEAM.lock / BEAM.time, to = this.see ? this.to(P.p) : this.at && this.lost < 6 ? this.to(this.at) : this.to(this.watch) + Math.sin(this.time * .35) * .8, turn = wrap(to - this.yaw);
    const from = p.y + this.height, far = Math.hypot(P.p.x - p.x, P.p.z - p.z); if (!locked) { this.yaw = this.body = wrap(this.yaw + clamp(turn, -BEAM.turn * h, BEAM.turn * h)); this.pitch = ease(this.pitch, this.see ? Math.atan2(P.p.y + Math.min(1.15, P.tall * .7) - from, far) : -.25, 8, h); }
    if (this.see && !this.still && Math.abs(turn) < .3 || locked) { const was = this.charge; this.charge += h / BEAM.time; if (was <= 1 - BEAM.lock / BEAM.time && this.charge > 1 - BEAM.lock / BEAM.time) w.warn?.(this); } else this.charge = Math.max(0, this.charge - h * 1.6);
    if (this.charge >= 1) { this.charge = 0; this.still = BEAM.rest; this.kick = 1; w.snipe?.(this); } this.fit();
  }
  fit() { this.shape.to = lerp(1.55, 1, this.low); this.shape.mid = lerp(1.1, .7, this.low); }
}
/* the line he shoots along, from a figure on either machine: { from, dir, far } */
export function beamOf(f) { const c = Math.cos(f.pitch), dir = { x: Math.sin(f.yaw) * c, y: Math.sin(f.pitch), z: -Math.cos(f.yaw) * c }, from = { x: f.p.x + dir.x * .5, y: f.p.y + f.height, z: f.p.z + dir.z * .5 }; return { from, dir, far: cast(from.x, from.y, from.z, dir.x, dir.y, dir.z, 90) }; }
/* does it go through this body? */
export function struckBy({ from, dir, far }, P) { const q = { x: P.p.x - from.x, y: P.p.y + P.tall * .6 - from.y, z: P.p.z - from.z }, s = q.x * dir.x + q.y * dir.y + q.z * dir.z; if (s < 0 || s > far + .4) return false; const y = from.y + dir.y * s - P.p.y; return Math.hypot(q.x - dir.x * s, q.z - dir.z * s) < BEAM.wide && y > -.05 && y < P.tall + .05; }

/* ---- the same people on the other machine ---- */
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, BITS = ['reload', 'daze', 'burst', 'sniper', 'moving'];
export const photo = f => [f.from.id, r2(f.p.x), r2(f.p.y), r2(f.p.z), r3(f.yaw), r3(f.pitch), r2(f.low), f.weapon, BITS.reduce((n, b, i) => n | (f[b] ? 1 << i : 0), 0), Math.ceil(f.hp), Math.ceil(Math.max(0, f.shield)), r2(f.kick), r2(f.charge || 0), r2(f.v.x), r2(f.v.z)];
const LIMIT = [[0, 99], [-60, 60], [-6, 14], [-112, 12], [-7, 7], [-2, 2], [0, 1], [0, 3], [0, 31], [-999, 1000], [0, 1000], [0, 1], [0, 1.1], [-40, 40], [-40, 40]];
const figure = q => Array.isArray(q) && q.length === LIMIT.length && q.every((v, i) => Number.isFinite(v) && v >= LIMIT[i][0] && v <= LIMIT[i][1]) && Number.isInteger(q[0]) && Number.isInteger(q[7]) && !!GUNS[q[7]];
/* { t, f: the figures, and what else moves, each a flat list of numbers by its name (m) } or null */
export function cleanScene(q) {
  if (!q || !Number.isFinite(q.t) || !Array.isArray(q.f) || q.f.length > 24 || !q.f.every(figure)) return null; const m = {}; if (q.m && typeof q.m === 'object') for (const [k, v] of Object.entries(q.m).slice(0, 12)) if (Array.isArray(v) && v.length < 80 && v.every(n => Number.isFinite(n) && Math.abs(n) < 1e4)) m[k] = v; return { t: q.t, f: q.f, m };
}
/* The pictures of the other machine, shown LATE seconds behind the newest one, by the own clock. A clock that jumps (a reload, a pause) begins anew */
const LATE = .1, LEAP = .6;
export class Film {
  list = []; base = null; now = null;
  take(q, clock) { const last = this.list.at(-1); if (last && q.t <= last.t) { if (last.t - q.t < 2) return false; this.list = []; this.base = null; } const off = clock - q.t; if (this.base === null || Math.abs(off - this.base) > LEAP) { this.base = off; this.now = null; this.list = []; } this.base = Math.min(off, this.base + .0008); this.list.push(q); if (this.list.length > 40) this.list.shift(); return true; }
  /* { a, b, k: between the two } at this moment, or null; b is the newer one */
  at(clock) { const { list } = this; if (!list.length) return null; const want = clock - this.base - LATE; this.now = this.now === null || Math.abs(want - this.now) > .4 ? want : Math.max(this.now, want); while (list.length > 2 && list[1].t <= this.now) list.shift(); const a = list[0], b = list[1] || a; return { a, b, k: b === a ? 0 : clamp((this.now - a.t) / (b.t - a.t), 0, 1) }; }
}
/* somebody who is run by the other machine: only the place, the shape and what figure() reads */
export class Puppet extends Foe {
  puppet = true; charge = 0;
  constructor(id) { super('runner', { x: 0, z: 0, out: { x: 0, z: 0 } }, () => .5, { x: 0, z: -1 }); this.id = id; this.from = { id }; this.alert = true; }
  step() {} hear() {} hit() {} stun() {}
  show(a, b, k, h) {
    const f = i => lerp(a[i], b[i], k), far = Math.hypot(b[1] - a[1], b[2] - a[2], b[3] - a[3]) > 4; this.p.x = far ? b[1] : f(1); this.p.y = far ? b[2] : f(2); this.p.z = far ? b[3] : f(3); this.yaw = this.body = wrap(a[4] + wrap(b[4] - a[4]) * k); this.pitch = f(5); this.low = f(6); this.weapon = b[7]; BITS.forEach((n, i) => { this[n] = b[8] & 1 << i ? 1 : 0; }); this.hp = b[9]; this.shield = b[10]; this.kick = Math.max(b[11] > a[11] ? b[11] : f(11), 0); this.charge = b[12] < a[12] ? b[12] : f(12); this.v.x = f(13); this.v.z = f(14);
    this.stride += this.speed * h; this.time += h; this.shape.to = lerp(1.55, 1, this.low); this.shape.mid = lerp(1.1, .7, this.low);
  }
}
/* the puppets as this moment of the film has them; gives the new list */
export function show(foes, { a, b, k }, h, fallen) {
  const was = new Map(a.f.map(q => [q[0], q])), out = foes.filter(p => !p.puppet || p.dead > 0); for (const q of b.f) { if (fallen.has(q[0])) continue; const p = foes.find(f => f.puppet && f.id === q[0] && f.dead <= 0) || new Puppet(q[0]); p.show(was.get(q[0]) || q, q, k, h); out.push(p); } return out;
}
