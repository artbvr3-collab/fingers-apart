/* The Freight Yard: the first level for two (notes/yard.md; the map: core/freight.js; what every level has: level.js). Here is only what is the yard's own:
   the lines of the power, the crane with its desk and the containers, the gas, and the walking crane. */
import { Level } from './level.js';
import { HOOK } from '../core/heal.js';
import { HOOKS, LINES, BOX, FREIGHT_YARD as Y } from '../core/freight.js';
import { Crane, craneOf, under, LATE } from '../core/crane.js';
import { Desk } from './desk.js';
import { PAPERS, LAST } from '../core/yard-papers.js';
import { HINTS } from '../core/yard-hints.js';
import { FOLK } from '../core/yard-foes.js';
import { Boss, BOSS, SHED, shoved } from '../core/boss.js';
import { unpackStrider, SIZE } from '../core/strider.js';
import { Machine, Loader, Watcher, LOADER, WATCHERS } from '../core/machines.js';
import { BULLET } from '../core/foe.js';
import * as book from '../core/yard-log.js';
import { STITCHER } from '../core/combat.js';
import { close } from '../core/site.js';
import { clamp } from '../core/util.js';
import { flying } from '../core/ghost.js';

const { on, holder } = book, NAMES = { flood: 'Floodlights', gates: 'Gates', vent: 'Ventilation', crane: 'Crane' };
const RISE = 9, CLEAR = 5, TOXIC = .4, TICK = .45, BITE = 25, DIM = 1.6;   // the gas: seconds until the tunnel is full, until it is clear, from where on it bites, how often, how much; seconds the floodlights take
/* the hook with the ballast on it, as something to shoot at */
class Bait extends Machine {
  bait = true; id = 31; from = { id: 31 }; hp = 1; shape = { r: 1.25, from: 0, to: 2.1, mid: 1.05 }; constructor(yard) { super(); this.yard = yard; this.zone = yard.level.zones[0]; }
  get p() { const { at } = this.yard.lift || { at: { x: 0, y: 30, v: 0 } }; return { x: at.x, y: at.y, z: -at.v }; } get middle() { const { p } = this; return { ...p, y: p.y + 1 }; } dudFor() { return false; } struck() { this.yard.ballast({ do: 'drop' }); } step() {}
}
const CRUSHED = 90, CALLED = 5, SHUT = 14, BANGS = ['grip', 'land', 'lowers', 'warn', 'impact'];   // what a container costs whoever stands under it; seconds after the first container until the gate in the north opens, and until it shuts again
/* what the walking crane is up to, on the screen */
const GIANT = { 0: ['The crane lifts the last container', 'info', 2.4], 1: ['It has the container. No shot goes through its plates', 'bad', 3.4], 2: ['A leg is broken', 'ok', 2], cut: ['It has torn out the power. Only the substation can bring the crane back', 'bad', 4.5], 3: ['The plates are open: shoot at its sides', 'ok', 3], free: ['It is down. The container is yours', 'ok', 3] };
export { NAMES as LINE_NAMES };

export class Yard extends Level {
  get book() { return book; } get folk() { return FOLK; } get hints() { return HINTS; } get papers() { return PAPERS; } get bolts() { return Y.bolts; } get reaches() { return { 'yard-depot': 'depot', 'yard-control': 'control' }; }
  get intro() { return 'A container stands under the crane, buried under two others. What is in it is yours'; } get outro() { return 'You got it, and you got out.'; }
  get tries() { return { line: 'line crane: switch a line of the power (flood, gates, vent, crane)' }; }
  machineKinds() { return [{ id: BOSS, make: () => new Boss(1, true), zone: 'yard-yard', when: l => l.goal === 'up', late: true }, { id: LOADER, make: () => new Loader(), zone: 'yard-depot' }, ...WATCHERS.map(q => ({ id: q.id, make: () => new Watcher(q), zone: 'yard-yard' }))]; }
  worldOf(f) { return f.boss ? this.steel : this.iron; }
  /* only the gate of the depot changes where the loader can go */
  get swings() { return this.level.gates.find(g => g.id === 'depot').k < .6; }
  special(i) { return i === HOOKS ? [{ item: HOOK, n: 1 }] : null; }
  begin() { Object.assign(this, { breath: 0, sick: 0, crane: this.host ? new Crane() : null, lift: null, calm: 0 }); }
  /* the way out is the big gate beside the small one they came in by */
  beyond(p) { return super.beyond(p) && p.x > 3.6; }
  atExit(p) { return p.z > -9; }
  heard(q) { super.heard(q); if (this.host && q.ballast && typeof q.ballast === 'object') this.ballast({ do: q.ballast.do === 'drop' ? 'drop' : 'hang', pad: Number.isInteger(q.ballast.pad) ? q.ballast.pad : 0, late: q.ballast.late === true }); }
  get fx() { return { bang: { n: 4, go: (i, x, y, z) => { if (BANGS[i]) this.bang(BANGS[i], { x, y, z }); } } }; }
  shape(now) { const { level, log } = this; this.shelve(now); if (now) { level.flood = +on(log, 'flood'); level.gas = +!on(log, 'vent'); } }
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
    const { eng } = this; if (l.jumps !== was.jumps) return; const p = eng.player.p; for (const line of LINES) if (on(l, line) !== on(was, line)) { const thrown = !on(l, line) && l.lines.some(q => !on(was, q)), lever = Y.levers.filter(q => q.line === line).sort((a, b) => Math.hypot(a.x - p.x, a.v + p.z, a.y - p.y) - Math.hypot(b.x - p.x, b.v + p.z, b.y - p.y))[0], at = { x: lever.x, y: lever.y, z: -lever.v }; eng.emit('line', { line, on: on(l, line), what: NAMES[line] }); if (!thrown) this.noise('lever', at, 1); this.noise(on(l, line) ? 'power-up' : 'power-down', null, .7); if (line === 'vent' && !on(l, line)) this.noise('gas', { x: 1.6, y: -3, z: -66 }, 1.4, 30); }
    super.news(was, l); if (l.hook && !was.hook) eng.emit('found', { item: HOOK }); if (l.goal === 'up' && was.goal === 'held') eng.emit('giant', { v: 0 }); if (l.boss !== was.boss && l.boss) eng.emit('giant', { v: l.boss }); if (l.cut && !was.cut) eng.emit('giant', { v: 'cut' }); if (l.goal === 'free' && was.goal === 'up') eng.emit('giant', { v: 'free' });
  }
  notice(e) {
    if (e.name === 'line') return [`${e.what}: ${e.on ? 'on' : 'off'}`, e.on ? 'ok' : 'info', 1.6]; if (e.name === 'giant') return GIANT[e.v] || null;
    return e.name === 'found' ? ['A snap hook for each of you', 'ok', 2.6] : e.name === 'gas' ? ['Gas. Get out of here', 'bad', 1.8] : null;
  }
  /* the music this place asks for by itself: the walking crane has its own */
  get theme() { return this.log.goal === 'up' ? 'boss' : null; }
  hums() { const { lift } = this, out = super.hums(), b = this.beast; if (b) out.push({ id: 'giant', name: 'engine', at: { x: b.p.x, y: 3, z: b.p.z }, gain: 1.4, reach: 24, rate: .55 + Math.min(.5, Math.hypot(b.pose.v?.x || 0, b.pose.v?.z || 0) * .05) + (b.act === 'howl' ? .5 : 0) }); if (lift?.speed > .1) out.push({ id: 'crane', name: 'crane-move', at: { x: lift.at.x, y: 8, z: -lift.at.v }, gain: 1, reach: 20, rate: .8 + lift.speed * .05 }); return out; }

  /* ---- the crane (core/crane.js). The host runs it; what happens there is told to the other one as `bang` ---- */
  power(line) { return on(this.log, line); }
  /* the ballast in the fight with the walking crane: { do: 'hang', pad } or { do: 'drop', late } */
  ballast(q) { if (!this.host) { this.say({ k: 'level', ballast: q }); return; } if (this.log.goal !== 'up' || !this.power('crane')) return; q.do === 'drop' ? this.crane.drop(q.late ? LATE : 0) : this.crane.hang(q.pad); }
  /* the lever in the yard: it fetches ballast for the pad nearest to the walking crane, or lets go what hangs there, a moment later */
  pull() { if (this.log.goal !== 'up') return; if (this.lift?.held) this.ballast({ do: 'drop', late: true }); else { const q = this.beast?.p || this.eng.player.p; this.ballast({ do: 'hang', pad: Y.pads.map((p, i) => [Math.hypot(p.x - q.x, p.v + q.z), i]).sort((a, b) => a[0] - b[0])[0][1] }); } this.noise('lever', { x: Y.pull.x, y: 0, z: -Y.pull.v }); }
  stir(h) {
    const { crane, log } = this; if (!crane) return; if (log.move && !crane.job) crane.carry(log.move); else if (log.goal === 'up' && !log.boss && !this.raised && !crane.job) crane.lift(); if (!log.move && log.goal !== 'up' && crane.job) crane.clear();
    crane.step(h, on(log, 'crane')); const was = this.lift?.off; this.lift = crane.view; if (!!was !== this.lift.off) this.shelve(); for (const e of crane.events.splice(0)) {
      const { x, v, y } = e.at || crane.at; if (e.name === 'land') this.change({ do: 'land' }); if (e.name === 'lifted') this.raised = true; if (e.name === 'given') this.given = true; if (BANGS.includes(e.name)) { this.bang(e.name, { x, y, z: -v }); this.tellFx('bang', [BANGS.indexOf(e.name), x, y, -v]); } if (e.name === 'impact') this.struckDown({ x, z: -v });
    }
  }
  bang(name, at) {
    const P = this.eng.player; if (name === 'grip') this.noise('bolt', at, 1.4, 24, { rate: .7 }); if (name === 'land') this.noise('crane-land', at, 1.5, 30); if (name === 'warn' || name === 'lowers') this.noise('alarm', at, name === 'warn' ? 1.2 : .5, 26); if (name === 'impact') { this.noise('crane-drop', at, 1.8, 40); this.eng.emit('quake', { force: clamp(1.2 - Math.hypot(P.p.x - at.x, P.p.z - at.z) / 30, 0, 1), at }); if (P.down <= 0 && P.p.y < 2.6 && under('load', { x: at.x, v: -at.z, turn: 0 }, P.p)) this.wound(CRUSHED, { ...at, vx: 0, vz: 0, by: null }); if (this.host) for (const f of [...this.eng.foes]) if (f.dead <= 0 && !f.machine && f.p.y < 2.6 && under('load', { x: at.x, v: -at.z, turn: 0 }, f.p)) this.hurt(f, 999, { by: this.own }); }
  }
  moving() { return { ...super.moving(), crane: this.crane.pack() }; }
  others({ a, b, k }, h) { const was = this.lift; if (b.m.crane) this.lift = craneOf(a.m.crane, b.m.crane, k) || was; if (!!was?.off !== !!this.lift?.off || was?.box !== this.lift?.box) this.shelve(); super.others({ a, b, k }, h); }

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
  menace(h) {
    const { log, level, eng: { player: P } } = this; this.tread(h); if (this.bag?.desk && Math.hypot(P.p.x - Y.desk.x, P.p.z + Y.desk.v) > 2.6) this.shut();
    for (const [k, to, up, down] of [['flood', +on(log, 'flood'), DIM, DIM / 3], ['gas', +!on(log, 'vent'), RISE, CLEAR]]) level[k] = clamp(level[k] + (to > level[k] ? h / up : -h / down), Math.min(to, level[k]), Math.max(to, level[k]));
  }
  /* its steps, and what it does to whoever plays here */
  tread(h) {
    const { eng } = this, P = eng.player, b = this.beast, pose = b?.pose || this.wreck; if (!pose) return; const up = P.down <= 0 && !flying(P); const { x, z } = P.p; if (up && shoved(b ? pose : { ...pose, legs: [] }, P.p)) { const a = P.p.x - x, c = P.p.z - z, l = Math.hypot(a, c) || 1, into = Math.min(0, (P.v.x * a + P.v.z * c) / l); P.v.x -= a / l * into; P.v.z -= c / l * into; }   // one slides along it; the feet of the wreck are in nobody's way: with a crate beside them they could shut somebody in
    if (!b) return; if (up && P.p.z < -SHED.v + .5 && P.p.x > SHED.x0 && P.p.x < SHED.x1 && P.p.y < 5) P.p.z = -SHED.v + .5; b.kick = Math.max(0, b.kick - h * 9); pose.legs.forEach((l, i) => { const was = (this.feet ||= [])[i]; this.feet[i] = l.down; if (l.down && was === false) { this.noise('stomp', l.foot, b.broken[i] ? .7 : 1.1, 34, { rate: .9 + (i & 1) * .08 }); this.shake(l.foot, b.act === 'charge' || b.act === 'snap' ? .5 : .2); } });
    if (this.blowOf !== b.act) { this.blowOf = b.act; this.blown = false; } if (up && !this.blown) { const q = b.blow(this.own); if (q) { this.blown = true; this.ranOver(q.dir, q.n); } }
  }
  /* its wreck, as the record has it */
  get wreck() { const { wreck } = this.log; if (this.wrecked !== wreck) { this.wrecked = wreck; this.ruin = wreck && unpackStrider(wreck); if (this.ruin) this.ruin.base = this.ruin.legs.reduce((n, l) => n + l.foot.y / 4, 0); } return this.ruin || null; }
  /* what the level does by itself, on the page of the host: after the first container the gate in the north opens and a crew comes; without a walking crane in this level the last container is free as soon as nobody defends it */
  course(h) {
    const { log } = this; if (log.call === 0 && log.moves > 0 && !log.move) { if ((this.calm += h) > CALLED) { this.calm = 0; this.change({ do: 'call', v: 1 }); this.noise('alarm', { x: -16.5, y: 3, z: -99 }, 2, 60); this.tellFx('bang', [BANGS.indexOf('warn'), -16.5, 3, -99]); for (const f of this.eng.foes) if (f.from?.crew === 'call') f.hear(this.own.p); } } else if (log.call === 1 && (this.calm += h) > SHUT) { this.calm = 0; this.change({ do: 'call', v: 2 }); }
    this.giant();
  }
  opens(g) { const { log } = this, { id } = g; return super.opens(g) || on(log, 'gates') && Y.gates.gates.includes(id) || id === 'call' && log.call === 1 || id === 'shed' && log.goal === 'up' && log.boss === 0; }
  unwind() { this.crane.clear(); this.lift = null; this.raised = false; this.given = false; this.calm = 0; if (this.beast) this.eng.foes = this.eng.foes.filter(f => !f.boss); }

  /* ---- what the hands can reach besides crates: levers, the desk, the container ---- */
  uses() {
    const dead = y => this.log.cut && y > 1, list = Y.levers.map(({ line, x, v, y, way }) => ({ x, y, z: -v, way, line, time: .35, no: 'Dead: it was torn out. The substation still works', say: () => dead(y) ? null : on(this.log, line) ? `Switch off: ${NAMES[line]}` : `Switch on: ${NAMES[line]}${this.log.lines.length > 1 ? ` (${NAMES[this.log.lines[0]]} goes off)` : ''}`, use: () => { if (this.log.cut) this.change({ do: 'mend' }); this.change({ do: 'line', line }); } }));
    list.push({ x: Y.desk.x, y: Y.desk.y, z: -Y.desk.v, far: 1.7, time: .2, say: () => this.log.goal === 'free' || this.log.goal === 'taken' ? null : 'Steer the crane', no: 'Nothing left to lift', use: () => { this.bag = new Desk(this); this.grab = null; this.heal.relax(); const { buf } = this.eng.player; for (const a in buf) buf[a] = 0; } });
    list.push({ x: Y.pull.x, y: Y.pull.y, z: -Y.pull.v, far: 1.7, time: .3, when: () => this.log.goal === 'up', say: () => !this.power('crane') ? null : this.lift?.held ? 'Let the ballast fall' : 'Bring ballast', no: 'No power for the crane', use: () => this.pull() });
    { const s = Y.slots[0], yard = this; list.push({ get x() { return yard.wreck?.p.x ?? s.x; }, y: 0, get z() { return yard.wreck?.p.z ?? -s.v; }, far: 4.2, wide: true, time: 1.2, when: () => this.log.goal === 'free', say: () => 'Open the white container', use: () => { this.change({ do: 'goal' }); this.read(LAST); } }); }
    return [...list, ...super.uses()];
  }
  step(h, pressed) { super.step(h, pressed); if (this.t >= 0 && !this.over) this.choke(h); }
  /* is there gas at this point? */
  foul({ x, y, z }) { return y < -1 && Y.gas.some(([a, b, c, d]) => x > a && x < c && -z > b && -z < d); }
  /* gas in the lungs: a cough first, then it bites, past the shield, until one is out of it */
  choke(h) {
    const P = this.eng.player, { level, eng } = this; this.breath = this.foul(P.p) && !flying(P) && P.down <= 0 ? level.gas : 0; if (this.breath < TOXIC) { this.sick = Math.max(0, this.sick - h * 2); if (this.breath > .05 && !this.warned) { this.warned = true; eng.emit('gas', {}); } if (!this.breath) this.warned = false; return; }
    if (!this.warned) { this.warned = true; eng.emit('gas', {}); } if ((this.sick += h) < TICK) return; this.sick = 0; const { shield } = P; P.shield = 0; this.wound(BITE, { ...P.p, vx: 0, vz: 0, by: null }); if (P.down <= 0) P.shield = shield; this.noise('cough', null, 1);
  }
  deed(name, item = '') {
    if (name !== 'line') return super.deed(name, item); const line = LINES.find(l => l.startsWith(item) || NAMES[l].toLowerCase().startsWith(item)); if (!item || !line) return LINES.map(l => `${l}: ${on(this.log, l) ? 'on' : 'off'}`).join('\n'); this.change({ do: 'line', line }); return '';
  }
  get felled() { return +(this.log.boss > 3 || this.log.goal === 'taken'); }
}
