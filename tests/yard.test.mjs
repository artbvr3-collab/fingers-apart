/* node --test tests/yard.test.mjs   the Freight Yard (notes/yard.md) without a browser: the map, the way through it, noclip */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Yard } from '../js/modes/yard.js';
import { Floors } from '../js/core/nav.js';
import { site, close, zoneAt } from '../js/core/site.js';
import { FREIGHT as PLAN, TOP } from '../js/core/freight.js';
import { SITES, ARENAS, RANGES } from '../js/core/sites.js';
import { survey } from '../js/core/site-trace.js';
import { setLevel, support } from '../js/core/world.js';
import { HOOK } from '../js/core/heal.js';
import { command } from '../js/core/commands.js';
import { Walker } from './walker.mjs';

const idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }, at = p => `${p.x.toFixed(1)} ${(-p.z).toFixed(1)} ${(p.y || 0).toFixed(1)}`, inside = (l, x, y, z, r = 0) => l.solid.find(b => !b.thin && !b.step && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && y > b.y0 && y < b.y1);
/* from these nodes on, over stairs and down from edges; up to the roofs leads only the hook, so there somebody is put by hand */
const flood = (n, from) => { const seen = new Uint8Array(n.n), q = [...from]; for (const c of from) seen[c] = 1; for (let i = 0; i < q.length; i++) for (let s = 0; s < 4; s++) for (const k of [n.walk[q[i] * 4 + s], n.drop[q[i] * 4 + s]]) if (k >= 0 && !seen[k] && !n.blocked[k]) { seen[k] = 1; q.push(k); } return { seen, q }; };
const run = (e, dt, s, input = idle) => { for (let i = 0; i < Math.round(s / dt); i++) e.frame(dt, typeof input === 'function' ? input() : input); };

test('with everything open every hiding place, thing, crate and checkpoint can be reached and left', () => {
  const l = site(PLAN); for (const g of l.gates) if (!g.moving) g.k = 1; close(l); setLevel(l); const n = new Floors(l), roof = [n.cell(0, -10, TOP), n.cell(-36, -40, TOP), n.cell(40, -60, TOP), n.cell(-21, -40, TOP), n.cell(21, -40, TOP)], { seen, q } = flood(n, [n.cell(PLAN.start.x, PLAN.start.z), ...roof]), home = n.field(PLAN.start.x, PLAN.start.z, 0), bad = [];
  assert.deepEqual(q.filter(k => home[k] < 0).slice(0, 5).map(k => at({ x: n.X[k], y: n.Y[k], z: n.Z[k] })), [], 'no way back from here');
  const good = (what, p, far = .5) => { const c = n.cell(p.x, p.z, p.y); if (!(c >= 0 && seen[c] && home[c] >= 0)) bad.push(`${what} ${at(p)}: no way`); else if (Math.hypot(n.X[c] - p.x, n.Z[c] - p.z) > far || Math.abs(n.Y[c] - p.y) > .3) bad.push(`${what} ${at(p)}: nobody stands here`); const b = inside(l, p.x, p.y + .5, p.z, .3); if (b && far <= .5) bad.push(`${what} ${at(p)}: in a ${b.kind}`); };
  for (const z of l.zones) { good('middle', z.at); for (const s of z.spots) { good(z.id, s); good(z.id, s.out); if (zoneAt(l.zones, s) !== z.id) bad.push(`${z.id} ${at(s)}: in ${zoneAt(l.zones, s)}`); } } for (const c of l.checkpoints) good('checkpoint', c); for (const [x, v, y] of PLAN.shelves) good('thing', { x, y, z: -v }); for (const c of l.chests) good('crate', c, 1.3);
  for (const { x, v, y } of PLAN.yardWorks.levers) good('lever', { x, y, z: -v }, 1.2); assert.deepEqual(bad, []); setLevel(null);
});
test('under the open sky nothing between a jump and the roofs can be stood on, so only the hook leads up there', () => {
  const l = site(PLAN), bad = l.solid.filter(b => !b.thin && b.kind !== 'glass' && b.y1 > 3.2 && b.y1 < TOP - .01 && b.z1 < 0 && b.z0 > -99 && l.sky((b.x0 + b.x1) / 2, b.y1 + .1, (b.z0 + b.z1) / 2)).map(b => `${b.kind} ${b.y1.toFixed(1)} at ${((b.x0 + b.x1) / 2).toFixed(1)} ${(-(b.z0 + b.z1) / 2).toFixed(1)}`); assert.deepEqual(bad, []);
});
test('the light: no more lamps meet than a corner can take, and the other maps are what they were', () => { const s = survey(site(PLAN)); assert.ok(s.cells.most <= 7, `${s.cells.most} lamps meet`); assert.ok(![...SITES, ...ARENAS, ...RANGES].some(p => p.yardWorks)); });
test('one alone: nobody has a hook, noclip goes through walls and up to a roof, and lets go on something solid', () => {
  const e = new Engine(defaultSettings()), m = new Yard(e, { place: 'freight', seed: 5 }), P = e.player; run(e, 1 / 120, 3.2); assert.equal(m.heal.stock[HOOK], 0); assert.equal(m.deed('noclip'), ''); P.yaw = Math.PI / 2; run(e, 1 / 120, 1.2, { ...idle, ly: -1, held: { sprint: true } }); assert.ok(P.p.x > 14, `through the wall of the gatehouse: ${at(P.p)}`);
  run(e, 1 / 120, 2, { ...idle, held: { jump: true } }); assert.ok(P.p.y > 9); assert.equal(m.deed('noclip'), ''); run(e, 1 / 120, 2.5); assert.ok(Math.abs(P.p.y - support(P.p.x, P.p.z, P.p.y + .1)) < .05, at(P.p)); P.p = { x: 11, y: 3, z: -18 }; m.ghost(true); m.ghost(false); assert.ok(!inside(m.level, P.p.x, P.p.y + .5, P.p.z, .2), 'not inside the wall'); setLevel(null);
});
test('the console works for one player there, and nowhere else', () => {
  const said = []; const api = { room: null, live: true, tries: new Yard(new Engine(defaultSettings()), { place: 'freight', seed: 5 }).tries, deed: (n, i) => { said.push([n, i]); return ''; } }; assert.deepEqual(command('noclip', api), []); assert.deepEqual(command('line crane', api), []); assert.deepEqual(command('foes aim 1.5', api), []); assert.deepEqual(said, [['noclip', ''], ['line', 'crane'], ['foes', 'aim 1.5']]);
  assert.deepEqual(command('map factory', api), ['Only with a friend']); assert.match(command('help', api).join('\n'), /^noclip:/); assert.deepEqual(command('noclip', { ...api, tries: null }), ['Only in a level for two']);
});
test('from the start through every place and out by the exit, on foot', () => {
  const e = new Engine(defaultSettings()), m = new Yard(e, { place: 'freight', seed: 5 }), to = (x, v, y = 0, far = 20) => ({ x, v, y, far }), w = new Walker([to(0, 20), to(-13, 24), to(-36, 34), to(-36, 60), to(-16.5, 63), to(-36, 92), to(-20, 80.8, -3.4), to(1.6, 60, -3.4), to(24, 52.2, -3.4), to(44, 40), to(30, 60), to(40, 82), to(44, 95), to(0, 52), to(-20, 92), to(-9.6, 69), to(-6, 70, TOP), to(0, 30), to(7, 2), to(7, -3.6)]);
  m.leap(9); m.adopt({ ...m.log, slots: { a: 'mid', b: 's1' } }); m.change({ do: 'line', line: 'vent' }); assert.deepEqual(m.log.lines, ['crane', 'vent']); m.change({ do: 'line', line: 'gates' }); m.follow(true); e.player.p = { x: 0, y: 0, z: -3 };
  let t = 0; for (; t < 600 && !m.over && !w.stuck; t += 1 / 60) e.frame(1 / 60, w.input(e, 1 / 60)); assert.equal(w.stuck, null); assert.ok(m.over, `out after ${w.log.join(', ')}`); setLevel(null);
});
