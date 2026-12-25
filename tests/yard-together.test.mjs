/* node --test tests/yard-together.test.mjs   two pages in the Freight Yard: what both share, also after one of them is loaded again */
import { test as one, before, after } from 'node:test'; import assert from 'node:assert/strict'; import { chrome, until } from '../tools/chrome.mjs'; import { yard, type, pad, playing, log, same } from './pair.mjs';
const opt = { skip: !chrome && 'no Chrome here' }; let y, a, b; before(async () => { if (chrome) ({ a, b } = y = await yard()); }); after(() => y?.close());
let broken = false; const test = (name, o, f) => one(name, o, async t => { if (broken) { t.skip('the one before has failed'); return; } try { await f(); } catch (e) { broken = true; throw e; } });
const at = p => p.eval('(({ x, y, z }) => [x, y, z])(trainer.eng.player.p)'), near = (p, q) => Math.hypot(...p.map((v, i) => v - q[i])) < .6;

test('nobody has a hook; the chest gives one to each', opt, async () => {
  assert.deepEqual([await a.eval('trainer.eng.mode.heal.stock[6]'), await b.eval('trainer.eng.mode.heal.stock[6]')], [0, 0]); for (const [p, x] of [[a, 43.6], [b, 44.4]]) { await p.eval(`trainer.eng.player.p = { x: ${x}, y: 0, z: -95.9 }; trainer.eng.face(0); 0`); }
  const hold = async p => { await until(() => p.eval('!!trainer.eng.mode.target'), 2000, 'the chest in reach'); const i = await p.eval('trainer.input.profile.actions.reload.i'); await p.eval(`__pad.b[${i}] = 1; 0`); await until(() => p.eval('trainer.eng.mode.heal.stock[6] === 1'), 4000, 'a hook'); await p.eval(`__pad.b[${i}] = 0; 0`); }; await hold(a); await same(a, b); assert.ok((await log(b)).hook); await hold(b); assert.deepEqual([a.errors, b.errors], [[], []]);
});
test('whoever loads the page again is back where they were, with the hook and the record as it is by now; the host too', opt, async () => {
  await type(b, 'line gates'); await same(a, b); await b.eval('trainer.eng.player.p = { x: 30, y: 0, z: -40 }; 0'); await until(() => b.eval('JSON.parse(sessionStorage.yard).p.x === 30'), 4000, 'kept'); const was = await at(b); await b.go(); await type(a, 'line crane'); await pad(b); await playing(b); await same(a, b, 8000); assert.deepEqual((await log(b)).lines, ['gates', 'crane']); assert.ok(near(await at(b), was), `${await at(b)}`); assert.equal(await b.eval('trainer.eng.mode.heal.stock[6]'), 1);
  const n = (await log(a)).n; await a.go(); await pad(a); await playing(a); await same(a, b, 10000); assert.ok((await log(a)).n >= n); await type(b, 'line vent'); await same(a, b); assert.deepEqual((await log(a)).lines, ['crane', 'vent']); assert.equal(await a.eval('trainer.eng.mode.host'), true); assert.deepEqual([a.errors, b.errors], [[], []]);
});
