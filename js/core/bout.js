/* The record of a contest for two on a map of its own (notes/bouts.md): what both share and how it changes. The page of the host changes it (apply) and sends it
   whole; the guest asks with the same words. The higher number counts, so whoever was away gets everything at once. No DOM, no network, no clock: times
   are kept by modes/bout.js. What comes from the other machine goes through cleanBout and cleanOp.
     phase: 'ready' both are put in their places | 'fight' | 'rest' a duel is decided, or about to be | 'over' the match is; no: which duel; game: which match
     host, guest: points; won: whose duel it was, null while a second fall may still make it a draw; why: 'fell', 'late', 'open', 'stop'; fell: who fell in it
     front: how many parts the front line is away from the middle, towards the guest; carry, streak, was: the trophies on each, falls in a row, what they had before the last fall
     lift: { no, at, here }: how often it came, which landing, is it there; attack: who brings the drill; drill: the cell it works at, or null */
import { rng } from './util.js';

export const KINDS = ['front', 'lift', 'drill'], WHO = ['host', 'guest'], other = who => who === 'host' ? 'guest' : 'host';
export const READY = 3, REST = 3, OVER = 8, GRACE = .5;   // seconds before a duel, after it, after a match; both falling within so much of each other is a draw
export const FAR = 3, LATE = 9, SEEK = 40;                // front line: parts from the middle to the end of the ship; duels after which each counts for two; seconds until an arrow leads both together
export const BANK = 15, WORTH = 3, LIFT = { away: 16, stay: 14, hold: 1.2 }, LANDINGS = 3, TRAVEL = 3;   // last lift: points to win, the most a trophy is worth; seconds between two lifts, seconds it stays, seconds to load it; TRAVEL: seconds its car is on the way in sight
export const ROUNDS = 5, DRILL = { limit: 75, set: 2.5, work: 35, stop: 3.5 }, CELLS = ['a', 'b'];   // the drill: rounds to win; seconds to bring it, to set it up, until the cell is open, to stop it

const both = v => ({ host: v, guest: v });
export const freshBout = (kind, seed) => ({ kind, seed, n: 0, game: 1, no: 1, phase: 'ready', host: 0, guest: 0, won: null, why: null, fell: [], front: 0, carry: both(0), streak: both(0), was: null, lift: { no: 1, at: 0, here: false }, attack: 'host', drill: null });
/* the next landing: never the same twice; the first one is the middle, which is as far for both */
export const landing = (seed, no, at) => (at + 1 + Math.floor(rng(seed * 31 + no)() * (LANDINGS - 1))) % LANDINGS;
export const worth = streak => Math.min(WORTH, streak);
export const champion = l => l.kind === 'front' ? l.front >= FAR ? 'host' : l.front <= -FAR ? 'guest' : null : WHO.find(w => l[w] >= (l.kind === 'lift' ? BANK : ROUNDS)) || null;
const decide = (l, won, why) => {
  if (won === 'draw') return { phase: 'rest', won, why }; const step = (won === 'host' ? 1 : -1) * (l.no > LATE ? 2 : 1);
  return { phase: 'rest', won, why, [won]: l[won] + 1, ...l.kind === 'front' ? { front: Math.max(-FAR, Math.min(FAR, l.front + step)) } : {} };
};
const fight = l => l.phase === 'fight', drills = l => l.kind === 'drill' && fight(l);
/* one change: what is different, or null when it cannot be */
const DO = {
  go: l => l.phase === 'ready' ? { phase: 'fight' } : null,
  /* `both`: the other one fell a moment ago as well */
  fell: (l, { who, both: twice }) => {
    if (l.kind !== 'lift') return fight(l) ? { phase: 'rest', fell: [who] } : l.phase === 'rest' && l.won === null && !l.fell.includes(who) ? { fell: [...l.fell, who] } : null;
    if (!fight(l)) return null; const by = other(who); if (twice && l.was) return { carry: { host: l.was.guest + 1, guest: l.was.host + 1 }, streak: both(0), was: null };   // each gets what the other one had
    const streak = { ...l.streak, [who]: 0, [by]: l.streak[by] + 1 }; return { carry: { ...l.carry, [who]: 0, [by]: l.carry[by] + l.carry[who] + worth(streak[by]) }, streak, was: l.carry };
  },
  settle: l => l.phase === 'rest' && l.won === null && l.fell.length ? decide(l, l.fell.length > 1 ? 'draw' : other(l.fell[0]), 'fell') : null,
  next: l => l.phase !== 'rest' || l.won === null ? null : champion(l) ? { phase: 'over' } : { phase: 'ready', no: l.no + 1, attack: l.won === 'draw' ? l.attack : other(l.attack), won: null, why: null, fell: [], drill: null },
  /* somebody was away: the duel begins anew */
  again: l => l.phase === 'over' || champion(l) || l.phase === 'rest' && l.won !== null ? null : { phase: 'ready', won: null, why: null, fell: [], drill: null },
  anew: l => l.phase === 'over' ? { ...freshBout(l.kind, l.seed), n: l.n, game: l.game + 1, attack: l.game % 2 ? 'guest' : 'host' } : null,
  lift: l => l.kind !== 'lift' || !fight(l) ? null : { lift: l.lift.here ? { no: l.lift.no + 1, at: landing(l.seed, l.lift.no, l.lift.at), here: false } : { ...l.lift, here: true } },
  bank: (l, { who }) => { if (l.kind !== 'lift' || !fight(l) || !l.lift.here || !l.carry[who]) return null; const sum = l[who] + l.carry[who]; return { [who]: sum, carry: { ...l.carry, [who]: 0 }, streak: { ...l.streak, [who]: 0 }, was: null, ...sum >= BANK ? { phase: 'over' } : {} }; },
  set: (l, { who, at }) => drills(l) && !l.drill && who === l.attack && CELLS.includes(at) ? { drill: at } : null,
  stop: (l, { who }) => drills(l) && l.drill && who !== l.attack ? decide(l, who, 'stop') : null,
  late: l => drills(l) && !l.drill ? decide(l, other(l.attack), 'late') : null,
  open: l => drills(l) && l.drill ? decide(l, l.attack, 'open') : null,
};
export function apply(l, op) { const q = Object.hasOwn(DO, op?.do) ? DO[op.do](l, op) : null; return q && { ...l, ...q, n: l.n + 1 }; }

const whole = (v, least, most) => Number.isInteger(v) && v >= least && v <= most, pairOf = (q, most) => whole(q?.host, 0, most) && whole(q?.guest, 0, most) ? { host: q.host, guest: q.guest } : null;
/* a record from the other machine, or null if it is none */
export function cleanBout(q) {
  if (!q || !KINDS.includes(q.kind) || !whole(q.seed, 1, 1e9) || !whole(q.n, 0, 1e9) || !whole(q.game, 1, 1e6) || !whole(q.no, 1, 1e6) || !['ready', 'fight', 'rest', 'over'].includes(q.phase) || !whole(q.front, -FAR, FAR) || !WHO.includes(q.attack)) return null;
  const points = pairOf(q, 1e6), carry = pairOf(q.carry, 1e6), streak = pairOf(q.streak, 1e6), { lift, fell } = q; if (!points || !carry || !streak || !lift || !whole(lift.no, 1, 1e6) || !whole(lift.at, 0, LANDINGS - 1) || typeof lift.here !== 'boolean') return null;
  if (!Array.isArray(fell) || fell.length > 2 || !fell.every(w => WHO.includes(w)) || !(q.won === null || q.won === 'draw' || WHO.includes(q.won)) || !(q.drill === null || CELLS.includes(q.drill)) || !(q.why === null || ['fell', 'late', 'open', 'stop'].includes(q.why))) return null;
  return { kind: q.kind, seed: q.seed, n: q.n, game: q.game, no: q.no, phase: q.phase, ...points, won: q.won, why: q.why, fell: [...fell], front: q.front, carry, streak, was: q.was ? pairOf(q.was, 1e6) : null, lift: { no: lift.no, at: lift.at, here: lift.here }, attack: q.attack, drill: q.drill };
}
/* what a guest may ask for, always in their own name */
export const cleanOp = q => ['fell', 'bank', 'stop'].includes(q?.do) ? { do: q.do, who: 'guest' } : q?.do === 'set' && CELLS.includes(q.at) ? { do: 'set', who: 'guest', at: q.at } : null;
