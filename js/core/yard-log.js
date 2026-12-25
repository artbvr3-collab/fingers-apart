/* What two players share in the Freight Yard: the record of every level (level-log.js) and what is switched and moved only there (notes/yard.md).
     lines: the ones that are on, the oldest first; slots: where each container stands; move: the one that is under way { box, from, to }; goal: 'held' on the
     ground under the crane | 'up' lifted, the boss comes | 'free' it can be opened | 'taken'; cut: the power is torn out; wreck: how the walking crane lies there */
import { makeLog, whole, of } from './level-log.js';
import { PAPERS } from './yard-papers.js';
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

const GOAL = ['held', 'up', 'free', 'taken'];

export const { freshLog, apply, at, cleanLog, cleanOp, ends } = makeLog({
  steps: STEPS, ends: l => l.goal === 'taken', bolts: Object.keys(Y.bolts), papers: PAPERS.length, flags: ['depot', 'control'],
  fresh: () => ({ lines: ['flood', 'vent'], used: false, hook: false, slots: { ...Y.loads }, move: null, moves: 0, goal: 'held', cut: false, wreck: null }),
  does: {
    line: (l, { line }) => l.cut ? null : ({ used: true, lines: on(l, line) ? l.lines.filter(q => q !== line) : [...l.lines, line].slice(-MOST) }),
    chest: (l, { id }) => l.chests.includes(id) ? null : { chests: [...l.chests, id], hook: l.hook || id === HOOKS },
    move: (l, { box, to }) => on(l, 'crane') && l.goal !== 'taken' && loose(l, box) && free(l, box, to) ? { move: { box, from: l.slots[box], to } } : null,
    land: l => l.move ? { slots: { ...l.slots, [l.move.box]: l.move.to }, move: null, moves: l.moves + 1 } : null,
    back: l => l.move ? { move: null } : null,
    lift: l => l.goal === 'held' && on(l, 'crane') && bare(l) && !l.move ? { goal: 'up' } : null,
    free: (l, { wreck = null }) => l.goal === 'held' || l.goal === 'up' ? { goal: 'free', wreck } : null,
    /* the walking crane tears out the power; only the substation can bring it back */
    cut: l => l.cut ? null : { cut: true, lines: [] },
    mend: l => l.cut ? { cut: false } : null,
    goal: l => l.goal === 'free' ? { goal: 'taken' } : null,
  },
  asks: { line: q => LINES.includes(q.line) && { line: q.line }, move: q => BOXES.includes(q.box) && SLOTS.includes(q.to) && { box: q.box, to: q.to }, lift: () => ({}), mend: () => ({}), goal: () => ({}) },
  at: (l, from) => {
    if (from(1)) l.used = true; if (from(2)) Object.assign(l, { lines: ['vent', 'gates'], depot: true, doors: ['bolt-sidings'] }); if (from(3)) Object.assign(l, { hook: true, chests: [HOOKS], doors: ['bolt-sidings', 'bolt-depot'] });
    if (from(4)) Object.assign(l, { control: true, doors: Object.keys(Y.bolts), lines: ['gates', 'crane'] }); if (from(5)) Object.assign(l, { moves: 1, slots: { a: 'mid', b: 's1' } }); if (from(6)) Object.assign(l, { moves: 2, slots: { a: 'mid', b: 'lane' }, call: 2 }); if (from(7)) l.goal = 'up'; if (from(8)) l.goal = 'free'; if (from(9)) l.goal = 'taken';
  },
  clean: q => {
    const { lines, goal, moves, wreck = null, move: m } = q; if (!of(lines, LINES) || lines.length > MOST || !GOAL.includes(goal) || !whole(moves, 0, 1e5) || !BOXES.every(b => SLOTS.includes(q.slots?.[b])) || q.slots.a === q.slots.b || m && !(BOXES.includes(m.box) && SLOTS.includes(m.to) && SLOTS.includes(m.from)) || wreck !== null && !unpackStrider(wreck)) return null;
    return { lines: [...lines], used: !!q.used, hook: !!q.hook, slots: { a: q.slots.a, b: q.slots.b }, move: m ? { box: m.box, from: m.from, to: m.to } : null, moves, goal, cut: !!q.cut, wreck: wreck && [...wreck] };
  },
});
