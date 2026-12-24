/* node --test tests/recoil.test.mjs   the picture of a shot: gun, hands, body, reticle */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { Rooms } from '../js/modes/rooms.js';
import { Balls } from '../js/modes/balls.js';
import { Foe } from '../js/core/foe.js';
import { GUNS, ANVIL, STITCHER } from '../js/core/combat.js';
import { RECOIL, recoilOf } from '../js/core/recoil.js';
import { defaultSettings } from '../js/core/settings.js';
import { figure } from '../js/figure.js';
import { BONE } from '../js/bones.js';
import { rng } from '../js/core/util.js';

const H = 1 / 240, idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] };
const fresh = (M = Rooms) => { const e = new Engine(defaultSettings()); new M(e, { rand: rng(7) }); for (let i = 0; i < 780; i++) e.frame(H, idle); return e; };
/* where a bone sits as seen from another one: does not change while one holds the other */
const seen = (M, a, b) => { const A = a * 12, B = b * 12, out = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { let v = 0; for (let r = 0; r < 3; r++) v += M[A + r * 4 + i] * (M[B + r * 4 + j] - (j === 3 ? M[A + r * 4 + 3] : 0)); out.push(v); } return out; };
const apart = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const POSES = { still: {}, left: { side: -1 }, aimed: { held: { aim: true } }, leftAimed: { side: -1, held: { aim: true } }, crouched: { low: true }, crouchedAimed: { low: true, held: { aim: true } }, running: { ly: -1 }, sideways: { lx: 1, side: -1 }, inAir: { jump: true }, up: { pitch: 1.05 }, down: { pitch: -1 }, upAimed: { pitch: 1.05, held: { aim: true } }, downLeft: { pitch: -1, side: -1, held: { aim: true } } };

/* one shot in this pose; what every step shows */
function shot({ side, low, jump, pitch = 0, ...input }, gun = ANVIL) {
  const e = fresh(), P = e.player, pose = {}, on = { ...idle, ...input }; e.foes = []; e.mode.step = () => {}; P.weapon = gun; P.pitch = pitch; const step = (more = {}) => { P.quiet = 0; e.frame(H, { ...on, ...more }); P.pitch = pitch; figure(P, P.p, H, pose); };   // the look stands still: only what the gun does against it counts
  if (side) step({ pressed: ['shoulder'] }); if (low) step({ pressed: ['slide'] }); for (let i = 0; i < 150; i++) step(); if (jump) { step({ pressed: ['jump'] }); for (let i = 0; i < 50; i++) step(); }
  const look = () => ({ M: [...pose.bones], muzzle: pose.muzzle.map((v, i) => v - [P.p.x, P.p.y, P.p.z][i]), r: recoilOf(P), cool: P.cool }), rest = look(), all = []; step({ pressed: ['fire'] }); assert.equal(P.shots, 1); all.push(look()); while (P.cool > 0) { step(); all.push(look()); } return { rest, all, P };
}
test('both hands stay on the gun through the whole recoil, in every pose and on both shoulders', () => {
  for (const [name, how] of Object.entries(POSES)) { const { rest, all } = shot(how); for (const hand of [BONE.arm[0] + 4, BONE.arm[1] + 4]) { const want = seen(rest.M, BONE.gun, hand), worst = Math.max(...all.map(s => apart(seen(s.M, BONE.gun, hand), want))); if (process.env.SHOW) console.log(name, hand, worst.toFixed(4)); assert.ok(worst < .02, `${name}, bone ${hand}: ${worst.toFixed(3)} m off`); } for (const s of all) assert.ok(s.M.every(Number.isFinite)); }
});
test('the gun of the Anvil moves as measured in ARC Raiders: level in the fire, up at .083 s, a stand, down by .62 s, the hammer, still before the next shot', () => {
  for (const name of ['still', 'aimed', 'left', 'crouched']) {
    const { rest, all } = shot(POSES[name]), up = all.map(s => s.muzzle[1] - rest.muzzle[1]), top = up.indexOf(Math.max(...up)); assert.ok(up[top] > .25, `${name}: ${up[top]} m`); assert.ok(top * H < .12, `${name}: at the top after ${top * H} s`); const at = t => up[Math.round(t / H)] / up[top]; assert.ok(at(.04) < .1, `${name}: level in the fire`); assert.ok(at(.2) > .7, `${name}: stands, ${at(.2)}`); assert.ok(at(.4) > .15 && at(.4) < .6, `${name}: on its way down, ${at(.4)}`); assert.ok(Math.abs(at(.72)) < .02, `${name}: level again`); assert.ok(at(.95) > .1, `${name}: the hammer`);
    const ret = all.map(s => s.r.gun), ring = all.map(s => s.r.ring); assert.ok(Math.min(...ret) >= 0 && Math.max(...ret) <= 1, 'never beyond the points'); assert.ok(ring.indexOf(Math.max(...ring)) * H < .02 && ring[Math.round(.3 / H)] > .5, 'the circle opens at once and closes slowly');
    for (const s of all) if (GUNS[ANVIL].every - s.cool >= RECOIL.over) assert.deepEqual([s.r.gun, s.r.arms, s.r.body, s.r.ring], [0, 0, 0, 0]); const last = all.at(-1); assert.ok(apart(last.muzzle, rest.muzzle) < .01, `${name}: back in place`);
  }
});
test('at any strength the reticle is back before the next shot, for a gun that fires fast as well', () => {
  const was = RECOIL.power; try { for (RECOIL.power of [.5, 1, 2]) for (const [M, every] of [[Rooms, 1.5], [Balls, .2]]) { const e = fresh(M), P = e.player; P.weapon = ANVIL; P.ammo[1] = 6; e.foes &&= []; e.frame(H, { ...idle, pressed: ['fire'] }); assert.equal(P.shots, 1); assert.equal(P.arms[1].every, every); let most = 0; while (P.cool > 0) { const { gun: k, ring } = recoilOf(P); if (P.cool < every * .09) assert.equal(ring, 0); most = Math.max(most, k); if (P.cool < every * .09) assert.equal(k, 0); e.frame(H, idle); } assert.ok(most > .2 * RECOIL.power); assert.equal(recoilOf(P).gun, 0); } } finally { RECOIL.power = was; }
});
test('the picture never touches the aim: with twice the strength and with none the shot and the look are the same', () => {
  const was = RECOIL.power, run = k => { RECOIL.power = k; const e = fresh(), P = e.player, out = []; P.weapon = ANVIL; for (let i = 0; i < 500; i++) { e.frame(H, { ...idle, rx: .2, held: { aim: i > 200 }, pressed: i % 370 ? [] : ['fire'] }); out.push(P.yaw, P.pitch, P.punch.x, P.punch.y, P.cool, e.cam.f.x, e.cam.f.y); } return out; }; try { assert.deepEqual(run(2), run(0)); } finally { RECOIL.power = was; }
});
test('an empty cylinder has no hammer to cock', () => { const P = { weapon: ANVIL, cool: GUNS[ANVIL].every - .95, shots: 6, ammo: [20, 0] }; assert.equal(recoilOf(P).gun, 0); P.ammo[1] = 1; assert.ok(recoilOf(P).gun > .3); });
test('the Stitcher is not thrown', () => { const { all } = shot({}, STITCHER); for (const s of all) assert.equal(s.r.gun, 0); });
test('an enemy shows the recoil only after the shot, and only with gun and arms: head and trunk stay where hits count', () => {
  const f = new Foe('camper', { x: 3, y: 0, z: -2, out: { x: 3, y: 0, z: -2 } }, () => .9, { x: 3, y: 0, z: 5 }, ANVIL), pose = {}, look = () => { for (let i = 0; i < 60; i++) figure(f, f.p, .02, pose); return { M: [...pose.bones], y: pose.muzzle[1] }; }, part = (s, b) => s.M.slice(b * 12, b * 12 + 12), rest = look();
  assert.equal(recoilOf(f).gun, 0); f.cool = GUNS[ANVIL].every - .09; const hot = look(); assert.ok(hot.y - rest.y > .2); for (const b of [BONE.pelvis, BONE.chest, BONE.head]) assert.ok(apart(part(hot, b), part(rest, b)) < 1e-6); f.cool = GUNS[ANVIL].every - RECOIL.over; assert.ok(Math.abs(look().y - rest.y) < 1e-6, 'level again long before it may shoot');
});
