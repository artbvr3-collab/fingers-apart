/* node --test tests/*.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { deadzone, curve, lookRate } from '../js/core/stick.js';
import { family, buttonName, Buttons, Capture, assign, defaults, moved, pressName, pressure, pushedAxis } from '../js/core/bindings.js';
import { UNIT, SETTINGS, cleanSettings, defaultSettings, upgrade, recast, BLOCKS, verticalFov } from '../js/core/settings.js';
import { Judge } from '../js/core/judge.js';
import { TaxMeter, taxTable, MIN_PRESSES } from '../js/core/tax.js';
import { Difficulty, nextStart, tune, commandSet, unlocked, PER_RUN, MAX } from '../js/core/difficulty.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≈ ${b}`);
const S = { deadRight: .1, curve: 2, sensX: 200, sensY: 100, sensAds: .5, invertY: false };

test('dead zone: silent inside, no jump at the edge, full at the rim, direction kept', () => {
  assert.equal(deadzone(.06, .06, .1).m, 0);
  assert.ok(deadzone(.1001, 0, .1).m < .001);
  assert.equal(deadzone(1, 0, .1).m, 1); assert.equal(deadzone(.8, .8, .1).m, 1);
  const d = deadzone(.3, .4, .1); near(d.x / d.y, .75);
  assert.equal(deadzone(0, 0, 0).m, 0); assert.equal(deadzone(NaN, 0, .1).m, 0);
});
test('curve: ends fixed, centre calmer, always growing', () => {
  for (const p of [1, 1.7, 3]) { assert.equal(curve(0, p), 0); assert.equal(curve(1, p), 1); }
  near(curve(.4, 1), .4); assert.ok(curve(.4, 2) < .4);
  for (let m = 0; m < 1; m += .05) assert.ok(curve(m + .05, 1.7) > curve(m, 1.7));
});
test('look: separate axes, aiming multiplier, inverted Y', () => {
  near(lookRate(1, 0, S).yaw, 200 * UNIT * Math.PI / 180); near(lookRate(0, -1, S).pitch, 100 * UNIT * Math.PI / 180);
  near(lookRate(1, 0, S, 1).yaw, 100 * UNIT * Math.PI / 180);
  assert.ok(lookRate(0, -1, { ...S, invertY: true }).pitch < 0);
});

test('a skin that is not there, or an old save without one, is the first skin', () => {
  assert.equal(cleanSettings({}).skin, 0); for (const skin of [1, 2, 3]) assert.equal(cleanSettings({ skin }).skin, skin); assert.deepEqual([0, 1, 4, 5].map(skin => recast({ skin }).skin), [0, 0, 0, 1], 'saves from the time of six'); for (const skin of [-1, 4, 99, 1.5, '1', null, NaN]) assert.equal(cleanSettings({ skin }).skin, 0, `${skin}`);
});
test('every setting stands in a block, and every block has some', () => { for (const s of SETTINGS) assert.ok(BLOCKS.some(b => b[0] === s.block), s.id); for (const [id] of BLOCKS) assert.ok(SETTINGS.some(s => s.block === id), id); });
test('the settings of ARC Raiders: 115 turns 287° a second, aiming a quarter of it; no dead zone, and still nothing at rest', () => {
  const s = defaultSettings(), deg = 180 / Math.PI; near(lookRate(1, 0, s).yaw * deg, 287.5); near(lookRate(0, 1, s).pitch * deg, -287.5); near(lookRate(1, 0, s, 1).yaw * deg, 71.875); near(lookRate(.485, 0, s).yaw * deg, 143.75);
  for (const ads of [0, 1]) for (const [x, y] of [[0, 0], [-0, 0], [NaN, 0]]) { const r = lookRate(x, y, s, ads); assert.ok(r.yaw === 0 && r.pitch === 0); } const least = lookRate(1e-300, 0, s); assert.ok(Number.isFinite(least.yaw) && least.yaw >= 0);
  near(verticalFov(80) * deg, 80); near(verticalFov(80, 1) * deg, 40); near(2 * Math.atan(Math.tan(verticalFov(80) / 2) * 16 / 9) * deg, 112.3, .1);
});
test('old saves start once from the numbers of ARC Raiders and keep the rest', () => {
  const s = cleanSettings(upgrade({ fov: 95, sensX: 300, sensY: 90, sensAds: .8, curve: 2, deadRight: .1, deadLeft: .2, volume: .3, invertY: true })), d = defaultSettings(); assert.deepEqual(s, { ...d, volume: .3, invertY: true });
  assert.deepEqual(['fov', 'sensX', 'sensY', 'sensAds', 'curve', 'deadRight', 'deadLeft'].map(k => d[k]), [80, 115, 115, .25, 1, 0, 0]); for (const q of SETTINGS) if (!q.bool) assert.ok(q.def >= q.min && q.def <= q.max, q.id);
});

const pad = (down = [], axes = [0, 0, 0, 0]) => ({ buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })), axes });
test('a trembling trigger is one press', () => {
  const b = new Buttons(), at = v => { const p = pad(); p.buttons[7].value = v; return b.read(p, { fire: { k: 'b', i: 7 } }); };
  assert.deepEqual([.1, .4, .3, .4, .3, .1, .5].map(v => at(v).length), [0, 1, 0, 0, 0, 0, 1]);
});
test('rebinding swaps instead of leaving an action without a button', () => {
  const { actions, swapped } = assign(defaults().actions, 'reload', { k: 'b', i: 1 });
  assert.equal(swapped, 'slide'); assert.equal(actions.reload.i, 1); assert.equal(actions.slide.i, 2);
  assert.equal(assign(defaults().actions, 'roll', { k: 'b', i: 14 }).swapped, null); assert.equal(assign(defaults().actions, 'roll', { k: 'b', i: 5 }).swapped, 'melee');
});
test('every button does one thing, and the roll says that it is crouch twice', () => {
  const a = defaults().actions, used = Object.values(a).filter(Boolean).map(q => q.i); assert.equal(new Set(used).size, used.length); assert.deepEqual([a.shoulder.i, a.light.i, a.roll], [11, 15, null]);
  assert.equal(pressName(a, 'roll', 'xbox'), 'B twice'); assert.equal(pressName({ ...a, roll: { k: 'b', i: 5 } }, 'roll', 'xbox'), 'RB'); assert.equal(pressName({ ...a, slide: null }, 'roll', 'xbox'), 'not assigned'); assert.equal(pressName(a, 'light', 'xbox'), 'D-pad right'); assert.equal(pressName(undefined, 'roll', 'xbox'), 'not assigned');
  const axis = { k: 'a', i: 11, rest: -1, peak: 1 }; assert.deepEqual(moved({ shoulder: axis, roll: { k: 'a', i: 5, rest: 0, peak: 1 } }, 2).shoulder, axis);
});
test('capture ignores a button held since before', () => {
  const c = new Capture(pad([0]));
  assert.equal(c.read(pad([0]), 0), null); assert.deepEqual(c.read(pad([0, 4]), .1), { k: 'b', i: 4 });
  const d = new Capture(pad([0])); d.read(pad(), 0); assert.deepEqual(d.read(pad([0]), .1), { k: 'b', i: 0 });
});
test('capture learns a trigger that is an axis, also one that lies about its rest', () => {
  for (const [start, path] of [[-1, [-.5, .3, 1, 1, 1, 1, 1, 1, 0, -1]], [0, [-.9, .3, 1, 1, 1, 1, 1, 1, 0, -1]]]) {
    const ax = v => pad([], [0, 0, 0, 0, v]), c = new Capture(ax(start), [0, 1, 2, 3]); let got = null, t = 0;
    for (const v of [...path, -1, -1, -1, -1, -1, -1]) { got ||= c.read(ax(v), t); t += .05; }
    assert.deepEqual(got, { k: 'a', i: 4, rest: -1, peak: 1 });
    near(pressure(ax(0), got), .5); assert.equal(pressure(ax(-1), got), 0);
  }
});
test('a PlayStation pad gets its own button names', () => { const f = id => family({ id, mapping: 'standard' }); assert.equal(f('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'), 'sony'); assert.equal(f('54c-ce6-DualSense Wireless Controller'), 'sony'); assert.equal(f('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), 'xbox'); assert.equal(buttonName(1, 'sony'), '○'); assert.equal(buttonName(1, 'xbox'), 'B'); assert.equal(buttonName(1, false), 'Button 1'); });
test('stick wizard finds the axis and its sense', () => {
  assert.deepEqual(pushedAxis([0, 0, 0, 0], [0, 0, .2, -.9]), { i: 3, s: -1 });
  assert.equal(pushedAxis([0, 0], [.3, .3]), null); assert.equal(pushedAxis([0, 0], [.9, 0], [0]), null);
});

/* runs a judge for `T` seconds; presses {t: action}, on(t) → is the aim on target */
function judge(presses, on = () => true, T = 3) {
  const j = new Judge(), out = []; j.call('roll', .5, 1); const keys = Object.keys(presses).map(Number).sort((a, b) => a - b);
  for (let t = 0; t < T; t += .01) { while (keys.length && keys[0] <= t) { const v = j.press(presses[keys.shift()], t); if (v) out.push(v.kind); } const v = j.feed(t, .01, on(t)); if (v) out.push(v.kind); }
  return out;
}
test('a press counts only if right, in time and with the aim kept', () => {
  assert.deepEqual(judge({ 1: 'roll' }), ['ok']);
  assert.deepEqual(judge({ 1: 'jump' }), ['wrong']);
  assert.deepEqual(judge({}), ['late']); assert.deepEqual(judge({ 1.8: 'roll' }), ['late']);
  assert.deepEqual(judge({ 1: 'roll' }, t => t < 1), ['aim'], 'aim lost by the press');
  assert.deepEqual(judge({ 1: 'roll' }, t => t > 1.3), ['aim'], 'aim was not there before');
  assert.deepEqual(judge({ 1: 'roll' }, t => t < 1.05 || t > 1.1), ['ok'], 'a short slip is forgiven');
  assert.deepEqual(judge({ .8: 'fire', 1: 'roll' }), ['ok'], 'shooting meanwhile is free');
  assert.deepEqual(judge({ 1.45: 'roll' }), ['ok'], 'pressed in time, judged a moment later');
});

/* 60 s at `fps`: rolls every 4 s (each spoils the aim for .3 s), reloads that cost nothing, two jumps */
function run(fps, spoil = .3) {
  const m = new TaxMeter(), dt = 1 / fps, rolls = [], rel = [], ev = [];
  for (let i = 0; i < 12; i++) { ev.push([2 + i * 4, 'roll'], [4 + i * 4, 'reload']); rolls.push(2 + i * 4); } ev.push([51, 'jump'], [53, 'jump']); ev.sort((a, b) => a[0] - b[0]);
  for (let k = 0; k < 60 * fps; k++) { const t = k * dt; while (ev.length && ev[0][0] <= t) m.press(ev.shift()[1], t);
    const bad = rolls.some(r => t >= r && t < r + spoil); m.sample(t, dt, !bad, true, !bad); }
  return m.finish();
}
test('button tax: priced, sorted worst first, no number without data', () => {
  const { baseline, rows } = taxTable([run(120)]);
  near(baseline, 100); assert.deepEqual(rows.map(r => r.id), ['roll', 'reload', 'jump']);
  near(rows[0].tax, 40, 1.5); near(rows[1].tax, 0); assert.ok(rows[0].sure && !rows[1].sure); assert.equal(rows[0].stopped, 12); assert.equal(rows[1].stopped, 0);
  assert.deepEqual([rows[2].enough, rows[2].tax, rows[2].n], [false, null, 2]);
});
test('button tax does not depend on the frame rate', () => { near(taxTable([run(30)]).rows[0].tax, taxTable([run(240)]).rows[0].tax, 5); });
test('button tax: runs add up, each against its own baseline', () => {
  const one = (base, act, n) => ({ base: { on: base * 50, all: 50 }, acts: { roll: { n, on: act * n, all: n, sq: act * act * n, moved: 0, stopped: 0 } } });
  assert.equal(taxTable([one(.9, .7, MIN_PRESSES - 2)]).rows[0].enough, false);
  const r = taxTable([one(.9, .7, 3), one(.5, .3, 3)]).rows[0]; assert.ok(r.enough); near(r.tax, 20);
});
test('button tax: a loss lost in the noise is not called sure', () => {
  const acts = { roll: { n: 6, on: 3, all: 6, sq: 3, moved: 0, stopped: 0 } }, r = taxTable([{ base: { on: 40, all: 60 }, acts }]).rows[0];   // three perfect presses, three lost ones
  assert.ok(r.tax > 15 && !r.sure, JSON.stringify(r));
});
test('button tax: time with a hidden target is not a miss, a cut window is dropped', () => {
  const m = new TaxMeter(); for (let t = 0; t < 10; t += .01) { if (Math.abs(t - 5) < .005 || Math.abs(t - 9.8) < .005) m.press('roll', t); m.sample(t, .01, t < 4, t < 4, true); }
  const r = m.finish(); near(r.base.on, r.base.all); assert.equal(r.acts.roll.n, 0);
  assert.equal(taxTable([{ base: { on: 1, all: 2 }, acts: {} }]).baseline, null);
});

test('difficulty grows with a streak, eases on failure, stays in range', () => {
  const d = new Difficulty(2); d.hit(); const first = d.level - 2; const b = d.level; d.hit(); assert.ok(d.level - b > first);
  const top = d.level; d.miss(); assert.ok(d.level < top); assert.equal(d.streak, 0); assert.equal(d.peak, top);
  for (let i = 0; i < 200; i++) d.hit(); assert.equal(d.level, MAX); for (let i = 0; i < 200; i++) d.miss(); assert.equal(d.level, 0);
  assert.equal(new Difficulty(NaN).level, 0); assert.ok(nextStart(6) < 6); assert.equal(nextStart(0), 0);
});
test('levels: the enemy always moves, and gets faster and less predictable', () => {
  assert.ok(tune(0).speed > 1); for (let l = 0; l < 10; l++) { const a = tune(l), b = tune(l + 1); assert.ok(b.speed > a.speed && b.turnEvery < a.turnEvery && b.tolerance < a.tolerance && b.callWindow < a.callWindow); }
  assert.equal(unlocked(0).length, 3); assert.equal(unlocked(10).length, 8);
  const first = commandSet(10), rest = commandSet(10, Object.fromEntries(first.map(a => [a, 6]))); assert.equal(first.length, PER_RUN); assert.equal(new Set([...first, ...rest]).size, 8, 'two runs cover everything');
});
