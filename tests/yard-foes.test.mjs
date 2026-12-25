/* node --test tests/yard-foes.test.mjs   the people of the Freight Yard: the same for two machines, whom they choose, the dark, the sniper, being helped up. Two engines side by side, joined by a line that is late and loses pictures */
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js'; import { defaultSettings } from '../js/core/settings.js'; import { Yard } from '../js/modes/yard.js'; import { Mate, pack } from '../js/core/mate.js'; import { FOLK, again, cleanScene, BEAM, beamOf, struckBy } from '../js/core/yard-foes.js'; import { freshLog } from '../js/core/yard-log.js'; import { setLevel } from '../js/core/world.js'; import { TOP } from '../js/core/freight.js'; import { rng } from '../js/core/util.js';
const still = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }, hold = { ...still, held: { reload: true } }, DT = 1 / 60;
function alone(o = {}) { const e = new Engine(defaultSettings()); new Yard(e, { place: 'freight', seed: 5, side: -1, ...o }); const run = (s, input = still) => { for (let t = 0; t < s; t += DT) { e.frame(DT, input); input = { ...input, pressed: [] }; e.events.length = 0; } }; run(3.2); return { e, m: e.mode, run }; }
/* late: seconds a word or a picture is on its way; lost: the share of pictures that never come */
function two({ late = .08, lost = .2 } = {}) {
  const dice = rng(3), wire = [], a = { e: new Engine(defaultSettings()), mate: new Mate(), got: [] }, b = { e: new Engine(defaultSettings()), mate: new Mate(), got: [] }; let now = 0; const post = (to, k, q) => wire.push({ at: now + late * (.7 + .6 * dice()), to, k, q: JSON.stringify(q) });
  for (const [me, you, side] of [[a, b, -1], [b, a, 1]]) { setLevel(null); me.say = q => post(you, 'word', q); new Yard(me.e, { place: 'freight', seed: 5, side, mate: me.mate, say: me.say, show: q => { if (dice() > lost) post(you, 'state', q); }, status: () => '' }); me.m = me.e.mode; }
  const step = (ia = still, ib = still) => {
    now += DT; for (const w of wire.filter(w => w.at <= now && w.k === 'state')) { const q = JSON.parse(w.q); if (Array.isArray(q)) w.to.mate.take(q, now); else { setLevel(w.to.e.level); w.to.m.seen(q); } } for (const w of wire.filter(w => w.at <= now && w.k === 'word')) { setLevel(w.to.e.level); w.to.m.heard(JSON.parse(w.q)); }
    for (let i = wire.length; i--;) if (wire[i].at <= now) wire.splice(i, 1); for (const [me, you, input] of [[a, b, ia], [b, a, ib]]) { post(you, 'state', pack(me.e.player, now, { life: me.m.life })); setLevel(me.e.level); me.mate.step(DT, now); me.e.frame(DT, input); me.got.push(...me.e.events.splice(0)); }
  };
  const run = (s, ia, ib) => { for (let t = 0; t < s; t += DT) step(ia, ib); }; run(3.4); return { a, b, run };
}
const put = (q, x, v, y = 0) => { const e = q.e || q; setLevel(e.level); e.player.p = { x, y, z: -v }; e.player.v = { x: 0, y: 0, z: 0 }; e.snap(); }, foe = (q, id) => (q.e || q).foes.find(f => f.id === id), immortal = q => { q.e.player.hp = 100; q.e.player.shield = 70; };

test('three crews and one on the rails, everybody stands somewhere he can stand', () => {
  const { e, m } = alone(); assert.deepEqual(e.foes.map(f => f.id).sort((p, q) => p - q), FOLK.filter(c => !c.when).map(c => c.id)); for (const f of e.foes) { assert.ok(m.nav.cell(f.p.x, f.p.z, f.p.y) >= 0, `${f.id} at ${JSON.stringify(f.p)}`); assert.ok(Math.hypot(f.p.x - f.from.at[0], f.p.z + f.from.at[1]) < 2.5, `${f.id} is far from his place`); }
  m.deed('foes', 'off'); assert.equal(e.foes.length, 0); m.deed('foes', 'on'); assert.equal(e.foes.length, 9); m.deed('foes', 'aim 0.5'); assert.ok(m.foe.error > .1);
});
test('nobody sees far in the dark, and whoever flies is not there at all', () => {
  const { e, m, run } = alone(), f = foe(e, 4); m.deed('line', 'flood'); run(3); put(e, -6, 44); f.p = { x: -6, y: 0, z: -62 }; f.yaw = Math.PI; f.alert = false; e.foes = [f]; run(.4); assert.ok(!f.see, 'seen in the dark from 18 m'); m.deed('line', 'flood'); run(1.8); f.p = { x: -6, y: 0, z: -62 }; f.v = { x: 0, y: 0, z: 0 }; f.yaw = f.body = Math.PI; run(.4); assert.ok(f.see, `not seen in the light: ${JSON.stringify([f.p, f.yaw, e.player.p, e.level.flood])}`);
  m.deed('noclip'); run(.3); assert.ok(!f.see); assert.equal(e.player.shield, m.eng.player.shield);
});
test('the sniper follows with a beam, holds it still, and shoots along it; whoever moves in that moment is missed', () => {
  const { e, m, run } = alone(), f = foe(e, 11), seen = []; e.foes = [f]; put(e, 0, 40); const { emit } = m.eng; let lock = 0; for (let t = 0; t < 6 && e.player.shield === 70; t += DT) { e.frame(DT, still); if (f.charge > 1 - BEAM.lock / BEAM.time) lock++; seen.push(f.charge); e.events.length = 0; } assert.ok(emit !== undefined); assert.ok(e.player.shield < 70, `never hit, charge up to ${Math.max(...seen)}`); assert.ok(lock * DT > .25, `${lock * DT} s of warning`); const { hp } = e.player; assert.ok(hp > 40, `${hp} left`);
  const line = beamOf(f); line.far = 90; assert.ok(struckBy(line, e.player)); put(e, .9, 40.9); assert.ok(!struckBy(line, e.player)); m.deed('line', 'flood'); e.player.shield = 70; e.player.hp = 100; put(e, 0, 40); run(7); assert.equal(e.player.shield, 70, 'he shoots in the dark at 24 m'); assert.ok(run);
});
test('after a knockdown of both, whoever was beaten in a crew that still stands is back; a beaten crew stays beaten', () => {
  assert.deepEqual(again({ ...freshLog(1), gone: [1, 4, 5, 11] }), [1]); const { e, m, run } = alone(); m.fell(foe(e, 1)); m.fell(foe(e, 4)); m.fell(foe(e, 5)); run(1); assert.equal(e.foes.length, 6); m.wound(500, { x: 0, z: 0, vx: 0, vz: 0, by: null }); assert.ok(e.player.down > 0); run(2.2); assert.equal(e.player.down <= 0, true); assert.equal(m.log.falls, 1); assert.ok(foe(e, 1)); assert.ok(!foe(e, 4)); assert.equal(e.foes.length, 7);
});
test('both see the same people in the same places, over a line that is late and loses a fifth', () => {
  const { a, b, run } = two(); put(a, -39, 36); put(b, -30, 36); let worst = 0, n = 0; for (let i = 0; i < 40; i++) { run(.1); immortal(a); immortal(b); for (const f of a.e.foes) if (f.dead <= 0) { const p = foe(b, f.id); assert.ok(p, `${f.id} is missing`); const d = Math.hypot(p.p.x - f.p.x, p.p.y - f.p.y, p.p.z - f.p.z); worst = Math.max(worst, d); n++; } } assert.ok(n > 200); assert.ok(worst < 1.6, `${worst} m apart`); assert.equal(a.e.foes.length, b.e.foes.length); assert.ok(b.got.some(e => e.name === 'foeShot'), 'no shots over there');
});
test('the guest beats somebody: he falls for both, and both find rounds of their own', () => {
  const { a, b, run } = two(); put(a, 0, 8); put(b, 0, 10); const { e, m } = b, p = foe(b, 4); e.enemy = p; m.hitEnemy(40, 1, 9, false); run(.5); assert.ok(foe(a, 4).shield <= 30.01, `${foe(a, 4).shield}`); m.dice; let sent = 0; while (sent++ < 6) { e.enemy = foe(b, 4) || p; m.hitEnemy(40, 1, 9, true); } run(1.3); assert.ok(a.m.log.gone.includes(4)); assert.ok(b.m.log.gone.includes(4)); assert.ok(!foe(b, 4)); assert.ok(b.got.some(q => q.name === 'kill')); assert.equal(a.m.kills, 1);
  for (let i = 0; i < 6; i++) a.m.fell(Object.assign(foe(a, 1) || a.m.born(FOLK[0]), { dead: 0 })); run(.5); const mine = a.e.level.loot.filter(l => l.drop), theirs = b.e.level.loot.filter(l => l.drop); assert.ok(mine.length && theirs.length); assert.ok(mine.every(l => l.of === 0) && theirs.every(l => l.of === 1));
});
test('they choose between the two, and turn to whoever hurts them', () => {
  const { a, b, run } = two({ lost: 0 }), f = foe(a, 4); a.e.foes = [f]; put(a, -6, 40); put(b, -3, 57); f.p = { x: -6, y: 0, z: -63 }; f.yaw = Math.PI; run(1); assert.ok(f.prey === a.m.friend, 'the nearer one is not chosen'); f.p = { x: -6, y: 0, z: -58 }; put(a, -6, 48); run(.1); f.hurtBy(a.m.own); run(.4); assert.ok(f.prey === a.m.own, 'does not turn round'); assert.ok(b.e.foes.length >= 1);
});
test('one is down: the friend helps him up where he lies; alone he gets up at the last step; both down: the step again', () => {
  const { a, b, run } = two({ lost: 0 }); for (const q of [a, b]) q.m.deed('foes', 'off'); run(.4); put(a, 0, 14); put(b, 0, 12.6); b.e.face(0); b.m.wound(1, { by: null, x: 0, z: 0, vx: 0, vz: 0 }); a.m.wound(900, { by: null, x: 0, z: 0, vx: 0, vz: 0 }); run(2); assert.ok(a.e.player.down > 10); assert.ok(b.mate.down); assert.equal(b.m.target?.say?.(), 'Help your friend up'); run(.1, still, { ...hold, pressed: ['reload'] }); run(3, still, hold); assert.equal(a.e.player.down, 0); assert.equal(a.e.player.hp, 45); assert.ok(Math.abs(a.e.player.p.z + 14) < .5);
  a.m.wound(900, { by: null, x: 0, z: 0, vx: 0, vz: 0 }); run(1.5); run(1.6, hold); assert.ok(a.e.player.down <= 0); assert.ok(Math.abs(a.e.player.p.z + 3) < 1, 'gave up, but does not stand at the start'); assert.equal(a.m.log.falls, 0);
  for (const q of [a, b]) q.m.wound(900, { by: null, x: 0, z: 0, vx: 0, vz: 0 }); run(2.4); assert.equal(a.m.log.falls, 1); assert.equal(b.m.log.falls, 1); for (const q of [a, b]) { assert.ok(q.e.player.down <= 0); assert.ok(Math.abs(q.e.player.p.z + 3) < 1); assert.equal(q.e.player.hp, 100); }
});
test('rubbish from the other machine is refused', () => {
  for (const q of [null, 1, {}, { t: NaN, f: [] }, { t: 1, f: 3 }, { t: 1, f: [[1, 2]] }, { t: 1, f: [Array(15).fill('x')] }, { t: 1, f: Array(40).fill(Array(15).fill(0)) }]) assert.equal(cleanScene(q), null); const { a, b, run } = two({ lost: 0 }), gone = a.m.log.gone.length;
  for (const q of [{ hurt: { id: 4, by: 'gun', weapon: 99 } }, { hurt: { id: 'x', by: 'blast', n: 1e9 } }, { hurt: 7 }, { loud: ['a', 1, 2] }, { near: [1, 2] }, { hurt: { id: 4, by: 'blast', n: NaN } }]) a.m.heard({ k: 'yard', ...q }); for (const q of [{ fx: 'shot', q: [1, 2, 3, 1e3, 0, 0, 0] }, { fx: 'snipe', q: [] }, { fx: 'fell', q: 'no' }]) b.m.heard({ k: 'yard', ...q }); run(.2); assert.equal(a.m.log.gone.length, gone); assert.equal(b.m.shots.length, 0); assert.ok(TOP);
});
