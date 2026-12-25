/* node --test tests/stuck.test.mjs   nobody who wants to go somewhere stands wedged: whole runs in both sites, and the grid their ways come from */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Site } from '../js/modes/site.js';
import { site } from '../js/core/site.js';
import { SITES } from '../js/core/sites.js';
import { Floors } from '../js/core/nav.js';
import { rng } from '../js/core/util.js';
import { Bot } from './bot.mjs';

const TIME = 220, SAME = .5, LEFT = .9, LONG = 3, STEPS = 1.5;   // seconds of a run; metres that count as the same place; metres still to go; seconds; metres somebody has walked meanwhile who steps from side to side under fire: that one is not wedged
const RUNS = { factory: [[103, 3], [107, 6], [109, 0]], institute: [[101, 0], [101, 6], [107, 6], [110, 6], [120, 0]], quay: [[101, 0], [102, 3], [103, 6], [107, 6]], cistern: [[101, 0], [102, 3], [103, 6], [107, 6]] };   // [seed, level]
for (const { id } of SITES) test(`${id}: no enemy that wants to move stands wedged for more than ${LONG} seconds`, () => {
  for (const [seed, level] of RUNS[id]) {
    const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(seed), level, place: id }), bot = new Bot({ skill: .8 }), at = new Map(); let went = 0;
    for (let i = 0; !m.over && i < 60 * TIME; i++) {
      e.frame(1 / 60, bot.input(e, 1 / 60)); e.events.length = 0;
      for (const f of e.foes) { if (f.down) continue; const { x, y, z } = f.p, o = at.get(f); if (!o || !(f.left > LEFT) || Math.hypot(x - o.x, y - o.y, z - o.z) > SAME) { if (o && f.left > LEFT) went++; at.set(f, { x, y, z, i, way: 0, last: { x, z } }); continue; } o.way += Math.hypot(x - o.last.x, z - o.last.z); o.last = { x, z }; if (i - o.i >= 60 * LONG && f.answer?.do === 'dodge' && o.way > STEPS) { at.delete(f); continue; } assert.ok(i - o.i < 60 * LONG, `seed ${seed}, level ${level}, ${(i / 60).toFixed(0)} s: ${f.kind} of ${f.zone.id} (${f.task?.do}/${f.task?.why}) at ${[x, -z, y].map(v => v.toFixed(2))}, ${f.left.toFixed(1)} m to go`); }
    } assert.ok(went > 50, `${went} steps of the way: somebody walks at all`);
  }
});
for (const plan of SITES) test(`${plan.id}: the foot of a stair is one place, not two on top of each other that no way joins`, () => {
  const n = new Floors(site(plan)); for (let c = 0; c < n.w * n.h; c++) for (let u = n.first[c] + 1; u < n.first[c + 1]; u++) assert.ok(n.Y[u] - n.Y[u - 1] > .3, `${n.X[u]}, ${-n.Z[u]}: ${n.Y[u - 1]} and ${n.Y[u]}`);
});
