/* node --test tests/yard-states.test.mjs   every state the Freight Yard can be in (what is switched, opened, moved, where somebody stands, with or without a hook), out of its real map and its real
   record (core/yard-log.js): from each of them the end can be reached by one alone, so two can never lock each other in; and there is no way round the locks.
   The map is cut into pieces that hang together while every gate is shut and gas lies everywhere; what opens joins pieces.
     strict: only what everybody can walk, down from edges, and up with the hook in the open; for "there is always a way"
     loose: climbs as high as nobody can, over containers too; for "there is no way round" */
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { site, close } from '../js/core/site.js'; import { Floors, CELL } from '../js/core/nav.js'; import { FREIGHT as PLAN, FREIGHT_YARD as Y, TOP, HOOKS, LINES } from '../js/core/freight.js'; import { setLevel, clear as seen } from '../js/core/world.js'; import { freshLog, apply, on, holder, SLOTS, BOXES } from '../js/core/yard-log.js';
const CLIMB = 3.65, HOOKED = 20;
/* a look goes through glass, a body and the hook do not */
const cuts = (b, o, q) => { let a = 0, z = 1; for (const c of ['x', 'y', 'z']) { const d = q[c] - o[c], lo = b[c + '0'] - .02 - o[c], hi = b[c + '1'] + .02 - o[c]; if (Math.abs(d) < 1e-9) { if (lo > 0 || hi < 0) return false; continue; } a = Math.max(a, Math.min(lo / d, hi / d)); z = Math.min(z, Math.max(lo / d, hi / d)); if (a > z) return false; } return true; };
function pieces() {
  const l = site(PLAN); for (const g of l.gates) g.k = 1; close(l); setLevel(l); const glass = l.solid.filter(b => b.kind === 'glass'), clear = (o, q) => seen(o, q) && !glass.some(b => cuts(b, o, q)), n = new Floors(l), bars = l.gates.map(g => g.id), marks = Array.from({ length: n.n }, () => ''), put = (c, id) => { marks[c] += `|${id}`; };
  n.under.forEach((cells, i) => { for (const c of cells) put(c, bars[i]); }); for (let c = 0; c < n.n; c++) if (n.Y[c] < 1.5 && Y.gas.some(([a, b, x, d]) => n.X[c] > a && n.X[c] < x && -n.Z[c] > b && -n.Z[c] < d) && n.Y[c] < -.5) put(c, 'gas');
  const of = new Int32Array(n.n).fill(-1), need = [], cells = []; const twoWay = (a, b) => { for (let s = 0; s < 4; s++) if (n.walk[b * 4 + s] === a) return true; return false; };
  for (let c = 0; c < n.n; c++) if (of[c] < 0) { const id = need.length, q = [c]; of[c] = id; need.push(marks[c].split('|').filter(Boolean)); for (let i = 0; i < q.length; i++) for (let s = 0; s < 4; s++) { const k = n.walk[q[i] * 4 + s]; if (k >= 0 && of[k] < 0 && marks[k] === marks[c] && twoWay(q[i], k)) { of[k] = id; q.push(k); } } cells.push(q); }
  const down = need.map(() => new Set()), climb = need.map(() => new Set()), hook = need.map(() => new Set()), join = (to, a, b) => { if (of[a] !== of[b]) to[of[a]].add(of[b]); };
  for (let c = 0; c < n.n; c++) for (let s = 0; s < 4; s++) for (const k of [n.walk[c * 4 + s], n.drop[c * 4 + s]]) if (k >= 0) join(down, c, k);
  /* columns, to look up and sideways */
  const col = new Map(), key = (x, z) => Math.round(x / CELL) * 4096 + Math.round(-z / CELL); for (let c = 0; c < n.n; c++) { const k = key(n.X[c], n.Z[c]); if (!col.has(k)) col.set(k, []); col.get(k).push(c); }
  for (let c = 0; c < n.n; c++) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const k of col.get(key(n.X[c] + i * CELL, n.Z[c] + j * CELL)) || []) if (of[k] !== of[c] && !climb[of[c]].has(of[k]) && !down[of[c]].has(of[k])) { const up = n.Y[k] - n.Y[c]; if (up > .3 && up < CLIMB) { const y = n.Y[k] + .9; if (clear({ x: n.X[c], y, z: n.Z[c] }, { x: n.X[k], y, z: n.Z[k] }) && clear({ x: n.X[c], y: n.Y[c] + .9, z: n.Z[c] }, { x: n.X[c], y, z: n.Z[c] })) climb[of[c]].add(of[k]); } }
  /* the hook, with every gate shut: what it could do through an open one, feet can do as well */
  for (const g of l.gates) g.k = g.id.startsWith('slot') ? 1 : 0; close(l); const sample = []; cells.forEach((q, id) => { if (q.length < 6) return; for (let i = 0; i < q.length; i += Math.max(1, Math.min(9, q.length >> 3))) sample.push(q[i]); });
  const grid = new Map(), big = (x, z) => Math.floor(x / 10) * 512 + Math.floor(-z / 10); for (const c of sample) { const k = big(n.X[c], n.Z[c]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c); }
  for (const c of sample) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const k of grid.get(big(n.X[c] + i * 10, n.Z[c] - j * 10)) || []) if (of[k] !== of[c] && !hook[of[c]].has(of[k])) { const d = Math.hypot(n.X[k] - n.X[c], n.Y[k] - n.Y[c] - 1.6, n.Z[k] - n.Z[c]); if (d < HOOKED && clear({ x: n.X[c], y: n.Y[c] + 1.6, z: n.Z[c] }, { x: n.X[k], y: n.Y[k] + .25, z: n.Z[k] })) { hook[of[c]].add(of[k]); } }
  const at = (x, v, y = 0) => of[n.cell(x, -v, y)]; return { l, need, down, climb, hook, at, n, cells };
}
const M = pieces(), { at } = M;
const OPEN = (log, id, loose) => id === 'gas' ? on(log, 'vent') : id.startsWith('slot-') ? loose || !holder(log, id.slice(5)) : id === 'start' ? false : on(log, 'gates') && Y.gates.gates.includes(id) || log.doors.includes(id) || id === 'exit' && log.goal === 'taken' || id === 'call' && log.call === 1;
const walls = new Map(), BARS = [...new Set(M.need.flat())];
function reach(log, from, hook, loose) {
  const open = BARS.filter(b => OPEN(log, b, loose)), name = `${open}/${from}/${hook}/${loose}`; let got = walls.get(name); if (got) return got; const ok = M.need.map(q => q.every(b => open.includes(b))), seen = new Uint8Array(ok.length), q = [from]; seen[from] = 1;
  for (let i = 0; i < q.length; i++) for (const ways of [M.down[q[i]], loose ? M.climb[q[i]] : [], hook ? M.hook[q[i]] : []]) for (const k of ways) if (!seen[k] && ok[k]) { seen[k] = 1; q.push(k); } walls.set(name, seen); return seen;
}
/* where something can be done */
const lever = i => { const { x, v, y, way } = Y.levers[i]; return at(x, v + (way === 180 ? -.8 : .8), y); }, chest = M.l.chests[HOOKS], BOLT = Object.entries(Y.bolts).map(([id, from]) => { const g = M.l.gates.find(q => q.id === id), z = M.l.zones.find(q => q.id === from), sides = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => ({ x: g.x + a, z: g.z + b })).filter(p => { const [x0, v0, x1, v1] = PLAN.zones.find(q => q.id === from).rect; return p.x > x0 && p.x < x1 && -p.z > v0 && -p.z < v1; }); return { id, at: at(sides[0].x, -sides[0].z, z.at.y || 0) }; });
const SPOT = { sub: LINES.map((_, i) => Y.levers.findIndex(q => q.line === LINES[i] && q.y < 1)).map(lever), up: LINES.map((_, i) => Y.levers.findIndex(q => q.line === LINES[i] && q.y > 1)).map(lever), desk: at(Y.desk.x, Y.desk.v + 1.1, TOP), yard: at(10, 30), exit: at(6.6, 1.6), chest: M.n.cell(chest.x, chest.z, 0), pull: at(Y.pull.x + .9, Y.pull.v) }; SPOT.chest = (() => { let best = -1, far = 9; for (let c = 0; c < M.n.n; c++) { const d = Math.hypot(M.n.X[c] - chest.x, M.n.Z[c] - chest.z); if (d < far && Math.abs(M.n.Y[c]) < .3) { far = d; best = c; } } return at(M.n.X[best], -M.n.Z[best]); })();
/* places somebody may be standing at when the other one switches something */
const PLACES = [...M.l.zones.map(z => ({ id: z.id, at: at(z.at.x, -z.at.z, z.at.y || 0) })), ...[[-36, 40], [40, 60], [-21, 40], [21, 40], [0, 10], [-36, 90], [35, 95]].map(([x, v]) => ({ id: `roof ${x} ${v}`, at: at(x, v, TOP) })), { id: 'pit', at: at(35.2, 74, -3.4) }, { id: 'tunnel west', at: at(-24, 80.8, -3.4) }, { id: 'tunnel east', at: at(18, 52.2, -3.4) }, { id: 'tunnel south', at: at(6, 62.6, -3.4) }, { id: 'yard', at: SPOT.yard }, { id: 'store', at: SPOT.chest }];
const small = l => `${l.lines}/${[...l.doors].sort()}/${l.slots.a}${l.slots.b}/${l.goal}${l.boss}${+l.cut}${+l.done}`;
/* everything one can do from there: [new record, where he is then, has he a hook, what it was] */
function moves(log, p, h, loose) {
  const seen = reach(log, p, h, loose), out = [], go = (spot, op, what, hook = h) => { if (!seen[spot]) return; const l = op ? apply(log, op) : log; if (l) out.push([l, spot, hook, what]); };
  LINES.forEach((line, i) => { if (log.cut) { if (seen[SPOT.sub[i]]) out.push([apply(apply(log, { do: 'mend' }), { do: 'line', line }), SPOT.sub[i], h, `mend, ${line}`]); return; } go(SPOT.sub[i], { do: 'line', line }, line); go(SPOT.up[i], { do: 'line', line }, `${line} above`); });
  for (const b of BOLT) if (!log.doors.includes(b.id)) go(b.at, { do: 'bolt', id: b.id }, b.id); if (!h) go(SPOT.chest, null, 'hook', true);
  if (log.goal === 'held') { for (const box of BOXES) for (const to of SLOTS) if (seen[SPOT.desk]) { const l = apply(log, { do: 'move', box, to }); if (l) out.push([apply(l, { do: 'land' }), SPOT.desk, h, `${box} to ${to}`]); } go(SPOT.desk, { do: 'lift' }, 'lift'); }
  if (log.goal === 'up') { if (log.boss === 0) out.push([apply(log, { do: 'boss', v: 1 }), p, h, 'boss']); else if (log.boss < 3) { if (on(log, 'crane')) for (const s of [SPOT.desk, SPOT.pull]) if (seen[s]) { let l = apply(log, { do: 'boss', v: log.boss + 1 }); if (log.boss === 1) l = apply(l, { do: 'cut' }) || l; out.push([l, s, h, 'ballast']); } } else go(SPOT.yard, { do: 'free' }, 'beaten'); }
  if (log.goal === 'free') go(SPOT.yard, { do: 'goal' }, 'taken'); if (log.goal === 'taken' && !log.done) go(SPOT.exit, { do: 'done' }, 'out'); return out;
}
/* all states from here on; skip: what nobody does */
function explore(log, p, h, loose, skip = () => false) {
  const name = (l, p, h) => `${small(l)}/${p}/${+h}`, all = new Map(), q = [[log, p, h]]; all.set(name(log, p, h), { log, p, h, by: null, from: null }); for (let i = 0; i < q.length; i++) for (const [l, a, k, what] of moves(...q[i], loose)) { if (skip(what, l)) continue; const n = name(l, a, k); if (!all.has(n)) { all.set(n, { log: l, p: a, h: k, by: what, from: name(...q[i]) }); q.push([l, a, k]); } } return all;
}
const way = (all, s) => { const out = []; for (; s?.by; s = all.get(s.from)) out.unshift(s.by); return out; }, start = at(0, 3), DAY = freshLog(1);
test('the map is cut into pieces as the plan means it', () => { for (const [k, v] of Object.entries(SPOT)) for (const c of [v].flat()) assert.ok(c >= 0, `${k} is nowhere`); for (const q of PLACES) assert.ok(q.at >= 0, `${q.id} is nowhere`); for (const b of BOLT) assert.ok(b.at >= 0); assert.ok(M.need.length < 3000, `${M.need.length} pieces`); });
test('from the start to the end, on foot and with the hook out of the chest', t => { const all = explore(DAY, start, false, false), end = [...all.values()].find(s => s.log.done); assert.ok(end, `it ends at ${[...all.values()].at(-1).by}`); const steps = way(all, end); t.diagnostic(`${all.size} states; the shortest way: ${steps.join(', ')}`); assert.ok(steps.includes('hook') && steps.includes('lift')); });
function dead(skip = () => false) {
  const logs = new Map(); for (const h of [false, true]) for (const s of explore(DAY, start, h, false).values()) logs.set(small(s.log), s.log); const name = (l, p, h) => `${small(l)}/${p}/${+h}`, all = new Map(), back = new Map(), q = []; for (const l of logs.values()) for (const h of [false, true]) for (const { id, at: p } of PLACES) if (!all.has(name(l, p, h))) { all.set(name(l, p, h), { l, id }); q.push([l, p, h]); }
  const asked = q.length, good = [], fine = new Set(); for (let i = 0; i < q.length; i++) { const from = name(...q[i]); if (q[i][0].done) { fine.add(from); good.push(from); continue; } for (const [l, a, k, what] of moves(...q[i], false)) { if (skip(what)) continue; const n = name(l, a, k); if (!all.has(n)) { all.set(n, { l, id: `piece ${a}` }); q.push([l, a, k]); } if (!back.has(n)) back.set(n, []); back.get(n).push(from); } } for (let i = 0; i < good.length; i++) for (const n of back.get(good[i]) || []) if (!fine.has(n)) { fine.add(n); good.push(n); }
  return { bad: [...all].filter(([n]) => !fine.has(n)).map(([n, { id }]) => `${id}: ${n}`), logs: logs.size, asked };
}
test('no dead end: in every record that can come about, from every place, with and without a hook, one alone gets to the end', t => { const { bad, logs, asked } = dead(); t.diagnostic(`${logs} records, ${asked} states`); assert.deepEqual(bad.slice(0, 12), [], `${bad.length} dead ends`); });
test('it would be seen: were the bolt of the depot rusted, somebody would be locked in there', () => { const { bad } = dead(what => what === 'bolt-depot'); assert.ok(bad.length > 100 && bad.every(q => /depot|store|pit|piece/.test(q)), bad.slice(0, 3).join()); });
test('no way round: whatever one climbs, without a hook nobody gets to the crane; without the line of the gates nobody gets to the hook; the exit stays shut', t => {
  const none = explore(DAY, start, false, true, what => what === 'hook'); for (const s of none.values()) assert.ok(!['lift'].includes(s.by) && s.log.slots.a === 's2' && !reach(s.log, s.p, false, true)[SPOT.desk], `the desk without a hook: ${way(none, s)}`);
  const shut = explore(DAY, start, false, true, (what, l) => on(l, 'gates')); for (const s of shut.values()) assert.ok(!s.h, `the hook without the gates: ${way(shut, s)}`);
  const given = explore(DAY, start, true, true); for (const s of given.values()) if (s.log.done) { const steps = way(given, s); t.diagnostic(`with a hook from the start: ${steps.join(', ')}`); for (const q of ['crane', 'lift', 'ballast', 'beaten', 'taken']) assert.ok(steps.some(w => w.includes(q)), `without ${q}: ${steps}`); break; }
  const unlit = explore(DAY, start, true, true, (what, l) => on(l, 'crane')); for (const s of unlit.values()) assert.equal(s.log.slots.a, 's2'); setLevel(null);
});
