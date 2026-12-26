/* Check 1: is a fight of a level for two a fight? Two pretend players with human limits go into it over many seeds, in the engine, without a browser.
     node tests/bench.mjs LEVEL [FIGHT] [seeds=20] [from=1] [aim=1] [v]      LEVEL: a file of tests/fights/ ; v: a line for every seed
   What they are: .25 s until they react to what comes into sight, an aim that wanders so that a third to a half of the shots hit, two eyes that look forward; they
   strafe, go behind something when it hurts, reload and heal there, help each other up. They know where the next one stands, nothing else, and use no grenades.
   What a person has understood after the first try they take from what a thing says of itself: dudFor(q): armour, so they go round it; shun(q): a yaw to get out of its way, 'cover', or null; first: shoot this one
   before the others; chases: there is no hiding from it while it is near; and from the level: hot(p): it burns there
   A fight: { name, step: where they begin, ids: who is in it (people and machines; everybody else is gone), prepare(a), won(a), start: [[x, v, y], [x, v, y]], long, watch(a, b, h): looks on,
     act(fighter, eng, h): what else one has to do there (fighter.n: which of the two it is), gives an input, or { want: { at: { x, y, z }, near, run, use, firm } }: where to be when nothing is in the way of it and nothing hurts, and whether to hold Reload there (firm: that is already the way out of danger), or null }
   BOUNDS: what a good fight looks like. The numbers are guesses out of notes/plan-T-564.md */
import { two, still } from './yard-two.mjs'; import { setLevel, cast, clear } from '../js/core/world.js'; import { rng, wrap, clamp } from '../js/core/util.js'; import { GUNS } from '../js/core/combat.js';
const DT = 1 / 60, REACT = .25, SEES = 65 * Math.PI / 180, MEMORY = 5, WHOLE = 170, ROUND = 8;
export const BOUNDS = { long: [40, 240], first: .9, hard: .5, lost: .6, wins: [.5, .9], hits: [1 / 3, 1 / 2] };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), chest = (f, k = .72) => f.middle ? { ...f.middle } : { x: f.p.x, y: f.p.y + f.shape.to * k, z: f.p.z };

export class Fighter {
  constructor({ rand, aim = 1, bold = 1 } = {}) { Object.assign(this, { rand, aim, bold, t: 0, known: new Map(), off: { x: 0, y: 0 }, side: rand() < .5 ? -1 : 1, turn: 0, state: 'go', since: 0, was: null, hurt: 0, trail: [] }); }
  /* who is known to it, and since when he has been in sight */
  sense(eng) {
    const P = eng.player, c = eng.cam; for (const [id, k] of this.known) if (this.t - k.last > MEMORY || !eng.foes.some(f => f.id === id && !(f.dead > 0))) this.known.delete(id);
    for (const f of eng.foes) { if (f.dead > 0 || f.bait) continue; const at = chest(f), k = this.known.get(f.id), open = clear(c, at) || clear(c, chest(f, .95)), ahead = Math.abs(wrap(Math.atan2(at.x - c.x, c.z - at.z) - P.yaw)) < SEES; if (open && (ahead || k && this.t - k.last < .5)) { if (!k || this.t - k.last > .3) this.known.set(f.id, { since: this.t, last: this.t, p: { ...f.p } }); else { k.last = this.t; k.p = { ...f.p }; } } }
    const now = P.hp + P.shield; if (this.was !== null && now < this.was - .5) { this.hurt += this.was - now; this.stung = this.t; } this.was = now; this.hurt = Math.max(0, this.hurt - 14 * DT);
  }
  ready(f) { const k = this.known.get(f.id); return k && this.t - k.since > REACT && this.t - k.last < .12; }
  target(eng) { const P = eng.player, m = eng.mode; return eng.foes.filter(f => !(f.dead > 0) && this.ready(f) && !f.dudFor?.(m.own)).sort((a, b) => flat(a.p, P.p) - (a === this.last ? 4 : 0) - (a.first ? 30 : 0) - flat(b.p, P.p) + (b === this.last ? 4 : 0) + (b.first ? 30 : 0))[0] || null; }
  /* where one gets past the armour of this one: the nearest place around it that it does not cover */
  round(eng, o) {
    if (this.way2?.o === o && this.t < this.way2.t) return this.way2.at; const { nav } = eng.mode, P = eng.player, here = nav.field(P.p.x, P.p.z, P.p.y); let best = null, score = Infinity; for (const far of [4, 7]) for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, c = nav.cell(o.p.x + Math.sin(a) * far, o.p.z + Math.cos(a) * far, o.p.y); if (c < 0 || here[c] < 0) continue; const p = { x: nav.X[c], y: nav.Y[c], z: nav.Z[c] }; if (Math.abs(p.y - o.p.y) > 4 || o.dudFor({ p, tall: 1.7 }) || !clear({ ...p, y: p.y + 1.5 }, chest(o))) continue; const s = flat(p, P.p); if (s < score) { score = s; best = p; } }
    this.way2 = { o, t: this.t + .4, at: best || o.p }; return this.way2.at;
  }
  /* a place near by that nobody known looks into; null: there is none */
  shelter(eng, reach = 24) {
    const P = eng.player, { nav } = eng.mode, eyes = eng.foes.filter(f => !(f.dead > 0) && this.known.has(f.id)).map(f => ({ x: f.p.x, y: f.p.y + (f.height ?? 1.6), z: f.p.z })), s = nav.cell(P.p.x, P.p.z, P.p.y); if (s < 0 || !eyes.length) return null; const seen = new Map([[s, 0]]), q = [s]; let tries = 0;
    for (let n = 0; n < q.length && tries < 260; n++) { const c = q[n], d = seen.get(c), at = { x: nav.X[c], y: nav.Y[c], z: nav.Z[c] }; if (n % 2 === 0) { tries++; if (!eyes.some(e => clear(e, { ...at, y: at.y + 1.1 }) || clear(e, { ...at, y: at.y + 1.6 }))) return at; } if (d < reach) for (let k = 0; k < 4; k++) { const o = nav.walk[c * 4 + k]; if (o >= 0 && !nav.blocked[o] && !seen.has(o)) { seen.set(o, d + 1); q.push(o); } } } return null;
  }
  go(eng, to, i, run = false) { const P = eng.player, { nav } = eng.mode, at = q => flat(P.p, q) < 3 && nav.direct(P.p, q) ? q : nav.ahead(nav.field(q.x, q.z, q.y || 0), P.p.x, P.p.z, P.p.y); let n = at(to); if (!n) { const q = this.over(eng, to); n = q && at(q); } if (!n) return false; const a = Math.atan2(n.x - P.p.x, P.p.z - n.z); this.heading = a; const r = wrap(a - P.yaw); i.lx = Math.sin(r); i.ly = -Math.cos(r); if (run && Math.abs(r) < .8) i.held.sprint = true;
    this.at ??= { ...P.p, t: this.t }; if (flat(this.at, P.p) > .5) this.at = { ...P.p, t: this.t }; else if (this.t - this.at.t > 1.2) { i.pressed.push('jump'); this.at.t = this.t - .4; } return true; }
  /* no way leads there: the nearest place from which one can shoot at it */
  over(eng, to) {
    if (this.seat && this.t < this.seat.t && flat(this.seat.to, to) < 2) return this.seat.at; const { nav } = eng.mode, P = eng.player, s = nav.cell(P.p.x, P.p.z, P.p.y), seen = new Set([s]), q = [s]; let at = null;
    for (let n = 0; s >= 0 && n < q.length && n < 9000 && !at; n++) { const c = q[n]; if (n % 6 === 0 && Math.hypot(nav.X[c] - to.x, nav.Z[c] - to.z) < 22 && clear({ x: nav.X[c], y: nav.Y[c] + 1.6, z: nav.Z[c] }, { x: to.x, y: (to.y || 0) + 1, z: to.z })) at = { x: nav.X[c], y: nav.Y[c], z: nav.Z[c] }; for (let k = 0; k < 4; k++) { const o = nav.walk[c * 4 + k]; if (o >= 0 && !nav.blocked[o] && !seen.has(o)) { seen.add(o); q.push(o); } } }
    this.seat = { to: { ...to }, t: this.t + 2, at }; return at;
  }
  look(P, yaw, pitch, h, fast = 9) { const y = wrap(yaw - P.yaw), p = pitch - P.pitch; P.yaw = wrap(P.yaw + clamp(y * Math.min(1, fast * h), -7 * h, 7 * h)); P.pitch = clamp(P.pitch + clamp(p * Math.min(1, fast * h), -5 * h, 5 * h), -1.2, 1.2); }
  input(eng, h, { act, ids } = {}) {
    const P = eng.player, m = eng.mode, i = { ...still, held: {}, pressed: [] }; this.t += h; if (m.t < 0 || P.down > 0) { this.was = null; this.known.clear(); this.state = 'go'; return i; } this.sense(eng); const { off } = this, k = Math.exp(-h * 3.2), n = Math.sqrt(1 - k * k) * .032 / this.aim, g = () => (this.rand() + this.rand() + this.rand() - 1.5) * 2; off.x = off.x * k + g() * n; off.y = off.y * k + g() * n * .7;
    const own = act?.(this, eng, h); if (own && !own.want) return own; let want = own?.want; const big = eng.foes.find(o => o.boss && !(o.dead > 0) && this.known.has(o.id)), idle = big && big.act !== 'open' && (big.act === 'tired' || flat(big.p, P.p) > 5 && !big.heeds?.(m.own));
    const f = this.last = this.target(eng), H = m.heal, busy = P.healing || P.reload, left = P.hp + P.shield, gun = P.weapon, empty = P.ammo[gun] < 1, threat = [...this.known.values()].some(q => this.t - q.last < .6), stung = this.t - (this.stung ?? -9) < 1, enter = s => { if (this.state !== s) { this.state = s; this.since = this.t; this.den = null; } }, long = this.t - this.since;
    /* nothing left to shoot with: what lies about, or the baton */
    const { pack } = m, dry = P.slots.every(g => P.ammo[g] < 1 && !pack.left(g)); if (dry && !busy && !P.swap && !(this.t - (this.stung ?? -9) < .4 && left < 45)) {
      const lies = (m.loot || []).filter(l => !l.taken && !l.left && Math.abs((l.y || 0) - P.p.y) < 1.2 && flat(l, P.p) < 22 && !this.vain?.has(l)).sort((a, b) => flat(a, P.p) - flat(b, P.p))[0], foe = eng.foes.filter(o => !(o.dead > 0) && !o.bait && (!ids || ids.includes(o.id))).sort((a, b) => flat(a.p, P.p) - flat(b.p, P.p))[0], to = lies || foe?.p; if (lies && flat(lies, P.p) < .6) (this.vain ??= new Set()).add(lies);
      if (to) { this.go(eng, to, i, true); this.look(P, foe && flat(foe.p, P.p) < 4 ? Math.atan2(foe.p.x - P.p.x, P.p.z - foe.p.z) : this.heading ?? P.yaw, 0, h, 9); if (foe && !lies && flat(foe.p, P.p) < 2.6 && !P.melee) i.pressed.push('melee'); return i; } }
    if (!busy && !P.swap && empty && !pack.left(gun) && P.slots.some(g => g !== gun && (P.ammo[g] > 0 || pack.left(g))) && !(this.pause > this.t)) { i.pressed.push('swap'); this.pause = this.t + .4; }
    /* what to do */
    const need = P.hp < 62 ? [2, 0, 1].find(j => H.stock[j]) : P.shield + H.charge < 32 && H.stock[3] ? 3 : undefined, mate = eng.mate, calls = mate?.p && mate.down > 0, danger = eng.foes.find(o => o.machine && !(o.dead > 0) && this.dodge(o, P)), room = idle && [...this.known.keys()].every(id => id === big.id);   // a big one that is after somebody else leaves time to load and to heal
    const chased = eng.foes.some(o => o.chases && !(o.dead > 0) && !o.wreck && this.known.has(o.id) && flat(o.p, P.p) < 9) && ![...this.known].some(([id, k]) => this.t - k.last < .6 && !eng.foes.find(o => o.id === id)?.chases); if (chased && this.state === 'cover' && !busy) enter('go');
    if (this.state !== 'cover') { if (threat && !chased && (this.hurt > 42 * this.bold || left < 78 * this.bold && stung || empty && !P.swap || P.reload && stung)) enter('cover'); else if (calls && (!threat || long > 3 && left > 60)) enter('help'); else if (f) enter('fight'); else if (this.state !== 'fight' || long > 1.2) enter('go'); }
    else if (long > 1.1 && !busy && (need === undefined || long > 9) && P.ammo[gun] > GUNS[gun].mag * .4 || long > 14) { this.hurt = 0; enter(calls ? 'help' : 'go'); }
    if (room && !danger && !want?.use) { const l = (m.loot || []).filter(l => !l.taken && !l.left && l.item < 10 && Math.abs((l.y || 0) - P.p.y) < 1 && flat(l, P.p) < 12 && !this.vain?.has(l)).sort((a, b) => flat(a, P.p) - flat(b, P.p))[0]; if (l) { want = { at: l, near: .3, run: true }; if (flat(l, P.p) < .5) (this.vain ??= new Set()).add(l); } }   // what has fallen out of a big one
    /* hands: a loaded gun, something to heal with */
    if (!busy && !P.swap && !(this.pause > this.t)) { const safe = !threat || room && !danger || this.state === 'cover' && !f; if (safe && need !== undefined && !stung) { H.choose(need); this.pause = this.t + .5; } else if (empty && !safe && P.ammo[1 - P.slot] > 0) { i.pressed.push('swap'); this.pause = this.t + .4; } else if (safe && P.ammo[gun] < GUNS[gun].mag * .7 || empty) { i.pressed.push('reload'); this.pause = this.t + .4; } }
    /* feet */
    if (m.hot?.(P.p) && !danger) { const { nav } = m, c = nav.cell(P.p.x, P.p.z, P.p.y); if (c >= 0) { const a = Math.atan2(nav.X[c] - P.p.x, P.p.z - nav.Z[c]) - P.yaw; i.lx = Math.sin(a); i.ly = -Math.cos(a); } } else
    if (danger && !want?.firm) { /* not into a wall and not into the light */ const free = y => { const q = { x: P.p.x + Math.sin(y) * .9, y: P.p.y, z: P.p.z - Math.cos(y) * .9 }; return !m.hot?.(q) && clear({ ...P.p, y: P.p.y + .6 }, { ...q, y: q.y + .6 }); }, away = this.flee = [0, .6, -.6, 1.2, -1.2, 1.8, -1.8].map(d => danger.away + d).find(free) ?? danger.away, a = wrap(away - P.yaw); i.lx = Math.sin(a); i.ly = -Math.cos(a); i.held.sprint = true; }
    else if (want && this.state !== 'help' && (want.firm || !(P.healing && threat && !room) && !(this.state === 'cover' && need !== undefined && !room))) { if (flat(want.at, P.p) > (want.near ?? .4)) this.go(eng, want.at, i, want.run); if (want.use && flat(want.use, P.p) < 1.9) { this.off2 = (this.off2 ?? 0) - h; i.held.reload = true; if (!m.grab && this.off2 < 0) { this.off2 = .4; i.pressed.push('reload'); } else if (!m.grab && this.off2 < .1) i.held.reload = false; } }
    else if (this.state === 'cover') { if (!this.den || this.t > (this.again ?? 0)) { this.again = this.t + .5; this.den = this.shelter(eng) || this.den; } if (this.den && flat(this.den, P.p) > .3) this.go(eng, this.den, i, !P.healing); }
    else if (this.state === 'help') { const to = { ...mate.p }; if (flat(to, P.p) > 1.2) this.go(eng, to, i, true); else { this.off2 = (this.off2 ?? 0) - h; i.held.reload = true; if (!m.grab && this.off2 < 0) { this.off2 = .4; i.pressed.push('reload'); } else if (!m.grab && this.off2 < .1) i.held.reload = false; } }
    else if (this.state === 'fight' && f) { if ((this.turn -= h) < 0) { this.turn = .7 + this.rand() * .9; this.side = -this.side; } if (m.hot?.({ x: P.p.x + Math.cos(P.yaw) * this.side * .8, y: P.p.y, z: P.p.z + Math.sin(P.yaw) * this.side * .8 })) this.side = -this.side; const d = flat(f.p, P.p); i.lx = this.side * .75; i.ly = d > 22 ? -.5 : d < 6 ? .6 : 0; }
    else if (this.state === 'go') { const left = eng.foes.filter(o => !(o.dead > 0) && !o.bait && (!ids || ids.includes(o.id))), up = left.filter(o => !o.wreck), foes = up.length ? up : left; if (!this.prey || !foes.includes(this.prey) || this.t > (this.think ?? 0)) { this.think = this.t + 3; const walk = o => { const c = m.nav.cell(P.p.x, P.p.z, P.p.y), v = c < 0 ? -1 : m.nav.field(o.p.x, o.p.z, o.p.y)[c]; return v < 0 ? 1e4 + flat(o.p, P.p) : v; }; this.prey = foes.map(o => [walk(o), o]).sort((a, b) => a[0] - b[0])[0]?.[1] || null; }
      const fresh = this.known.size > 0; if (this.prey && !(P.healing && fresh)) this.go(eng, this.prey.dudFor?.(m.own) && flat(this.prey.p, P.p) < 16 ? this.round(eng, this.prey) : this.prey.p, i, !fresh && this.calm(eng)); }
    /* eyes */
    if (danger?.boss && !want?.firm) this.look(P, this.flee, 0, h, 12);   // nobody runs backwards from something this big
    else if (want?.firm && want.run && this.heading !== undefined) this.look(P, this.heading, 0, h, 12);
    else if (want?.use && flat(want.use, P.p) < 1.9) this.look(P, Math.atan2(want.use.x - P.p.x, P.p.z - want.use.z), 0, h, 14);
    else if (f && this.state !== 'help' && !(this.state === 'cover' && P.healing)) {
      const c = eng.cam, at = chest(f), d = Math.hypot(at.x - c.x, at.z - c.z); this.trail.push([this.t, at]); while (this.trail.length > 1 && this.trail[1][0] < this.t - .1) this.trail.shift(); const q = this.trail[0][1]; this.look(P, Math.atan2(q.x - c.x, c.z - q.z) + off.x - P.punch.x * .6, Math.atan2(q.y - c.y, d) + off.y - P.punch.y * .6, h, 14);
      i.held.aim = !i.held.sprint; const near = Math.abs(wrap(Math.atan2(at.x - c.x, c.z - at.z) - P.yaw)) < .035 + .5 / Math.max(2, d); if (near && !busy && !P.swap && (P.ads > .8 || d < 5)) { if (GUNS[gun].auto) i.held.fire = this.t % 1.1 < .75; else i.held.fire = this.t % .35 < .1; if (i.held.fire && !this.fired) i.pressed.push('fire'); }
    } else { this.trail = []; const k = [...this.known.values()].sort((a, b) => b.last - a.last)[0], yaw = k && this.state !== 'help' ? Math.atan2(k.p.x - P.p.x, P.p.z - k.p.z) : stung && eng.foes.length ? this.from(eng, P) : this.heading ?? P.yaw; this.look(P, yaw, k ? Math.atan2(k.p.y - P.p.y, flat(k.p, P.p) || 1) : 0, h, 7); }
    if (i.held.sprint && !P.sprint && (big || process.env.SPRINT)) i.pressed.push('sprint');   // a sprint begins with a press. In the other fights they have always only jogged, and their numbers hold for that; SPRINT=1 to see what it changes
    this.fired = !!i.held.fire; return i;
  }
  /* somebody hit from nowhere turns to where it came from */
  from(eng, P) { const f = eng.foes.filter(o => !(o.dead > 0) && !o.bait).sort((a, b) => flat(a.p, P.p) - flat(b.p, P.p))[0]; return f ? Math.atan2(f.p.x - P.p.x, P.p.z - f.p.z) : P.yaw; }
  calm(eng) { return !this.prey || flat(this.prey.p, eng.player.p) > 24; }
  /* out of the way of what drives at one */
  dodge(o, P) {
    if (o.shun) { const a = o.shun({ p: P.p, tall: P.tall }); if (a === null) { this.warned?.delete(o); return false; } const at = (this.warned ??= new Map()).get(o) ?? this.t; this.warned.set(o, at); if (this.t - at < REACT) return false; if (a === 'cover') { if (this.state !== 'cover') { this.state = 'cover'; this.since = this.t; this.den = null; } return false; } o.away = a; return true; }
    if (!o.loader || o.state !== 'charge' && o.state !== 'rev') return false; const w = o.way, dx = P.p.x - o.p.x, dz = P.p.z - o.p.z, s = dx * w.x + dz * w.z, side = dx * -w.z + dz * w.x; if (s < 0 || s > 16 || Math.abs(side) > 2.4 || o.t < REACT) return false; const k = side < 0 ? -1 : 1; o.away = Math.atan2(-w.z * k, -w.x * k); return true; }
}

/* one fight with one seed */
export function fight({ place, Level }, q, seed) {
  const { a, b, run } = two({ late: .05, lost: .05, seed, place, Level }), rand = rng(seed * 7919 + 13), W = [new Fighter({ rand, aim: q.aim ?? 1 }), new Fighter({ rand, aim: q.aim ?? 1 })], E = [a, b]; W.forEach((w, i) => { w.n = i; }); setLevel(a.e.level); if (q.step) { a.m.deed('step', String(q.step)); run(.6); } setLevel(a.e.level); q.prepare?.(a, b); const ids = q.ids;
  if (ids) { for (const f of [...a.e.foes]) if (!ids.includes(f.id)) a.m.change({ do: 'gone', id: f.id }); a.e.foes = a.e.foes.filter(f => ids.includes(f.id)); } if (q.start) q.start.forEach(([x, v, y = 0], i) => { const { e } = E[i]; setLevel(e.level); e.player.p = { x, y, z: -v }; e.player.v = { x: 0, y: 0, z: 0 }; e.snap(); }); run(.3);
  const falls = a.m.log.falls, limit = q.limit ?? 420, res = { seed, won: false, long: 0, contact: null, hit: null, kill: null, low: WHOLE, downs: 0, shots: 0, landed: 0 }, alive = () => q.won ? !q.won(a) : a.e.foes.some(f => ids.includes(f.id) && !(f.dead > 0)), was = [0, 0], prev = [0, 0]; let t = 0, count = ids ? ids.length : 0; E.forEach((x, i) => { prev[i] = x.e.player.hp + x.e.player.shield; });
  const base = E.map(x => [x.m.fired, x.m.landed]);
  while (t < limit && alive() && a.m.log.falls === falls) {
    const I = E.map((x, i) => { setLevel(x.e.level); return W[i].input(x.e, DT, { act: q.act, ids }); }); run(1e-9, ...I); t += DT; q.watch?.(a, b, DT);
    if (res.contact === null && (W.some(w => w.known.size) || a.e.foes.some(f => f.alert))) res.contact = t; const n = ids ? ids.filter(k => !a.m.log.gone.includes(k)).length : 0; if (n < count) res.kill ??= t; count = Math.min(count, n);
    E.forEach((x, i) => { const P = x.e.player, now = P.down > 0 ? 0 : P.hp + P.shield; if (now < prev[i] - .5) res.hit ??= t; prev[i] = now; res.low = Math.min(res.low, now); if (P.down > 0 && !was[i]) res.downs++; was[i] = P.down > 0; });
  }
  res.won = !alive() && a.m.log.falls === falls; res.stuck = t >= limit; res.long = t - (res.contact ?? 0); E.forEach((x, i) => { res.shots += x.m.fired - base[i][0]; res.landed += x.m.landed - base[i][1]; }); res.left = ids ? a.e.foes.filter(f => ids.includes(f.id) && !(f.dead > 0)).map(f => f.id) : []; return res;
}
/* what the seeds say together, and what of it is out of bounds */
export function judge(rs, bounds = {}) {
  const B = { ...BOUNDS, ...bounds }, n = rs.length, share = f => rs.filter(f).length / n, long = rs.map(r => r.long).sort((a, b) => a - b), won = rs.filter(r => r.won).map(r => r.long).sort((a, b) => a - b), mid = won[won.length >> 1] ?? long[n >> 1];
  const s = { runs: n, wins: share(r => r.won), long: mid, from: long[0], to: long[n - 1], first: share(r => r.hit !== null && (r.kill === null || r.hit <= r.kill)), hard: share(r => r.downs > 0 || r.low <= WHOLE * (1 - B.lost)), hits: rs.reduce((q, r) => q + r.landed, 0) / Math.max(1, rs.reduce((q, r) => q + r.shots, 0)), stuck: rs.filter(r => r.stuck).length }, out = [];
  if (s.wins > B.wins[1]) out.push('too easy: wins'); if (s.wins < B.wins[0]) out.push('too hard: wins'); if (mid < B.long[0]) out.push('too short'); if (mid > B.long[1]) out.push('too long'); if (s.first < B.first) out.push('too easy: they are down before they hit'); if (s.hard < B.hard) out.push('too easy: hurts nobody'); if (s.stuck) out.push(`${s.stuck} did not end`); return { ...s, out };
}
const pc = v => `${Math.round(v * 100)} %`;
export const line = (name, s) => `${name.padEnd(14)} wins ${pc(s.wins).padStart(5)}  ${s.long.toFixed(0).padStart(4)} s (${s.from.toFixed(0)} to ${s.to.toFixed(0)})  they hit first ${pc(s.first).padStart(5)}  hard ${pc(s.hard).padStart(5)}  shots that hit ${pc(s.hits)}  ${s.out.length ? s.out.join('; ') : 'good'}`;
if (process.argv[1]?.endsWith('bench.mjs')) {
  const [, , level, ...rest] = process.argv, num = (k, or) => +(rest.find(q => q.startsWith(`${k}=`))?.split('=')[1] ?? or), { LEVEL, FIGHTS } = await import(`./fights/${level}.mjs`), names = rest.filter(q => !q.includes('=') && q !== 'v');
  for (const q of FIGHTS.filter(f => !names.length || names.includes(f.name))) { const rs = []; for (let s = num('from', 1), k = 0; k < num('seeds', 20); k++) { const r = fight(LEVEL, { ...q, aim: num('aim', q.aim ?? 1) }, s + k); rs.push(r); if (rest.includes('v')) console.log(JSON.stringify(r, (_, v) => typeof v === 'number' ? Math.round(v * 10) / 10 : v)); } console.log(line(q.name, judge(rs, q.bounds))); }
}
