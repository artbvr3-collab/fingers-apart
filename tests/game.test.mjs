/* Whole runs without a screen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { Track } from '../js/modes/track.js';
import { Duel, Dodge } from '../js/modes/duel.js';
import { Hold } from '../js/modes/hold.js';
import { Precise } from '../js/modes/precise.js';
import { Balls, KIT, SMG, PISTOL } from '../js/modes/balls.js';
import { Rooms } from '../js/modes/rooms.js';
import { building, use, Nav, SIZE, CAMERA } from '../js/core/rooms.js';
import { ITEMS } from '../js/core/heal.js';
import { GUNS, STITCHER, ANVIL, HEALTH, SHIELD, damageOf, wound } from '../js/core/combat.js';
import { spreadOf, loadOf, READY, cameraOf } from '../js/core/player.js';
import { recoilOf } from '../js/core/recoil.js';
import { Foe, foeTune } from '../js/core/foe.js';
import { Free } from '../js/modes/free.js';
import { FEEL, SWAP, QUICK, HIP } from '../js/core/player.js';
import { floor, BLOCKS, HALF_X, HALF_Z, cast, clear } from '../js/core/world.js';
import { UNIT, defaultSettings, cleanSettings, upgrade, verticalFov } from '../js/core/settings.js';
import { taxTable } from '../js/core/tax.js';
import { rng } from '../js/core/util.js';
import { Bot, play } from './bot.mjs';

const idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] };
const fresh = (M = Free, o = {}) => { const e = new Engine(defaultSettings()); new M(e, { rand: rng(7), ...o }); return e; };
const go = (e, sec, input = {}, fps = 120) => { for (let i = 0; i < Math.round(sec * fps); i++) e.frame(1 / fps, { ...idle, ...input, pressed: i ? [] : input.pressed || [] }); return e.player; };

test('movement and look are the same at 30, 60, 144 and 500 frames a second', () => {
  const at = fps => { const e = fresh(); const script = [[.5, { ly: -1 }], [.5, { ly: -1, pressed: ['sprint'] }], [.5, { ly: -1, lx: .5, pressed: ['slide'] }], [.5, { lx: -1, rx: .6, pressed: ['jump'] }], [1, { ly: -1, rx: -.4, ry: .3, pressed: ['roll'] }]];
    for (const [s, i] of script) go(e, s, i, fps); const P = e.player; return [P.p.x, P.p.y, P.p.z, P.yaw, P.pitch]; };
  const want = at(240); for (const fps of [30, 60, 144, 500]) at(fps).forEach((v, i) => assert.ok(Math.abs(v - want[i]) < (fps === 30 ? .25 : .13), `${fps} fps, ${i}: ${v} vs ${want[i]}`));
});
test('look speed is what the settings say', () => {
  const S = defaultSettings(), e = fresh(); go(e, .5, { rx: 1 }); assert.ok(Math.abs(e.player.yaw - Math.PI * S.sensX * UNIT * .5 / 180) < .01);
  const f = fresh(); go(f, 1, { held: { aim: true } }); const y = f.player.yaw; go(f, .5, { rx: 1, held: { aim: true } }); assert.ok(Math.abs(f.player.yaw - y - Math.PI * S.sensX * UNIT * S.sensAds * .5 / 180) < .01);
});
test('jump, sprint, slide, roll do what they promise', () => {
  const e = fresh(), P = e.player, y = P.p.y; let top = 0; e.frame(1 / 240, { ...idle, pressed: ['jump'] }); for (let i = 0; i < 240; i++) { e.frame(1 / 240, idle); top = Math.max(top, P.p.y - y); } assert.ok(Math.abs(top - FEEL.jump) < .03, `${top}`); assert.ok(P.grounded);
  go(e, .6, { lx: 1 }); assert.ok(Math.abs(P.speed - FEEL.jog) < .05); const s = fresh(); go(s, .6, { ly: -1, pressed: ['sprint'] }); assert.ok(Math.abs(s.player.speed - FEEL.sprint) < .05, `${s.player.speed}`);
  go(s, .1, { ly: -1, pressed: ['slide'] }); assert.equal(s.player.state, 'slide'); assert.ok(s.player.speed > FEEL.sprint); go(s, 1.2, { ly: -1 }); assert.equal(s.player.state, 'run');
  const r = fresh(), x = r.player.p.x; go(r, .2, { lx: 1, pressed: ['roll'] }); assert.ok(r.player.dodging); go(r, .5); const d = r.player.p.x - x; assert.ok(Math.abs(d - FEEL.rollStand * FEEL.rollSide) < .1, `${d}`);
});
test('a press in the air is kept for the landing', () => { const e = fresh(); go(e, .6, { ly: -1, pressed: ['sprint'] }); go(e, .6, { ly: -1, pressed: ['jump'] }); assert.ok(!e.player.grounded); go(e, .25, { ly: -1, pressed: ['slide'] }); assert.equal(e.player.state, 'slide'); });
test('the crouch button slides only out of a sprint, otherwise it crouches and stands up', () => {
  for (const i of [{}, { ly: -1 }, { lx: 1 }]) { const e = fresh(), P = e.player; go(e, .5, i); go(e, .5, { ...i, pressed: ['slide'] }); assert.equal(P.state, 'run'); assert.equal(P.low, 1); assert.ok(P.tall < 1.15); assert.ok(P.speed <= FEEL.crouch + .01); go(e, .5, { ...i, pressed: ['slide'] }); assert.equal(P.low, 0); }
  const e = fresh(), P = e.player; go(e, .6, { ly: -1, pressed: ['sprint'] }); go(e, .1, { ly: -1, pressed: ['slide'] }); assert.equal(P.state, 'slide'); go(e, 1.1, { ly: -1 }); assert.equal(P.state, 'run'); assert.ok(P.low > .5, 'gets up, not at once'); go(e, .6, { ly: -1 }); assert.equal(P.low, 0); assert.ok(P.speed > FEEL.jog, 'and runs on');
});
test('a stance change is finished before the next: down, then up, in the time of both', () => {
  const e = fresh(), P = e.player; go(e, .5, { pressed: ['slide'] }); go(e, .1, { pressed: ['slide'] }); assert.ok(P.low > .4 && P.low < 1, 'getting up'); go(e, .21); let t = .31; go(e, 1 / 120, { pressed: ['slide'] }); assert.equal(P.state, 'run'); let least = 1;
  for (; P.low < 1 && t < 2; t += 1 / 120) { e.frame(1 / 120, idle); least = Math.min(least, P.low); } assert.ok(least < .05, 'all the way up first'); assert.ok(Math.abs(t - FEEL.crouchIn - FEEL.crouchOut) < .04, `${t}`);
});
/* a double press `gap` seconds apart, then to the end of the roll: metres and seconds of it */
const twice = (e, i = {}, gap = .15, after = i) => { const P = e.player; go(e, gap, { ...i, pressed: ['slide'] }); e.frame(1 / 240, { ...idle, ...i, pressed: ['slide'] }); const at = { ...P.p }; let t = 0; for (; P.state === 'roll' && t < 2; t += 1 / 240) e.frame(1 / 240, { ...idle, ...after }); return { far: Math.hypot(P.p.x - at.x, P.p.z - at.z), t }; };
test('a quick second press of crouch rolls: as far as the speed before it and the direction say', () => {
  const roll = (i, sprint, gap, back = i) => { const e = fresh(); if (i.ly > 0) e.player.p.z = 4; go(e, .6, { ...i, pressed: sprint ? ['sprint'] : [] }); const r = twice(e, back, gap); assert.ok(r.t > .5, 'rolled'); return { ...r, P: e.player, e }; }, F = { ly: -1 };
  const stand = roll({}), jog = roll(F), run = roll(F, true), side = roll({ lx: 1 }), back = roll({ ly: 1 }); if (process.env.SHOW) console.log(Object.entries({ stand, jog, run, side, back }).map(([k, r]) => `${k} ${r.far.toFixed(2)} m ${r.t.toFixed(2)} s, ends at ${r.P.speed.toFixed(1)}`).join('\n'));
  for (const [r, far] of [[stand, FEEL.rollStand], [jog, FEEL.rollJog], [run, FEEL.rollSprint]]) assert.ok(Math.abs(r.far - far) < .1, `${r.far}`); for (const r of [stand, jog]) assert.ok(Math.abs(r.t - FEEL.roll) < .02); assert.ok(run.far > jog.far * 1.3 && jog.far > stand.far, 'longer out of a sprint'); assert.ok(Math.abs(run.t - FEEL.rollLong) < .03, `${run.t}`);
  assert.ok(Math.abs(side.far / jog.far - .9) < .03 && Math.abs(back.far / jog.far - .8) < .03, `${side.far} ${back.far}`);
  const { e, P } = run; let slow = 9; for (let i = 0; i < 60; i++) { e.frame(1 / 240, { ...idle, ...F }); slow = Math.min(slow, P.speed); } assert.ok(slow > FEEL.sprint * .8 && P.speed > FEEL.sprint - .1 && P.running, `the sprint goes on: ${slow}, ${P.speed}`);
  slow = 9; for (let i = 0; i < 90; i++) { jog.e.frame(1 / 240, { ...idle, ...F }); slow = Math.min(slow, jog.P.speed); } assert.ok(slow > FEEL.jog * .85 && slow < FEEL.jog + .1, `${slow}`); assert.equal(jog.P.low, 0);
});
test('after a double press one stands, unless crouch is held or the ceiling is low', () => {
  const e = fresh(), P = e.player; go(e, .3); const z = P.p.z; twice(e, { lx: .1 }); assert.ok(P.p.z < z - FEEL.rollStand * .9 && Math.abs(P.p.x) < .2, 'a drifting stick does not aim it'); go(e, .4); assert.deepEqual([P.low, P.want], [0, 0]); go(e, .5, { pressed: ['slide'] }); assert.equal(P.low, 1); twice(e); go(e, .4); assert.deepEqual([P.low, P.want], [0, 0], 'out of a crouch as well');
  go(e, .4); twice(e, {}, .15, { held: { slide: true } }); go(e, .4, { held: { slide: true } }); go(e, .4); assert.deepEqual([P.low, P.want], [1, 1]);
  const r = bare(inside(), [{ x0: -9, x1: 9, z0: -99, z1: -91.5, y0: SIZE.under, y1: 4 }]), Q = r.player; go(r, .5, { ly: -1 }); twice(r, { ly: -1 }); assert.ok(Q.p.z < -92, `${Q.p.z}`); for (let i = 0; i < 120; i++) { go(r, 1 / 60); assert.ok(Q.tall < SIZE.under); }
});
test('one press after the time is up is no roll; between two rolls there is a pause, and the press waits', () => {
  const e = fresh(), P = e.player; go(e, FEEL.double + .02, { pressed: ['slide'] }); go(e, .1, { pressed: ['slide'] }); assert.equal(P.state, 'run'); assert.equal(P.want, 0); go(e, 1); twice(e); assert.equal(P.state, 'run'); go(e, .05, { pressed: ['slide'] }); go(e, .05, { pressed: ['slide'] }); assert.equal(P.state, 'run'); let t = .1; for (; P.state === 'run' && t < 1; t += 1 / 240) e.frame(1 / 240, idle); assert.ok(Math.abs(t - FEEL.rollPause) < .02, `${t}`);
  /* rolling all the time is no faster than running */
  const way = (sprint, rolls) => { const e = fresh(), P = e.player; go(e, .4, { ly: -1, pressed: sprint ? ['sprint'] : [] }); let d = 0; for (let i = 0; i < 480; i++) { P.p.z = 14; const z = P.p.z; e.frame(1 / 240, { ...idle, ly: -1, pressed: rolls ? ['roll'] : [] }); d += z - P.p.z; } return d / 2; }; if (process.env.SHOW) console.log('m/s', way(true), way(true, true), way(false), way(false, true)); assert.ok(way(true, true) < way(true) * 1.01);
  const air = fresh(), Q = air.player; go(air, .5, { pressed: ['jump'] }); assert.ok(!Q.grounded); for (; Q.v.y > -5;) air.frame(1 / 240, idle); go(air, .06, { pressed: ['slide'] }); go(air, .05, { pressed: ['slide'] }); go(air, .3); assert.equal(Q.state, 'roll', 'pressed twice before the landing');
});
test('commands: the double press answers “roll” and is measured as one press, a single one is a mistake, “crouch” takes both', () => {
  const ask = (action, gaps) => { const e = fresh(Track), m = e.mode; go(e, 3.5); m.next = 99; m.judge.call(action, m.t, 2); go(e, .3); for (const g of gaps) go(e, g, { pressed: ['slide'] }); const n = m.judge.open; go(e, 1); return [m.verdict?.kind === 'aim' ? 'ok' : m.verdict?.kind, n, Object.fromEntries(Object.entries(m.meter.finish().acts).map(([k, a]) => [k, a.moved + a.n > 0 || a.n]))]; };
  const [a, , metered] = ask('roll', [.15, .1]); assert.equal(a, 'ok'); assert.deepEqual(Object.keys(metered), ['roll']); const [b, open] = ask('roll', [.1]); assert.equal(b, 'wrong'); assert.ok(open, 'waits for the second'); assert.equal(ask('slide', [.1])[0], 'ok'); assert.equal(ask('slide', [.15, .1])[0], 'ok'); assert.equal(ask('reload', [.05])[0], 'wrong');
});
test('nothing heavy is instant: jump, landing, swap, shot after a sprint', () => {
  const at = (e, input, done) => { let t = 0; for (; t < 3; t += 1 / 240) { e.frame(1 / 240, { ...idle, ...input, pressed: t ? [] : input.pressed || [] }); if (done(e.player)) return t; } return Infinity; };
  let e = fresh(); const up = at(e, { pressed: ['jump'] }, P => !P.grounded); assert.ok(up > .05 && up < .1, `${up}`); at(e, {}, P => P.grounded); assert.ok(at(e, { pressed: ['jump'] }, P => !P.grounded) > FEEL.landing, 'the second jump waits for the legs');
  e = fresh(); const s = at(e, { pressed: ['swap'] }, P => P.weapon === 1); assert.ok(s > .15 && s < SWAP); assert.ok(at(e, { held: { fire: true }, pressed: ['fire'] }, P => P.shots) > .2);
  e = fresh(); go(e, .6, { ly: -1, pressed: ['sprint'] }); const f = at(e, { ly: -1, held: { fire: true }, pressed: ['fire'] }, P => P.shots); assert.ok(f > .1 && f < .25, `${f}`); e = fresh(); assert.ok(at(e, { held: { fire: true }, pressed: ['fire'] }, P => P.shots) < .02, 'a ready weapon fires at once');
});
test('the other shoulder: the camera crosses, the reticle stays on its point', () => {
  const e = fresh(), P = e.player; go(e, .3); Object.assign(e, { enemy: null }); go(e, .1); const c = e.cam, d = e.depth(), at = { x: c.x + c.f.x * d, z: c.z + c.f.z * d }; go(e, .5, { pressed: ['shoulder'] }); assert.equal(P.side, -1); const n = e.cam, k = (at.z - n.z) / n.f.z, x = n.x + n.f.x * k; assert.ok(c.x - n.x > 1.98 * CAMERA.shoulder && c.x - n.x < 2.3 * CAMERA.shoulder, `moved ${c.x - n.x}`); assert.ok(Math.abs(x - at.x) < .12, `${x} vs ${at.x}`); go(e, .5, { pressed: ['shoulder'] }); assert.equal(P.side, 1);
});
test('recoil lifts the aim and gives it back', () => { const e = fresh(), P = e.player; go(e, .3); const p = P.pitch; go(e, .5, { held: { fire: true } }); assert.ok(P.punch.y > .004); go(e, 1); assert.ok(Math.abs(P.punch.y) < 1e-4 && P.pitch === p); });
test('a pistol shot throws the reticle, and it is back when the next shot is ready', () => {
  const e = fresh(Balls), P = e.player; go(e, 3.2); assert.equal(recoilOf(P).gun, 0); go(e, .05, { pressed: ['fire'] }); assert.ok(recoilOf(P).gun > .35, `${recoilOf(P).gun}`); go(e, KIT[PISTOL].every); assert.equal(P.cool, 0); assert.equal(recoilOf(P).gun, 0);
  go(e, .05, { pressed: ['fire'] }); P.weapon = SMG; assert.equal(recoilOf(P).gun, 0, 'the SMG has none');
});
/* reloads and holds the trigger all the time; `also` does something on the way. The part of the arc in every step, and the step of the shot */
const loading = (M, gun, ammo, also = () => ({})) => {
  const e = fresh(M), P = e.player; go(e, 3.2); P.weapon = gun; P.ammo[gun] = ammo; P.shield = 70; e.frame(1 / 240, { ...idle, pressed: ['reload'] }); const n = P.shots, parts = []; let t = 0;
  for (; P.shots === n && t < 9; t += 1 / 240) { const i = also(t, P) || {}; e.frame(1 / 240, { ...idle, ...i, held: { fire: true, ...i.held }, pressed: [...(P.arms[gun].rounds && P.reload > .05 ? [] : ['fire']), ...(i.pressed || [])] }); parts.push(loadOf(P)?.part ?? null); } return { parts, t, P, e };
};
test('the arc of a reload is full in the very step in which the first shot leaves, with every gun', () => {
  for (const [M, guns] of [[Balls, KIT], [Rooms, GUNS]]) for (const gun of [0, 1]) for (const ammo of [0, 1]) {
    const { parts, t } = loading(M, gun, ammo), w = guns[gun], full = w.rounds ? w.reload - ammo * w.rounds.each : w.reload * (ammo ? QUICK : 1); assert.ok(Math.abs(t - full) < .01, `${guns[gun].name} ${t}`); assert.equal(parts.at(-1), 1); assert.ok(parts.at(-2) < 1); parts.slice(0, -1).forEach((v, i) => assert.ok(Math.abs(v - i / parts.length) < 2.5 / parts.length, `even: ${v} at ${i} of ${parts.length}`));
  }
});
test('what holds the shot longer than the magazine holds the arc as well: a roll, a landing gun; it never goes back', () => {
  for (const at of [.2, 5.03, 5.43, 5.58]) { const { parts, t } = loading(Rooms, ANVIL, 0, T => Math.abs(T - at) < 1 / 480 ? { lx: 1, pressed: ['roll'] } : {}); assert.ok(at < 1 || t > GUNS[ANVIL].reload + .1, `${t}`); parts.slice(0, -1).forEach((v, i) => assert.ok(v < 1 && (!i || v >= parts[i - 1]), `roll at ${at}: ${v}`)); assert.equal(parts.at(-1), 1); }
  /* a sprint into the last moment: the trigger ends it, the gun has to come up */
  const { parts } = loading(Rooms, ANVIL, 0, T => T < 2.42 ? { ly: -1, held: { fire: false }, pressed: T < .01 ? ['sprint'] : [] } : { ly: -1 }); assert.equal(parts.at(-1), 1); assert.ok(parts.at(-2) < 1);
});
test('a reload broken off takes the arc away at once, and the sign at the end is short', () => {
  const run = pressed => { const e = fresh(Rooms), P = e.player; go(e, 3.2); P.ammo[0] = 0; go(e, 1, { pressed: ['reload'] }); assert.ok(loadOf(P).part > .3); e.frame(1 / 240, { ...idle, pressed }); return { e, P }; };
  { const { P } = run(['swap']); assert.equal(P.reload, 0); assert.equal(loadOf(P), null); }
  { const { e, P } = run([]); P.hp = 40; let i = 0; for (; !P.healing && i < 60; i++) e.frame(1 / 240, { ...idle, held: { heal: i < 5 }, pressed: i ? [] : ['heal'] }); assert.ok(P.healing); assert.equal(loadOf(P), null, 'in the same frame'); go(e, .2); assert.equal(P.load, null); }
  { const { e, P } = run([]); e.mode.stand({ x: P.p.x, y: P.p.y, z: P.p.z }, 0); assert.equal(loadOf(P), null, 'a new start of the room'); }
  { const { e, P } = run([]); go(e, GUNS[STITCHER].reload - .95); assert.equal(loadOf(P).part, 1); go(e, READY); assert.equal(loadOf(P), null); assert.ok(READY < .5); }
  const e = fresh(Rooms); go(e, 3.2); assert.equal(loadOf(e.player), null); go(e, .2, { pressed: ['reload'] }); assert.equal(loadOf(e.player), null, 'a full magazine is left alone');
});
test('reload and weapon swap do not stop the legs', () => { for (const a of ['reload', 'swap', 'fire']) { const e = fresh(); go(e, .5, { lx: 1 }); go(e, .1, { lx: 1, pressed: [a] }); assert.ok(e.player.speed > FEEL.jog - .1); } });
test('nobody gets into a wall or a block, and the camera stays inside', () => {
  const R = rng(3), e = fresh(), P = e.player; for (let i = 0; i < 400; i++) { go(e, .2, { lx: R() * 2 - 1, ly: R() * 2 - 1, rx: R() * 2 - 1, ry: R() - .5, pressed: [['jump', 'roll', 'slide', 'sprint', 'shoulder'][Math.floor(R() * 5)]] }, 60);
    const { p } = P, c = e.view().cam; for (const v of [p.x, p.y, p.z, c.x, c.y, c.z]) assert.ok(Number.isFinite(v)); assert.ok(Math.abs(p.x) < HALF_X && Math.abs(p.z) < HALF_Z && p.y > floor(p.x, p.z) - .01);
    for (const b of BLOCKS) { assert.ok(!(p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && p.y < b.y1 - .31), 'body in a block'); assert.ok(!(c.x > b.x0 && c.x < b.x1 && c.z > b.z0 && c.z < b.z1 && c.y < b.y1), 'camera in a block'); }
    assert.ok(Math.abs(c.x) < HALF_X && Math.abs(c.z) < HALF_Z && c.y > floor(c.x, c.z), `camera ${c.x} ${c.y} ${c.z} floor ${floor(c.x,c.z)} far ${c.far} player ${p.x} ${p.y} ${p.z} ${P.state}`); }
});
test('the buoy never rests, at any level', () => {
  for (const level of [0, 4, 10]) { const e = fresh(Track, { level }); let still = 0, worst = 0, path = 0; for (let i = 0; i < 60 * 60; i++) { e.mode.diff.level = level; const b = e.enemy.p, o = { ...b }; e.frame(1 / 60, { ...idle, lx: Math.sin(i / 90) }); const d = Math.hypot(b.x - o.x, b.z - o.z); path += d; still = d * 60 < .3 ? still + 1 / 60 : 0; worst = Math.max(worst, still); }
    assert.ok(worst < .7, `level ${level}: rested ${worst}`); assert.ok(path / 60 > e.mode.tune.speed * .6, `level ${level}: ${path / 60} m/s`); }
});
test('tracking: a careful player gets through and climbs, a deaf one is told so', () => {
  const good = play(fresh(Track), new Bot()); assert.ok(good.counts.ok >= 15, JSON.stringify(good.counts)); assert.ok(good.level > 2, `${good.level}`);
  const t = taxTable([good.tax]); assert.ok(t.baseline > 75, `${t.baseline}`); assert.ok(t.rows.filter(r => r.enough).length >= 3, JSON.stringify(t.rows));
  const deaf = play(fresh(Track, { level: 3 }), new Bot({ obey: false, skill: .05 })); assert.equal(deaf.counts.ok, 0); assert.ok(deaf.counts.late > 8); assert.ok(deaf.level < 1);
});
test('tracking: the thumb that slips on one button is found', () => {
  const ten = o => taxTable(Array.from({ length: 10 }, (_, i) => play(fresh(Track, { level: 1, rand: rng(i + 1) }), new Bot({ skill: .6, ...o })).tax)).rows, bad = ten({ slip: { swap: .4 } });
  const of = id => bad.find(r => r.id === id); assert.ok(of('swap').sure && of('swap').tax > of('reload').tax + 8, JSON.stringify(bad));   // a slide is dear by itself: the camera really drops
  const fine = ten({}).filter(r => r.id === 'swap' || r.id === 'reload'); assert.ok(fine.every(r => Math.abs(r.tax) < 10), 'harmless buttons cost next to nothing: ' + JSON.stringify(fine));
});
test('duel: standing still is punished, moving at the lowest level is safe from bursts', () => {
  const still = play(fresh(Duel), new Bot({ move: false, dodge: false, shoot: false })), run = play(fresh(Duel), new Bot({ dodge: false, shoot: false }));
  assert.ok(still.falls >= 3, `falls ${still.falls}`); assert.ok(run.taken < still.taken * .5, `${run.taken} vs ${still.taken}`);
});
test('duel: a good player wins, dodges waves and is measured', () => {
  const r = play(fresh(Duel, { level: 3 }), new Bot()); assert.ok(r.kills > 5, JSON.stringify(r)); assert.ok(r.dodged > 0); assert.ok(r.peak > 4); assert.ok(taxTable([r.tax]).baseline > 40);
});
test('waves: jump saves from the low one, a slide from the high one', () => {
  const hit = (kind, action, when) => { const e = fresh(Duel), m = e.mode; go(e, 3.2, { ly: -.6 }); m.wait = 99; const P = e.player; m.shots = []; m.taken = 0; m.waves = [{ kind, x: P.p.x, z: P.p.z - 9, r: .6, done: false }]; let done = false; for (let i = 0; i < 180; i++) { const w = m.waves[0], left = w ? Math.hypot(P.p.x - w.x, P.p.z - w.z) - w.r : 9, now = action && !done && left < when; if (now) done = true; e.frame(1 / 120, { ...idle, ly: -.8, pressed: now ? [action] : [] }); } return m.taken; };
  assert.equal(hit('low'), 1); assert.equal(hit('high'), 1); assert.equal(hit('low', 'jump', 3), 0); assert.equal(hit('high', 'slide', 3), 0); assert.equal(hit('high', 'roll', 3), 0);
});
test('plain tracking: a steady hand scores high and climbs, a poor one does not', () => { const a = play(fresh(Hold), new Bot()), b = play(fresh(Hold), new Bot({ skill: .3 })); assert.ok(a.share > .75 && a.level > 3, JSON.stringify(a)); assert.ok(b.share < a.share * .6 && b.level < 1, JSON.stringify(b)); });
test('precise shots: balls never rest, hits and misses are counted, an ignored ball leaves', () => {
  const a = play(fresh(Precise), new Bot()); assert.ok(a.hits > 25 && a.hits <= a.fired && a.pace < 2, JSON.stringify(a)); const b = play(fresh(Precise), new Bot({ shoot: false, skill: .1 })); assert.equal(b.fired, 0); assert.ok(b.lost > 8);
  const e = fresh(Precise, { level: 0 }); go(e, 3.2); let slow = 9; for (let i = 0; i < 240; i++) { const p = { ...e.enemy.p }, was = e.enemy; e.frame(1 / 60, idle); if (was === e.enemy && e.enemy.pop > .8 && !(e.enemy.dead > 0)) slow = Math.min(slow, Math.hypot(e.enemy.p.x - p.x, e.enemy.p.y - p.y, e.enemy.p.z - p.z) * 60 > .02 ? 1 : 0); } assert.equal(slow, 1);
  const f = fresh(Precise), P = f.player; go(f, 3.3); P.pitch = -.8; go(f, .1, { pressed: ['fire'] }); assert.equal(f.mode.fired, 1); assert.equal(f.mode.hits, 0);
});
test('a reload with rounds left is quicker; in the balls nothing reloads by itself', () => {
  const at = (e, input, done) => { let t = 0; for (; t < 4; t += 1 / 240) { e.frame(1 / 240, { ...idle, ...input, pressed: t ? [] : input.pressed || [] }); if (done(e.player)) return t; } return Infinity; };
  const time = left => { const e = fresh(Balls), P = e.player; go(e, 3.2); P.ammo[PISTOL] = left; return at(e, { pressed: ['reload'] }, P => P.ammo[PISTOL] === KIT[PISTOL].mag); }, full = KIT[PISTOL].reload;
  assert.ok(Math.abs(time(0) - full) < .02); assert.ok(Math.abs(time(2) - full * QUICK) < .02);
  const e = fresh(Balls), P = e.player; go(e, 3.2); go(e, .1, { pressed: ['reload'] }); assert.equal(P.reload, 0, 'a full magazine is left alone'); P.ammo[PISTOL] = 0; go(e, .5, { held: { fire: true }, pressed: ['fire'] }); assert.equal(P.reload, 0); assert.equal(P.dry, 1);
});
test('balls: whoever uses the buttons pops them, whoever does not is stuck', () => {
  let corners = 0, peeked = 0; for (let i = 1; i < 7; i++) { const r = play(fresh(Balls, { rand: rng(i) }), new Bot()); assert.ok(r.hits > r.balls * .75, JSON.stringify(r)); assert.ok(r.quicks > 2 && r.dry < 4, JSON.stringify(r)); corners += r.corners; peeked += r.peeked; }
  assert.ok(corners > 20 && peeked > corners * .7, `${peeked} of ${corners}`);
  const lazy = play(fresh(Balls), new Bot({ buttons: false })); assert.ok(lazy.hits <= KIT[PISTOL].mag && lazy.lost > 8, JSON.stringify(lazy));
});
test('the wrong weapon does nothing; a pillar goes away with its ball and with the run', () => {
  const e = fresh(Balls), m = e.mode; go(e, 3.2); const hp = e.enemy.hp; m.hitEnemy(99, SMG); assert.equal(e.enemy.hp, hp); assert.equal(m.wrong, 1); m.hitEnemy(99, PISTOL); assert.equal(m.hits, 1);
  let ok = 0; for (let i = 0; i < 40; i++) { const e = fresh(Balls, { rand: rng(i) }), m = e.mode; e.player.yaw = i; go(e, .1); if (!m.hide()) continue; ok++; const { b } = m.cover, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, wall = () => cast(x - 1.5, b.y0 + 1.5, z, 1, 0, 0, 1.5, 0, false) < 1.4; assert.ok(wall()); i % 2 ? m.end(e.enemy, 1) : fresh(); assert.ok(!wall()); }
  assert.ok(ok > 30, `${ok} of 40`);
});
test('dodge: whoever stands gets hit, whoever moves mostly does not', () => { const a = play(fresh(Dodge), new Bot({ shoot: false })), b = play(fresh(Dodge), new Bot({ move: false, dodge: false, shoot: false })); assert.ok(b.taken > a.taken * 3 && b.falls > 2, `${a.taken} ${b.taken}`); assert.ok(a.dodged > 25); });
test('a shell hurts inside its circle only, and a roll goes through', () => {
  const hit = (dx, input = {}) => { const e = fresh(Duel), m = e.mode; go(e, 3.2); m.wait = 99; m.shots = []; m.taken = 0; const { p } = e.player; m.zones = [{ x: p.x + dx, z: p.z, t: .5, time: .7 }]; go(e, .3, input); return m.taken; };
  assert.equal(hit(0), 1); assert.equal(hit(2.6), 0); assert.equal(hit(0, { lx: 1, pressed: ['roll'] }), 0);
});
test('rays and settings', () => {
  assert.ok(Math.abs(cast(0, 1, 11, 1, 0, 0, 99) - 12.5) < 9); assert.ok(Math.abs(cast(0, .5, 11, 1, 0, 0, 99) - 5.9) < 1e-6);
  const s = cleanSettings({ fov: 999, sensX: 'x', invertY: true, junk: 1 }); assert.equal(s.fov, 80); assert.equal(s.sensX, defaultSettings().sensX); assert.deepEqual(upgrade({ sensX: 200, shake: .5 }), { shake: .5 }); assert.equal(s.invertY, true); assert.equal('junk' in s, false); assert.deepEqual(cleanSettings(null), defaultSettings());
  assert.ok(Math.abs(verticalFov(80) * 180 / Math.PI - 80) < .1);
});

/* a run with the first room open; then alone with whoever the test puts there */
const inside = (o = {}) => { const e = fresh(Rooms, o); go(e, 3.1); return e; };
const wallIn = (s, x, y, z, pad = 0) => s.some(b => x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad && y < b.y1 && y > b.y0);
test('rooms: every run can be walked, two or three rooms are empty, openings alternate, spots are free', () => {
  const names = new Set(); for (let seed = 0; seed < 40; seed++) {
    const l = building(rng(seed)), { rooms, doors } = l; names.add(rooms.map(r => r.name).join()); assert.equal(rooms.length, SIZE.rooms + 2); const empty = rooms.filter(r => r.empty).length; assert.ok(empty >= SIZE.empty[0] && empty <= SIZE.empty[1], `${empty}`);
    for (let i = 1; i <= SIZE.rooms; i++) {
      const r = rooms[i], a = doors[i], b = doors[i + 1]; assert.ok(a.x * b.x < 0); a.k = 1; if (a.window) a.window.k = 1; use(l, i - 1, i); const n = new Nav(l.solid, -r.w, r.w, r.z0, r.z1 + 2), f = n.field(a.x, a.z), at = (x, z) => f[n.cell(x, z)];
      assert.ok(at(b.x, b.z + .8) > 5, `${seed} ${r.name}: exit`); for (const s of r.spots) for (const q of [s, s.out]) { assert.ok(at(q.x, q.z) > 0, `${seed} ${r.name}: spot`); assert.ok(!wallIn(l.solid, q.x, .5, q.z, .3), `${r.name} ${q.x} ${q.z}: in a wall`); }
      for (const x of [-.8, 0, .8]) assert.ok(clear({ x: a.x + x, y: 1, z: a.z + 1 }, { x: a.x + x, y: 1, z: a.z - 1.5 }), `${r.name}: something in the doorway`);
    }
  } assert.ok(names.size > 35);
});
test('rooms: whole runs end, nobody gets into a wall, the camera stays inside and does not jump', () => {
  for (let i = 1; i < 5; i++) {
    const e = fresh(Rooms, { rand: rng(i), level: i }), bot = new Bot({ skill: .7 }); let was = null, jumps = 0, n = 0;
    bot.watch = e => { const { cam: c, p } = e.view(), s = e.level.solid; assert.ok(!wallIn(s, c.x, c.y, c.z), `camera in a wall ${c.x} ${c.y} ${c.z}`); assert.ok(c.y > .1 && c.y < CAMERA.top + .01, `${c.y}`); assert.ok(!wallIn(s, p.x, p.y + .4, p.z), 'body'); for (const f of e.foes) assert.ok(!wallIn(s, f.p.x, .4, f.p.z), 'foe'); n++; if (was && Math.abs(c.far - was) > CAMERA.back * .47) jumps++; was = c.far; };
    const r = play(e, bot); assert.equal(r.rooms, SIZE.rooms, JSON.stringify(r)); assert.ok(r.kills >= 5 && r.landed <= r.fired && r.seconds < 400); assert.ok(jumps / n < .01, `${jumps} of ${n}`);
  }
});
test('rooms: a bullet hits the nearest of several enemies and nobody behind a wall', () => {
  const e = inside(), m = e.mode, P = e.player; m.level.solid = [{ x0: -9, x1: 9, z0: -99, z1: -98, y0: -1, y1: 4 }]; m.window = () => {}; P.p = { x: 0, y: 0, z: -90 }; e.face(0); go(e, .2);
  const put = (x, z) => { const f = new Foe('camper', { x, z, out: { x, z } }, rng(1), { x: 0, z: -90 }); f.step = () => {}; return f; }, near = put(.56, -94), far = put(.56, -96), side = put(3, -94); e.foes = [far, side, near]; go(e, .05); assert.equal(e.enemy, near); assert.ok(e.on);
  P.pitch = -.05; go(e, .05, { held: { fire: true }, pressed: ['fire'] }); assert.ok(near.hp < 100 && near.shield < SHIELD); assert.equal(far.hp, 100); assert.equal(side.hp, 100); const hp = near.hp;
  go(e, .5); m.level.solid.push({ x0: -1, x1: 2, z0: -93, z1: -92.8, y0: -1, y1: 3 }); go(e, .3, { held: { fire: true }, pressed: ['fire'] }); assert.equal(near.hp, hp); assert.ok(!e.on && !near.vis && side.vis);
});
test('rooms: an enemy sees the body and not the camera, bullets stop at walls, nobody dies at once', () => {
  const e = inside({ level: 10 }), m = e.mode, P = e.player, back = { x0: -9, x1: 9, z0: -99, z1: -98, y0: -1, y1: 4 }, wall = { x0: -3, x1: -.15 + CAMERA.shoulder * .75, z0: -91.2, z1: -91, y0: -1, y1: 3.5 }; m.window = () => {}; P.p = { x: -.15, y: 0, z: -90 }; e.face(0);
  const f = new Foe('camper', { x: .5, z: -96, out: { x: .5, z: -96 } }, rng(1), { x: 0, z: -90 }); f.up = true; f.hp = 1e9; e.foes = [f]; m.level.solid = [back, wall]; m.taken = 0; m.diff.level = 10; go(e, 3); assert.ok(f.vis, 'the camera looks past the edge'); assert.ok(!f.see); assert.equal(m.taken, 0); go(e, .5, { pressed: ['shoulder'] }); assert.ok(!f.vis, 'the other shoulder does not'); go(e, .5, { pressed: ['shoulder'] }); assert.ok(f.vis);
  m.shots = [{ x: -.15, y: 1.3, z: -94, vx: 0, vy: 0, vz: 38, t: 0 }]; go(e, .3); assert.equal(m.taken, 0, 'the wall takes the bullet');
  m.level.solid = [back]; let t = 0; for (; !m.deaths && t < 30; t += 1 / 60) { m.diff.level = 10; e.frame(1 / 60, idle); } assert.ok(t > 4 && t < 9, `one enemy at the highest level needs ${t} s, the reaction included`);
});
test('rooms: a knockdown starts the same room again, out of sight', () => {
  for (let i = 0; i < 12; i++) { const e = inside({ rand: rng(i), level: 6 }), m = e.mode, P = e.player, at = m.at, cast = m.level.rooms[at].cast, spots = JSON.stringify(m.level.rooms.map(r => r.spots.map(s => [s.x, s.z]))); if (!cast) continue;
    const n = cast.length; P.hp = 1; P.shield = 0; m.wound(5, { x: 0, z: 0, vx: 0, vz: 0 }); go(e, 1.6); assert.equal(m.deaths, 1); assert.equal(P.shield, SHIELD); assert.equal(m.at, at); assert.equal(e.foes.length, n); assert.equal(m.level.rooms[at].cast, cast); assert.equal(JSON.stringify(m.level.rooms.map(r => r.spots.map(s => [s.x, s.z]))), spots); assert.equal(P.hp, 100); assert.ok(P.p.z > m.level.doors[at].z); assert.ok(!e.foes.some(f => f.see)); }
});
test('rooms: the difficulty stays where it was put, whatever happens in the fight', () => {
  const e = inside({ level: 4 }), m = e.mode, P = e.player, n = m.level.rooms[m.at].cast?.length; for (let i = 0; i < 7; i++) { P.hp = 1; P.shield = 0; m.wound(5, { x: 0, z: 0, vx: 0, vz: 0 }); go(e, 1.6); } assert.ok(m.deaths >= 7); assert.equal(m.level.rooms[m.at].cast?.length, n, 'nobody is taken away'); m.fell(e.foes[0]); assert.equal(m.diff.level, 4); assert.equal(m.result().level, 4);
});
test('rooms: higher levels are harder without more damage or health, and the pool is back afterwards', () => {
  const [a, b] = [foeTune(0), foeTune(10)]; assert.ok(b.react < a.react && b.error < a.error && b.first < a.first && b.first >= 1 && b.rest < a.rest && b.burst > a.burst && b.more > a.more); assert.ok(!('hp' in a) && !('damage' in a));
  const e = inside(); assert.equal(floor(0, -20), 0); const s = e.level.solid.length; const f = fresh(Balls); go(f, .1); assert.equal(f.level, null); assert.ok(floor(0, -20) < -1.7); assert.ok(Math.abs(cast(0, .5, 11, 1, 0, 0, 99) - 5.9) < 1e-6); go(e, .1); assert.equal(e.level.solid.length, s); f.view(); assert.ok(floor(0, -20) < -1.7);
});

const MED = 0, STIM = 1, BAND = 2, CELL = 3, bare = (e, solid = []) => { const m = e.mode; m.window = m.progress = m.collect = () => {}; m.level.solid = [{ x0: -9, x1: 9, z0: -110, z1: -109, y0: -1, y1: 4 }, ...solid]; e.foes = []; e.player.p = { x: 0, y: 0, z: -90 }; e.face(0); go(e, .1); return e; };
test('spread: hip shots scatter, aimed ones do not, moving and long bursts are worse, other modes stay exact', () => {
  const share = (far, aim, head = false, seed = 7) => { const e = bare(inside({ rand: rng(seed) })), P = e.player, f = new Foe('camper', { x: .4, z: -90 - far, out: { x: .4, z: -90 - far } }, rng(1), { x: 0, z: -90 }); f.step = () => {}; f.hp = 1e9; e.foes = [f]; go(e, .6, { held: { aim: aim } }); let n = 0; for (let i = 0; i < 200; i++) { P.heat = 0; P.punch = { x: 0, y: 0 }; P.pitch = Math.atan2((head ? f.skull.y : 1.1) - e.cam.y, e.cam.z - f.p.z); e.cam = cameraOf(P, cast, e.level.camera); e.lookAll(); f.sting = 0; const was = e.mode.heads; e.shoot(); n += head ? e.mode.heads - was : f.sting ? 1 : 0; } return n / 200; };
  assert.ok(share(7, false) > .95, `${share(7, false)}`); const wide = share(17, false); assert.ok(wide < .88 && wide > .4, `${wide}`); assert.ok(share(12, false, true) < .2 && share(12, true, true) > .55, `heads ${share(12, false, true)} ${share(12, true, true)}`); assert.ok(share(17, true) > .99, 'the first aimed bullet'); assert.ok(share(6, true) > .99); assert.ok(share(12, true) > .99); assert.equal(share(17, false), wide, 'repeats with the seed');
  const e = bare(inside()), P = e.player, at = i => { go(e, .5, i); return spreadOf(P); }, still = at({}); assert.ok(Math.abs(still - GUNS[STITCHER].hip) < 1e-9); assert.ok(at({ lx: 1 }) > still * 1.3); assert.ok(at({ held: { aim: true } }) < still * .4); go(e, .5); Object.assign(P, { heat: 1, grounded: false }); P.v.x = 9; assert.ok(Math.abs(spreadOf(P) - 1.58 * GUNS[STITCHER].hip) < .001, 'the most there is'); Object.assign(P, { grounded: true }); P.v.x = 0; P.heat = 1; assert.ok(spreadOf(P) > 0); go(e, 1); go(e, .5, { pressed: ['slide'] }); assert.ok(spreadOf(P) < still); assert.equal(spreadOf(fresh(Duel).player), 0);
});
test('healing: a tap uses the last item, the wheel picks another, nothing comes back by itself', () => {
  const e = bare(inside()), P = e.player, H = e.mode.heal; P.hp = 20; P.hurt = 9; go(e, 6); assert.equal(P.hp, 20, 'no health for nothing');
  const n = H.stock[BAND]; go(e, .05, { pressed: ['heal'], held: { heal: true } }); go(e, .1); assert.ok(H.use && H.use.i === BAND); const x = P.p.x; go(e, .8, { lx: 1, pressed: ['sprint'] }); assert.ok(P.speed <= FEEL.healing + .01 && P.p.x > x); go(e, 1); assert.equal(P.hp, 20 + ITEMS[BAND].hp); assert.equal(H.stock[BAND], n - 1);
  const hold = { held: { heal: true } }, yaw = P.yaw; go(e, .4, { ...hold, pressed: ['heal'] }); assert.ok(H.open); go(e, .2, { ...hold, rx: 1, ry: .1, lx: 1 }); assert.equal(H.pick, STIM); assert.equal(P.yaw, yaw, 'the look stands still'); assert.ok(P.speed > 2, 'the legs do not'); go(e, .2, { held: { heal: true, fire: true }, pressed: ['fire'], ry: -1 }); assert.equal(P.shots, 0); assert.equal(H.pick, MED);
  go(e, .1, { ry: -1 }); assert.ok(!H.open && H.use.i === MED); go(e, ITEMS[MED].time); assert.equal(P.hp, 100); assert.equal(H.last, BAND, 'the medkit is gone, the bandage is next'); assert.equal(H.used, 2);
  P.hp = 50; go(e, .4, { ...hold, pressed: ['heal'] }); go(e, .3, hold); go(e, .3); assert.ok(!H.use && !H.open, 'a stick at rest: nothing'); H.stock = [0, 0, 0, 0]; go(e, .05, { pressed: ['heal'] }); go(e, 3); assert.equal(P.hp, 50);
  H.stock = [1, 1, 1, 1]; P.hp = 100; go(e, .05, { pressed: ['heal'] }); go(e, .5); assert.ok(!H.use, 'not at full health');
});
test('healing: a roll, a swap and a shot break it off, the item stays; crouching does not', () => {
  for (const [a, stops] of [['roll', true], ['swap', true], ['fire', true], ['slide', false]]) { const e = bare(inside()), P = e.player, H = e.mode.heal, n = H.stock[BAND]; P.hp = 40; go(e, .5, { pressed: ['heal'] }); assert.ok(H.use); go(e, .2, { pressed: [a] }); assert.equal(!H.use, stops, a); go(e, 2); assert.equal(H.stock[BAND], stops ? n : n - 1, a); assert.equal(P.hp, stops ? 40 : 40 + ITEMS[BAND].hp); }
});
test('healing: a knockdown gives back the stock and the things on the floor as they were', () => {
  const e = inside({ rand: rng(5) }), m = e.mode, P = e.player, H = m.heal, room = m.level.rooms[m.at]; m.collect(); const was = [...m.saved.stock]; room.loot = [{ x: 0, z: 0, item: STIM, taken: false }]; m.saved.loot = m.level.rooms.map(r => r.loot.map(() => false)); H.stock = [0, 1, 0, 0]; H.charge = 20; room.loot[0].taken = true;
  P.hp = 1; P.shield = 0; m.wound(5, { x: 0, z: 0, vx: 0, vz: 0 }); go(e, 1.6); assert.equal(m.deaths, 1); assert.equal(H.charge, 0); assert.deepEqual(H.stock, was); assert.equal(room.loot[0].taken, false); assert.equal(P.hp, 100);
});
test('low passages: a crouch and a slide go through, nobody stands up, jumps or gets stuck under them', () => {
  const beam = [{ x0: -9, x1: 9, z0: -93, z1: -91.5, y0: SIZE.under, y1: 4 }], make = () => bare(inside(), beam), under = P => P.p.z < -91.2 && P.p.z > -93.3;
  let e = make(), P = e.player; go(e, 1.5, { ly: -1 }); assert.ok(P.p.z > -91.2, 'standing: a wall'); go(e, .4, { pressed: ['slide'] }); go(e, 1.3 / FEEL.crouch, { ly: -1 }); assert.ok(under(P)); go(e, .2); const z = P.p.z;
  go(e, .5, { pressed: ['slide'] }); assert.equal(P.low, 1); assert.ok(P.tall < SIZE.under); go(e, .5, { pressed: ['jump'] }); assert.ok(P.grounded && P.low > .9 && Math.abs(P.p.z - z) < .05, 'stays where it is'); assert.ok(e.cam.y < SIZE.under); go(e, 3.5 / FEEL.crouch, { ly: -1 }); assert.ok(P.p.z < -93.3); assert.equal(P.low, 0, 'and stands up behind it');
  e = make(); P = e.player; P.p.z = -88.2; go(e, .6, { ly: -1, pressed: ['sprint'] }); go(e, 1.4, { ly: -1, pressed: ['slide'] }); assert.ok(P.p.z < -93.3, `the slide ends at ${P.p.z}`);
  const R = rng(4); e = make(); P = e.player; for (let i = 0; i < 300; i++) { go(e, .15, { lx: R() * 2 - 1, ly: P.p.z < -92 ? 1 : -1, pressed: [['jump', 'roll', 'slide', 'sprint'][Math.floor(R() * 4)]] }, 60); if (P.p.z < -91.5 && P.p.z > -93 && Math.abs(P.p.x) < 9) assert.ok(P.p.y + P.tall < SIZE.under + .01, `${P.state} ${P.tall}`); }
});
test('low passages: enemies crouch through, some rooms cannot be left without one', () => {
  const e = bare(inside(), [{ x0: -9, x1: 9, z0: -93, z1: -92, y0: SIZE.under, y1: 4 }]), f = new Foe('pusher', { x: 1, z: -97, out: { x: 1, z: -97 } }, rng(2), { x: 0, z: -90 }); e.mode.shoot = () => {}; e.mode.nav = new Nav(e.level.solid, -4, 4, -99, -88); e.player.p.z = -88.5; f.hear(e.player.p); e.player.hp = 1e9; e.foes = [f]; let low = 0; for (let i = 0; i < 480; i++) { e.frame(1 / 120, idle); if (f.p.z < -92 && f.p.z > -93) low = Math.max(low, f.low); } assert.ok(f.p.z > -92 && low === 1, `${f.p.z} ${low}`);
  for (let seed = 0; seed < 30; seed++) { const l = building(rng(seed)); let must = 0; for (let i = 1; i <= SIZE.rooms; i++) { const r = l.rooms[i], a = l.doors[i], b = l.doors[i + 1]; a.k = 1; if (a.window) a.window.k = 1; use(l, i - 1, i); const n = new Nav(l.solid.map(q => ({ ...q, y0: -1 })), -r.w, r.w, r.z0, r.z1 + 2), f = n.field(a.x, a.z), shut = f[n.cell(b.x, b.z + .8)] < 0; assert.equal(shut, r.must, r.name); must += shut; } assert.ok(must >= 1); }
});

test('damage: hits to go down are those of ARC Raiders, for everybody alike', () => {
  const hits = (weapon, head) => { const b = { hp: HEALTH, shield: SHIELD }; let n = 0; while (b.hp > 0) { wound(b, damageOf(weapon, head)); n++; } return n; };
  assert.deepEqual([hits(STITCHER, false), hits(STITCHER, true), hits(ANVIL, false), hits(ANVIL, true)], [20, 12, 4, 2]);
  const b = { hp: HEALTH, shield: 30 }, r = wound(b, 40); assert.ok(Math.abs(r.lost - (30 * .575 + 10)) < 1e-9 && r.broke && b.shield === 0); assert.ok(!wound(b, 40).broke, 'breaks once'); assert.ok(Math.abs(GUNS[STITCHER].every * 680 - 60) < 1e-9);
  for (const level of [0, 10]) { const e = inside({ level }), m = e.mode, P = e.player; assert.deepEqual([P.hp, P.shield, P.arms], [HEALTH, SHIELD, GUNS]); for (let seed = 0; seed < 5; seed++) { m.next(); for (const f of e.foes) assert.deepEqual([f.hp, f.shield], [HEALTH, SHIELD]); }
    for (const [weapon, y, lost] of [[STITCHER, 1.1, 6.5], [STITCHER, 1.65, 6.5 * 1.75], [ANVIL, 1.1, 40], [ANVIL, 1.65, 70]]) { bare(e); P.hp = HEALTH; P.shield = SHIELD; m.shots = [0, 1].map(k => ({ x: 0, y, z: -92 - k * .1, vx: 0, vy: 0, vz: 38, t: 0, weapon })); m.shots.pop(); m.diff.level = level; go(e, .2); assert.ok(Math.abs(SHIELD - P.shield - Math.min(70, lost)) < 1e-6, `${weapon} ${y} ${P.shield}`); } }
});
test('heads: standing and crouched, from the front and past a cover; beside the head it is the body', () => {
  const put = low => { const f = new Foe('camper', { x: 0, z: -96, out: { x: 0, z: -96 } }, rng(1), { x: 0, z: -90 }); f.step = () => {}; f.low = low; f.shape.to = low ? 1 : 1.55; f.shape.mid = low ? .7 : 1.1; return f; };
  const shot = (f, x, y, solid = []) => { const e = bare(inside(), solid), m = e.mode; e.foes = [f]; f.hp = HEALTH; f.shield = SHIELD; const c = { x: 0, y: 1.6, z: -91 }, d = { x: x - c.x, y: y - c.y, z: f.skull.z - c.z }, l = Math.hypot(d.x, d.y, d.z); e.cam = { ...c, f: { x: d.x / l, y: d.y / l, z: d.z / l } }; e.player.ads = 1; e.lookAll(); m.heads = 0; e.shoot(); return [SHIELD - f.shield, m.heads]; };
  assert.deepEqual(shot(put(0), 0, 1.7), [6.5 * 1.75, 1]); assert.deepEqual(shot(put(0), 0, 1.1), [6.5, 0]); assert.deepEqual(shot(put(0), .25, 1.6), [6.5, 0]); assert.deepEqual(shot(put(1), 0, 1.25), [6.5 * 1.75, 1]);
  const high = [{ x0: -2, x1: 2, z0: -95, z1: -94.8, y0: -1, y1: 1.4 }]; assert.deepEqual(shot(put(0), 0, 1.7, high), [6.5 * 1.75, 1]); assert.deepEqual(shot(put(0), 0, 1.1, high), [0, 0]);
});
test('enemies: the chest first, the head when only that is to be seen; an empty magazine is a pause', () => {
  const aim = top => { const e = bare(inside(), top ? [{ x0: -2, x1: 2, z0: -92, z1: -91.8, y0: -1, y1: top }] : []), f = new Foe('camper', { x: 0, z: -95, out: { x: 0, z: -95 } }, rng(1), { x: 0, z: -90 }); return f.look(e.player) && f.aim / e.player.tall; };
  assert.ok(aim(0) < .7); assert.ok(aim(1.2) < .8, 'over a low cover: the shoulders'); assert.ok(aim(1.45) > .9);
  for (const weapon of [STITCHER, ANVIL]) { const e = bare(inside({ level: 5 })), m = e.mode, P = e.player, f = new Foe('camper', { x: 0, z: -95, out: { x: 0, z: -95 } }, rng(1), { x: 0, z: -90 }, weapon), at = []; f.move = () => {}; f.up = true; e.foes = [f]; const shoot = m.shoot.bind(m); let t = 0; m.shoot = (...a) => { at.push(t); shoot(...a); };
    for (; t < 40; t += 1 / 240) { P.hp = HEALTH; m.diff.level = 5; e.frame(1 / 240, idle); } const gun = GUNS[weapon], gaps = at.slice(1).map((v, i) => v - at[i]); assert.ok(Math.min(...gaps) > gun.every - .006, 'never faster than the weapon'); assert.ok(gaps[gun.mag - 1] > gun.reload - .01, `reload ${gaps[gun.mag - 1]}`); assert.ok(gaps.slice(0, gun.mag - 1).every(g => g < gun.reload)); }
});
test('shield: it does not come back by itself, a recharger gives 40 over 10 s and never more than there is room for', () => {
  const e = bare(inside()), P = e.player, H = e.mode.heal, n = H.stock[CELL], use = () => { H.last = CELL; go(e, .05, { pressed: ['heal'] }); }; use(); go(e, .3); assert.ok(!H.use, 'not when full'); P.shield = 10; go(e, 6); assert.equal(P.shield, 10);
  use(); go(e, 1); assert.ok(H.use); assert.equal(P.shield, 10); go(e, 1.1); assert.ok(!H.use); assert.equal(H.stock[CELL], n - 1); go(e, 5); assert.ok(P.shield > 28 && P.shield < 33, `${P.shield}`); go(e, 6); assert.ok(Math.abs(P.shield - 50) < 1e-6, `${P.shield}`); assert.equal(P.hp, HEALTH);
  use(); go(e, 9); assert.equal(P.shield, SHIELD); assert.equal(H.charge, 0);
});
