/* A level that two play through together, or one alone to look around: what every such level has. It is a big level (field.js) without areas to clear: what is open, switched and
   done is told by a record of its own (core/level-log.js). A level is a class made out of this one, a plan and a look: yard.js is the first (notes/yard.md).
   Everybody moves only themselves. The page of the host (or of whoever is alone) keeps what both share and runs everything that moves by itself.
     mate: the other one (core/mate.js) or null; say(q): a word to them. together.js calls obey, deed, harmed, took and lob, as with modes/versus.js

   What a level has to give, as getters or methods and never as fields: the constructor here uses them before fields of a subclass are there
     book                its record, what makeLog() of core/level-log.js gives
     folk                its people, a table (core/level-foes.js)
     hints               { stages, stage(log), where(id, log) } (core/level-hints.js)
     intro               one sentence for the countdown
   and may give
     begin()             what else it needs, before its record is followed for the first time; every page
     machineKinds()      [{ id: 20 to 99, make(show) => Machine, zone, when(log), late, crew }] (core/machines.js): `show` is true on the page of the guest, where it only is a picture; when: only then is it there; late: course() brings it, on the host;
                         crew: it belongs to one, and is whole again with it when both were down
     worldOf(machine)    what one asks for and does, this.iron unless it needs more; swings: what of the gates counts for them
     opens(gate)         does this gate stand open now? bolts: { gate: the zone it is unbolted from }
     beyond(p), atExit(p)   is p outside, through the way out; near enough to it that the friend does not have to wait. plan.yard is where the way out is
     reaches             { zone: flag }: whoever comes there reaches it for both (`flags` of the record)
     papers              [{ at: [x, v, y, way] or null, title, text: [], by }]: sheets on the walls, read by holding Reload; `papers` of the record counts them
     special(i)          what lies in crate i for certain, or null for what the dice give
     uses()              what the hands can reach besides crates: [...super.uses(), { x, y, z, far, time, wide, when(), say() => what holding Reload does, or null: then `no` tells why not, use() }]
     shape(now, was)     what of the level follows the record besides gates, people and things; now: at once, without movement
     news(was, log)      sounds and events of what has just changed. notice(e) => [text, 'ok' | 'bad' | 'info', seconds] or null: what the screen says to one of its own events
     stir(h), course(h), menace(h)   every step: what moves by itself, on every page; what the level does, only on the host and after the countdown; what happens to whoever plays here, on every page
     unwind()            a leap to a step has been asked for: forget what is under way
     moving(), others(now, h)   what else moves, for the pictures that the host sends; the same on the guest
     sounds, fx          names for clang(), [...super.sounds, …]; { name: { n: how many numbers, go(...numbers) } }: words of its own from the host to the guest, sent by tellFx(name, numbers)
     heard(q)            words of its own from the guest, sent by say({ k: 'level', … }). Looks at everything before it is used
     theme, hums()       the piece of music it asks for by itself, or null; what hums now (audio.js)
     tries, deed(name, item)   { name: help }: commands of its own for the console; what they do. The names also stand in DEEDS (core/commands.js), or the friend is not told
     felled, outro       how many the record does not know by id are beaten; the sentence at the end
   Its class is entered in modes/levels.js, its look in LEVEL_LOOKS (js/scene.js), the plan in core/sites.js, its name in core/catalogue.js. */
import { War, DOWN } from './level-war.js';
import { Duo } from './duo.js';
import { Versus, freshMatch } from './versus.js';
import { ITEMS, HOOK, FRAG, SMOKE } from '../core/heal.js';
import { shelf, crate, treasure, FEEDS } from '../core/pack.js';
import { LOADER } from '../core/machines.js';
import { Hints, hint } from '../core/level-hints.js';
import { HEALTH, GUNS } from '../core/combat.js';
import { freshRules } from '../core/room.js';
import { close } from '../core/site.js';
import { rng } from '../core/util.js';
import { support } from '../core/world.js';
import { fly, land, flying } from '../core/ghost.js';

const BESIDE = .8, SEE = .3, FILLED = .62, NADES = .16;   // metres from the start to each of the two; seconds between two looks for the way to the friend; how many of the shelves have something, how much of that are grenades
const TELL = 4, KEEP = 1.5, LEAST = 2, NEAR = 12, SOUGHT = 25, RAD = Math.PI / 180;   // (SOUGHT: seconds the arrow stays after a hint) seconds between two times the host sends the record anyhow, and between two times the own state is kept for a reload of the page; magazines for each gun one never gets up with less than; metres to the way out

export class Level extends War {
  through = true; duo = true;
  constructor(eng, { seed = 1 + Math.floor(Math.random() * 1e9), side = -1, mate = null, rules = freshRules(), match = freshMatch(), say = () => {}, status, ping, keep = null, ...o }) {
    super(eng, { ...o, rand: rng(seed) }); Object.assign(this, { seed, side, mate, say, status, ping, match, keep, life: 0, host: side < 0, way: null, log: this.book.freshLog(seed), mine: new Set(), told: 0, kept: 0, jumps: 0 }); if (mate) eng.mate = mate; this.crew = { step() {}, reset() {}, roams: () => false }; this.send = o.show; this.begin();
    const p = eng.player.p, { level } = this; if (mate) p.x += BESIDE * side; p.y = support(p.x, p.z, p.y + .3, .1); eng.snap(); this.obey(rules); level.flood = 1; level.gas = 0; this.reachable = this.uses();
    this.recall(); this.falls = this.log.falls; this.arm(); this.follow(true); if (mate) this.joined(true);
  }
  /* ---- what a level gives, where it need not ---- */
  get intro() { return ''; } get outro() { return 'You got out.'; } get papers() { return []; } get bolts() { return {}; } get reaches() { return {}; } get tries() { return {}; } get theme() { return null; } get felled() { return 0; }
  begin() {} shape() {} stir() {} course() {} menace() {} unwind() {} special() { return null; } notice() { return null; }
  beyond(p) { return p.z > this.plan.yard.z - 1; }
  atExit(p) { const { yard } = this.plan; return Math.hypot(p.x - yard.x, p.z - yard.z) < NEAR; }
  opens({ id }) { const { log } = this; return log.doors.includes(id) || id === 'exit' && this.book.ends(log); }

  /* What lies around. The dice are the same on both sides, so it lies in the same places for both; rounds are for the guns of whoever looks at them */
  fill() {
    const { level, plan, eng: { player: P } } = this; this.unpack(); for (const z of level.zones) Object.assign(z, { quiet: false, clear: true, cast: [] }); if (plan.bare) this.heal.stock[HOOK] = 0;
    const own = i => rng(1 + (this.seed0 = this.seed0 || 1 + Math.floor(this.rand() * 1e6)) * 31 + i * 7919); plan.shelves.forEach(([x, v, y], i) => { const r = own(i), there = r() < FILLED, kind = r(); if (there) level.loot.push({ x, y, z: -v, id: i, ...(kind < NADES ? { item: r() < .55 ? FRAG : SMOKE, n: 1 } : shelf(r, P.slots)), taken: false }); });
    level.chests.forEach((c, i) => { c.id = i; c.holds = this.special(i) || crate(own(100 + i), P.slots); }); const free = level.chests.filter(c => !this.special(c.id)), r = own(200), all = treasure(r, P.slots); for (let i = 0; i < all.length && free.length; i++) free.splice(Math.floor(r() * free.length), 1)[0].holds.push(...all[i]);
  }
  /* the rules of two players; friendly fire and points mean nothing here */
  obey(rules) { this.rules = rules; const P = this.eng.player; P.heft = rules.gravity; this.pace(); }
  pace() {}
  get versus() { return false; }
  get alone() { return !this.mate; }

  /* ---- the record of what is opened, switched and done (core/level-log.js) ---- */
  /* Something is to change. The host does it and tells the other one; the guest asks, and it is done when the answer is there. false: it cannot be */
  change(op) { if (!this.host) { this.say({ k: 'level', op }); return true; } const l = this.book.apply(this.log, op); if (!l) return false; this.adopt(l); this.tell(); return true; }
  tell() { this.told = 0; if (this.mate) this.say({ k: 'level', log: this.log }); }
  adopt(l) { const was = this.log; this.log = l; this.kept = KEEP; this.follow(false, was); this.news(was, l); }   // kept at the next step: if the host loads the page again, both go by what they have kept
  /* the line is there again, or somebody has come back: both say what they know, the newer counts */
  joined() { this.say({ k: 'level', ask: true, log: this.log }); }
  heard(q) {
    if (q.log) { const l = this.book.cleanLog(q.log); if (l && l.seed === this.seed && (this.host ? l.n > this.log.n : l.n > this.log.n || l.n === this.log.n && JSON.stringify(l) !== JSON.stringify(this.log))) this.adopt(l); }
    if (q.ask === true) this.say({ k: 'level', log: this.log });
    if (this.host && q.hint === true) this.heardAsk(1); if (!this.host && q.fx === 'hint' && Array.isArray(q.q) && q.q.length === 2 && q.q.every(Number.isInteger)) this.toldHint(q.q);
    this.heardWar(q); if (this.host && q.op) { const op = this.book.cleanOp(q.op); if (op && !this.change(op)) this.tell(); } if (this.host && Number.isInteger(q.step) && this.book.STEPS[q.step]) this.leap(q.step);
  }
  /* the level as the record says. Whoever is no longer among the beaten, after both were down, is seen by the guest again */
  follow(now = false, was = null) {
    const { level, log, mine } = this; if (was) for (const id of was.gone) if (!log.gone.includes(id)) this.dying.delete(id); if (was && was.jumps !== log.jumps) mine.clear(); const gone = new Set([...log.taken, ...mine]); level.loot = level.loot.filter(l => !l.drop || gone.has(l.id) || log.drops.some(d => d.id === l.id));
    const me = this.host ? 0 : 1; for (const d of log.drops) { if (gone.has(d.id) || d.of !== undefined && d.of !== me) continue; const l = level.loot.find(q => q.id === d.id); if (l) l.n = d.n; else level.loot.push({ ...d, drop: true, taken: false }); }
    for (const l of level.loot) if (l.id !== undefined) l.taken = gone.has(l.id); for (const c of level.chests) c.open = c.open || log.chests.includes(c.id); this.shape(now, was); this.gates(now);
    if (log.jumps !== this.jumps) { this.jumps = log.jumps; this.falls = log.falls; this.lies = 0; this.eng.player.down = 0; this.place(); if (this.ready && this.host) this.people(); } else if (log.falls !== this.falls) { this.falls = log.falls; this.regroup(); } else this.muster(was); if (log.done) this.over = true;
  }
  /* what has just changed, for the ears and the notes on the screen */
  news(was, l) { if (l.jumps !== was.jumps) return; for (const id of l.doors) if (!was.doors.includes(id)) { this.eng.emit('bolt', { id }); this.noise('bolt', this.level.gates.find(g => g.id === id), 1.2); } }
  noise(sound, at, loud = 1, reach = 18, more = {}) { this.eng.emit('noise', { sound, loud, reach, ...(at ? { at: { x: at.x, y: at.y || 0, z: at.z } } : {}), ...more }); }
  /* what hums now (audio.js) */
  hums() { return this.eng.foes.filter(f => f.loader && f.state !== 'sleep' && f.dead <= 0).map(f => ({ id: f.id === LOADER ? 'loader' : `loader-${f.id}`, name: 'engine', at: { x: f.p.x, y: 1, z: f.p.z }, gain: 1, reach: 12, rate: .8 + Math.abs(f.speed) * .05 + (f.state === 'rev' ? .4 : 0) })); }
  /* the gates as they should be; at once: without the time it takes them to move */
  gates(now = false) {
    const { level } = this; for (const g of level.gates) if (g.id !== 'start' && !g.moving) { const open = !!this.opens(g); if (open !== g.open && !now) this.noise('gate', g, 1.6, 20); g.open = open; if (now) g.k = +g.open; } if (now) { close(level); this.nav.gates(); }
  }
  /* to a step of the way, for trying out */
  leap(step) { if (!this.host) { this.say({ k: 'level', step }); return; } this.unwind(); this.adopt({ ...this.book.at(step, this.log), jumps: this.log.jumps + 1 }); this.tell(); }
  /* where this step begins; with a hook, if the plan starts without one and the record has it */
  place() { const { at: [x, v, y], yaw = 0 } = this.book.STEPS[this.log.step]; this.fallen = false; if (flying(this.eng.player)) this.ghost(false); this.saved = { ...this.heal.save(), pack: this.pack.save() }; this.stand({ x: x + (this.mate ? BESIDE * this.side : 0), y, z: -v }, yaw * RAD); this.pack.restore(this.saved.pack); if (this.plan.bare) this.heal.stock[HOOK] = +!!this.log.hook; this.life++; }
  /* ---- hints: asked for in the pause or in the console, never given by themselves ---- */
  askHint() { if (!this.host) { this.say({ k: 'level', hint: true }); this.eng.emit('hint', { asked: true }); return; } this.heardAsk(0); }
  heardAsk(side) {
    const q = (this.asker ??= new Hints(this.hints)).ask(side, !!this.mate?.here, this.log); if (q) { this.seek(q.id); this.eng.emit('hint', { text: q.text, n: q.n }); this.tellFx('hint', [Object.keys(this.hints.stages).indexOf(q.id), q.n]); } else if (side) { this.eng.emit('hint', { friend: true }); } else { this.eng.emit('hint', { asked: true }); this.tellFx('hint', [-1, 0]); }
  }
  toldHint([i, n]) { if (i === -1) { this.eng.emit('hint', { friend: true }); return; } const text = hint(this.hints.stages, Object.keys(this.hints.stages)[i], n); if (text) { this.seek(Object.keys(this.hints.stages)[i]); this.eng.emit('hint', { text, n }); } }

  /* the own things and the place, for when the page is loaded again; those of another level are none */
  store() { const P = this.eng.player; if (!this.keep) return; const { level, seed, log, heal, pack } = this; if (P.down > 0 || flying(P)) { const q = this.keep.get(); if (q && q.place === this.plan.id && q.seed === seed) this.keep.set({ ...q, log }); return; } this.keep.set({ place: this.plan.id, seed, log, p: { ...P.p }, yaw: P.yaw, hp: P.hp, shield: P.shield, ammo: [...P.ammo], heal: heal.save(), pack: pack.save(), holds: level.chests.map(c => c.holds) }); }
  recall() {
    const q = this.keep?.get(); if (q?.seed !== this.seed || q.place !== this.plan.id) return; const log = this.book.cleanLog(q.log), P = this.eng.player; if (!log) return; try {
      this.log = log; this.jumps = log.jumps; this.heal.restore(q.heal); this.pack.restore(q.pack); if (q.hp > 0) P.hp = q.hp; P.shield = Math.min(P.plate, q.shield); P.ammo = q.ammo; q.holds.forEach((h, i) => { this.level.chests[i].holds = h; }); P.p = { ...q.p }; this.eng.face(q.yaw); this.eng.snap(); this.t = Math.max(this.t, -.4);
    } catch { /* then without them */ }
  }

  /* ---- what the hands can reach besides crates: bolts, papers, the friend on the ground ---- */
  uses() {
    const list = []; for (const [id, from] of Object.entries(this.bolts)) { const g = this.level.gates.find(q => q.id === id); list.push({ x: g.x, y: g.y || 0, z: g.z, far: 1.9, time: .9, when: () => !this.log.doors.includes(id), say: () => this.at(this.eng.player.p) === from ? 'Pull the bolt' : null, no: 'Bolted from the other side', use: () => this.change({ do: 'bolt', id }) }); }
    this.papers.forEach(({ at, title }, id) => { if (at) { const [x, v, y] = at; list.push({ x, y, z: -v, far: 1.7, time: .15, say: () => this.sheet === id ? 'Put it back' : `Read: ${title}`, use: () => this.sheet === id ? this.sheet = null : this.read(id) }); } });
    if (this.mate) { const M = this.mate; list.push({ get x() { return M.p.x; }, get y() { return M.p.y; }, get z() { return M.p.z; }, far: 1.9, time: DOWN.help, when: () => M.here && !!M.down, say: () => 'Help your friend up', use: () => this.say({ k: 'level', up: true }) }); }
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
    super.step(h, pressed); if (this.sheet != null) { const { p, down } = this.eng.player; if (down > 0 || Math.hypot(p.x - this.sheetAt.x, p.z - this.sheetAt.z) > 1.6) this.sheet = null; } this.lying(h); this.stir(h); if (this.t > 0 && this.host) this.course(h); this.menace(h);
    const { rules, heal, hook, eng: { player: P } } = this; if ((this.told += h) > TELL && this.host) this.tell(); if ((this.kept += h) > KEEP) { this.kept = 0; this.store(); } if (this.t < 0 || this.over) return; if (rules.ammo) P.ammo = P.arms.map(w => w.mag); if (rules.items) { heal.stock.forEach((n, i) => { if (i !== HOOK) heal.stock[i] = ITEMS[i].max; }); hook.charge = 1; }
  }
  /* nobody is left behind: the run ends when the other one is at the way out as well; a friend whose line is gone is not waited for */
  waits(h) { const { mate } = this; if (!mate?.here || this.atExit(mate.p)) return false; if ((this.calls = (this.calls || 0) - h) <= 0) { this.calls = 6; this.eng.emit('hint', { wait: true }); } return true; }
  progress(h) {
    const { eng: { player: P }, log } = this; if (!flying(P) && this.book.ends(log) && this.beyond(P.p) && !this.left && !this.waits(h)) { this.left = true; this.change({ do: 'done' }); return; } if ((this.look -= h) > 0) return; this.look = SEE; this.lead(); if (flying(P)) return;
    const what = this.reaches[this.at(P.p)]; if (what && !log[what]) this.change({ do: 'reach', what });
  }
  /* whoever has asked for a hint is shown the way there for a while: hints.where(id, log, level) gives { at: [x, v, y] to stand, name, on: the thing itself, pointed at once one is there } or null */
  seek(id) { this.sought = { id, till: this.t + SOUGHT }; this.look = 0; }
  lead() { const s = this.sought, w = s && this.t < s.till && (this.hints.stage(this.log) === s.id) && this.hints.where?.(s.id, this.log, this); if (w) { this.wayTo(w.name, { x: w.at[0], y: w.at[2], z: -w.at[1] }); this.way.led = true; if (this.way.far > 1.6) return; if (w.on) { const p = this.eng.player.p, [x, v, y] = w.on; this.way = { name: w.name, to: { x, y, z: -v }, x, z: -v, far: Math.hypot(x - p.x, v + p.z), rise: 0, led: true }; return; } } this.sought = null; if (this.mate && this.rules?.arrow) Duo.prototype.lead.call(this); else this.way = null; }
  lob(d) { Duo.prototype.lob.call(this, d); }
  save() { this.saved = { ...this.heal.save(), pack: this.pack.save() }; }
  /* on the feet again where the last step begins, with everything one has and never with less than a start */
  again() { this.save(); this.shots = []; this.nades.clear(); this.hook.clear(); const { pack, eng: { player: P } } = this; this.place(); for (const g of P.slots) { const k = FEEDS[g], n = LEAST * GUNS[g].mag; if (pack.count(k) < n) pack.put(k, n); } if (!this.heal.stock[0]) this.heal.stock[0] = 1; this.heal.settle(); }
  harmed() {} took() {}

  /* ---- noclip and the console ---- */
  ghost(on = !flying(this.eng.player)) {
    const { eng, level, nav } = this, P = eng.player; if (on === flying(P)) return; if (on) { this.shut(); this.hook.clear(); this.nades.away(); this.heal.stop(); fly(P, true); } else { fly(P, false); P.p = land(P.p, nav, level.bounds); P.hp = Math.max(P.hp, 1); eng.snap(); } eng.emit('ghost', { on }); if (this.mate) this.say({ k: 'level', ghost: on });
  }
  /* what the console does; gives a line if it cannot be done now */
  deed(name, item = '') {
    if (name === 'hint') { this.askHint(); return ''; } const P = this.eng.player, { STEPS } = this.book; if (name === 'noclip') { if (P.down > 0) return 'Not at this moment'; this.ghost(); return ''; } if (name === 'heal') { if (P.down > 0) return 'Not at this moment'; P.hp = HEALTH; P.shield = P.plate; return ''; }
    if (name === 'step') { const n = /^\d+$/.test(item) ? +item : STEPS.findIndex(s => item && s.name.toLowerCase().startsWith(item)); if (!STEPS[n]) return STEPS.map((s, i) => `${i}: ${s.name}${i === this.log.step ? ' (here)' : ''}`).join('\n'); this.leap(n); return ''; }
    if (name === 'foes') { const [what, v] = item.split(/\s+/), { tune } = this.log; if (what === 'on' || what === 'off') { this.change({ do: 'tune', tune: { foes: what === 'on' } }); return ''; } if ((what === 'aim' || what === 'damage') && Number.isFinite(+v) && v && +v >= (what === 'aim' ? .1 : 0) && +v <= 5) { this.change({ do: 'tune', tune: { [what]: +v } }); return ''; } return `foes ${tune.foes ? 'on' : 'off'}\nfoes aim ${tune.aim}\nfoes damage ${tune.damage}\n1 is as built, 0.1 to 5`; }
    if (!this.mate && name === 'goto') return 'Nobody is with you'; return Versus.prototype.deed.call(this, name, item);
  }
  beside(p, yaw) { Versus.prototype.beside.call(this, p, yaw); }

  get score() { const fly = flying(this.eng.player) ? 'Noclip' : ''; if (!this.mate) return fly; const ms = this.ping?.(); return this.status?.() || fly || (ms ? `Together, ${ms} ms there and back` : 'Together'); }
  result() { return { ...super.result(), place: this.plan.id, falls: this.log.falls, papers: this.log.papers.length, ofPapers: this.papers.length, kills: this.log.gone.length + this.felled }; }   // whoever is down is down for both
}
