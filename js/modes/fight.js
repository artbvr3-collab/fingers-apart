/* A fight indoors: what every place of the mode `rooms` shares. The player with two of the guns and the pocket of heal.js, the
   enemies, their bullets, wounds and the numbers of the results. The weapons and the damage are in combat.js, the same for
   everybody. Where the fight is, who waits there and what a knockdown does belongs to the places: rooms.js, factory.js. */
import { Mode } from './mode.js';
import { GUNS, HEALTH, SHIELD, STITCHER, ANVIL, damageOf, slotsOf, wound } from '../core/combat.js';
import { BATON } from '../core/melee.js';
import { foeTune, BULLET, HEAD, HEAR } from '../core/foe.js';
import { Heal, ITEMS, HEALS } from '../core/heal.js';
import { cast, floor } from '../core/world.js';

const TOKENS = level => level < 2 ? 1 : 2, CLOSE = 1.05, BLIND = 2.5, FORGIVE = .04, REACH = .8;   // enemies that may shoot at the same time; a near miss; how much worse they aim at somebody lost in smoke; metres around the body; metres to pick something up
const HELD = .5, PASS = 1;                                                            // seconds an enemy walks on the spot against another one until the two may pass each other, and how long they may
const KINDS = [['camper', 4], ['runner', 2.5], ['pusher', 2.5]], ANVILS = .25;        // how often each kind; the share of enemies with an Anvil
/* The difficulty is the player's own choice (settings.js): nothing in a fight changes it, and no knockdown takes an enemy away */

export class Fight extends Mode {
  id = 'rooms'; armed = true;
  /* how many things of heal.js there are here */
  get items() { return HEALS; }
  constructor(eng, o) {
    super(eng, { length: Infinity, ...o }); const P = eng.player; P.arms = GUNS; P.strict = true; P.slots = slotsOf(eng.s); P.weapon = P.slots[0]; P.ammo = GUNS.map(w => w.mag); P.hp = HEALTH; P.shield = P.plate = SHIELD; P.mend = 0;
    Object.assign(this, { shots: [], deaths: 0, taken: 0, kills: 0, time: 0, fired: 0, landed: 0, heads: 0, blows: 0 }); this.heal = new Heal(P, eng.emit, this.items); this.saved = this.heal.save();
  }
  /* other guns were chosen in the settings: the one in the hand stays if it is still one of them */
  carry() { const P = this.eng.player, now = slotsOf(this.eng.s); if (`${now}` === `${P.slots}`) return; P.slots = now; if (!now.includes(P.weapon)) { P.weapon = now[0]; P.reload = P.swap = P.cool = P.heat = 0; P.load = null; } }
  metered(a) { const { nade, hook } = this.eng.player; return super.metered(a) && !((nade || hook) && (a === 'swap' || a === 'reload')); }   // there they only put away what is in the hand
  get occupied() { const P = this.eng.player; return !!(this.heal?.open || P.nade || P.hook || P.move); }
  spawn() {}                                                                  // the places bring their own
  retune() { super.retune(); this.foe = foeTune(this.diff.level); this.eng.tolerance = this.tune.exact + FORGIVE; }
  pick() { let r = this.rand() * KINDS.reduce((s, k) => s + k[1], 0), kind = 'camper'; for (const [k, w] of KINDS) if ((r -= w) < 0) { kind = k; break; } return { kind, weapon: this.rand() < ANVILS ? ANVIL : STITCHER }; }
  thing() { let r = this.rand() * ITEMS.reduce((a, i) => a + i.often, 0), item = 0; while ((r -= ITEMS[item].often) >= 0 && item < HEALS - 1) item++; return item; }
  /* walks over things on the floor; `loot`, all that lies around, comes from the place */
  collect() { const { p } = this.eng.player; for (const l of this.loot) if (!l.taken && Math.hypot(l.x - p.x, l.z - p.z) < REACH && Math.abs((l.y || 0) - p.y) < 1 && this.heal.add(l.item)) { l.taken = true; this.eng.emit('pickup', { item: l.item }); } }
  /* one step of everybody else. place: { nav, spots } for the enemies to find their ways and hiding places */
  act(h, place) {
    const { eng } = this, P = eng.player, k = this.foe;
    const noise = P.reload > 0 && !this.loading; this.loading = P.reload > 0;
    const w = { P, ...place, free: s => !eng.foes.some(f => f.spot === s), token: f => eng.foes.filter(o => o !== f && o.burst > 0).length < TOKENS(this.diff.level), shoot: (f, y) => this.shoot(f, y), reload: (far, f) => eng.emit('foeReload', { far, at: f && { x: f.p.x, y: f.p.y + 1.2, z: f.p.z } }) };
    const was = eng.foes.map(f => [f.p.x, f.p.z]); for (const f of eng.foes) {
      if (f.dead <= 0) { const d = Math.hypot(f.p.x - P.p.x, f.p.y - P.p.y, f.p.z - P.p.z); if (noise && d < HEAR.reload) f.hear(P.p, f.kind === 'pusher'); if (P.running && d < HEAR.run) f.hear(P.p); if (f.vis && f.met === null) f.met = this.t; }
      f.step(h, k, w);
    }
    /* bodies keep apart, but nobody may hold up somebody else for good: whoever walks against another enemy in a narrow place gets past after a moment */
    for (const a of eng.foes) for (const b of [...eng.foes, P]) if (a !== b && !(b !== P && (a.pass > 0 || b.pass > 0)) && a.dead <= 0 && !(b.dead > 0) && Math.abs(a.p.y - b.p.y) < 1.5) { const x = a.p.x - b.p.x, z = a.p.z - b.p.z, d = Math.hypot(x, z) || 1; if (d < .75) { const push = Math.min(.75 - d, 3 * h); a.p.x += x / d * push; a.p.z += z / d * push; } }
    eng.foes.forEach((f, i) => { const [x, z] = was[i]; f.pass = Math.max(0, f.pass - h); f.held = f.speed > .5 && Math.hypot(f.p.x - x, f.p.z - z) < .3 * h ? f.held + h : Math.max(0, f.held - h); if (f.held > HELD) { f.held = 0; f.pass = PASS; } });
    if (eng.foes.some(f => f.down && f.dead <= 0)) eng.foes = eng.foes.filter(f => !(f.down && f.dead <= 0));
  }

  /* a bullet of an enemy: it flies, so whoever moves is harder to hit */
  shoot(f, y) {
    const { P, k } = { P: f.wild ? { p: { ...f.at, y: f.at.y || 0 }, v: { x: 0, z: 0 }, speed: 0 } : f.prey || this.eng.player, k: this.foe }, { p } = f, far = Math.hypot(P.p.x - p.x, P.p.z - p.z) || 1, lead = k.lead * far / BULLET, wide = k.error * (f.wild ? BLIND : 1) * (f.eye < 1.2 ? k.first : 1) * (1 + f.speed * .12) * (1 + P.speed * .09), g = () => (this.rand() + this.rand() - 1) * 2 * wide, from = p.y + f.height - .12;
    const yaw = Math.atan2(P.p.x + P.v.x * lead - p.x, p.z - P.p.z - P.v.z * lead) + g(), rise = (P.p.y + y - from) / far + g() * .5, n = Math.hypot(1, rise), v = BULLET / n;
    this.shots.push({ x: p.x, y: from, z: p.z, vx: Math.sin(yaw) * v, vy: rise * v, vz: -Math.cos(yaw) * v, t: 0, near: false, weapon: f.weapon, by: f }); const ear = this.eng.player.p; this.eng.emit('foeShot', { far: f.prey ? Math.hypot(ear.x - p.x, ear.y - p.y, ear.z - p.z) : far, weapon: f.weapon, at: { x: p.x, y: from, z: p.z } });
  }
  fly(h) {
    const P = this.eng.player, { p } = P;
    this.shots = this.shots.filter(s => {
      const run = cast(s.x, s.y, s.z, s.vx / BULLET, s.vy / BULLET, s.vz / BULLET, BULLET * h); s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h; s.t += h;
      if (run < BULLET * h - 1e-9 || s.y < floor(s.x, s.z) || s.t > 1) return false; const off = Math.hypot(s.x - p.x, s.z - p.z), body = s.y > p.y - .05 && s.y < p.y + P.tall + .03;
      if (P.down > 0) return true; if (off < .36 && body) { if (P.dodging) return true; const head = this.atHead(s); this.wound(damageOf(s.weapon || STITCHER, head), s, head); return false; }
      if (off < CLOSE && !s.near && (s.x - p.x) * s.vx + (s.z - p.z) * s.vz > 0) { s.near = true; this.eng.emit('whiz', { at: { x: s.x, y: s.y, z: s.z } }); } return true;
    });
  }
  /* does the way of the bullet go through the head? Taken where it passes the middle of the body */
  atHead(s) { const { p, tall } = this.eng.player, x = p.x - s.x, z = p.z - s.z, v = Math.hypot(s.vx, s.vz) || 1, run = (x * s.vx + z * s.vz) / v, y = s.y + s.vy * run / v - p.y; return Math.abs(x * s.vz - z * s.vx) / v < .15 && y > tall * (1 - HEAD) && y < tall + .03; }
  wound(n, s, head = false) {
    if (this.over) return; const P = this.eng.player, had = P.hp, { lost, broke } = wound(P, n); this.taken += Math.min(lost, had); P.hurt = 0; if (broke) this.eng.emit('crack', { own: true }); this.eng.emit('hurt', { n: lost, head, from: { x: s.x - s.vx * .1, z: s.z - s.vz * .1 } });
    if (P.hp <= 0) { this.killer = s.by; P.hp = HEALTH; P.shield = P.plate; P.down = 1.5; P.sprint = false; P.want = 0; this.fallen = true; this.deaths++; this.eng.emit('down'); }
  }
  /* on the feet again: here, looking there, with everything of the last save */
  stand(at, yaw) { const { eng } = this, P = eng.player; eng.bullets = []; P.p = at; P.v = { x: 0, y: 0, z: 0 }; P.hp = HEALTH; P.shield = P.plate; P.hurt = 9; P.ammo = GUNS.map(w => w.mag); P.melee = P.flung = null; P.bare = false; P.keep = -1; P.reload = P.swap = P.drawing = P.low = P.want = P.goal = P.spring = 0; P.grounded = true; P.go('run'); P.punch = { x: 0, y: 0 }; P.reach = null; P.heat = 0; this.heal.restore(this.saved); eng.face(yaw); eng.snap(); }
  alarm() { const P = this.eng.player; for (const f of this.eng.foes) if (f.dead <= 0) f.hear(P.p, false, true); }
  /* hits: how many pellets of one shot; again: somebody else was hit by the same shot already */
  hitEnemy(damage, weapon, far, head, hits = 1, again = false, sort = this.eng.player.sort) {
    const { eng } = this, e = eng.enemy; if (this.t < 0 || this.over || e.dead > 0) return; if (!again) { this.fired++; this.landed++; } this.alarm(); if (head) this.heads++; if (wound(e, damageOf(weapon, head, far) * hits, sort).broke) eng.emit('crack', { at: { ...e.p } }); if (e.hp <= 0) this.fell(e, head);
  }
  /* the baton has met somebody. No shot: hits and misses stay what they were, and only he knows of it */
  clubbed(e, dir) {
    if (this.t < 0 || this.over || e.dead > 0) return; const { eng } = this, P = eng.player, broke = wound(e, BATON.damage).broke, at = { x: e.p.x - dir.x * .2, y: e.p.y + e.height * .8, z: e.p.z - dir.z * .2 }; e.stun(dir, BATON, P.p); this.blows++;
    eng.emit('zap', { at, kill: e.hp <= 0 }); if (broke) eng.emit('crack', { at: { ...e.p } }); if (e.hp <= 0) this.fell(e);
  }
  /* an enemy is down, by whatever */
  fell(e, head = false) {
    const { eng } = this; e.dead = .7; e.down = 1; e.burst = 0; this.kills++; this.time += this.t - (e.met ?? this.t); eng.emit('kill', { at: { ...e.p }, head });
  }
  /* a bullet that took its time (engine.js): the shot was counted as a miss when it left */
  arrived() { if (this.t >= 0 && !this.over) this.landed++; }
  missed() { if (this.t < 0 || this.over) return; this.fired++; this.alarm(); }
  get clock() { return Math.max(0, this.t); }
  result() { const P = this.eng.player, { deaths, taken, kills, fired, landed, heads } = this; return { ...super.result(), deaths, taken: Math.round(taken), kills, fired, landed, heads, blows: this.blows, reloads: P.reloads, quicks: P.quicks, used: this.heal.used, healed: Math.round(this.heal.healed), pace: kills ? this.time / kills : null }; }
}
