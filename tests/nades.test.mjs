/* node --test items/gamepad-trainer/tests/nades.test.mjs   the wheel of six, a grenade in the hand, its flight, the blast and the smoke. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Site } from '../js/modes/site.js';
import { Rooms } from '../js/modes/rooms.js';
import { ITEMS, FRAG, SMOKE, nearest, sectors } from '../js/core/heal.js';
import { DRAW, BACK, SWING, AFTER } from '../js/core/nades.js';
import { loadOf, SWAP } from '../js/core/player.js';
import { recoilOf } from '../js/core/recoil.js';
import { defaults } from '../js/core/bindings.js';
import { close } from '../js/core/site.js';
import { rng } from '../js/core/util.js';

const [MED, STIM, BAND, CELL] = [0, 1, 2, 3], idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }, FIRE = { held: { fire: true } }, HOLD = { held: { heal: true } };
/* a site with open gates and nobody in it; the run neither ends nor sends anybody */
const site = (place = 'factory', at = null, seed = 3) => { const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(seed), level: 3, place }); m.t = 1; for (const g of m.level.gates) { g.open = true; g.k = 1; } close(m.level); m.nav.gates(); e.foes = []; m.progress = () => {}; if (at) { const [x, v, y, yaw = 0] = at; e.player.p = { x, y, z: -v }; e.snap(); e.face(yaw * Math.PI / 180); } return e; };
const go = (e, sec, input = {}, fps = 120) => { for (let i = 0; i < Math.round(sec * fps); i++) e.frame(1 / fps, { ...idle, ...input, pressed: i ? [] : input.pressed || [] }); return e.player; };
const names = e => e.events.splice(0).map(q => q.name), tap = (e, a, held = {}) => go(e, 1 / 120, { pressed: [a], held });

test('the wheel: straight up, right, down and left are the four things of before, the grenades lie between them', () => {
  for (const n of [4, 6]) { assert.deepEqual([0, 90, 180, 270].map(d => nearest(d, n)), [MED, STIM, BAND, CELL]); const s = sectors(n); assert.ok(Math.abs(s.reduce((a, [, from, to]) => a + to - from, 0) - 360) < 1e-9); for (let d = 0; d < 360; d++) { const i = nearest(d + .01, n), [, from, to] = s[i]; assert.ok([d, d - 360].some(q => q + .01 >= from && q + .01 <= to), `${d}: ${i}`); } assert.ok(s.every(([, from, to]) => to - from >= 50)); }
  assert.deepEqual([50, 310].map(d => nearest(d, 6)), [FRAG, SMOKE]); assert.ok(ITEMS[FRAG].nade && ITEMS[SMOKE].nade && !ITEMS[CELL].nade);
});
test('a grenade from the wheel comes into the hand and is not used up; a tap goes on healing', () => {
  const e = site(), P = e.player, H = e.mode.heal; go(e, .4, { ...HOLD, pressed: ['heal'] }); assert.ok(H.open); go(e, .1, { ...HOLD, rx: .77, ry: -.64 }); assert.equal(H.pick, FRAG); go(e, .1); assert.equal(P.nade?.i, FRAG); assert.equal(H.stock[FRAG], 1); assert.equal(H.last, BAND, 'the tap still means the bandage');
  P.hp = 40; tap(e, 'heal', { heal: true }); go(e, .1); assert.equal(P.nade, null); assert.equal(H.use?.i, BAND); go(e, 2); assert.equal(P.hp, 70); assert.equal(H.stock[FRAG], 1);
  P.hp = 100; tap(e, 'grenade'); tap(e, 'heal', { heal: true }); go(e, .1); assert.equal(P.nade?.i, FRAG, 'nothing to heal: it stays in the hand');
});
test('one press takes the last grenade, another one puts it away; the swap and the reload button do so too, and nothing twice', () => {
  const e = site(), P = e.player, H = e.mode.heal; tap(e, 'grenade'); assert.equal(P.nade.i, FRAG); go(e, .5); tap(e, 'grenade'); assert.equal(P.nade, null); assert.equal(H.stock[FRAG], 1);
  tap(e, 'grenade'); go(e, .4); const gun = P.weapon; tap(e, 'swap'); go(e, 1); assert.equal(P.nade, null); assert.equal(P.weapon, gun, 'the gun is the same'); assert.equal(P.swap, 0);
  P.ammo[gun] = 3; tap(e, 'grenade'); go(e, .4); assert.equal(P.reload, 0); tap(e, 'reload'); go(e, .05); assert.equal(P.nade, null); assert.ok(P.reload > 0, 'puts away and reloads'); go(e, 3); assert.equal(P.ammo[gun], P.arms[gun].mag); assert.equal(P.reloads, 1);
});
test('holding the trigger brings the arm back, letting go throws; a short tap throws too; the gun does not shoot', () => {
  for (const hold of [1 / 60, .1, .6, 2]) for (const early of [0, .5]) {
    const e = site(), P = e.player, H = e.mode.heal; tap(e, 'grenade'); go(e, early); e.events.length = 0; go(e, hold, { ...FIRE, pressed: ['fire'] }); if (hold > .5) assert.ok(P.nade && H.stock[FRAG] === 1, 'held'); go(e, DRAW + BACK + SWING); assert.equal(P.nade, null, `${hold} ${early}`); assert.equal(H.stock[FRAG], 0); assert.equal(P.shots, 0); assert.deepEqual(names(e).filter(n => n === 'toss'), ['toss']); assert.equal(H.nade, SMOKE, 'the other one is next');
  }
  const e = site(), P = e.player; tap(e, 'grenade'); go(e, .4); tap(e, 'fire', { fire: true }); go(e, BACK + SWING); go(e, .1, { ...FIRE, pressed: ['fire'] }); assert.equal(P.shots, 0, 'the gun is not back yet'); go(e, AFTER, FIRE); assert.ok(P.shots > 0);
});
test('in the air, running, sliding and crouched it goes as well; a roll lowers the arm and keeps the grenade', () => {
  for (const [a, more] of [['jump', {}], ['sprint', { ly: -1 }], ['slide', {}]]) { const e = site('factory', [0, 14, 0]), P = e.player; tap(e, 'grenade'); go(e, .4, more); go(e, .15, { ...more, pressed: [a] }); go(e, .3, { ...more, ...FIRE, pressed: ['fire'] }); go(e, .15, more); assert.equal(e.mode.heal.stock[FRAG], 0, a); }
  const e = site('factory', [0, 14, 0]), P = e.player, H = e.mode.heal; tap(e, 'grenade'); go(e, .4); go(e, .3, { ...FIRE, pressed: ['fire'] }); go(e, .2, { ...FIRE, pressed: ['roll'], ly: -1 }); assert.equal(P.state, 'roll'); assert.equal(P.nade.arm, 0); go(e, 1); assert.equal(H.stock[FRAG], 1, 'let go in the roll: not thrown'); assert.ok(P.nade);
  go(e, .3, { ...FIRE, pressed: ['fire'] }); go(e, .9, { ...FIRE, pressed: ['roll'], ly: -1 }); assert.ok(P.nade.arm > .1, 'still held: the arm goes back again'); go(e, .3); assert.equal(H.stock[FRAG], 0);
});
test('taking one breaks a reload off without its sign, and the throw of an Anvil shot goes on below it', () => {
  const e = site(), P = e.player; P.ammo[P.weapon] = 0; tap(e, 'reload'); go(e, .5); assert.ok(loadOf(P)); tap(e, 'grenade'); assert.equal(P.reload, 0); assert.equal(loadOf(P), null); go(e, .5); tap(e, 'grenade'); go(e, .3); assert.equal(P.load, null); assert.equal(P.ammo[P.weapon], 0);
  tap(e, 'swap'); go(e, 1); tap(e, 'fire', { fire: true }); go(e, .03); const r = recoilOf(P); assert.ok(r.gun > .3, `${r.gun}`); const twin = site(), Q = twin.player; tap(twin, 'swap'); go(twin, 1); tap(twin, 'fire', { fire: true }); go(twin, .03); tap(e, 'grenade'); tap(twin, 'jump'); go(e, .2); go(twin, .2); assert.deepEqual(recoilOf(P), recoilOf(Q)); assert.ok(SWAP > 0);
});
test('a pause with the trigger held throws nothing, and with the wheel open uses nothing', () => {
  const e = site(), P = e.player, H = e.mode.heal; tap(e, 'grenade'); go(e, .4); go(e, .5, { ...FIRE, pressed: ['fire'] }); H.relax(); go(e, 1); assert.ok(P.nade); assert.equal(P.nade.arm, 0); assert.equal(H.stock[FRAG], 1); go(e, .3, { ...FIRE, pressed: ['fire'] }); go(e, .3); assert.equal(H.stock[FRAG], 0);
  P.hp = 30; go(e, .4, { ...HOLD, pressed: ['heal'] }); go(e, .1, { ...HOLD, ry: 1 }); assert.ok(H.open); H.relax(); go(e, .5); assert.ok(!H.open && !H.use && !P.lock);
});
test('no grenade left: it says so; a knockdown takes it out of the hand and gives the saved ones back', () => {
  const e = site(), P = e.player, m = e.mode, H = m.heal; H.stock[FRAG] = 0; tap(e, 'grenade'); assert.equal(P.nade.i, SMOKE, 'the other one instead'); tap(e, 'grenade'); H.stock[SMOKE] = 0; e.events.length = 0; tap(e, 'grenade'); assert.equal(P.nade, null); assert.ok(names(e).includes('healNo'));
  H.stock[SMOKE] = 1; tap(e, 'grenade'); m.killer = null; m.wound(999, { x: 0, z: 0, vx: 0, vz: 0, by: null }); go(e, .1); assert.equal(P.nade, null); go(e, 2); assert.deepEqual([H.stock[FRAG], H.stock[SMOKE]], [1, 1]);
});
test('the older rooms keep the wheel of four and have no grenades', () => {
  const e = new Engine(defaultSettings()), m = new Rooms(e, { rand: rng(2) }); m.t = 1; assert.equal(m.heal.stock.length, 4); e.foes = []; tap(e, 'grenade'); assert.equal(e.player.nade, null); for (let i = 0; i < 300; i++) assert.ok(m.thing() < 4);
});
test('the button is new: a saved layout keeps its own, and gets this one only if D-pad up is free', async () => {
  const saved = q => { const d = defaults(); delete d.actions.grenade; Object.assign(d.actions, q); return { v: 2, pads: { mine: d } }; }, load = async (data, n) => { globalThis.localStorage = { getItem: () => JSON.stringify(data), setItem() {} }; return (await import(`../js/store.js?${n}`)).store.profile('mine').actions; };
  const a = await load(saved({}), 1); assert.deepEqual(a.grenade, { k: 'b', i: 12 }); assert.deepEqual(a.heal, { k: 'b', i: 4 }); const b = await load(saved({ jump: { k: 'b', i: 12 } }), 2); assert.equal(b.grenade, null); assert.deepEqual(b.jump, { k: 'b', i: 12 }); delete globalThis.localStorage;
});
test('no button is judged by what happens with a grenade in the hand', () => {
  const e = site(), m = e.mode; assert.ok(!m.metered('grenade') && !m.metered('heal')); assert.ok(m.metered('swap') && !m.occupied); tap(e, 'grenade'); assert.ok(!m.metered('swap') && !m.metered('reload') && m.metered('jump')); assert.ok(m.occupied);
});
