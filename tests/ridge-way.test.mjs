/* node --test tests/ridge-way.test.mjs   the arrow after a hint: whoever goes only where it points, and opens by hand what is offered on the way, gets there from the start of every step (owner: do not read this before you have played it) */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { Ridge } from '../js/modes/ridge.js'; import { STEPS } from '../js/core/ridge-log.js'; import { alone, still, DT } from './yard-two.mjs';
const NONE = [8, 9];   // the last fight shows no way
test('the arrow leads there, from the start of every step', () => {
  const bad = [];
  for (const i of STEPS.keys()) {
    const { e, m, run } = alone({ place: 'ridge', Level: Ridge }); m.deed('foes', 'off'); if (i) m.deed('step', String(i)); run(1); m.askHint(); run(.1); if (!m.way) { if (!NONE.includes(i) && i !== 1) bad.push(`${i}: no arrow`); continue; }   // at step 1 one stands beside it
    let held = false, t = 0; for (; t < 60 && m.way?.to && m.way.far > 2.5; t += DT) { m.sought.till = m.t + 5; const P = e.player.p, w = m.way, by = /gate|bolt/i.test(m.target?.say?.() || ''); e.face(Math.atan2(w.x - P.x, P.z - w.z)); e.player.hp = 100; run(1e-9, by ? { ...still, held: { reload: true }, pressed: held ? [] : ['reload'] } : { ...still, ly: -1 }); held = by; }
    if (m.way?.far > 2.5) bad.push(`${i}: ${m.way.name}, still ${m.way.far.toFixed(0)} m from ${e.player.p.x.toFixed(1)} ${(-e.player.p.z).toFixed(1)} ${e.player.p.y.toFixed(1)}`);
  } assert.deepEqual(bad, []);
});
