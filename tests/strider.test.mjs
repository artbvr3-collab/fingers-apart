/* The body of the walking crane (js/core/strider.js): its feet, its legs, its turns and what goes over the line. No Chrome. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Strider, SIZE, unpackStrider, mixStrider, place } from '../js/core/strider.js';
import { rng, wrap, RAD } from '../js/core/util.js';
import { striderThings, striderLights, striderSizes } from '../js/strider-look.js';

const H = 1 / 240, flat = () => 0, BOXES = [[-5, -3.5, 2.6, 1.3, .8], [4.2, -1.5, 1.4, 2.6, .6], [-1.5, 4.6, 2.8, 1.2, 1], [8, 6, 1.2, 3, 2.7]];
const rough = (x, z) => BOXES.reduce((h, [a, b, w, d, t]) => Math.abs(x - a) < w && Math.abs(z - b) < d ? Math.max(h, t) : h, 0);
const len = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/* the highest place of the machine with the container on its back; over the floor */
const top = s => { const { long, wide, high, y } = SIZE.load; let t = 0; for (const a of [-1, 1]) for (const b of [-1, 1]) t = Math.max(t, place(s, [a * wide / 2, y + high, b * long / 2]).y); return t; };
/* steps on and checks at every step what must always hold; each: called after it */
function run(s, seconds, want, ground = flat, each = () => {}) {
  for (let i = 0; i < seconds * 240; i++) {
    const was = s.legs.map(l => ({ ...l.foot, down: l.down })); s.step(H, typeof want === 'function' ? want(i * H, s) : want);
    s.legs.forEach((l, n) => { const w = was[n]; if (w.down && l.down) assert.deepEqual([l.foot.x, l.foot.y, l.foot.z], [w.x, w.y, w.z], `foot ${n} slid at ${i}`); if (l.down) assert.ok(Math.abs(l.foot.y - ground(l.foot.x, l.foot.z, s.base + 1.4)) < 1e-9, `foot ${n} at ${l.foot.y}, floor ${ground(l.foot.x, l.foot.z, s.base + 1.4)}`); assert.ok(l.foot.y > -1e-9, 'a foot under the floor');
      if (!w.down) assert.ok(Math.hypot(l.foot.x - w.x, l.foot.z - w.z) < .35, `foot ${n} jumped ${Math.hypot(l.foot.x - w.x, l.foot.z - w.z)}`);
      const a = len(l.hip, l.knee), b = len(l.knee, { ...l.foot, y: l.foot.y + SIZE.ankle }); assert.ok(Math.abs(a - SIZE.thigh) < 1e-6, `thigh ${a}`); assert.ok(Math.abs(b - SIZE.shin) < 1e-6, `shin ${n} ${b} at ${i * H}`); });
    assert.ok(!(OTHER.some(([p, q]) => !s.legs[p].down && !s.legs[q].down)), 'both pairs in the air'); each(s, i * H);
  } return s;
}
const OTHER = [[0, 1], [0, 2], [3, 1], [3, 2]];

test('stands still on its four feet', () => { const s = run(new Strider({ x: 1, z: 2, yaw: .7 }, flat), 3, {}); assert.equal(s.events.length, 0); assert.ok(Math.abs(s.p.y - SIZE.belly) < .02 && s.legs.every(l => l.down)); });
test('walks 20 m straight on, and stays under 6.5 m', () => {
  let high = 0; const s = run(new Strider({ x: 0, z: 0, yaw: 0 }, flat), 17, { vx: 0, vz: -1.4 }, flat, q => { high = Math.max(high, top(q)); }); assert.ok(s.p.z < -20, `only ${-s.p.z} m`); assert.ok(Math.abs(s.p.x) < .05 && Math.abs(s.yaw) < .01); assert.ok(high < 6.5, `${high} m high`); assert.ok(s.events.length > 40 && s.events.every(e => e.name === 'stomp' && e.force > 0 && e.y === 0));
});
test('walks over crates, not over containers', () => { const s = new Strider({ x: 0, z: 0, yaw: 0 }, rough); let most = 0; const way = [[-5, -4], [5, -2], [8, 6], [-2, 5], [-6, -3]]; run(s, 60, (t, q) => { const [x, z] = way[Math.floor(t / 12) % 5], dx = x - q.p.x, dz = z - q.p.z, d = Math.hypot(dx, dz) || 1; return { vx: dx / d * 1.4 * Math.min(1, d), vz: dz / d * 1.4 * Math.min(1, d) }; }, rough, q => { for (const l of q.legs) if (l.down) { most = Math.max(most, l.foot.y); assert.ok(!(Math.abs(l.foot.x - 8) < 1.2 && Math.abs(l.foot.z - 6) < 3), 'a foot in the container'); } }); assert.ok(most >= .8 && most < 2, `highest foot ${most}`); });
test('turns on the spot, and gallops', () => {
  const s = run(new Strider({ x: 0, z: 0, yaw: 0 }, flat), 8, { yaw: 2 }); assert.ok(Math.abs(wrap(s.yaw - 2)) < .1, `${s.yaw}`); assert.ok(Math.hypot(s.p.x, s.p.z) < .01); assert.ok(s.events.length > 8);
  const g = run(new Strider({ x: 0, z: 0, yaw: Math.PI / 2 }, flat), 4, { vx: 7, vz: 0, yaw: Math.PI / 2 }); assert.ok(g.p.x > 22, `${g.p.x}`);
});
test('swings round by 150 degrees in under a second after pressing, the feet come after', () => {
  for (const by of [150, -120, 179]) { const s = run(new Strider({ x: 0, z: 0, yaw: 1 }, flat), .6, { press: 1 }); assert.ok(s.p.y < SIZE.belly - .3, 'not pressed down'); const to = wrap(1 + by * RAD); let t = 0; while (Math.abs(wrap(s.yaw - to)) > .01 && t < 2) { run(s, H, { press: 1, snap: { yaw: to } }); t += H; } assert.ok(t < 1, `${t} s`); assert.ok(s.events.length >= 6, `${s.events.length} steps`);
    run(s, 1.5, { snap: { yaw: to } }); assert.equal(s.turn, null, 'turned again'); assert.ok(Math.abs(wrap(s.yaw - to)) < .01); s.legs.forEach((l, i) => { const o = place({ p: { x: 0, y: 0, z: 0 }, yaw: s.yaw, pitch: 0, roll: 0 }, [[-1, 1, -1, 1][i] * SIZE.step[0], 0, [1, 1, -1, -1][i] * SIZE.step[1]]); assert.ok(Math.hypot(o.x - l.foot.x, o.z - l.foot.z) < .6, `foot ${i} is not back in its place`); }); }
});
test('crouched it goes through the gate: under 5.3 m high, under 7.2 m wide', () => {
  const s = run(new Strider({ x: 0, z: 0, yaw: 0 }, flat), 1.5, { crouch: 1 }); let high = 0, wide = 0; run(s, 8, { vz: -1.4, crouch: 1 }, flat, q => { high = Math.max(high, top(q), ...q.legs.map(l => l.knee.y + .35)); wide = Math.max(wide, ...q.legs.flatMap(l => [Math.abs(l.foot.x) + SIZE.foot, Math.abs(l.knee.x) + .35])); assert.ok(q.p.y > .9, `belly at ${q.p.y}`); }); assert.ok(high < 5.3, `${high} m high`); assert.ok(wide < 3.6, `${wide} m to the side`); assert.ok(s.p.z < -9);
});
test('a broken leg drags: it walks slower and hangs to that side; dead it lies still', () => {
  const s = run(new Strider({ x: 0, z: 0, yaw: 0 }, flat), 10, { vz: -1.4, limp: [false, true, false, false] }, flat, q => { if (!q.legs[1].down) assert.ok(q.legs[1].foot.y < .1); }); assert.ok(s.p.z < -5 && s.p.z > -11, `${s.p.z}`); assert.ok(s.roll < -.02, `roll ${s.roll}`);
  let t = 0; run(s, 4, () => ({ vz: -1.4, dead: Math.min(1, t += H) })); const at = { ...s.p }; run(s, 1, { vz: -1.4, dead: 1 }); assert.ok(s.p.y < 1 && s.p.y > .6, `${s.p.y}`); assert.ok(len(at, s.p) < .02);
});
test('the arm sweeps all the way round at chest height, the gun only before the cabin', () => {
  const s = run(new Strider({ x: 0, z: 0, yaw: 0 }, flat), 2, { reel: 1 }); let round = 0, was = s.arm; run(s, 4, { reel: 1, spin: 2.5, cab: Math.PI }, flat, (q, t) => { round += wrap(q.arm - was); was = q.arm; if (t < .8) return; const r = Math.hypot(q.block.x, q.block.z); assert.ok(r > 5 && r < 7, `block at ${r} m`); assert.ok(q.block.y > .9 && q.block.y < 1.4, `block at ${q.block.y} m`); }); assert.ok(round > 2 * Math.PI, `${round}`);
  assert.ok(Math.abs(wrap(s.cab.yaw - s.yaw)) <= SIZE.field + 1e-9); run(s, 3, { arm: 1, armSpeed: 2 }); assert.ok(Math.abs(wrap(s.arm - 1)) < .02); assert.ok(s.block.y > 3.5, 'not drawn up');
});
test('over the line and back, between two poses, and nothing out of rubbish', () => {
  const s = run(new Strider({ x: 3, z: -40, yaw: 3 }, flat), 3.1, { vx: 1, vz: 1, reel: 1, spin: 2, cab: 0 }), l = s.pack(), q = unpackStrider(JSON.parse(JSON.stringify(l))); assert.ok(l.length <= 45 && l.every(Number.isFinite)); for (const [a, b] of [[s.p, q.p], [s.block, q.block], [s.cab.muzzle, q.cab.muzzle], ...s.legs.flatMap((g, i) => [[g.foot, q.legs[i].foot], [g.knee, q.legs[i].knee], [g.hip, q.legs[i].hip]])]) assert.ok(len(a, b) < .03, `${JSON.stringify(a)} ${JSON.stringify(b)}`); assert.deepEqual(q.legs.map(g => g.down), s.legs.map(g => g.down));
  for (const bad of [null, undefined, 7, 'x', {}, [], l.slice(1), [...l, 0], ...l.flatMap((_, i) => [NaN, Infinity, 1e9, '1', null].map(v => l.with(i, v))), l.with(18, 1.5), l.with(18, 16), l.with(20, -1), l.with(6, l[6] + 30)]) assert.equal(unpackStrider(bad), null, JSON.stringify(bad));
  const a = unpackStrider(l), b = unpackStrider(l.with(3, -3.1).with(0, l[0] + 1)); a.yaw = 3.1; const m = mixStrider(a, b, .5); assert.ok(Math.abs(Math.abs(m.yaw) - Math.PI) < .01, `${m.yaw}`); assert.ok(Math.abs(m.p.x - a.p.x - .5) < 1e-9); assert.ok(m.legs.every((g, i) => len(g.foot, a.legs[i].foot) < 1e-9 && g.knee));
});
test('a minute of random wishes: no NaN, no torn leg; the same again gives the same', () => {
  for (const SEED of [5, 6, 7, 8, 9, 10]) { const go = () => { const r = rng(SEED), s = new Strider({ x: 0, z: 0, yaw: 0 }, rough); let w = {}; run(s, 60, t => { if (Math.round(t * 240) % 200 === 0) { const a = r() * 6.28, v = r() * r() * 7, home = Math.hypot(s.p.x, s.p.z) > 12; w = { vx: home ? -s.p.x / 6 : Math.cos(a) * v, vz: home ? -s.p.z / 6 : Math.sin(a) * v, yaw: r() < .4 ? null : wrap(r() * 6.28), crouch: r() < .3 ? r() : 0, press: r() < .2 ? 1 : 0, snap: r() < .25 ? { yaw: wrap(r() * 6.28) } : null, arm: r() < .5 ? wrap(r() * 6.28) : null, armSpeed: r() * 3, spin: r() < .3 ? r() * 6 - 3 : 0, reel: r(), cab: r() * 6.28, cabPitch: r() - .5, limp: [0, 0, 0, 0].map(() => r() < .15) }; if (r() < .2) s.hit(r()); } return w; }, rough, q => { assert.ok(q.pack().every(Number.isFinite)); assert.ok(unpackStrider(q.pack()), 'its own numbers are refused'); }); return s.pack(); };
  assert.deepEqual(go(), go()); }
});
test('the look: finite solids, made once, not too many of them', () => {
  let made = 0; const scene = { cap: {}, r: { mesh: d => { made++; assert.ok(d.length % 30 === 0 && d.length > 0 && d.every(Number.isFinite)); for (let i = 0; i < d.length; i += 10) assert.ok(Math.abs(Math.hypot(d[i + 3], d[i + 4], d[i + 5]) - 1) < .01, 'a normal that is not one metre long'); return { n: d.length / 10 }; } } }, s = new Strider({ x: 0, z: 0, yaw: 0 }, flat); let first = 0;
  for (const [w, o] of [[{}, {}], [{ vz: -1, spin: 3, reel: 1 }, { t: 1, hot: 1, rage: 1, broken: [true, false, false, true], armour: 0, load: false }], [{ dead: 1 }, { t: 2, lit: 0, armour: .4 }]]) { run(s, 1.5, w); const items = []; striderThings(items, scene, unpackStrider(s.pack()), o); first ||= made; assert.equal(made, first); assert.ok(items.length <= 125, `${items.length} things`); for (const i of items) { assert.ok(i.mesh); assert.ok([...(i.m || [...i.a, ...i.b, ...i.r]), ...(i.tint || []), ...(i.glow || [])].every(Number.isFinite)); } assert.ok(striderLights(s, o).every(l => [...l.at, ...l.dir, ...l.colour].every(Number.isFinite))); }
  const all = Object.values(striderSizes()).reduce((a, b) => a + b, 0); assert.ok(all < 90000, `${all} triangles`);
});
test('a step costs next to nothing', () => { const s = new Strider({ x: 0, z: 0, yaw: 0 }, rough), w = { vx: 1.4, vz: .3, arm: 1, armSpeed: 2, reel: 1, cab: 1 }; for (let i = 0; i < 5000; i++) s.step(H, w); const t = performance.now(); for (let i = 0; i < 20000; i++) { w.vz = Math.sin(i / 900); w.vx = Math.cos(i / 900); s.step(H, w); } const ms = (performance.now() - t) / 20000; console.log(`${(ms * 1000).toFixed(1)} µs a step`); assert.ok(ms < .05, `${ms} ms`); });
