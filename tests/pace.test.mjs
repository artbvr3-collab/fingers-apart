/* node --test items/gamepad-trainer/tests/pace.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Pace } from '../js/core/pace.js';
/* a machine that needs `cost` ms for a full picture, on a screen with this turn: a late frame waits for the next turn */
const machine = (p, cost, turn, seconds) => { let late = 0, n = 0; for (let t = 0; t < seconds * 1000; n++) { const ms = Math.max(1, Math.ceil((cost * (.25 + .75 * p.sharp ** 2)) / turn - 1e-6)) * turn; if (ms > turn * 1.5) late++; p.play(ms); t += ms; } return late / n; };
const at = hz => { const p = new Pace(); for (let i = 0; i < 80; i++) p.rest(1000 / hz); return p; };

test('the rate of the screen is learned in the menu', () => { for (const hz of [60, 100, 120, 144]) assert.ok(Math.abs(at(hz).turn - 1000 / hz) < .01); });
test('100 Hz: 13 ms a frame is too slow and gets a coarser picture; on 60 Hz it is fine', () => {
  const p = at(100); p.start('rooms'); machine(p, 13, 10, 6); assert.ok(p.sharp < 1 && p.sharp > .6, `${p.sharp}`); p.start('rooms'); assert.equal(machine(p, 13, 10, 5), 0, 'the next run starts smooth');
  const q = at(60); q.start('rooms'); machine(q, 13, 1000 / 60, 6); assert.equal(q.sharp, 1);
});
test('a few late frames now and then are missed turns too, a single one is an accident', () => {
  const p = at(100); p.start('rooms'); for (let i = 0; i < 600; i++) p.play(i % 60 ? 10 : 30); assert.equal(p.sharp, 1); for (let i = 0; i < 120; i++) p.play(i % 10 ? 10 : 20); assert.ok(p.sharp < 1);
});
test('never below half, and all of the sharpness comes back when the other program is done', () => {
  const p = at(100); p.start('rooms'); machine(p, 90, 10, 60); assert.equal(p.sharp, .5); machine(p, 2, 10, 60); assert.equal(p.sharp, 1);
  machine(p, 90, 10, 60); p.start('pool'); assert.equal(p.sharp, 1, 'the pool has its own');
});
test('a machine that is really too slow does not swing between two pictures all the time', () => {
  const p = at(100); p.start('rooms'); machine(p, 13, 10, 60); let changes = 0, was = p.sharp; for (let i = 0; i < 60; i++) { machine(p, 13, 10, 1); if (p.sharp !== was) { changes++; was = p.sharp; } } assert.equal(changes, 0); assert.ok(p.sharp < 1);
});
