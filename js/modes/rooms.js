/* Rooms: a run through the pool building. Eight rooms, some of them empty and never announced as such.
   A room opens its exit once nobody is left in it; an empty one once its hiding places have been looked
   into. Whoever is knocked down starts the same room again. The weapons and the damage are in combat.js, the same for everybody. */
import { Fight, MERCY } from './fight.js';
import { GUNS } from '../core/combat.js';
import { Foe } from '../core/foe.js';
import { building, use, swing, Nav, SIZE } from '../core/rooms.js';
import { clear, headroom } from '../core/world.js';

const OPEN = .45, LOOK = .86, INSIDE = 3.6, PATIENCE = 5;   // seconds a door takes; how near to the reticle a corner counts as looked into; metres past a door before it shuts behind the player; seconds in a room before a pusher comes by itself
const LOOT = { empty: [2, 3], full: .6 };   // items in an empty room, chance of one in another

export class Rooms extends Fight {
  constructor(eng, o) {
    super(eng, o); const P = eng.player, level = this.level = building(this.rand, o?.place), door = level.doors[1];
    P.p = { x: door.x * .4, y: 0, z: -3.2 };
    Object.assign(this, { at: 0, tail: 0, cleared: 0, look: 0 }); eng.enter(level); this.window();
  }
  window() {
    const { level, tail, at } = this; use(level, tail, at); const from = level.rooms[Math.max(tail, at - 1)], to = level.rooms[at], w = Math.max(from.w, to.w); this.nav = new Nav(level.solid, -w, w, to.z0, from.z1);
  }
  /* opens the way into the next room and puts somebody there */
  next() {
    const { level } = this, room = level.rooms[++this.at]; swing(level.doors[this.at], true); this.inside = 0; if (room.i > SIZE.rooms) { this.window(); return; }
    if (!room.empty) { const n = 1 + (this.rand() < this.foe.more) + (this.rand() < this.foe.third) + (room.crowd > 0 && this.rand() < room.crowd), spots = [...room.spots]; room.cast = Array.from({ length: n }, () => ({ spot: spots.splice(Math.floor(this.rand() * spots.length), 1)[0], ...this.pick() })); }
    this.scatter(room); this.window(); this.people(); this.saved = { ...this.heal.save(), loot: this.level.rooms.map(r => r.loot.map(l => l.taken)) };
  }
  get loot() { return this.level.rooms.flatMap(r => r.loot); }
  /* something to find: more of it where nobody waits */
  scatter(room) {
    const n = room.empty ? LOOT.empty[0] + Math.floor(this.rand() * (LOOT.empty[1] - LOOT.empty[0] + 1)) : +(this.rand() < LOOT.full), spots = [...room.spots];
    room.loot = Array.from({ length: n }, () => { const s = spots.splice(Math.floor(this.rand() * spots.length), 1)[0]; return { x: s.x, z: s.z, item: this.thing(), taken: false }; });
  }
  people(dying = this.eng.foes) { const { eng, level, at } = this, room = level.rooms[at], door = level.doors[at]; eng.foes = [...dying, ...(room.cast || []).map(c => new Foe(c.kind, c.spot, this.rand, { x: door.x, z: door.z }, c.weapon))]; eng.enemy = null; eng.valid = eng.on = false; }

  step(h, pressed) {
    const live = super.step(h, pressed), { eng, level } = this, P = eng.player;
    for (const d of level.gates) if (d.open ? d.k < 1 : d.k > 0) { const was = d.k; d.k = d.open ? Math.min(1, d.k + h / OPEN) : Math.max(0, d.k - h / OPEN); if ((was < .6) !== (d.k < .6)) this.window(); }
    if (this.t < 0) { P.ammo = GUNS.map(w => w.mag); P.reloads = P.quicks = 0; return; }
    if (!live) return; if (!this.at) this.next(); this.heal.step(h, pressed, eng.input); if (P.down <= 0) this.collect();
    this.fly(h); if (this.fallen) { if (P.down <= 0) this.again(); }
    this.act(h, { nav: this.nav, spots: level.rooms[this.at].spots });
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

  /* the same room, the same people, from the other side of its door and out of their sight */
  again() {
    this.fallen = false; const { eng, level, nav, at } = this, door = level.doors[at], room = level.rooms[at], way = nav.field(door.x, door.z); this.shots = []; room.falls = (room.falls || 0) + 1; if (room.falls % MERCY === 0 && room.cast?.length > 1) room.cast = room.cast.slice(1); this.people([]); this.inside = 0; let best = null, score = Infinity;
    for (let c = 0; c < way.length; c++) { if (way[c] < 3) continue; if (headroom(nav.x(c % nav.w), nav.z(Math.floor(c / nav.w)), 0, .5) < 2) continue; const x = nav.x(c % nav.w), z = nav.z(Math.floor(c / nav.w)); if (z < door.z + .8 || z > door.z + 6) continue; const seen = q => clear({ x: q.x, y: 1.5, z: q.z }, { x, y: 1.1, z }, .02) || clear({ x: q.x, y: 1.5, z: q.z }, { x, y: 1.6, z }, .02), s = way[c] + (eng.foes.some(f => [f.p, f.spot, f.spot.out].some(seen)) ? 1000 : 0) + room.spots.filter(q => seen(q.out)).length * 6; if (s < score) { score = s; best = { x, z }; } }
    level.rooms.forEach((r, i) => r.loot.forEach((l, j) => { l.taken = this.saved.loot[i][j]; })); this.stand({ x: best.x, y: 0, z: best.z }, Math.atan2(door.x - best.x, best.z - door.z));
  }
  get score() { return `Room ${Math.min(SIZE.rooms, Math.max(1, this.at))} of ${SIZE.rooms}`; }
  result() { return { ...super.result(), place: this.level.place, rooms: this.cleared, of: SIZE.rooms }; }
}
