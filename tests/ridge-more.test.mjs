/* node --test tests/ridge-more.test.mjs   what is newest in Hallam Ridge (owner: do not read this before you have played it), in the engine, without a browser. The names are neutral, because they are printed. How hard it is, tells tests/bench.mjs */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { Ridge } from '../js/modes/ridge.js'; import { Keeper, KEEPER, TIME, PATIENCE, PLATES, SIXTHS } from '../js/core/ridge-boss.js'; import { Mender, Glint, Cutter, MEND, RAY, CUT } from '../js/core/ridge-machines.js'; import { MIRRORS, points } from '../js/core/ridge-log.js'; import { WORKS } from '../js/core/ridge-works.js';
import { KEEPER as HALL, TOP } from '../js/core/ridge.js'; import { setLevel } from '../js/core/world.js'; import { rng, wrap } from '../js/core/util.js'; import { still, DT, alone as one, two as pair, put, foe, immortal } from './yard-two.mjs'; import { Fighter, fight } from './bench.mjs'; import { LEVEL, FIGHTS, last } from './fights/ridge.mjs'; import { Walker } from './walker.mjs';
const L = { place: 'ridge', Level: Ridge }, alone = o => one({ ...L, ...o }), two = o => pair({ ...L, ...o }), step = (q, n) => { q.m.deed('step', String(n)); q.run(.6); }, only = (q, ...ids) => { const e = q.e; e.foes = e.foes.filter(f => ids.includes(f.id)); }, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), mirror = (q, id, to) => q.m.change({ do: 'mirror', id, to: MIRRORS[id].names.indexOf(to) });
/* the hall in its phase n, he is awake, somebody stands at (x, v) */
const hall = (q, n = 1, x = 5, v = 57) => { step(q, 9); if (n > 1) { q.e.foes = q.e.foes.filter(f => !f.boss); q.m.change({ do: 'boss', v: n }); } put(q, x, v); q.run(.3); only(q, KEEPER); assert.ok(q.m.beast, 'he is not there'); return q.m.beast; };
/* a page that is played by one of the pretend players */
const bot = (q, seed) => { const f = new Fighter({ rand: rng(seed), aim: .5 }); f.n = 0; return () => f.input(q.e, DT, { act: last, ids: [KEEPER] }); };

test('plates: one group at a time and never fewer than none', () => {
  const q = alone(), b = hall(q); let least = 99, worst = 0, was = b.armour; const w = { ...q.m.steel, preys: [], burning: () => true, take() {}, phase() {} }; for (let t = 0; t < 40 && b.phase === 1; t += 1 / 240) { b.step(1 / 240, 1, w); least = Math.min(least, b.armour); worst = Math.max(worst, was - b.armour); was = b.armour; } assert.equal(least, 0); assert.equal(worst, 1); assert.equal(b.phase, 2);
});
test('every blow is announced for .8 s or longer', () => {
  assert.ok(TIME.draw * .7 + TIME.drop >= .8 && TIME.wind >= .8 && TIME.load + .95 >= .8 && TIME.rear >= .8, JSON.stringify(TIME)); let since = {}, bad = [];
  const seen = new Set(), step0 = Keeper.prototype.step; try { Keeper.prototype.step = function (h, k, w) { const { hit } = w; if (!w.told) { w.told = true; w.hit = (p, n, dir, quiet) => { const a = this.act; if (n > 0) { seen.add(a); const long = a === 'wipe' ? since.wind : a === 'low' || a === 'drop' ? since.draw : a === 'pound' ? since.rear : undefined; if (long !== undefined && this.age - long < .8) bad.push(`${a} ${(this.age - long).toFixed(2)}`); } hit.call(w, p, n, dir, quiet); }; } this.age = (this.age || 0) + h; const was = this.act; step0.call(this, h, k, w); if (this.act !== was) since[this.act] = this.age; };
    for (const n of [1, 3]) { const q = alone({ seed: n }); hall(q, n); since = {}; for (let t = 0; t < 60; t += DT) { q.run(1e-9); immortal(q); } } } finally { Keeper.prototype.step = step0; } assert.deepEqual(bad, []); assert.ok(seen.size >= 3, [...seen].join());
});
test('he moves, he never jumps: body and hands, in all phases', () => {
  const step0 = Keeper.prototype.step, top = {}; try { Keeper.prototype.step = function (h, k, w) { const p = { ...this.p }, hands = this.hands.map(q => ({ ...q })), a = this.act; step0.call(this, h, k, w); const d = (q, o) => Math.hypot(q.x - o.x, q.y - o.y, q.z - o.z) / h, g = a === 'drop' ? 'drop' : 'all'; top[g] = Math.max(top[g] || 0, d(this.p, p)); top.hands = Math.max(top.hands || 0, ...this.hands.map((q, i) => d(q, hands[i]))); };
    const r = fight(LEVEL, FIGHTS.find(f => f.name === 'last'), 3); assert.ok(r.long > 100); } finally { Keeper.prototype.step = step0; } assert.ok(top.all < 25 && top.drop < 48 && top.hands < 60, JSON.stringify(top));
});
test('from outside the hall nothing reaches him and nothing of his gets out; he waits and does not heal', () => {
  const q = alone(), b = hall(q, 3), P = q.e.player; b.hp = 900; put(q, 2, 47); q.run(.1); immortal(q); const hp = b.hp; for (let t = 0; t < 20; t += DT) { b.struck({ n: 50, by: q.m.own }); q.run(1e-9); } assert.equal(b.hp, hp); assert.equal(P.hp + P.shield, 170); assert.equal(q.m.log.boss, 3); put(q, 5, 57); for (let t = 0; t < 12; t += DT) { q.run(1e-9); immortal(q); } b.struck({ n: 50, by: q.m.own }); assert.ok(b.hp < hp, 'he does not go on');
});
test('after a knockdown of both: before the door, the hall whole, and on at once', () => {
  const q = alone(), b = hall(q, 2); q.m.change({ do: 'cut', i: 0 }); q.m.wound(500, { x: 0, z: 0, vx: 0, vz: 0, by: null }); let t = 0; while (q.m.log.falls < 1 || q.e.player.down > 0) { q.run(1e-9); assert.ok((t += DT) < 6, 'it takes too long'); } q.run(.3); const { p } = q.e.player; assert.ok(Math.hypot(p.x - 2, p.z + 49.2) < 2.5, `${p.x} ${-p.z}`); assert.deepEqual([q.m.log.boss, q.m.log.cut], [0, []]); assert.notEqual(q.m.beast, b); put(q, 5, 57); q.run(.5); assert.equal(q.m.beast?.phase, 1); assert.equal(q.m.beast.armour, PLATES * SIXTHS);
});
test('if nothing succeeds he makes openings himself, in the first phase and in the second', () => {
  const q = alone({ seed: 4 }), b = hall(q, 1, 9, 71); mirror(q, 'm7', 'up'); let low = 99; for (let t = 0; t < PATIENCE.brittle * 2 + 60 && b.armour === PLATES * SIXTHS; t += DT) { q.run(1e-9); immortal(q); low = Math.min(low, b.armour); } assert.ok(b.armour < PLATES * SIXTHS);
  const o = alone({ seed: 5 }), c = hall(o, 2, 5, 57); let t = 0; for (; !c.opened; t += DT) { o.run(1e-9); immortal(o); assert.ok(t < PATIENCE.strain + 25, 'no opening'); }
});
test('beaten: the way out opens, is seen and heard, and somebody on foot walks it', () => {
  const q = alone(), b = hall(q, 3, 3, 57); b.hp = 1; b.struck({ n: 50, by: q.m.own }); q.run(TIME.dying + 1); assert.equal(q.m.log.goal, 'free'); assert.equal(q.m.beast?.dead > 0 || !q.m.beast, true); const names = new Set(), { noise } = q.m, gate = q.m.level.gates.filter(g => !g.open && Math.abs(-g.z - 77) < 1); q.m.noise = (n, ...a) => { names.add(n); return noise.call(q.m, n, ...a); };
  const w = new Walker([]), way = (x, v, near = .4) => { for (let t = 0; t < 40; t += DT) { const f = { x, v, y: 0, near }; setLevel(q.e.level); w.tasks = [Object.assign((eng, me, dt) => me.walk(eng, f, dt), { title: 'walk', far: 60 })]; if (Math.hypot(q.e.player.p.x - x, q.e.player.p.z + v) < near + .1) return; q.run(1e-9, w.input(q.e, DT)); immortal(q); } assert.fail(`not at ${x} ${v}: ${q.e.player.p.x.toFixed(1)} ${(-q.e.player.p.z).toFixed(1)}`); };
  way(1.3, 62.5); mirror(q, 'm7', 'up'); q.run(WORKS.turn + 5); assert.equal(q.m.log.goal, 'open'); assert.ok(names.size > 0, 'not a sound'); q.m.change({ do: 'goal' }); q.run(3); assert.equal(q.m.log.goal, 'taken'); assert.ok(gate.length && gate.every(g => g.open), 'the last door is shut'); way(0, 75.5); let out = false; for (let t = 0; t < 12 && !out; t += DT) { q.run(1e-9, { ...still, ly: -1, held: {} }); q.e.face?.(0); out = q.m.over; } assert.ok(out, `not out: ${(-q.e.player.p.z).toFixed(1)}`);
});
test('a line turned on somebody hurts him and drives him out of it, a plate does not help', () => {
  for (const [n, id, m, to, x, v, me] of [[4, 7, 'm4', 'south', 33, 18.6, [25, 12, 3.4]], [4, 9, 'm4', 'south', 33, 18.6, [25, 12, 3.4]], [5, 11, 'm5', 'north', 0, 31, [14, 17, -3.4]], [7, 12, 'm6', 'west', -5, 41.8, [17, 34, 3.4]], [7, 14, 'm6', 'east', 6, 41.8, [-9, 34, 3.4]]]) {
    const q = alone({ seed: 2 }); step(q, n); only(q, id); put(q, ...me); mirror(q, m, to); q.run(WORKS.turn + .1); immortal(q); const f = foe(q, id); assert.ok(f, `${id}`); f.p = { x, y: 0, z: -v }; f.dry = null; const was = f.hp + f.shield; let hot = 0, lost = 0; assert.ok(q.m.net.burns(f.p, WORKS.tall), `no line at ${id}`);
    for (let t = 0; t < 4; t += DT) { q.run(1e-9); immortal(q); lost = Math.max(lost, was - f.hp - f.shield); if (f.dead <= 0 && q.m.net.burns(f.p, WORKS.tall)) hot += DT; } assert.ok(lost >= WORKS.hurt * 1.5, `${id} lost ${lost}`); assert.ok(f.dead > 0 || hot < 2.5, `${id} stood in it for ${hot.toFixed(1)} s`);
  }
});
test('the one with the mirror turns it back only when nobody looks, and both pages see the same mirrors and the same light', () => {
  const { a, b, run } = two(); a.m.deed('step', '4'); run(.8); only(a, 7); for (const q of [a, b]) put(q, 0, 4); setLevel(a.e.level); b.m.change({ do: 'mirror', id: 'm4', to: MIRRORS.m4.names.indexOf('north') }); run(1.5); setLevel(a.e.level); a.m.change({ do: 'shield' }); let back = false; for (let i = 0; i < 40 && !back; i++) { run(.5); immortal(a); immortal(b); back = points(a.m.log, 'm4') === 'east'; } assert.ok(back, 'he never does it'); run(1.5); const line = q => q.m.net.segments.map(s => [s.from.x, s.from.z, s.to.x, s.to.z].map(v => v.toFixed(1)).join()).join(';'); assert.deepEqual(b.m.log.m, a.m.log.m); assert.equal(line(b), line(a));
  const q = alone(); step(q, 4); only(q, 7); q.m.change({ do: 'shield' }); const f = foe(q, 7); f.step = () => {}; f.see = false; const M = MIRRORS.m4; put(q, M.x - 5, M.v, M.y); mirror(q, 'm4', 'north'); delete f.step; f.pause = 0; for (let t = 0; t < 1.5; t += DT) { f.see = false; q.run(1e-9); immortal(q); } assert.notEqual(points(q.m.log, 'm4'), 'east', 'he did it before their eyes');
});
test('machine 44: puts up what has fallen, never fights; without it nothing gets up', () => {
  const room = [-60, -20, 60, 90, -6, 14], make = help => { const q = alone(); step(q, 11); const c = new Cutter({ id: 41, at: [6, 66, 0], room, awake: true }), m = new Mender({ id: 44, at: [2, 72, 0], room }); c.crew = m.crew = 'x'; q.e.foes = help ? [c, m] : [c]; put(q, -10, 54); c.struck({ n: 999, light: true }); return { q, c }; };
  const { q, c } = make(true); let up = 0, hits = 0; q.m.sting = () => { hits++; }; for (let t = 0; t < MEND.time + 9 && !up; t += DT) { q.run(1e-9); if (!c.wreck && c.hp > 0 && t > .5) up = t; } assert.ok(up >= MEND.time && c.hp <= CUT.hp * MEND.back + 1, `${up} ${c.hp}`); assert.equal(hits, 0); const o = make(false); o.q.run(1); assert.ok(o.c.dead > 0 || !o.q.e.foes.includes(o.c));
});
test('machine 45: hums before it burns, lies open after, and falls without a line', () => {
  const q = alone({ seed: 3 }); step(q, 5); only(q, 45); put(q, 3.3, 28); let g = foe(q, 45), hum = 0, long = 0, rays = 0, was = ''; for (let t = 0; t < 40; t += DT) { q.run(1e-9); immortal(q); if (g.state === 'hum') hum += DT; if (g.state === 'ray' && was !== 'ray') { rays++; long = hum; assert.ok(hum >= .8, `${hum}`); hum = 0; } if (g.state === 'rest' && was === 'ray') { assert.ok(g.open); g.took = 0; const hp = g.hp; g.struck({ n: 999, by: q.m.own }); assert.ok(hp > g.hp && hp - g.hp <= RAY.hp * RAY.share + .01); g.hp = RAY.hp; } was = g.state; } assert.ok(rays > 1, `${rays}`);
  g.lines0 = q.m.tin.lines; q.m.tin.lines = () => []; q.run(2); assert.equal(g.state, 'fallen'); assert.ok(g.p.y < 1.2, `${g.p.y}`);
});
test('three minutes: nobody leaves the world, sinks into the floor or stands stuck', () => {
  for (const [n, spots] of [[3, [[-28, 22.6, TOP]]], [4, [[25.3, 21, 0]]], [5, [[27, 12, -3.4]]], [7, [[9.2, 34.2, 0]]], [9, [[5, 57, 0]]]]) {
    const q = alone({ seed: n }); step(q, n); const { m, e } = q, all = new Map(), way = [...spots]; for (let t = 0; t < 180; t += DT) { if (Math.floor(t / 20) !== Math.floor((t - DT) / 20)) { const [x, v, y] = way[0]; put(q, x + Math.sin(t) * 1.2, v, y); } q.run(1e-9); immortal(q);
      for (const f of e.foes) if (!(f.dead > 0)) { const p = f.p; assert.ok([p.x, p.y, p.z].every(Number.isFinite) && Math.abs(p.x) < 60 && p.z < 5 && p.z > -90 && p.y > -3.6 && p.y < 14, `step ${n}, ${f.id}: ${p.x} ${p.y} ${-p.z}`); if (f.boss) assert.ok(p.y > .8, `${f.act} ${p.y}`); if (f.cutter && f.state === 'hunt' && f.prey && flat(f.prey.p, p) > CUT.near + 1 && Math.abs(f.prey.p.y - p.y) < 1) { const o = all.get(f.id); if (!o || flat(o.p, p) > .5) all.set(f.id, { p: { ...p }, t }); else assert.ok(t - o.t < 20, `${f.id} stands at ${p.x.toFixed(1)} ${(-p.z).toFixed(1)} in ${n}`); } else all.delete(f.id); } }
  }
});
test('the last fight is the same on both pages over a poor line', () => {
  for (const n of [1, 2, 3]) { const { a, b, run } = two({ seed: 7 }); a.m.deed('step', '9'); run(.6); setLevel(a.e.level); if (n > 1) { a.e.foes = a.e.foes.filter(f => !f.boss); a.m.change({ do: 'boss', v: n }); } put(a, 5, 57); put(b, -5, 58); run(1); let worst = 0, spot = 0, count = 0, act = 0; for (let i = 0; i < 200; i++) { run(.1); immortal(a); immortal(b); const f = a.m.beast, g = b.m.beast; if (!f || !g) continue; count++; act += f.act === g.act; const far = Math.hypot(f.p.x - g.p.x, f.p.y - g.p.y, f.p.z - g.p.z); worst = Math.max(worst, far); if (n === 2) spot += flat(f.spot, g.spot) > 2.5; assert.equal(g.phase, f.phase); assert.ok(Math.abs(wrap(g.yaw - f.yaw)) < 1.6); }
    assert.ok(count > 190, `${count}`); assert.ok(worst < 5, `${n}: ${worst.toFixed(1)} m apart`); assert.ok(spot < 8, `the spot is somewhere else in ${spot} pictures of 200`); assert.ok(act > count * .7, `${act} of ${count}`); assert.deepEqual(b.m.log.cut, a.m.log.cut); assert.equal(b.m.log.boss, a.m.log.boss); }
});
test('somebody alone gets through all of it', () => {
  const q = alone({ seed: 4 }); step(q, 9); q.m.change({ do: 'call', v: 2 }); for (const id of [15, 16]) q.m.change({ do: 'gone', id }); only(q, KEEPER); const input = bot(q, 4); let t = 0; for (; t < 900 && q.m.log.goal === 'held'; t += DT) q.run(1e-9, input()); assert.notEqual(q.m.log.goal, 'held', `not in ${t.toFixed(0)} s, ${q.m.log.falls} falls`);
});
test('the page of the host loaded again in the last fight: it goes on as it stood; after a knockdown of both it is whole', () => {
  let kept = null; const keep = { get: () => kept && JSON.parse(kept), set: q => { kept = JSON.stringify(q); } }, L = { place: 'ridge', Level: Ridge, keep };
  for (const [n, set] of [[1, { armour: 2, rage: 2 }], [2, { opened: 2, hp: 310, armour: 0 }], [3, { hp: 200, armour: 0 }]]) {
    kept = null; const q = one(L); q.m.deed('foes', 'damage 0'); q.m.deed('step', '9'); q.run(.6); put(q, 5, 57); q.run(1.5); if (n > 1) { q.e.foes = q.e.foes.filter(f => !f.boss); q.m.change({ do: 'boss', v: n }); q.run(.5); } Object.assign(q.m.beast, set); q.run(1.7);
    const p = one(L); p.run(1); const b = p.m.beast; assert.ok(b, `${n}: nobody there`); for (const [k, v] of Object.entries(set)) assert.equal(b[k], v, `${n}: ${k}`); assert.equal(p.m.stood, null);
  }
});
test('what the light opens out of sight is told to both in words, once, and not after a jump', () => {
  const heard = q => { const out = []; const emit = q.e.emit.bind(q.e); q.e.emit = (name, x) => { if (name === 'works') out.push(x.text); return emit(name, x); }; return out; };
  const { a, b, run } = pair({ place: 'ridge', Level: Ridge }); a.m.deed('foes', 'off'); run(2); const A = heard(a), B = heard(b);
  a.m.deed('mirror', 'm1 north'); run(4); for (const q of [A, B]) assert.deepEqual(q, ['The copper lamps are lit: the gate in the Boiler Hall is open']);
  a.m.deed('mirror', 'm1 east'); run(18); for (const q of [A, B]) { assert.equal(q.length, 2); assert.match(q[1], /has shut again/); }
  a.m.deed('step', '7'); run(3); for (const q of [A, B]) { assert.ok(!q.slice(2).some(t => /melted/.test(t)), 'told what was done before'); q.length = 2; }
  a.m.deed('mirror', 'm6 north'); run(6); for (const q of [A, B]) { const t = q.slice(2).join('; '); assert.match(t, /Keep the light on it.*the great door is open/); }
});
test('up in the nest while the air under it is hot: the wheel there lets both come down again', () => {
  const { a, b, run } = pair({ place: 'ridge', Level: Ridge }); a.m.deed('foes', 'off'); a.m.deed('step', '2'); a.m.deed('mirror', 'm1 east'); a.m.deed('mirror', 'm2 up'); run(4); assert.ok(a.m.net.works('f4')); for (const q of [a, b]) put(q, -27, 7.4, 10.7); run(.3);
  const wheel = b.m.uses().find(u => Math.hypot(u.x + 27.8, u.z + 7) < .1 && u.when() && u.say()); assert.ok(wheel, 'no wheel'); wheel.use(); run(7); assert.ok(!a.m.net.works('f4')); for (const q of [a, b]) put(q, -26.4, 11, 10.7); run(4); for (const q of [a, b]) assert.ok(q.e.player.p.y < 7, `${q.e.player.p.y}`);
});
