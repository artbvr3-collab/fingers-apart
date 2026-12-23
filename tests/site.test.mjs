/* node --test items/gamepad-trainer/tests/site.test.mjs   the factory: can everything be reached and left, who climbs
   where, what the camera does, the light, whole runs. About half a minute. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Site } from '../js/modes/site.js';
import { Foe } from '../js/core/foe.js';
import { Floors } from '../js/core/nav.js';
import { site, close, zoneAt, WAYS, UP, BASE } from '../js/core/site.js';
import { FACTORY } from '../js/core/factory.js';
import { ambient, bake, grid, rank } from '../js/core/site-light.js';
import { cast, clear, setLevel, support } from '../js/core/world.js';
import { rng } from '../js/core/util.js';
import { Bot } from './bot.mjs';

const factory = rand => site(FACTORY, rand), { optional: OPTIONAL, shelves: SHELVES, start: START, yard: YARD, zones: ZONES } = FACTORY;
const idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }, inside = (l, x, y, z, r = 0) => l.solid.find(b => !b.thin && !b.step && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && y > b.y0 && y < b.y1), at = p => `${p.x.toFixed(1)} ${(-p.z).toFixed(1)} ${(p.y || 0).toFixed(1)}`;
/* the nodes that can be reached from a node, drops included */
const flood = (n, from) => { const seen = new Uint8Array(n.n), q = [from]; seen[from] = 1; for (let i = 0; i < q.length; i++) for (let s = 0; s < 4; s++) for (const k of [n.walk[q[i] * 4 + s], n.drop[q[i] * 4 + s]]) if (k >= 0 && !seen[k] && !n.blocked[k]) { seen[k] = 1; q.push(k); } return { seen, q }; };
const opened = l => { for (const g of l.gates) if (!['start', 'exit'].includes(g.id)) { g.open = true; g.k = 1; } l.gates.find(g => g.id === 'start').k = 1; close(l); return l; };

test('every hiding place, thing, door and checkpoint can be reached and left, whatever is shut and wherever loose cover stands', () => {
  for (let seed = 0; seed < 24; seed++) {
    const l = seed ? factory(rng(seed)) : factory(); l.gates.find(g => g.id === 'start').k = 1; close(l); setLevel(l); const n = new Floors(l), s0 = n.cell(START.x, START.z), { seen, q } = flood(n, s0), home = n.field(START.x, START.z, 0);
    assert.deepEqual(q.filter(k => home[k] < 0).slice(0, 5).map(k => at({ x: n.X[k], y: n.Y[k], z: n.Z[k] })), [], `${seed}: no way back from here`);
    const good = (what, p, free = true) => { const c = n.cell(p.x, p.z, p.y); assert.ok(c >= 0 && seen[c] && home[c] >= 0, `${seed} ${what} ${at(p)}: no way`); assert.ok(Math.hypot(n.X[c] - p.x, n.Z[c] - p.z) < .5 && Math.abs(n.Y[c] - p.y) < .3, `${seed} ${what} ${at(p)}: nobody stands here`); const b = free && inside(l, p.x, p.y + .5, p.z, .3); assert.ok(!b, `${seed} ${what} ${at(p)}: in a ${b?.kind}`); };
    for (const z of l.zones) { good('middle', z.at); for (const s of z.spots) { good(z.id, s); good(z.id, s.out); assert.equal(zoneAt(l.zones, s), z.id, at(s)); } } for (const c of l.checkpoints) good('checkpoint', c);
    for (const [x, v, y] of SHELVES) if (y !== 2.4) good('thing', { x, y, z: -v });
  } setLevel(null);
});
test('the four shut gates change from run to run and leave every area enough ways in', () => {
  const met = new Set(), sets = new Set(); for (let seed = 0; seed < 200; seed++) {
    const l = factory(rng(seed)), shut = l.gates.filter(g => !g.open && !['start', 'exit'].includes(g.id)); assert.equal(shut.length, 4); shut.forEach(g => met.add(g.id)); sets.add(shut.map(g => g.id).sort().join());
    for (const z of ZONES) { const ways = l.holes.filter(h => (h.from === z.id || h.to === z.id) && !shut.some(g => g.id === h.id)).length; assert.ok(ways >= (z.id === 'tunnels' ? 0 : 2), `${seed} ${z.id}: ${ways}`); }
  } assert.equal(met.size, OPTIONAL.length); assert.ok(sets.size > 100); assert.ok(WAYS >= 3);
});
test('things on top of machines: one gets up by jumping, and down again', () => {
  const l = opened(factory()); setLevel(l); for (const [x, v, y] of SHELVES.filter(s => s[2] === 2.4)) assert.ok(Math.abs(support(x, -v, y + .1, 0) - y) < .3, `${x} ${v}`);
  /* nothing high can be a trap: from any box top the floor beside it is free */
  const n = new Floors(l), home = n.field(START.x, START.z, 0); for (let k = 0; k < n.n; k++) if (home[k] < 0 && n.Y[k] < UP + 2 && n.X[k] > -21.7 && n.X[k] < 21.7 && n.Z[k] < -.4 && n.Z[k] > -45.8) { const { q } = flood(n, k); assert.ok(q.length > 400 || n.Y[k] > 2.6, `stuck on ${at({ x: n.X[k], y: n.Y[k], z: n.Z[k] })}`); } setLevel(null);
});
test('enemies climb: a pusher comes to the player on another level by the stairs', () => {
  for (const [from, to] of [[{ x: 0, y: 0, z: -16.2 }, { x: -9.8, y: UP, z: -23 }], [{ x: 0, y: 0, z: -30 }, { x: -3.5, y: BASE, z: -20 }], [{ x: -14, y: 0, z: -21.6 }, { x: -14, y: UP, z: -12 }], [{ x: 15, y: 0, z: -10 }, { x: 16.4, y: UP, z: -32 }], [{ x: 8.4, y: 0, z: -41.5 }, { x: 3, y: UP, z: -36 }], [{ x: -9.8, y: UP, z: -23 }, { x: 14, y: BASE, z: -25.8 }], [{ x: 13.9, y: BASE, z: -25.7 }, { x: 0, y: UP, z: -32.8 }]]) {
    const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(3), level: 3 }); opened(m.level); m.nav.gates(); m.t = 1; e.player.p = { ...to }; e.player.v = { x: 0, y: 0, z: 0 }; const f = new Foe('pusher', { ...from, zone: 'hall', out: from, low: false }, rng(5), to, 0); f.zone = m.level.zones[4]; f.from = {}; f.spots = []; e.foes = [f]; e.player.hp = 1e9; let near = Infinity;
    for (let i = 0; i < 60 * 40 && near > 1; i++) { if (i % 30 === 0) f.hear(e.player.p, true); e.player.hp = 1e9; e.frame(1 / 60, idle); const { p } = e.player; if (Math.abs(f.p.y - p.y) < 1 && (f.vis || Math.hypot(f.p.x - p.x, f.p.z - p.z) < 4)) near = 0; } assert.ok(near <= 1, `from ${at(from)} to ${at(to)}: got to ${at(f.p)}`);
  }
});
test('the player walks up and down every stairway, and the camera goes along without a jump', () => {
  const l = opened(factory()); for (const r of l.ramps) for (const up of [true, false]) {
    const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(1), level: 0 }); m.act = m.progress = () => {}; opened(m.level); m.nav.gates(); e.foes = []; m.t = 1; const d = Math.sign(r.b - r.a) * (up ? 1 : -1), s = (up ? r.a : r.b) - d * .5, c = r.along === 'x' ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2; e.player.p = r.along === 'x' ? { x: s, y: up ? r.y0 : r.y1, z: c } : { x: c, y: up ? r.y0 : r.y1, z: s }; e.player.v = { x: 0, y: 0, z: 0 }; e.face(r.along === 'x' ? d * Math.PI / 2 : d < 0 ? 0 : Math.PI);
    let was = null; const go = { ...idle, ly: -1 }, want = up ? r.y1 : r.y0; for (let i = 0; i < 400 && Math.abs(e.player.p.y - want) > .06 || i < 30; i++) { e.frame(1 / 60, go); const k = e.cam, { p } = e.player; assert.ok(!inside(m.level, k.x, k.y, k.z), `the camera is in a ${inside(m.level, k.x, k.y, k.z)?.kind} at ${at(k)}`); if (was && i > 20) assert.ok(Math.hypot(k.x - was.x, k.y - was.y, k.z - was.z) < .3, `a jump at ${at(p)}`); was = { ...k }; }
    assert.ok(Math.abs(e.player.p.y - want) < .4, `${up ? 'up' : 'down'} from ${s.toFixed(1)}: ended at ${at(e.player.p)}`);
  }
});
test('the start and a new beginning after a fall are out of sight, on a level one can stand on', () => {
  for (let seed = 0; seed < 12; seed++) {
    const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(seed), level: 5 }), eye = f => ({ x: f.p.x, y: f.p.y + 1.5, z: f.p.z }); m.t = 1; assert.ok(!e.foes.some(f => clear(eye(f), { x: START.x, y: 1.1, z: START.z })));
    for (const z of m.level.zones) { const c = m.checkpoint({ ...z.at }); assert.ok(Math.abs(support(c.x, c.z, c.y + .1, .2) - c.y) < .1, at(c)); assert.ok(!e.foes.some(f => clear(eye(f), { x: c.x, y: c.y + 1.1, z: c.z })), `${seed} ${z.id}: seen at ${at(c)}`); assert.ok(m.walk(z.at, c) < 60, `${seed} ${z.id}: ${m.walk(z.at, c)} m away`); }
  }
});
test('after a fall clear areas stay clear, the fallen stay down in the others, and guns are full', () => {
  const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(4), level: 3 }), dock = m.level.zones[0], hall = m.level.zones.find(z => z.id === 'hall'); m.t = 1; for (const f of e.foes) if (f.zone === dock) { f.down = 1; f.dead = .01; f.from.gone = true; } m.progress(1 / 240); assert.ok(dock.clear); assert.equal(m.cleared, 1); assert.ok(m.level.gates.filter(g => g.from === 'dock' || g.to === 'dock').every(g => g.open));
  hall.cast[0].gone = true; const far = m.level.zones.find(z => z.id === 'foundry'); far.cast[0].gone = true; e.player.p = { x: 0, y: 0, z: -16 }; m.killer = e.foes.find(f => f.zone === hall); m.again(); assert.ok(!e.foes.some(f => f.zone === dock)); assert.equal(e.foes.filter(f => f.zone === hall).length, hall.cast.length, 'the area of the fall is full again'); assert.equal(e.foes.filter(f => f.zone === far).length, far.cast.length - 1); assert.equal(e.player.hp, 100);
});
test('the first, rough bounced light', () => {   // the rest of the light, and whether everybody can be seen in it: light.test.mjs
  const l = opened(factory()), g = grid(l); setLevel(l); for (const _ of bake(l, g)); assert.ok(g.sheets.every(s => s.every(Number.isFinite)));
  for (const z of l.zones) for (const s of z.spots) { const sum = ambient(g, s.x, s.y + 1, s.z).reduce((a, b) => a + b); assert.ok(sum > 0 && sum < 4, `${z.id} ${at(s)}: ${sum}`); }
  /* the ten lamps that shine from a place give nearly all the light that can be seen there */
  for (const z of l.zones) { const r = rank(l, { x: z.at.x, y: z.at.y + 1.8, z: z.at.z }, cast, clear); assert.ok(r.length, z.id); assert.ok(r.slice(0, 10).reduce((a, q) => a + q[1], 0) > .8, `${z.id}: ${r.length} lamps`); } setLevel(null);
});
for (const [seed, level] of [[2, 3], [7, 3], [5, 0], [9, 7]]) test(`a whole run ends (${seed}, difficulty ${level}); nobody falls out of the world, the camera stays out of the walls`, () => {
  const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(seed), level }), bot = new Bot({ skill: .8 }), start = m.level.zones.map(z => z.spots.map(s => s.y)); let climbed = 0; assert.ok(start.length);
  for (let i = 0; !m.over && i < 60 * 720; i++) {
    e.frame(1 / 60, bot.input(e, 1 / 60)); e.events.length = 0; const c = e.cam, { p } = e.player; if (i % 7) continue; const b = inside(m.level, c.x, c.y, c.z); assert.ok(!b, `the camera is in a ${b?.kind} at ${at(c)}, the player at ${at(p)}`);
    for (const q of [p, ...e.foes.map(f => f.p)]) assert.ok(q.y > BASE - .1 && q.y < UP + 4 && q.x > -22 && q.x < 22 && q.z < 4.4 && q.z > -50.6, at(q)); for (const f of e.foes) if (Math.abs(f.p.y - f.spot.y) > 2) climbed++;
  }
  assert.ok(m.over, JSON.stringify(m.result())); const r = m.result(); assert.equal(r.rooms, 9); assert.equal(r.of, 9); assert.equal(r.place, 'factory'); assert.ok(climbed > 0, 'somebody changed the level'); assert.ok(e.player.p.z < YARD.z + 2);
});
