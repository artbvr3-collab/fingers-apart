/* node --test tests/yard-log.test.mjs   what two share in the Freight Yard (js/core/yard-log.js), and the level that follows it */
import test from 'node:test';
import assert from 'node:assert/strict';
import { freshLog, apply, at, on, bare, cleanLog, cleanOp, STEPS, MOST } from '../js/core/yard-log.js';
import { HOOKS, FREIGHT_YARD as Y } from '../js/core/freight.js';
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Yard } from '../js/modes/yard.js';
import { setLevel } from '../js/core/world.js';
import { HOOK } from '../js/core/heal.js';
import { idle } from './walker.mjs';

const go = (l, ...ops) => ops.reduce((q, op) => { const n = apply(q, op); assert.ok(n, JSON.stringify(op)); return n; }, l), line = name => ({ do: 'line', line: name });
test('two lines at a time: a third throws out the one that has been on longest, and a lever switches off as well', () => {
  let l = freshLog(1); assert.deepEqual(l.lines, ['flood', 'vent']); l = go(l, line('gates')); assert.deepEqual(l.lines, ['vent', 'gates']); assert.equal(l.lines.length, MOST); l = go(l, line('crane')); assert.deepEqual(l.lines, ['gates', 'crane']); l = go(l, line('gates')); assert.deepEqual(l.lines, ['crane']); assert.equal(l.n, 3); assert.equal(STEPS[l.step].name, 'Power');
});
test('containers: nothing without power, only what is on top, and every move can be taken back', () => {
  let l = go(freshLog(1), { do: 'chest', id: HOOKS }); assert.equal(apply(l, { do: 'move', box: 'a', to: 'lane' }), null, 'no power'); l = go(l, line('crane')); assert.equal(apply(l, { do: 'move', box: 'b', to: 'lane' }), null, 'one stands on it'); assert.equal(apply(l, { do: 'lift' }), null, 'buried'); l = go(l, { do: 'move', box: 'a', to: 'lane' }); assert.equal(apply(l, { do: 'move', box: 'b', to: 'mid' }), null, 'one at a time'); l = go(l, { do: 'land' });
  assert.equal(l.slots.a, 'lane'); assert.equal(apply(l, { do: 'move', box: 'b', to: 'lane' }), null, 'taken'); assert.ok(apply(l, { do: 'move', box: 'a', to: 's2' }), 'back'); l = go(l, { do: 'move', box: 'b', to: 'mid' }, { do: 'land' }); assert.ok(bare(l)); assert.equal(STEPS[l.step].name, 'Clear'); l = go(l, { do: 'move', box: 'a', to: 's1' }, { do: 'land' }); assert.ok(!bare(l)); assert.equal(STEPS[l.step].name, 'Clear', 'a step is never lost');
  assert.equal(apply(l, { do: 'goal' }), null); l = go(l, { do: 'free' }, { do: 'goal' }, { do: 'done' }); assert.ok(l.done);
});
test('every step for trying out is a record that could be, and what comes from the other machine is looked at', () => {
  STEPS.forEach((s, i) => { const l = at(i, freshLog(3)); assert.ok(s.has(l), s.name); assert.deepEqual(cleanLog(JSON.parse(JSON.stringify(l))), l, s.name); const again = go(l, line('flood')); assert.ok(again.step >= i); });
  const good = freshLog(3); for (const bad of [null, 5, {}, { ...good, lines: ['flood', 'vent', 'gates'] }, { ...good, lines: ['x'] }, { ...good, n: 1.5 }, { ...good, slots: { a: 'mid', b: 'mid' } }, { ...good, drops: [{ id: 1 }] }, { ...good, taken: ['__proto__'] }, { ...good, tune: { aim: 99, damage: 1, foes: true } }, { ...good, goal: 'won' }]) assert.equal(cleanLog(bad), null, JSON.stringify(bad));
  for (const bad of [null, {}, { do: 'land' }, { do: 'free' }, { do: 'line', line: 'x' }, { do: 'bolt', id: 'constructor' }, { do: '__proto__' }, { do: 'gone', id: 1 }]) assert.equal(cleanOp(bad), null, JSON.stringify(bad)); assert.deepEqual(cleanOp({ do: 'line', line: 'vent', more: 1 }), line('vent'));
});

/* two levels that hear each other over a line which takes its time and may lose what is said */
function pair(seed = 5, o = {}) {
  const wire = [], make = (side, k) => { const eng = new Engine(defaultSettings()), mate = { p: { x: 0, y: 0, z: 0 }, here: true, skin: 'hero', yaw: 0, body: 0 }; return { eng, m: new Yard(eng, { place: 'freight', seed, side, mate, say: q => { if (!wire.cut) wire.push([k, JSON.stringify(q), 0]); }, ...o[k] }) }; };
  const a = make(-1, 'a'), b = make(1, 'b'), run = (s, ia = idle, ib = idle) => { for (let i = 0; i < s * 60; i++) { for (const [q, inp] of [[a, ia], [b, ib]]) { setLevel(q.m.level); q.eng.frame(1 / 60, inp(q.eng, 1 / 60)); } for (const w of wire.splice(0)) if (++w[2] < 7) wire.push(w); else (w[0] === 'a' ? b : a).m.heard(JSON.parse(w[1])); } }; return { a, b, wire, run };
}
test('a lever pulled by either of them moves the same gates for both', () => {
  const { a, b, run } = pair(), gate = (q, id) => q.m.level.gates.find(g => g.id === id); run(3.4); assert.deepEqual([gate(a, 'depot').k, gate(b, 'depot').k], [0, 0]); b.m.deed('line', 'gates'); run(1.2); assert.deepEqual([gate(a, 'depot').k, gate(b, 'depot').k], [1, 1]); assert.deepEqual(a.m.log, b.m.log); a.m.deed('line', 'gates'); run(1.2); assert.deepEqual([gate(a, 'apron').k, gate(b, 'apron').k], [0, 0]);
  const l = a.m.level.loot.find(q => !q.taken); a.m.gone(l.id); run(.5); assert.ok(b.m.level.loot.find(q => q.id === l.id).taken, 'what one takes is gone for both'); setLevel(null);
});
test('nothing said for a while: the newer record wins when the line is back', () => { const { a, b, wire, run } = pair(); run(3.4); wire.cut = true; a.m.deed('line', 'crane'); b.m.deed('line', 'gates'); run(1); assert.deepEqual(b.m.log.lines, ['flood', 'vent']); wire.cut = false; run(5); assert.deepEqual(b.m.log, a.m.log); assert.deepEqual(b.m.log.lines, ['vent', 'crane']); setLevel(null); });
test('the page is loaded again: the same place, the same things, the same record; and a host who has lost everything gets it from the guest', () => {
  let kept = null; const keep = { get: () => kept && JSON.parse(kept), set: q => { kept = JSON.stringify(q); } }, e = new Engine(defaultSettings()), m = new Yard(e, { place: 'freight', seed: 9, keep }); for (let i = 0; i < 200; i++) e.frame(1 / 60, idle()); m.leap(4); m.change(line('flood')); for (let i = 0; i < 200; i++) e.frame(1 / 60, idle()); const p = { ...e.player.p };
  const f = new Engine(defaultSettings()), n = new Yard(f, { place: 'freight', seed: 9, keep }); assert.deepEqual(n.log, m.log); assert.ok(Math.hypot(f.player.p.x - p.x, f.player.p.z - p.z) < .1); assert.equal(n.heal.stock[HOOK], 1); assert.equal(new Yard(new Engine(defaultSettings()), { place: 'freight', seed: 10, keep }).log.n, 0, 'another run begins anew');
  const { a, b, run } = pair(9); run(3.4); b.m.adopt({ ...at(6, b.m.log), n: 40 }); a.m.joined(); run(1); assert.equal(a.m.log.n, 40); assert.deepEqual(a.m.log.slots, b.m.log.slots); setLevel(null);
});
test('gas: a while of warning, then it kills whoever stays, and only down there; with ventilation it goes', () => {
  const e = new Engine(defaultSettings()), m = new Yard(e, { place: 'freight', seed: 5 }), P = e.player, run = s => { for (let i = 0; i < s * 60; i++) e.frame(1 / 60, idle()); }; run(3.2); m.change(line('vent')); P.p = { x: 1.6, y: -3.4, z: -66 }; run(2); assert.equal(P.hp, 100, 'not at once'); run(7); assert.ok(m.deaths >= 1, 'nobody stays there'); const n = m.deaths; assert.ok(P.p.y > -.1, 'up again somewhere else'); run(8); assert.equal(m.deaths, n);
  m.change(line('vent')); run(7); assert.equal(m.level.gas, 0); P.p = { x: 1.6, y: -3.4, z: -66 }; run(4); assert.equal(m.deaths, n); setLevel(null);
});
test('the chest gives a hook to each of them, and a bolt opens from its own side only, for good', () => {
  const e = new Engine(defaultSettings()), m = new Yard(e, { place: 'freight', seed: 5 }), P = e.player, hold = s => { let first = true; for (let i = 0; i < s * 60; i++) { e.frame(1 / 60, { ...idle(), held: { reload: true }, pressed: first ? ['reload'] : [] }); first = false; } e.frame(1 / 60, idle()); }; for (let i = 0; i < 200; i++) e.frame(1 / 60, idle());
  const stand = (x, v, yaw, y = 0) => { P.p = { x, y, z: -v }; P.yaw = yaw; P.v = { x: 0, y: 0, z: 0 }; e.frame(1 / 60, idle()); e.frame(1 / 60, idle()); }; stand(44, 95.9, 0); hold(1.6); assert.equal(m.heal.stock[HOOK], 1); assert.ok(m.log.hook); stand(10, 8.7, Math.PI / 2); hold(1.4); assert.deepEqual(m.log.doors, []); stand(12, 8.7, -Math.PI / 2); hold(1.4); assert.deepEqual(m.log.doors, ['bolt-sidings']); stand(-38.4 + 1.7, 95.7, 0); hold(.9); assert.deepEqual(m.log.lines, ['vent', 'gates']); setLevel(null);
});
