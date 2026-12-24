/* node --test tests/gait.test.mjs   walking and running, and the body that follows the look up and down */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Player, FEEL } from '../js/core/player.js';
import { figure } from '../js/figure.js';
import { BONE, REST, HEAD } from '../js/bones.js';
import { RAD } from '../js/core/util.js';
import { TROT } from '../js/moves.js';
import { GUNS } from '../js/core/combat.js';
import { readFileSync } from 'node:fs';

const H = 1 / 240, idle = { x: 0, y: 0, held: {}, pressed: [] }, AIM = { held: { aim: true } };
const place = (M, b, [x, y, z]) => [0, 1, 2].map(r => M[b * 12 + r * 4] * x + M[b * 12 + r * 4 + 1] * y + M[b * 12 + r * 4 + 2] * z + M[b * 12 + r * 4 + 3]), apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
/* somebody on an endless floor: the walls of the arena never come */
function walker() {
  const P = new Player(0, 14), home = { ...P.p }, pos = { x: 0, y: 0, z: 0 }, pose = {}; return { P, pos, pose, step(input) { P.step(H, { ...idle, ...input }, () => {}); pos.x += P.v.x * H; pos.z += P.v.z * H; Object.assign(P.p, home); P.v.y = 0; P.grounded = true; figure(P, pos, H, pose); } };
}
/* ball, heel and ankle of a foot, and whether it stands */
const foot = (M, i) => { const x = i ? -.1 : .1, at = [[x, 0, .12], [x, 0, -.055], [x, .06, 0]].map(q => place(M, BONE.leg[i] + 4, q)); return { at, low: at[0][1] < at[1][1] ? 0 : 1 }; };
/* how fast planted feet slide on the average, steps a second, share of the time with no foot on the floor; metres: from the line of one foot to that of the
   other, how far ahead of the body a foot lands, the ankles apart at most */
function steady(input, press) {
  const w = walker(); for (let i = 0; i < 360; i++) w.step({ ...input, pressed: i || !press ? [] : [press] }); let last = [0, 1].map(i => foot(w.pose.bones, i)), sum = 0, n = 0, air = 0, turns = 0, far = 0; const T = 720, marks = [], stood = w.pose.gait.feet.map(f => f.down);
  for (let k = 0; k < T; k++) { const was = w.pose.gait.phase; w.step(input); turns += (w.pose.gait.phase - was + 1) % 1; const now = [0, 1].map(i => foot(w.pose.bones, i)); let floor = 0; now.forEach((f, i) => { if (!w.pose.gait.feet[i].down) return; floor++; const p = last[i].at[f.low], q = f.at[f.low]; sum += Math.hypot(q[0] - p[0], q[2] - p[2]) / H; n++; }); air += !floor; last = now; far = Math.max(far, Math.hypot(now[0].at[2][0] - now[1].at[2][0], now[0].at[2][2] - now[1].at[2][2]));
    w.pose.gait.feet.forEach((f, i) => { if (f.down && !stood[i]) marks.push([f.x, f.z, now[i].at[2][0] - w.pos.x, now[i].at[2][2] - w.pos.z]); stood[i] = f.down; }); }
  const { v, speed } = w.P, x = v.x / speed, z = v.z / speed, mean = a => a.reduce((p, q) => p + q, 0) / a.length;
  return { slide: sum / n, steps: turns * 2 / (T * H), air: air / T, speed, wide: mean(marks.slice(1).map((b, i) => Math.abs((b[0] - marks[i][0]) * z - (b[1] - marks[i][1]) * x))), ahead: mean(marks.map(m => m[2] * x + m[3] * z)), far };
}
test('a planted foot stays where it is, in every direction; only running leaves the floor', () => {
  for (const [name, input, press, air, steps] of [['jog', { y: -1 }, null, [.25, .5], [2.7, 3.1]], ['back', { y: 1 }, null, [.25, .55], [2.7, 3.1]], ['sideways', { x: 1 }, null, [.3, .6], [3.1, 3.7]], ['diagonal', { x: -.7, y: -.7 }, null, [.25, .55], [2.8, 3.5]], ['sprint', { y: -1 }, 'sprint', [.3, .6], [2.8, 3.3]], ['aimed', { y: -1, ...AIM }, null, [0, .25], [2.6, 3.1]], ['crouched', { y: -1 }, 'slide', [0, .05], [2.4, 3]]]) {
    const r = steady(input, press), text = `${name}: ${JSON.stringify(r)}`; if (process.env.SHOW) console.log(text); assert.ok(r.slide < .35, text); assert.ok(r.air >= air[0] && r.air <= air[1], text); assert.ok(r.steps >= steps[0] && r.steps <= steps[1], text); if (press === 'sprint') { assert.ok(r.speed > FEEL.sprint * .95); continue; }
    assert.ok(r.wide < .15, `feet set wide apart: ${text}`); assert.ok(r.ahead < .33, `lands far ahead: ${text}`); assert.ok(r.far < .75, `a lunge: ${text}`);
  }
});
test('no foot jumps and no leg is torn when a sprint starts or stops, or the way turns round', () => {
  const w = walker(); let last = null, worst = 0; const way = [[.5, {}], [.6, { y: -1 }], [.8, { y: -1 }, 'sprint'], [.7, {}], [.5, { x: 1 }], [.5, { x: -1 }], [.5, { y: 1, ...AIM }], [.4, { x: .7, y: -.7 }], [.8, {}], [.5, {}, 'slide'], [.6, { y: -1 }], [1.2, {}, 'slide']];
  for (const [secs, input, press] of way) for (let i = 0; i < secs / H; i++) {
    w.step({ ...input, pressed: i || !press ? [] : [press] }); const { v } = w.P, now = [0, 1].map(k => foot(w.pose.bones, k).at[2]); if (last) now.forEach((q, k) => { worst = Math.max(worst, Math.hypot(q[0] - last[k][0] - v.x * H, q[1] - last[k][1], q[2] - last[k][2] - v.z * H)); }); last = now; assert.ok(w.pose.bones.every(Number.isFinite));
  }
  if (process.env.SHOW) console.log('largest step of a foot', worst); assert.ok(worst < .07, `${worst} m in ${H} s`); assert.ok(w.pose.gait.rest, 'stands still at the end');
});
test('after a stop one closing step at most', () => {
  for (const input of [{ y: -1 }, { x: 1 }, { y: 1, ...AIM }]) for (let n = 0; n < 6; n++) { const w = walker(), T = 260 + n * 13; let was = [true, true], steps = 0; for (let i = 0; i < T + 300; i++) { w.step(i < T ? input : {}); w.pose.gait.feet.forEach((f, k) => { steps += i > T + 24 && was[k] && !f.down; was[k] = f.down; }); } assert.ok(steps < 2, `${steps} steps`); assert.ok(w.pose.gait.rest); }
});
test('hands stay on the gun, the gun looks where the player does and the trunk goes along', () => {
  const grip = (M, i) => { const q = place(M, BONE.arm[i] + 4, REST.limbs[i].arm[2].o), G = BONE.gun * 12, d = q.map((v, r) => v - M[G + r * 4 + 3]); return [0, 1, 2].map(c => d[0] * M[G + c] + d[1] * M[G + 4 + c] + d[2] * M[G + 8 + c]); };
  for (const weapon of [0, 1, 2, 3]) for (const side of [1, -1]) for (const low of [0, 1]) for (const ads of [0, 1]) {
    const at = pitch => { const P = new Player(0, 14), pose = {}; Object.assign(P, { arms: GUNS, ammo: GUNS.map(w => w.mag), weapon, side, shoulder: side, low, ads, pitch: pitch * RAD }); for (let i = 0; i < 60; i++) figure(P, P.p, .02, pose); return pose; }, level = at(0), chest = p => place(p.bones, BONE.chest, [0, 1.42, 0])[2]; let before = -9;
    for (let a = -58; a <= 62; a += 10) {
      const p = at(a), M = p.bones, text = `gun ${weapon}, side ${side}, low ${low}, aimed ${ads}, ${a}°`; for (const i of [0, 1]) assert.ok(apart(grip(M, i), grip(level.bones, i)) < .02, `${text}: hand ${i} is off`); assert.ok(Math.abs(Math.asin(p.dir[1]) / RAD - a) < .1, `${text}: ${p.dir}`);
      const z = chest(p); assert.ok(z > before, `${text}: the trunk does not follow`); before = z; assert.ok(Math.abs(p.lamp[0] - level.lamp[0]) < .03, `${text}: the lamp dips`);
      const head = place(M, BONE.head, HEAD); for (let t = -.1; t < .5; t += .05) assert.ok(apart(head, place(M, BONE.gun, [0, 0, t])) > .2, `${text}: the gun is in the helmet`);
    }
    const lean = chest(at(-58)) - chest(at(62)); assert.ok(Math.abs(lean) > (ads ? .15 : .1), `${lean}`);
  }
});

test('a manner changes the body, not the step: planted feet stay, nothing jumps, feet go lower than without it', () => {
  const run = (manner, bare, press) => {
    const w = walker(); w.pose.manner = manner; w.P.bare = bare; let last = null, slide = 0, n = 0, top = 0, jerk = 0; const hand = M => [0, 1].map(k => place(M, BONE.arm[k] + 4, REST.limbs[k].arm[2].o));
    for (let i = 0; i < 1200; i++) {
      w.step({ y: -1, pressed: i || !press ? [] : [press] }); const M = w.pose.bones; assert.ok(M.every(Number.isFinite)); const now = { f: [0, 1].map(k => foot(M, k)), h: hand(M) }; if (last && i > 400) { now.f.forEach((f, k) => { top = Math.max(top, f.at[2][1]); if (!w.pose.gait.feet[k].down) return; const p = last.f[k].at[f.low], q = f.at[f.low]; slide += Math.hypot(q[0] - p[0], q[2] - p[2]) / H; n++; }); now.h.forEach((q, k) => { jerk = Math.max(jerk, apart([q[0] - w.P.v.x * H, q[1], q[2] - w.P.v.z * H], last.h[k]) / H); }); } last = now;
    }
    return { slide: slide / n, top, jerk };
  };
  for (const press of [null, 'sprint']) { const plain = run(null, false, press); for (const m of [TROT]) for (const bare of [false, true]) { const r = run(m, bare, press), text = `trot ${press || 'jog'} ${bare ? 'without' : 'with'} a gun: ${JSON.stringify(r)}`; if (process.env.SHOW) console.log(text); assert.ok(r.slide < .35, text); assert.ok(r.top < plain.top, text); assert.ok(r.jerk < 6, text); } }
});

/* where a hand sits as seen from the gun: does not change while it holds it */
const held = (M, i) => { const q = place(M, BONE.arm[i] + 4, REST.limbs[i].arm[2].o), G = BONE.gun * 12, d = q.map((v, r) => v - M[G + r * 4 + 3]); return Math.hypot(...[0, 1, 2].map(c => d[0] * M[G + c] + d[1] * M[G + 4 + c] + d[2] * M[G + 8 + c])); };
test('without shooting the pistol goes down into one hand, aiming and firing bring it back, the Stitcher stays in both', () => {
  const go = (w, secs, input = {}, press) => { let jump = 0, last = null; for (let i = 0; i < secs / H; i++) { w.step({ ...input, pressed: i || !press ? [] : [press] }); const M = w.pose.bones, now = [0, 1].map(k => place(M, BONE.arm[k] + 4, REST.limbs[k].arm[2].o)); if (last) now.forEach((q, k) => { jump = Math.max(jump, Math.hypot(q[0] - last[k][0] - w.P.v.x * H, q[1] - last[k][1], q[2] - last[k][2] - w.P.v.z * H) / H); }); last = now; } return jump; };
  for (const side of [1, -1]) for (const way of [{}, { y: -1 }]) {
    const w = walker(), one = side > 0 ? 0 : 1, text = `side ${side}, ${way.y ? 'running' : 'standing'}`; Object.assign(w.P, { weapon: 1, side, shoulder: side }); go(w, 1, way); const both = [0, 1].map(k => held(w.pose.bones, k));
    assert.ok(go(w, 3, way) < 6, `${text}: a hand is thrown down`); const M = w.pose.bones; assert.ok(Math.abs(held(M, one) - both[one]) < .02, `${text}: the hand with the gun lost it`); assert.ok(held(M, 1 - one) > both[1 - one] + .12, `${text}: the other hand is still there`); assert.ok(w.pose.dir[1] < -.05, `${text}: looks up, ${w.pose.dir}`);
    go(w, .2, { ...way, ...AIM }); assert.ok(Math.abs(held(w.pose.bones, 1 - one) - both[1 - one]) < .03, `${text}: not up again after .2 s of aiming`);
  }
  const s = walker(); s.P.weapon = 1; go(s, .9, { y: -1 }, 'sprint'); assert.ok(s.P.quiet > FEEL.quiet, 'sooner in a sprint'); const m = walker(); m.P.weapon = 0; go(m, 4); assert.ok(m.pose.easy < .001);
  const f = walker(); f.P.weapon = 1; go(f, 4); f.step({ pressed: ['fire'] }); assert.equal(f.P.shots, 1, 'the first shot waits for nothing'); assert.equal(f.P.quiet, 0);
});
test('the coat of the Detective does not tear while she moves, at the pockets it goes with the hips, and no leg comes through behind', () => {
  const b = readFileSync(new URL('../people/detective.bin', import.meta.url)), n = b.readUInt32LE(0), D = JSON.parse(b.subarray(4, 4 + n)), at = 4 + n, V = Array.from({ length: D.corners }, (_, i) => { const o = at + i * 32; return { p: [0, 4, 8].map(k => b.readFloatLE(o + k)), w: b[o + 23] / 255, a: b[o + 24], b: b[o + 25], c: b[o + 26], k: b[o + 27] / 255 }; }), edges = [], cloth = [];
  for (let i = 0; i < D.index; i += 3) { const t = [0, 1, 2].map(k => b.readUInt32LE(at + D.corners * 32 + (i + k) * 4)); if (t.every(k => V[k].a === BONE.coat[2] && V[k].p[2] < -.05 && V[k].p[1] < .8)) cloth.push(t.map(k => V[k])); for (let k = 0; k < 3; k++) { const p = V[t[k]], q = V[t[(k + 1) % 3]]; if ([p, q].some(v => BONE.coat.includes(v.a)) && p.p[1] < .95 && q.p[1] < .95) edges.push([p, q, apart(p.p, q.p)]); } } assert.ok(edges.length > 1000); const pockets = V.filter(v => BONE.coat.includes(v.a) && v.p[1] > .78 && v.p[1] < .86); assert.ok(pockets.length > 100); const calves = V.filter((v, k) => v.a >= BONE.leg[0] && v.a < BONE.gun && v.p[1] > .2 && v.p[1] < .8 && k % 3 === 0); assert.ok(calves.length > 100);
  for (const [name, input, press] of [['jog', { y: -1 }], ['sprint', { y: -1 }, 'sprint'], ['back', { y: 1 }], ['sideways', { x: 1 }], ['crouched', { y: -1 }, 'slide']]) {
    const w = walker(); w.pose.manner = TROT; let worst = 0, through = 0; const seen = pockets.map(() => [[9, 9, 9], [-9, -9, -9]]); for (let i = 0; i < 480; i++) { w.step({ ...input, pressed: i || !press ? [] : [press] }); if (i < 240 || i % 12) continue; const M = w.pose.bones, put = v => { const over = (p, bone, k) => { if (!k) return p; const q = place(M, bone, v.p); return p.map((x, i) => x + (q[i] - x) * k); }; return over(over(place(M, v.a, v.p), v.b, v.w), v.c, v.k); }; for (const [p, q, l] of edges) worst = Math.max(worst, apart(put(p), put(q)) - l);
      /* from every corner of a leg straight back: how far it stands out behind the cloth there */
      if (i % 24 === 0) { const at = new Map(), of = v => { let p = at.get(v); if (!p) at.set(v, p = put(v)); return p; }; for (const v of calves) { const q = of(v); let far = -Infinity; for (const t of cloth) { const [A, B, C] = t.map(of), d = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]), u = ((q[0] - A[0]) * (C[1] - A[1]) - (q[1] - A[1]) * (C[0] - A[0])) / d, k = ((B[0] - A[0]) * (q[1] - A[1]) - (B[1] - A[1]) * (q[0] - A[0])) / d; if (u >= 0 && k >= 0 && u + k <= 1) far = Math.max(far, A[2] + u * (B[2] - A[2]) + k * (C[2] - A[2])); } if (far > -Infinity) through = Math.max(through, q[2] - far); } }
      pockets.forEach((v, j) => { const d = put(v).map((x, r) => x - M[r * 4 + 3]); for (let c = 0; c < 3; c++) { const x = d[0] * M[c] + d[1] * M[4 + c] + d[2] * M[8 + c]; seen[j][0][c] = Math.min(seen[j][0][c], x); seen[j][1][c] = Math.max(seen[j][1][c], x); } }); }
    const swing = seen.reduce((s, [a, b]) => s + apart(a, b), 0) / seen.length; if (name === 'jog' || name === 'sprint') assert.ok(swing < .025, `${name}: the pockets swing ${swing} m against the hips`);
    if (process.env.SHOW) console.log(name, 'stretched by', worst, 'a leg through by', through); assert.ok(worst < .12, `${name}: an edge is ${worst} m longer`); if (name === 'jog' || name === 'sprint') assert.ok(through < .02, `${name}: a leg stands out of the coat by ${through} m`);
  }
});
