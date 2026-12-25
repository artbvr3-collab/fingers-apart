/* node --test tests/clear.test.mjs   nothing of a person is seen inside what they vault or climb: every corner and the middle of every triangle (a big one may cut the edge of a box by a few centimetres: the coat, for a moment, as she lands behind a crate) of the drawn figure, as the shader places
   them, against the real boxes; every kind of move, every skin, both shoulders. And how little is left to the shader: the pose alone has to be nearly out of it. No Chrome.
   SHOW=1: how deep each move is, in the pose and as drawn */
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Player, FEEL } from '../js/core/player.js'; import { setLevel } from '../js/core/world.js'; import { figure } from '../js/figure.js'; import { SKINS, wear } from '../js/skins.js'; import { FLOATS } from '../js/sculpt.js'; import { packed, pressed, BOXES } from '../js/clear.js'; import { VERT, ROW } from '../js/glsl-people.js'; import { BONE, BONES } from '../js/bones.js'; import { hung } from '../js/cloth.js';
FEEL.railFloor = 9;   // also check high rails on a floor above

const H = 1 / 240, EACH = 6, box = (z0, z1, y0, y1, more = {}) => ({ kind: 'crate', x0: -3, x1: 3, z0, z1, y0, y1, ...more }), rail = (y0, more = {}) => box(-.08, 0, y0, y0 + 1.1, { kind: 'rail', thin: true, ...more });
const deck = y => [box(-6, 0, 0, y, { kind: 'deck' }), rail(y)], MOVES = {};
for (const h of [.6, .9, 1.2, 1.3]) { MOVES[`vault ${h} m`] = { solid: [box(-1, 0, 0, h)], press: .95, sprint: true }; MOVES[`up ${h} m`] = { solid: [box(-2.2, 0, 0, h)], press: .75 }; }
for (const h of [1.5, 2, 2.4]) MOVES[`pull ${h} m`] = { solid: [box(-2.2, 0, 0, h, { kind: 'stack' })], press: .65 }; for (const h of [2.6, 3]) MOVES[`caught ${h} m`] = { solid: [box(-2.2, 0, 0, h, { kind: 'stack' })], press: 1.2, hold: true };
MOVES['low rail'] = { solid: [rail(0)], press: .75 }; MOVES['low rail, sprint'] = { solid: [rail(0)], press: .95, sprint: true }; for (const y of [.4, 1, 1.8]) MOVES[`rail on ${y} m`] = { solid: deck(y), press: .65 };
MOVES['stair rail'] = { solid: [box(-6, 0, 0, 1, { kind: 'deck' }), rail(1, { y1: 2.9, slope: { along: 'x', a: -3, b: 3, y0: .4, y1: 1.6 } })], press: .65 };

const all = w => { for (;;) { const q = w.next(); if (q.done) return q.value; } };
/* the drawn figure: corners [place, up to three bones and their shares] and triangles, a part of them */
function body(s) {
  const V = [], T = [], { data: d, index } = all(wear(s)).fine; for (let i = 0; i < d.length; i += FLOATS) V.push([d[i], d[i + 1], d[i + 2], d[i + 12], d[i + 13], d[i + 14], 0, 0]); for (const i of index) T.push(i);
  if (s.file) { const b = readFileSync(new URL(`../${s.file}.bin`, import.meta.url)), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n)), at = 4 + n, first = V.length; for (let i = 0; i < head.corners; i++) { const o = at + i * 32; V.push([b.readFloatLE(o), b.readFloatLE(o + 4), b.readFloatLE(o + 8), b[o + 24], b[o + 25], b[o + 23] / 255, b[o + 26], b[o + 27] / 255]); } for (let i = 0; i < head.index; i++) T.push(first + b.readUInt32LE(at + head.corners * 32 + i * 4)); }
  const step = 3 * Math.ceil(T.length / 3 / 2500), few = []; for (let i = 0; i + 2 < T.length; i += step) few.push([V[T[i]], V[T[i + 1]], V[T[i + 2]]]); return few.filter(t => t.every(v => v[1] > .3 || v[3] > 14));   // the sculpted figure has a crumb of 4 mm at its foot that hangs on the chest
}
const cloth = new Map(), net = v => { let w = cloth.get(v); if (w === undefined) cloth.set(v, w = v[3] === BONE.coat[2] || v[4] === BONE.coat[2] ? hung(v) : null); return w; };
function place(B, v, drape) { const o = [0, 0, 0]; for (let r = 0; r < 3; r++) { const f = b => { const k = b * 12 + r * 4; return B[k] * v[0] + B[k + 1] * v[1] + B[k + 2] * v[2] + B[k + 3]; }; let p = f(v[3]); if (v[5] > .001) p += (f(v[4]) - p) * v[5]; if (v[7] > .002) p += (f(v[6]) - p) * v[7]; const w = drape > 0 && net(v); if (w) p += (w.reduce((s, [b, k]) => s + f(b) * k, 0) - p) * drape; o[r] = p; } return o; }
const topAt = (b, p) => b.slope ? b.slope.y0 + (b.slope.y1 - b.slope.y0) * (p[0] - b.slope.a) / (b.slope.b - b.slope.a) + 1.03 : b.y1, into = (p, solid) => { let m = 0; for (const b of solid) m = Math.max(m, Math.min(p[0] - b.x0, b.x1 - p[0], p[2] - b.z0, b.z1 - p[2], p[1] - b.y0, topAt(b, p) - p[1])); return m; };
function film(M, skin, few, side) {
  setLevel({ solid: M.solid, shut: [], ramps: [], base: 0, zones: [{ id: 'a', rect: [-50, -50, 50, 50, -10, 50] }] }); const P = new Player(0, 4), pose = { manner: skin.manner, sling: skin.sling, caped: skin.cape }; P.p = { x: 0, y: 0, z: M.sprint ? 4.6 : 2.6 }; P.yaw = P.body = 0; P.side = P.shoulder = side; P.weapon = 1;
  let input = M.sprint ? ['sprint'] : [], done = false, from = -1, to = -1; const worst = { corner: 0, middle: 0, pose: 0, at: 0 };
  for (let i = 0; i < 1500 && !(to > 0 && i > to + 48); i++) {
    if (!done && P.p.z <= M.press) { input = ['jump']; done = true; } P.step(H, { x: 0, y: -1, held: M.hold && done ? { jump: true } : {}, pressed: input }, () => {}); input = []; if (P.move && from < 0) from = i; if (from >= 0 && to < 0 && !P.move) to = i; figure(P, { ...P.p }, H, pose); if (from < 0 || (i - from) % EACH) continue;
    const n = packed(pose.boxes); for (const t of few) { const q = t.map(v => place(pose.bones, v, pose.caped ? 0 : pose.drape)), raw = Math.max(...q.map(p => into(p, M.solid))); if (raw > worst.pose) { worst.pose = raw; worst.at = (i - from) * H; } if (!raw && Math.min(...q.map(p => p[2])) > .3) continue; for (const p of q) worst.corner = Math.max(worst.corner, into(pressed(p, n), M.solid)); worst.middle = Math.max(worst.middle, into([0, 1, 2].map(k => (q[0][k] + q[1][k] + q[2][k]) / 3), M.solid)); }
  } setLevel(null); assert.ok(to > 0, 'no move'); return worst;
}
for (const skin of SKINS) test(`${skin.id}: nothing is seen inside a crate, a stack, a deck or a rail, in no move`, () => {
  const few = body(skin); for (const [name, M] of Object.entries(MOVES)) for (const side of [1, -1]) { const w = film(M, skin, few, side), text = `${skin.id}, ${name}, shoulder ${side}: ${JSON.stringify(w)}`; if (process.env.SHOW) console.log(name.padEnd(18), side, 'pose', (w.pose * 100).toFixed(1), 'at', w.at.toFixed(2), 'drawn', (w.corner * 100).toFixed(2), (w.middle * 100).toFixed(2)); assert.ok(w.corner < .001, text); assert.ok(w.middle < .06, text); }
});
test('the shader has the same boxes: their place on the sheet, and as many', () => { assert.equal(ROW, BONES * 3 + 2 + BOXES * 2 + 1); assert.match(VERT, /vP = pressed\(/); assert.equal(packed([{ x0: 0, z0: 0, x1: 1, z1: 1, y0: 0, y1: 1 }]).length, 8); assert.equal(packed(null).length, 0); });
test('the recorded pull-up goes over a wall by itself: no hip, knee or foot in it, no knee at the shoulders or far out to the side', async () => {
  const { clipAt } = await import('../js/core/clip.js'), { LEG, add, unit, dot } = await import('../js/bones.js');
  for (let t = .1; t <= 2.5; t += .02) for (const [n, e] of [['A', 1], ['B', -1]]) {
    const c = id => clipAt('pull', id, t, -1), hip = c('hip'), j = add(hip, [e * .1, 0, 0]), foot = c('foot' + n), d = add(foot, j, -1), long = Math.min(Math.hypot(...d), LEG[0] + LEG[1]), u = unit(d), pole = c('knee' + n), knee = add(add(j, u, long / 2), unit(add(pole, u, -dot(pole, u))), Math.sqrt(Math.max(0, LEG[0] ** 2 - long * long / 4)));
    for (const [what, p, r] of [['hip', hip, .1], ['knee', knee, .065], ['foot', foot, .05]]) assert.ok(Math.min(p[2] + r, r - p[1]) < .02, `${what} ${n} at ${t.toFixed(2)} s: ${p}`); assert.ok(knee[1] < hip[1] + c('neck')[1] + .05, `knee ${n} over the shoulders at ${t.toFixed(2)} s`); assert.ok(e * knee[0] < .4, `knee ${n} far out at ${t.toFixed(2)} s`);
  }
});
