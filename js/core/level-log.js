/* What two players share in a level they play through together: one numbered record of everything that is opened, switched, beaten and done. The page of the host
   changes it (apply) and sends it whole; the guest asks for a change with the same words. The higher number counts, so whoever was away gets everything at once.
   No DOM, no network; what comes from the other machine goes through cleanLog and cleanOp. Here is what every level has; makeLog() adds what one level has of its own (yard-log.js):
     steps    the way through, for the console and for getting up again: { name, at: [x, v, y] where one begins it, yaw (degrees, 0 north), has(log): has it been reached? }
     fresh    () => fields of its own at the start                 ends   log => may one leave?
     does     { name: (log, op) => what changes, or null }: changes of its own; one of the same name replaces that of every level
     asks     { name: op => what of it is taken over, or false }: which of those the guest may ask for; the rest is the host's alone
     at       (log, from, step): puts into a fresh record what belongs to that step; from(k): has step k begun?
     clean    q => its own fields out of a record from outside, or null when something is wrong with them
     bolts    ids of the doors that somebody opens for good; papers: how many sheets there are; flags: names of what is true from some moment on (`reach`)
   The fields of every level: seed; n: the number; doors: bolted ones that were opened; chests, taken: by id; drops: what somebody has put down or left; gone: who has been beaten, by id;
   papers: the sheets that were read; call, boss: how far a crew that comes later and the boss are, 0 is not yet; step: how far they have come, never back; falls: both were down;
   jumps: leaps to a step; tune: how the enemies are set; done: out */
const DROPS = 60, add = (list, id) => list.includes(id) ? null : [...list, id];
export const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b, id = v => whole(v, 0, 99999), ids = v => Array.isArray(v) && v.length < 400 && v.every(id) && new Set(v).size === v.length, of = (v, all) => Array.isArray(v) && v.length <= all.length && v.every(q => all.includes(q)) && new Set(v).size === v.length;
const thing = d => d && id(d.id) && num(d.x, -200, 200) && num(d.z, -300, 100) && num(d.y, -40, 60) && whole(d.item, 0, 40) && whole(d.n, 1, 999) ? { id: d.id, x: d.x, y: d.y, z: d.z, item: d.item, n: d.n, ...(d.left ? { left: true } : {}), ...(whole(d.of, 0, 1) ? { of: d.of } : {}) } : null;
const tune = t => t && num(t.aim, .1, 5) && num(t.damage, 0, 5) && typeof t.foes === 'boolean' ? { aim: t.aim, damage: t.damage, foes: t.foes } : null;

export function makeLog({ steps: STEPS, fresh = () => ({}), does = {}, asks = {}, at: begun = () => {}, clean = () => ({}), ends = () => false, bolts = [], papers: sheets = 0, flags = [] }) {
  const freshLog = seed => ({ seed, n: 0, doors: [], chests: [], taken: [], drops: [], gone: [], papers: [], call: 0, boss: 0, step: 0, falls: 0, tune: { aim: 1, damage: 1, foes: true }, done: false, jumps: 0, ...Object.fromEntries(flags.map(f => [f, false])), ...fresh() });
  /* one change. Gives the new record, or null when it cannot be: then nothing has happened */
  const DO = {
    bolt: (l, { id }) => { const doors = add(l.doors, id); return doors && { doors }; },
    paper: (l, { id }) => { const papers = add(l.papers, id); return papers && { papers }; },
    chest: (l, { id }) => { const chests = add(l.chests, id); return chests && { chests }; },
    take: (l, { id }) => { const taken = add(l.taken, id); return taken && { taken, drops: l.drops.filter(d => d.id !== id) }; },
    drop: (l, { thing }) => l.drops.some(d => d.id === thing.id) || l.taken.includes(thing.id) ? null : { drops: [...l.drops, thing].slice(-DROPS) },
    left: (l, { id, n }) => l.drops.some(d => d.id === id) ? { drops: l.drops.map(d => d.id === id ? { ...d, n } : d) } : null,
    reach: (l, { what }) => l[what] ? null : { [what]: true },
    gone: (l, { id }) => { const gone = add(l.gone, id); return gone && { gone }; },
    call: (l, { v }) => l.call < v ? { call: v } : null,
    boss: (l, { v }) => l.boss !== v ? { boss: v } : null,
    /* both were down: whoever belongs to `ids` is there again, everything else stays */
    fall: (l, { ids = [] }) => ({ falls: l.falls + 1, gone: l.gone.filter(id => !ids.includes(id)) }),
    tune: (l, { tune }) => ({ tune: { ...l.tune, ...tune } }),
    done: l => ends(l) && !l.done ? { done: true } : null,
    ...does,
  };
  const stepped = l => { let step = l.step; STEPS.forEach((s, i) => { if (i > step && s.has(l)) step = i; }); return step === l.step ? l : { ...l, step }; };
  function apply(log, op) { if (!op || !Object.hasOwn(DO, op.do)) return null; const patch = DO[op.do](log, op); if (!patch) return null; return stepped({ ...log, ...patch, n: log.n + 1 }); }
  /* the record as it is when that step begins, with all that belongs to it */
  function at(step, log) { const l = { ...freshLog(log.seed), papers: log.papers, tune: log.tune, falls: log.falls, jumps: log.jumps, n: log.n + 1 }; begun(l, k => step >= k, step); l.step = step; return l; }

  /* ---- from the other machine ---- */
  function cleanLog(q) {
    if (!q || typeof q !== 'object' || !whole(q.seed, 0, 2e9) || !whole(q.n, 0, 1e7) || !of(q.doors, bolts) || !ids(q.chests) || !ids(q.taken) || !ids(q.gone) || !Array.isArray(q.drops) || q.drops.length > DROPS || !whole(q.call, 0, 9) || !whole(q.boss, 0, 9) || !whole(q.step, 0, STEPS.length - 1) || !whole(q.falls, 0, 1e5) || !whole(q.jumps, 0, 1e5)) return null;
    const { seed, n, doors, chests, taken, gone, call, boss, step, falls, jumps, papers = [] } = q, drops = q.drops.map(thing), t = tune(q.tune); if (!t || drops.includes(null) || !ids(papers) || papers.some(p => p >= sheets)) return null; const own = clean(q); if (!own) return null;
    return { ...freshLog(seed), n, doors: [...doors], chests: [...chests], taken: [...taken], drops, gone: [...gone], papers: [...papers], call, boss, step, falls, jumps, tune: t, done: !!q.done, ...Object.fromEntries(flags.map(f => [f, !!q[f]])), ...own };
  }
  /* what the guest may ask for; the rest is the host's alone */
  const ASK = {
    paper: q => whole(q.id, 0, sheets - 1) && { id: q.id }, bolt: q => bolts.includes(q.id) && { id: q.id }, chest: q => id(q.id) && { id: q.id }, take: q => id(q.id) && { id: q.id }, left: q => id(q.id) && whole(q.n, 1, 999) && { id: q.id, n: q.n }, drop: q => { const t = thing(q.thing); return t && { thing: t }; },
    reach: q => flags.includes(q.what) && { what: q.what }, done: () => ({}), tune: q => { if (!q.tune || typeof q.tune !== 'object') return null; const t = tune({ aim: 1, damage: 1, foes: true, ...q.tune }); return t && { tune: Object.fromEntries(Object.keys(q.tune).filter(k => k in t).map(k => [k, t[k]])) }; }, ...asks,
  };
  function cleanOp(q) { if (!q || typeof q !== 'object' || !Object.hasOwn(ASK, q.do)) return null; const op = ASK[q.do](q); return op ? { do: q.do, ...op } : null; }
  return { STEPS, freshLog, apply, at, cleanLog, cleanOp, ends };
}
