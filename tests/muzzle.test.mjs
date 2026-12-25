/* node --test tests/muzzle.test.mjs   the gun at corners and walls: led past them, pulled in and raised, never in them */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { Player } from '../js/core/player.js';
import { defaultSettings } from '../js/core/settings.js';
import { GUNS } from '../js/core/combat.js';
import { Site } from '../js/modes/site.js';
import { close } from '../js/core/site.js';
import { SITES } from '../js/core/sites.js';
import { Mate, pack, unpack } from '../js/core/mate.js';
import { buried, cast, clear, hits, setLevel } from '../js/core/world.js';
import { figure } from '../js/figure.js';
import { BONE, REST } from '../js/bones.js';

const box = (x0, x1, z0, z1, y1 = 3) => ({ x0, x1, z0, z1, y0: 0, y1 }), flip = (s, b) => s > 0 ? b : { ...b, x0: -b.x1, x1: -b.x0 }, spot = a => ({ x: a[0], y: a[1], z: a[2] }), rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const place = (M, b, [x, y, z]) => [0, 1, 2].map(r => M[b * 12 + r * 4] * x + M[b * 12 + r * 4 + 1] * y + M[b * 12 + r * 4 + 2] * z + M[b * 12 + r * 4 + 3]), gunAt = M => [3, 7, 11].map(i => M[BONE.gun * 12 + i]), apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
/* where a hand is, seen from the gun */
const held = (M, i) => { const q = place(M, BONE.arm[i] + 4, REST.limbs[i].arm[2].o), d = q.map((v, r) => v - gunAt(M)[r]), G = BONE.gun * 12; return [0, 1, 2].map(c => d[0] * M[G + c] + d[1] * M[G + 4 + c] + d[2] * M[G + 8 + c]); };
function stand(solid, weapon, side, low, ads, who = P => P) {
  setLevel({ solid, base: 0 }); const P = new Player(0, 0), pose = {}; Object.assign(P, { p: { x: 0, y: 0, z: 0 }, arms: GUNS, ammo: GUNS.map(g => g.mag), weapon, side, shoulder: side, low, goal: low, want: low, ads, eye: low ? 1.12 : 1.575 }); const Q = who(P);
  for (let i = 0; i < 60; i++) figure(Q, Q.p, 1 / 60, pose); return pose;
}
const every = f => { for (const weapon of [0, 1, 2, 3]) for (const side of [1, -1]) for (const low of [0, 1]) for (const ads of [0, 1]) f(weapon, side, low, ads, `${GUNS[weapon].name}, side ${side}, low ${low}, ads ${ads}`); setLevel(null); };
const free = (pose, text) => { assert.ok(clear(spot(gunAt(pose.bones)), spot(pose.muzzle)), `${text}: the barrel is in the wall`); assert.ok(!buried(spot(pose.muzzle)), `${text}: the muzzle is in the wall`); };

test('at a corner the gun goes to where the reticle looks past it, and both hands stay on it', () => every((weapon, side, low, ads, text) => {
  const open = stand([], weapon, side, low, ads), pose = stand([flip(side, box(-6, .27, -3, -.36))], weapon, side, low, ads); free(pose, text); assert.ok(pose.muzzle[0] * side > .27, text); assert.equal(pose.raised, 0, text); assert.ok(pose.dir[2] < -.99, `${text}: it still looks ahead`);
  for (const i of [0, 1]) assert.ok(apart(held(open.bones, i), held(pose.bones, i)) < .02, `${text}: hand ${i} is off the gun`);
}));
test('with a wall straight ahead it is pulled in and the barrel goes up; in the open nothing changes', () => every((weapon, side, low, ads, text) => {
  const open = stand([], weapon, side, low, ads), pose = stand([box(-5, 5, -3, -.36)], weapon, side, low, ads); free(pose, text); assert.ok(pose.dir[1] > .8, `${text}: up ${pose.dir[1]}`); for (const i of [0, 1]) assert.ok(apart(held(open.bones, i), held(pose.bones, i)) < .02, `${text}: hand ${i} is off the gun`);
  assert.deepEqual([open.past, open.raised, open.drawn], [0, 0, 0], text); const far = stand([box(-5, 5, -9, -2)], weapon, side, low, ads); assert.ok(apart(open.muzzle, far.muzzle) < 1e-6, text);
}));
test('the gun of the other player does the same', () => every((weapon, side, low, ads, text) => {
  const seen = P => { const m = new Mate(), q = unpack(JSON.parse(JSON.stringify(pack(P, 1)))); assert.ok(q); m.show(q, q, 0, 0); return m; }; for (const wall of [box(-5, 5, -3, -.36), flip(side, box(-6, .27, -3, -.36))]) free(stand([wall], weapon, side, low, ads, seen), text);
}));

const idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] };
const enter = (id, rand) => { const e = new Engine(defaultSettings()), m = new Site(e, { rand, level: 3, place: id }); e.mode = m; m.t = 1; for (const g of m.level.gates) { g.open = true; g.k = 1; } close(m.level); m.nav.gates(); m.step = () => { }; e.foes = []; return e; };
/* somebody close to a wall and looking about there, as in the game */
function atWall(e, r) {
  const { level, nav } = e.mode, b = level.bounds; for (;;) {
    setLevel(level); const c = Math.floor(r() * nav.n), x = nav.X[c], y = nav.Y[c], z = nav.Z[c], a = r() * 6.283, d = cast(x, y + 1, z, Math.sin(a), 0, -Math.cos(a), 5); if (d > 4.9 || d < .4) continue;
    const w = d - .36 - r() * .25, px = x + Math.sin(a) * w, pz = z - Math.cos(a) * w; if (px < b.x0 || px > b.x1 || pz < b.z0 || pz > b.z1 || nav.cell(px, pz, y) < 0 || hits(px, pz, y, 1.8, .35).length) continue; const P = e.player, side = r() < .5 ? 1 : -1, low = +(r() < .3);
    Object.assign(P.p, { x: px, y, z: pz }); Object.assign(P, { v: { x: 0, y: 0, z: 0 }, weapon: Math.floor(r() * 4), side, shoulder: side, low, goal: low, want: low, reach: null, grounded: true, state: 'run', ammo: GUNS.map(() => 99) }); e.snap(); e.face(a + (r() - .5) * 2.4); return P;
  }
}
for (const { id } of SITES) test(`${id}: close to its walls the barrel is outside of them, and a shot leaves on the side the reticle looks at`, () => {
  const r = rng(77), e = enter(id, r), N = 160; let inside = 0, through = 0; for (let i = 0; i < N; i++) {
    const P = atWall(e, r), pose = {}, aim = r() < .5; for (let k = 0; k < 30; k++) { P.quiet = 0; e.frame(1 / 60, { ...idle, held: { aim } }); figure(P, P.p, 1 / 60, pose); } setLevel(e.level); const m = spot(pose.muzzle), c = e.cam, far = cast(c.x, c.y, c.z, c.f.x, c.f.y, c.f.z, 60) - .05, to = { x: c.x + c.f.x * far, y: c.y + c.f.y * far, z: c.z + c.f.z * far };
    inside += !clear(spot(gunAt(pose.bones)), m) || buried(m); const x = to.x - m.x, y = to.y - m.y, z = to.z - m.z, l = Math.hypot(x, y, z), n = Math.min(l, 2.4); if (pose.raised < .01 && far > 2.6) through += cast(m.x, m.y, m.z, x / l, y / l, z / l, n) < n - .05;
  } setLevel(null); if (process.env.SHOW) console.log(id, { inside, through, of: N }); assert.ok(inside <= N * .02, `${inside} of ${N} in a wall`); assert.ok(through <= N * .02, `${through} of ${N} shots through a corner`);
});
test('walking along a wall, past corners and turning there, the gun is led and never thrown', () => {
  const r = rng(5), e = enter('factory', r); let worst = 0, shots = 0, bad = 0, spent = 0, frames = 0; for (let i = 0; i < 40; i++) {
    const P = atWall(e, r), pose = {}, lx = (r() - .5) * 2, ly = (r() - .5) * 2, rx = (r() - .5) * .5; P.weapon = 0; let last = null; for (let k = 0; k < 150; k++) {
      const was = P.shots; e.frame(1 / 100, { ...idle, lx, ly, rx, held: { fire: k > 40 } }); P.ammo[0] = 30; P.hp = 100; P.quiet = 0; const t = performance.now(); figure(P, P.p, 1 / 100, pose); spent += performance.now() - t; frames++; setLevel(e.level); const at = gunAt(pose.bones).map((v, n) => v - [P.p.x, P.p.y, P.p.z][n]);
      if (last && k > 20) worst = Math.max(worst, apart(at, last)); last = at; if (P.shots > was) { shots++; bad += buried(spot(pose.muzzle)); }
    }
  } setLevel(null); if (process.env.SHOW) console.log({ worst, shots, bad, ms: spent / frames }); assert.ok(worst < .11, `${worst} m in a frame`);   // .07 of it is a step of a stair under her
  assert.ok(shots > 300 && bad <= shots * .03, `${bad} of ${shots} shots with the muzzle in a wall`);
});
