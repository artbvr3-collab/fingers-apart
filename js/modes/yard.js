/* The Freight Yard: a level that two play through together, or one alone to look around (notes/yard.md; the map: core/freight.js). It is a big level
   (field.js) without areas to clear: what is open, switched and done is told by its own record.
   Everybody moves only themselves. The page of the host (or of whoever is alone) keeps what both share and runs everything that moves by itself.
     mate: the other one (core/mate.js) or null; say(q): a word to them. together.js calls obey, deed, harmed, took and lob, as with modes/versus.js */
import { War, DOWN } from './yard-war.js';
import { Duo } from './duo.js';
import { Versus, freshMatch } from './versus.js';
import { ITEMS, HOOK, FRAG, SMOKE } from '../core/heal.js';
import { shelf, crate, treasure, FEEDS } from '../core/pack.js';
import { HOOKS, LINES, TOP, BOX, FREIGHT_YARD as Y } from '../core/freight.js';
import { Crane, craneOf, under, LATE } from '../core/crane.js';
import { Desk } from './desk.js';
import { PAPERS, LAST } from '../core/yard-papers.js';
import { Hints, hint, STAGES } from '../core/yard-hints.js';
import { Boss, BOSS, SHED, shoved } from '../core/boss.js';
import { unpackStrider, SIZE } from '../core/strider.js';
import { Machine } from '../core/machines.js';
import { BULLET } from '../core/foe.js';
import { STEPS, freshLog, apply, at, on, holder, cleanLog, cleanOp } from '../core/yard-log.js';
import { HEALTH, GUNS, STITCHER } from '../core/combat.js';
import { freshRules } from '../core/room.js';
import { close, zoneAt } from '../core/site.js';
import { rng, clamp } from '../core/util.js';
import { support } from '../core/world.js';
import { fly, land, flying } from '../core/ghost.js';

const BESIDE = .8, SEE = .3, FILLED = .62, NADES = .16;   // metres from the start to each of the two; seconds between two looks for the way to the friend; how many of the shelves have something, how much of that are grenades

const TELL = 4, KEEP = 1.5, NAMES = { flood: 'Floodlights', gates: 'Gates', vent: 'Ventilation', crane: 'Crane' };   // seconds between two times the host sends the record anyhow, and between two times the own state is kept for a reload of the page
const LEAST = 2, RISE = 9, CLEAR = 5, TOXIC = .4, TICK = .45, BITE = 25, DIM = 1.6;   // magazines for each gun one never gets up with less than; the gas: seconds until the tunnel is full, until it is clear, from where on it bites, how often, how much; seconds the floodlights take
/* the hook with the ballast on it, as something to shoot at */
class Bait extends Machine {
  bait = true; id = 31; from = { id: 31 }; hp = 1; shape = { r: 1.25, from: 0, to: 2.1, mid: 1.05 }; constructor(yard) { super(); this.yard = yard; this.zone = yard.level.zones[0]; }
  get p() { const { at } = this.yard.lift || { at: { x: 0, y: 30, v: 0 } }; return { x: at.x, y: at.y, z: -at.v }; } get middle() { const { p } = this; return { ...p, y: p.y + 1 }; } dudFor() { return false; } struck() { this.yard.ballast({ do: 'drop' }); } step() {}
}
const CRUSHED = 90, CALLED = 5, SHUT = 14, BANGS = ['grip', 'land', 'lowers', 'warn', 'impact'];   // what a container costs whoever stands under it; seconds after the first container until the gate in the north opens, and until it shuts again
export { NAMES as LINE_NAMES };

export class Yard extends War {
  yard = true; duo = true;
  constructor(eng, { seed = 1 + Math.floor(Math.random() * 1e9), side = -1, mate = null, rules = freshRules(), match = freshMatch(), say = () => {}, status, ping, keep = null, ...o }) {
    super(eng, { ...o, rand: rng(seed) }); Object.assign(this, { seed, side, mate, say, status, ping, match, keep, life: 0, host: side < 0, way: null, log: freshLog(seed), mine: new Set(), told: 0, kept: 0, breath: 0, sick: 0, jumps: 0 }); if (mate) eng.mate = mate; this.crew = { step() {}, reset() {}, roams: () => false }; this.send = o.show; this.crane = this.host ? new Crane() : null; this.lift = null; this.calm = 0;
    const p = eng.player.p, { level } = this; if (mate) p.x += BESIDE * side; p.y = support(p.x, p.z, p.y + .3, .1); eng.snap(); this.obey(rules); level.flood = 1; level.gas = 0; this.reachable = this.uses();
    this.intro = 'A container stands under the crane, buried under two others. What is in it is yours'; this.recall(); this.falls = this.log.falls; this.arm(); this.follow(true); if (mate) this.joined(true);
  }
  /* What lies around. The dice are the same on both sides, so it lies in the same places for both; rounds are for the guns of whoever looks at them */
  fill() {
    const { level, plan, eng: { player: P } } = this; this.unpack(); for (const z of level.zones) Object.assign(z, { quiet: false, clear: true, cast: [] }); if (plan.bare) this.heal.stock[HOOK] = 0;
    const own = i => rng(1 + (this.seed0 = this.seed0 || 1 + Math.floor(this.rand() * 1e6)) * 31 + i * 7919); plan.shelves.forEach(([x, v, y], i) => { const r = own(i), there = r() < FILLED, kind = r(); if (there) level.loot.push({ x, y, z: -v, id: i, ...(kind < NADES ? { item: r() < .55 ? FRAG : SMOKE, n: 1 } : shelf(r, P.slots)), taken: false }); });
    level.chests.forEach((c, i) => { c.id = i; c.holds = i === HOOKS ? [{ item: HOOK, n: 1 }] : crate(own(100 + i), P.slots); }); const free = level.chests.filter(c => c.id !== HOOKS), r = own(200), all = treasure(r, P.slots); for (let i = 0; i < all.length && free.length; i++) free.splice(Math.floor(r() * free.length), 1)[0].holds.push(...all[i]);
  }
  /* the rules of two players; friendly fire and points mean nothing here */
  obey(rules) { this.rules = rules; const P = this.eng.player; P.heft = rules.gravity; this.pace(); }
  pace() { }
  get versus() { return false; }
  get alone() { return !this.mate; }

  /* ---- the record of what is switched, opened and done (core/yard-log.js) ---- */
  /* Something is to change. The host does it and tells the other one; the guest asks, and it is done when the answer is there. false: it cannot be */
  change(op) { if (!this.host) { this.say({ k: 'yard', op }); return true; } const l = apply(this.log, op); if (!l) return false; this.adopt(l); this.tell(); return true; }
  tell() { this.told = 0; if (this.mate) this.say({ k: 'yard', log: this.log }); }
  adopt(l) { const was = this.log; this.log = l; this.follow(false, was); this.news(was, l); }
  /* the line is there again, or somebody has come back: both say what they know, the newer counts */
  joined() { this.say({ k: 'yard', ask: true, log: this.log }); }
  heard(q) {
    if (q.log) { const l = cleanLog(q.log); if (l && l.seed === this.seed && (this.host ? l.n > this.log.n : l.n > this.log.n || l.n === this.log.n && JSON.stringify(l) !== JSON.stringify(this.log))) this.adopt(l); }
    if (q.ask === true) this.say({ k: 'yard', log: this.log });
    if (this.host && q.hint === true) this.heardAsk(1); if (!this.host && q.fx === 'hint' && Array.isArray(q.q) && q.q.length === 2 && q.q.every(Number.isInteger)) this.toldHint(q.q);
    this.heardWar(q); if (this.host && q.ballast && typeof q.ballast === 'object') this.ballast({ do: q.ballast.do === 'drop' ? 'drop' : 'hang', pad: Number.isInteger(q.ballast.pad) ? q.ballast.pad : 0, late: q.ballast.late === true });
    if (!this.host && q.fx === 'bang' && Array.isArray(q.q) && q.q.length === 4 && q.q.every(Number.isFinite) && BANGS[q.q[0]]) this.bang(BANGS[q.q[0]], { x: q.q[1], y: q.q[2], z: q.q[3] }); if (this.host && q.op) { const op = cleanOp(q.op); if (op && !this.change(op)) this.tell(); } if (this.host && Number.isInteger(q.step) && STEPS[q.step]) this.leap(q.step);
  }
  /* the level as the record says */
  follow(now = false, was = null) {
    const { level, log, mine } = this; if (was && was.jumps !== log.jumps) mine.clear(); const gone = new Set([...log.taken, ...mine]); level.loot = level.loot.filter(l => !l.drop || gone.has(l.id) || log.drops.some(d => d.id === l.id));
    const me = this.host ? 0 : 1; for (const d of log.drops) { if (gone.has(d.id) || d.of !== undefined && d.of !== me) continue; const l = level.loot.find(q => q.id === d.id); if (l) l.n = d.n; else level.loot.push({ ...d, drop: true, taken: false }); } for (const l of level.loot) if (l.id !== undefined) l.taken = gone.has(l.id); for (const c of level.chests) c.open = c.open || log.chests.includes(c.id); this.shelve(now); this.gates(now); if (now) { level.flood = +on(log, 'flood'); level.gas = +!on(log, 'vent'); } if (log.jumps !== this.jumps) { this.jumps = log.jumps; this.falls = log.falls; this.lies = 0; this.eng.player.down = 0; this.place(); if (this.ready && this.host) this.people(); } else if (log.falls !== this.falls) { this.falls = log.falls; this.regroup(); } else this.muster(was); if (log.done) this.over = true;
  }
  /* containers are boxes that are there or not: while one hangs on the crane it is nowhere. Whoever is where one comes down is hurt and pushed out */
  shelve(now = false) {
    const { level, log, lift } = this; let shift = now; for (const s of Y.slots) { const who = holder(log, s.id), g = level.gates.find(q => q.id === `slot-${s.id}`), k = +!(who && !(lift?.off && lift.box === who)); if (g.k !== k) { g.k = k; g.open = !!k; shift = true; if (!k && !now) this.bury(s); } } if (shift) { close(level); this.nav.gates(); }
  }
  bury({ x, v, y, along }) {
    const P = this.eng.player, w = along === 'x' ? BOX[0] / 2 : BOX[1] / 2, d = along === 'x' ? BOX[1] / 2 : BOX[0] / 2, inside = p => Math.abs(p.x - x) < w + .3 && Math.abs(p.z + v) < d + .3 && p.y > y - 1.5 && p.y < y + BOX[2] - .2;
    if (inside(P.p) && !flying(P)) { const dx = P.p.x - x, dz = P.p.z + v; if (w - Math.abs(dx) < d - Math.abs(dz)) P.p.x = x + (Math.sign(dx) || 1) * (w + .4); else P.p.z = -v + (Math.sign(dz) || 1) * (d + .4); this.eng.snap(); this.wound(CRUSHED, { ...P.p, vx: 0, vz: 0, by: null }); } if (this.host) for (const f of [...this.eng.foes]) if (f.dead <= 0 && !f.machine && inside(f.p)) this.hurt(f, 999, { by: this.own });
  }
  /* what has just changed, for the ears and the notes on the screen */
  news(was, l) {
    const { eng, level } = this; if (l.jumps !== was.jumps) return; const p = eng.player.p; for (const line of LINES) if (on(l, line) !== on(was, line)) { const thrown = !on(l, line) && l.lines.some(q => !on(was, q)), lever = Y.levers.filter(q => q.line === line).sort((a, b) => Math.hypot(a.x - p.x, a.v + p.z, a.y - p.y) - Math.hypot(b.x - p.x, b.v + p.z, b.y - p.y))[0], at = { x: lever.x, y: lever.y, z: -lever.v }; eng.emit('line', { line, on: on(l, line), what: NAMES[line] }); if (!thrown) this.noise('lever', at, 1); this.noise(on(l, line) ? 'power-up' : 'power-down', null, .7); if (line === 'vent' && !on(l, line)) this.noise('gas', { x: 1.6, y: -3, z: -66 }, 1.4, 30); }
    for (const id of l.doors) if (!was.doors.includes(id)) { const at = level.gates.find(g => g.id === id); eng.emit('bolt', { id }); this.noise('bolt', at, 1.2); } if (l.hook && !was.hook) eng.emit('found', { item: HOOK }); if (l.goal === 'up' && was.goal === 'held') eng.emit('giant', { v: 0 }); if (l.boss !== was.boss && l.boss) eng.emit('giant', { v: l.boss }); if (l.cut && !was.cut) eng.emit('giant', { v: 'cut' }); if (l.goal === 'free' && was.goal === 'up') eng.emit('giant', { v: 'free' });
  }
  noise(sound, at, loud = 1, reach = 18, more = {}) { this.eng.emit('noise', { sound, loud, reach, ...(at ? { at: { x: at.x, y: at.y || 0, z: at.z } } : {}), ...more }); }
  /* the music this place asks for by itself: the walking crane has its own */
  get theme() { return this.log.goal === 'up' ? 'boss' : null; }
  /* what hums now (audio.js) */
  hums() { const { lift } = this, out = [], b = this.beast; if (b) out.push({ id: 'giant', name: 'engine', at: { x: b.p.x, y: 3, z: b.p.z }, gain: 1.4, reach: 24, rate: .55 + Math.min(.5, Math.hypot(b.pose.v?.x || 0, b.pose.v?.z || 0) * .05) + (b.act === 'howl' ? .5 : 0) }); if (lift?.speed > .1) out.push({ id: 'crane', name: 'crane-move', at: { x: lift.at.x, y: 8, z: -lift.at.v }, gain: 1, reach: 20, rate: .8 + lift.speed * .05 }); for (const f of this.eng.foes) if (f.loader && f.state !== 'sleep' && f.dead <= 0) out.push({ id: 'loader', name: 'engine', at: { x: f.p.x, y: 1, z: f.p.z }, gain: 1, reach: 12, rate: .8 + Math.abs(f.speed) * .05 + (f.state === 'rev' ? .4 : 0) }); return out; }

  /* ---- the crane (core/crane.js). The host runs it; what happens there is told to the other one as `bang` ---- */
  power(line) { return on(this.log, line); }
  /* the ballast in the fight with the walking crane: { do: 'hang', pad } or { do: 'drop', late } */
  ballast(q) { if (!this.host) { this.say({ k: 'yard', ballast: q }); return; } if (this.log.goal !== 'up' || !this.power('crane')) return; q.do === 'drop' ? this.crane.drop(q.late ? LATE : 0) : this.crane.hang(q.pad); }
  /* the lever in the yard: it fetches ballast for the pad nearest to the walking crane, or lets go what hangs there, a moment later */
  pull() { if (this.log.goal !== 'up') return; if (this.lift?.held) this.ballast({ do: 'drop', late: true }); else { const q = this.beast?.p || this.eng.player.p; this.ballast({ do: 'hang', pad: Y.pads.map((p, i) => [Math.hypot(p.x - q.x, p.v + q.z), i]).sort((a, b) => a[0] - b[0])[0][1] }); } this.noise('lever', { x: Y.pull.x, y: 0, z: -Y.pull.v }); }
  hoist(h) {
    const { crane, log } = this; if (!crane) return; if (log.move && !crane.job) crane.carry(log.move); else if (log.goal === 'up' && !log.boss && !this.raised && !crane.job) crane.lift(); if (!log.move && log.goal !== 'up' && crane.job) crane.clear();
    crane.step(h, on(log, 'crane')); const was = this.lift?.off; this.lift = crane.view; if (!!was !== this.lift.off) this.shelve(); for (const e of crane.events.splice(0)) {
      const { x, v, y } = e.at || crane.at; if (e.name === 'land') this.change({ do: 'land' }); if (e.name === 'lifted') this.raised = true; if (e.name === 'given') this.given = true; if (BANGS.includes(e.name)) { this.bang(e.name, { x, y, z: -v }); this.tellFx('bang', [BANGS.indexOf(e.name), x, y, -v]); } if (e.name === 'impact') this.struckDown({ x, z: -v });
    }
  }
  bang(name, at) {
    const P = this.eng.player; if (name === 'grip') this.noise('bolt', at, 1.4, 24, { rate: .7 }); if (name === 'land') this.noise('crane-land', at, 1.5, 30); if (name === 'warn' || name === 'lowers') this.noise('alarm', at, name === 'warn' ? 1.2 : .5, 26); if (name === 'impact') { this.noise('crane-drop', at, 1.8, 40); this.eng.emit('quake', { force: clamp(1.2 - Math.hypot(P.p.x - at.x, P.p.z - at.z) / 30, 0, 1), at }); if (P.down <= 0 && P.p.y < 2.6 && under('load', { x: at.x, v: -at.z, turn: 0 }, P.p)) this.wound(CRUSHED, { ...at, vx: 0, vz: 0, by: null }); if (this.host) for (const f of [...this.eng.foes]) if (f.dead <= 0 && !f.machine && f.p.y < 2.6 && under('load', { x: at.x, v: -at.z, turn: 0 }, f.p)) this.hurt(f, 999, { by: this.own }); }
  }
  moving() { return { ...super.moving(), crane: this.crane.pack() }; }
  others({ a, b, k }, h) { const was = this.lift; if (b.m.crane) this.lift = craneOf(a.m.crane, b.m.crane, k) || was; if (!!was?.off !== !!this.lift?.off || was?.box !== this.lift?.box) this.shelve(); this.beasts({ a, b, k }, h); }
  /* nobody is left behind: the run ends when the other one is at the gate as well; a friend whose line is gone is not waited for */
  waits(h) { const { mate } = this; if (!mate?.here || mate.p.z > -9) return false; if ((this.calls = (this.calls || 0) - h) <= 0) { this.calls = 6; this.eng.emit('hint', { wait: true }); } return true; }

  /* ---- hints: asked for in the pause or in the console, never given by themselves ---- */
  askHint() { if (!this.host) { this.say({ k: 'yard', hint: true }); this.eng.emit('hint', { asked: true }); return; } this.heardAsk(0); }
  heardAsk(side) {
    const q = (this.hints ??= new Hints()).ask(side, !!this.mate?.here, this.log); if (q) { this.eng.emit('hint', { text: hint(q.id, q.n), n: q.n }); this.tellFx('hint', [Object.keys(STAGES).indexOf(q.id), q.n]); } else if (side) { this.eng.emit('hint', { friend: true }); } else { this.eng.emit('hint', { asked: true }); this.tellFx('hint', [-1, 0]); }
  }
  toldHint([i, n]) { if (i === -1) { this.eng.emit('hint', { friend: true }); return; } const text = hint(Object.keys(STAGES)[i], n); if (text) this.eng.emit('hint', { text, n }); }

  /* ---- the walking crane (core/boss.js) ---- */
  giant() {
    const { log, eng } = this, b = this.beast; if (log.goal !== 'up') { if (b || this.bait) eng.foes = eng.foes.filter(f => !f.boss && f !== this.bait); this.bait = null; return; } if (!log.tune.foes) { if (this.raised || log.boss) this.change({ do: 'free' }); return; }
    if (!b && (log.boss || this.raised)) { const f = new Boss(log.boss); f.zone = this.level.zones.find(z => z.id === 'yard-yard'); eng.foes.push(f); if (!log.boss) { this.given = false; this.clang('alarm', { x: 16.5, y: 4, z: -66 }, 2, 60); } }
    /* one alone cannot stand at the desk and be hunted: he may shoot the hook open */
    const hangs = !this.mate && this.lift?.held; if (hangs && !this.bait) eng.foes.push(this.bait = new Bait(this)); else if (!hangs && this.bait) { eng.foes = eng.foes.filter(f => f !== this.bait); this.bait = null; }
  }
  get steel() {
    const yard = this; return this.anvil ??= { preys: this.preys, rand: () => this.rand(), get ground() { return JSON.stringify(yard.log.slots) + +!!yard.log.move; }, get hold() { return yard.raised && yard.lift?.box === 'goal'; }, get given() { return yard.given; }, get dark() { return yard.log.cut; }, noise: (name, at, loud = 1, reach = 30) => this.clang(name, at, loud, reach), quake: this.iron.quake,
      take: () => this.crane.give(SIZE.belly + SIZE.load.y), ready: () => this.change({ do: 'boss', v: 1 }), rip: () => { this.change({ do: 'cut' }); this.clang('power-down', this.beast.p, 2, 60); this.shake(this.beast.p, .7); this.tellFx('quake', [this.beast.p.x, this.beast.p.z, .7]); }, beaten: f => { this.kills++; const at = f.middle; this.burstAt(at); this.tellFx('scrap', [BOSS, at.x, at.y, at.z]); this.change({ do: 'free', wreck: f.body.pack() }); }, fire: (f, from, q, k) => this.volley(f, from, q, k) };
  }
  /* one round out of the gun under its cabin: aimed as people aim, never quite where somebody runs */
  volley(f, m, q, k) {
    const far = Math.hypot(q.p.x - m.x, q.p.z - m.z) || 1, lead = k.lead * far / BULLET, g = () => (this.rand() + this.rand() - 1) * 2 * k.error * 1.25 * (1 + q.speed * .09), yaw = Math.atan2(q.p.x + q.v.x * lead - m.x, m.z - q.p.z - q.v.z * lead) + g(), rise = (q.p.y + q.tall * .62 - m.y) / far + g() * .5, v = BULLET / Math.hypot(1, rise), s = { x: m.x, y: m.y, z: m.z, vx: Math.sin(yaw) * v, vy: rise * v, vz: -Math.cos(yaw) * v, t: 0, near: false, weapon: STITCHER, by: f }, ear = this.eng.player.p;
    f.kick = 1; this.shots.push(s); this.eng.emit('foeShot', { far: Math.hypot(ear.x - m.x, ear.y - m.y, ear.z - m.z), weapon: STITCHER, at: { x: m.x, y: m.y, z: m.z } }); this.tellFx('shot', [s.x, s.y, s.z, s.vx, s.vy, s.vz, STITCHER]);
  }
  struckDown(at) { const b = this.beast; if (!b?.crush(at)) return; this.burstAt(b.middle); this.tellFx('burst', [b.middle.x, b.middle.y, b.middle.z]); if (b.phase !== this.log.boss) this.change({ do: 'boss', v: b.phase }); }
  /* on every page: its steps, and what it does to whoever plays here */
  menace(h) {
    const { eng, log } = this, P = eng.player, b = this.beast, pose = b?.pose || this.wreck; if (!pose) return; const up = P.down <= 0 && !flying(P); const { x, z } = P.p; if (up && shoved(b ? pose : { ...pose, legs: [] }, P.p)) { const a = P.p.x - x, c = P.p.z - z, l = Math.hypot(a, c) || 1, into = Math.min(0, (P.v.x * a + P.v.z * c) / l); P.v.x -= a / l * into; P.v.z -= c / l * into; }   // one slides along it; the feet of the wreck are in nobody's way: with a crate beside them they could shut somebody in
    if (!b) return; if (up && P.p.z < -SHED.v + .5 && P.p.x > SHED.x0 && P.p.x < SHED.x1 && P.p.y < 5) P.p.z = -SHED.v + .5; b.kick = Math.max(0, b.kick - h * 9); pose.legs.forEach((l, i) => { const was = (this.feet ||= [])[i]; this.feet[i] = l.down; if (l.down && was === false) { this.noise('stomp', l.foot, b.broken[i] ? .7 : 1.1, 34, { rate: .9 + (i & 1) * .08 }); this.shake(l.foot, b.act === 'charge' || b.act === 'snap' ? .5 : .2); } });
    if (this.blowOf !== b.act) { this.blowOf = b.act; this.blown = false; } if (up && !this.blown) { const q = b.blow(this.own); if (q) { this.blown = true; this.ranOver(q.dir, q.n); } }
  }
  /* its wreck, as the record has it */
  get wreck() { const { wreck } = this.log; if (this.wrecked !== wreck) { this.wrecked = wreck; this.ruin = wreck && unpackStrider(wreck); if (this.ruin) this.ruin.base = this.ruin.legs.reduce((n, l) => n + l.foot.y / 4, 0); } return this.ruin || null; }
  /* what the level does by itself, on the page of the host: after the first container the gate in the north opens and a crew comes; without a walking crane in this level the last container is free as soon as nobody defends it */
  course(h) {
    const { log } = this; if (!this.host) return; if (log.call === 0 && log.moves > 0 && !log.move) { if ((this.calm += h) > CALLED) { this.calm = 0; this.change({ do: 'call', v: 1 }); this.noise('alarm', { x: -16.5, y: 3, z: -99 }, 2, 60); this.tellFx('bang', [BANGS.indexOf('warn'), -16.5, 3, -99]); for (const f of this.eng.foes) if (f.from?.crew === 'call') f.hear(this.own.p); } } else if (log.call === 1 && (this.calm += h) > SHUT) { this.calm = 0; this.change({ do: 'call', v: 2 }); }
    this.giant();
  }
  /* the gates as they should be; at once: without the time it takes them to move */
  gates(now = false) {
    const { level } = this; for (const g of level.gates) if (g.id !== 'start' && !g.moving) { const open = this.opens(g); if (open !== g.open && !now) this.noise('gate', g, 1.6, 20); g.open = open; if (now) g.k = +g.open; } if (now) { close(level); this.nav.gates(); }
  }
  opens({ id }) { const { log } = this; return on(log, 'gates') && Y.gates.gates.includes(id) || log.doors.includes(id) || id === 'exit' && log.goal === 'taken' || id === 'call' && log.call === 1 || id === 'shed' && log.goal === 'up' && log.boss === 0; }
  /* to a step of the way, for trying out */
  leap(step) { if (!this.host) { this.say({ k: 'yard', step }); return; } this.crane.clear(); this.lift = null; this.raised = false; this.given = false; this.calm = 0; if (this.beast) this.eng.foes = this.eng.foes.filter(f => !f.boss); this.adopt({ ...at(step, this.log), jumps: this.log.jumps + 1 }); this.tell(); }
  /* where this step begins; with a hook, if one belongs to it */
  place() { const [x, v, y] = STEPS[this.log.step].at; this.fallen = false; if (flying(this.eng.player)) this.ghost(false); this.saved = { ...this.heal.save(), pack: this.pack.save() }; this.stand({ x: x + (this.mate ? BESIDE * this.side : 0), y, z: -v }, 0); this.pack.restore(this.saved.pack); this.heal.stock[HOOK] = +this.log.hook; this.life++; }
  /* the own things and the place, for when the page is loaded again */
  store() { const P = this.eng.player; if (!this.keep || P.down > 0 || flying(P)) return; const { level, seed, log, heal, pack } = this; this.keep.set({ seed, log, p: { ...P.p }, yaw: P.yaw, hp: P.hp, shield: P.shield, ammo: [...P.ammo], heal: heal.save(), pack: pack.save(), holds: level.chests.map(c => c.holds) }); }
  recall() {
    const q = this.keep?.get(); if (q?.seed !== this.seed) return; const log = cleanLog(q.log), P = this.eng.player; if (!log) return; try {
      this.log = log; this.jumps = log.jumps; this.heal.restore(q.heal); this.pack.restore(q.pack); if (q.hp > 0) P.hp = q.hp; P.shield = Math.min(P.plate, q.shield); P.ammo = q.ammo; q.holds.forEach((h, i) => { this.level.chests[i].holds = h; }); P.p = { ...q.p }; this.eng.face(q.yaw); this.eng.snap(); this.t = Math.max(this.t, -.4);
    } catch { /* then without them */ }
  }

  /* ---- what the hands can reach besides crates: levers, bolts, the desk ---- */
  uses() {
    const { plan } = this, dead = y => this.log.cut && y > 1, list = Y.levers.map(({ line, x, v, y, way }) => ({ x, y, z: -v, way, line, time: .35, no: 'Dead: it was torn out. The substation still works', say: () => dead(y) ? null : on(this.log, line) ? `Switch off: ${NAMES[line]}` : `Switch on: ${NAMES[line]}${this.log.lines.length > 1 ? ` (${NAMES[this.log.lines[0]]} goes off)` : ''}`, use: () => { if (this.log.cut) this.change({ do: 'mend' }); this.change({ do: 'line', line }); } }));
    for (const [id, from] of Object.entries(Y.bolts)) { const g = this.level.gates.find(q => q.id === id); list.push({ x: g.x, y: g.y || 0, z: g.z, far: 1.9, time: .9, when: () => !this.log.doors.includes(id), say: () => this.at(this.eng.player.p) === from ? 'Pull the bolt' : null, no: 'Bolted from the other side', use: () => this.change({ do: 'bolt', id }) }); }
    list.push({ x: Y.desk.x, y: Y.desk.y, z: -Y.desk.v, far: 1.7, time: .2, say: () => this.log.goal === 'free' || this.log.goal === 'taken' ? null : 'Steer the crane', no: 'Nothing left to lift', use: () => { this.bag = new Desk(this); this.grab = null; this.heal.relax(); const { buf } = this.eng.player; for (const a in buf) buf[a] = 0; } });
    list.push({ x: Y.pull.x, y: Y.pull.y, z: -Y.pull.v, far: 1.7, time: .3, when: () => this.log.goal === 'up', say: () => !this.power('crane') ? null : this.lift?.held ? 'Let the ballast fall' : 'Bring ballast', no: 'No power for the crane', use: () => this.pull() });
    { const s = Y.slots[0], yard = this; list.push({ get x() { return yard.wreck?.p.x ?? s.x; }, y: 0, get z() { return yard.wreck?.p.z ?? -s.v; }, far: 4.2, wide: true, time: 1.2, when: () => this.log.goal === 'free', say: () => 'Open the white container', use: () => { this.change({ do: 'goal' }); this.read(LAST); } }); }
    PAPERS.forEach(({ at, title }, id) => { if (at) { const [x, v, y] = at; list.push({ x, y, z: -v, far: 1.7, time: .15, say: () => this.sheet === id ? 'Put it back' : `Read: ${title}`, use: () => this.sheet === id ? this.sheet = null : this.read(id) }); } });
    if (this.mate) { const M = this.mate; list.push({ get x() { return M.p.x; }, get y() { return M.p.y; }, get z() { return M.p.z; }, far: 1.9, time: DOWN.help, when: () => M.here && !!M.down, say: () => 'Help your friend up', use: () => this.say({ k: 'yard', up: true }) }); }
    return list;
  }
  /* a sheet of paper: held before the eyes until one goes away from it; found once, for both */
  read(id) { this.sheet = id; const { x, z } = this.eng.player.p; this.sheetAt = { x, z }; if (!this.log.papers.includes(id)) this.change({ do: 'paper', id }); }
  find() {
    const best = super.find(); if (best) return best; const { p, yaw } = this.eng.player, s = Math.sin(yaw), c = -Math.cos(yaw); let near = null, score = Infinity;
    for (const q of this.reachable) { if (q.when && !q.when()) continue; const x = q.x - p.x, z = q.z - p.z, d = Math.hypot(x, z); if (d > (q.far || 1.5) || Math.abs(q.y - p.y) > 1.2 || d > .5 && !q.wide && (x * s + z * c) / d < .55) continue; const k = d - (x * s + z * c) / (d || 1); if (k < score) { score = k; near = q; } } return near;
  }
  /* something out of the own pack lies there for both */
  drop(q) { super.drop(q); const l = this.level.loot.at(-1); l.id = this.fresh(); l.drop = true; this.change({ do: 'drop', thing: { id: l.id, x: l.x, y: l.y, z: l.z, item: l.item, n: l.n, left: true } }); }
  takes(to) { return to.use ? to.time : super.takes(to); }
  take(to) {
    if (to.use) { if (to.say()) to.use(); else this.eng.emit('locked', { why: to.no }); return; }
    if (to.holds) { const first = !to.open; super.take(to); if (first) this.change({ do: 'chest', id: to.id }); return; } super.take(to); if (to.id !== undefined) { if (to.taken) this.gone(to.id); else this.change({ do: 'left', id: to.id, n: to.n }); }
  }
  /* a thing is in the own pack: it is gone for both */
  gone(id) { if (this.mine.has(id)) return; this.mine.add(id); this.change({ do: 'take', id }); }
  put(q, got) { if (q.item !== HOOK) return super.put(q, got); if (this.heal.stock[HOOK]) return 0; this.heal.stock[HOOK] = 1; got.push({ item: HOOK, n: 1 }); return 1; }
  collect() { super.collect(); for (const l of this.loot) if (l.taken && l.id !== undefined && !this.mine.has(l.id) && !this.log.taken.includes(l.id)) this.gone(l.id); }

  step(h, pressed) {
    super.step(h, pressed); if (this.sheet != null) { const { p, down } = this.eng.player; if (down > 0 || Math.hypot(p.x - this.sheetAt.x, p.z - this.sheetAt.z) > 1.6) this.sheet = null; } this.lying(h); this.hoist(h); if (this.t > 0) this.course(h); this.menace(h); if (this.bag?.desk && Math.hypot(this.eng.player.p.x - Y.desk.x, this.eng.player.p.z + Y.desk.v) > 2.6) this.shut(); const { rules, heal, hook, level, log, eng: { player: P } } = this; for (const [k, to, up, down] of [['flood', +on(log, 'flood'), DIM, DIM / 3], ['gas', +!on(log, 'vent'), RISE, CLEAR]]) level[k] = clamp(level[k] + (to > level[k] ? h / up : -h / down), Math.min(to, level[k]), Math.max(to, level[k]));
    if ((this.told += h) > TELL && this.host) this.tell(); if ((this.kept += h) > KEEP) { this.kept = 0; this.store(); } if (this.t < 0 || this.over) return; if (rules.ammo) P.ammo = P.arms.map(w => w.mag); if (rules.items) { heal.stock.forEach((n, i) => { if (i !== HOOK) heal.stock[i] = ITEMS[i].max; }); hook.charge = 1; } this.choke(h);
  }
  /* is there gas at this point? */
  foul({ x, y, z }) { return y < -1 && Y.gas.some(([a, b, c, d]) => x > a && x < c && -z > b && -z < d); }
  /* gas in the lungs: a cough first, then it bites, past the shield, until one is out of it */
  choke(h) {
    const P = this.eng.player, { level, eng } = this; this.breath = this.foul(P.p) && !flying(P) && P.down <= 0 ? level.gas : 0; if (this.breath < TOXIC) { this.sick = Math.max(0, this.sick - h * 2); if (this.breath > .05 && !this.warned) { this.warned = true; eng.emit('gas', {}); } if (!this.breath) this.warned = false; return; }
    if (!this.warned) { this.warned = true; eng.emit('gas', {}); } if ((this.sick += h) < TICK) return; this.sick = 0; const { shield } = P; P.shield = 0; this.wound(BITE, { ...P.p, vx: 0, vz: 0, by: null }); if (P.down <= 0) P.shield = shield; this.noise('cough', null, 1);
  }
  progress(h) {
    const { eng: { player: P }, plan, log } = this; if (P.p.z > plan.yard.z - 1 && P.p.x > 3.6 && !flying(P) && log.goal === 'taken' && !this.left && !this.waits(h)) { this.left = true; this.change({ do: 'done' }); return; } if ((this.look -= h) > 0) return; this.look = SEE; this.lead(); if (flying(P)) return;
    const here = this.at(P.p); if (here === 'yard-depot' && !log.depot) this.change({ do: 'reach', what: 'depot' }); if (here === 'yard-control' && !log.control) this.change({ do: 'reach', what: 'control' });
  }
  lead() { if (this.mate && this.rules?.arrow) Duo.prototype.lead.call(this); else this.way = null; }
  lob(d) { Duo.prototype.lob.call(this, d); }
  save() { this.saved = { ...this.heal.save(), pack: this.pack.save() }; }
  /* on the feet again where the last step begins, with everything one has and never with less than a start */
  again() { this.save(); this.shots = []; this.nades.clear(); this.hook.clear(); const { pack, eng: { player: P } } = this; this.place(); for (const g of P.slots) { const k = FEEDS[g], n = LEAST * GUNS[g].mag; if (pack.count(k) < n) pack.put(k, n); } if (!this.heal.stock[0]) this.heal.stock[0] = 1; this.heal.settle(); }
  harmed() {} took() {}

  /* ---- noclip and the console ---- */
  ghost(on = !flying(this.eng.player)) {
    const { eng, level, nav } = this, P = eng.player; if (on === flying(P)) return; if (on) { this.shut(); this.hook.clear(); this.nades.away(); this.heal.stop(); fly(P, true); } else { fly(P, false); P.p = land(P.p, nav, level.bounds); P.hp = Math.max(P.hp, 1); eng.snap(); } eng.emit('ghost', { on }); if (this.mate) this.say({ k: 'yard', ghost: on });
  }
  /* what the console does; gives a line if it cannot be done now */
  deed(name, item = '') {
    if (name === 'hint') { this.askHint(); return ''; } const P = this.eng.player; if (name === 'noclip') { if (P.down > 0) return 'Not at this moment'; this.ghost(); return ''; } if (name === 'heal') { if (P.down > 0) return 'Not at this moment'; P.hp = HEALTH; P.shield = P.plate; return ''; }
    if (name === 'line') { const line = LINES.find(l => l.startsWith(item) || NAMES[l].toLowerCase().startsWith(item)); if (!item || !line) return LINES.map(l => `${l}: ${on(this.log, l) ? 'on' : 'off'}`).join('\n'); this.change({ do: 'line', line }); return ''; }
    if (name === 'step') { const n = /^\d+$/.test(item) ? +item : STEPS.findIndex(s => item && s.name.toLowerCase().startsWith(item)); if (!STEPS[n]) return STEPS.map((s, i) => `${i}: ${s.name}${i === this.log.step ? ' (here)' : ''}`).join('\n'); this.leap(n); return ''; }
    if (name === 'foes') { const [what, v] = item.split(/\s+/), { tune } = this.log; if (what === 'on' || what === 'off') { this.change({ do: 'tune', tune: { foes: what === 'on' } }); return ''; } if ((what === 'aim' || what === 'damage') && Number.isFinite(+v) && v && +v >= (what === 'aim' ? .1 : 0) && +v <= 5) { this.change({ do: 'tune', tune: { [what]: +v } }); return ''; } return `foes ${tune.foes ? 'on' : 'off'}\nfoes aim ${tune.aim}\nfoes damage ${tune.damage}\n1 is as built, 0.1 to 5`; }
    if (!this.mate && name === 'goto') return 'Nobody is with you'; return Versus.prototype.deed.call(this, name, item);
  }
  beside(p, yaw) { Versus.prototype.beside.call(this, p, yaw); }

  get score() { const fly = flying(this.eng.player) ? 'Noclip' : ''; if (!this.mate) return fly; const ms = this.ping?.(); return this.status?.() || fly || (ms ? `Together, ${ms} ms there and back` : 'Together'); }
  result() { return { ...super.result(), place: this.plan.id, falls: this.log.falls, papers: this.log.papers.length, ofPapers: PAPERS.length, kills: this.log.gone.length + (this.log.boss > 3 || this.log.goal === 'taken' ? 1 : 0) }; }   // whoever is down is down for both
}
