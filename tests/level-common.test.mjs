/* node --test tests/level-common.test.mjs   what every level for two has (js/modes/level.js, js/core/level-log.js, js/core/level-foes.js), on a tiny made-up level: one switch, one person,
   one machine, one sheet of paper, in the walls of the Freight Yard. Two engines, joined by a line that is late and loses pictures */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { alone, two, put, foe, still, hold } from './yard-two.mjs';
import { Level } from '../js/modes/level.js'; import { LEVEL_MODES } from '../js/modes/levels.js'; import { makeLog } from '../js/core/level-log.js'; import { Hand, Puppet } from '../js/core/level-foes.js'; import { Watcher } from '../js/core/machines.js'; import { LEVELS } from '../js/core/sites.js'; import { STITCHER } from '../js/core/combat.js';

const steps = [{ name: 'Start', at: [0, 3, 0], has: () => true }, { name: 'Lit', at: [0, 12, 0], yaw: 90, has: l => l.lit }, { name: 'Yard', at: [0, 30, 0], has: l => l.there }];
const book = makeLog({ steps, fresh: () => ({ lit: false }), flags: ['there'], papers: 1, bolts: ['bolt-sidings'], ends: l => l.lit && l.there, does: { lamp: l => ({ lit: !l.lit }) }, asks: { lamp: () => ({}) }, at: (l, from) => { if (from(1)) l.lit = true; if (from(2)) l.there = true; }, clean: q => typeof q.lit === 'boolean' ? { lit: q.lit } : null });
class Guard extends Hand { extra = 7; } class Shown extends Puppet { shown = true; }
class Tiny extends Level {
  get book() { return book; } get folk() { return [{ id: 1, crew: 'one', kind: 'camper', weapon: STITCHER, zone: 'yard-ware', at: [-36, 49.6, 0], watch: [-40, 34], make: Guard, puppet: Shown }, { id: 2, crew: 'one', kind: 'camper', weapon: STITCHER, zone: 'yard-ware', at: [-39.4, 69.6, 0], watch: [-40, 50], when: l => l.lit }]; }
  get hints() { return { stages: { dark: ['a', 'b', 'c'], lit: ['d', 'e', 'f'] }, stage: l => l.lit ? 'lit' : 'dark' }; } get papers() { return [{ at: [-10.85, 3.4, 0, 90], title: 'One', text: ['x'], by: 'y' }]; } get bolts() { return { 'bolt-sidings': 'yard-sidings' }; } get reaches() { return { 'yard-yard': 'there' }; }
  machineKinds() { return [{ id: 41, make: () => new Watcher({ id: 41, at: [-21.4, 34, 4.7], look: 100 }), zone: 'yard-yard' }]; }
  begin() { this.rang = 0; } opens(g) { return super.opens(g) || g.id === 'apron' && this.log.lit; } get fx() { return { ring: { n: 1, go: n => { this.rang += n; } } }; } get sounds() { return [...super.sounds, 'bell']; }
  uses() { return [{ x: 0, y: 0, z: -8, time: .3, say: () => 'Switch', use: () => this.change({ do: 'lamp' }) }, ...super.uses()]; }
}
const pair = (o = {}) => two({ late: .15, lost: .3, Level: Tiny, ...o }), floor = { by: null, x: 0, z: 0, vx: 0, vz: 0 }, gate = (q, id) => q.m.level.gates.find(g => g.id === id);

test('every level has a class, and a bare level can be played: nobody, nothing to switch, no papers', () => {
  for (const { id } of LEVELS) assert.ok(LEVEL_MODES[id]?.prototype instanceof Level, id); const plain = makeLog({ steps: [steps[0]] }); class Bare extends Level { get book() { return plain; } } const { m, e, run } = alone({ Level: Bare }); run(1); assert.equal(e.foes.length, 0); assert.ok(m.through); assert.equal(m.result().ofPapers, 0); assert.equal(m.intro, '');
});
test('the guest holds Reload at the switch: the host does it, both have it, the gate moves and somebody new comes', () => {
  const { a, b, run } = pair(); put(b, 0, 7); b.e.face(0); run(.2); assert.equal(b.m.target?.say(), 'Switch'); run(.1, still, { ...hold, pressed: ['reload'] }); run(.8, still, hold); run(1.2); assert.ok(a.m.log.lit); assert.deepEqual(b.m.log, a.m.log); assert.deepEqual([gate(a, 'apron').k, gate(b, 'apron').k], [1, 1]); assert.ok(foe(a, 2) && foe(b, 2));
});
test('the guest sees the same person, with a class of his own there and a small number of his own, and the same machine', () => {
  const { a, b, run } = pair(); run(.6); const f = foe(a, 1), p = foe(b, 1); assert.ok(f instanceof Guard && p instanceof Shown); assert.equal(p.extra, 7); f.extra = 300; run(.5); assert.equal(foe(b, 1).extra, 255); assert.ok(Math.hypot(p.p.x - f.p.x, p.p.z - f.p.z) < .5); assert.ok(foe(a, 41).watcher && foe(b, 41).watcher); assert.ok(Math.abs(foe(a, 41).yaw - foe(b, 41).yaw) < .4);
  for (let i = 0; i < 8; i++) { b.e.enemy = foe(b, 41); b.m.hitEnemy(1, STITCHER, 5, false); } run(1); assert.deepEqual(a.m.log.gone, [41]); assert.ok(!foe(a, 41) && !foe(b, 41)); a.m.tellFx('ring', [3]); run(.5); assert.equal(b.m.rang, 3); b.m.heard({ k: 'level', fx: 'ring', q: ['x'] }); assert.equal(b.m.rang, 3);
});
test('one is down and is helped up; both down: back to the last step', () => {
  const { a, b, run } = pair(); for (const q of [a, b]) q.m.deed('foes', 'off'); b.m.change({ do: 'lamp' }); run(1); put(a, 0, 14); put(b, 0, 12.6); b.e.face(0); a.m.wound(900, floor); run(2); assert.ok(a.e.player.down > 10); assert.equal(b.m.target?.say(), 'Help your friend up'); run(.1, still, { ...hold, pressed: ['reload'] }); run(3, still, hold); assert.equal(a.e.player.down, 0); assert.equal(a.e.player.hp, 45); assert.equal(a.m.log.falls, 0);
  for (const q of [a, b]) q.m.wound(900, floor); run(2.8); assert.deepEqual([a.m.log.falls, b.m.log.falls], [1, 1]); for (const q of [a, b]) { assert.ok(q.e.player.down <= 0); assert.ok(Math.abs(q.e.player.p.z + 12) < 1, 'not at the step'); assert.equal(q.e.player.hp, 100); assert.ok(Math.abs(q.e.player.yaw - Math.PI / 2) < 1e-6, 'does not look the way the step says'); } assert.ok(a.m.log.lit, 'what was switched stays');
});
test('a leap the guest asks for; whoever comes to a place reaches it for both; a hint only when both ask; out together', () => {
  const { a, b, run } = pair(); a.m.deed('foes', 'off'); b.m.deed('step', '1'); run(1); for (const q of [a, b]) { assert.equal(q.m.log.step, 1); assert.ok(Math.abs(q.e.player.p.z + 12) < 1); } b.m.askHint(); run(.5); a.m.askHint(); run(.5); assert.deepEqual([a, b].map(q => q.got.filter(e => e.name === 'hint' && e.text).map(e => e.text)), [['d'], ['d']]);
  put(b, 0, 30); run(1.2); assert.ok(a.m.log.there && b.m.log.there); assert.equal(gate(b, 'exit').open, true); put(b, 6.6, -2.6); run(1); assert.equal(b.m.over, false, 'leaves the friend behind'); put(a, 6.6, -2.6); run(1.5); assert.deepEqual([a.m.over, b.m.over, a.m.log.done], [true, true, true]);
});
test('what this page has kept of another level is left alone', () => {
  let kept = null; const keep = { get: () => kept && JSON.parse(kept), set: q => { kept = JSON.stringify(q); } }, { m, run } = alone({ Level: Tiny, keep }); m.change({ do: 'lamp' }); run(2); assert.ok(alone({ Level: Tiny, keep: { get: keep.get, set() {} } }).m.log.lit); const other = JSON.stringify({ ...keep.get(), place: 'elsewhere' }); assert.equal(alone({ Level: Tiny, keep: { get: () => JSON.parse(other), set() {} } }).m.log.lit, false);
});
test('rubbish from the other machine is refused, also in what the level has of its own', () => {
  const l = book.freshLog(3); assert.deepEqual(book.cleanLog(JSON.parse(JSON.stringify(l))), l); for (const bad of [null, {}, { ...l, lit: 1 }, { ...l, step: 3 }, { ...l, papers: [1] }, { ...l, doors: ['x'] }, { ...l, gone: ['a'] }]) assert.equal(book.cleanLog(bad), null, JSON.stringify(bad));
  for (const bad of [null, {}, { do: 'gone', id: 1 }, { do: 'boss', v: 1 }, { do: 'reach', what: 'lit' }, { do: 'paper', id: 1 }, { do: 'tune' }, { do: 'constructor' }]) assert.equal(book.cleanOp(bad), null, JSON.stringify(bad)); assert.deepEqual(book.cleanOp({ do: 'lamp', x: 1 }), { do: 'lamp' }); assert.equal(book.apply(l, { do: 'done' }), null);
});
