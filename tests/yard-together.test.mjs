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
test('both see the same people; somebody who is down is helped up by the other', opt, async () => {
  const folk = p => p.eval('trainer.eng.foes.filter(f => f.dead <= 0).map(f => [f.id, f.p.x, f.p.y, f.p.z]).sort((p, q) => p[0] - q[0])'), [p, q] = [await folk(a), await folk(b)]; assert.ok(p.length >= 8, `${p.length} people`); assert.deepEqual(q.map(f => f[0]), p.map(f => f[0])); p.forEach((f, i) => assert.ok(near(f.slice(1), q[i].slice(1)) || Math.hypot(f[1] - q[i][1], f[3] - q[i][3]) < 2, `${f} and ${q[i]}`));
  await b.eval('trainer.console.run("foes damage 0"); trainer.eng.player.p = { x: 0, y: 0, z: -12.6 }; trainer.eng.face(0); 0'); await a.eval('trainer.eng.player.p = { x: 0, y: 0, z: -14 }; trainer.eng.mode.wound(900, { by: null, x: 0, z: 0, vx: 0, vz: 0 }); 0'); await until(() => b.eval('trainer.eng.mode.target?.say?.() === "Help your friend up"'), 5000, 'the friend in reach');
  const i = await b.eval('trainer.input.profile.actions.reload.i'); await b.eval(`__pad.b[${i}] = 1; 0`); await until(() => a.eval('trainer.eng.player.down <= 0 && trainer.eng.player.hp === 45'), 6000, 'up again'); await b.eval(`__pad.b[${i}] = 0; 0`); assert.equal(await a.eval('trainer.eng.mode.log.falls'), 0); assert.deepEqual([a.errors, b.errors], [[], []]);
});
test('a pause of the host stops neither the enemies nor the friend', opt, async () => {
  await a.eval('trainer.pause(); 0'); const t = await a.eval('trainer.eng.mode.clock'); await until(() => a.eval(`trainer.eng.mode.clock > ${t} + .5`), 4000, 'time that goes on'); await until(async () => (await b.eval('trainer.eng.mode.film.now')) > 0, 2000, 'pictures'); await a.eval('trainer.resume?.(); 0'); assert.deepEqual([a.errors, b.errors], [[], []]);
});
