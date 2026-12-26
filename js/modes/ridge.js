/* Hallam Ridge: the second level for two (notes/sealed/T-564.md; owner: do not read on before you have played it. The map: core/ridge.js; what every level has: level.js). Here is only what is its own:
   the light and what it does (core/ridge-works.js), the air that carries people, two crews that come when they are called, and the keeper of the hall (core/ridge-boss.js).
     The host runs the works. What lasts is in the record; how long something still glows or stands open goes over with the pictures (`net`). How long a mirror still turns every page counts for itself.
     `net` is the works: War has a `works` of its own */
import { HINTS, DONE, WARM } from '../core/ridge-hints.js';
import { PAPERS } from '../core/ridge-papers.js';
import { Level } from './level.js';
import { RIDGE_WORKS as W, KEEPER as HALL, LINE, TOP } from '../core/ridge.js';
import { Works, WORKS, fresh } from '../core/ridge-works.js';
import { Keeper, KEEPER, LONE } from '../core/ridge-boss.js';
import { FOLK } from '../core/ridge-foes.js';
import { Cutter, Mender, Glint, CUTTERS, MENDER, GLINTS } from '../core/ridge-machines.js';
import * as book from '../core/ridge-log.js';
import { close, BASE, UP } from '../core/site.js';
import { GUNS } from '../core/combat.js';
import { FEEDS } from '../core/pack.js';
import { clear } from '../core/world.js';
import { clamp, lerp, wrap } from '../core/util.js';
import { flying } from '../core/ghost.js';

const { MIRRORS, points, lasting, LAST } = book, TURNED = { north: 0, east: Math.PI / 2, south: Math.PI, west: -Math.PI / 2 };
/* nobody has a compass: which way it will point, as whoever stands there sees it */
const seen = (to, yaw) => { if (to === 'up') return 'straight up'; const a = Math.abs(wrap(TURNED[to] - yaw)); return a < Math.PI / 4 ? 'away from you' : a > Math.PI * .75 ? 'towards you' : wrap(TURNED[to] - yaw) > 0 ? 'to the right' : 'to the left'; };
const PUSH = 8, HEFT = 60, STEPS = .34, CLIMB = 3.2;   // m/s a blow of HEFT throws somebody back; seconds between two steps on the iron stair, until the door over it opens
const SOLDER = W.receivers.filter(r => r.kind === 'solder').map(r => r.id);
const STANDS = ['phase', 'armour', 'hp', 'opened', 'rage'];   // what of the keeper is kept over a reload of the host's page
const TIMED = W.receivers.map(r => r.id);
/* on the same side of a gate or a wall */
const inHall = p => p.x > HALL.x0 && p.x < HALL.x1 && -p.z > HALL.v0 + .2 && -p.z < HALL.v1;   // the keeper has to do with nobody else
const RELIEF = [[0, 1], [2, 2], [3, 1]], MAGS = 3;   // ITEMS (core/heal.js): a medkit, bandages, a charge for the shield; magazines for each gun, or somebody who has come back once too often has nothing to shoot with
const across = (g, a, b) => g.axis === 'v' ? (a.z - g.z) * (b.z - g.z) < 0 : (a.x - g.x) * (b.x - g.x) < 0;
/* what the keeper is up to, on the screen */
const TOLD = { 1: ['It hangs from the roof. No shot goes through its plates', 'bad', 3.4], 2: ['It has taken the mirror', 'bad', 3.4], 3: ['Its arms have given way: shoot', 'ok', 3], free: ['It is down. The way for the light is free', 'ok', 3], open: ['It is open', 'ok', 3] };

export class Ridge extends Level {
  get book() { return book; } get folk() { return FOLK; } get reaches() { return { 'ridge-roofs': 'roof', 'ridge-salt': 'salt' }; } get patience() { return 10; }
  get hints() { return HINTS; } get papers() { return PAPERS; }
  get intro() { return 'What you came for is sealed in the great hall at the far end. Nothing here opens by hand'; } get outro() { return 'You got it, and you got out.'; }
  get tries() { return { mirror: 'mirror m1 north: turn a mirror (m1 to m7)' }; } get sounds() { return [...super.sounds, 'grab', 'hiss', 'howl', 'gas', 'lever', 'bolt', 'crane-land', 'power-up', 'step-metal']; }
  begin() { const { nav, level } = this, gates = nav.gates.bind(nav); this.net = new Works(level, W, { ...fresh(W), ...lasting(this.log) }); nav.gates = () => { gates(); for (const u of this.net.closed(nav)) nav.blocked[u] = 1; }; Object.assign(this, { trail: 0, sear: 0, climb: 0, anew: false, stood: this.host && this.keep?.get()?.keeper || null }); nav.gates(); }
  /* how the last fight stands, for when the host loads his page again in the middle of it */
  store() { super.store(); const b = this.beast, q = this.host && b && !(b.dead > 0) && this.keep?.get(); if (q) this.keep.set({ ...q, keeper: STANDS.map(k => b[k]) }); }

  /* ---- the works ---- */
  /* Something is done with them. Gates take their time to move, though the light goes through at once; the ways follow. now: without the time */
  work(f, now = false) {
    const { net, level, log } = this, key = net.key, was = level.gates.map(g => [g.open, g.k]), out = f(net);
    if (log.boss >= 2 && log.goal === 'held') { const i = net.segments.findIndex(s => s.hit.mirror === LAST); if (i >= 0) net.segments.length = i + 1; }   // the keeper has the mirror: from there on it is his. Before the return: the net may have been reckoned anew and come to the same key
    if (net.key === key) return out; if (!now) level.gates.forEach((g, i) => { const [open, k] = was[i]; g.k = k; if (g.open !== open) this.noise('gate', g, 1.6, 20); }); close(level); this.nav.gates(); return out;
  }
  opens(g) { return this.net.opens(g.id) ?? super.opens(g); }
  shape(now, was) {
    const { log } = this, leap = now || was?.jumps !== log.jumps; this.work(n => {
      const l = lasting(log); if (leap) { n.state = { ...fresh(W), ...l }; n.key = null; } else { for (const { id } of W.mirrors) if (n.state.m[id] !== l.m[id]) n.turn(id, l.m[id]); Object.assign(n.state, { melted: l.melted, port: l.port, doors: l.doors }); if (was.boss !== log.boss || was.goal !== log.goal) n.key = null; if (was.goal === 'held' && log.goal !== 'held') n.state.turn[LAST] = WORKS.turn; } n.close();
    }, leap);
  }
  stir(h) { this.turning(h); this.announce(); }
  turning(h) {
    const { net, log } = this; if (!this.host) { this.work(n => { const { turn } = n.state; for (const id in turn) if ((turn[id] -= h) <= 0) delete turn[id]; n.close(); }); return; }
    for (const q of this.work(n => n.step(h))) this.worked(q); if (log.goal === 'free' && net.works('core')) this.change({ do: 'open' });
  }
  /* both are told in words what works now and what has stopped, each page out of its own works; not what stood so when the page was loaded or the record changed under it */
  announce() {
    const { net, log } = this, key = `${log.jumps} ${log.falls ?? 0}`, now = Object.keys(DONE).filter(id => net.works(id) || net.melted(id)), warm = SOLDER.find(id => net.state.on[id] > .1 && !net.melted(id)), was = this.working; this.working = { key, now, warm }; if (this.mate && !this.mate.here) this.mute = this.t + 3; if (!was || was.key !== key || this.t < Math.max(3, this.mute || 0) || log.boss) return;
    const id = now.find(q => !was.now.includes(q)) ?? was.now.find(q => !now.includes(q)); if (id && DONE[id][+!now.includes(id)]) this.eng.emit('works', { id, text: DONE[id][+!now.includes(id)] }); else if (warm && was.warm !== warm) this.eng.emit('works', { id: warm, text: WARM });
  }
  /* something has happened in the works, on the page of the host */
  worked({ id, what }) {
    const r = W.receivers.find(q => q.id === id), m = MIRRORS[id], at = r ? { x: r.x, y: r.y, z: -r.v } : { x: m.x, y: m.y + LINE, z: -m.v };
    if (what === 'burns') { if (this.net.segments.some(s => s.hit.mirror === id)) this.clang('hiss', at, .8, 26); return; } if (what === 'melted') { this.change({ do: 'melt', id }); this.clang('break', at, 1.3, 34); if (id === 's1') { const g = this.level.gates.find(q => q.id === 'leaf'); this.clang('crane-land', g, 1.8, 60); this.iron.quake(g, .6); this.call('b'); } return; }
    if (what === 'off') { this.clang('power-down', at, .5, 20); return; } this.clang(r.kind === 'steam' ? 'gas' : 'power-up', at, 1.2, 30); if (r.kind === 'steam') this.clang('gas', this.level.gates.find(q => q.id === r.gate), 2, 60);   // the gate it opens is far away and out of sight: heard from there, too
    if (id === 'r1' && !this.log.call && this.log.tune.foes) { this.change({ do: 'call', v: 1 }); this.change({ do: 'bolt', id: 'bolt-west' }); this.clang('crash', this.level.gates.find(q => q.id === 'bolt-west'), 1.4, 50); this.call('a'); }   // it was heard: two come in from the yard, one by the gallery
  }
  /* a crew has heard where they are */
  call(crew) { const { p } = this.own; for (const f of this.eng.foes) if (f.from?.crew === crew && !f.machine) f.hear(p); }
  moving() { const { on, hold } = this.net.state, t = o => id => Math.round((o[id] || 0) * 100); return { ...super.moving(), net: [...TIMED.map(t(on)), ...TIMED.map(t(hold))] }; }
  others(now, h) {
    const q = now.b.m.net, n = TIMED.length; if (q !== this.seenNet && q?.length === n * 2 && q.every(v => v >= 0 && v <= 1600)) { this.seenNet = q; const back = i => Object.fromEntries(TIMED.map((id, k) => [id, q[i + k] / 100]).filter(([, v]) => v > 0)); this.work(w => { w.state.on = back(0); w.state.hold = back(n); w.close(); }); } super.others(now, h);
  }
  valve(id) { if (!Object.hasOwn(W.valves, id)) return; if (!this.host) { this.say({ k: 'level', valve: id }); return; } this.clang('lever', this.level.gates.find(g => g.id === id), 1); this.work(n => n.valve(id)); }
  heard(q) { super.heard(q); if (this.host && typeof q.valve === 'string') this.valve(q.valve); }

  /* ---- what it does to whoever is in it ---- */
  /* where players get to: through the light, which nobody else walks into, through what they can open by hand from where they are, and up the warm air */
  guide(to) {
    const { nav, level, eng: { player: { p } } } = this, me = nav.cell(p.x, p.z, p.y), hot = W.flues.filter(f => this.net.works(f.plate)), key = `${hot.map(f => f.id + (p.y > f.y0 + 2))} ${level.gates.map(g => +(g.k > .6)).join('')}`; let g = this.paths;
    if (!g) { g = this.paths = Object.create(nav); g.blocked = new Uint8Array(nav.n); g.kept = new Map(); }
    const to_ = (x, z, y) => g.field(x, z, y)[me] >= 0;
    const hands = Object.entries({ ...W.bolts, ...W.valves }), near = () => hands.filter(([id, q]) => !g.open.has(id) && to_(q.x, -q.v, q.y));
    if (g.key !== key || near().length) {   // the ways to every bolt are kept, so that a step costs nothing
      g.key = key; const open = g.open = new Set(), up = []; for (const f of hot) if (p.y > f.y0 + 2) { const [a, b, c, d] = f.at; for (let u = 0; u < nav.n; u++) if (nav.X[u] > a && nav.X[u] < c && -nav.Z[u] > b && -nav.Z[u] < d && Math.abs(nav.Y[u] - f.y0) < 1) up.push(u); }   // nobody falls down a shaft while warm air rises in it
      const shut = () => { g.blocked.fill(0); g.kept.clear(); nav.under.forEach((o, i) => { const q = level.gates[i]; if (q.k < .6 && !open.has(q.id)) for (const u of o) g.blocked[u] = 1; }); for (const u of up) g.blocked[u] = 1; };
      shut(); for (let more = true; more;) { more = false; for (const [id] of near()) { open.add(id); more = true; } if (more) shut(); }
    }
    if (to_(to.x, to.z, to.y)) return { nav: g, via: null };
    for (const f of W.flues) { const [a, b, c, d] = f.at, x = (a + c) / 2, z = -(b + d) / 2, top = g.cell(to.x, to.z, to.y); if (top >= 0 && to_(x, z, f.y0) && [[a - .8, z], [c + .8, z], [x, -b + .8], [x, -d - .8]].some(([u, w]) => { const k = g.cell(u, w, f.y1); return k >= 0 && g.field(to.x, to.z, to.y)[k] >= 0; })) return { nav: g, via: { x, z, y: f.y0 } }; }
    return { nav: g, via: null };
  }
  menace(h) {
    const { eng: { player: P }, net } = this, up = P.down <= 0 && !flying(P); this.sear = Math.max(0, this.sear - h); this.spared = P.down > 0 ? WORKS.spare : Math.max(0, (this.spared || 0) - h); if (up && !this.sear && !this.spared && !this.over && net.burns(P.p, P.tall)) { const n = WORKS.warms[this.scald ?? 0] ?? WORKS.hurt; if (!this.scald && !(this.warned > this.t)) { this.warned = this.t + 25; this.eng.emit('locked', { why: 'The light burns. Slide under it' }); } this.scald = (this.scald || 0) + 1; this.cool = WORKS.cools; this.sear = WORKS.every; this.noise('burn', P.p, 1); this.wound(n, { ...P.p, vx: 0, vz: 0, by: null }); } if (this.scald && (this.cool -= h) <= 0) this.scald = 0;
    if (this.host && (this.trail -= h) < 0) { this.trail = 3; for (const f of this.eng.foes) if (f.from?.call && f.dead <= 0 && !f.met) { if (f.see) f.met = true; else { const q = this.preys.filter(o => o.down <= 0).sort((a, b) => Math.hypot(a.p.x - f.p.x, a.p.z - f.p.z) - Math.hypot(b.p.x - f.p.x, b.p.z - f.p.z))[0]; if (q) f.hear(q.p, true); } } }   // whoever was called knows the way until he has met somebody
    if (this.host) for (const f of [...this.eng.foes]) {
      if (!f.machine && f.dead <= 0) { const { p, dry } = f, hot = net.burns(p, WORKS.tall); if (hot && dry && Math.hypot(dry.x - p.x, dry.z - p.z) < .5 && !net.burns(dry, WORKS.tall)) { p.x = dry.x; p.z = dry.z; } else if (!hot) f.dry = { ...p }; }   // nobody of them walks into it; only whom it is turned on is burned
      if (f.dead > 0 || f.boss || (f.sear = Math.max(0, (f.sear || 0) - h))) continue; const y0 = f.p.y + (f.machine ? f.shape.from : 0), tall = f.machine ? f.shape.to - f.shape.from : lerp(WORKS.tall, 1.1, f.low); if (!net.burns({ x: f.p.x, y: y0, z: f.p.z }, tall)) continue; f.sear = WORKS.every; if (f.machine) f.struck?.({ n: WORKS.hurt, light: true }); else this.hurt(f, WORKS.hurt);
    }
    if (up) this.carried(P); this.footsteps(h);
  }
  hot(p) { return !!this.net.burns(p); }
  /* nobody gets up in the light */
  place() { super.place(); const { p } = this.eng.player, x = p.x; for (const d of [0, 1.6, -1.6, 2.6, -2.6]) { p.x = x + d; if (!this.net.burns(p, WORKS.tall, 1)) break; } this.eng.snap(); }
  /* hot air carries whoever stands in the shaft; in a cold one one falls, softly */
  carried(P) {
    const s = this.net.lift(P.p); if (!s || P.move) return; if (!s.hot) { P.v.y = Math.max(P.v.y, -s.sink); return; } const v = clamp((s.float - P.p.y) * 3, -2, s.rise); if (P.grounded && v < .4) return; P.grounded = false; P.airTime = 9; P.v.y = v;
  }
  footsteps(h) { if (!this.climb || !this.host) return; const was = this.climb; this.climb = Math.max(0, was - h); if (Math.ceil(was / STEPS) !== Math.ceil(this.climb / STEPS)) this.clang('step-metal', { x: -18.6, y: UP * (1 - this.climb / CLIMB), z: -55.8 }, 1.6, 34); if (!this.climb) { this.change({ do: 'bolt', id: 'bolt-fins' }); this.call('f'); } }
  /* a blow of a machine. quiet: no push, it only hurts */
  sting(n, dir, quiet) { const P = this.eng.player; if (P.down > 0 || flying(P) || P.dodging && !quiet) return; if (!quiet) { P.v.x += dir.x * PUSH * n / HEFT; P.v.z += dir.z * PUSH * n / HEFT; this.shake(P.p, Math.min(.9, n / HEFT)); } this.wound(n, { ...P.p, vx: dir.x, vz: dir.z, by: { far: true } }); }
  blow(q, n, dir, quiet = false) { if (n <= 0) return; if (q === this.own) this.sting(n, dir, quiet); else this.tellFx('hurt', [n, dir.x, dir.z, +quiet]); }
  get fx() { return { hurt: { n: 4, go: (n, x, z, quiet) => { if (n > 0 && n <= 100 && Math.hypot(x, z) < 1.1) this.sting(n, { x, z }, !!quiet); } } }; }

  /* ---- machines ---- */
  machineKinds() {
    const pipes = [-32, .5, -4.2, 13.2, BASE - .5, -.5], cellar = [20, 8.8, 46.2, 35, BASE - .5, -.5];
    return [
      { id: CUTTERS[0], crew: 'saw', make: () => new Cutter({ id: CUTTERS[0], at: [-14.6, 11.4, BASE], yaw: 180, room: pipes }), zone: 'ridge-pipes' },
      { id: CUTTERS[1], crew: 'saws', make: () => new Cutter({ id: CUTTERS[1], at: [27.6, 21.4, BASE], yaw: 180, room: cellar }), zone: 'ridge-cellar' }, { id: CUTTERS[2], crew: 'saws', make: () => new Cutter({ id: CUTTERS[2], at: [44, 28.4, BASE], yaw: 180, wake: 11.5, room: cellar }), zone: 'ridge-cellar' },
      { id: CUTTERS[3], crew: 'a', make: () => new Cutter({ id: CUTTERS[3], at: [-15, 11, 0], yaw: 270, room: [-46, 2.4, -11.4, 32.8, -.5, 1.4], awake: true }), zone: 'ridge-boiler', when: l => l.call === 1 },   // the first crew lets one loose
      { id: CUTTERS[4], crew: 'b', make: () => new Cutter({ id: CUTTERS[4], at: [21, 31, TOP], yaw: 270, room: [-46, 2.4, 26.2, 35, TOP - .5, TOP + 1.4], awake: true }), zone: 'ridge-bridge' },
      { id: CUTTERS[5], crew: 'c', make: () => new Cutter({ id: CUTTERS[5], at: [34, 32.4, TOP], yaw: 270, room: [20, 14.6, 46, 35, TOP - .5, TOP + 1.4] }), zone: 'ridge-gallery' },
      { id: MENDER, crew: 'saws', make: () => new Mender({ id: MENDER, at: [42, 30, BASE], room: cellar }), zone: 'ridge-cellar' },
      { id: GLINTS[0], crew: 'd', make: () => new Glint({ id: GLINTS[0], at: [-10.4, 25.6, 2.2], yaw: 90, room: [-20.8, 18.4, 18.4, 29] }), zone: 'ridge-cut' }, { id: GLINTS[1], crew: 'e', make: () => new Glint({ id: GLINTS[1], at: [1.8, 40, 2.2], yaw: 180, room: [-14, 34.2, 13, 49.4] }), zone: 'ridge-salt' },
      { id: KEEPER, make: () => new Keeper(HALL, 1), zone: 'ridge-hall', when: l => l.goal === 'held' && l.boss > 0, late: true },
    ];
  }
  built(kind, show) { const f = super.built(kind, show); f.crew = kind.crew; return f; }
  worldOf(f) { return f.boss ? this.steel : this.tin; }
  get tin() {
    const { net, eng, nav, iron } = this; return this.cans ??= { get gates() { return iron.gates; }, get foes() { return eng.foes; }, preys: iron.preys, noise: iron.noise, quake: iron.quake, beaten: iron.beaten, nav, lines: () => net.segments, hit: (q, n, dir, quiet) => this.blow(q, n, dir, quiet), mended: f => eng.foes.some(o => o.mender && o.crew === f.crew && !(o.dead > 0)) };
  }
  /* somebody of the table: he comes in where nobody looks, if he has such places; the one with the mirror is told which */
  born(c) {
    const f = super.born(c), seen = ([x, v, y]) => this.preys.some(q => q.down <= 0 && clear({ x: q.p.x, y: q.p.y + 1.6, z: q.p.z }, { x, y: y + 1.3, z: -v })); if (c.unseen) { const [x, v, y] = c.unseen.find(q => !seen(q)) || c.unseen[0]; f.p = { x, y, z: -v }; f.up = false; }
    if (f.operator) { const { x, v, y } = MIRRORS.m4, ridge = this; f.mirror = { p: { x, y, z: -v }, get wrong() { return ridge.log.port && points(ridge.log, 'm4') !== 'east'; }, back: () => this.change({ do: 'mirror', id: 'm4', to: 0 }) }; } return f;
  }

  /* ---- the keeper of the hall ---- */
  get steel() {
    const ridge = this, { net } = this; return this.crane ??= { get preys() { return ridge.preys.filter(q => inHall(q.p)); }, rand: () => this.rand(), burning: (p, r, low, high) => !!net.burns({ x: p.x, y: low, z: p.z }, high - low, r + WORKS.radius), noise: (name, at, loud = 1, reach = 30) => this.clang(name, at, loud, reach), quake: this.iron.quake, get lone() { return !ridge.mate; }, hit: (q, n, dir, quiet) => this.blow(q, this.mate ? n : Math.ceil(n * LONE.takes), dir, quiet),
      take: () => { this.shake(HALL, .6); }, phase: v => { this.change({ do: 'boss', v }); this.relief(); }, cut: i => { this.change({ do: 'cut', i }); const { x, v } = HALL.vats[i]; this.clang('crash', { x, y: 0, z: -v }, 1.8, 50); }, get vats() { return HALL.vats.map((_, i) => !ridge.log.cut.includes(i)); },
      beaten: f => { this.kills++; const at = { ...f.middle }; this.burstAt(at); this.tellFx('scrap', [KEEPER, at.x, at.y, at.z]); this.change({ do: 'free' }); } };
  }
  /* what falls out of it when something of it has broken for good: something to heal and to shoot with, for each of the two his own */
  relief() { const { beast: b } = this; if (!b) return; for (const of of this.mate ? [0, 1] : [0]) {
      const p = b.ground.near({ x: b.p.x + (of ? 1.7 : -1.7), z: b.p.z }), guns = of ? [this.mate.weapon, this.mate.other].filter(g => GUNS[g]) : this.eng.player.slots, shots = {}; for (const g of guns) shots[FEEDS[g]] = (shots[FEEDS[g]] || 0) + MAGS * Math.max(4, GUNS[g].mag);
      [...RELIEF, ...Object.entries(shots).map(([k, n]) => [+k, n])].forEach(([item, n], i) => this.change({ do: 'drop', thing: { id: this.fresh(), x: p.x + (i % 2 ? .3 : -.3), y: 0, z: p.z + (i > 1 ? .3 : -.3), item, n, of } }));
    } }
  /* He wakes when somebody comes into his hall. After a knockdown of both he and what hangs there are whole */
  keeper() {
    const { log, eng } = this, b = this.beast; if (this.anew) { this.anew = false; if (b) eng.foes = eng.foes.filter(f => f !== b); this.change({ do: 'whole' }); return; } if (log.goal !== 'held') { if (b && !(b.dead > 0)) eng.foes = eng.foes.filter(f => f !== b); return; }
    const inside = this.preys.some(q => q.down <= 0 && this.at(q.p) === 'ridge-hall' && -q.p.z > 52.4); if (!log.tune.foes) { if (inside) this.change({ do: 'free' }); return; } if (!log.boss) { if (inside) this.change({ do: 'boss', v: 1 }); return; }
    if (!b) { const f = this.built({ make: () => new Keeper(HALL, log.boss), zone: 'ridge-hall' }), q = this.stood; this.stood = null; if (Array.isArray(q) && q[0] === log.boss && q.every(Number.isFinite)) STANDS.forEach((k, i) => { f[k] = q[i]; }); eng.foes.push(f); this.clang('servo', f.p, 1.8, 60); }
  }
  course() {
    const { log } = this; if (log.call < 2 && !this.climb && log.tune.foes && [12, 13, 14].filter(id => log.gone.includes(id)).length > 2 && this.preys.some(q => this.at(q.p) === 'ridge-salt')) { this.climb = CLIMB; this.change({ do: 'call', v: 2 }); }   // the last crew comes up the iron stair outside, heard before it is there
    if (log.call > 1 && !this.climb && !log.doors.includes('bolt-fins')) this.climb = STEPS;   // the host has loaded his page again while they were on the stair
    this.keeper();
  }
  regroup() { super.regroup(); this.stood = null; if (this.host) this.anew = this.log.goal === 'held' && (this.log.boss > 0 || this.log.cut.length > 0); }
  unwind() { this.stood = null; this.climb = 0; this.anew = false; if (this.beast) this.eng.foes = this.eng.foes.filter(f => !f.boss); }
  get theme() { return this.log.goal === 'held' && this.log.boss ? 'boss' : null; }
  get felled() { return +(this.log.goal !== 'held'); }

  /* ---- what the hands can reach besides crates ---- */
  uses() {
    const list = [], gate = id => this.level.gates.find(g => g.id === id), crank = (id, x, v, y, more) => list.push({ x, y, z: -v, far: 2.4, time: WORKS.hand, wide: true, no: 'It carries this mirror', when: () => id !== LAST || this.log.goal !== 'open',
      say: () => { const q = MIRRORS[id], to = q.names[(this.log.m[id] + 1) % q.names.length]; return id === LAST && this.log.boss >= 2 && this.log.goal === 'held' ? null : `Turn mirror ${id.slice(1)} ${seen(to, this.eng.player.yaw)}${this.net.segments.some(s => s.hit.mirror === id) ? '' : ': no light on it now'}`; }, use: () => this.change({ do: 'mirror', id, to: (this.log.m[id] + 1) % MIRRORS[id].names.length }), ...more });
    for (const { id, x, v, y } of W.mirrors) crank(id, x, v, y); for (const { mirror, x, v, y } of W.cranks) crank(mirror, x, v, y);
    for (const [id, { x, v, y }] of Object.entries(W.valves)) { const g = gate(id), at = { x, y, z: -v }; list.push({ ...at, far: 1.6, time: .5, wide: true, when: () => !across(g, at, this.eng.player.p) && !this.net.opens(id), say: () => 'Open the gate by hand, for a moment', use: () => this.valve(id) }); }
    for (const [id, { x, v, y }] of Object.entries(W.bolts)) { const g = gate(id), at = { x, y, z: -v }; list.push({ x: g.x, y: g.y || y, z: g.z, far: 1.9, time: .9, when: () => !this.log.doors.includes(id), say: () => across(g, at, this.eng.player.p) ? null : 'Pull the bolt', no: 'Bolted from the other side', use: () => this.change({ do: 'bolt', id }) }); }
    { const { x, v, y } = W.port; list.push({ x, y, z: -v, far: 1.7, time: .6, wide: true, when: () => !this.log.port, say: () => 'Open the shield before the glass', use: () => this.change({ do: 'shield' }) }); }
    /* what holds a gate, for whoever tries it by hand */
    for (const r of W.receivers) { const g = r.gate && gate(r.gate); if (!g) continue; const solder = r.kind === 'solder', by = W.valves[r.gate], at = by && { x: by.x, z: -by.v }; list.push({ x: solder ? r.x : g.x, y: g.y || 0, z: solder ? -r.v : g.z, far: 2.2, time: 1, wide: true, when: () => solder ? !this.log.melted.includes(r.id) : !this.net.opens(r.gate) && (!at || across(g, at, this.eng.player.p)), say: () => null, no: solder ? 'Soldered shut' : 'Shut. The copper pipes run into it', use() {} }); }
    list.push({ x: HALL.x, y: 0, z: -HALL.v, far: 3, time: 1.2, wide: true, when: () => this.log.goal === 'open', say: () => 'Take what is in it', use: () => this.change({ do: 'goal' }) }); return [...list, ...super.uses()];
  }
  /* what has just changed, for the ears and the notes on the screen */
  news(was, l) {
    if (l.jumps !== was.jumps) return; for (const { id, x, v, y } of W.mirrors) if (l.m[id] !== was.m[id]) this.noise('servo', { x, y, z: -v }, 1, 22); if (l.port && !was.port) this.noise('lever', { x: W.port.x, y: 0, z: -W.port.v }, 1); super.news(was, l);
    if (l.boss !== was.boss && l.boss) this.eng.emit('giant', { v: l.boss }); if (l.goal !== was.goal && TOLD[l.goal]) this.eng.emit('giant', { v: l.goal }); if (l.melted.length > was.melted.length) this.eng.emit('molten', {});
  }
  notice(e) { return e.name === 'giant' ? TOLD[e.v] || null : e.name === 'molten' ? ['Something has melted through', 'ok', 2] : null; }
  hums() {
    const out = super.hums(), { p } = this.eng.player, hum = (id, name, at, gain, reach, rate) => out.push({ id, name, at, gain, reach, rate }); let best = null, far = 14; for (const s of this.net.segments) { const c = k => clamp(p[k], Math.min(s.from[k], s.to[k]), Math.max(s.from[k], s.to[k])), at = { x: c('x'), y: c('y'), z: c('z') }, d = Math.hypot(at.x - p.x, at.y - p.y, at.z - p.z); if (d < far) { far = d; best = { at, thin: s.thin }; } } if (best) hum('light', 'beam', best.at, best.thin ? .15 : .5, 7, best.thin ? 1.6 : .7);
    for (const r of W.receivers) if (r.kind === 'steam' && this.net.works(r.id)) { const g = this.level.gates.find(q => q.id === r.gate); hum(`steam-${r.id}`, 'gas', { x: g.x, y: (g.y || 0) + 1.5, z: g.z }, .9, 34, 1.1); }
    for (const f of this.eng.foes) if (!(f.dead > 0)) { if (f.cutter && f.spin > .08) hum(`cut-${f.id}`, 'saw', { ...f.p }, .4 + f.spin, 14, .7 + f.spin * .5); if (f.glint && (f.state === 'hum' || f.state === 'ray')) hum(`glint-${f.id}`, 'beam', { ...f.p }, 1.2, 22, f.state === 'hum' ? 1.2 + f.t * .4 : 2); if (f.mender && f.state === 'mend') hum('mend', 'gas', { ...f.p }, .8, 16, 1.8); } return out;
  }

  /* ---- out ---- */
  beyond(p) { return p.z < this.plan.yard.z + 1.6; }
  deed(name, item = '') {
    if (name !== 'mirror') return super.deed(name, item); const [id, to] = item.split(/\s+/), q = Object.hasOwn(MIRRORS, id) && MIRRORS[id], n = q ? q.names.indexOf(to) : -1; if (n < 0) return W.mirrors.map(p => `${p.id}: ${points(this.log, p.id)} (${p.names.join(', ')})`).join('\n'); return this.change({ do: 'mirror', id, to: n }) ? '' : 'It is there already, or not to be turned now';
  }
}
