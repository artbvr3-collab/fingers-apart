/* node --test items/gamepad-trainer/tests/places.test.mjs   every building: its rooms, its light, and whole runs of the bot */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Rooms } from '../js/modes/rooms.js';
import { PLACES, PROPS } from '../js/core/plans.js';
import { building, use, Nav, SIZE } from '../js/core/rooms.js';
import { ambient, bake, flicker, grid, LIGHT } from '../js/core/lamps.js';
import { clear, setLevel } from '../js/core/world.js';
import { rng } from '../js/core/util.js';
import { Bot, play } from './bot.mjs';

const inside = (s, x, y, z, pad = 0) => s.some(b => x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad && y < b.y1 && y > b.y0);
for (const { id, own } of PLACES) {
  test(`${id}: every plan can be walked, its hiding places are free, some way leads only under something`, () => {
    const met = new Set(); for (let seed = 0; seed < 40; seed++) {
      const l = building(rng(seed), id), { rooms, doors } = l; let must = 0; assert.equal(l.place, id); setLevel(l);
      for (let i = 1; i <= SIZE.rooms; i++) {
        const r = rooms[i], a = doors[i], b = doors[i + 1]; met.add(r.name); a.k = 1; if (a.window) a.window.k = 1; use(l, i - 1, i); const n = new Nav(l.solid, -r.w, r.w, r.z0, r.z1 + 2), f = n.field(a.x, a.z), at = (x, z) => f[n.cell(x, z)];
        assert.ok(at(b.x, b.z + .8) > 5, `${r.name}: exit`); for (const s of r.spots) for (const q of [s, s.out]) { assert.ok(!inside(l.solid, q.x, .5, q.z, .3), `${r.name} ${q.x} ${q.z}: in a wall`); assert.ok(at(q.x, q.z) > 0, `${r.name} ${q.x} ${q.z}: no way`); }
        for (const x of [-.8, 0, .8]) { assert.ok(clear({ x: a.x + x, y: 1, z: a.z + 1 }, { x: a.x + x, y: 1, z: a.z - 1.15 }), `${r.name}: something behind the entrance`); assert.ok(clear({ x: b.x + x, y: 1, z: b.z + .9 }, { x: b.x + x, y: 1, z: b.z + .2 }), `${r.name}: something before the exit`); }
        const shut = new Nav(l.solid.map(q => ({ ...q, y0: -1 })), -r.w, r.w, r.z0, r.z1 + 2), g = shut.field(a.x, a.z); assert.equal(g[shut.cell(b.x, b.z + .8)] < 0, r.must, r.name); must += r.must;
        for (const s of r.solids) if (PROPS[s.kind] === SIZE.low) assert.equal(s.y1, SIZE.low);
      } assert.ok(must >= 1, `${seed}`);
    } setLevel(null); for (const p of own) assert.ok(met.has(p.name), `${p.name} never comes`);
  });
  test(`${id}: lamps hang in the open, and nobody hides in the dark`, () => {
    for (let seed = 0; seed < 4; seed++) {
      const l = building(rng(seed), id), g = grid(l); for (const r of l.rooms) {
        assert.ok(r.lamps.length); for (const m of r.lamps) { assert.ok(!inside([...r.solids, ...r.front], m.x, m.y - .1, m.z, .2), `${r.name}: a lamp in a wall`); assert.ok(m.y > 2.9 && m.y < r.high); for (let t = 0; t < 20; t += .1) { const k = flicker(m, t); assert.ok(k > 0 && k <= 1.001); } }
        for (const _ of bake(l, g, r.i)); for (const s of r.spots) { const c = ambient(g, s.x, 1, s.z), sum = c[0] + c[1] + c[2]; assert.ok(sum > .3 && sum < 9, `${r.name} ${s.x} ${s.z}: ${sum}`); }
      } assert.ok(g.sheets.every(s => s.every(Number.isFinite)));
    } assert.ok(LIGHT[id]);
  });
  test(`${id}: whole runs end`, () => {
    for (const seed of [2, 7]) { const e = new Engine(defaultSettings()); new Rooms(e, { rand: rng(seed), level: 3, place: id }); const r = play(e, new Bot({ skill: .7 })); assert.equal(r.rooms, SIZE.rooms, JSON.stringify(r)); assert.equal(r.place, id); assert.ok(r.seconds < 400); }
  });
}
