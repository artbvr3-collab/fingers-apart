/* node --test tests/ridge-route.test.mjs   Two players walk the whole of Hallam Ridge in the engine, over a bad line, with everybody there, from the start to the exit (tests/ridge-route.mjs) */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { two, immortal } from './yard-two.mjs'; import { Walker } from './walker.mjs'; import { route } from './ridge-route.mjs'; import { shooter } from './route.mjs'; import { Ridge } from '../js/modes/ridge.js'; import { clear, setLevel } from '../js/core/world.js'; const DT = 1 / 60;
test('two of them get through it, from the start to the exit', () => {
  const { a, b, run } = two({ place: 'ridge', Level: Ridge, late: .05, lost: .05 }), E = [a, b], W = E.map((_, i) => new Walker(route(i))), shoot = E.map(() => shooter(clear)), phases = new Set(); a.m.deed('foes', 'damage 0.2'); let t = 0; const go = i => { const q = E[i]; setLevel(q.e.level); shoot[i](q.e, DT); return W[i].input(q.e, DT); };
  while (t < 1200 && !(a.m.over && b.m.over) && !W[0].stuck && !W[1].stuck) { run(1e-9, go(0), go(1)); t += DT; if (a.m.log.goal === 'held') { phases.add(a.m.log.boss); if (a.m.log.boss) E.forEach(immortal); } }   // they neither dodge nor heal, so in the hall their health is kept up: this is about the way, not about how hard the fight there is
 
  assert.ok(a.m.over && b.m.over, `${W.map(w => `${w.tasks[0]?.title} ${w.stuck || ''}`)} after ${t.toFixed(0)} s`); assert.deepEqual([...phases].sort(), [0, 1, 2, 3]); assert.deepEqual([a.m.log.done, b.m.log.done], [true, true]); assert.ok(a.m.result().kills > 8);
});
