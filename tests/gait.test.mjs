/* node --test tests/gait.test.mjs   walking and running, and the body that follows the look up and down */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Player, FEEL } from '../js/core/player.js';
import { figure, GAIT } from '../js/figure.js';
import { BONE, REST, HEAD, add } from '../js/bones.js';
import { RAD } from '../js/core/util.js';
import { TROT, MARCH, STRIDE } from '../js/moves.js';
import { setLevel, stairAt } from '../js/core/world.js';
import { SITES, ARENAS, RANGES } from '../js/core/sites.js';
import { site } from '../js/core/site.js';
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
  for (const press of [null, 'sprint']) { const plain = run(null, false, press); for (const m of [TROT, MARCH, STRIDE]) for (const bare of [false, true]) { const r = run(m, bare, press), text = `${m === TROT ? 'trot' : m === MARCH ? 'march' : 'stride'} ${press || 'jog'} ${bare ? 'without' : 'with'} a gun: ${JSON.stringify(r)}`; if (process.env.SHOW) console.log(text); assert.ok(r.slide < .35, text); assert.ok(r.top < plain.top, text); assert.ok(r.jerk < 6, text); } }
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

test('the short cape does not tear, blows back in a run, comes to rest again and never swings into the body', () => {
  const b = readFileSync(new URL('../people/andromeda.bin', import.meta.url)), n = b.readUInt32LE(0), D = JSON.parse(b.subarray(4, 4 + n)), at = 4 + n, cloth = v => BONE.coat.includes(v.b) || BONE.coat.includes(v.c) && v.k > 0, V = Array.from({ length: D.corners }, (_, i) => { const o = at + i * 32; return { p: [0, 4, 8].map(k => b.readFloatLE(o + k)), w: b[o + 23] / 255, a: b[o + 24], b: b[o + 25], c: b[o + 26], k: b[o + 27] / 255 }; }), edges = [];
  for (let i = 0; i < D.index; i += 3) { const t = [0, 1, 2].map(k => V[b.readUInt32LE(at + D.corners * 32 + (i + k) * 4)]); if (t.some(cloth)) for (let k = 0; k < 3; k++) edges.push([t[k], t[(k + 1) % 3], apart(t[k].p, t[(k + 1) % 3].p)]); } assert.ok(edges.length > 2000);
  const swing = w => { const M = w.pose.bones, z = i => [0, 1, 2].map(r => M[BONE.coat[i] * 12 + r * 4 + 1] - M[BONE.chest * 12 + r * 4 + 1]), f = [0, 1, 2].map(r => M[BONE.chest * 12 + r * 4 + 2]); return [1, 2].map(i => z(i).reduce((s, v, r) => s - v * f[r], 0)); };   // how far a piece hangs forwards against the chest: before it, behind it
  for (const [name, input, press] of [['stand', {}], ['jog', { y: -1 }], ['sprint', { y: -1 }, 'sprint'], ['back', { y: 1 }], ['sideways', { x: 1 }], ['aimed', { y: -1, ...AIM }], ['crouched', { y: -1 }, 'slide']]) {
    const w = walker(); w.pose.manner = STRIDE; w.pose.caped = true; let worst = 0, front = 9, back = -9, mean = 0, count = 0; for (let i = 0; i < 480; i++) { w.step({ ...input, pressed: i || !press ? [] : [press] }); const [f, a] = swing(w); front = Math.min(front, f); back = Math.max(back, a); if (i >= 240) { mean += a; count++; } if (i < 240 || i % 12) continue; const M = w.pose.bones, put = v => { const over = (p, bone, k) => { if (!k) return p; const q = place(M, bone, v.p); return p.map((x, r) => x + (q[r] - x) * k); }; return over(over(place(M, v.a, v.p), v.b, v.w), v.c, v.k); }; for (const [p, q, l] of edges) worst = Math.max(worst, apart(put(p), put(q)) - l); }
    mean /= count; const text = `${name}: an edge ${worst} m longer, before ${front}, behind ${back}, on the average ${mean}`; if (process.env.SHOW) console.log(text); assert.ok(worst < .12, text); assert.ok(front > -.01 && back < .01, text); if (name === 'jog' || name === 'sprint') assert.ok(mean < -.1, `hangs like a board: ${text}`); if (name === 'jog') { for (let i = 0; i < 720; i++) w.step({}); const was = swing(w); w.step({}); assert.ok(apart(was, swing(w)) < .002, 'it does not come to rest'); }
  }
});

/* a stair of n steps like those of the sites, along -z from 0, with a floor before and behind it */
const DEEP = 5.667 / 19, HIGH = 3.4 / 19, stairs = n => ({ q: { along: 'z', x0: -3, x1: 3, z0: -n * DEEP - .1, z1: DEEP / 2, a: DEEP / 2, b: DEEP / 2 - n * DEEP, y0: 0, y1: n * HIGH, n }, top: z => Math.max(0, Math.min(n, Math.ceil(-z / DEEP - 1e-9))) * HIGH, slope: z => Math.max(0, Math.min(n, (DEEP / 2 - z) / DEEP)) * HIGH });
/* on it: metres a sole goes into a step while it swings and while it stands, stands over it, slides a second; the fastest a foot gets against the body */
function climb(n, from, yaw, input, press, secs, manner = TROT) {
  const { q, top, slope } = stairs(n), w = walker(), { P, pose } = w, pos = { x: 0, y: slope(from), z: from }, home = { ...P.p }, r = { cut: 0, sunk: 0, over: 0, slide: 0, fast: 0 }; let last = null, count = 0; pose.manner = manner; P.yaw = P.body = yaw;
  try { for (let i = 0; i < secs / H; i++) {
    const soon = pos.z + P.v.z * FEEL.stairsAhead; P.onStairs = Math.max(0, Math.min(1, P.onStairs + (soon > q.z0 && soon < q.z1 ? H : -H) / FEEL.stairsIn)); setLevel(null); P.step(H, { ...idle, ...input, pressed: i || !press ? [] : [press] }, () => {}); pos.z += P.v.z * H; pos.y = slope(pos.z); Object.assign(P.p, home); P.v.y = 0; P.grounded = true; setLevel({ ramps: [q], solid: [], shut: [] }); figure(P, pos, H, pose); if (i < 200) continue;
    const now = [0, 1].map(k => ({ down: pose.gait.feet[k].down, y: pose.gait.feet[k].y, at: [[k ? -.1 : .1, 0, .17], [k ? -.1 : .1, 0, -.055], [k ? -.1 : .1, 0, GAIT.ball]].map(p => place(pose.bones, BONE.leg[k] + 4, p)) }));
    now.forEach((f, k) => { const into = Math.max(...f.at.map(p => top(p[2]) - p[1])), was = last?.[k]; if (f.down) { r.sunk = Math.max(r.sunk, into); r.over = Math.max(r.over, Math.min(...f.at.map(p => p[1])) - f.y); } else r.cut = Math.max(r.cut, into); if (!was) return; r.fast = Math.max(r.fast, Math.hypot(f.at[1][0] - was.at[1][0], f.at[1][1] - was.at[1][1], f.at[1][2] - was.at[1][2] - P.v.z * H) / H); if (f.down && was.down) { const j = f.at[0][1] > f.at[1][1] ? 1 : 2;   /* it rolls over its heel or over the ball */ r.slide += apart(f.at[j], was.at[j]) / H; count++; } }); last = now;
  } } finally { setLevel(null); } r.slide /= count || 1; return { ...r, end: pos.z, rest: pose.gait.rest };
}
test('on stairs every foot stands on a step, up and down, whichever way the body looks', () => {
  for (const [name, input, press, turn] of [['walk', { y: -.5 }], ['jog', { y: -1 }], ['sprint', { y: -1 }, 'sprint'], ['crouched', { y: -1 }, 'slide'], ['aimed', { y: -1, ...AIM }], ['back', { y: 1 }, null, Math.PI], ['sideways', { x: 1 }, null, -Math.PI / 2]]) for (const up of [true, false]) for (const m of [TROT, MARCH, STRIDE]) {
    const r = climb(600, up ? 0 : -90, (turn || 0) + (up ? 0 : Math.PI), input, press, 3, m), text = `${name} ${up ? 'up' : 'down'}: ${JSON.stringify(r)}`; if (process.env.SHOW) console.log(text);
    assert.ok(r.sunk < .04, `a foot in a step, ${text}`); assert.ok(r.over < .08, `a foot in the air, ${text}`); assert.ok(r.cut < .13, `through an edge, ${text}`); assert.ok(r.slide < .55, `slides, ${text}`);   /* nearly all of it in the first hundredth of a second, when the leg reaches down */ assert.ok(r.fast < 15, `thrown, ${text}`);
  }
});
test('onto a stair and off it again no foot jumps, and somebody can stand on one', () => {
  for (const up of [true, false]) for (const press of [null, 'sprint']) for (let n = 0; n < 12; n++) { const r = climb(19, up ? 3 + n * .12 : -9 - n * .12, up ? 0 : Math.PI, { y: -1 }, press, 4), text = `${up ? 'up' : 'down'} ${press || 'jog'}: ${JSON.stringify(r)}`; if (process.env.SHOW) console.log(text); assert.ok(up ? r.end < -6 : r.end > .5, text); assert.ok(r.fast < 15, text); assert.ok(r.sunk < .09, text); }
  for (const yaw of [0, Math.PI / 2, Math.PI, -2.4]) for (const z of [-1, -1.13, -2.21]) { const r = climb(19, z, yaw, {}, null, 2); assert.ok(r.rest, `steps on the spot, looking ${yaw}`); assert.ok(r.sunk < .04 && r.over < .06, JSON.stringify(r)); }
});
test('the steps of the feet are those that are drawn, on every site', () => {
  for (const plan of [...SITES, ...ARENAS, ...RANGES]) { const l = site(plan); setLevel(l); try { const steps = l.solid.filter(b => b.kind === 'step'); assert.ok(steps.length); for (const b of steps) { const on = stairAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, b.y1); assert.ok(on && Math.abs(on.y - b.y1) < .001, `${plan.id}: ${on?.y} against ${b.y1}`); } } finally { setLevel(null); } }
});
test('on the way the pistol hangs heavy in one hand: arm down, out and back, the barrel after it, late when the body starts', () => {
  for (const side of [1, -1]) for (const press of [null, 'sprint']) {
    const w = walker(), k = side > 0 ? 0 : 1, text = `side ${side} ${press || 'jog'}`; Object.assign(w.P, { weapon: 1, side, shoulder: side }); let swing = [9, -9]; for (let i = 0; i < 5 / H; i++) { w.step({ y: -1, pressed: i || !press ? [] : [press] }); if (i < 4 / H) continue; const M = w.pose.bones, hand = place(M, BONE.arm[k] + 4, REST.limbs[k].arm[2].o), hip = place(M, BONE.pelvis, REST.pelvis.o), shoulder = place(M, BONE.arm[k] + 1, REST.limbs[k].arm[0].o), z = -(hand[2] - hip[2]);
      assert.ok(shoulder[1] - hand[1] > .36, `${text}: held up`); assert.ok((hand[0] - shoulder[0]) * side > .15, `${text}: at the body`); assert.ok(-(hand[2] - shoulder[2]) < 0, `${text}: before the shoulder`); assert.ok(w.pose.dir[1] < -.6 && w.pose.dir[0] * side > .1 && w.pose.dir[2] > 0, `${text}: looks to ${w.pose.dir}`); assert.ok(w.pose.muzzle[1] > .1, `${text}: in the floor`); swing = [Math.min(swing[0], z), Math.max(swing[1], z)]; }
    assert.ok(swing[1] - swing[0] < .2, `${text}: swings like nothing, ${swing}`);
  }
});
test('in a walk the pistol hangs beside the leg, closer to the body than in a jog and not in it, and nothing jumps in between', () => {
  for (const manner of [TROT, STRIDE]) for (const side of [1, -1]) {
    const k = side > 0 ? 0 : 1, out = y => { const w = walker(); w.pose.manner = manner; Object.assign(w.P, { weapon: 1, side, shoulder: side }); let hand = 0, tip = 0, n = 0, near = 9; for (let i = 0; i < 5 / H; i++) { w.step({ y }); if (i < 4 / H) continue; const M = w.pose.bones, at = v => (v[0] - w.pos.x) * side; hand += at(place(M, BONE.arm[k] + 4, REST.limbs[k].arm[2].o)); tip += at(w.pose.muzzle); near = Math.min(near, at(w.pose.muzzle)); n++; } return { hand: hand / n, tip: tip / n, near, v: w.P.speed }; }, walk = out(-.5), jog = out(-1), text = JSON.stringify({ side, walk, jog }); if (process.env.SHOW) console.log(text);
    assert.ok(walk.hand < jog.hand - .08 && walk.tip < jog.tip - .15, text); assert.ok(walk.near > .2, `in the leg: ${text}`);
    const w = walker(); w.pose.manner = manner; Object.assign(w.P, { weapon: 1, side, shoulder: side }); let last = null, fast = 0; for (let i = 0; i < 1440; i++) { w.step({ y: Math.floor(i / 240) % 2 ? -1 : -.5 }); const m = w.pose.muzzle.map((v, j) => v - [w.pos.x, 0, w.pos.z][j]); if (i > 900) fast = Math.max(fast, apart(m, last) / H); last = m; } assert.ok(fast < 6, `${fast} m/s`);
  }
});
test('the heavy pistol changes hands, comes up and sets off in one movement, no frame throws it', () => {
  for (const press of [null, 'sprint']) for (const what of ['shoulder', 'aim', 'stop', 'crouch']) {
    const w = walker(); w.P.weapon = 1; let last = null, fast = 0; for (let i = 0; i < 1440; i++) { const mid = i > 480 && i < 960, turn = i === 480 || i === 960; w.step({ y: what === 'stop' && mid ? 0 : -1, ...(what === 'aim' && mid ? AIM : {}), pressed: !i && press ? [press] : turn && what === 'shoulder' ? ['shoulder'] : turn && what === 'crouch' ? ['slide'] : [] }); const m = w.pose.muzzle.map((v, j) => v - [w.pos.x, 0, w.pos.z][j]); if (i > 300) fast = Math.max(fast, apart(m, last) / H); last = m; }
    if (process.env.SHOW) console.log(press || 'jog', what, fast); assert.ok(fast < 27, `${press || 'jog'} ${what}: ${fast} m/s`);
  }
});
/* a whole stair with a deck at its top, and the player really on it */
function flight(up, press = 'sprint') {
  const { q } = stairs(19), top = 19 * HIGH, level = { ramps: [q], solid: [{ kind: 'deck', x0: -9, x1: 9, z0: -30, z1: -19 * DEEP, y0: top - .2, y1: top }], shut: [], base: 0, bounds: { x0: -40, x1: 40, z0: -40, z1: 40 } }, P = new Player(0, 0), pose = { manner: TROT }, rows = []; let was = [true, true];
  Object.assign(P.p, { x: 0, y: up ? 0 : top, z: up ? 5 : -19 * DEEP - 5 }); P.yaw = P.body = up ? 0 : Math.PI; setLevel(level);
  try { for (let i = 0; i < 4.5 / H; i++) { P.step(H, { ...idle, y: -1, pressed: i || !press ? [] : [press] }, () => {}); figure(P, P.p, H, pose); const feet = pose.gait.feet.map(f => f.down); rows.push({ z: P.p.z, y: P.p.y, v: P.speed, on: P.p.z < -.3 && P.p.z > -19 * DEEP + .3, air: !P.grounded, steps: feet.map((d, k) => d && !was[k] ? pose.gait.feet[k].step?.k : null).filter(k => k != null) }); was = feet; } } finally { setLevel(null); } return rows;
}
test('a sprint is slower on stairs, there and nowhere else, without a jolt, and every foot goes over as many steps', () => {
  for (const up of [true, false]) {
    const rows = flight(up), on = rows.filter(r => r.on), text = up ? 'up' : 'down', mid = on.slice(on.length / 4 | 0), before = rows.filter(r => up ? r.z < 1.2 && r.z > 1 : r.z > -19 * DEEP - 1.2 && r.z < -19 * DEEP - 1), after = rows.at(-1);
    assert.ok(before.every(r => r.v > FEEL.sprint - .1), `${text}: slow before the stair`); assert.ok(mid.every(r => Math.abs(r.v - FEEL.stairs) < .15), `${text}: ${Math.min(...mid.map(r => r.v))} to ${Math.max(...mid.map(r => r.v))} m/s on it`); assert.ok(Math.abs(after.v - FEEL.sprint) < .1, `${text}: ${after.v} after it`); assert.ok(rows.every(r => !r.air), `${text}: leaves the floor`);
    for (let i = 300; i < rows.length; i++) assert.ok(Math.abs(rows[i].v - rows[i - 1].v) / H < 18, `${text}: a jolt at ${rows[i].z}`);
    const met = mid.flatMap(r => r.steps), far = met.slice(1).map((k, i) => Math.abs(k - met[i])); if (process.env.SHOW) console.log(text, met.join(' '), 'seconds on it', on.length * H); assert.ok(far.length >= 3 && far.every(n => n === 3), `${text}: ${met}`);
  }
  const jog = flight(true, null).filter(r => r.on); assert.ok(jog.every(r => Math.abs(r.v - FEEL.jog) < .05), 'a jog is as fast as ever'); const met = jog.slice(jog.length / 4 | 0).flatMap(r => r.steps); assert.ok(met.slice(1).every((k, i) => k - met[i] === 2), `jog: ${met}`);
});
/* the gun of the slots a and b: one in the hands, one on the body */
const carrying = (a, b, side = 1) => { const w = walker(), P = w.P; Object.assign(P, { arms: GUNS, strict: true, ammo: GUNS.map(g => g.mag), slots: [a, b], weapon: a, side, shoulder: side }); w.pose.caped = true; w.pose.manner = STRIDE; return w; };
test('both guns are always on the body: a swap puts one away and takes the other, by hand and without a jump', () => {
  const pistol = 1, at = (w, b) => { const M = w.pose.bones; return place(M, b, [0, 0, 0]).map((v, i) => v - [w.pos.x, 0, w.pos.z][i]); }, grip = (w, b, i = 0) => apart(place(w.pose.bones, BONE.arm[i] + 4, REST.limbs[i].arm[2].o), place(w.pose.bones, b, [0, -.075, -.012]));
  for (const [a, b] of [[0, 1], [1, 3], [2, 3]]) for (const side of [1, -1]) for (const y of [0, -1]) for (const low of [false, true]) {
    const w = carrying(a, b, side), { P, pose } = w, text = `${a} and ${b}, side ${side}, y ${y}${low ? ', crouched' : ''}`; for (let i = 0; i < 360; i++) w.step({ y, pressed: low && !i ? ['slide'] : [] });
    const where = (g, q) => { if (g === pistol) assert.ok(q[0] > .1 && q[1] < 1.1, `${text}: the pistol at ${q}`); else assert.ok(q[1] > .7 && apart(q, at(w, BONE.arm[0])) > .1, `${text}: gun ${g} at ${q}`); };
    assert.equal(pose.spare, b, text); where(b, at(w, BONE.spare)); let last = null, top = 0, elbow = 0, put = 9, took = 9, bent = 0;
    for (let i = 0; i < 200; i++) { w.step({ y, pressed: i ? [] : ['swap'] }); assert.equal(pose.spare, P.weapon === a ? b : a, text); const first = P.weapon === a, now = { a: at(w, first ? BONE.gun : BONE.spare), b: at(w, first ? BONE.spare : BONE.gun), hand: [0, 1].map(k => place(pose.bones, BONE.arm[k] + 4, REST.limbs[k].arm[2].o).map((v, j) => v - [w.pos.x, 0, w.pos.z][j])), elbow: place(pose.bones, BONE.arm[0] + 3, REST.limbs[0].arm[1].o).map((v, j) => v - [w.pos.x, 0, w.pos.z][j]) };
      { const M = pose.bones, dir = b => { const d = add(REST.limbs[0].arm[2].o, REST.limbs[0].arm[1].o, -1), q = [0, 1, 2].map(r => M[b * 12 + r * 4] * d[0] + M[b * 12 + r * 4 + 1] * d[1] + M[b * 12 + r * 4 + 2] * d[2]); return q.map(v => v / Math.hypot(...q)); }, h = dir(BONE.arm[0] + 4), l = dir(BONE.arm[0] + 3); if (i > 24 && i < 100) bent = Math.max(bent, Math.acos(Math.min(1, h[0] * l[0] + h[1] * l[1] + h[2] * l[2]))); }
      if (last) { top = Math.max(top, apart(now.a, last.a) / H, apart(now.b, last.b) / H, ...now.hand.map((q, k) => apart(q, last.hand[k]) / H)); elbow = Math.max(elbow, apart(now.elbow, last.elbow) / H); } last = now; if (i > 18 && i < 48) put = Math.min(put, grip(w, BONE.gun)); if (i > 72 && i < 108) took = Math.min(took, grip(w, BONE.gun)); }
    assert.equal(P.weapon, b, text); where(a, at(w, BONE.spare)); if (process.env.SHOW) console.log(text, { top, elbow, put, took, bent }); assert.ok(top < 12, `${text}: ${top} m/s`); assert.ok(elbow < 15, `${text}: an elbow at ${elbow} m/s`); assert.ok(put < .11 && took < .11, `${text}: the hand is ${put} and ${took} away from the guns`); assert.ok(bent < 1.1, `${text}: the wrist bends by ${bent}`);
  }
  const w = carrying(0, 1); for (let i = 0; i < 360; i++) w.step({ pressed: i === 20 ? ['swap'] : [], held: { swap: i >= 20 && i < 150 } }); assert.equal(w.P.bare, true); assert.equal(w.pose.spare, 1, 'both put away'); { const g = at(w, BONE.gun); assert.ok(g[0] > .05 && g[1] > .95 && g[1] < 1.2 && g[2] > .05, `the long gun at the right side of the waist, behind her: ${g}`); assert.ok(at(w, BONE.spare)[1] < 1.1); }
});
test('a long gun is taken from below: the hand stays under the chest, the elbow under the shoulder, the butt under the head', () => {
  for (const [a, b] of [[0, 1], [1, 3], [2, 3]]) for (const y of [0, -1]) for (const hold of [false, true]) for (const sling of [.15, .235, .36]) {
    const w = carrying(a, b), { pose } = w, M = () => pose.bones, joint = (n, i) => place(M(), BONE.arm[0] + n, REST.limbs[0].arm[i].o)[1], text = `${a} and ${b}, y ${y}${hold ? ', put away' : ''}, sling ${sling}`; pose.sling = sling; let hand = -9, elbow = -9, butt = -9;
    for (let i = 0; i < 700; i++) { w.step({ y, pressed: i === 360 || hold && i === 560 ? ['swap'] : [], held: { swap: hold && i >= 360 && i < 500 } }); if (i < 360) continue; const s = joint(1, 0); hand = Math.max(hand, joint(4, 2) - s); elbow = Math.max(elbow, joint(3, 1) - s); for (const n of [BONE.gun, BONE.spare]) butt = Math.max(butt, place(M(), n, [0, 0, -.25])[1] - s); }
    if (process.env.SHOW) console.log(text, { hand, elbow, butt }); assert.ok(hand < -.02, `${text}: the hand ${hand} m over the shoulder`); assert.ok(elbow < .06, `${text}: the elbow ${elbow} m over the shoulder`); assert.ok(butt < .16, `${text}: a butt ${butt} m over the shoulder`);
  }
});
test('crouched the pistol hangs beside the leg too, not far out, not in the floor', () => {
  for (const manner of [TROT, STRIDE]) for (const side of [1, -1]) { const w = walker(), k = side > 0 ? 0 : 1; w.pose.manner = manner; Object.assign(w.P, { weapon: 1, side, shoulder: side }); let far = 0, tip = 0, low = 9; for (let i = 0; i < 5 / H; i++) { w.step({ y: -1, pressed: i ? [] : ['slide'] }); if (i < 4 / H) continue; far = Math.max(far, (place(w.pose.bones, BONE.arm[k] + 4, REST.limbs[k].arm[2].o)[0] - w.pos.x) * side); tip = Math.max(tip, (w.pose.muzzle[0] - w.pos.x) * side); low = Math.min(low, w.pose.muzzle[1]); }
    const text = JSON.stringify({ side, far, tip, low }); if (process.env.SHOW) console.log(text); assert.ok(far < .46 && tip < .62, text); assert.ok(low > .08, text); }
});
