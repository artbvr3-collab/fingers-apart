/* The shooting range (core/proving.js): no enemies, no end, nothing is counted. The bots only stand there, and whoever is down is up again after a
   moment; one that was only hurt is whole again as soon as nobody has touched it for a while. What is in the pockets comes back by itself.
   One plays here alone (`mate` is null) or with a friend. Then both have the same bots: whoever hits one tells the other what it was, and that
   one takes the same off, so a bot falls for both. As against each other (versus.js, here too if they allow it) the shooter decides, by what they see themselves.
   Notes: notes/proving.md */
import { Versus, harm } from './versus.js';
import { Foe, RADIUS, TALL } from '../core/foe.js';
import { BLAST, HEALTH, SHIELD, wound } from '../core/combat.js';
import { BATON } from '../core/melee.js';
import { clamp, lerp } from '../core/util.js';
import { resolve } from '../core/world.js';

const DOWN = 2, WHOLE = 4, REFILL = 3, APART = .62, SHOWN = 6;   // seconds until a bot is back; without a hit until it is whole; until one more of everything used is in the pocket; metres two bodies keep; seconds the last hit stays in the HUD

/* a bot: the body of an enemy that sees, hears and does nothing. `away`: seconds until it is back, while it is not there */
export class Bot extends Foe {
  constructor([x, v, y, low], watch) { const p = { x, y, z: -v }; super('bot', { ...p, low: low === 'low', out: p }, () => .5, watch); this.home = p; this.squat = low === 'low'; this.away = 0; this.rise(); }
  rise() { Object.assign(this, { hp: HEALTH, shield: SHIELD, dead: 0, down: 0, daze: 0, away: 0, idle: 0, since: null, low: +this.squat, grounded: true, ads: 0 }); this.p = { ...this.home }; this.was = { ...this.home }; this.v = { x: 0, y: 0, z: 0 }; this.yaw = this.body = this.to(this.watch); this.shape.to = lerp(1.55, 1, this.low); this.shape.mid = lerp(1.1, .7, this.low); }
  /* the blow of a baton moves it a little; it goes back to its place when it is whole again */
  step(h) {
    this.time += h; if (this.away > 0) { if ((this.away -= h) <= 0) this.rise(); return; } if (this.dead > 0) { this.down = 1; if ((this.dead -= h) <= 0) this.away = DOWN; return; }
    const { p, v } = this; if (this.daze > 0) { this.daze = Math.max(0, this.daze - h); const k = Math.exp(-6 * h); v.x *= k; v.z *= k; p.x += v.x * h; p.z += v.z * h; resolve(p, v, RADIUS, lerp(TALL, 1.1, this.low)); this.stand(h); } else v.x = v.z = 0;
    this.idle += h; if (this.idle > WHOLE && (this.hp < HEALTH || this.shield < SHIELD || p.x !== this.home.x || p.z !== this.home.z)) this.rise();
  }
  hit() { this.idle = 0; }
  hear() {}
}

export class Proving extends Versus {
  /* say(q): a word to the friend */
  constructor(eng, { mate = null, seed = 1, side = 0, say = () => {}, ...o }) {
    super(eng, { ...o, place: 'proving', mate, seed, side, say }); this.intro = `Bots that never shoot back and get up again, and a course to climb and vault. Left: the firing lane, ahead and right: the course${mate ? '. You both see the same bots' : ''}`;
    const zone = p => this.level.zones.find(z => z.id === this.at(p)); this.bots = this.plan.bots.map(b => Object.assign(new Bot(b, this.plan.start), { zone: null })); for (const b of this.bots) b.zone = zone(b.p); this.show(); this.full = [...this.heal.stock]; this.refill = 0; this.last = null; eng.snap();
  }
  /* nobody wins here */
  get contest() { return false; }
  show() { this.eng.foes = [...(this.bots || []).filter(b => !(b.away > 0)), ...(this.rival ? [this.rival] : [])]; }
  act(h) {
    const P = this.eng.player; for (const b of this.bots) b.step(h); this.show();
    /* she does not walk through them */
    for (const b of this.eng.foes) { if (b.dead > 0 || P.down > 0 || Math.abs(b.p.y - P.p.y) > 1.5) continue; const x = P.p.x - b.p.x, z = P.p.z - b.p.z, d = Math.hypot(x, z); if (d < APART && d > .01) { P.v.x += x / d * (APART - d) * 4; P.v.z += z / d * (APART - d) * 4; } }
    const { heal, full } = this; if (heal.use || P.nade || heal.stock.every((n, i) => n >= full[i])) this.refill = REFILL; else if ((this.refill -= h) <= 0) { this.refill = REFILL; heal.stock.forEach((n, i) => { if (n < full[i]) heal.stock[i]++; }); }
  }

  /* the own hit: here at once, and for the friend */
  tell(b, q, n) { this.say({ k: 'bot', i: this.bots.indexOf(b), ...q, down: b.dead > 0 }); this.last = { t: this.t, n, far: Math.hypot(b.p.x - this.eng.player.p.x, b.p.z - this.eng.player.p.z), head: !!q.head, time: b.dead > 0 ? this.t - b.since : null }; }
  struck(b) { b.hit(); b.since ??= this.t; }
  hitEnemy(damage, weapon, far, head, hits = 1, again = false) {
    const b = this.eng.enemy; if (b?.mate) { super.hitEnemy(damage, weapon, far, head, hits, again); return; } if (this.t < 0 || !b || b.dead > 0) return; const q = { by: 'gun', weapon, head: !!head, hits, far: Math.round(far * 100) / 100 }; this.struck(b); super.hitEnemy(damage, weapon, far, head, hits, again); this.tell(b, q, harm(q).n);
  }
  clubbed(b, dir) { if (b.mate) { super.clubbed(b, dir); return; } if (this.t < 0 || b.dead > 0) return; this.struck(b); super.clubbed(b, dir); this.tell(b, { by: 'baton', x: dir.x, z: dir.z }, BATON.damage); }
  /* a frag is decided by whoever threw it; that of the friend only bursts here */
  blast(at, n) {
    if (n?.mate || this.t < 0) return super.blast(at, n) || 0; const met = this.bots.filter(b => !(b.dead > 0 || b.away > 0)).map(b => [b, this.dealt(at, b.p, lerp(TALL, 1.1, b.low))]).filter(([, d]) => d > 0); for (const [b] of met) this.struck(b);
    const hits = super.blast(at, n); for (const [b, d] of met) this.tell(b, { by: 'frag', n: d }, d); return hits;
  }
  /* a hit of the friend, as it came over the line: only their word brings a bot down, or it would fall here and stand there */
  theirs(q) {
    const b = Number.isInteger(q?.i) ? this.bots[q.i] : null, d = q?.by === 'frag' ? Number.isFinite(q.n) ? { n: clamp(q.n, 0, BLAST.damage) } : null : harm(q); if (!b || !d || b.dead > 0 || b.away > 0) return;
    this.struck(b); wound(b, d.n); if (d.push) b.stun({ x: d.push.x / BATON.push, z: d.push.z / BATON.push }, BATON, b.p); if (q.down !== true) { b.hp = Math.max(1, b.hp); return; }
    b.dead = .7; b.down = 1; this.eng.emit('kill', { at: { ...b.p }, head: q.head === true, theirs: true });
  }
  get score() {
    const { last } = this, about = super.score, hit = last && this.t - last.t < SHOWN ? `${last.time === null ? `${Math.round(last.n * 10) / 10} damage${last.head ? ', head' : ''}` : last.time < .05 ? 'Down at once' : `Down in ${last.time.toFixed(1)} s`}, ${Math.max(1, Math.round(last.far))} m` : '';
    return hit && about ? `${hit}. ${about}` : hit || about || 'Shooting range';
  }
}
