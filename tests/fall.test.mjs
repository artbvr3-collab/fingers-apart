/* node --test tests/fall.test.mjs   whoever is shot down goes on a step or two and falls (js/fall.js) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Fall, FALL } from '../js/fall.js';
import { Foe } from '../js/core/foe.js';
import { figure } from '../js/figure.js';
import { MARCH } from '../js/moves.js';
import { SITES } from '../js/core/sites.js';
import { site } from '../js/core/site.js';
import { hits, setLevel, support } from '../js/core/world.js';
import { ARM, BONE, LEG, REST } from '../js/bones.js';

const DT = .01, OPEN = { solid: [{ x0: -50, x1: 50, z0: -50, z1: 50, y0: -1, y1: 0 }], base: 0 }, NAPE = 5;
const place = (M, b, [x, y, z]) => [0, 1, 2].map(r => M[b * 12 + r * 4] * x + M[b * 12 + r * 4 + 1] * y + M[b * 12 + r * 4 + 2] * z + M[b * 12 + r * 4 + 3]), apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const PLACES = [[BONE.pelvis, REST.pelvis.o], [BONE.chest, REST.chest.o], [BONE.head, REST.head.o], ...[0, 1].flatMap(i => [[BONE.arm[i] + 3, REST.limbs[i].arm[1].o], [BONE.arm[i] + 4, REST.limbs[i].arm[2].o], [BONE.leg[i] + 3, REST.limbs[i].leg[1].o], [BONE.leg[i] + 4, REST.limbs[i].leg[2].o]]), [BONE.gun, [0, 0, 0]]];
const where = pose => PLACES.map(([b, p]) => place(pose.bones, b, p));
/* somebody on the way with this speed for `warm` pictures, then the hit */
function hit([x, z] = [0, 0], how = {}, at = { x: 0, y: 0, z: 0 }, warm = 90) {
  const f = new Foe('camper', { ...at, out: at }, () => .3, { x: at.x, y: at.y, z: at.z - 9 }, 0), pose = { manner: MARCH }; f.v = { x, y: 0, z }; f.low = how.low || 0; f.p = { x: at.x - x * warm * DT, y: at.y, z: at.z - z * warm * DT }; if (x || z) f.yaw = f.body = Math.atan2(x, -z);
  for (let i = 0; i < warm; i++) { f.p.x += x * DT; f.p.z += z * DT; figure(f, f.p, DT, pose); } const before = where(pose); return { f, pose, before, fall: new Fall(f, f.p, pose, { dir: [0, -1], seed: .5, ...how }) };
}
const over = ({ fall }) => { let t = 0; while (!fall.done && t < 10) { fall.step(DT); t += DT; } return t; };

test('a runner goes on for a step or two the way they were going, then lies there', () => {
  setLevel(OPEN); for (const v of [[0, -3], [3, 0], [-2.2, 2.2]]) {
    const q = hit(v), { fall, pose } = q, n = Math.hypot(...v), along = () => ((fall.x[2][0] - q.f.p.x) * v[0] + (-fall.x[2][2] - q.f.p.z) * v[1]) / n; let down = pose.gait.feet.map(f => f.down), steps = 0;
    while (fall.steps) { fall.step(DT); const now = pose.gait.feet.map(f => f.down); steps += now.filter((d, i) => d && !down[i]).length; down = now; if (fall.age < FALL.time * .5) assert.ok(fall.x[NAPE][1] > 1.2, 'still on their feet'); }
    assert.ok(steps >= 1 && steps <= 3, `${steps} steps`); const t = fall.age + over(q); assert.ok(t < 5, `at rest after ${t} s`); assert.ok(fall.x[NAPE][1] < .35, `lies: ${fall.x[NAPE][1]} m`); assert.ok(along() > 1.2 && along() < 4, `${along()} m on`);
  }
});
test('whoever stood still falls away from the shot, a head shot takes the steps, a frag throws', () => {
  setLevel(OPEN); for (const dir of [[0, 1], [0, -1], [1, 0]]) { const q = hit([0, 0], { dir }); over(q); assert.ok((q.fall.x[2][0] * dir[0] - q.fall.x[2][2] * dir[1]) > .5); assert.ok(q.fall.x[NAPE][1] < .4); }
  const a = hit([0, -3]), b = hit([0, -3], { head: true }), c = hit([0, 0], { dir: [1, 0], blast: 4 }), low = hit([0, 0], { low: 1 }); assert.ok(b.fall.long < a.fall.long * .6); assert.ok(low.fall.long < .2); assert.equal(c.fall.long, 0); over(c); assert.ok(c.fall.x[2][0] > 1.2 && c.fall.x[NAPE][1] < .4);
});
test('nothing jumps at the moment of the hit, no limb gets longer, and the game does not notice', () => {
  setLevel(OPEN); for (const [v, how] of [[[0, -3], {}], [[2, 1], { head: true }], [[0, 0], { low: 1 }], [[0, 0], { blast: 5, dir: [0, 1] }]]) {
    const q = hit(v, how), { f, pose, fall, before } = q, was = JSON.stringify([f.p, f.v, f.low, f.yaw, f.ammo]); let last = before;
    for (let i = 0; i < 400 && !fall.done; i++) {
      fall.step(DT); const now = where(pose); assert.ok(pose.bones.every(Number.isFinite)); now.forEach((p, k) => assert.ok(apart(p, last[k]) < (i ? .13 : .10), `place ${k} jumps ${apart(p, last[k])} m in picture ${i}`)); last = now;
      for (const i of [0, 1]) { const J = REST.limbs[i], M = pose.bones, l = (a, p, b, q) => apart(place(M, a, p), place(M, b, q)); assert.ok(Math.abs(l(BONE.arm[i] + 1, J.arm[0].o, BONE.arm[i] + 3, J.arm[1].o) - ARM[0]) < .05); assert.ok(Math.abs(l(BONE.leg[i] + 1, J.leg[0].o, BONE.leg[i] + 3, J.leg[1].o) - LEG[0]) < .06); }
    }
    assert.equal(JSON.stringify([f.p, f.v, f.low, f.yaw, f.ammo]), was);
  }
});
test('no elbow jumps round when somebody falls on it, and no arm is left stretched out over the head', () => {
  setLevel(OPEN); for (let n = 0; n < 60; n++) {
    const a = n * 2.4, b = n * 1.7, go = n % 4 ? 1 + n % 3 : 0, { fall } = hit([Math.sin(a) * go, -Math.cos(a) * go], { dir: [Math.sin(b), Math.cos(b)], seed: (n * .618) % 1, blast: n % 4 === 3 ? 1.4 + (n % 5) * .9 : 0 }, undefined, 30); let p = null, q = null, t = 0;
    for (; !fall.done && t < 9; t += DT) { fall.step(DT); if (fall.steps) continue; const now = fall.x.slice(0, 21).map(k => k.slice()); if (q) now.forEach((k, i) => { const d = Math.hypot(...k.map((c, j) => c - 2 * p[i][j] + q[i][j])); assert.ok(d < .16, `fall ${n}: ball ${i} jumps ${d} m after ${fall.age} s`); }); q = p; p = now; }
    assert.ok(fall.done && t < 7.9, `fall ${n} comes to rest`); for (const i of [0, 1]) assert.ok(apart(fall.x[9 + i], fall.x[2]) < .57, `fall ${n}: arm ${i} over the head`);
  }
});
test('a frag takes every limb another way, the arms ahead of the legs, and the same seed gives the same fall', () => {
  setLevel(OPEN); const thrown = seed => hit([0, 0], { dir: [1, 0], blast: 5, seed }).fall, a = thrown(.3), b = thrown(.3), c = thrown(.7), ahead = f => [13, 14, 17, 18].map(i => f.v[i][0]);
  for (const f of [a, c]) { const [h0, h1, f0, f1] = ahead(f); assert.ok(Math.min(h0, h1) > Math.max(f0, f1) + 1); assert.ok(Math.abs(h0 - h1) > .05 || Math.abs(f0 - f1) > .05); }
  assert.deepEqual(a.v, b.v); assert.notDeepEqual(ahead(a), ahead(c));
});
for (const plan of SITES) test(`${plan.id}: at every hiding place a body comes to rest on something, outside of walls`, () => {
  const level = site(plan, () => .4), bad = []; setLevel(level); let n = 0;
  for (const z of level.zones) for (const s of z.spots) {
    const at = { x: s.out.x, y: s.out.y || 0, z: s.out.z }, a = n++ * 2.4, q = hit([Math.sin(a) * 3, -Math.cos(a) * 3], { seed: (n % 10) / 10 }, at, 1); over(q);
    const { x } = q.fall, low = Math.min(...x.slice(0, 21).map(p => p[1] - support(p[0], -p[2], p[1] + .2))), inside = x.slice(0, 21).filter(p => hits(p[0], -p[2], p[1] - 1.2, 2.2, .1).some(b => !b.step && p[0] > b.x0 + .02 && p[0] < b.x1 - .02 && -p[2] > b.z0 + .02 && -p[2] < b.z1 - .02 && p[1] > b.y0 + .02 && p[1] < b.y1 - .02)).length;
    if (!q.fall.done || low < -.12 || inside || x[2][1] < (level.base || 0) - .1) bad.push([z.id, s.x, -s.z, at.y, `low ${low.toFixed(2)}`, `inside ${inside}`, `done ${q.fall.done} ${q.fall.age.toFixed(1)}`].join(' '));
  }
  assert.ok(n > 10); assert.deepEqual(bad, []);
});
