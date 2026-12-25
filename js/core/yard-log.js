/* What two players share in the Freight Yard: one numbered record of everything that is switched, opened, moved and done (notes/yard.md). The page of the
   host changes it (apply) and sends it whole; the guest asks for a change with the same words. The higher number counts, so whoever was away gets
   everything at once. No DOM, no network; what comes from the other machine goes through cleanLog and cleanOp.
     lines: the ones that are on, the oldest first; doors: bolted ones that were opened; slots: where each container stands; move: the one that is under way
     { box, from, to }; goal: 'held' on the ground under the crane | 'up' lifted, the boss comes | 'free' it can be opened | 'taken'; gone: who has been
     beaten, by id; step: how far they have come (STEPS), never back */
import { LAST } from './yard-papers.js';
import { LINES, HOOKS, TOP, FREIGHT_YARD as Y } from './freight.js';
import { unpackStrider } from './strider.js';

export const MOST = 2, BOXES = ['a', 'b'], SLOTS = Y.slots.map(s => s.id), PILE = ['goal', 's1', 's2'];
/* the way through, for the console and for getting up again: name, where one begins it (x, v, y), and by what it is told that it has been reached */
export const STEPS = [
  { name: 'Start', at: [0, 3, 0], has: () => true },
  { name: 'Power', at: [-36, 92, 0], has: l => l.used },
  { name: 'Depot', at: [47.6, 40, 0], has: l => l.depot },
  { name: 'Hook', at: [44, 90, 0], has: l => l.hook },
  { name: 'Control Room', at: [-9.6, 74, TOP], has: l => l.control },
  { name: 'First container', at: [-9.6, 74, TOP], has: l => l.moves > 0 },
  { name: 'Clear', at: [-9.6, 74, TOP], has: l => bare(l) },
  { name: 'Walking crane', at: [0, 8, 0], has: l => l.goal !== 'held' },
  { name: 'Beaten', at: [0, 8, 0], has: l => l.goal === 'free' || l.goal === 'taken' },
  { name: 'Taken', at: [0, 30, 0], has: l => l.goal === 'taken' },
];
/* nothing stands on the goal any more */
export const bare = l => !BOXES.some(b => PILE.includes(l.slots[b])) && !(l.move && PILE.includes(l.move.from));
export const holder = (l, slot) => BOXES.find(b => l.slots[b] === slot) || (slot === 'goal' && l.goal !== 'up' && !l.wreck ? 'goal' : null);
export const on = (l, line) => l.lines.includes(line);
/* may this container be moved, and where to? */
export const loose = (l, box) => !l.move && BOXES.includes(box) && !(l.slots[box] === 's1' && holder(l, 's2'));
export const free = (l, box, to) => SLOTS.includes(to) && !holder(l, to) && l.slots[box] !== to && (to === 'goal' ? l.goal === 'up' : to === 's1' ? l.goal === 'held' : to === 's2' ? l.goal === 'held' && !!holder(l, 's1') && l.slots[box] !== 's1' : true);

export const freshLog = seed => ({ seed, n: 0, lines: ['flood', 'vent'], used: false, depot: false, control: false, hook: false, doors: [], slots: { ...Y.loads }, move: null, moves: 0, chests: [], taken: [], drops: [], gone: [], papers: [], call: 0, goal: 'held', boss: 0, cut: false, wreck: null, step: 0, falls: 0, tune: { aim: 1, damage: 1, foes: true }, done: false, jumps: 0 });
const add = (list, id) => list.includes(id) ? null : [...list, id], DROPS = 60;

/* one change. Gives the new record, or null when it cannot be: then nothing has happened. `boss`: is there one in this version of the level? */
const DO = {
  line: (l, { line }) => l.cut ? null : ({ used: true, lines: on(l, line) ? l.lines.filter(q => q !== line) : [...l.lines, line].slice(-MOST) }),
  bolt: (l, { id }) => { const doors = add(l.doors, id); return doors && { doors }; },
  paper: (l, { id }) => { const papers = add(l.papers, id); return papers && { papers }; },
  chest: (l, { id }) => { const chests = add(l.chests, id); return chests && { chests, hook: l.hook || id === HOOKS }; },
  take: (l, { id }) => { const taken = add(l.taken, id); return taken && { taken, drops: l.drops.filter(d => d.id !== id) }; },
  drop: (l, { thing }) => l.drops.some(d => d.id === thing.id) || l.taken.includes(thing.id) ? null : { drops: [...l.drops, thing].slice(-DROPS) },
  left: (l, { id, n }) => l.drops.some(d => d.id === id) ? { drops: l.drops.map(d => d.id === id ? { ...d, n } : d) } : null,
  reach: (l, { what }) => l[what] ? null : { [what]: true },
  move: (l, { box, to }) => on(l, 'crane') && l.goal !== 'taken' && loose(l, box) && free(l, box, to) ? { move: { box, from: l.slots[box], to } } : null,
  land: l => l.move ? { slots: { ...l.slots, [l.move.box]: l.move.to }, move: null, moves: l.moves + 1 } : null,
  back: l => l.move ? { move: null } : null,
  lift: l => l.goal === 'held' && on(l, 'crane') && bare(l) && !l.move ? { goal: 'up' } : null,
  free: (l, { wreck = null }) => l.goal === 'held' || l.goal === 'up' ? { goal: 'free', wreck } : null,
  /* the walking crane tears out the power; only the substation can bring it back */
  cut: l => l.cut ? null : { cut: true, lines: [] },
  mend: l => l.cut ? { cut: false } : null,
  goal: l => l.goal === 'free' ? { goal: 'taken' } : null,
  gone: (l, { id }) => { const gone = add(l.gone, id); return gone && { gone }; },
  call: (l, { v }) => l.call < v ? { call: v } : null,
  boss: (l, { v }) => l.boss !== v ? { boss: v } : null,
  /* both were down: whoever belongs to `ids` is there again, everything else stays */
  fall: (l, { ids = [] }) => ({ falls: l.falls + 1, gone: l.gone.filter(id => !ids.includes(id)) }),
  tune: (l, { tune }) => ({ tune: { ...l.tune, ...tune } }),
  done: l => l.goal === 'taken' && !l.done ? { done: true } : null,
};
export function apply(log, op) {
  if (!op || !Object.hasOwn(DO, op.do)) return null; const patch = DO[op.do](log, op); if (!patch) return null; return stepped({ ...log, ...patch, n: log.n + 1 });
}
const stepped = l => { let step = l.step; STEPS.forEach((s, i) => { if (i > step && s.has(l)) step = i; }); return step === l.step ? l : { ...l, step }; };
/* the record as it is when that step begins, with all that belongs to it */
export function at(step, log) {
  const l = { ...freshLog(log.seed), papers: log.papers, tune: log.tune, falls: log.falls, jumps: log.jumps, n: log.n + 1 }, from = k => step >= k; if (from(1)) l.used = true; if (from(2)) Object.assign(l, { lines: ['vent', 'gates'], depot: true, doors: ['bolt-sidings'] }); if (from(3)) Object.assign(l, { hook: true, chests: [HOOKS], doors: ['bolt-sidings', 'bolt-depot'] });
  if (from(4)) Object.assign(l, { control: true, doors: Object.keys(Y.bolts), lines: ['gates', 'crane'] }); if (from(5)) Object.assign(l, { moves: 1, slots: { a: 'mid', b: 's1' } }); if (from(6)) Object.assign(l, { moves: 2, slots: { a: 'mid', b: 'lane' }, call: 2 }); if (from(7)) l.goal = 'up'; if (from(8)) l.goal = 'free'; if (from(9)) l.goal = 'taken'; l.step = step; return l;
}

/* ---- from the other machine ---- */
const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b, id = v => whole(v, 0, 99999), ids = v => Array.isArray(v) && v.length < 400 && v.every(id) && new Set(v).size === v.length, of = (v, all) => Array.isArray(v) && v.length <= all.length && v.every(q => all.includes(q)) && new Set(v).size === v.length;
const thing = d => d && id(d.id) && num(d.x, -60, 60) && num(d.z, -110, 10) && num(d.y, -5, 12) && whole(d.item, 0, 40) && whole(d.n, 1, 999) ? { id: d.id, x: d.x, y: d.y, z: d.z, item: d.item, n: d.n, ...(d.left ? { left: true } : {}), ...(whole(d.of, 0, 1) ? { of: d.of } : {}) } : null;
const tune = t => t && num(t.aim, .1, 5) && num(t.damage, 0, 5) && typeof t.foes === 'boolean' ? { aim: t.aim, damage: t.damage, foes: t.foes } : null, GOAL = ['held', 'up', 'free', 'taken'], WHO = ['depot', 'control'];
export function cleanLog(q) {
  if (!q || typeof q !== 'object' || !whole(q.seed, 0, 2e9) || !whole(q.n, 0, 1e7) || !of(q.lines, LINES) || q.lines.length > MOST || !of(q.doors, Object.keys(Y.bolts)) || !ids(q.chests) || !ids(q.taken) || !ids(q.gone) || !Array.isArray(q.drops) || q.drops.length > DROPS || !GOAL.includes(q.goal) || !whole(q.moves, 0, 1e5) || !whole(q.call, 0, 3) || !whole(q.boss, 0, 9) || !whole(q.step, 0, STEPS.length - 1) || !whole(q.falls, 0, 1e5) || !whole(q.jumps, 0, 1e5)) return null;
  const drops = q.drops.map(thing), t = tune(q.tune); if (!t || drops.includes(null) || !BOXES.every(b => SLOTS.includes(q.slots?.[b])) || q.slots.a === q.slots.b) return null; const m = q.move; if (m && !(BOXES.includes(m.box) && SLOTS.includes(m.to) && SLOTS.includes(m.from))) return null;
  const { seed, n, lines, doors, chests, taken, gone, goal, moves, call, boss, step, falls, jumps, wreck = null, papers = [] } = q; if (!ids(papers) || papers.some(p => p > LAST)) return null; if (wreck !== null && !unpackStrider(wreck)) return null; return { ...freshLog(seed), papers: [...papers], n, lines: [...lines], used: !!q.used, depot: !!q.depot, control: !!q.control, hook: !!q.hook, doors: [...doors], slots: { a: q.slots.a, b: q.slots.b }, move: m ? { box: m.box, from: m.from, to: m.to } : null, moves, chests: [...chests], taken: [...taken], drops, gone: [...gone], call, goal, boss, cut: !!q.cut, wreck: wreck && [...wreck], step, falls, jumps, tune: t, done: !!q.done };
}
/* what the guest may ask for; the rest is the host's alone */
const ASK = { paper: q => whole(q.id, 0, LAST) && { id: q.id }, line: q => LINES.includes(q.line) && { line: q.line }, bolt: q => Object.hasOwn(Y.bolts, q.id) && { id: q.id }, chest: q => id(q.id) && { id: q.id }, take: q => id(q.id) && { id: q.id }, left: q => id(q.id) && whole(q.n, 1, 999) && { id: q.id, n: q.n }, drop: q => { const t = thing(q.thing); return t && { thing: t }; },
  reach: q => WHO.includes(q.what) && { what: q.what }, move: q => BOXES.includes(q.box) && SLOTS.includes(q.to) && { box: q.box, to: q.to }, lift: () => ({}), mend: () => ({}), goal: () => ({}), done: () => ({}), tune: q => { const t = tune({ aim: 1, damage: 1, foes: true, ...q.tune }); return t && { tune: Object.fromEntries(Object.keys(q.tune).filter(k => k in t).map(k => [k, t[k]])) }; } };
export function cleanOp(q) { if (!q || typeof q !== 'object' || !Object.hasOwn(ASK, q.do)) return null; const op = ASK[q.do](q); return op ? { do: q.do, ...op } : null; }
