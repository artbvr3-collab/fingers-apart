/* node --test tests/pack.test.mjs   the backpack of the big levels: what fits, rounds that run out, special loads, crates, putting things down, a knockdown */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Field, TAP, OPEN } from '../js/modes/field.js';
import { Site } from '../js/modes/site.js';
import { Foe } from '../js/core/foe.js';
import { Pack, SLOTS, STUFF, LIGHT, HEAVY, SHELLS, PIERCE, SHOCK, FEEDS, LASTS, spoils } from '../js/core/pack.js';
import { GUNS, STITCHER, ANVIL, TORO, FERRO, wound, damageOf, HEALTH, SHIELD } from '../js/core/combat.js';
import { GREYFIELD } from '../js/core/greyfield.js';
import { rng } from '../js/core/util.js';

const H = 1 / 60, idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] };
const start = (o = {}, seed = 3) => { const e = new Engine({ ...defaultSettings(), ...o }), m = new Field(e, { rand: rng(seed), level: 3, place: 'greyfield' }); e.foes = []; m.t = 1; m.progress = m.act = () => {}; m.level.gates.forEach(g => { g.open = true; g.k = 1; }); return { e, m, P: e.player, pack: m.pack }; };
const go = (e, s, o = {}) => { for (let i = 0; i < Math.round(s / H); i++) e.frame(H, { ...idle, ...o, pressed: i ? [] : o.pressed || [] }); }, heard = (e, name) => e.events.filter(q => q.name === name);
const before = (e, c) => { const [x, z] = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[c.way]; Object.assign(e.player.p, { x: c.x + x, y: c.y, z: c.z + z }); e.player.v = { x: 0, y: 0, z: 0 }; e.face(Math.atan2(-x, z)); go(e, .1); };

test('only what fits goes in, and stacks fill up before a new slot is taken', () => {
  const { pack } = start(); assert.equal(pack.used, pack.stacks.length); assert.ok(pack.used < SLOTS); const n = pack.count(LIGHT); assert.equal(pack.add(LIGHT, 1e4), pack.count(LIGHT) - n); assert.equal(pack.used, SLOTS); assert.equal(pack.add(LIGHT, 1), 0); assert.equal(pack.add(PIERCE, 1), 0);
  const had = pack.count(2); assert.equal(pack.add(2, 9), STUFF[2].stack - had, 'an open stack still takes more'); assert.equal(pack.stacks.reduce((s, q) => s + (q.k === LIGHT ? q.n : 0), 0), pack.count(LIGHT)); assert.ok(pack.stacks.every(q => q.n > 0 && q.n <= STUFF[q.k].stack));
});
test('a reload takes only what is missing, with too few the magazine stays part full, without any there is none', () => {
  for (const [gun, k] of [[STITCHER, LIGHT], [ANVIL, HEAVY], [TORO, SHELLS], [FERRO, HEAVY]]) {
    const { e, P, pack } = start({ gun1: gun, gun2: gun === ANVIL ? STITCHER : ANVIL }), { mag } = GUNS[gun]; assert.equal(P.weapon, gun); assert.equal(FEEDS[gun], k); const less = Math.ceil(mag / 2); P.ammo[gun] = mag - less; const was = pack.count(k); go(e, 7, { pressed: ['reload'] }); assert.equal(P.ammo[gun], mag); assert.equal(pack.count(k), was - less, GUNS[gun].name);
    pack.put(k, Math.min(1, mag)); P.ammo[gun] = 0; go(e, 7, { pressed: ['reload'] }); assert.equal(P.ammo[gun], 1); assert.equal(pack.count(k), 0); P.ammo[gun] = 0; go(e, .1, { pressed: ['reload'] }); assert.equal(P.reload, 0); assert.ok(heard(e, 'empty').some(q => q.none));
  }
});
test('a reload that is broken off costs only the rounds that are in', () => {
  const { e, P, pack } = start(); P.ammo[STITCHER] = 5; const was = pack.count(LIGHT); go(e, .4, { pressed: ['reload'] }); assert.ok(P.reload > 0); go(e, 1.5, { pressed: ['swap'] }); assert.equal(P.ammo[STITCHER], 5); assert.equal(pack.count(LIGHT), was);
  assert.equal(P.weapon, ANVIL); P.ammo[ANVIL] = 0; const heavy = pack.count(HEAVY); go(e, 2.8, { pressed: ['reload'] }); go(e, 1, { pressed: ['swap'] }); assert.ok(P.ammo[ANVIL] > 0 && P.ammo[ANVIL] < 6); assert.equal(pack.count(HEAVY), heavy - P.ammo[ANVIL]);
});
test('the older maps know nothing of all this: their rounds never run out', () => {
  const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(3), level: 3, place: 'factory' }); m.t = 1; e.foes = []; m.act = m.progress = () => {}; const P = e.player; assert.equal(P.pouch, null); assert.equal(m.pack, undefined); for (let i = 0; i < 4; i++) { P.ammo[0] = 0; go(e, 2.4, { pressed: ['reload'] }); assert.equal(P.ammo[0], 30); }
  go(e, .5, { pressed: ['rounds', 'pack'] }); assert.equal(P.sort, 0);
});
test('a special load takes a reload, lasts so many shots, and is lost by nobody who breaks the reload off', () => {
  const { e, P, pack } = start(); go(e, .1, { pressed: ['rounds'] }); assert.equal(heard(e, 'loadNo').at(-1).why, 'none'); pack.add(PIERCE, 2); go(e, .3, { pressed: ['rounds'] }); assert.ok(P.reload > 0, 'also with a full magazine'); go(e, 1.5, { pressed: ['swap'] }); assert.equal(pack.count(PIERCE), 2); go(e, 1.5, { pressed: ['swap'] });
  go(e, 2.5, { pressed: ['rounds'] }); assert.equal(pack.count(PIERCE), 1); assert.equal(pack.hot[STITCHER].n, LASTS[STITCHER]); go(e, .1, { pressed: ['rounds'] }); assert.equal(heard(e, 'loadNo').at(-1).why, 'in'); const sorts = []; for (let i = 0; i < LASTS[STITCHER] + 2; i++) { P.ammo[STITCHER] = 9; P.cool = 0; const n = P.shots; while (P.shots === n) go(e, H, { held: { fire: true } }); sorts.push(P.sort); }
  assert.deepEqual(sorts, [...Array(LASTS[STITCHER]).fill(1), 0, 0]);
});
test('piercing goes past the shield, shock empties it, and both bring somebody down sooner than plain rounds', () => {
  const shots = sort => { const b = { hp: HEALTH, shield: SHIELD }; let n = 0; while (b.hp > 0) { wound(b, damageOf(STITCHER, false), sort); n++; } return n; }; assert.ok(shots(1) < shots(0)); assert.ok(shots(2) < shots(0)); const b = { hp: 100, shield: 70 }; wound(b, 10, 1); assert.deepEqual(b, { hp: 90, shield: 70 }); wound(b, 10, 2); assert.equal(b.shield, 50); assert.ok(wound({ hp: 100, shield: 10 }, 10, 2).broke);
});
test('a crate opens to a held button, a short press is a reload, whoever walks off or shoots gets nothing', () => {
  const { e, m, P, pack } = start(), c = m.level.chests[0]; assert.equal(m.level.chests.length, GREYFIELD.chests.length); for (const c of m.level.chests) { before(e, c); assert.equal(m.target, c, `${c.x} ${c.z}`); }
  before(e, c); P.ammo[STITCHER] = 3; go(e, TAP / 2, { held: { reload: true }, pressed: ['reload'] }); assert.equal(P.reload, 0); go(e, .1); assert.ok(P.reload > 0); assert.ok(!c.open); go(e, 2.5); assert.equal(P.ammo[STITCHER], 30);
  go(e, .6, { held: { reload: true }, pressed: ['reload'] }); assert.ok(m.part > 0 && !c.open); go(e, .2); assert.equal(m.part, null); go(e, .5, { held: { reload: true }, pressed: ['reload'] }); go(e, .1, { held: { reload: true, fire: true }, pressed: ['fire'] }); assert.equal(m.grab, null); go(e, 1); assert.ok(!c.open);
  const holds = c.holds.map(q => ({ ...q })), had = holds.map(q => pack.count(q.item)); go(e, TAP + OPEN + .1, { held: { reload: true }, pressed: ['reload'] }); assert.ok(c.open); assert.equal(c.holds.length, 0); holds.forEach((q, i) => assert.ok(pack.count(q.item) >= had[i] + q.n)); assert.equal(m.target, null); assert.equal(heard(e, 'chest').length, 1);
});
test('what does not fit stays in the crate', () => {
  const { e, m, pack } = start(), c = m.level.chests[1]; c.holds = [{ item: SHOCK, n: 1 }]; pack.add(SHELLS, 1e4); before(e, c); go(e, 1.3, { held: { reload: true }, pressed: ['reload'] }); assert.ok(c.open); assert.deepEqual(c.holds, [{ item: SHOCK, n: 1 }]); pack.put(SHELLS, 0); go(e, .1); assert.equal(m.target, c); go(e, .7, { held: { reload: true }, pressed: ['reload'] }); assert.equal(pack.count(SHOCK), 1); assert.equal(c.holds.length, 0);
});
test('the backpack: walking goes on, its buttons do nothing else, a shot closes it, a thing put down lies there until it is taken', () => {
  const { e, m, P, pack } = start(); Object.assign(P.p, { x: 0, y: 0, z: -24 }); e.face(0); go(e, .1); go(e, .1, { pressed: ['pack'] }); assert.ok(m.bag); const z = P.p.z; go(e, .5, { ly: -1, pressed: ['jump', 'grenade', 'light', 'rounds', 'slide', 'reload'] }); assert.ok(P.p.z < z - 1); assert.ok(P.grounded && !P.nade && !P.want && !P.reload);
  const i = pack.stacks.findIndex(q => q.k === LIGHT), n = pack.count(LIGHT); for (let k = 0; k < i % 4; k++) m.browse('right'); for (let k = 0; k < Math.floor(i / 4); k++) m.browse('down'); assert.equal(m.bag.i, i); m.browse('drop'); go(e, .5, { pressed: ['reload'] }); assert.equal(pack.count(LIGHT), 0); const l = m.level.loot.at(-1); assert.deepEqual([l.item, l.n, l.left], [LIGHT, n, true]); go(e, 1); assert.equal(pack.count(LIGHT), 0, 'not picked up by itself');
  m.browse('back'); go(e, .2, { pressed: ['slide'] }); assert.equal(m.bag, null); assert.ok(!P.want, 'the button that closes it is no crouch'); assert.equal(m.target, l); go(e, .7, { held: { reload: true }, pressed: ['reload'] }); assert.equal(pack.count(LIGHT), n); assert.ok(l.taken);
  go(e, .1, { pressed: ['pack'] }); const shots = P.shots; go(e, .2, { held: { fire: true }, pressed: ['fire'] }); assert.equal(m.bag, null); assert.ok(P.shots > shots);
});
test('things to use come out of the pack by the wheel, by a tap and by hand, and free their slot', () => {
  const { e, m, P, pack } = start(), used = pack.used; P.hp = 20; go(e, .1, { pressed: ['pack'] }); m.browse('ok'); assert.equal(m.bag, null); go(e, 4); assert.ok(P.hp > 90); assert.equal(pack.count(0), 0); assert.equal(pack.used, used - 1);
});
test('after a knockdown pack, crates and things are those of the last save', () => {
  const { e, m, P, pack } = start(), c = m.level.chests[0], was = JSON.stringify([pack.stacks, c.holds]), n = m.level.loot.length; before(e, c); go(e, 1.3, { held: { reload: true }, pressed: ['reload'] }); pack.put(HEAVY, 1); m.drop({ k: 2, n: 1 }); m.fallen = true; m.again(); assert.equal(JSON.stringify([pack.stacks, c.holds]), was); assert.ok(!c.open); assert.equal(m.level.loot.length, n);
  c.open = true; c.holds = []; m.save(); m.fallen = true; m.again(); assert.ok(c.open);
});
test('there is more ammunition on the way than the enemies cost, with every pair of guns', () => {
  for (const [gun1, gun2] of [[0, 1], [0, 2], [2, 3], [1, 3], [0, 3], [1, 2]]) for (let seed = 1; seed < 7; seed++) {
    const { e, m, pack } = start({ gun1, gun2 }, seed), foes = m.level.zones.reduce((s, z) => s + z.cast.length, 0) + 3, cost = g => { const b = { hp: HEALTH, shield: SHIELD }; let n = 0; while (b.hp > 0) { wound(b, damageOf(g, false, 10) * (GUNS[g].pellets || 1) * (GUNS[g].pellets ? .6 : 1)); n++; } return n * 2; };   // every second shot meets
    const worth = {}; for (const g of [gun1, gun2]) worth[FEEDS[g]] = Math.max(1 / cost(g), worth[FEEDS[g]] || 0); const sum = list => list.reduce((s, q) => s + (worth[q.item] || 0) * (q.n || 0), 0), dice = rng(seed); let all = sum([gun1, gun2].map(g => ({ item: FEEDS[g], n: GUNS[g].mag }))) + sum([...new Set([FEEDS[gun1], FEEDS[gun2]])].map(item => ({ item, n: pack.count(item) }))); all += sum(m.level.loot) + sum(m.level.chests.flatMap(c => c.holds)); for (let i = 0; i < foes; i++) all += sum([spoils(dice, [gun1, gun2])].filter(Boolean));
    assert.ok(all > foes * 1.25, `${GUNS[gun1].name} and ${GUNS[gun2].name}, ${seed}: enough for ${all.toFixed(1)} of ${foes}`);
  }
});
