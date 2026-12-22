/* node --test items/gamepad-trainer/tests/pads.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { standardPad } from '../js/core/pads.js';
import { defaults, family, pressure, stick } from '../js/core/bindings.js';

/* what Chrome reports: eight bits per axis, −1..1; the let-go hat is out of range */
const u8 = v => 2 * v / 255 - 1, HAT_FREE = 9 / 7;
const raw = ({ down = [], axes = {} } = {}) => {
  const a = [u8(128), u8(128), u8(128), u8(0), u8(0), u8(128), 0, 0, 0, HAT_FREE];
  for (const [i, v] of Object.entries(axes)) a[i] = v;
  return { id: 'GameSir-G7 Pro (Vendor: 3537 Product: 1022)', index: 0, connected: true, mapping: '', axes: a, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: down.includes(i), value: +down.includes(i) })) };
};
const on = pad => pad.buttons.flatMap((b, i) => b.pressed ? [i] : []);

test('a resting G7 Pro presses nothing and reads as an Xbox pad', () => {
  const p = standardPad(raw());
  assert.equal(family(p), 'xbox');
  assert.deepEqual(on(p), []);
});

test('every raw button lands on its standard place', () => {
  const want = { 0: 0, 1: 1, 3: 2, 4: 3, 6: 4, 7: 5, 10: 8, 11: 9, 12: 16, 13: 10, 14: 11 };
  for (const [from, to] of Object.entries(want)) assert.deepEqual(on(standardPad(raw({ down: [+from] }))), [to], `raw ${from}`);
});

test('sticks, triggers and the d-pad', () => {
  const s = defaults().sticks, p = standardPad(raw({ axes: { 2: 1, 5: -1 } }));
  assert.equal(stick(p, s.rx), 1); assert.equal(stick(p, s.ry), -1);
  const t = standardPad(raw({ axes: { 4: 1, 3: u8(128) } }));
  assert.equal(pressure(t, defaults().actions.aim), 1);
  assert.ok(Math.abs(pressure(t, defaults().actions.fire) - .5) < .01);
  [[12], [12, 15], [15], [13, 15], [13], [13, 14], [14], [12, 14]].forEach((want, d) => assert.deepEqual(on(standardPad(raw({ axes: { 9: 2 * d / 7 - 1 } }))), want, `hat ${d}`));
});

test('before the first report nothing is half pressed', () => {
  assert.deepEqual(on(standardPad(raw({ axes: { 3: 0, 4: 0, 9: 0 } }))), []);
});

test('other pads are left alone', () => {
  const p = { ...raw(), id: 'Some pad (Vendor: 1234 Product: 0001)' };
  assert.equal(standardPad(p), p);
});
