/* node --test tests/weapons.test.mjs   the four guns: which two are carried, cones, the shotgun, the rifle, reloads broken off. No Chrome. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine, FREE, DROP } from '../js/core/engine.js';
import { Rooms } from '../js/modes/rooms.js';
import { harm } from '../js/modes/versus.js';
import { Foe } from '../js/core/foe.js';
import { GUNS, STITCHER, ANVIL, TORO, FERRO, HEALTH, SHIELD, damageOf, slotsOf, wound } from '../js/core/combat.js';
import { SWAP, spreadOf, loadOf } from '../js/core/player.js';
import { pumpOf } from '../js/core/recoil.js';
import { cleanSettings, defaultSettings, SETTINGS } from '../js/core/settings.js';
import { figure } from '../js/figure.js';
import { BONE } from '../js/bones.js';
import { rng } from '../js/core/util.js';

const H = 1 / 240, idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] };
const go = (e, sec, input = {}, each) => { for (let i = 0, n = Math.round(sec / H); i < n; i++) { e.frame(H, { ...idle, ...input, pressed: i ? [] : input.pressed || [] }); each?.(i * H); } };
/* an empty hall, the player looks along it with this gun */
function hall(gun, settings = {}, seed = 7) {
  const e = new Engine({ ...defaultSettings(), ...settings }); new Rooms(e, { rand: rng(seed) }); go(e, 3.25); const m = e.mode; m.window = m.progress = m.collect = () => {}; m.level.solid = [{ x0: -60, x1: 60, z0: -160, z1: -159, y0: -1, y1: 4 }]; e.foes = []; e.player.p = { x: 0, y: 0, z: -90 }; e.face(0); if (gun !== undefined) e.player.weapon = gun; go(e, .1); return e;
}
const stand = (e, far, x = 0) => { const f = new Foe('camper', { x, z: -90 - far, out: { x, z: -90 - far } }, rng(1), { x: 0, z: -90 }); f.step = () => {}; e.foes.push(f); return f; };
const aim = (e, f) => { const { cam: c, player: P } = e; P.yaw = Math.atan2(f.p.x - c.x, c.z - f.p.z); P.pitch = Math.atan2(1.1 - c.y, Math.hypot(f.p.x - c.x, f.p.z - c.z)); };
const shots = e => e.events.filter(q => q.name === 'shot'), fire = { held: { fire: true }, pressed: ['fire'] };

test('two of the four guns are carried, chosen in the settings; the swap goes between them', () => {
  const names = SETTINGS.find(s => s.id === 'gun1'); GUNS.forEach((g, i) => assert.equal(names.show(i), g.name)); assert.equal(names.max, GUNS.length - 1);
  for (const [gun1, gun2] of [[STITCHER, ANVIL], [TORO, FERRO], [FERRO, STITCHER]]) { const e = hall(undefined, { gun1, gun2 }), P = e.player; assert.equal(P.weapon, gun1); for (const want of [gun2, gun1]) { go(e, SWAP + .1, { pressed: ['swap'] }); assert.equal(P.weapon, want); } }
  assert.deepEqual(slotsOf({ gun1: ANVIL, gun2: ANVIL }), [ANVIL, STITCHER]); assert.deepEqual(slotsOf({}), [STITCHER, ANVIL]); assert.deepEqual(slotsOf({ gun1: 9, gun2: '__proto__' }), [STITCHER, ANVIL]);
  for (let i = 0; i < 4; i++) { const s = cleanSettings({ gun1: i, gun2: i }); assert.notEqual(s.gun1, s.gun2); } assert.deepEqual(slotsOf(cleanSettings(null)), [STITCHER, ANVIL], 'an old save has the old two');
});
test('other guns chosen during a run come at once; one that stays in the hand is not touched', () => {
  const e = hall(), P = e.player; P.ammo[STITCHER] = 7; e.s.gun2 = TORO; e.mode.carry(); assert.deepEqual([P.weapon, P.ammo[STITCHER], P.other], [STITCHER, 7, TORO]); go(e, .5, { pressed: ['reload'] }); e.s.gun1 = FERRO; e.mode.carry(); assert.deepEqual([P.weapon, P.reload, loadOf(P)], [FERRO, 0, null]);
});
test('crouched every gun is a little more exact, from the hip and aimed', () => {
  for (const gun of [STITCHER, ANVIL, TORO, FERRO]) for (const held of [{}, { aim: true }]) { const e = hall(gun), P = e.player; go(e, .6, { held }); const up = spreadOf(P); go(e, .6, { held, pressed: ['slide'] }); assert.ok(P.crouched); const k = spreadOf(P) / up; assert.ok(k > .7 && k < .9, `${GUNS[gun].name}: ${k}`); }
});
test('going down the cone closes little by little, as the circle shows it', () => {
  const e = hall(TORO), P = e.player, seen = [spreadOf(P)]; go(e, .6, { pressed: ['slide'] }, () => seen.push(spreadOf(P))); assert.ok(new Set(seen.map(v => v.toFixed(4))).size > 8); seen.forEach((v, i) => assert.ok(!i || v <= seen[i - 1] + 1e-9)); assert.ok(Math.abs(seen.at(-1) / seen[0] - .8) < .001);
});
test('the Stitcher is for near and middle distances: a burst holds at 10 m and scatters at 25 m, aimed as well', () => {
  const share = (far, held) => { let n = 0, hit = 0; for (let s = 1; s < 9; s++) { const e = hall(STITCHER, {}, s), P = e.player; go(e, .6, { held }); const f = stand(e, far); f.hp = 1e9; e.events = []; for (let i = 0; i < 360; i++) { P.punch.x = P.punch.y = 0; aim(e, f); e.frame(H, { ...idle, held: { ...held, fire: true } }); } n += shots(e).length; hit += shots(e).filter(q => q.hit).length; } return hit / n; };
  const near = share(6, {}), hip = share(15, {}), aimed = share(10, { aim: true }), far = share(25, { aim: true }); assert.ok(near > .95 && aimed > .9, `${near} ${aimed}`); assert.ok(hip < .82 && far < .82 && far > .4, `${hip} ${far}`);
});
test('Il Toro: nine pellets, one event and one shot in the numbers, three loads for somebody with a shield, two without', () => {
  const kill = shield => { const e = hall(TORO), P = e.player, f = stand(e, 3); f.shield = shield; let n = 0; while (!(f.dead > 0) && n < 9) { aim(e, f); P.cool = 0; go(e, H, fire); go(e, .3); P.pitch = 0; n++; } return [n, e]; };
  const [n, e] = kill(SHIELD); assert.equal(n, 3); assert.equal(kill(0)[0], 2); const all = shots(e); assert.equal(all.length, 3); assert.ok(all.every(q => q.more.length === 8 && q.hit && !q.head)); assert.deepEqual([e.mode.fired, e.mode.landed, e.mode.kills], [3, 3, 1]);
  const body = { hp: HEALTH, shield: 0 }; wound(body, damageOf(TORO, false) * 9); assert.equal(body.hp, 37); assert.equal(damageOf(TORO, true), damageOf(TORO, false), 'a head is worth no more');
});
test('Il Toro: half of the damage is lost on the way, and few pellets get far', () => {
  assert.deepEqual([0, 6, 13, 20, 60].map(d => damageOf(TORO, false, d)), [7, 7, 5.25, 3.5, 3.5]); for (const gun of [STITCHER, ANVIL, FERRO]) assert.equal(damageOf(gun, false, 50), GUNS[gun].damage);
  const cost = far => { let sum = 0; for (let s = 1; s < 21; s++) { const e = hall(TORO, {}, s); go(e, .6, { held: { aim: true } }); const f = stand(e, far); f.hp = 1000; f.shield = 0; aim(e, f); go(e, H, { ...fire, held: { fire: true, aim: true } }); sum += 1000 - f.hp; } return sum / 20; }; const [a, b, c] = [4, 10, 25].map(cost); assert.ok(a > 60 && b < 56 && b > 44 && c < 20, `${a} ${b} ${c}`);
});
test('Il Toro: one load can meet two people, walls stop it, a miss is a miss', () => {
  const e = hall(TORO), a = stand(e, 6, -.45), b = stand(e, 6, .45); a.hp = b.hp = 1e9; a.shield = b.shield = 0; aim(e, { p: { x: 0, z: -96 } }); go(e, H, fire); assert.ok(a.hp < 1e9 && b.hp < 1e9); assert.deepEqual([e.mode.fired, e.mode.landed], [1, 1]);
  const w = hall(TORO), f = stand(w, 6); w.mode.level.solid.push({ x0: -9, x1: 9, z0: -94, z1: -93.8, y0: -1, y1: 4 }); aim(w, f); go(w, H, fire); assert.equal(f.shield, SHIELD); assert.deepEqual([w.mode.fired, w.mode.landed], [1, 0]); assert.equal(shots(w)[0].hit, false);
});
test('shell by shell: what is in stays in, the trigger breaks a reload off and gets no round for nothing, with the revolver as well', () => {
  for (const gun of [TORO, ANVIL]) { const { rounds: R, mag, reload } = GUNS[gun]; assert.ok(Math.abs(R.first + R.each * (mag - 1) + R.shut - reload) < .06);
    const e = hall(gun), P = e.player; P.ammo[gun] = 1; go(e, R.first + R.each + .05, { pressed: ['reload'] }); assert.equal(P.ammo[gun], 3); go(e, R.shut + .1, { pressed: ['fire'] }); assert.equal(P.ammo[gun], 2, `${GUNS[gun].name}: three were in, one is out`); assert.equal(P.shots, 1); assert.equal(P.reload, 0);
    const q = hall(gun), Q = q.player; Q.ammo[gun] = 1; go(q, .5, { pressed: ['reload'] }); go(q, R.shut + .1, { pressed: ['fire'] }); assert.deepEqual([Q.ammo[gun], Q.shots], [0, 1], 'before the first round nothing was gained'); Q.cool = 0; go(q, reload + .1, { pressed: ['reload'] }); assert.equal(Q.ammo[gun], mag, 'the next one is whole again'); }
});
test('the pump goes back once between two shots and once after a reload from empty, the other hand goes with it', () => {
  const e = hall(TORO), P = e.player, pose = {}, strokes = (sec, input) => { let n = 0, was = 0, off = 0; go(e, sec, input, () => { const k = pumpOf(P); assert.ok(k >= 0 && k <= 1); if (was < .5 && k >= .5) n++; was = k; P.quiet = 0; figure(P, P.p, H, pose); const at = b => [3, 7, 11].map(i => pose.bones[b * 12 + i]), d = Math.hypot(...at(BONE.mag).map((v, i) => v - at(BONE.gun)[i])); off = Math.max(off, d); }); return [n, off > .07]; };
  assert.deepEqual(strokes(GUNS[TORO].every, fire), [1, true]); P.ammo[TORO] = 1; assert.deepEqual(strokes(GUNS[TORO].every + .1, fire), [0, false], 'nothing left to load'); assert.deepEqual(strokes(GUNS[TORO].reload + .1, { pressed: ['reload'] }), [1, true]); P.ammo[TORO] = 3; assert.equal(strokes(4, { pressed: ['reload'] })[0], 0);
});
test('Ferro: one round, exact when aimed, hits like the Anvil; empty it only clicks until the reload is pressed', () => {
  const e = hall(FERRO), P = e.player; go(e, .6, { held: { aim: true } }); const f = stand(e, 40); aim(e, f); go(e, H, { held: { aim: true, fire: true }, pressed: ['fire'] }); assert.equal(f.shield, SHIELD - 40); go(e, 1.6); assert.deepEqual([P.ammo[FERRO], P.reload], [0, 0]); go(e, .1, fire); assert.ok(e.events.some(q => q.name === 'empty')); assert.equal(P.shots, 1);
  go(e, .01, { pressed: ['reload'] }); let t = .01; while (P.shots < 2 && t < 4) { e.frame(H, { ...idle, held: { fire: true }, pressed: ['fire'] }); t += H; } assert.ok(Math.abs(t - GUNS[FERRO].reload) < .03, `${t}`); assert.equal(damageOf(FERRO, true), 100);
});
/* the same hall without a roof: `sky` says where */
const yard = (gun, sky = () => true, seed) => { const e = hall(gun, {}, seed); e.level.sky = sky; go(e, .6, { held: { aim: true } }); e.events = []; return e; }, trigger = { held: { aim: true, fire: true }, pressed: ['fire'] };
/* aims so much higher that the bullet lands where the dot would be without a drop */
const over = (e, f, gun) => { aim(e, f); const far = Math.hypot(f.p.x - e.cam.x, f.p.z - e.cam.z); e.player.pitch += DROP / 2 * (Math.max(0, far - FREE) / GUNS[gun].speed) ** 2 / far; };
const landed = e => e.events.filter(q => q.name === 'arrive'), wait = (e, f) => { let t = 0; const had = f.hp + f.shield; while (f.hp + f.shield === had && t < 2) { go(e, H, { held: { aim: true } }); t += H; } return t; };
test('under the open sky a bullet takes time beyond the first metres, more the farther it is, and arrives once', () => {
  for (const gun of [STITCHER, ANVIL, FERRO]) {
    const near = yard(gun), a = stand(near, FREE - 3); aim(near, a); go(near, H, trigger); assert.ok(a.shield < SHIELD, 'near: at once'); assert.equal(near.bullets.length, 0);
    const times = [35, 55].map(far => { const e = yard(gun), f = stand(e, far); over(e, f, gun); go(e, H, trigger); assert.equal(f.shield, SHIELD, 'not there yet'); assert.equal(shots(e)[0].hit, false); assert.deepEqual([e.mode.fired, e.mode.landed], [1, 0]); const t = wait(e, f), way = far - FREE; assert.ok(Math.abs(t - way / GUNS[gun].speed) < .03, `${GUNS[gun].name} ${far} m: ${t}`); assert.deepEqual([e.mode.fired, e.mode.landed, landed(e).length, landed(e)[0].hit, e.bullets.length], [1, 1, 1, true, 0]); return t; });
    assert.ok(times[1] > times[0] * 2 && times[1] < .3, `${times}`);
  }
});
test('indoors nothing has changed: under a roof every bullet is there at once, and a plan without open sky has none that fly', () => {
  for (const sky of [null, () => false]) { const e = yard(ANVIL, sky), f = stand(e, 50); aim(e, f); go(e, H, trigger); assert.equal(f.shield, SHIELD - 40); assert.equal(shots(e)[0].hit, true); assert.equal(e.bullets.length, 0); }
  const e = yard(ANVIL, (x, y, z) => z > -120), f = stand(e, 60); aim(e, f); go(e, H, trigger); const t = wait(e, f); assert.ok(Math.abs(t - 10 / GUNS[ANVIL].speed) < .03, `only the ten metres in the open cost time: ${t}`);
});
test('far away one aims ahead of a runner; a wall on the way stops the bullet, and a new start takes it away', () => {
  const run = lead => { const e = yard(ANVIL), f = stand(e, 55), v = 5, t = (55 - FREE) / GUNS[ANVIL].speed; f.step = h => { f.p.x += v * h; }; aim(e, { p: { x: lead * v * t, z: f.p.z } }); go(e, H, trigger); go(e, .5); return f.shield < SHIELD; }; assert.equal(run(0), false); assert.equal(run(1), true);
  const e = yard(FERRO), f = stand(e, 50); e.level.solid.push({ x0: -9, x1: 9, z0: -130, z1: -129.8, y0: -1, y1: 4 }); aim(e, f); go(e, H, trigger); go(e, .4); assert.equal(f.shield, SHIELD); assert.deepEqual(landed(e).map(q => q.hit), [false]); assert.ok(Math.abs(landed(e)[0].to.z + 129.8) < .3); assert.deepEqual([e.mode.fired, e.mode.landed], [1, 0]);
  const again = yard(ANVIL); stand(again, 55); go(again, H, trigger); assert.equal(again.bullets.length, 1); again.mode.stand({ x: 0, y: 0, z: -90 }, 0); assert.equal(again.bullets.length, 0);
});
test('a bullet falls on its way: the reticle is true up to the first metres, then it lands lower, the slower the gun the more', () => {
  const low = (gun, far) => { const e = yard(gun); e.level.solid.push({ x0: -30, x1: 30, z0: -91 - far, z1: -90 - far, y0: -20, y1: 20 }); e.player.arms = GUNS.map(g => ({ ...g, hip: 1e-9, aimed: 1e-9, pellets: 0 })); e.player.pitch = 0; go(e, H); const { y } = e.cam; go(e, H, trigger); const s = shots(e)[0]; go(e, 1); return y - (landed(e)[0] || s).to.y; };
  for (const gun of [STITCHER, ANVIL, TORO, FERRO]) { assert.ok(Math.abs(low(gun, FREE - 4)) < 1e-6, 'near: none'); for (const far of [35, 55]) { const e = yard(gun), want = DROP / 2 * ((far + e.cam.z + 90 - FREE) / GUNS[gun].speed) ** 2, is = low(gun, far); assert.ok(Math.abs(is - want) < want * .06 + .01, `${GUNS[gun].name} at ${far} m: ${is}, ${want}`); } }
  assert.ok(low(TORO, 55) > low(STITCHER, 55) && low(STITCHER, 55) > low(FERRO, 55) * 2); assert.ok(low(STITCHER, 40) > .15 && low(STITCHER, 55) < 1);
  const head = up => { const e = yard(FERRO), f = stand(e, 55); f.skull ??= { x: 0, y: 1.55, z: f.p.z, r: .14 }; aim(e, f); const far = Math.hypot(f.skull.x - e.cam.x, f.skull.z - e.cam.z); e.player.pitch = Math.atan2(f.skull.y - e.cam.y + up, far); go(e, H, trigger); go(e, .5); return !!landed(e)[0]?.head; }, need = DROP / 2 * ((55 - FREE) / GUNS[FERRO].speed) ** 2; assert.equal(head(0), false, 'the dot on the head hits lower'); assert.equal(head(need), true, 'aimed higher it is a head shot');
});
test('Il Toro in the open: the pellets of a shot are one hit in the numbers, and cost about what they cost at once', () => {
  let slow = 0, quick = 0; for (let s = 1; s < 13; s++) { const cost = sky => { const e = yard(TORO, sky, s), f = stand(e, 26); f.hp = 1000; f.shield = 0; aim(e, f); go(e, H, trigger); go(e, 1); assert.ok(e.mode.fired === 1 && e.mode.landed <= 1); assert.equal(e.bullets.length, 0); return 1000 - f.hp; }; slow += cost(() => true); quick += cost(null); } assert.ok(Math.abs(slow / quick - 1) < .15, `${slow} ${quick}: the fall moves a pellet or two`);
});
test('the picture: the barrel of the rifle drops for the reload and comes back', () => {
  const e = hall(FERRO), P = e.player, pose = {}, turned = () => { const M = pose.bones, z = b => [2, 6, 10].map(i => M[b * 12 + i]), a = z(BONE.gun), b = z(BONE.mag); return Math.acos(Math.min(1, a.reduce((s, v, i) => s + v * b[i], 0))); }; P.ammo[FERRO] = 0; let most = 0; go(e, GUNS[FERRO].reload + .1, { pressed: ['reload'] }, () => { figure(P, P.p, H, pose); most = Math.max(most, turned()); }); assert.ok(most > .5); assert.ok(turned() < .001);
});
test('against a friend: pellets and distance count, nonsense does not', () => {
  const n = q => harm({ by: 'gun', weapon: TORO, ...q })?.n; assert.equal(n({ hits: 9, far: 3 }), 63); assert.equal(n({ hits: 9, far: 20 }), 31.5); assert.equal(n({ hits: 900, far: -5 }), 63); assert.equal(n({ hits: 'x', far: null }), 7); assert.equal(harm({ by: 'gun', weapon: STITCHER, hits: 30 }).n, 6.5);
});
