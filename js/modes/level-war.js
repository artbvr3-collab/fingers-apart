/* The fight in a level for two: enemies who are the same for both players, being shot down, being helped up (notes/yard.md). level.js builds on it; who and what there is
   comes from the level: folk, machineKinds, sounds, fx, worldOf (level.js tells all of them).
     The host runs the enemies (core/level-foes.js) and sends a picture of them FILM times a second (photo, over `state`), and as a word whatever happens once:
       fx: shot [x, y, z, vx, vy, vz, weapon] | snipe [id, x, y, z, dx, dy, dz] | warn [id] | reload [x, y, z] | crack [x, y, z] | fell [id, head]
     The guest shows them, decides on his own hits and says so: hurt { id, by, … } | loud [x, y, z] | near [x, y, z, far].
     Whether a bullet of an enemy hits a player is decided where that player is.
   Shot down with a friend near: one lies there until he helps (hold Reload), or gets up alone at the last step. Both down: back to that step, and the crews
   that are not beaten yet are whole again. Alone: at once. */
import { Field } from './field.js';
import { Fight } from './fight.js';
import { Site } from './site.js';
import { harm } from './versus.js';
import { Prey, Film, born, here, again, photo, cleanScene, show, beamOf, struckBy, BEAM } from '../core/level-foes.js';
import { RUN_OVER, FLING } from '../core/machines.js';
import { Crew } from '../core/squad.js';
import { spoils } from '../core/pack.js';
import { FRAG } from '../core/heal.js';
import { BATON } from '../core/melee.js';
import { wound, spare, damageOf, HEALTH, BLAST, FERRO, GUNS } from '../core/combat.js';
import { HEAR, BULLET, TALL } from '../core/foe.js';
import { setLevel, support, clear } from '../core/world.js';
import { lerp, clamp } from '../core/util.js';
import { flying } from '../core/ghost.js';

const FILM = 1 / 20, NOISY = .25, TOKENS = 2;   // seconds between two pictures; between two words that somebody shoots; how many may shoot at one player at a time
export const DOWN = { least: 1.4, bleed: 45, help: 2.4, give: 1.1, hp: 45 };   // seconds somebody lies at least; until he gets up alone; Reload held to help, to give up; the health one is helped up with
export const SOUNDS = ['rev', 'crash', 'servo', 'alarm', 'break', 'stomp', 'hydraulic', 'sweep', 'slam', 'dying', 'power-down'];   // what machines are heard with, on both sides
const list = (q, n) => Array.isArray(q) && q.length === n && q.every(v => Number.isFinite(v) && Math.abs(v) < 400), spot = ([x, y, z]) => ({ x, y, z });

export class War extends Field {
  /* what the level gives: everybody of its table, machines, what else is heard over the line, words of its own over the line */
  get folk() { return []; } machineKinds() { return []; } get sounds() { return SOUNDS; } get fx() { return {}; }
  clock = 0; filmed = 0; hush = 0; lies = 0; asked = 0; gave = 0; falls = 0;
  /* once the record is there */
  arm() {
    const { eng, mate, level } = this, P = eng.player; this.film = new Film(); this.dying = new Set(); this.own = new Prey(P, () => flying(P)); this.preys = [this.own]; if (mate) this.preys.push(this.friend = new Prey(mate, () => !mate.here || !!this.status?.() || this.mateFlies));
    if (this.host) { for (const z of level.zones) z.team = true; const crew = this.crew = new Crew(level, this.nav, this.rand), step = crew.step.bind(crew); crew.step = (h, Q, foes, k) => step(h, Q, foes.filter(f => !f.machine && !f.sniper && !f.busy), k); } this.ready = true; this.people(); this.retune();
  }
  retune() { super.retune(); const t = this.log?.tune; if (t) { this.foe.error /= t.aim; this.foe.first = 1 + (this.foe.first - 1) / t.aim; } }
  /* the enemies as the record knows them; only: these, the others go on as they are */
  people(only = null) {
    const { eng, level } = this; if (!this.ready) { eng.foes = []; eng.enemy = null; eng.valid = eng.on = false; return; } if (!this.host) { eng.foes = []; return; } if (!only) this.crew.reset();
    const stay = only ? eng.foes.filter(f => !only.includes(f.from?.id)) : [], cast = this.folk.filter(c => here(this.log, c) && (!only || only.includes(c.id))); eng.foes = [...stay, ...cast.map(c => this.born(c)), ...(only ? [] : this.machines())]; eng.enemy = null; eng.valid = eng.on = false;
  }
  /* a machine that is there from the beginning, until it is beaten; one with `late` comes when the level lets it (course) */
  machines() { const { log } = this; return !log.tune.foes ? [] : this.machineKinds().filter(q => !q.late && !log.gone.includes(q.id) && (!q.when || q.when(log))).map(q => this.built(q)); }
  built({ make, zone }, show = false) { const f = make(show); f.zone = this.level.zones.find(z => z.id === zone) || this.level.zones[0]; return f; }
  born(c) { return born(c, this.level.zones.find(z => z.id === c.zone), this.rand); }
  /* the record says something else about who is there */
  muster(was) {
    if (!this.ready) return; const l = this.log, now = this.folk.filter(c => here(l, c)).map(c => c.id), old = was ? this.folk.filter(c => here(was, c)).map(c => c.id) : []; if (was && (was.tune.aim !== l.tune.aim)) this.retune(); for (const id of now) this.dying.delete(id);
    if (!this.host || !was) return; if (was.tune.foes !== l.tune.foes) { this.people(); return; } const fresh = now.filter(id => !old.includes(id)); this.eng.foes = this.eng.foes.filter(f => f.dead > 0 || !f.from || f.machine || now.includes(f.from.id)); if (fresh.length) this.people(fresh);
    for (const q of this.machineKinds()) if (q.when && !q.late && l.tune.foes && q.when(l) && !q.when(was) && !l.gone.includes(q.id) && !this.eng.foes.some(f => f.id === q.id)) this.eng.foes.push(this.built(q));
  }
  dark(a, b) { const { level } = this; return level.flood < .5 && !!level.sky?.(b.x, b.y + 1, b.z); }

  /* ---- one step of everybody else ---- */
  act(h, place) {
    const { eng, level } = this; this.clock += h; this.hush = Math.max(0, this.hush - h); if (!this.host) { this.watch(h); return; }
    for (const q of this.preys) if (q.down <= 0) { const noise = q.reload > 0 && !q.loading; q.loading = q.reload > 0; if (noise || q.running) for (const f of eng.foes) if (f.dead <= 0 && !f.machine) { const d = Math.hypot(f.p.x - q.p.x, f.p.y - q.p.y, f.p.z - q.p.z); if (noise && d < HEAR.reload) f.hear(q.p, f.kind === 'pusher'); if (q.running && d < HEAR.run) f.hear(q.p); } }
    const was = eng.foes.map(f => [f.p.x, f.p.z]), w = { ...place, preys: this.preys, dark: (a, b) => this.dark(a, b), free: s => !eng.foes.some(f => f.spot === s), token: f => eng.foes.filter(o => o !== f && o.prey === f.prey && o.burst > 0).length < TOKENS, shoot: (f, y) => this.shoot(f, y), snipe: f => this.snipe(f), warn: f => { this.tellFx('warn', [f.id]); this.warning(f); }, reload: (_, f) => { const at = { x: f.p.x, y: f.p.y + 1.2, z: f.p.z }; this.rattle(at); this.tellFx('reload', [at.x, at.y, at.z]); } };
    for (const f of eng.foes) { if (f.vis && f.met === null) f.met = this.t; if (f.machine) { f.gun = f.dudFor(this.own) ? -1 : undefined; f.step(h, this.foe, this.worldOf(f)); continue; } w.P = f.sniper ? null : f.pick(h, w); if (f.dudFor) f.gun = f.dudFor(this.own) ? -1 : undefined; f.step(h, this.foe, w); }
    this.apart(h, was); this.photograph(h);
  }
  /* bodies keep apart; whoever walks against another one in a narrow place gets past after a moment (as in fight.js) */
  apart(h, was) {
    const { foes } = this.eng, folk = foes.filter(f => !f.machine && !f.sniper && f.dead <= 0), bodies = [...folk, ...this.preys.filter(q => q.down <= 0)];
    for (const a of folk) for (const b of bodies) if (a !== b && !(b.who === undefined && (a.pass > 0 || b.pass > 0)) && Math.abs(a.p.y - b.p.y) < 1.5) { const x = a.p.x - b.p.x, z = a.p.z - b.p.z, d = Math.hypot(x, z) || 1; if (d < .75) { const push = Math.min(.75 - d, 3 * h); a.p.x += x / d * push; a.p.z += z / d * push; } }
    foes.forEach((f, i) => { if (!folk.includes(f)) return; const [x, z] = was[i]; f.pass = Math.max(0, f.pass - h); f.held = f.speed > .5 && Math.hypot(f.p.x - x, f.p.z - z) < .3 * h ? f.held + h : Math.max(0, f.held - h); if (f.held > .5) { f.held = 0; f.pass = 1; } }); if (foes.some(f => f.down && f.dead <= 0)) this.eng.foes = foes.filter(f => !(f.down && f.dead <= 0));
  }
  /* what the machines ask for, and what they do. `gates` is a number or a word that changes when a gate moves which counts for them */
  worldOf(f) { return this.iron; }
  get swings() { return this.level.gates.map(g => +(g.k < .6)).join(''); }
  get iron() {
    const { level } = this, mode = this; return this.works ??= { preys: this.preys, get lit() { return level.flood > .5; }, get gates() { return mode.swings; }, noise: (name, at, loud = 1, reach = 18) => this.clang(name, at, loud, reach), quake: (at, force) => { this.shake(at, force); this.tellFx('quake', [at.x, at.z, force]); },
      run: (q, dir) => { if (q === this.own) this.ranOver(dir); else this.tellFx('run', [dir.x, dir.z]); }, beaten: f => this.scrap(f), spotted: (f, q) => { this.clang('alarm', f.p, 1.5, 45); this.tellFx('spotted', [f.id]); this.eng.emit('spotted', {}); for (const o of this.eng.foes) if (o.dead <= 0 && !o.machine && o.from.told) { o.hear(q.p, true); if (o.sniper) o.at = { ...q.p }; } } };
  }
  clang(name, at, loud = 1, reach = 18) { this.noise(name, at, loud, reach); this.tellFx('clang', [this.sounds.indexOf(name), at.x, at.y || 0, at.z, loud, reach]); }
  shake(at, force) { const { p } = this.eng.player; this.eng.emit('quake', { force: clamp(force * (1.2 - Math.hypot(p.x - at.x, p.z - at.z) / 26), 0, 1.2), at }); }
  get beast() { return this.eng.foes.find(f => f.boss) || null; }
  ranOver(dir, n = RUN_OVER) { const P = this.eng.player; if (P.down > 0 || flying(P)) return; P.v.x += dir.x * FLING; P.v.z += dir.z * FLING; this.wound(n, { ...P.p, vx: dir.x, vz: dir.z, by: { far: true } }); this.shake(P.p, .9); }
  /* a machine is beaten */
  scrap(f) { const at = { ...f.middle }; this.kills++; this.burstAt(at); this.tellFx('scrap', [f.id, at.x, at.y, at.z]); if (this.host) this.change({ do: 'gone', id: f.id }); }
  burstAt(at) { const { p } = this.eng.player; this.eng.emit('blast', { at, far: Math.hypot(at.x - p.x, at.z - p.z), hits: 0 }); this.noise('break', at, 1.2, 26); }
  /* on the page of the guest: the machines as the picture has them */
  beasts({ a, b, k }) {
    const { eng } = this; for (const kind of this.machineKinds()) {
      const { id, when, late } = kind, q = b.m[`m${id}`]; let f = eng.foes.find(o => o.machine && o.id === id); if (!q || !late && this.dying.has(id) || when && !when(this.log)) { if (f) eng.foes = eng.foes.filter(o => o !== f); continue; }
      const fresh = !f; f ??= this.built(kind, true); if (f.show(a.m[`m${id}`], q, k) === false) continue; f.gun = f.dudFor(this.own) ? -1 : undefined; if (fresh) eng.foes.push(f);
    }
  }
  /* what else there is in a picture: the level adds its own */
  others(now, h) { this.beasts(now, h); }
  photograph(h) { if (!this.mate || (this.filmed += h) < FILM) return; this.filmed = 0; this.send?.({ y: 1, t: Math.round(this.clock * 1000) / 1000, f: this.eng.foes.filter(f => f.dead <= 0 && !f.machine).map(photo), m: this.moving() }); }
  /* what else moves, by name: flat lists of numbers */
  moving() { const m = {}; for (const f of this.eng.foes) if (f.machine && f.pack && f.dead <= 0) m[`m${f.id}`] = f.pack(); return m; }
  /* a picture from the host has come */
  seen(q) { if (this.host || !this.ready) return; const s = cleanScene(q); if (s) this.film.take(s, this.clock); }
  watch(h) { const { eng } = this; for (const f of eng.foes) if (f.dead > 0) f.dead -= h; eng.foes = eng.foes.filter(f => !(f.down && f.dead <= 0)); const now = this.film.at(this.clock); if (!now) return; eng.foes = show(eng.foes, now, h, this.dying, this.folk); for (const f of eng.foes) if (f.puppet && f.dudFor) f.gun = f.dudFor(this.own) ? -1 : undefined; this.others(now, h); }

  /* ---- their bullets ---- */
  rattle(at) { const { p } = this.eng.player; this.eng.emit('foeReload', { far: Math.hypot(at.x - p.x, at.y - p.y, at.z - p.z), at }); }
  tellFx(fx, q) { if (this.mate) this.say({ k: 'level', fx, q: q.map(v => Math.round(v * 1000) / 1000) }); }
  shoot(f, y) { super.shoot(f, y); const s = this.shots.at(-1); this.tellFx('shot', [s.x, s.y, s.z, s.vx, s.vy, s.vz, s.weapon]); }
  snipe(f) { const { from, dir } = beamOf(f); this.tellFx('snipe', [f.id, from.x, from.y, from.z, dir.x, dir.y, dir.z]); this.crackle(from, dir, f); }
  /* the shot of the sniper goes along its line at once */
  crackle(from, dir, by) {
    const P = this.eng.player, line = beamOf({ p: { x: from.x - dir.x * .5, y: from.y - dir.y * .5, z: from.z - dir.z * .5 }, height: 0, pitch: Math.asin(clamp(dir.y, -1, 1)), yaw: Math.atan2(dir.x, -dir.z) }), { p } = P; this.eng.emit('foeShot', { weapon: FERRO, at: from, far: Math.hypot(from.x - p.x, from.y - p.y, from.z - p.z) }); const { far } = line; this.eng.emit('arrive', { hit: false, head: false, weapon: FERRO, pellet: false, to: { x: from.x + dir.x * far, y: from.y + dir.y * far, z: from.z + dir.z * far } }); this.traces = [...(this.traces || []).slice(-3), { ...line, t: 0 }];
    if (P.down <= 0 && !flying(P) && !P.dodging && struckBy(line, P)) this.wound(BEAM.damage, { x: from.x, y: from.y, z: from.z, vx: dir.x, vz: dir.z, by }); else if (P.down <= 0) this.eng.emit('whiz', { at: { x: p.x + dir.x, y: p.y + 1.6, z: p.z + dir.z } });
  }
  warning(f) { this.noise('bolt', f.p, 1.4, 40, { rate: 1.7 }); }
  /* what an enemy does costs as much as the record says (`foes damage`) */
  wound(n, s, head = false) { const P = this.eng.player; if (flying(P)) return; const up = P.down <= 0; super.wound(s.by ? n * this.log.tune.damage : n, s, head); if (up && P.down > 0) this.floored(); }

  /* ---- own hits. The host does what they do, whoever's they are ---- */
  hitEnemy(damage, weapon, far, head, hits = 1, again = false, sort = this.eng.player.sort) {
    const e = this.eng.enemy; if (this.t < 0 || this.over || e.dead > 0) return; if (e.machine && this.host) { if (!again) { this.fired++; this.landed++; } this.alarm(); e.struck?.({ n: damageOf(weapon, false, far) * hits, weapon, head, by: this.own }); return; }
    if (!e.machine && e.dudFor?.(this.own)) { if (!again) { this.fired++; this.landed++; } this.alarm(); return; }   // somebody behind armour: a bullet from there does nothing
    if (this.host) { super.hitEnemy(damage, weapon, far, head, hits, again, sort); e.hurtBy?.(this.own); return; } if (!again) { this.fired++; this.landed++; } if (head) this.heads++; this.alarm(); this.say({ k: 'level', hurt: { id: e.id, by: 'gun', weapon, head: !!head, hits, far: Math.round(far * 100) / 100, sort } });
  }
  clubbed(e, dir) {
    if (e.machine) { this.blows++; this.eng.emit('zap', { at: { x: e.p.x - dir.x * .4, y: e.p.y + 1, z: e.p.z - dir.z * .4 }, kill: false }); if (this.host) e.struck?.({ n: BATON.damage, baton: true, by: this.own }); else this.say({ k: 'level', hurt: { id: e.id, by: 'baton', x: dir.x, z: dir.z } }); return; } if (this.host) { super.clubbed(e, dir); e.hurtBy?.(this.own); return; }
    if (this.t < 0 || this.over || e.dead > 0) return; this.blows++; this.eng.emit('zap', { at: { x: e.p.x - dir.x * .2, y: e.p.y + e.height * .8, z: e.p.z - dir.z * .2 }, kill: false }); this.say({ k: 'level', hurt: { id: e.id, by: 'baton', x: dir.x, z: dir.z } });
  }
  /* A frag: whose it is decides whom it hits. The other one's does nothing here */
  blast(at, n) {
    if (n?.mate || this.t < 0 || this.over) return 0; const { eng } = this, P = eng.player; let hits = 0;
    for (const e of [...eng.foes]) if (e.dead <= 0) { if (e.machine) { const c = e.middle, d = Math.hypot(c.x - at.x, c.y - at.y, c.z - at.z); if (d < BLAST.far && clear({ ...at, y: at.y + .3 }, c)) { hits++; const n = BLAST.damage * clamp((BLAST.far - d) / (BLAST.far - BLAST.full), 0, 1); if (this.host) e.struck?.({ n, blast: true, by: this.own }); else this.say({ k: 'level', hurt: { id: e.id, by: 'blast', n } }); } continue; } const w = this.dealt(at, e.p, lerp(TALL, 1.1, e.low)); if (!w) continue; hits++; if (this.host) this.hurt(e, w, { by: this.own }); else this.say({ k: 'level', hurt: { id: e.id, by: 'blast', n: w } }); }
    if (P.down <= 0) { const w = spare(P, this.dealt(at, P.p, P.tall) * BLAST.own); if (w > 0) this.wound(w, { x: at.x, z: at.z, vx: 0, vz: 0, by: null }); } this.alarm(at); this.blasted += hits; return hits;
  }
  /* an enemy of the host loses this much */
  hurt(e, n, { by, sort = 0, head = false, push = null } = {}) { if (e.dead > 0) return; const { broke } = wound(e, n, sort); push ? e.stun(push, BATON, by.p) : e.hit(); e.hurtBy?.(by); if (broke) this.eng.emit('crack', { at: { ...e.p } }); if (broke) this.tellFx('crack', [e.p.x, e.p.y, e.p.z]); if (e.hp <= 0) this.fell(e, head); }
  /* somebody is beaten: the record knows it, and both find something they can use */
  fell(e, head = false) {
    Site.prototype.fell.call(this, e, head); if (!this.host || e.machine) return; this.tellFx('fell', [e.id, +head]); this.change({ do: 'gone', id: e.id }); const { p } = e, y = support(p.x, p.z, p.y + .3, 0);
    for (const of of this.mate ? [0, 1] : [0]) { const M = this.mate, q = spoils(this.dice, of ? [M.weapon, M.other].filter(g => GUNS[g]) : this.eng.player.slots); if (q) this.change({ do: 'drop', thing: { id: this.fresh(), x: p.x + (of ? .25 : -.25), y, z: p.z, item: q.item, n: q.n ?? 1, of } }); }
  }
  /* a number nothing in the record has yet; both sides have their own */
  fresh() { const { log } = this, side = this.host ? 0 : 1; let n = 1000; for (const i of [...log.taken, ...log.drops.map(d => d.id), ...this.level.loot.map(l => l.id ?? 0)]) if (i >= n) n = i + 1; return n + ((n & 1) === side ? 0 : 1); }
  /* a shot is heard; under the open sky by some from farther away (the table: ear) */
  alarm(p = this.eng.player.p) {
    if (!this.ready) return; if (!this.host) { if (this.hush) return; this.hush = NOISY; this.say({ k: 'level', loud: [p.x, p.y, p.z].map(v => Math.round(v * 10) / 10) }); return; }
    super.alarm(p); const { level } = this; if (level.sky?.(p.x, p.y + 1, p.z)) for (const f of this.eng.foes) if (f.dead <= 0 && f.from?.ear && Math.hypot(f.p.x - p.x, f.p.z - p.z) < f.from.ear) f.hear(p);
  }
  near(far) { if (!this.ready) return; const { p } = this.eng.player; if (this.host) this.hearAt(p, far); else this.say({ k: 'level', near: [p.x, p.y, p.z, far] }); }
  hearAt(p, far) { for (const f of this.eng.foes) if (f.dead <= 0 && !f.machine && Math.hypot(f.p.x - p.x, f.p.y - p.y, f.p.z - p.z) < far) f.hear(p); }

  /* ---- words from the other machine; everything is looked at before it is used ---- */
  heardWar(q) {
    const { eng, mate } = this; if (!this.ready) return; setLevel(this.level);
    if (typeof q.ghost === 'boolean') this.mateFlies = q.ghost; if (q.up === true && this.lies) this.risen();
    if (this.host) {
      if (list(q.loud, 3)) this.alarm(spot(q.loud)); if (list(q.near, 4)) this.hearAt(spot(q.near), Math.min(20, q.near[3])); const d = q.hurt; if (!d || typeof d !== 'object') return; const e = eng.foes.find(f => f.id === d.id && f.dead <= 0); if (!e) return; const by = this.friend;
      if (d.by === 'blast') { if (Number.isFinite(d.n) && d.n > 0) { const n = Math.min(BLAST.damage, d.n); e.machine ? e.struck?.({ n, blast: true, by }) : this.hurt(e, n, { by }); } return; } const w = harm(d); if (!w) return;
      if (e.machine) e.struck?.({ n: w.n, weapon: d.weapon, head: w.head, baton: d.by === 'baton', by }); else if (d.by !== 'baton' && e.dudFor?.(by)) return; else this.hurt(e, w.n, { by, head: w.head, sort: d.sort === 1 || d.sort === 2 ? d.sort : 0, push: w.push && { x: w.push.x / BATON.push, z: w.push.z / BATON.push } }); return;
    }
    const a = q.q, own = Object.hasOwn(this.fx, q.fx) && this.fx[q.fx]; if (own) { if (list(a, own.n)) own.go(...a); } else if (q.fx === 'shot' && list(a, 7) && GUNS[a[6]] && this.shots.length < 60) { const v = Math.hypot(a[3], a[4], a[5]); if (v < BULLET * .9 || v > BULLET * 1.1) return; this.shots.push({ x: a[0], y: a[1], z: a[2], vx: a[3], vy: a[4], vz: a[5], t: 0, near: false, weapon: a[6], by: { far: true } }); const { p } = eng.player, at = spot(a); eng.emit('foeShot', { far: Math.hypot(at.x - p.x, at.y - p.y, at.z - p.z), weapon: a[6], at }); }
    else if (q.fx === 'snipe' && list(a, 7) && Math.abs(Math.hypot(a[4], a[5], a[6]) - 1) < .02) this.crackle(spot(a.slice(1)), spot(a.slice(4)), { far: true }); else if (q.fx === 'warn' && list(a, 1)) { const f = eng.foes.find(o => o.id === a[0]); if (f) this.warning(f); }
    else if (q.fx === 'clang' && list(a, 6) && this.sounds[a[0]]) this.noise(this.sounds[a[0]], { x: a[1], y: a[2], z: a[3] }, Math.min(3, a[4]), Math.min(80, a[5])); else if (q.fx === 'quake' && list(a, 3)) this.shake({ x: a[0], z: a[1] }, Math.min(1.5, a[2])); else if (q.fx === 'run' && list(a, 2) && Math.abs(Math.hypot(...a) - 1) < .05) this.ranOver({ x: a[0], z: a[1] });
    else if (q.fx === 'spotted') eng.emit('spotted', {}); else if (q.fx === 'scrap' && list(a, 4)) { this.dying.add(a[0]); this.burstAt({ x: a[1], y: a[2], z: a[3] }); }
    else if (q.fx === 'burst' && list(a, 3)) this.burstAt(spot(a)); else if (q.fx === 'reload' && list(a, 3)) this.rattle(spot(a)); else if (q.fx === 'crack' && list(a, 3)) eng.emit('crack', { at: spot(a) }); else if (q.fx === 'fell' && list(a, 2)) { this.dying.add(a[0]); const f = eng.foes.find(o => o.puppet && o.id === a[0] && o.dead <= 0); if (f) { f.dead = .7; f.down = 1; f.hp = 0; eng.emit('kill', { at: { ...f.p }, head: !!a[1] }); } }
  }

  /* ---- down, and up again ---- */
  get patience() { return 0; }   // seconds a friend whose line is gone is waited for, before somebody who lies there counts as both down: he may only be loading his page again
  get helper() { const { mate } = this; return !!mate?.here && !mate.down && !this.status?.(); }
  floored() { const P = this.eng.player; this.shut?.(); this.lies = .001; this.gave = 0; this.asked = 0; P.down = DOWN.bleed + DOWN.least; }
  /* the friend has helped */
  risen() { const P = this.eng.player; this.lies = 0; this.fallen = false; P.down = 0; P.hp = DOWN.hp; P.shield = 0; P.hurt = 0; this.life++; this.eng.emit('risen', {}); }
  lying(h) {
    const { eng, mate } = this, P = eng.player; if (this.lies) { this.lies += h; const held = eng.input?.held?.reload; this.gave = held && this.lies > DOWN.least ? this.gave + h : 0; if (this.lies > DOWN.least && this.helper && (this.gave > DOWN.give || P.down < .1)) { this.lies = 0; P.down = 0; this.again(); } else P.down = Math.max(P.down, .05); }
    if (!this.host) return; const away = mate && (!mate.here || !!this.status?.()); this.lonely = away ? (this.lonely || 0) + h : 0; const all = P.down > 0 && this.lies > DOWN.least && (away ? this.lonely > this.patience : !mate || mate.down); if (all && !this.wiped) { this.wiped = true; this.change({ do: 'fall', ids: again(this.log, [...this.folk, ...this.machineKinds().filter(q => q.crew)]) }); } else if (P.down <= 0) this.wiped = false;
  }
  /* both were down (level-log.js: falls): up again at the last step, and whoever is left of the crews is back in his place */
  regroup() { this.lies = 0; this.wiped = false; this.eng.player.down = 0; this.again(); if (this.host) { this.shots = []; this.people(); } }
}
