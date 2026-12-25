/* The Freight Yard: a level that two play through together, or one alone to look around (notes/yard.md; the map: core/freight.js). It is a big level
   (field.js) without areas to clear: what is open, switched and done is told by its own record.
   Everybody moves only themselves. The page of the host (or of whoever is alone) keeps what both share and runs everything that moves by itself.
     mate: the other one (core/mate.js) or null; say(q): a word to them. together.js calls obey, deed, harmed, took and lob, as with modes/versus.js */
import { Field } from './field.js';
import { Duo } from './duo.js';
import { Versus, freshMatch } from './versus.js';
import { ITEMS, HOOK, FRAG, SMOKE } from '../core/heal.js';
import { shelf, crate, treasure } from '../core/pack.js';
import { HOOKS } from '../core/freight.js';
import { HEALTH } from '../core/combat.js';
import { freshRules } from '../core/room.js';
import { close } from '../core/site.js';
import { rng } from '../core/util.js';
import { support } from '../core/world.js';
import { fly, land, flying } from '../core/ghost.js';

const BESIDE = .8, SEE = .3, FILLED = .62, NADES = .16;   // metres from the start to each of the two; seconds between two looks for the way to the friend; how many of the shelves have something, how much of that are grenades

export class Yard extends Field {
  yard = true; duo = true;
  constructor(eng, { seed = 1 + Math.floor(Math.random() * 1e9), side = -1, mate = null, rules = freshRules(), match = freshMatch(), say = () => {}, status, ping, ...o }) {
    super(eng, { ...o, rand: rng(seed) }); Object.assign(this, { seed, side, mate, say, status, ping, match, life: 0, host: side < 0, way: null }); if (mate) eng.mate = mate; this.crew = { step() {}, reset() {}, roams: () => false };
    const p = eng.player.p; if (mate) p.x += BESIDE * side; p.y = support(p.x, p.z, p.y + .3, .1); eng.snap(); this.obey(rules); this.gates(true);
    this.intro = 'A container stands under the crane, buried under two others. What is in it is yours';
  }
  /* What lies around. The dice are the same on both sides, so it lies in the same places for both; rounds are for the guns of whoever looks at them */
  fill() {
    const { level, plan, eng: { player: P } } = this; this.unpack(); for (const z of level.zones) Object.assign(z, { quiet: false, clear: true, cast: [] }); if (plan.bare) this.heal.stock[HOOK] = 0;
    const own = i => rng(1 + (this.seed0 = this.seed0 || 1 + Math.floor(this.rand() * 1e6)) * 31 + i * 7919); plan.shelves.forEach(([x, v, y], i) => { const r = own(i), there = r() < FILLED, kind = r(); if (there) level.loot.push({ x, y, z: -v, id: i, ...(kind < NADES ? { item: r() < .55 ? FRAG : SMOKE, n: 1 } : shelf(r, P.slots)), taken: false }); });
    level.chests.forEach((c, i) => { c.id = i; c.holds = crate(own(100 + i), P.slots); }); const free = level.chests.filter(c => c.id !== HOOKS), r = own(200), all = treasure(r, P.slots); for (let i = 0; i < all.length && free.length; i++) free.splice(Math.floor(r() * free.length), 1)[0].holds.push(...all[i]);
  }
  people() { this.eng.foes = []; this.eng.enemy = null; this.eng.valid = this.eng.on = false; }
  /* the rules of two players; friendly fire and points mean nothing here */
  obey(rules) { this.rules = rules; const P = this.eng.player; P.heft = rules.gravity; this.pace(); }
  pace() { }
  get versus() { return false; }
  get alone() { return !this.mate; }

  /* the gates as they should be; at once: without the time it takes them to move */
  gates(now = false) {
    const { level } = this; for (const g of level.gates) if (g.id !== 'start') { g.open = this.opens(g); if (now) g.k = +g.open; } if (now) { close(level); this.nav.gates(); }
  }
  opens() { return true; }

  step(h, pressed) { super.step(h, pressed); if (this.t < 0) return; const { rules, heal, hook, eng: { player: P } } = this; if (rules.ammo) P.ammo = P.arms.map(w => w.mag); if (rules.items) { heal.stock.forEach((n, i) => { if (i !== HOOK) heal.stock[i] = ITEMS[i].max; }); hook.charge = 1; } }
  progress(h) {
    const { eng: { player: P }, plan } = this; if (P.p.z > plan.yard.z - 1 && P.p.x > 3.6 && !flying(P)) { this.over = true; this.say({ k: 'yard', out: true }); return; } if ((this.look -= h) > 0) return; this.look = SEE; this.lead();
  }
  lead() { if (this.mate && this.rules?.arrow) Duo.prototype.lead.call(this); else this.way = null; }
  lob(d) { Duo.prototype.lob.call(this, d); }
  blast(at, n) { return n?.mate ? 0 : super.blast(at); }
  again() { this.fallen = false; const [x, v, y] = this.plan.checkpoints[0]; this.stand({ x, y, z: -v }, 0); this.life++; }
  harmed() {} took() {}
  /* a word about the level itself from the other one */
  heard(q) { if (q.out === true) this.over = true; }

  /* ---- noclip and the console ---- */
  ghost(on = !flying(this.eng.player)) {
    const { eng, level, nav } = this, P = eng.player; if (on === flying(P)) return; if (on) { this.shut(); this.hook.clear(); this.nades.away(); this.heal.stop(); fly(P, true); } else { fly(P, false); P.p = land(P.p, nav, level.bounds); P.hp = Math.max(P.hp, 1); eng.snap(); } eng.emit('ghost', { on });
  }
  /* what the console does; gives a line if it cannot be done now */
  deed(name, item) {
    if (name === 'noclip') { if (this.eng.player.down > 0) return 'Not at this moment'; this.ghost(); return ''; } if (name === 'heal') { const P = this.eng.player; if (P.down > 0) return 'Not at this moment'; P.hp = HEALTH; P.shield = P.plate; return ''; } if (!this.mate && name === 'goto') return 'Nobody is with you'; return Versus.prototype.deed.call(this, name, item);
  }
  beside(p, yaw) { Versus.prototype.beside.call(this, p, yaw); }

  get score() { if (!this.mate) return flying(this.eng.player) ? 'Noclip' : ''; const ms = this.ping?.(); return this.status?.() || (ms ? `Together, ${ms} ms there and back` : 'Together'); }
  result() { return { ...super.result(), place: this.plan.id }; }
}
