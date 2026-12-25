/* The other player: what one sends about oneself, and a figure out of what has come in. The other one is shown a little in the past, so
   that there is nearly always a state before and one after the moment that is drawn; how far back depends on how evenly the packets come.
   Everybody moves only themselves, so nobody's own steps ever wait for the line. No DOM, no network. Everything that comes in is checked:
   it is from another machine. */
import { GUNS } from './combat.js';
import { ITEMS, FRAG, SMOKE } from './heal.js';
import { SNAP } from './rope.js';
import { clamp, lerp, wrap } from './util.js';

export const LATE = { least: .035, most: .25, jitter: 2.5, guess: .1, lost: 1.5, jump: 3 };   // seconds in the past at least and at most; times the unevenness of the line; seconds the last movement goes on without news; seconds until the other one counts as away; metres that are no way but another place
const STATES = ['run', 'roll', 'slide', 'vault', 'climb'], FLAGS = ['grounded', 'running', 'healing', 'bare', 'down', 'torch', 'again', 'over', 'soon'], FAR = 500;
/* the numbers of a packet, in their order: those that flow, angles, clocks that may jump, places that jump (where the hand is during a vault, the edge during a climb, how a rail slopes, where the snap hook holds), whole ones */
const FLOW = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'pitch', 'ads', 'low', 'side', 'dip', 'lean', 'quiet'], TURN = ['yaw', 'body'], CLOCK = ['time', 'long', 'spring', 'kick', 'reload', 'swap', 'drawing', 'cool', 'nadeT', 'arm', 'go', 'tossT', 'blowT', 'high', 'fall', 'near', 'far', 'rise', 'hookT', 'lineT', 'fly'], SPOT = ['hx', 'hy', 'hz', 'tilt', 'ax', 'ay', 'az'], WHOLE = ['hook', 'state', 'weapon', 'other', 'shots', 'left', 'flags', 'nade', 'toss', 'blow', 'hand', 'guard', 'life'];
const NAMES = ['t', 'echo', 'held', ...FLOW, ...TURN, ...CLOCK, ...SPOT, ...WHOLE], round = v => Math.round(v * 1e4) / 1e4;

/* P as a list of numbers. `still`: the game stands (a pause), so nobody runs on the spot. echo, held: the clock of the last packet that came
   in and how long ago that was; the other side gets the time there and back out of it */
export function pack(P, t, { torch = false, still = false, echo = 0, held = 0, life = 0 } = {}) {
  const v = still ? { x: 0, y: 0, z: 0 } : P.v, n = P.nade, m = P.melee, H = P.hook, L = H?.line, o = P.move || P.soon, flags = { grounded: P.grounded, running: P.running && !still, healing: P.healing, bare: P.bare, down: P.down > 0, torch, again: P.buf.melee > 0, over: o?.over, soon: !P.move && P.soon };
  const q = { t, echo, held, x: P.p.x, y: P.p.y, z: P.p.z, vx: v.x, vy: v.y, vz: v.z, pitch: P.pitch, ads: P.ads, low: P.low, side: P.side, dip: P.dip, lean: P.lean, quiet: Math.min(9, P.quiet), yaw: P.yaw, body: P.body,
    time: Math.min(9, P.time), long: P.state === 'roll' ? P.dir.time : P.move?.time || 0, spring: P.spring, kick: P.kick, reload: P.reload, swap: P.swap, drawing: P.drawing, cool: P.cool, nadeT: n ? Math.min(9, n.t) : 0, arm: n ? Math.min(9, n.arm) : 0, go: n?.go || 0, tossT: P.toss?.t || 0, blowT: m?.t || 0, high: o?.high || 0, fall: o?.fall || 0, near: o?.near || 0, far: o?.far || 0, rise: o?.rise || 0, tilt: o?.tilt || 0, hx: o?.hand.x || 0, hy: o?.hand.y || 0, hz: o?.hand.z || 0,
    hook: H ? L ? L.pulls ? 2 : 1 : 0 : -1, hookT: H ? Math.min(9, H.t) : 0, lineT: L ? Math.min(9, L.t) : 0, fly: L?.fly || 0, ax: L?.to.x || 0, ay: L?.to.y || 0, az: L?.to.z || 0,
    state: STATES.indexOf(P.state), weapon: P.weapon, other: P.other, shots: P.shots, left: P.ammo[P.weapon], flags: FLAGS.reduce((s, f, i) => s | (flags[f] ? 1 << i : 0), 0), nade: n ? n.i : -1, toss: P.toss ? P.toss.i : -1, blow: m ? m.n : -1, hand: m ? m.e : o ? o.e : 0, guard: Math.ceil(P.shield || 0), life };
  return NAMES.map(k => round(q[k]));
}
/* the packet by its names, or null if it is none */
export function unpack(a) {
  if (!Array.isArray(a) || a.length !== NAMES.length || !a.every(v => Number.isFinite(v) && Math.abs(v) < 1e9)) return null; const q = Object.fromEntries(NAMES.map((k, i) => [k, a[i]])); if (WHOLE.some(k => !Number.isInteger(q[k]))) return null;
  if (Math.max(...['x', 'y', 'z', ...SPOT].map(k => Math.abs(q[k]))) > FAR || !STATES[q.state] || !GUNS[q.weapon] || !GUNS[q.other] || q.hook < -1 || q.hook > 2 || [q.nade, q.toss].some(i => i !== -1 && !ITEMS[i]?.nade)) return null;
  for (const k of ['ads', 'low']) q[k] = clamp(q[k], 0, 1); for (const k of ['side', 'lean']) q[k] = clamp(q[k], -1, 1); for (const k of ['vx', 'vy', 'vz']) q[k] = clamp(q[k], -40, 40); for (const k of CLOCK) q[k] = clamp(q[k], 0, 9); q.pitch = clamp(q.pitch, -1.5, 1.5); q.dip = clamp(q.dip, 0, .3); q.fall = clamp(q.fall, .4, .9); q.tilt = clamp(q.tilt, -1, 1); return q;
}
const point = (a, most) => Array.isArray(a) && a.length === 3 && a.every(v => Number.isFinite(v) && Math.abs(v) < most) ? { x: a[0], y: a[1], z: a[2] } : null;
/* the things that happen once: a shot, a reload, a throw; null if it is none of them */
export function deed(q) {
  if (!q || !Number.isFinite(q.t)) return null;
  if (q.k === 'shot') { const to = point(q.to, FAR); return to && Number.isInteger(q.weapon) && GUNS[q.weapon] ? { k: 'shot', t: q.t, to, weapon: q.weapon } : null; }
  if (q.k === 'reload' || q.k === 'hook') return { k: q.k, t: q.t };
  if (q.k === 'toss') { const at = point(q.at, FAR), v = point(q.v, 40); return at && v && (q.i === FRAG || q.i === SMOKE) ? { k: 'toss', t: q.t, i: q.i, at, v } : null; }
  return null;
}

export class Mate {
  arms = GUNS; punch = { x: 0, y: 0 }; p = { x: 0, y: 0, z: 0 }; v = { x: 0, y: 0, z: 0 }; buf = { melee: 0 }; dead = 0; hurt = 9; heat = 0; flash = 0; guard = 0; life = 0;
  constructor(skin = 0) { this.skin = skin; this.reset(); }
  /* a new line, a new clock */
  reset() { this.list = []; this.deeds = []; this.base = null; this.jitter = .01; this.now = null; this.last = null; this.ping = null; this.here = false; }
  get speed() { return Math.hypot(this.v.x, this.v.z); }
  /* seconds behind the newest news */
  get late() { return clamp(LATE.least + this.jitter * LATE.jitter, LATE.least, LATE.most); }
  /* a packet, `now` on the own clock. An old one that was overtaken is of no use any more */
  take(list, now) {
    const q = unpack(list); if (!q || this.list.length && q.t <= this.list.at(-1).t) return false; const off = now - q.t; if (this.base === null || Math.abs(off - this.base) > 5) { this.base = off; this.now = null; this.list = []; }
    /* the quickest packet tells the difference of the clocks; it creeps up, so that a line that has become slower is noticed */
    this.base = Math.min(off, this.base + .0003); this.jitter += (off - this.base - this.jitter) * (off - this.base > this.jitter ? .2 : .02); if (q.echo > 0) { const trip = now - q.echo - q.held; if (trip >= 0 && trip < 5) this.ping = this.ping === null ? trip : lerp(this.ping, trip, .1); }
    this.list.push(q); if (this.list.length > 90) this.list.shift(); this.last = now; this.seen = q.t; return true;
  }
  /* something that happened once; it is shown when the figure gets there */
  hear(q) { const d = deed(q); if (d && this.deeds.length < 60) this.deeds.push(d); return !!d; }
  /* for the next own packet */
  reply(now) { return this.last === null ? {} : { echo: this.seen, held: now - this.last }; }
  away(now) { return this.last === null || now - this.last > LATE.lost; }
  /* on to this moment of the own clock; gives what has happened meanwhile */
  step(dt, now) {
    this.flash = Math.max(0, this.flash - dt / .05); const { list } = this; if (!list.length) return []; const want = now - this.base - this.late;
    /* the clock of the picture runs evenly and is only drawn towards where it should be; it never goes back */
    if (this.now === null || Math.abs(want - this.now) > .4) this.now = want; else this.now += Math.max(0, dt + (want - this.now - dt) * Math.min(1, dt * 4)); while (list.length > 2 && list[1].t <= this.now) list.shift();
    const a = list[0], b = list[1], T = this.now; if (b) this.show(a, b, clamp((T - a.t) / (b.t - a.t), 0, 1), T > b.t ? T - b.t : 0); else this.show(a, a, 0, Math.max(0, T - a.t)); this.here = true;
    const due = this.deeds.filter(d => d.t <= T); if (due.length) { this.deeds = this.deeds.filter(d => d.t > T); if (due.some(d => d.k === 'shot')) this.flash = 1; } return due;
  }
  /* between two packets; over: seconds past the last one, for which the movement goes on */
  show(a, b, k, over) {
    if (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > LATE.jump) { a = b; k = 0; } const near = k > .5 ? b : a, q = {}; for (const n of FLOW) q[n] = lerp(a[n], b[n], k); for (const n of TURN) q[n] = wrap(a[n] + wrap(b[n] - a[n]) * k); for (const n of CLOCK) q[n] = Math.abs(b[n] - a[n]) > .12 ? near[n] : lerp(a[n], b[n], k); for (const n of [...SPOT, ...WHOLE]) q[n] = near[n];
    const on = Math.min(over, LATE.guess), stop = over > LATE.guess, flag = f => !!(q.flags & 1 << FLAGS.indexOf(f)); this.p.x = q.x + q.vx * on; this.p.y = q.y; this.p.z = q.z + q.vz * on; Object.assign(this.v, stop ? { x: 0, y: 0, z: 0 } : { x: q.vx, y: q.vy, z: q.vz });
    for (const n of ['yaw', 'body', 'pitch', 'ads', 'low', 'side', 'dip', 'lean', 'quiet', 'time', 'spring', 'kick', 'reload', 'swap', 'drawing', 'cool', 'weapon', 'other', 'shots']) this[n] = q[n];
    this.zoom = q.ads; this.state = STATES[q.state]; this.dir = { time: q.long || .7 }; this.move = this.state === 'vault' || this.state === 'climb' ? { climb: this.state === 'climb', time: q.long || .7, high: q.high, fall: q.fall, near: q.near, far: q.far, over: flag('over'), rise: q.rise, tilt: q.tilt, e: q.hand < 0 ? -1 : 1, hand: { x: q.hx, y: q.hy, z: q.hz } } : null; this.soon = !this.move && flag('soon') ? { climb: true, high: q.high, near: q.near, over: flag('over'), rise: q.rise, tilt: q.tilt, e: q.hand < 0 ? -1 : 1, hand: { x: q.hx, y: q.hy, z: q.hz } } : null; this.grounded = flag('grounded'); this.running = flag('running') && !stop; this.healing = flag('healing') || null; this.bare = flag('bare'); this.down = +flag('down'); this.torch = flag('torch'); this.buf.melee = +flag('again'); this.ammo = q.left; this.guard = Math.max(0, q.guard); this.life = q.life;
    this.nade = q.nade < 0 ? null : { i: q.nade, t: q.nadeT, arm: q.arm, go: q.go }; this.hook = q.hook < 0 ? null : { t: q.hookT, line: q.hook ? { to: { x: q.ax, y: q.ay, z: q.az }, t: q.lineT, fly: Math.max(.01, Math.min(SNAP.range / SNAP.fly, q.fly)), pulls: q.hook === 2 } : null }; this.toss = q.toss < 0 ? null : { i: q.toss, t: q.tossT }; this.melee = q.blow < 0 ? null : { t: q.blowT, n: q.blow, e: q.hand < 0 ? -1 : 1 };
  }
}
