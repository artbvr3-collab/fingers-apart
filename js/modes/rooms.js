/* Rooms: a run through the pool building. Eight rooms, some of them empty and never announced as such.
   A room opens its exit once nobody is left in it; an empty one once its hiding places have been looked
   into. Whoever is knocked down starts the same room again. The weapons and the damage are in combat.js, the same for everybody. */
import { Mode } from './mode.js';
import { GUNS, HEALTH, SHIELD, STITCHER, ANVIL, damageOf, wound } from '../core/combat.js';
import { Foe, foeTune, BULLET, HEAD, HEAR } from '../core/foe.js';
import { Heal, ITEMS } from '../core/heal.js';
import { building, use, swing, Nav, SIZE } from '../core/rooms.js';
import { cast, clear, headroom } from '../core/world.js';

const TOKENS = level => level < 4 ? 1 : 2, OPEN = .45, CLOSE = 1.05, LOOK = .86, FORGIVE = .04;   // enemies that may shoot at the same time; seconds a door takes; a near miss; how near to the reticle a corner counts as looked into; metres around the body
const KINDS = [['camper', 4], ['runner', 2.5], ['pusher', 2.5]], ANVILS = .25, INSIDE = 3.6, PATIENCE = 5;   // how often each kind; the share of enemies with an Anvil; metres past a door before it shuts behind the player; seconds in a room before a pusher comes by itself
const LOOT = { empty: [2, 3], full: .6, reach: .8 }, MERCY = 3, EASE = .008;   // items in an empty room, chance of one in another, metres to pick it up; after this many knockdowns in one room it has one enemy fewer; how much easier it gets per point of health lost

export class Rooms extends Mode {
  id = 'rooms'; armed = true;
  constructor(eng, o) {
    super(eng, { length: Infinity, ...o }); const P = eng.player, level = this.level = building(this.rand, o?.place), door = level.doors[1];
    P.arms = GUNS; P.strict = true; P.weapon = STITCHER; P.ammo = GUNS.map(w => w.mag); P.hp = HEALTH; P.shield = SHIELD; P.p = { x: door.x * .4, y: 0, z: -3.2 };
    Object.assign(this, { shots: [], at: 0, tail: 0, cleared: 0, deaths: 0, taken: 0, kills: 0, time: 0, fired: 0, landed: 0, heads: 0, look: 0 }); P.mend = 0; this.heal = new Heal(P, eng.emit); this.saved = this.heal.save(); eng.enter(level); this.window();
  }
  spawn() {}                                                                  // the rooms bring their own
  retune() { super.retune(); this.foe = foeTune(this.diff.level); this.eng.tolerance = this.tune.exact + FORGIVE; }
  window() {
    const { level, tail, at } = this; use(level, tail, at); const from = level.rooms[Math.max(tail, at - 1)], to = level.rooms[at], w = Math.max(from.w, to.w); this.nav = new Nav(level.solid, -w, w, to.z0, from.z1);
  }
  /* opens the way into the next room and puts somebody there */
  next() {
    const { level } = this, room = level.rooms[++this.at]; swing(level.doors[this.at], true); this.inside = 0; if (room.i > SIZE.rooms) { this.window(); return; }
    if (!room.empty) { const n = 1 + (this.rand() < this.foe.more) + (this.rand() < this.foe.third) + (room.crowd > 0 && this.rand() < room.crowd), spots = [...room.spots]; room.cast = Array.from({ length: n }, () => ({ spot: spots.splice(Math.floor(this.rand() * spots.length), 1)[0], kind: this.pick(), weapon: this.rand() < ANVILS ? ANVIL : STITCHER })); }
    this.scatter(room); this.window(); this.people(); this.saved = { ...this.heal.save(), loot: this.level.rooms.map(r => r.loot.map(l => l.taken)) };
  }
  /* something to find: more of it where nobody waits */
  scatter(room) {
    const n = room.empty ? LOOT.empty[0] + Math.floor(this.rand() * (LOOT.empty[1] - LOOT.empty[0] + 1)) : +(this.rand() < LOOT.full), spots = [...room.spots];
    room.loot = Array.from({ length: n }, () => { const s = spots.splice(Math.floor(this.rand() * spots.length), 1)[0]; let r = this.rand() * ITEMS.reduce((a, i) => a + i.often, 0), item = 0; while ((r -= ITEMS[item].often) >= 0 && item < ITEMS.length - 1) item++; return { x: s.x, z: s.z, item, taken: false }; });
  }
  collect() { const { p } = this.eng.player; for (const r of this.level.rooms) for (const l of r.loot) if (!l.taken && Math.hypot(l.x - p.x, l.z - p.z) < LOOT.reach && this.heal.add(l.item)) { l.taken = true; this.eng.emit('pickup', { item: l.item }); } }
  pick() { let r = this.rand() * KINDS.reduce((s, k) => s + k[1], 0); for (const [kind, w] of KINDS) if ((r -= w) < 0) return kind; return 'camper'; }
  people(dying = this.eng.foes) { const { eng, level, at } = this, room = level.rooms[at], door = level.doors[at]; eng.foes = [...dying, ...(room.cast || []).map(c => new Foe(c.kind, c.spot, this.rand, { x: door.x, z: door.z }, c.weapon))]; eng.enemy = null; eng.valid = eng.on = false; }

  step(h, pressed) {
    const live = super.step(h, pressed), { eng, level } = this, P = eng.player, k = this.foe;
    for (const d of level.gates) if (d.open ? d.k < 1 : d.k > 0) { const was = d.k; d.k = d.open ? Math.min(1, d.k + h / OPEN) : Math.max(0, d.k - h / OPEN); if ((was < .6) !== (d.k < .6)) this.window(); }
    if (this.t < 0) { P.ammo = GUNS.map(w => w.mag); P.reloads = P.quicks = 0; return; }
    if (!live) return; if (!this.at) this.next(); this.heal.step(h, pressed, eng.input); if (P.down <= 0) this.collect();
    this.fly(h); if (this.fallen) { if (P.down <= 0) this.again(); }
    const noise = P.reload > 0 && !this.loading; this.loading = P.reload > 0;
    const w = { P, nav: this.nav, spots: level.rooms[this.at].spots, free: s => !eng.foes.some(f => f.spot === s), token: f => eng.foes.filter(o => o !== f && o.burst > 0).length < TOKENS(this.diff.level), shoot: (f, y) => this.shoot(f, y), reload: far => eng.emit('foeReload', { far }) };
    for (const f of eng.foes) {
      if (f.dead <= 0) { const d = Math.hypot(f.p.x - P.p.x, f.p.z - P.p.z); if (noise && d < HEAR.reload) f.hear(P.p, f.kind === 'pusher'); if (P.running && d < HEAR.run) f.hear(P.p); if (f.vis && f.met === null) f.met = this.t; }
      f.step(h, k, w);
    }
    for (const a of eng.foes) for (const b of [...eng.foes, P]) if (a !== b && a.dead <= 0 && !(b.dead > 0)) { const x = a.p.x - b.p.x, z = a.p.z - b.p.z, d = Math.hypot(x, z) || 1; if (d < .75) { const push = Math.min(.75 - d, 3 * h); a.p.x += x / d * push; a.p.z += z / d * push; } }
    if (eng.foes.some(f => f.down && f.dead <= 0)) eng.foes = eng.foes.filter(f => !(f.down && f.dead <= 0));
    this.progress(h);
  }
  progress(h) {
    const { eng, level, at } = this, P = eng.player, room = level.rooms[at];
    if (room.i > SIZE.rooms) { if (P.p.z < room.z1 - .8) this.over = true; return; }
    /* the way back is shut once the player is well inside the room before */
    if (this.tail < at - 1 && P.p.z < level.rooms[at - 1].z1 - INSIDE) { this.tail = at - 1; swing(level.doors[this.tail], false); this.window(); }
    if (P.down > 0) return; if (P.p.z < room.z1 - 1 && (this.inside += h) > PATIENCE) for (const f of eng.foes) if (f.kind === 'pusher') f.hear(P.p);
    if (!room.empty) { if (eng.foes.every(f => f.down)) this.done(); return; }
    if ((this.look -= h) > 0) return; this.look = .1; const c = eng.cam, exit = level.doors[at + 1];
    if (P.p.z < room.z1 + 1.5) for (const s of room.spots) if (!s.done) { const x = s.x - c.x, y = .8 - c.y, z = s.z - c.z, l = Math.hypot(x, y, z), near = Math.hypot(s.x - P.p.x, s.z - P.p.z) < 1.6; s.done = near || ((x * c.f.x + y * c.f.y + z * c.f.z) / l > LOOK && clear(c, { x: s.x, y: .8, z: s.z })); }
    if (room.spots.every(s => s.done) || Math.hypot(exit.x - P.p.x, exit.z - P.p.z) < 1.8) this.done();
  }
  done() { this.cleared++; this.diff.hit(1); this.eng.emit('open', {}); this.next(); }

  /* a bullet of an enemy: it flies, so whoever moves is harder to hit */
  shoot(f, y) {
    const { P, k } = { P: this.eng.player, k: this.foe }, { p } = f, far = Math.hypot(P.p.x - p.x, P.p.z - p.z) || 1, lead = k.lead * far / BULLET, wide = k.error * (f.eye < 1.2 ? 1.8 : 1) * (1 + f.speed * .12) * (1 + P.speed * .09), g = () => (this.rand() + this.rand() - 1) * 2 * wide, from = f.height - .12;
    const yaw = Math.atan2(P.p.x + P.v.x * lead - p.x, p.z - P.p.z - P.v.z * lead) + g(), rise = (P.p.y + y - from) / far + g() * .5, n = Math.hypot(1, rise), v = BULLET / n;
    this.shots.push({ x: p.x, y: from, z: p.z, vx: Math.sin(yaw) * v, vy: rise * v, vz: -Math.cos(yaw) * v, t: 0, near: false, weapon: f.weapon }); this.eng.emit('foeShot', { far, weapon: f.weapon });
  }
  fly(h) {
    const P = this.eng.player, { p } = P;
    this.shots = this.shots.filter(s => {
      const run = cast(s.x, s.y, s.z, s.vx / BULLET, s.vy / BULLET, s.vz / BULLET, BULLET * h); s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h; s.t += h;
      if (run < BULLET * h - 1e-9 || s.y < 0 || s.t > 1) return false; const off = Math.hypot(s.x - p.x, s.z - p.z), body = s.y > p.y - .05 && s.y < p.y + P.tall + .03;
      if (P.down > 0) return true; if (off < .36 && body) { if (P.dodging) return true; const head = this.atHead(s); this.wound(damageOf(s.weapon || STITCHER, head), s, head); return false; }
      if (off < CLOSE && !s.near && (s.x - p.x) * s.vx + (s.z - p.z) * s.vz > 0) { s.near = true; this.eng.emit('whiz'); } return true;
    });
  }
  /* does the way of the bullet go through the head? Taken where it passes the middle of the body */
  atHead(s) { const { p, tall } = this.eng.player, x = p.x - s.x, z = p.z - s.z, v = Math.hypot(s.vx, s.vz) || 1, run = (x * s.vx + z * s.vz) / v, y = s.y + s.vy * run / v - p.y; return Math.abs(x * s.vz - z * s.vx) / v < .15 && y > tall * (1 - HEAD) && y < tall + .03; }
  wound(n, s, head = false) {
    if (this.over) return; const P = this.eng.player, had = P.hp, { lost, broke } = wound(P, n); this.taken += Math.min(lost, had); P.hurt = 0; this.diff.miss(EASE * lost); if (broke) this.eng.emit('crack', { own: true }); this.eng.emit('hurt', { n: lost, head, from: { x: s.x - s.vx * .1, z: s.z - s.vz * .1 } });
    if (P.hp <= 0) { P.hp = HEALTH; P.shield = SHIELD; P.down = 1.5; P.sprint = false; P.want = 0; this.fallen = true; this.deaths++; this.diff.miss(2); this.eng.emit('down'); }
  }
  /* the same room, the same people, from the other side of its door and out of their sight */
  again() {
    this.fallen = false; const { eng, level, nav, at } = this, P = eng.player, door = level.doors[at], room = level.rooms[at], way = nav.field(door.x, door.z); this.shots = []; room.falls = (room.falls || 0) + 1; if (room.falls % MERCY === 0 && room.cast?.length > 1) room.cast = room.cast.slice(1); this.people([]); this.inside = 0; let best = null, score = Infinity;
    for (let c = 0; c < way.length; c++) { if (way[c] < 3) continue; if (headroom(nav.x(c % nav.w), nav.z(Math.floor(c / nav.w)), 0, .5) < 2) continue; const x = nav.x(c % nav.w), z = nav.z(Math.floor(c / nav.w)); if (z < door.z + .8 || z > door.z + 6) continue; const seen = q => clear({ x: q.x, y: 1.5, z: q.z }, { x, y: 1.1, z }, .02) || clear({ x: q.x, y: 1.5, z: q.z }, { x, y: 1.6, z }, .02), s = way[c] + (eng.foes.some(f => [f.p, f.spot, f.spot.out].some(seen)) ? 1000 : 0) + room.spots.filter(q => seen(q.out)).length * 6; if (s < score) { score = s; best = { x, z }; } }
    P.p = { x: best.x, y: 0, z: best.z }; P.v = { x: 0, y: 0, z: 0 }; P.hp = HEALTH; P.shield = SHIELD; P.hurt = 9; P.ammo = GUNS.map(w => w.mag); P.reload = P.swap = P.low = P.want = P.goal = P.spring = 0; P.grounded = true; P.go('run'); P.punch = { x: 0, y: 0 }; P.reach = null; P.heat = 0; this.heal.restore(this.saved); level.rooms.forEach((r, i) => r.loot.forEach((l, j) => { l.taken = this.saved.loot[i][j]; })); eng.face(Math.atan2(door.x - best.x, best.z - door.z)); eng.snap();
  }
  alarm() { const P = this.eng.player; for (const f of this.eng.foes) if (f.dead <= 0) f.hear(P.p); }
  hitEnemy(damage, weapon, far, head) {
    const { eng } = this, e = eng.enemy; if (this.t < 0 || this.over || e.dead > 0) return; this.fired++; this.landed++; this.alarm(); if (head) this.heads++; if (wound(e, damageOf(weapon, head)).broke) eng.emit('crack', { at: { ...e.p } }); if (e.hp > 0) return;
    e.dead = .7; e.down = 1; e.burst = 0; this.kills++; this.time += this.t - (e.met ?? this.t); this.diff.hit(1.6); eng.emit('kill', { at: { ...e.p } });
  }
  missed() { if (this.t < 0 || this.over) return; this.fired++; this.alarm(); }
  get score() { return `Room ${Math.min(SIZE.rooms, Math.max(1, this.at))} of ${SIZE.rooms}`; }
  get clock() { return Math.max(0, this.t); }
  result() { const P = this.eng.player, { cleared, deaths, taken, kills, fired, landed, heads } = this; return { ...super.result(), place: this.level.place, rooms: cleared, of: SIZE.rooms, deaths, taken: Math.round(taken), kills, fired, landed, heads, reloads: P.reloads, quicks: P.quicks, used: this.heal.used, healed: Math.round(this.heal.healed), pace: kills ? this.time / kills : null }; }
}
