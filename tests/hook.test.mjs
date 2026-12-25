/* node --test tests/hook.test.mjs   the snap hook: out of the wheel, the shot, the pull, letting go, what it does not hold on to, its charge, the other player. No Chrome. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Site } from '../js/modes/site.js';
import { Proving } from '../js/modes/proving.js';
import { ITEMS, HOOK, nearest, sectors } from '../js/core/heal.js';
import { SNAP } from '../js/core/rope.js';
import { buried, setLevel } from '../js/core/world.js';
import { close } from '../js/core/site.js';
import { Mate, pack, unpack } from '../js/core/mate.js';
import { figure } from '../js/figure.js';
import { Snap } from '../js/snap.js';
import { VIEWS } from '../tools/look.mjs';
import { rng } from '../js/core/util.js';
import { SITES } from '../js/core/sites.js';

const idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] };
/* a map with open gates and nobody in it; at: x, v, y, degrees */
const site = (place, [x, v, y, yaw = 0], pitch = 0) => { const e = new Engine(defaultSettings()), m = new (place === 'proving' ? Proving : Site)(e, { rand: rng(3), level: 3, place }); m.t = 1; for (const g of m.level.gates) { g.open = true; g.k = 1; } close(m.level); m.nav.gates(); e.foes = []; m.progress = () => {}; e.player.p = { x, y, z: -v }; e.snap(); e.face(yaw * Math.PI / 180); go(e, .1); e.player.pitch = pitch * Math.PI / 180; go(e, .2); return e; };
const go = (e, sec, input = {}, fps = 120) => { for (let i = 0; i < Math.round(sec * fps); i++) e.frame(1 / fps, { ...idle, ...input, pressed: i ? [] : input.pressed || [] }); return e.player; };
const tap = (e, a, held = {}) => go(e, 1 / 120, { pressed: [a], held }), told = (e, name) => e.events.filter(q => q.name === name);
/* the hall of the factory: up to its roof, 60 degrees above the floor */
const HALL = [0, 13, 0, 0], hall = (pitch = 60, yaw = 0) => { const e = site('factory', [...HALL.slice(0, 3), yaw], pitch); e.mode.hook.take(); go(e, .5); e.events.length = 0; return e; };

test('the wheel has seven places, the old ones where they were; the hook goes into the hand, nothing is used up, a tap of the button still heals', () => {
  assert.deepEqual([0, 90, 180, 270, 45, 315, 135].map(d => nearest(d, 7)), [0, 1, 2, 3, 4, 5, HOOK]); assert.ok(Math.abs(sectors(7).reduce((a, [, from, to]) => a + to - from, 0) - 360) < 1e-9);
  const e = site('factory', HALL), P = e.player, H = e.mode.heal, last = H.last; go(e, .4, { held: { heal: true }, pressed: ['heal'] }); assert.ok(H.open); go(e, .1, { held: { heal: true }, rx: .7, ry: .7 }); assert.equal(H.pick, HOOK); go(e, .1); assert.ok(P.hook); assert.ok(P.bare, 'the gun is on the back'); assert.equal(H.last, last); assert.equal(ITEMS[HOOK].nade, undefined);
  const gun = P.weapon; tap(e, 'swap'); go(e, 1); assert.equal(P.hook, null); assert.equal(P.bare, false, 'the gun comes back'); assert.equal(P.weapon, gun); const n = P.shots; tap(e, 'fire', { fire: true }); assert.equal(P.shots, n + 1, 'and shoots');
});
test('a shot: the gun is silent, a moment later the rope pulls, she comes there and falls again; half of the charge is gone and comes back', () => {
  const e = hall(), P = e.player, H = e.mode.hook, shots = P.shots, y = P.p.y; assert.equal(H.aim().why, ''); tap(e, 'fire', { fire: true }); assert.equal(P.shots, shots); assert.ok(P.hook.line); assert.ok(Math.abs(H.charge - .5) < 1e-6);
  go(e, SNAP.wait - .1); assert.ok(P.p.y - y < .02, 'not yet'); const end = { ...P.hook.line.to }; let high = 0, t = 0; for (; t < 3 && P.hook.line; t += 1 / 60) { go(e, 1 / 60); high = Math.max(high, P.p.y); } assert.ok(t < 1.6, `${t.toFixed(2)} s on the rope`); assert.ok(end.y - high < 3, `${high.toFixed(1)} of ${end.y.toFixed(1)} m`); assert.deepEqual(['hook', 'hookOn', 'hookPull', 'hookOff'].map(n => told(e, n).length), [1, 1, 1, 1]);
  go(e, 3); assert.ok(P.grounded); assert.ok(P.p.y < 1); assert.equal(P.flung, null); go(e, 14); assert.equal(H.charge, 1);
});
test('aim lets go at any time and she keeps her speed; before the pull it only brings the hook back', () => {
  const e = hall(25, 60), P = e.player; assert.equal(e.mode.hook.aim().why, ''); tap(e, 'fire'); go(e, .3); tap(e, 'aim', { aim: true }); assert.equal(P.hook.line, null); assert.equal(told(e, 'hookOff')[0].why, 'let'); go(e, 1); assert.ok(P.speed < .1);
  tap(e, 'fire'); go(e, SNAP.wait + .05); for (let i = 0; i < 60 && P.hook.line && Math.hypot(P.v.x, P.v.z) < 6; i++) go(e, 1 / 60); assert.ok(P.hook.line?.pulls); const v = Math.hypot(P.v.x, P.v.z); assert.ok(v > 5, `${v.toFixed(1)} m/s`); tap(e, 'aim', { aim: true }); go(e, .1, { held: { aim: true } }); assert.ok(Math.hypot(P.v.x, P.v.z) > v * .9, 'a leap'); assert.ok(P.ads < .05, 'the same press does not aim'); go(e, 2); assert.ok(P.grounded);
});
test('out of reach, too near and glass: it says why, costs nothing and stays in the hand; without charge too', () => {
  const e = hall(), P = e.player, H = e.mode.hook, real = H.aim.bind(H); for (const why of ['far', 'near', 'slips']) { H.aim = () => ({ ...real(), why }); tap(e, 'fire'); assert.equal(P.hook.line, null); assert.equal(H.charge, 1); assert.equal(told(e, 'hookNo').at(-1).why, why); go(e, .5); } H.aim = real;
  H.charge = .49; tap(e, 'fire'); assert.equal(P.hook.line, null); assert.equal(told(e, 'hookNo').at(-1).why, 'empty'); P.pitch = -1.4; go(e, .05); assert.equal(H.aim().why, 'near', 'at her own feet');
  let glass = 0; for (const place of ['quay', 'institute']) for (const V of Object.values(VIEWS[place])) for (let yaw = 0; yaw < 360; yaw += 30) if (!glass) { const e = site(place, [V[0], V[1], V[2], yaw]); glass += e.mode.hook.aim().why === 'slips'; } assert.ok(glass, 'some pane is looked at');
});
test('an edge on the way is caught without the stick; a hit that knocks her down takes the hook out of the hand', () => {
  let up = 0; for (const [name, V] of Object.entries(VIEWS.factory)) for (const pitch of [5, 15, 25]) { const e = site('factory', V, pitch), H = e.mode.hook; H.take(); go(e, .4); if (H.aim().why) continue; tap(e, 'fire'); for (let t = 0; t < 3; t += 1 / 30) { go(e, 1 / 30); if (e.player.state === 'climb') { up++; assert.equal(e.player.hook.line, null, name); break; } } } assert.ok(up >= 2, `${up} edges`);
  const e = hall(), P = e.player; tap(e, 'fire'); go(e, 1.2); assert.ok(P.hook.line.pulls); P.down = 1; go(e, .05); assert.equal(P.hook, null); assert.equal(P.flung, null);
});
test('on every map: the rope never pulls her or the camera into a wall and always lets go', () => {
  for (const { id } of SITES) { const r = rng(5), views = Object.values(VIEWS[id] || { a: [0, 2, 0] }); let shots = 0; for (let i = 0; i < 12; i++) { const V = views[Math.floor(r() * views.length)], e = site(id, [V[0], V[1], V[2], r() * 360], r() * 100 - 35), P = e.player, H = e.mode.hook; H.take(); go(e, .35); if (H.aim().why) continue; shots++; tap(e, 'fire');
    for (let t = 0; t < 5; t += 1 / 60) { go(e, 1 / 60, { ly: i % 2 ? -1 : 0 }); setLevel(e.level); const where = `${id} ${i} at ${t.toFixed(2)}`; if (P.state === 'run') assert.ok(!buried({ x: P.p.x, y: P.p.y + .9, z: P.p.z }), where); assert.ok(!buried(e.cam), `the camera, ${where}`); } assert.equal(P.hook.line, null, `${id} ${i} still hangs`); } assert.ok(shots > 2, `${id}: ${shots}`); }
});
test('the pose: the launcher is in the right hand and points along the rope; without the hook there is none', () => {
  const e = hall(35), P = e.player, pose = {}, draw = n => { for (let i = 0; i < n; i++) { go(e, 1 / 60); figure(P, P.p, 1 / 60, pose); } }; draw(40); assert.ok(pose.tool); tap(e, 'fire'); draw(30); const { to } = P.hook.line, d = [to.x, to.y, to.z].map((v, i) => v - pose.tool.mouth[i]), l = Math.hypot(...d); assert.ok(d.reduce((a, v, i) => a + v / l * pose.tool.dir[i], 0) > .98, 'along the rope'); assert.ok([...pose.tool.at, ...pose.tool.mouth].every(Number.isFinite)); const hand = Math.hypot(pose.tool.at[0] - P.p.x, pose.tool.at[2] - P.p.z); assert.ok(hand < .8 && pose.tool.at[1] - P.p.y > 1.1, 'in the raised hand');
  tap(e, 'swap'); draw(40); assert.equal(pose.tool, null);
});
test('the other player sees the hook, the rope and where it holds; nonsense is no packet', () => {
  const e = hall(), P = e.player, M = new Mate(), wire = q => JSON.parse(JSON.stringify(q)); let t = 5; const run = n => { for (let i = 0; i < n; i++, t += 1 / 60) { go(e, 1 / 60); M.take(wire(pack(P, t)), t); M.step(1 / 60, t); } }; run(20); assert.ok(M.hook && !M.hook.line); tap(e, 'fire'); run(20); assert.ok(M.hook.line && !M.hook.line.pulls); for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(M.hook.line.to[k] - P.hook.line.to[k]) < .01); run(48); assert.ok(M.hook.line.pulls);
  figure(M, M.p, 1 / 60, {}); tap(e, 'swap'); run(30); assert.equal(M.hook, null);
  const good = pack(P, t); assert.ok(unpack(good)); for (const bad of [-2, 3, .5, NaN]) { P.hook = null; const a = pack(P, t), b = (P.hook = { t: 1, line: null }, pack(P, t)), i = a.findIndex((v, k) => v === -1 && b[k] === 0); assert.ok(i >= 0); a[i] = bad; assert.equal(unpack(a), null, String(bad)); }
});
test('the picture: launcher, rope from its mouth to the place it holds, the hook home again; every number is finite, the ring only while it would hold', () => {
  const e = hall(), P = e.player, pose = {}, S = new Snap({ mesh: o => ({ n: o.length }) }, 'cap'), draw = () => { go(e, 1 / 60); figure(P, P.p, 1 / 60, pose); const items = []; S.draw(items, P.hook, pose.tool, 1 / 60, [e.cam.x, e.cam.y, e.cam.z], 1, P.hook && !P.hook.line ? e.mode.hook.aim() : null, e.mode.hook.ready); for (const q of items) assert.ok([...(q.m || []), ...(q.a || []), ...(q.b || []), ...(q.r || [])].every(Number.isFinite)); return items; };
  let items; for (let i = 0; i < 30; i++) items = draw(); const rings = q => q.filter(i => i.mesh === S.mesh.ring).length, rope = q => q.filter(i => i.mesh === 'cap'); assert.equal(rings(items), 2); assert.equal(rope(items).length, 0); assert.ok(items.some(i => i.mesh === S.mesh.body) && items.some(i => i.mesh === S.mesh.shut));
  tap(e, 'fire'); for (let i = 0; i < 40; i++) items = draw(); const line = rope(items), { to } = P.hook.line; assert.ok(line.length > 4); assert.ok(Math.hypot(line.at(-1).b[0] - to.x, line.at(-1).b[1] - to.y, line.at(-1).b[2] - to.z) < .01); assert.deepEqual(line[0].a, pose.tool.mouth); assert.equal(rings(items), 0); assert.ok(items.some(i => i.mesh === S.mesh.open));
  for (let i = 0; i < 200; i++) items = draw(); assert.equal(P.hook.line, null); assert.equal(rope(items).length, 0); tap(e, 'swap'); for (let i = 0; i < 40; i++) items = draw(); assert.equal(items.length, 0);
});
