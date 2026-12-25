/* Two players on any map, by the rules they have agreed on (core/room.js) and may change at any moment. With friendly fire they can hurt each other,
   with points to win it is a match: from the two ends of the map, and at the goal both go back there. Everybody plays on their own machine and
   sees the other one a moment in the past, so whoever shoots decides whether it was a hit: what the reticle was on, is hit, nobody has to aim ahead of the line. How much it costs is
   taken off by the one who was hit, from the same tables as everywhere (combat.js). A grenade is the other way round: whoever stands
   near it sees its flight and knows best whether they got away. The score is one record that both keep and tell each other.
   Same guns, health and shield for both, and no difficulty. Notes: notes/together.md */
import { Duo } from './duo.js';
import { damageOf, GUNS, HEALTH, SHIELD } from '../core/combat.js';
import { BATON } from '../core/melee.js';
import { clamp, lerp, smooth } from '../core/util.js';
import { clear, hits, support } from '../core/world.js';
import { FEEL } from '../core/player.js';
import { headOf } from '../core/vault.js';
import { ITEMS } from '../core/heal.js';
import { freshRules } from '../core/room.js';

const FALL = 2, REST = 7, LEVEL = 3, APART = .62, NEAR = 3, BEHIND = 1;   // seconds on the ground, between two matches; how much forgiveness around the body, the same for both; metres two bodies keep; metres by which a place to get up may be nearer than the best one; metres from the friend one was fetched to
export const freshMatch = () => ({ n: 1, host: 0, guest: 0 });
/* what the other one knows of the score: a later match counts, in the same one the higher number. true: something is new */
export function merge(own, q) {
  if (!q || !['n', 'host', 'guest'].every(k => Number.isInteger(q[k]) && q[k] >= 0 && q[k] < 1e6) || q.n < own.n) return false; const was = `${own.n} ${own.host} ${own.guest}`;
  if (q.n > own.n) Object.assign(own, { n: q.n, host: q.host, guest: q.guest }); else { own.host = Math.max(own.host, q.host); own.guest = Math.max(own.guest, q.guest); } return was !== `${own.n} ${own.host} ${own.guest}`;
}
/* a hit as it came over the line: what it costs and whether it pushes; null if it is none */
export function harm(q) {
  if (q?.by === 'gun') return Number.isInteger(q.weapon) && GUNS[q.weapon] ? { n: damageOf(q.weapon, q.head === true, Number.isFinite(q.far) ? Math.max(0, q.far) : 0) * (Number.isInteger(q.hits) ? clamp(q.hits, 1, GUNS[q.weapon].pellets || 1) : 1), head: q.head === true } : null;
  if (q?.by === 'baton' && Number.isFinite(q.x) && Number.isFinite(q.z)) { const l = Math.hypot(q.x, q.z) || 1; return { n: BATON.damage, head: false, push: { x: q.x / l * BATON.push, z: q.z / l * BATON.push } }; } return null;
}

/* the other player as somebody to shoot at: the shape and the head of the enemies, where mate.js shows them */
class Rival {
  mate = true; shape = { r: .3, from: .25, to: 1.55, mid: 1.1 }; hp = 100; daze = 0; vis = false;
  constructor(mode) { this.mode = mode; }
  get by() { return this.mode.mate; }
  get p() { return this.by.p; }
  get shield() { return this.by.guard; }
  get dead() { return !this.by.here || this.by.down || this.mode.t < 0 || this.mode.status?.() ? 1 : 0; }
  /* over something, with a hand on it: where the head is then */
  get bent() { const { move, time, p, body } = this.by; return move ? headOf(move, time, p, body) : null; }
  /* how far down they are: a roll and a slide are as low as a crouch */
  get low() { return this.by.state === 'run' || this.by.move ? this.by.low : Math.max(this.by.low, smooth(0, .15, this.by.time)); }
  get height() { return this.bent ? this.bent.y - .2 : lerp(1.5, .95, this.low); }
  get skull() { const k = smooth(0, 1, this.low), { bent } = this, f = bent ? bent.ahead : .03 + .21 * k, s = bent ? bent.side : 0, { p, body } = this.by; return { x: p.x + Math.sin(body) * f + Math.cos(body) * s, y: p.y + (bent ? bent.y : lerp(1.7, 1.22, k)), z: p.z - Math.cos(body) * f + Math.sin(body) * s, r: .15 }; }
  hit() {}
}

export class Versus extends Duo {
  /* rules: those of the room; match: the score, kept by together.js for as long as the two are joined; say(q): a word to the other one. Without a mate (alone on the range) none of this counts */
  constructor(eng, { rules = freshRules(), match = freshMatch(), say = () => {}, ...o }) {
    super(eng, { ...o, level: o.mate ? LEVEL : o.level }); Object.assign(this, { match, say, side: o.side, ended: 0, life: 0, them: o.mate ? new Rival(this) : null });
    this.crew = { step() {}, reset() {}, roams: () => false }; this.obey(rules); if (this.contest) this.home();
    this.intro = this.contest ? `First to ${rules.goal}. Heads count for more. Your friend is out there somewhere, ${rules.arrow ? 'the arrow leads to them' : 'listen for the steps'}` : `The two of you have the place to yourselves. ${rules.ff ? 'You can hurt each other, every knockdown is a point' : 'Friendly fire is off'}${rules.arrow ? '. The arrow leads to your friend' : ''}`;
  }
  /* the rules as they are from now on */
  obey(rules) { const P = this.eng.player; this.rules = rules; this.rival = rules.ff ? this.them : null; P.heft = rules.gravity; P.haste = rules.speed; this.show(); }
  show() { this.eng.foes = this.rival ? [this.rival] : []; }
  /* they can hurt each other */
  get versus() { return !!this.rival; }
  get contest() { return !!this.rival && this.rules.goal > 0; }
  get me() { return this.side < 0 ? 'host' : 'guest'; }
  get you() { return this.side < 0 ? 'guest' : 'host'; }
  /* to the own end, behind a shut gate */
  home() { const { plan, level } = this, at = this.side < 0 ? plan.start : plan.yard; this.fallen = false; this.eng.player.down = 0; this.nades.clear(); this.hook.clear(); this.swing(false, ...level.gates.filter(g => g.id === 'start' || g.id === 'exit')); this.stand({ ...at }, this.side < 0 ? 0 : Math.PI); this.life++; }

  step(h, pressed) {
    super.step(h, pressed); const { match, rules, plan: { drop } } = this, P = this.eng.player; if (this.t < 0) return; this.endless();
    if (drop !== undefined && P.p.y < drop && !(P.down > 0)) this.suffer(1000, { x: P.p.x, y: 0, z: P.p.z + 1 });   // overboard: nobody comes back from there
    this.judge(match, rules);
  }
  /* what the points decide */
  judge(match, rules) {
    if (this.ended) { if (match.n === this.ended) { merge(match, { n: match.n + 1, host: 0, guest: 0 }); this.tell(); } this.ended = 0; }
    if (!this.contest) return; this.level.gates.find(g => g.id === 'exit').open = true; if (Math.max(match.host, match.guest) >= rules.goal) this.finish();
  }
  /* what never runs out, if they want that */
  endless() { const { rules, heal, hook, eng: { player: P } } = this; if (rules.ammo) P.ammo = P.arms.map(w => w.mag); if (rules.items) { heal.stock.forEach((_, i) => { heal.stock[i] = ITEMS[i].max; }); hook.charge = 1; } }
  /* the match is over: both are back at their ends, and the next one begins by itself */
  finish() {
    const { match } = this, own = match[this.me], theirs = match[this.you], won = own > theirs; this.ended = match.n; this.t = -REST; this.home();
    this.intro = `${own === theirs ? 'A draw' : won ? 'You win' : 'You lose'}, ${own} to ${theirs}. The next match starts by itself`; this.eng.emit('matchEnd', { won });
  }
  tell() { this.say({ k: 'score', match: { ...this.match } }); }

  /* the own bullet or blow has met them */
  hitEnemy(damage, weapon, far, head, hits = 1, again = false) {
    if (!this.eng.enemy?.mate) { super.hitEnemy(damage, weapon, far, head, hits, again); return; } if (this.t < 0 || this.eng.enemy.dead) return;
    if (!again) { this.fired++; this.landed++; } if (head) this.heads++; this.say({ k: 'hurt', life: this.mate.life, by: 'gun', weapon, head: !!head, hits, far: Math.round(far * 100) / 100 });
  }
  clubbed(e, dir) { if (!e.mate) { super.clubbed(e, dir); return; } if (this.t < 0 || e.dead) return; this.blows++; const { p } = e; this.say({ k: 'hurt', life: this.mate.life, by: 'baton', x: dir.x, z: dir.z }); this.eng.emit('zap', { at: { x: p.x - dir.x * .2, y: p.y + e.height * .8, z: p.z - dir.z * .2 }, kill: false }); }
  /* something of the other one has met the own body. A hit meant for the life before does not count any more */
  harmed(q) {
    const P = this.eng.player, d = this.rival && harm(q); if (!d || q.life !== this.life || this.t < 0 || P.down > 0) return; if (d.push) { P.v.x += d.push.x; P.v.z += d.push.z; } this.suffer(d.n, this.mate.p, d.head);
  }
  suffer(n, from, head = false) {
    const P = this.eng.player, held = P.shield; this.wound(n * this.rules.damage, { x: from.x, z: from.z, vx: 0, vz: 0, by: null }, head); const down = P.down > 0;
    if (down) { P.down = FALL; this.beaten(); this.life++; } this.say({ k: 'took', broke: held > 0 && !down && P.shield <= 0, down, head, match: { ...this.match } });
  }
  /* a point for the other one */
  beaten() { this.match[this.you]++; }
  /* what became of it over there */
  took(q) {
    const at = { ...this.mate.p }; if (q.match) merge(this.match, q.match); if (q.down === true) { this.kills++; this.eng.emit('kill', { at, head: q.head === true }); } else if (q.broke === true) this.eng.emit('crack', { at }); if (q.blast === true) this.eng.emit('stung', {});
  }
  /* a frag has gone off here: the own one leaves its thrower alive, that of the other one does what it does */
  blast(at, n) {
    if (!n?.mate) return super.blast(at, n); const P = this.eng.player; if (!this.rival || this.t < 0 || P.down > 0) return 0; const hurt = this.dealt(at, P.p, P.tall); if (hurt) { this.suffer(hurt, at); this.say({ k: 'took', blast: true }); } return 0;
  }

  /* bodies do not stand in each other while they fight */
  act() { const P = this.eng.player, { rival } = this; if (!rival || rival.dead || P.down > 0) return; const { p } = rival; if (Math.abs(p.y - P.p.y) > 1.5) return; const x = P.p.x - p.x, z = P.p.z - p.z, d = Math.hypot(x, z); if (d < APART && d > .01) { P.v.x += x / d * (APART - d) * 4; P.v.z += z / d * (APART - d) * 4; } }
  alarm() {}
  /* without the arrow, where the other one is has to be heard and seen */
  lead() { if (this.rules?.arrow) super.lead(); else this.way = null; }
  again() {
    this.fallen = false; this.shots = []; const at = this.checkpoint(); this.stand({ ...at }, 0); const { start, yard } = this.plan; this.eng.face(Math.atan2((start.x + yard.x) / 2 - at.x, at.z - (start.z + yard.z) / 2));
  }
  /* far from the other one and out of their sight; among the good places chance decides */
  checkpoint() {
    const { mate, level } = this, { p } = mate, list = level.checkpoints.map(c => { const eye = { x: p.x, y: p.y + 1.6, z: p.z }, seen = mate.here && [.4, 1.1, 1.7].some(y => clear(eye, { x: c.x, y: c.y + y, z: c.z })); return { c, s: Math.hypot(c.x - p.x, c.z - p.z) - (seen ? 100 : 0) }; }), best = Math.max(...list.map(q => q.s)), good = list.filter(q => q.s > best - NEAR); return good[clamp(Math.floor(this.rand() * good.length), 0, good.length - 1)].c;
  }

  /* what the console does (core/commands.js); gives a line if it cannot be done now */
  deed(name, item) {
    const P = this.eng.player, { heal, mate } = this; if (P.down > 0 || this.t < 0) return 'Not at this moment';
    if (name === 'heal') { P.hp = HEALTH; P.shield = SHIELD; } else if (name === 'give') { if (!heal.add(item)) return `No more than ${ITEMS[item].max} of these`; } else if (!mate.here || mate.down || this.status?.()) return 'Your friend is not there'; else if (name === 'goto') this.beside(mate.p, mate.body); return '';
  }
  /* to the other one: a step behind them if there is room, else where they stand */
  beside(p, yaw) {
    const P = this.eng.player, back = { x: p.x - Math.sin(yaw) * BEHIND, y: p.y, z: p.z + Math.cos(yaw) * BEHIND }, chest = q => ({ x: q.x, y: q.y + 1, z: q.z }), free = clear(chest(p), chest(back)) && !hits(back.x, back.z, back.y, FEEL.tall, FEEL.radius).length && Math.abs(support(back.x, back.z, back.y, FEEL.radius * .5) - back.y) < .3;
    this.hook.clear(); Object.assign(P, { p: free ? back : { ...p }, v: { x: 0, y: 0, z: 0 }, melee: null, soon: null, spring: 0, grounded: false, leapt: false }); P.go('run'); this.eng.face(yaw); this.eng.snap();
  }

  get lines() { const { match, rules } = this; return `You ${match[this.me]}, friend ${match[this.you]}${this.contest ? `, first to ${rules.goal}` : ''}`; }
  get score() { if (!this.mate) return ''; const ms = this.ping?.(); return this.status?.() || (this.rival ? ms ? `${this.lines}. ${ms} ms` : this.lines : ms ? `Together, ${ms} ms there and back` : 'Together'); }
}
