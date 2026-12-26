/* What two players share in Hallam Ridge: the record of every level (level-log.js) and what is turned, melted and opened only there (notes/sealed/T-564.md, 2; owner: do not read on).
     m: { mirror: number of its position }; melted: solders, for good; port: the shield before the glass is open; cut: vats that have come down; roof: somebody has been up there;
     goal: 'held' in the crucible | 'free' its keeper is beaten | 'open' the light has opened it | 'taken'; boss: 0, then its phase 1 to 3; in the second it carries the last mirror
   Seconds (how long a mirror still turns, a gate still stands open) are not in here: they are in Works.state, which the host sends with its pictures */
import { makeLog, whole, of } from './level-log.js';
import { RIDGE_WORKS as W, TOP } from './ridge.js';

export const PAPERS = 10, MIRRORS = Object.fromEntries(W.mirrors.map(q => [q.id, q])), SOLDERS = W.receivers.filter(r => r.kind === 'solder').map(r => r.id), BOLTS = Object.keys(W.bolts), LAST = 'm7', GOAL = ['held', 'free', 'open', 'taken'];
const way = (id, name) => MIRRORS[id].names.indexOf(name);
export const points = (l, id) => MIRRORS[id].names[l.m[id]];
/* the way through: name, where one begins it (x, v, y), and by what it is told that it has been reached */
export const STEPS = [
  { name: 'Start', at: [0, 3, 0], has: () => true },
  { name: 'Mirror', at: [-36.6, 22.6, 0], has: l => l.m.m1 !== MIRRORS.m1.start },
  { name: 'Roof', at: [-31, 14, TOP], has: l => l.roof },
  { name: 'Bridge', at: [-20.8, 25.4, TOP], has: l => l.melted.includes('s1') },
  { name: 'Port', at: [21, 28.6, 0], has: l => l.port },
  { name: 'Cellar', at: [32, 14.8, 0], has: l => l.melted.includes('s2') },
  { name: 'Cut', at: [7.7, 16.5, 0], has: l => l.doors.includes('bolt-yard') },
  { name: 'Salt Works', at: [9.6, 35.4, 0], has: l => l.salt && points(l, 'm5') === 'north' },
  { name: 'Great door', at: [1.4, 48.4, 0], has: l => l.melted.includes('s3') },
  { name: 'Keeper', at: [2, 49.2, 0], has: l => l.boss > 0 },
  { name: 'Beaten', at: [2, 57, 0], has: l => l.goal !== 'held' },
  { name: 'Taken', at: [0, 73, 0], has: l => l.goal === 'taken' },
];
/* may this mirror be turned to there? */
export const turns = (l, id, to) => Object.hasOwn(MIRRORS, id) && whole(to, 0, MIRRORS[id].names.length - 1) && l.m[id] !== to && !(id === LAST && l.boss >= 2 && l.goal === 'held');
/* what the works (ridge-works.js) are to be like by this record: the lasting part of their state */
export const lasting = l => ({ m: { ...l.m }, melted: [...l.melted], port: l.port, doors: [...l.doors] });

const next = (from, to) => l => l.goal === from ? { goal: to } : null, add = (l, k, v) => l[k].includes(v) ? null : { [k]: [...l[k], v] };
export const { freshLog, apply, at, cleanLog, cleanOp, ends } = makeLog({
  steps: STEPS, ends: l => l.goal === 'taken', bolts: BOLTS, papers: PAPERS, flags: ['roof', 'salt'],
  fresh: () => ({ m: Object.fromEntries(W.mirrors.map(q => [q.id, q.start])), melted: [], port: false, cut: [], goal: 'held' }),
  does: {
    mirror: (l, { id, to }) => turns(l, id, to) ? { m: { ...l.m, [id]: to } } : null,
    melt: (l, { id }) => SOLDERS.includes(id) ? add(l, 'melted', id) : null,
    shield: l => l.port ? null : { port: true },
    cut: (l, { i }) => whole(i, 0, W.keeper.vats.length - 1) ? add(l, 'cut', i) : null,
    /* both were down in the hall: its keeper is whole again, and so is what hangs there */
    whole: l => l.goal === 'held' && (l.boss || l.cut.length) ? { boss: 0, cut: [] } : null,
    free: next('held', 'free'), open: next('free', 'open'), goal: next('open', 'taken'),
  },
  asks: { mirror: q => typeof q.id === 'string' && Object.hasOwn(MIRRORS, q.id) && whole(q.to, 0, MIRRORS[q.id].names.length - 1) && { id: q.id, to: q.to }, shield: () => ({}), goal: () => ({}) },
  at: (l, from) => {
    const turn = o => Object.entries(o).forEach(([id, name]) => { l.m[id] = way(id, name); });
    if (from(1)) turn({ m1: 'north' }); if (from(2)) { turn({ m1: 'south' }); l.roof = true; } if (from(3)) { turn({ m1: 'east', m2: 'up', m3: 'east' }); l.melted = ['s1']; l.doors = ['bolt-roof']; } if (from(4)) { turn({ m2: 'east' }); l.port = true; }
    if (from(5)) { turn({ m4: 'south' }); l.melted = ['s1', 's2']; } if (from(6)) l.doors = ['bolt-roof', 'bolt-yard']; if (from(7)) { turn({ m5: 'north' }); l.salt = true; } if (from(8)) { turn({ m6: 'north' }); l.melted = ['s1', 's2', 's3']; } if (from(9)) l.boss = 1; if (from(10)) Object.assign(l, { boss: 3, goal: 'free' }); if (from(11)) { turn({ m7: 'up' }); l.goal = 'taken'; }
  },
  clean: q => {
    const { m, melted, cut, goal } = q; if (!m || typeof m !== 'object' || !W.mirrors.every(p => whole(m[p.id], 0, p.names.length - 1)) || !of(melted, SOLDERS) || !of(cut, W.keeper.vats.map((_, i) => i)) || !GOAL.includes(goal) || q.boss > 3) return null;
    return { m: Object.fromEntries(W.mirrors.map(p => [p.id, m[p.id]])), melted: [...melted], port: !!q.port, cut: [...cut], goal };
  },
});
