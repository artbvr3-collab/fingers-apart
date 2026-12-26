/* A site (core/site.js): areas on several floors, cleared in any order. An area is clear when nobody of it is
   left; a quiet one, never announced as such, when most of its hiding places have been looked into. When all are clear the
   gate `exit` opens, the last crew comes in through it, and behind it the run is over.
   A knockdown starts one area over: the one of whoever shot, and the one the player fell in. Clear areas stay clear,
   in the others whoever is down stays down, and the player gets up at the nearest checkpoint nobody can see. `way` leads: to the nearest area that is not clear, inside one of them
   only after a while without anybody in sight. `place`: which site, one of core/sites.js. */
import { Fight } from './fight.js';
import { GUNS, BLAST, blastAt, spare, wound } from '../core/combat.js';
import { Foe, TALL } from '../core/foe.js';
import { Floors, CELL } from '../core/nav.js';
import { Crew, mix } from '../core/squad.js';
import { site, close, zoneAt } from '../core/site.js';
import { siteOf } from '../core/sites.js';
import { ITEMS, FRAG, SMOKE } from '../core/heal.js';
import { lerp, rng } from '../core/util.js';
import { Nades } from '../core/nades.js';
import { Hook } from '../core/hook.js';
import { SNAP } from '../core/rope.js';
import { cast, clear } from '../core/world.js';

const OPEN = .45, HEARD = [16, 9], SEARCHED = .6, LOST = 7, COME = 20, SPARE = 8, PUSH = 6, HINT = 8;   // seconds a gate takes; metres a shot is heard in the same area and in another one; share of the hiding places of a quiet area; seconds without a contact until `way` shows the last ones, until they come; metres another area must be nearer to become the next; seconds in an area before a pusher comes by itself, and between two such hints
const QUIET = [1, 2], LOOT = { quiet: [2, 3], other: .75, nade: .25 }, APART = 7;   // quiet areas in a run; things in them, chance of one elsewhere, the same for a grenade; metres from a checkpoint to the nearest enemy

export class Site extends Fight {
  constructor(eng, o) {
    super(eng, o); const plan = this.plan = siteOf(o?.place) || siteOf('factory'), level = this.level = site(plan, this.rand); eng.player.p = { ...plan.start }; eng.enter(level);
    Object.assign(this, { nav: new Floors(level), cleared: 0, final: null, way: null, look: 0, idle: 0, inside: 0, next: null, nades: new Nades(eng, this.heal), hook: new Hook(eng, this.heal), blasted: 0 }); this.hook.noise = () => this.near(SNAP.noise); this.nades.blast = (at, n) => this.blast(at, n); this.fill(); this.crew = new Crew(level, this.nav, this.rand); this.people([]); this.save();
  }
  get items() { return ITEMS.length; }
  get loot() { return this.level.loot; }
  /* the id of the area a point lies in */
  at(p) { return zoneAt(this.level.zones, p); }
  /* who waits where and what lies around */
  fill() {
    const { level, plan } = this, r = this.rand, any = a => a[Math.floor(r() * a.length)], quiet = new Set(), n = QUIET[0] + Math.floor(r() * (QUIET[1] - QUIET[0] + 1)); while (quiet.size < n) { const z = any(level.zones); if (!plan.loud.includes(z.id)) quiet.add(z); }
    for (const z of level.zones) {
      z.quiet = quiet.has(z); const many = z.quiet ? 0 : Math.max(z.few || 1, 1 + (r() < this.foe.more) + (r() < this.foe.third) + (r() < z.crowd)), spots = [...z.spots]; z.cast = Array.from({ length: many }, () => ({ zone: z, spot: spots.splice(Math.floor(r() * spots.length), 1)[0], watch: any(z.doors), ...this.pick() }));
      const at = plan.shelves.map(([x, v, y]) => ({ x, y, z: -v })).filter(p => this.at(p) === z.id), things = z.quiet ? LOOT.quiet[0] + Math.floor(r() * (LOOT.quiet[1] - LOOT.quiet[0] + 1)) : +(r() < LOOT.other); for (let i = 0; i < things && at.length; i++) level.loot.push({ ...at.splice(Math.floor(r() * at.length), 1)[0], item: this.thing(), taken: false });
    }
    mix(level.zones, rng(7 + Math.floor(level.zones.reduce((n, z) => z.cast.reduce((a, c) => (a * 13 + Math.round(Math.abs(c.spot.x * 31 + c.spot.z * 17))) % 1e6, n), 1))));
    /* grenades have their own dice, so that the rest of a run stays what its seed makes of it: one in every quiet area (somewhere else when its shelves are full), elsewhere now and then */
    const own = rng(1 + level.loot.reduce((n, l) => n * 7 + l.item + Math.round(Math.abs(l.x * 31 + l.z * 17)), level.zones.reduce((n, z) => n * 5 + z.cast.length, 1)) % 1e6);
    for (const z of level.zones) if (z.quiet || own() < LOOT.nade) { const free = plan.shelves.map(([x, v, y]) => ({ x, y, z: -v })).filter(p => !level.loot.some(l => l.x === p.x && l.z === p.z && l.y === p.y)), here = free.filter(p => this.at(p) === z.id), at = here.length || !z.quiet ? here : free; if (at.length) level.loot.push({ ...at[Math.floor(own() * at.length)], item: own() < .55 ? FRAG : SMOKE, taken: false }); }
  }
  people(dying = this.eng.foes) {
    this.crew.reset(); this.hint = 0;
    const { eng, level } = this, cast = (this.final || level.zones.filter(z => !z.clear).flatMap(z => z.cast)).filter(c => !c.gone);
    eng.foes = [...dying, ...cast.map(c => { const f = new Foe(c.kind, c.spot, this.rand, c.watch, c.weapon); f.zone = c.zone; f.from = c; f.spots = c.zone.spots; f.hunt = !!this.final; return f; })]; eng.enemy = null; eng.valid = eng.on = false;
  }
  save() { this.saved = { ...this.heal.save(), loot: this.loot.map(l => l.taken) }; }
  swing(open, ...gates) { for (const g of gates) g.open = open; }

  step(h, pressed) {
    const live = super.step(h, pressed), { eng, level } = this, P = eng.player;
    for (const g of level.gates) if (g.open ? g.k < 1 : g.k > 0) { const was = g.k; g.k = g.open ? Math.min(1, g.k + h / OPEN) : Math.max(0, g.k - h / OPEN); if ((was < .6) !== (g.k < .6)) { close(level); this.nav.gates(); } }
    if (this.t < 0) { P.ammo = GUNS.map(w => w.mag); P.reloads = P.quicks = 0; if ((this.look -= h) < 0) { this.look = .2; this.lead(); } return; }
    if (!live) return; level.gates.find(g => g.id === 'start').open = true; this.heal.step(h, pressed, eng.input); this.nades.step(h, pressed, eng.input); this.hook.step(h, pressed, eng.input); if (P.down <= 0) this.collect();
    this.fly(h); if (this.fallen && P.down <= 0) this.again();
    this.crew.step(h, P, eng.foes, this.foe); this.act(h, { nav: this.nav, crew: this.crew, spots: [], frags: this.nades.live.filter(n => n.i === FRAG), clouds: level.clouds }); this.progress(h);
  }
  progress(h) {
    const { eng, level, plan } = this, P = eng.player, c = eng.cam; if (P.down > 0) return; const alive = eng.foes.filter(f => !f.down);
    if (this.final && (this.hint -= h) <= 0) { this.hint = HINT / 2; for (const f of alive) f.hear(P.p); }   // the last crew keeps coming
    if (this.final) { if (!alive.length && P.p.z < plan.yard.z + 1.6) { this.over = true; return; } }
    else for (const z of level.zones) if (!z.clear && !z.quiet && !alive.some(f => f.zone === z)) this.done(z);
    this.idle = alive.some(f => f.vis) ? 0 : this.idle + h; if ((this.look -= h) > 0) return; this.look = .1;
    const here = level.zones.find(z => z.id === this.at(P.p)); this.inside = here === this.here ? this.inside + .1 : 0; this.here = here;
    if (here && !here.clear) {
      if (here.quiet) { let n = 0; for (const s of here.spots) { if (!s.done) { const x = s.x - c.x, y = s.y + .8 - c.y, q = s.z - c.z, l = Math.hypot(x, y, q); s.done = Math.hypot(s.x - P.p.x, s.z - P.p.z) < 1.6 || ((x * c.f.x + y * c.f.y + q * c.f.z) / l > .86 && clear(c, { x: s.x, y: s.y + .8, z: s.z })); } n += s.done; } if (n >= here.spots.length * SEARCHED) this.done(here); }
      const near = a => a.sort((p, q) => Math.hypot(p.p.x - P.p.x, p.p.z - P.p.z) - Math.hypot(q.p.x - P.p.x, q.p.z - P.p.z))[0], mine = alive.filter(f => f.zone === here && !f.hid), quiet = Math.min(this.idle, this.inside);
      if (this.inside > PUSH && (this.hint -= .1) <= 0) {   // now and then somebody hears where the player is; nobody has to be hunted for
        this.hint = HINT; for (const f of mine) if (f.kind === 'pusher') f.hear(P.p);
        if (quiet > COME) { const f = near(mine.filter(q => q.kind !== 'rat')) || quiet > COME * 2 && near(mine); if (f) { f.kind = 'pusher'; f.strike = f.mute = false; f.hear(P.p, true); } }
      }
    }
    this.lead();
  }
  done(z) {
    if (z.clear) return; const { level } = this; z.clear = true; this.cleared++; this.swing(true, ...level.gates.filter(g => g.from === z.id || g.to === z.id)); const left = level.zones.filter(q => !q.clear).length; this.eng.emit('open', { area: z.name, left });
    if (!left) { const n = 2 + (this.rand() < this.foe.third), { crew, yard } = this.plan, zone = level.zones.find(q => q.id === crew.zone); this.final = Array.from({ length: n }, (_, i) => { const p = { x: crew.at[i], y: yard.y, z: yard.z - .6 }; return { ...this.pick(), kind: i === 1 ? 'runner' : 'pusher', zone, watch: { ...crew.watch }, spot: { ...p, out: p } }; }); this.people(); for (const f of this.eng.foes) f.hear(this.eng.player.p); this.swing(true, level.gates.find(g => g.id === 'exit')); this.eng.emit('gate'); }
    this.next = null; this.save();
  }
  /* metres to walk from the player to a point, Infinity without a way */
  walk(p, from = this.eng.player.p) { const f = this.nav.field(p.x, p.z, p.y), c = this.nav.cell(from.x, from.z, from.y); return c < 0 || f[c] < 0 ? Infinity : f[c] * CELL; }
  /* the arrow to a place, at the farthest point of the way that can be walked to in a straight line; when no way is open to it now, straight there.
     guide(to) of a level: { nav, via: a point to go to first, or null }, where players get to more places than those who are after them */
  wayTo(name, to) {
    const { eng: { player: { p } } } = this, { nav, via } = this.guide?.(to) || { nav: this.nav, via: null }, end = via || to, rise = Math.abs(to.y - p.y) > 1.5 ? Math.sign(to.y - p.y) : 0, f = nav.field(end.x, end.z, end.y), c = nav.cell(p.x, p.z, p.y), far = c < 0 || f[c] < 0 ? Infinity : f[c] * CELL + (via ? Math.hypot(to.x - via.x, to.y - via.y, to.z - via.z) : 0);
    if (!Number.isFinite(far)) { this.way = { name, to, x: to.x, z: to.z, far: Math.hypot(to.x - p.x, to.y - p.y, to.z - p.z), rise }; return; }
    let q = p, seen = null; for (let i = 0; i < 30; i++) { const n = nav.ahead(f, q.x, q.z, q.y); if (!n) break; q = n; if (i < 2 || nav.direct(p, q)) seen = q; else break; } seen ||= end; this.way = { name, to, x: seen.x, z: seen.z, far, rise };
  }
  /* { name, to, x, z: a point some steps ahead on the way, far, rise } or null */
  lead() {
    const { eng, level, nav } = this, { p } = eng.player; let to = null, name = '';
    if (this.final) { const f = eng.foes.find(q => !q.down); to = f && this.idle > LOST ? f.p : this.plan.yard; name = 'Way out'; }
    else {
      const here = level.zones.find(z => z.id === this.at(p) && !z.clear);
      if (here) { name = here.name; this.next = here; if (Math.min(this.idle, this.inside) > LOST) { const all = (here.quiet ? here.spots.filter(s => !s.done) : eng.foes.filter(f => f.zone === here && !f.down).map(f => f.p)).map(q => [this.walk(q), q]).sort((a, b) => a[0] - b[0]); to = all[0]?.[1] || null; } }
      else { const open = level.zones.filter(z => !z.clear).map(z => [this.walk(z.at) - (z === this.next ? SPARE : 0), z]).sort((a, b) => a[0] - b[0]); if (open.length) { this.next = open[0][1]; to = this.next.at; name = this.next.name; } }
    }
    if (!to) { this.way = name ? { name, to: null, here: true } : null; return; }
    const f = nav.field(to.x, to.z, to.y); let q = p; for (let i = 0; i < 4; i++) q = nav.ahead(f, q.x, q.z, q.y) || q; this.way = { name, to, x: q.x, z: q.z, far: this.walk(to), rise: Math.abs(to.y - p.y) > 1.5 ? Math.sign(to.y - p.y) : 0 };
  }
  /* on the feet again at the nearest place that is out of sight */
  again() {
    this.fallen = false; const { eng, level, nav } = this, { p } = eng.player, by = this.final ? null : this.killer?.zone; this.shots = []; this.nades.clear(); this.hook.clear();
    for (const c of this.final || level.zones.filter(z => z === by || z.id === this.at(p)).flatMap(z => z.cast)) c.gone = false;
    this.people([]); this.loot.forEach((l, i) => { l.taken = this.saved.loot[i]; });
    const from = { ...p }, at = this.checkpoint(from); this.stand({ ...at }, 0); this.idle = this.inside = 0; this.lead(); const w = this.way; if (w?.to) eng.face(Math.atan2(w.x - at.x, at.z - w.z)); else { const q = nav.ahead(nav.field(from.x, from.z, from.y), at.x, at.z, at.y); if (q) eng.face(Math.atan2(q.x - at.x, at.z - q.z)); }
  }
  checkpoint(from) {
    const { eng, level } = this, eyes = eng.foes.flatMap(f => [f.spot, f.spot.out]); let best = level.checkpoints[0], score = Infinity;
    for (const c of level.checkpoints) { const far = this.walk(from, c); if (far === Infinity) continue; const near = Math.min(...eyes.map(e => Math.hypot(e.x - c.x, (e.y - c.y) * 2, e.z - c.z))), seen = eyes.some(e => clear({ x: e.x, y: e.y + 1.5, z: e.z }, { x: c.x, y: c.y + 1.1, z: c.z }) || clear({ x: e.x, y: e.y + 1.5, z: e.z }, { x: c.x, y: c.y + 1.6, z: c.z })), s = far + (seen ? 1000 : 0) + (near < APART ? 500 : 0) + (this.final && this.at(c) === this.plan.crew.zone ? 300 : 0); if (s < score) { score = s; best = c; } }
    return best;
  }
  fell(e, head) { super.fell(e, head); if (e.from) e.from.gone = true; }
  /* what a blast there does to a body here */
  dealt(at, p, tall) {
    const from = { ...at, y: at.y + Math.min(.15, cast(at.x, at.y, at.z, 0, 1, 0, .2) * .7) }; let best = Infinity; for (const k of [.06, .6, .92]) { const q = { x: p.x, y: p.y + tall * k, z: p.z }, d = Math.hypot(q.x - from.x, q.y - from.y, q.z - from.z); if (d < best && clear(from, q)) best = d; } return blastAt(best);
  }
  /* A frag has gone off. Returns how many enemies it hit. Walls, floors and crates protect, glass does not, as with bullets. It is not a shot: hits and misses stay what they were. */
  blast(at) {
    const { eng } = this, P = eng.player; if (this.t < 0 || this.over) return;
    let hits = 0; for (const e of eng.foes) if (e.dead <= 0 && !e.mate) { const n = this.dealt(at, e.p, lerp(TALL, 1.1, e.low)); if (!n) continue; e.hit(); if (wound(e, n).broke) eng.emit('crack', { at: { ...e.p } }); hits++; if (e.hp <= 0) this.fell(e); }
    if (P.down <= 0) { const n = spare(P, this.dealt(at, P.p, P.tall) * BLAST.own); if (n > 0) this.wound(n, { x: at.x, z: at.z, vx: 0, vz: 0, by: null }); }
    this.alarm(at); this.blasted += hits; return hits;
  }
  /* a shot is heard near by, not in the whole building, and by whoever it was meant for */
  alarm(p = this.eng.player.p) { const here = this.at(p); for (const f of this.eng.foes) if (f.dead <= 0 && (p === this.eng.player.p && f === this.eng.enemy || Math.hypot(f.p.x - p.x, (f.p.y - p.y) * 1.5, f.p.z - p.z) < HEARD[+((this.crew.roams(f) ? this.at(f.p) : f.zone.id) !== here)])) f.hear(p, false, true); }
  /* a sound that is no shot: only who is so near hears it */
  near(far) { const { p } = this.eng.player; for (const f of this.eng.foes) if (f.dead <= 0 && Math.hypot(f.p.x - p.x, f.p.y - p.y, f.p.z - p.z) < far) f.hear?.(p); }
  get score() { return this.final ? 'All clear, get out' : `${this.cleared} of ${this.level.zones.length} areas clear`; }
  result() { return { ...super.result(), place: this.plan.id, thrown: this.nades.thrown, blasted: this.blasted, rooms: this.cleared, of: this.level.zones.length }; }
}
