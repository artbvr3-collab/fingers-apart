/* node --test items/gamepad-trainer/tests/squad.test.mjs   what the enemies of a site do together (js/core/squad.js) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Site } from '../js/modes/site.js';
import { Foe } from '../js/core/foe.js';
import { Crew, within } from '../js/core/squad.js';
import { site, zoneAt } from '../js/core/site.js';
import { SITES } from '../js/core/sites.js';
import { Floors } from '../js/core/nav.js';
import { clear, setLevel } from '../js/core/world.js';
import { rng, wrap } from '../js/core/util.js';
import { Bot } from './bot.mjs';

const idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }, DEG = Math.PI / 180;
/* a run with nobody in it, all gates open, the player somewhere: who stands where comes from the test */
function stage(place, at, seed = 1, level = 7) {
  const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(seed), level, place }); for (const g of m.level.gates) if (g.id !== 'exit') g.open = true; m.t = 1; m.progress = () => {}; e.foes = []; move(e, at); for (let i = 0; i < 40; i++) go(e);
  return { e, m, zone: id => m.level.zones.find(z => z.id === id) };
}
const move = (e, [x, v, y = 0]) => { e.player.p = { x, y, z: -v }; e.player.v = { x: 0, y: 0, z: 0 }; }, go = e => { e.player.hp = 100; e.player.shield = 70; e.frame(1 / 60, idle); e.events.length = 0; };
const put = (s, zone, kind, spot, seed = 5) => { const f = new Foe(kind, spot, rng(seed), { ...s.e.player.p }, 0); f.zone = zone; f.from = {}; f.spots = zone.spots; s.e.foes.push(f); return f; };
const bearing = (p, f) => Math.atan2(f.p.x - p.x, p.z - f.p.z);

test('who is what: teams only where there are two, rats, and the same seed gives the same people', () => {
  const seen = { team: 0, rat: 0, lone: 0 }, cast = seed => { const m = new Site(new Engine(defaultSettings()), { rand: rng(seed), level: 5, place: 'factory' }); return m.level.zones.map(z => { if (z.team) { seen.team++; assert.ok(z.cast.length > 1); assert.ok(!z.cast.some(c => c.kind === 'rat')); } else for (const c of z.cast) seen[c.kind === 'rat' ? 'rat' : 'lone']++; assert.ok(z.cast.filter(c => c.kind === 'rat').length < 2); return z.cast.map(c => c.kind + c.spot.x); }).join(); };
  for (let i = 0; i < 20; i++) assert.equal(cast(i), cast(i)); assert.ok(Math.min(...Object.values(seen)) > 15, JSON.stringify(seen));
});

for (const { id } of SITES) test(`${id}: never a crowd: at most one enemy of the building has business outside the own area, in whole runs`, () => {
  let helps = 0, rounds = 0; for (const seed of [21, 22]) {
    const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(seed), level: 6, place: id }), bot = new Bot({ skill: .8 }); let far = 0, all = 0;
    for (let i = 0; !m.over && !m.final && i < 60 * 600; i++) {
      e.frame(1 / 60, bot.input(e, 1 / 60)); e.events.length = 0; const own = e.foes.filter(f => !f.down && !f.hunt && f !== m.crew.out?.f); all++;
      for (const f of own) { assert.equal(f.spot.zone, f.zone.id, `${f.kind} of ${f.zone.id}, ${f.task?.why}`); if (f.task?.at) assert.ok(within(f.zone, f.task.at, 4), `${f.task.why} of ${f.zone.id}`); } if (own.some(f => !within(f.zone, f.p, 6))) far++;
    }
    assert.ok(far / all < .03, `${far} of ${all}: ways through other areas are short and rare`); helps += m.crew.count.help; rounds += m.crew.count.flank;
  } assert.ok(helps > 0 && rounds > 4, `${helps} came to help, ${rounds} went round`);
});

/* areas of both maps, and a place in them where the player stands */
const FIGHTS = { factory: [['hall', [3.6, 16.2]], ['packing', [15.6, 19]], ['foundry', [6, 37]]], institute: [['clean', [-15.4, 10.6]], ['chamber', [3, 39]], ['deck', [2, 39.4, 6.8]]] };
for (const { id } of SITES) test(`${id}: a team of three gets around the player: two see him from different sides`, () => {
  let good = 0, all = 0; for (const [area, at] of FIGHTS[id]) for (let seed = 1; seed < 5; seed++) {
    const s = stage(id, at, seed, 9), z = s.zone(area), { p } = s.e.player; assert.equal(zoneAt(s.m.level.zones, p), area); z.team = true; const r = rng(seed * 7), start = z.spots.filter(q => q.y === z.y && Math.hypot(q.x - p.x, q.z - p.z) > 6), side = start.sort((a, b) => a.x - b.x || a.z - b.z).slice(0, 5); for (const kind of ['camper', 'runner', 'pusher']) put(s, z, kind, side.splice(Math.floor(r() * side.length), 1)[0], seed);
    s.e.foes[0].hear(p); let wide = 0; for (let i = 0; i < 60 * 20; i++) { go(s.e); const eyes = s.e.foes.filter(f => f.see).map(f => bearing(p, f)); if (eyes.some(a => eyes.some(b => Math.abs(wrap(a - b)) > 50 * DEG))) wide++; } all++; if (wide > 60) good++;
  } assert.ok(good / all >= .75, `${good} of ${all}`);
});

test('nobody knows more than somebody saw or heard: the player is gone, a pusher looks around there and goes home', () => {
  const s = stage('factory', [0, 14]), z = s.zone('hall'); z.team = false; const f = put(s, z, 'pusher', z.spots.find(q => q.x === 9.9)); f.hear(s.e.player.p); const was = { ...s.e.player.p }; move(s.e, [-20.9, 3.9]); let near = Infinity;
  for (let i = 0; i < 60 * 45; i++) { go(s.e); near = Math.min(near, Math.hypot(f.p.x - was.x, f.p.z - was.z)); assert.ok(within(z, f.p), 'stays in its area'); if (f.at) assert.ok(Math.hypot(f.at.x - was.x, f.at.z - was.z) < .1); }
  assert.ok(near < 1.5, `went there: ${near}`); assert.equal(f.alert, false); assert.ok(Math.hypot(f.p.x - f.home.x, f.p.z - f.home.z) < 1, 'home again'); assert.equal(s.m.crew.count.search, 1);
});

test('one neighbour comes to help, only once for an area, not from an area that would be empty then, and goes home when the player is gone', () => {
  const s = stage('factory', [3.6, 16.2], 3, 10), hall = s.zone('hall'), pack = s.zone('packing'), dock = s.zone('dock'); s.m.foe = { ...s.m.foe, help: 1, flank: 0 }; hall.team = pack.team = false;
  const first = put(s, hall, 'camper', hall.spots.find(q => q.x === -10)), a = put(s, pack, 'runner', pack.spots.find(q => q.x === 15.7)), b = put(s, pack, 'pusher', pack.spots.find(q => q.x === 13.7)), alone = put(s, dock, 'pusher', dock.spots[1]); let came = 0;
  for (let i = 0; i < 60 * 25; i++) { if (i % 60 === 0) first.hear(s.e.player.p); go(s.e); const o = s.m.crew.out?.f; if (o) { assert.ok(o === a || o === b); if (within(hall, o.p, 0)) came++; } } assert.equal(s.m.crew.count.help, 1); assert.ok(came > 60, `${came}`); assert.ok(within(dock, alone.p));
  move(s.e, [-20.9, 3.9]); for (let i = 0; i < 60 * 60; i++) go(s.e); assert.equal(s.m.crew.out, null); assert.ok(within(pack, a.p) && within(pack, b.p), 'home again'); assert.equal(s.m.crew.count.help, 1);
});

test('a rat sits still and does not shoot from afar, comes out when the player is near, and changes its place after that', () => {
  const s = stage('factory', [0, 13.4]), z = s.zone('hall'); z.team = false; s.e.face(0); const spot = z.spots.find(q => q.x === 6.8 && q.out.x === 5), f = put(s, z, 'rat', spot); let shots = 0; s.m.shoot = () => { shots++; };
  for (let i = 0; i < 60 * 8; i++) { go(s.e); s.e.face(Math.atan2(f.p.x - s.e.player.p.x, s.e.player.p.z - f.p.z)); } assert.equal(shots, 0); assert.ok(Math.hypot(f.p.x - spot.x, f.p.z - spot.z) < .4, 'in its place');
  move(s.e, [2.6, 28.4]); for (let i = 0; i < 60 * 12; i++) go(s.e); assert.ok(s.m.crew.count.strike > 0); assert.ok(shots > 0); move(s.e, [-20.9, 3.9]); for (let i = 0; i < 60 * 8; i++) go(s.e); if (s.m.crew.count.strike > 1) assert.notEqual(f.spot, spot);
});

for (const plan of SITES) test(`${plan.id}: the way round is less in view of the player than the shortest one, and nearly always there is one`, () => {
  const l = site(plan), n = new Floors(l), c = new Crew(l, n, rng(1)), r = rng(4); setLevel(l); c.foes = []; let ways = 0, some = 0, all = 0, hidden = 0, open = 0;
  const seen = (f, from, at) => { let p = from, k = 0, v = 0; for (let i = 0; i < 200; i++) { const q = n.ahead(f, p.x, p.z, p.y); if (!q) break; k++; if (clear({ ...at, y: at.y + 1.5 }, { x: q.x, y: q.y + 1.1, z: q.z })) v++; p = q; } return v; };
  for (const z of l.zones) for (let i = 0; i < 14; i++) {
    const any = () => z.spots[Math.floor(r() * z.spots.length)], at = i % 2 ? z.at : any().out, a = any(), b = any(), pin = c.post({ p: a, spot: a, at }, at, z.spots); if (!pin) continue; all++; const f = { p: b, spot: b, at, zone: z }, s = c.post(f, at, z.spots, { side: Math.atan2(pin.out.x - at.x, at.z - pin.out.z), least: 36 * DEG, most: 32, walk: true }); if (!s) continue; some++;
    if (Math.hypot(s.out.x - b.x, s.out.z - b.z) < 3) continue; assert.ok(c.go(f, s, at, 'flank')); ways++; hidden += seen(f.task.way, b, at); open += seen(n.field(s.out.x, s.out.z, s.out.y), b, at);
  } setLevel(null); assert.ok(some / all > .6, `${some} of ${all}`); assert.ok(ways > 20 && hidden < open * .88, `steps in view: ${hidden}, straight ${open}`);
});
