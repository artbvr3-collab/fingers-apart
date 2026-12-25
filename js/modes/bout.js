/* The three contests for two (notes/bouts.md), each on a map made for it (`bout` in the plan): Front line, Last lift, The drill. They are duels by the rules of
   versus.js; what a duel is for is in the record they share (core/bout.js). The page of the host has the clocks and changes the record, the guest asks. Whoever
   falls says so. Before a duel both stand in their places and can only look around. */
import { Versus } from './versus.js';
import { apply, cleanBout, cleanOp, champion, freshBout, other, worth, BANK, DRILL, FAR, GRACE, LATE, LIFT, OVER, READY, REST, ROUNDS, SEEK, TRAVEL } from '../core/bout.js';
import { SWAP } from '../core/player.js';
import { TAP } from './field.js';

const REACH = 2.3, NEAR = 1.2, PULSE = 2, SOON = 5;   // metres from which a lift, a cell or a drill can be used, and how much higher or lower; seconds between two words of the host that nothing has changed; seconds before something ends that it is said
const CLOCKS = ['phase', 'lift', 'drill'], NAME = { front: 'Front line', lift: 'Last lift', drill: 'The drill' };

export class Bout extends Versus {
  constructor(eng, o) {
    super(eng, o); const { bout: goal } = this.plan; Object.assign(this, { bout: freshBout(goal.kind, o.seed), goal, ages: { phase: 0, lift: 0, drill: 0 }, told: 0, now: 0, hit: null, target: null, grab: null, rung: '', left: -1 }); this.place();
  }
  /* whatever the room says: here they can hurt each other */
  obey(rules) { super.obey({ ...rules, ff: true }); }
  get contest() { return !!this.rival; }
  get host() { return this.side < 0; }
  get kind() { return this.bout.kind; }
  get attacks() { return this.bout.attack === this.me; }
  get waiting() { return !this.mate?.here || !!this.status?.(); }
  /* a duel at a time, without getting up in between */
  get rounds() { return this.kind !== 'lift'; }
  /* the part of the ship where the front is */
  get deck() { return this.kind === 'front' ? this.goal.parts[Math.max(0, Math.min(this.goal.parts.length - 1, FAR - 1 + this.bout.front))] : null; }

  /* ---- the record ---- */
  change(op) { if (!this.host) { this.say({ k: 'bout', op }); return true; } const l = apply(this.bout, op); if (!l) return false; this.adopt(l); this.tell(); return true; }
  tell() { this.told = 0; this.say({ k: 'bout', log: this.bout, ages: this.ages }); }
  joined() { this.say({ k: 'bout', ask: true, log: this.bout, ages: this.ages }); if (this.host && this.rounds) this.change({ do: 'again' }); }
  heard(q) {
    if (q.log) { const l = cleanBout(q.log), own = this.bout; if (l && l.seed === own.seed && l.kind === own.kind) { if (l.n > own.n) this.adopt(l); if (!this.host && l.n === this.bout.n) for (const c of CLOCKS) if (Number.isFinite(q.ages?.[c])) this.ages[c] = Math.max(0, q.ages[c]); } }
    if (q.ask === true && this.host) this.tell(); if (this.host && q.op) { const op = cleanOp(q.op); if (op && !(op.do === 'fell' ? this.falls(op.who) : this.change(op))) this.tell(); }
  }
  adopt(l) {
    const was = this.bout; this.bout = l; if (l.phase !== was.phase || l.no !== was.no || l.game !== was.game) this.ages.phase = 0; if (l.lift.here !== was.lift.here || l.lift.no !== was.lift.no || l.game !== was.game) this.ages.lift = 0; if (l.drill !== was.drill) this.ages.drill = 0;
    if (l.phase === 'fight' && was.phase === 'ready') { this.t = 0; this.eng.emit('duelGo', {}); if (l.kind === 'lift' && l.lift.no === 1 && !l.lift.here) this.ages.lift = 0; }
    if ((l.phase === 'ready' || l.phase === 'over') && (was.phase !== l.phase || was.no !== l.no || was.game !== l.game)) this.place(); this.news(was, l);
  }
  /* somebody has fallen; the host knows who else did a moment ago */
  falls(who) { const { hit, now } = this, twice = !!hit && hit.who !== who && now - hit.t < GRACE; this.hit = twice ? null : { who, t: now }; return this.change({ do: 'fell', who, both: twice }); }

  /* ---- a duel ---- */
  /* where each of the two begins: [x, v, y, yaw in degrees] */
  get posts() { const { goal, bout, plan } = this; if (this.kind === 'front') return this.deck; if (this.kind === 'drill') return { [bout.attack]: goal.attack, [other(bout.attack)]: goal.defend }; return { host: [plan.start.x, -plan.start.z, plan.start.y, 0], guest: [plan.yard.x, -plan.yard.z, plan.yard.y, 180] }; }
  place() {
    const { level, goal } = this, P = this.eng.player, [x, v, y, yaw = this.host ? 0 : 180] = this.posts[this.me]; this.fallen = false; P.down = 0; this.nades.clear(); this.hook.clear(); this.shots = []; this.grab = this.target = null; this.rung = '';
    this.swing(false, ...level.gates.filter(g => goal.gates ? goal.gates.flat().includes(g.id) : this.kind === 'lift' && (g.id === 'start' || g.id === 'exit'))); this.stand({ x, y, z: -v }, yaw * Math.PI / 180); this.life++;
    this.t = -(this.bout.phase === 'over' ? OVER : READY); this.intro = this.bout.phase === 'over' ? this.verdict : this.brief;
  }
  before(input) {
    const P = this.eng.player; if (this.t < 0) { this.grab = null; return { ...input, x: 0, y: 0, held: {}, pressed: [] }; } if (P.down > 0) { this.grab = null; return input; }
    let { pressed } = input; const { held } = input; if (pressed.some(a => a === 'fire' || a === 'melee' || a === 'swap')) this.grab = null;
    if (pressed.includes('reload') && this.target && !P.nade && !P.hook) { this.grab = { to: this.target, t: 0 }; pressed = pressed.filter(a => a !== 'reload'); } if (this.grab && !held.reload) { if (this.grab.t < TAP) P.buf.reload = SWAP; this.grab = null; } return { ...input, pressed };
  }
  metered(a) { return super.metered(a) && !(this.grab && a === 'reload'); }
  step(h, pressed) {
    super.step(h, pressed); if (!this.bout) return; const { ages, level, bout: { phase } } = this; this.now += h; for (const c of CLOCKS) ages[c] += h; if (this.kind !== 'drill') for (const g of level.gates) if (g.id === 'start' || g.id === 'exit') g.open = this.kind === 'lift' && phase === 'fight';   // in the auction house both begin behind these two, the ship keeps them shut
    if (this.waiting) { for (const c of CLOCKS) ages[c] -= h; if (phase === 'ready') ages.phase = 0; } if (this.host) this.run(h);
    const l = this.bout; if (l.phase === 'ready' || l.phase === 'over') this.t = Math.min(-.05, ages.phase - (l.phase === 'over' ? OVER : READY)); else if (this.t < 0) this.t = 0;
    this.hands(h); this.warn();
  }
  judge() {}
  /* the clocks of the host */
  run(h) {
    const { bout: l, ages } = this; if ((this.told += h) > PULSE) this.tell(); if (this.waiting) return; const at = (time, clock, op) => ages[clock] >= time && this.change({ do: op });
    if (l.phase === 'ready') at(READY, 'phase', 'go'); else if (l.phase === 'over') at(OVER, 'phase', 'anew'); else if (l.phase === 'rest') { if (l.won === null) at(GRACE, 'phase', 'settle'); else at(REST, 'phase', 'next'); }
    else if (l.kind === 'lift') at(l.lift.here ? LIFT.stay : LIFT.away, 'lift', 'lift'); else if (l.kind === 'drill') { if (l.drill) at(DRILL.work, 'drill', 'open'); else at(DRILL.limit, 'phase', 'late'); }
  }
  /* once a duel is decided nobody can be hurt any more */
  get safe() { const { bout } = this; return !!bout && bout.phase !== 'fight' && !(bout.phase === 'rest' && bout.won === null); }
  suffer(n, from, head) { if (!this.safe) super.suffer(n, from, head); }
  beaten() { const who = this.me; if (this.host) this.falls(who); else this.change({ do: 'fell' }); }
  again() { if (this.rounds) { this.eng.player.down = 1; return; } super.again(); }

  /* ---- what the hands can do ---- */
  /* a landing, a cell or the drill as something to stand at */
  spot([x, v, y]) { return { x, y, z: -v }; }
  within(at) { const { p } = this.eng.player; return Math.hypot(at.x - p.x, at.z - p.z) < REACH && Math.abs(at.y - p.y) < NEAR; }
  find() {
    const { bout: l, goal } = this, near = at => this.within(this.spot(at)); if (l.phase !== 'fight') return null;
    if (l.kind === 'lift') { const n = l.carry[this.me]; return l.lift.here && n && near(goal.lifts[l.lift.at]) ? { id: 'lift', time: LIFT.hold, say: () => `Send ${n} down`, op: { do: 'bank' } } : null; }
    if (l.kind === 'drill') { const c = goal.cells.find(q => near(q.at)); if (!c) return null; if (this.attacks) return l.drill ? null : { id: c.id, time: DRILL.set, say: () => 'Set up the drill', op: { do: 'set', at: c.id } }; return l.drill === c.id ? { id: c.id, time: DRILL.stop, say: () => 'Stop the drill', op: { do: 'stop' } } : null; } return null;
  }
  hands(h) {
    const P = this.eng.player, to = this.t >= 0 && P.down <= 0 && P.state === 'run' && P.grounded && !P.healing ? this.find() : null; if (!to || to.id !== this.target?.id) this.target = to; const { grab } = this; if (!grab) return; if (!to || grab.to.id !== to.id) { this.grab = null; return; }
    if ((grab.t += h) >= TAP + to.time) { this.grab = null; this.target = null; this.change({ ...to.op, who: this.me }); }
  }
  /* how much of the holding is done, 0…1 */
  get part() { const { grab } = this; return grab && grab.t > TAP ? Math.min(1, (grab.t - TAP) / grab.to.time) : null; }

  /* ---- where to go ---- */
  lead() {
    this.way = null; const { bout: l, goal } = this; if (!l) return; if (this.rules.arrow) { super.lead(); return; }
    if (l.kind === 'front') { if (l.phase === 'fight' && this.ages.phase > SEEK) { this.rules.arrow = true; super.lead(); this.rules.arrow = false; } return; }
    if (l.kind === 'lift') this.point(goal.names[l.lift.at], this.spot(goal.lifts[l.lift.at])); else if (l.phase === 'fight' && l.drill) { const c = goal.cells.find(q => q.id === l.drill); this.point(c.name, this.spot(c.at)); }
  }
  point(name, to) {
    const { nav, eng: { player: { p } } } = this, far = this.walk(to), rise = Math.abs(to.y - p.y) > 1.5 ? Math.sign(to.y - p.y) : 0; if (!Number.isFinite(far)) { this.way = { name, to, x: to.x, z: to.z, far: Math.hypot(to.x - p.x, to.z - p.z), rise }; return; }
    const f = nav.field(to.x, to.z, to.y); let q = p; for (let i = 0; i < 4; i++) q = nav.ahead(f, q.x, q.z, q.y) || q; this.way = { name, to, x: q.x, z: q.z, far, rise };
  }

  /* ---- what is said ---- */
  note(text, tone = 'ok', time = 2.4) { this.eng.emit('bout', { text, tone, time }); }
  news(was, l) {
    const { me, you, goal } = this, own = who => who === me;
    if (l.phase === 'rest' && l.won !== null && was.won === null) {
      const mine = own(l.won), why = { fell: '', late: mine ? 'The drill came too late. ' : 'Out of time. ', open: mine ? 'The cell is open. ' : 'They have opened the cell. ', stop: mine ? 'The drill is stopped. ' : 'They have stopped the drill. ' }[l.why];
      this.note(l.won === 'draw' ? 'Both down. Once more' : why + (l.kind === 'front' ? champion(l) ? mine ? 'You have broken through' : 'They have broken through' : mine ? 'Forward' : 'Back' : mine ? 'Your round' : 'Their round'), mine || l.won === 'draw' ? 'ok' : 'bad', REST); { const c = l.kind === 'drill' && goal.cells.find(q => q.id === (l.drill || was.drill)); this.eng.emit('duel', { won: l.won === 'draw' ? null : mine, why: l.why, over: !!champion(l), kind: l.kind, at: c ? this.spot(c.at) : undefined }); }
      if (l.kind === 'front' && l.won !== 'draw' && !champion(l)) { const i = FAR - 1 + Math.min(was.front, l.front), ids = goal.gates[i] || []; this.swing(true, ...this.level.gates.filter(g => ids.includes(g.id))); }   // the shutter between the old part and the next one goes up
    }
    if (l.kind === 'lift') {
      if (l.phase === 'fight' && l.lift.here && !was.lift.here) { this.note(`The lift is here: ${goal.names[l.lift.at]}`); this.eng.emit('lift', { here: true, at: this.spot(goal.lifts[l.lift.at]) }); }
      if (l.lift.no > was.lift.no) { this.left = was.lift.at; this.note(`Next lift: ${goal.names[l.lift.at]}`); this.eng.emit('lift', { here: false, at: this.spot(goal.lifts[was.lift.at]) }); }
      for (const who of [me, you]) if (l.game === was.game && l[who] > was[who]) { this.note(own(who) ? `${l[who] - was[who]} sent down` : `They have sent down ${l[who] - was[who]}`, own(who) ? 'ok' : 'bad'); this.eng.emit('banked', { own: own(who), at: this.spot(goal.lifts[l.lift.at]) }); }
      if (l.carry[me] > was.carry[me]) this.eng.emit('trophy', { n: l.carry[me] }); if (l.carry[me] > was.carry[me]) this.note(`+${l.carry[me] - was.carry[me]}. You carry ${l.carry[me]}`); else if (l.streak[you] > was.streak[you] && was.carry[me]) this.note(`They have taken your ${was.carry[me]}`, 'bad');
    }
    if (l.kind === 'drill' && l.drill && !was.drill) { const c = goal.cells.find(q => q.id === l.drill); this.note(this.attacks ? 'It drills. Hold them off' : `They drill at ${c.name}`, this.attacks ? 'ok' : 'bad'); this.eng.emit('drill', { at: this.spot(c.at) }); }
    if (l.phase === 'over' && was.phase !== 'over') this.eng.emit('matchEnd', { won: champion(l) === me });
  }
  /* the last seconds of whatever runs out */
  warn() {
    const { bout: l, ages } = this; if (l.phase === 'ready' && !this.waiting) { const n = Math.ceil(READY - ages.phase); if (n > 0 && this.rung !== `ready ${l.no} ${n}`) { this.rung = `ready ${l.no} ${n}`; this.eng.emit('tick', { n: n + 1 }); } } if (l.phase !== 'fight') return; const [left, key] = l.kind === 'lift' ? [(l.lift.here ? LIFT.stay : LIFT.away) - ages.lift, `lift ${l.lift.no} ${l.lift.here}`] : l.kind === 'drill' ? l.drill ? [DRILL.work - ages.drill, 'work'] : [DRILL.limit - ages.phase, 'late'] : [SEEK - ages.phase, 'seek']; const n = Math.ceil(left);
    if (l.kind === 'front') { if (n <= 0 && this.rung !== 'seek') { this.rung = 'seek'; if (!this.rules.arrow) this.note('The arrow leads you to each other'); } return; } if (n <= SOON && n > 0 && this.rung !== `${key} ${n}`) { this.rung = `${key} ${n}`; this.eng.emit('tick', { n }); }
  }
  get brief() {
    const { bout: l } = this; if (!l) return ''; if (l.kind === 'front') { const { mine, theirs } = this.togo; return `${this.deck.name}. ${mine === 1 ? 'Win here and you break through' : theirs === 1 ? 'Your last part: lose it and it is over' : 'Win and the front moves to their end'}${l.no > LATE ? '. Each duel counts for two' : ''}`; }
    if (l.kind === 'lift') return `Every knockdown is a trophy, more in a row are worth more. Send them down with the lift: first to ${BANK}. Whoever falls loses all they carry`;
    return this.attacks ? `Round ${l.no}. You bring the drill to either cell and hold them off for ${DRILL.work} seconds` : `Round ${l.no}. Keep them from both cells; a drill that runs can be stopped`;
  }
  get verdict() { const won = champion(this.bout) === this.me; return `${won ? 'You win' : 'You lose'}${this.kind === 'front' ? '' : `, ${this.bout[this.me]} to ${this.bout[this.you]}`}. The next match starts by itself`; }
  /* parts that are left to each of the two */
  get togo() { const s = this.host ? 1 : -1; return { mine: FAR - s * this.bout.front, theirs: FAR + s * this.bout.front }; }
  get lines() {
    const { bout: l, me, you } = this; if (!l) return ''; if (l.kind === 'front') { const { mine, theirs } = this.togo; return `${this.deck.name}. To the end: you ${mine}, friend ${theirs}`; }
    if (l.kind === 'lift') return `You ${l[me]}${l.carry[me] ? ` + ${l.carry[me]}` : ''}, friend ${l[you]}${l.carry[you] ? ` + ${l.carry[you]}` : ''}, first to ${BANK}`; return `${this.attacks ? 'You attack' : 'You defend'}. You ${l[me]}, friend ${l[you]}, first to ${ROUNDS}`;
  }
  /* seconds: until the lift comes or goes, until the cell is open or the time is up; on the ship how long this duel lasts */
  get clock() { const { bout: l, ages } = this; if (!l || l.phase === 'ready' || l.phase === 'over') return 0; return Math.max(0, l.kind === 'lift' ? (l.lift.here ? LIFT.stay : LIFT.away) - ages.lift : l.kind === 'drill' ? l.drill ? DRILL.work - ages.drill : DRILL.limit - ages.phase : ages.phase); }
  get title() { return NAME[this.kind]; }
  /* the piece of music that fits: between the duels and while the drill is louder than any step; else silence, one listens for the other */
  get song() { const { bout: l } = this; return !l ? null : l.phase !== 'fight' ? 'duel' : l.drill ? 'siege' : null; }
  /* machines that run just now (audio.js) */
  hums() {
    const { bout: l, ages, goal } = this, out = []; if (l.phase !== 'fight') return out; const lift = (id, i) => out.push({ id, name: 'lift-run', at: this.spot(goal.lifts[i]), gain: 1, reach: 18 });
    if (l.kind === 'lift' && !l.lift.here) { if (LIFT.away - ages.lift < TRAVEL) lift('lift-in', l.lift.at); if (ages.lift < TRAVEL && this.left >= 0) lift('lift-out', this.left); } if (l.drill) { const c = goal.cells.find(q => q.id === l.drill), { x, y, z } = this.spot(c.at); out.push({ id: 'drill', name: 'drill-run', at: { x, y: y + 3, z }, gain: .9, reach: 16, rate: .92 + .16 * Math.min(1, ages.drill / DRILL.work) }); }
    return out;
  }
  get trophy() { const { bout: l } = this; return l.kind === 'lift' ? { own: l.carry[this.me], theirs: l.carry[this.you], next: worth(l.streak[this.me] + 1) } : null; }
}
