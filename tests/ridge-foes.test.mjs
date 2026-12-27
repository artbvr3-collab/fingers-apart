/* node --test tests/ridge-foes.test.mjs   the crews and machines of Hallam Ridge (owner: do not read this before you have played it), in the engine, without a browser. The names are neutral, because they are printed. How hard a fight is, tells tests/bench.mjs */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { Ridge } from '../js/modes/ridge.js'; import { FOLK, Bearer } from '../js/core/ridge-foes.js'; import { Cutter, Mender, Glint, CUT } from '../js/core/ridge-machines.js'; import { MIRRORS } from '../js/core/ridge-log.js'; import { WORKS } from '../js/core/ridge-works.js';
import { RIDGE_WORKS as W, TOP } from '../js/core/ridge.js'; import { setLevel } from '../js/core/world.js'; import { still, hold, DT, alone as one, two as pair, put, foe, immortal } from './yard-two.mjs';
const L = { place: 'ridge', Level: Ridge }, alone = o => one({ ...L, ...o }), two = o => pair({ ...L, ...o }), BASE = -3.4, step = (q, n) => { q.m.deed('step', String(n)); q.run(.6); }, room = [-60, -20, 60, 90, -6, 14];
test('kinds: sixteen in crews of two or three, alike in health, everybody stands where one can stand', () => {
  assert.equal(FOLK.length, 16); for (const c of new Set(FOLK.map(q => q.crew))) assert.ok([2, 3].includes(FOLK.filter(q => q.crew === c).length), c); const { m } = alone(), ids = m.machineKinds().map(q => q.id); assert.equal(new Set([...FOLK.map(q => q.id), ...ids]).size, FOLK.length + ids.length); for (const c of FOLK) { const f = m.born(c); assert.deepEqual([f.hp, f.shield], [100, 70]); assert.ok(m.nav.cell(f.p.x, f.p.z, f.p.y) >= 0, `${c.id}`); }
});
test('the plate: from ahead nothing gets through, from behind it does; none while he loads or is dazed', () => {
  const { m } = alone(), f = m.born(FOLK.find(c => c.make === Bearer)); f.yaw = 0; const at = (x, z) => ({ p: { x: f.p.x + x, y: f.p.y, z: f.p.z + z } }); assert.ok(f.dudFor(at(0, -5)) && f.dudFor(at(3, -5))); assert.ok(!f.dudFor(at(6, -3)) && !f.dudFor(at(0, 5))); f.reload = 1; assert.ok(!f.dudFor(at(0, -5))); f.reload = 0; f.daze = 1; assert.ok(!f.dudFor(at(0, -5)));
});
test('the machine 41: it says so before it jumps, hurts only then, and outlasts one opening', () => {
  const q = alone(), f = new Cutter({ id: 41, at: [6, 70, 0], room, awake: true }), { e, m, run } = q; step(q, 11); e.foes = [f]; put(q, 6, 73.5); let wounds = 0, wind = 0, was = ''; const { sting } = m; m.sting = (...a) => { wounds++; assert.equal(f.state, 'lunge'); sting.apply(m, a); };
  for (let t = 0; t < 25; t += DT) { run(1e-9); immortal(q); if (f.state === 'lunge' && was !== 'lunge') assert.ok(was === 'wind' && wind >= CUT.wind - .05, `${was} ${wind} s`); wind = f.state === 'wind' ? wind + DT : 0; was = f.state; } assert.ok(wounds > 2, `${wounds}`); f.enter('jam'); f.took = 0; const hp = f.hp; f.struck({ n: 1000, by: m.own }); assert.ok(hp - f.hp <= CUT.hp * CUT.share + .01);
});
test('a shot at the plate of a machine is told as armour, one from behind is a plain hit', () => {
  for (const [yaw, plate] of [[0, true], [Math.PI, false]]) {   // it looks at him, or away from him
    const q = alone(), { e, m, run } = q, shots = []; step(q, 11); const f = new Cutter({ id: 41, at: [6, 70, 0], room, awake: false }); e.foes = [f]; put(q, 6, 65); e.face(0); run(.3); f.yaw = Math.PI + yaw; f.enter('rest'); f.t = -9; run(DT); const hp = f.hp;
    f.gun = f.dudFor(m.own) ? -1 : undefined; const { emit } = e; e.emit = (name, o) => { if (name === 'shot') shots.push(o); return emit.call(e, name, o); }; e.enemy = f; e.on = true; const { first, launch } = e; e.first = () => f; e.launch = () => false; e.shoot(); Object.assign(e, { first, launch });
    assert.equal(shots.length, 1); assert.deepEqual([shots[0].hit, shots[0].dud, shots[0].plate], [true, plate, plate]); assert.equal(f.hp < hp, !plate);
  }
});
test('the light burns whoever stands in it, on both pages, and not whoever rolls below it', () => {
  const { a, b, run } = two({ lost: 0 }); a.m.deed('foes', 'off'); run(.3); for (const q of [a, b]) { const P = q.e.player; put(q, -30, 24.2); immortal(q); run(WORKS.every * 2 + .1); assert.ok(170 - P.hp - P.shield >= WORKS.hurt, 'it does not burn'); put(q, -28.6, 29.6); q.e.face(Math.PI); immortal(q); let n = 0;
    for (let t = 0; t < 3 && -P.p.z > 21.6; t += DT) { const go = { ...still, ly: -1, held: { sprint: true }, pressed: [] }; if (n || -P.p.z < 26.2) { n++; if (n === 1 || n === 7) go.pressed = ['slide']; } run(1e-9, q === a ? go : still, q === b ? go : still); } assert.ok(-P.p.z < 23, `only to ${(-P.p.z).toFixed(1)}, ${P.state}`); assert.equal(P.hp + P.shield, 170, 'burned on the way below'); }
});
test('whoever fell in the light and is helped up has time to walk out of it, and is burnt again if he stays', () => {
  const { a, b, run } = two({ lost: 0 }); a.m.deed('foes', 'off'); run(.3); put(b, -30, 24.2); run(4); assert.ok(b.e.player.down > 0); put(a, -30, 22.8); a.e.face(0); run(.3); run(DT, { ...hold, pressed: ['reload'] }); for (let t = 0; t < 4 && b.e.player.down > 0; t += DT) run(1e-9, hold);
  assert.equal(b.e.player.down, 0); run(WORKS.spare - .5); assert.equal(b.e.player.hp, 45); run(2); assert.ok(b.e.player.hp < 45 || b.e.player.down > 0);
});
test('warm air carries up in all four shafts', () => {
  for (const f of W.flues) { const q = alone(), { e, m, run } = q; m.deed('foes', 'off'); const [a, b, c, d] = f.at; put(q, (a + c) / 2, (b + d) / 2, f.y0); for (let t = 0; t < 5; t += DT) { m.net.state.hold[f.plate] = 4; m.net.close(); run(1e-9); } assert.ok(e.player.p.y > f.y1 + .2, `${f.id}: ${e.player.p.y}`); }
});
test('both pages see the same, over a line that is late and loses a fifth', () => {
  for (const [n, p, o] of [[5, [30, 12, BASE], [33, 16, BASE]], [7, [9, 36, 0], [12, 38, 0]]]) { const { a, b, run } = two(); a.m.deed('step', String(n)); run(.8); put(a, ...p); put(b, ...o); let worst = 0, count = 0, machines = 0; for (let i = 0; i < 50; i++) { run(.1); immortal(a); immortal(b); for (const f of a.e.foes) if (!(f.dead > 0)) { const g = foe(b, f.id); if (!g) continue; worst = Math.max(worst, Math.hypot(g.p.x - f.p.x, g.p.y - f.p.y, g.p.z - f.p.z)); count++; machines += !!f.machine; } } assert.ok(count > 100 && machines > 20, `${count} ${machines}`); assert.ok(worst < 2.6, `step ${n}: ${worst.toFixed(2)} m apart`); assert.equal(a.e.foes.length, b.e.foes.length); }
});
test('who was beaten and is back after both were down is seen on both pages', () => {
  const down = q => { const P = q.e.player; P.shield = 0; q.m.wound(900, { x: 0, z: 0, vx: 0, vz: 0, by: null }); };
  for (const [n, id] of [[5, 42], [5, 10], [3, 49]]) { const { a, b, run } = two({ late: .25, lost: .2 }); a.m.deed('step', String(n)); run(1); const f = foe(a, id); if (f.machine) Object.assign(f, { dead: .01, down: 1, beaten: true }); else { Object.assign(f, { hp: 0, dead: .7 }); a.m.fell(f); } run(1.5); assert.ok(!b.e.foes.some(o => o.id === id && !(o.dead > 0)), `${id} still there`); down(a); down(b); run(6); assert.ok(a.e.foes.some(o => o.id === id), `${id} on the host`); assert.ok(b.e.foes.some(o => o.id === id), `${id} on the guest`); }
});
test('nonsense over the line does nothing', () => {
  const { a, run } = two({ lost: 0 }), was = JSON.stringify(a.m.log.m); setLevel(a.e.level); for (const v of ['constructor', 'steam-9', {}]) a.m.heard({ k: 'level', valve: v }); for (const op of [{ do: 'mirror', id: '__proto__', to: 0 }, { do: 'mirror', id: 'm1', to: 9 }, { do: 'melt', id: 's1' }, { do: 'free' }, { do: 'open' }, { do: 'cut', i: 0 }, { do: 'goal' }]) a.m.heard({ k: 'level', op }); run(.4); assert.equal(JSON.stringify(a.m.log.m), was); assert.deepEqual([a.m.log.melted, a.m.log.goal, a.m.log.cut], [[], 'held', []]);
  for (const f of [new Cutter({ id: 41, at: [0, 5, 0], room }), new Glint({ id: 45, at: [0, 5, 2], room }), new Mender({ id: 44, at: [0, 5, 0], room })]) { const p = f.pack(); assert.ok(f.show(null, p, 1)); assert.ok(!f.show(p, p.slice(1), 1) && !f.show(p, p.map((v, i) => i === 4 ? 77 : v), 1)); assert.ok(p.length < 80 && p.every(Number.isFinite)); }
});
test('the run is kept over a reload', () => {
  let kept = null; const keep = { get: () => kept && JSON.parse(kept), set: q => { kept = JSON.stringify(q); } }, q = alone({ keep, seed: 9 }); q.m.deed('foes', 'damage 0'); step(q, 5); q.m.change({ do: 'mirror', id: 'm4', to: MIRRORS.m4.names.indexOf('north') }); for (const id of [45, 10]) q.m.change({ do: 'gone', id }); q.run(2); const o = alone({ keep: { get: keep.get, set() {} }, seed: 9 }); assert.deepEqual(o.m.log.gone, q.m.log.gone); assert.deepEqual(o.m.log.m, q.m.log.m); assert.ok(!foe(o.e, 45) && !foe(o.e, 10) && foe(o.e, 11)); assert.equal(o.m.net.opens('seal-2'), true);
});
test('after a knockdown of both a crew that still stands is whole again, its machine with it; one that is beaten stays away', () => {
  const q = alone(), { e, m, run } = q; step(q, 5); for (const id of [42, 10, 11, 45]) { assert.ok(foe(e, id), `${id}`); m.change({ do: 'gone', id }); } e.foes = e.foes.filter(f => ![42, 10, 11, 45].includes(f.id)); run(.5); m.wound(500, { x: 0, z: 0, vx: 0, vz: 0, by: null }); run(2.6); assert.equal(m.log.falls, 1); assert.equal(foe(e, 42)?.hp, CUT.hp); for (const id of [10, 11, 45]) assert.ok(!foe(e, id), `${id} is back`);
});
