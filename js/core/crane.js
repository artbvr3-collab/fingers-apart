/* The crane over the yard: a beam that runs north and south, a trolley on it, a hook. The page of the host runs it (step), the other one gets pack(). It
   carries a container from one marked place to another as the record asks (yard-log.js: move), lifts the last one, and in the fight with the walking crane it
   holds a block of ballast over one of the pads and lets it fall. Without its line it stands still, with whatever hangs on it.
     at: { x, v, y: the underside of the load, turn: 0 lies east and west, 1 north and south }; job; off: something hangs on the hook; events: what has just happened, for modes/yard.js */
import { FREIGHT_YARD as Y } from './freight.js';
import { clamp } from './util.js';

export const LATE = 1; const TOPMOST = 5.75, RUN = 5.6, HOIST = 2.7, GRIP = .45, FALL = 24, NAMES = [null, 'a', 'b', 'goal', 'load'], DEPOT = { x: 17, v: 63.5 };   // metres under the load when it is all the way up; metres a second along and up; seconds to grip; m/s²; a load that is let go by the lever says so first; where the ballast lies: on the roof of the shed, out of reach
export const CRUSH = { a: 3, b: 1.2, load: 1.7 };   // half the length and width of a container, the radius of the ballast
const spot = id => { const s = Y.slots.find(q => q.id === id); return { x: s.x, v: s.v, y: s.y, turn: s.along === 'v' ? 1 : 0 }; };
const near = (a, b, e = .02) => Math.abs(a - b) < e, go = (a, b, s) => a + clamp(b - a, -s, s);

export class Crane {
  at = { x: 9, v: Y.bridge.v, y: 5.2, turn: 0 }; job = null; off = false; box = null; wait = 0; speed = 0; events = [];
  /* the box as the record has it: from one slot to another */
  carry({ box, from, to }) { this.job = { do: 'carry', box, from: spot(from), to: spot(to), part: 0 }; this.box = null; this.off = false; }
  lift() { this.job = { do: 'lift', box: 'goal', from: spot('goal'), part: 0 }; this.off = false; }
  /* ballast over this pad; there it hangs until drop() */
  hang(i) { if (this.job?.do === 'fall' || !Y.pads[i] || this.held) return false; this.job = { do: 'hang', box: 'load', from: { ...DEPOT, y: TOPMOST - .6, turn: 0 }, to: { ...Y.pads[i], y: TOPMOST, turn: 0 }, pad: i, part: this.off && this.box === 'load' ? 2 : 0 }; return true; }
  get held() { return this.off && this.box === 'load' && !this.job; }
  drop(late = 0) { if (!this.held) return false; this.job = { do: 'fall', wait: late, v: 0 }; if (late) this.events.push({ name: 'warn', at: { ...this.at } }); return true; }
  /* the last container is let down onto the back of the walking crane, that high */
  give(y) { this.job = { do: 'give', y }; }
  clear() { this.job = null; this.off = false; this.box = null; }
  /* one step; live: does the line have power */
  step(h, live) {
    const { at, job } = this; this.speed = 0; if (!job) return; if (job.do === 'fall') { if ((job.wait -= h) > 0) return; job.v += FALL * h; at.y -= job.v * h; if (at.y <= 0) { at.y = 0; this.events.push({ name: 'impact', at: { ...at } }); this.job = null; this.off = false; this.box = null; } return; }
    if (job.do === 'give') { at.y = go(at.y, job.y, HOIST * h); if (near(at.y, job.y)) { this.clear(); this.events.push({ name: 'given' }); } return; }
    if (!live) return; const fast = job.do === 'hang' ? RUN * 1.5 : RUN, move = q => { const x = at.x, v = at.v; at.x = go(at.x, q.x, fast * h); at.v = go(at.v, q.v, fast * h); at.turn = go(at.turn, q.turn, h * .9); this.speed = Math.hypot(at.x - x, at.v - v) / h; return near(at.x, q.x) && near(at.v, q.v) && near(at.turn, q.turn); }, hoist = y => { const was = at.y; at.y = go(at.y, y, HOIST * h); this.speed = Math.max(this.speed, Math.abs(at.y - was) / h); return near(at.y, y); };
    if (job.part === 0) { if (at.y < job.from.y && !hoist(TOPMOST)) return; if (move(job.from)) { job.part = 1; } } else if (job.part === 1) { if (hoist(job.from.y)) { this.wait += h; if (this.wait > GRIP) { this.wait = 0; this.off = true; this.box = job.box; job.part = 2; this.events.push({ name: 'grip', at: { ...at } }); } } }
    else if (job.part === 2) { if (hoist(TOPMOST)) { if (job.do === 'lift') { this.job = null; this.events.push({ name: 'lifted' }); return; } job.part = 3; } } else if (job.part === 3) { if (move(job.to)) { if (job.do === 'hang') { this.job = null; this.events.push({ name: 'hangs' }); return; } job.part = 4; this.events.push({ name: 'lowers', at: { ...at } }); } }
    else if (hoist(job.to.y)) { this.events.push({ name: 'land', box: job.box, at: { ...at } }); this.job = null; this.off = false; this.box = null; }
  }
  /* what modes and pictures read (yard-look.js): { box, at, off, speed } */
  get view() { return { box: this.box || this.job?.box || null, at: { ...this.at, along: this.at.turn > .5 ? 'v' : 'x' }, off: this.off, speed: this.speed, held: this.held }; }
  pack() { const r = v => Math.round(v * 1000) / 1000, { at } = this; return [r(at.x), r(at.v), r(at.y), r(at.turn), NAMES.indexOf(this.box || this.job?.box || null), +this.off, r(this.speed), +this.held]; }
}
/* from the other machine: two pictures and how far between them; null if it is none */
const fine = q => Array.isArray(q) && q.length === 8 && Math.abs(q[0]) < 30 && q[1] > 10 && q[1] < 80 && q[2] > -1 && q[2] < 12 && NAMES[q[4]] !== undefined;
export function craneOf(a, b, k) { if (!fine(b)) return null; if (!fine(a)) a = b; const f = i => a[i] + (b[i] - a[i]) * k, turn = f(3); return { box: NAMES[b[4]], at: { x: f(0), v: f(1), y: f(2), turn, along: turn > .5 ? 'v' : 'x' }, off: !!b[5], speed: b[6], held: !!b[7] }; }
/* is this point under what comes down there? */
export function under(box, at, p, room = .3) { if (box === 'load') return Math.hypot(p.x - at.x, p.z + at.v) < CRUSH.load + room; const n = at.turn > .5, w = n ? CRUSH.b : CRUSH.a, d = n ? CRUSH.a : CRUSH.b; return Math.abs(p.x - at.x) < w + room && Math.abs(p.z + at.v) < d + room; }
