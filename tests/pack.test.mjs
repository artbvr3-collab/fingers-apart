/* node --test tests/pack.test.mjs   the backpack of the big levels: what fits, rounds that run out, special loads, crates, putting things down, a knockdown */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Field, TAP, OPEN } from '../js/modes/field.js';
import { Site } from '../js/modes/site.js';
import { Foe } from '../js/core/foe.js';
import { SLOTS, QUICK, STUFF, LIGHT, HEAVY, SHELLS, PIERCE, SHOCK, ARMS, VEST, VESTS, FEEDS, LASTS, spoils } from '../js/core/pack.js';
import { CELLS, beside } from '../js/modes/bag.js';
import { FRAG, SMOKE, HOOK } from '../js/core/heal.js';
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
  const holds = c.holds.map(q => ({ ...q })), had = holds.map(q => pack.count(q.item)); go(e, TAP + OPEN + .1, { held: { reload: true }, pressed: ['reload'] }); assert.ok(c.open); assert.equal(c.holds.length, 0); holds.forEach((q, i) => assert.ok(pack.count(q.item) >= had[i] + q.n || pack.has(q.item))); assert.equal(m.target, null); assert.equal(heard(e, 'chest').length, 1);
});
test('what does not fit stays in the crate', () => {
  const { e, m, pack } = start(), c = m.level.chests[1]; c.holds = [{ item: SHOCK, n: 1 }]; pack.add(SHELLS, 1e4); before(e, c); go(e, 1.3, { held: { reload: true }, pressed: ['reload'] }); assert.ok(c.open); assert.deepEqual(c.holds, [{ item: SHOCK, n: 1 }]); pack.put(SHELLS, 0); go(e, .1); assert.equal(m.target, c); go(e, .7, { held: { reload: true }, pressed: ['reload'] }); assert.equal(pack.count(SHOCK), 1); assert.equal(c.holds.length, 0);
});
const cell = (part, i) => CELLS.findIndex(c => c.part === part && c.i === i), on = (m, k) => { m.bag.cell = cell('pack', m.pack.stacks.findIndex(q => q.k === k)); assert.equal(m.bag.thing(m.bag.place).k, k); };
test('while the inventory is open the pad belongs to it alone, and what is held has to be let go first', () => {
  const { e, m, P } = start(); Object.assign(P.p, { x: 0, y: 0, z: -24 }); e.face(0); go(e, .1); go(e, .1, { pressed: ['pack'] }); assert.ok(m.bag); const was = { ...P.p }, { yaw, pitch, weapon } = P, all = ['aim', 'fire', 'jump', 'slide', 'roll', 'reload', 'swap', 'melee', 'sprint', 'shoulder', 'light', 'heal', 'grenade', 'rounds'];
  const { shoulder } = P; e.events.length = 0; go(e, 1, { lx: .9, ly: -1, rx: 1, ry: .7, held: Object.fromEntries(all.map(a => [a, true])), pressed: all }); assert.ok(Math.hypot(P.p.x - was.x, P.p.z - was.z) < .02); assert.deepEqual([P.yaw, P.pitch, P.weapon, P.shoulder, P.shots, P.reload, P.want, P.nade, P.melee, P.healing, m.heal.open], [yaw, pitch, weapon, shoulder, 0, 0, 0, null, null, null, false]); assert.deepEqual(e.events, []); assert.ok(m.bag, 'no shot shuts it');
  m.browse('back'); assert.ok(!m.bag); go(e, .5, { held: { fire: true, slide: true, aim: true }, pressed: ['slide'] }); assert.deepEqual([P.shots, P.want, P.zoom], [0, 0, 0], 'still held from before'); go(e, .1); go(e, .3, { held: { fire: true }, pressed: ['fire'] }); assert.ok(P.shots > 0);
});
test('a grenade in the hand is not thrown by opening the inventory', () => {
  const { e, m, P, pack } = start(); go(e, .6, { pressed: ['grenade'] }); go(e, .3, { held: { fire: true }, pressed: ['fire'] }); go(e, .05, { held: { fire: true }, pressed: ['pack'] }); go(e, 1.5); assert.equal(pack.count(FRAG), 1); assert.ok(P.nade); m.browse('back'); go(e, 1); assert.equal(pack.count(FRAG), 1);
});
test('the cursor gets to every place and back, and never jumps sideways', () => {
  const seen = new Set([cell('pack', 0)]), next = [...seen]; while (next.length) { const c = next.pop(); for (const w of ['up', 'down', 'left', 'right']) { const t = beside(c, w); if (!seen.has(t)) { seen.add(t); next.push(t); } } } assert.equal(seen.size, CELLS.length);
  assert.equal(beside(cell('pack', 5), 'right'), cell('pack', 6)); assert.equal(beside(cell('pack', 5), 'down'), cell('pack', 9)); assert.equal(beside(cell('pack', 0), 'left'), cell('gun', 0)); assert.equal(beside(cell('pack', 8), 'left'), cell('gun', 1)); assert.equal(beside(cell('gun', 1), 'down'), cell('vest', 0)); assert.equal(beside(cell('vest', 0), 'right'), cell('quick', 0)); assert.equal(beside(cell('quick', 2), 'right'), cell('quick', 3)); assert.equal(beside(cell('quick', 5), 'up'), cell('pack', 11)); assert.equal(beside(cell('gun', 0), 'up'), cell('gun', 0));
});
test('the wheel is the quick slots: what is not in one is used only out of the pack', () => {
  const { e, m, P, pack } = start(), { heal } = m; assert.deepEqual(pack.quick.map(k => STUFF[k].name), ['Medkit', 'Frag', 'Snap hook', 'Bandage', 'Shield recharger', 'Smoke']); assert.equal(pack.add(1, 2), 2); assert.deepEqual(pack.stacks.filter(q => q.k <= HOOK), [{ k: 1, n: 2 }], 'a stim takes a slot of the pack');
  const wheel = deg => { const a = deg * Math.PI / 180; go(e, .4, { held: { heal: true }, pressed: ['heal'] }); go(e, .1, { held: { heal: true }, rx: Math.sin(a), ry: -Math.cos(a) }); go(e, .05); }; wheel(120); assert.ok(P.hook, 'the hook lies at four o\'clock'); go(e, .6, { pressed: ['swap'] }); assert.equal(P.hook, null);
  go(e, .1, { pressed: ['pack'] }); on(m, 1); m.browse('move'); assert.equal(m.bag.choosing, 1); assert.equal(m.bag.place.part, 'quick'); m.browse('up'); assert.equal(m.bag.place.part, 'quick', 'only a quick slot can be chosen'); m.browse('right'); m.browse('ok'); assert.deepEqual([pack.quick[1], pack.stacks.some(q => q.k === FRAG)], [1, true]); m.browse('back'); assert.ok(!m.bag);
  go(e, .1); P.hp = 40; wheel(60); go(e, 1); assert.equal(P.hp, 65, 'the stim now lies where the frag was'); go(e, .3, { pressed: ['grenade'] }); assert.equal(P.nade?.i, SMOKE, 'the button finds the grenade that is within reach');
  go(e, .5, { pressed: ['swap'] }); go(e, .1, { pressed: ['pack'] }); m.bag.cell = cell('quick', 5); m.browse('move'); assert.equal(pack.quick[5], null); m.browse('back'); go(e, .2); assert.equal(heal.ready(SMOKE), 0); go(e, .3, { pressed: ['grenade'] }); assert.equal(P.nade, null); assert.equal(pack.count(SMOKE), 1); wheel(300); assert.equal(P.nade, null, 'an empty place does nothing');
});
test('more than a quick slot holds lies in the pack and moves up by itself; a full pack takes nothing out of a quick slot', () => {
  const { m, pack } = start(); pack.add(2, 5); assert.deepEqual([pack.inQuick(3), pack.stacks.filter(q => q.k === 2)], [{ k: 2, n: 5 }, [{ k: 2, n: 2 }]]); pack.put(2, 6); assert.deepEqual([pack.inQuick(3).n, pack.stacks.find(q => q.k === 2).n], [5, 1]); pack.put(2, 0); assert.deepEqual(pack.inQuick(3), { k: 2, n: 0 }, 'the place stays its own'); assert.equal(pack.add(2, 1), 1); assert.equal(pack.inQuick(3).n, 1);
  pack.add(LIGHT, 1e4); assert.equal(pack.free, 0); assert.ok(!pack.stow(0)); assert.equal(pack.quick[0], 0); pack.quick[1] = null; assert.equal(m.pack.stacks.length, pack.used); assert.equal(QUICK, pack.quick.length);
});
test('another gun is carried instead of the one in the hand, and shoots its own rounds', () => {
  const { e, m, P, pack } = start(); pack.add(ARMS + TORO, 1); pack.add(SHELLS, 10); const used = pack.used; go(e, .1, { pressed: ['pack'] }); on(m, ARMS + TORO); assert.equal(m.bag.acts.ok, 'Swap for the Stitcher'); m.browse('ok'); assert.deepEqual([P.slots, P.weapon, pack.used, pack.count(ARMS + STITCHER)], [[TORO, ANVIL], TORO, used, 1]);
  m.browse('back'); go(e, 1); go(e, .1, { held: { fire: true }, pressed: ['fire'] }); assert.equal(P.ammo[TORO], GUNS[TORO].mag - 1); go(e, 3, { pressed: ['reload'] }); assert.equal(pack.count(SHELLS), 9); go(e, 1, { pressed: ['swap'] }); assert.equal(P.weapon, ANVIL); go(e, 1, { pressed: ['swap'] }); assert.equal(P.weapon, TORO);
  go(e, .1, { pressed: ['pack'] }); m.bag.cell = cell('gun', 1); m.browse('drop'); assert.deepEqual(P.slots, [TORO, ANVIL], 'a carried gun is not put down'); m.browse('ok'); go(e, 1); assert.equal(P.weapon, ANVIL);
});
test('a shield: heavier holds more and is slower, a change brings no charge', () => {
  const { e, m, P, pack } = start(); assert.deepEqual([P.plate, P.haste], [SHIELD, 1]); assert.equal(VESTS[1].holds, SHIELD); const run = () => { Object.assign(P.p, { x: 0, y: 0, z: -14 }); P.v = { x: 0, y: 0, z: 0 }; e.face(0); go(e, .1); const { z } = P.p; go(e, 1.5, { ly: -1 }); return z - P.p.z; }, plain = run(); pack.add(VEST + 2, 1); pack.add(VEST, 1); P.shield = 50;
  go(e, .1, { pressed: ['pack'] }); on(m, VEST + 2); m.browse('ok'); assert.deepEqual([P.plate, P.shield, pack.count(VEST + 1)], [95, 50, 1]); m.heal.choose(3); go(e, 13); assert.equal(Math.round(P.shield), 90); m.browse('back'); go(e, .1); assert.ok(run() < plain * .96); assert.ok(pack.change(0)); assert.deepEqual([P.plate, P.shield], [45, 45]); assert.ok(run() > plain * 1.02); assert.ok(pack.change(2)); assert.equal(P.shield, 45);
});
test('every gun she did not bring and both other shields lie in the crates, each once, with rounds; a second one is taken apart', () => {
  for (let seed = 1; seed < 9; seed++) { const { m, P } = start({}, seed), all = m.level.chests.flatMap(c => c.holds.map(q => q.item)); for (const k of [ARMS + TORO, ARMS + FERRO, VEST, VEST + 2]) assert.equal(all.filter(q => q === k).length, 1); assert.ok(!all.includes(ARMS + P.slots[0])); assert.ok(m.level.chests.find(c => c.holds.some(q => q.item === ARMS + TORO)).holds.some(q => q.item === SHELLS)); }
  const { m, pack } = start(), n = pack.count(LIGHT), got = []; assert.equal(m.put({ item: ARMS + STITCHER, n: 1 }, got), 1); assert.deepEqual([pack.count(ARMS + STITCHER), pack.count(LIGHT), got[0].item], [0, n + 30, LIGHT]);
});
test('what is put down lies there until it is taken; the hook stays', () => {
  const { e, m, P, pack } = start(); Object.assign(P.p, { x: 0, y: 0, z: -24 }); e.face(0); go(e, .1); const n = pack.count(LIGHT); go(e, .1, { pressed: ['pack'] }); on(m, LIGHT); m.browse('drop'); assert.equal(pack.count(LIGHT), 0); const l = m.level.loot.at(-1); assert.deepEqual([l.item, l.n, l.left], [LIGHT, n, true]); go(e, 1); assert.equal(pack.count(LIGHT), 0, 'not picked up by itself');
  m.bag.cell = cell('quick', 2); assert.equal(m.bag.acts.drop, undefined); m.browse('drop'); assert.equal(pack.count(HOOK), 1); m.browse('back'); go(e, .2); assert.ok(m.target === l); go(e, .7, { held: { reload: true }, pressed: ['reload'] }); assert.equal(pack.count(LIGHT), n); assert.ok(l.taken);
});
test('healing goes on behind the open inventory, a grenade shuts it and comes into the hand', () => {
  const { e, m, P, pack } = start(); P.hp = 20; go(e, .1, { pressed: ['pack'] }); m.bag.cell = cell('quick', 0); m.browse('ok'); go(e, 4); assert.ok(m.bag); assert.equal(P.hp, 95); assert.equal(pack.count(0), 0); assert.equal(m.bag.acts.ok, undefined); m.bag.cell = cell('quick', 1); m.browse('ok'); assert.ok(!m.bag); assert.equal(P.nade.i, FRAG);
});
test('after a knockdown pack, crates and things are those of the last save', () => {
  const { e, m, P, pack } = start(), c = m.level.chests[0], was = JSON.stringify([pack.stacks, c.holds]), n = m.level.loot.length; before(e, c); go(e, 1.3, { held: { reload: true }, pressed: ['reload'] }); pack.put(HEAVY, 1); m.drop({ k: 2, n: 1 }); pack.own[ARMS + TORO] = 1; pack.carry(TORO, STITCHER); pack.stow(0); pack.own[VEST] = 1; pack.change(0); m.fallen = true; m.again(); assert.equal(JSON.stringify([pack.stacks, c.holds]), was); assert.ok(!c.open); assert.equal(m.level.loot.length, n); assert.deepEqual([P.slots, P.weapon, P.plate, P.shield, pack.quick[0]], [[STITCHER, ANVIL], STITCHER, SHIELD, SHIELD, 0]);
  c.open = true; c.holds = []; m.save(); m.fallen = true; m.again(); assert.ok(c.open);
});
test('there is more ammunition on the way than the enemies cost, with every pair of guns', () => {
  for (const [gun1, gun2] of [[0, 1], [0, 2], [2, 3], [1, 3], [0, 3], [1, 2]]) for (let seed = 1; seed < 7; seed++) {
    const { e, m, pack } = start({ gun1, gun2 }, seed), foes = m.level.zones.reduce((s, z) => s + z.cast.length, 0) + 3, cost = g => { const b = { hp: HEALTH, shield: SHIELD }; let n = 0; while (b.hp > 0) { wound(b, damageOf(g, false, 10) * (GUNS[g].pellets || 1) * (GUNS[g].pellets ? .6 : 1)); n++; } return n * 2; };   // every second shot meets
    const worth = {}; for (const g of [gun1, gun2]) worth[FEEDS[g]] = Math.max(1 / cost(g), worth[FEEDS[g]] || 0); const sum = list => list.reduce((s, q) => s + (worth[q.item] || 0) * (q.n || 0), 0), dice = rng(seed); let all = sum([gun1, gun2].map(g => ({ item: FEEDS[g], n: GUNS[g].mag }))) + sum([...new Set([FEEDS[gun1], FEEDS[gun2]])].map(item => ({ item, n: pack.count(item) }))); all += sum(m.level.loot) + sum(m.level.chests.flatMap(c => c.holds)); for (let i = 0; i < foes; i++) all += sum([spoils(dice, [gun1, gun2])].filter(Boolean));
    assert.ok(all > foes * 1.25, `${GUNS[gun1].name} and ${GUNS[gun2].name}, ${seed}: enough for ${all.toFixed(1)} of ${foes}`);
  }
});
