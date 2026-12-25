/* node --test tests/room.test.mjs   what two players agree on, and the console. No Chrome. */
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { freshRoom, changed, newer, roomOf, choose, news, freshRules, cleanRules, RULES, MAPS } from '../js/core/room.js'; import { command, complete, latin, NAMES } from '../js/core/commands.js'; import { ITEMS, FRAG } from '../js/core/heal.js';

test('both may change everything: the later change counts on both sides, at the same moment that of the host', () => {
  const sides = { host: freshRoom('host', 'factory'), guest: freshRoom('guest', 'quay') }, hear = (to, q) => { const r = roomOf(JSON.parse(JSON.stringify(q))); if (newer(sides[to], r)) sides[to] = r; }, swap = () => { const { host, guest } = sides; hear('host', guest); hear('guest', host); };
  swap(); assert.equal(sides.guest.place, 'factory', 'the guest comes into the room of the host'); sides.guest = changed(sides.guest, 'guest', { place: 'cistern' }); swap(); assert.equal(sides.host.place, 'cistern'); sides.host = changed(sides.host, 'host', { rules: { ...sides.host.rules, ff: true } }); swap(); assert.ok(sides.guest.rules.ff); assert.equal(sides.guest.place, 'cistern');
  sides.host = changed(sides.host, 'host', { place: 'institute' }); sides.guest = changed(sides.guest, 'guest', { place: 'quay' }); swap(); assert.deepEqual([sides.host.place, sides.guest.place], ['institute', 'institute']); assert.deepEqual(sides.host, sides.guest); sides.host = freshRoom('host', 'factory'); swap(); assert.equal(sides.host.place, 'institute', 'a host who has reloaded gets it back from the guest');
});
test('an arena switches friendly fire on, which can be taken back; other maps leave the rules as they are', () => {
  let r = freshRoom('host', 'factory'); r = changed(r, 'host', choose(r, 'crossdock')); assert.deepEqual([r.rules.ff, r.rules.arrow, r.rules.goal], [true, false, 10]); r = changed(r, 'guest', { rules: { ...r.rules, ff: false } }); r = changed(r, 'host', choose(r, 'crossdock')); assert.equal(r.rules.ff, false); r = changed(r, 'host', choose(r, 'quay')); assert.equal(r.rules.ff, false);
});
test('nonsense from the other machine is no room, and no rule outside of the list', () => {
  const good = { ...freshRoom('host', 'factory'), run: { place: 'crossdock', seed: 7 } }; assert.deepEqual(roomOf(good), good); for (const bad of [null, 1, {}, { ...good, n: -1 }, { ...good, n: 1e12 }, { ...good, by: 'x' }, { ...good, place: 'moon' }, { ...good, place: ['factory'] }, { ...good, round: 0 }, { ...good, run: { place: 'moon', seed: 7 } }, { ...good, run: { place: 'factory', seed: .5 } }, { ...good, run: { place: 'factory', seed: 0 } }]) assert.equal(roomOf(bad), null, JSON.stringify(bad));
  assert.deepEqual(cleanRules({ ff: 'yes', goal: 1e9, damage: -1, gravity: 0, speed: '1', ammo: 1, more: true }), freshRules()); assert.deepEqual(cleanRules(null), freshRules()); for (const r of RULES) assert.ok(r.hint && r.name && (r.list ? r.list.includes(r.def) : typeof r.def === 'boolean'), r.id);
});
test('a change is told in words', () => {
  const a = freshRoom('host', 'factory'), b = changed(a, 'host', { place: 'quay', rules: { ...a.rules, ff: true, goal: 0 } }), c = changed(b, 'host', { run: { place: 'quay', seed: 3 } }); assert.deepEqual(news(a, b), ['Friendly fire: on', 'Points to win: no limit', 'Next map: Orrin Quay']); assert.deepEqual(news(b, c), ['Start: Orrin Quay']); assert.deepEqual(news(c, changed(c, 'guest', { run: null })), ['Back to the lobby']); assert.deepEqual(news(c, changed(c, 'guest', { round: 2 })), ['The score is nil again']);
});

const desk = (live = true) => { const did = [], room = freshRoom('host', 'factory'), note = k => (...a) => { did.push([k, ...a]); return ''; }; return { did, type: l => command(l, { room, live, ping: 42, map: note('map'), rule: note('rule'), reset: note('reset'), start: note('start'), end: note('end'), score: note('score'), deed: note('deed') }) }; };
test('the console: rules, maps, things of the run; every name has a line in the help', () => {
  const { did, type } = desk(); for (const l of ['ff on', 'FF off', ' goal  5 ', 'goal off', 'damage 0.5', 'speed 1.5', 'map inst', 'map orrin quay', 'map cross', 'start', 'lobby', 'score', 'reset', 'heal', 'goto', 'bring', 'give frag', 'give shield']) type(l);
  assert.deepEqual(did, [['rule', 'ff', true], ['rule', 'ff', false], ['rule', 'goal', 5], ['rule', 'goal', 0], ['rule', 'damage', .5], ['rule', 'speed', 1.5], ['map', 'institute'], ['map', 'quay'], ['map', 'crossdock'], ['start'], ['end'], ['score'], ['reset'], ['deed', 'heal', undefined], ['deed', 'goto', undefined], ['deed', 'bring', undefined], ['deed', 'give', FRAG], ['deed', 'give', ITEMS.findIndex(i => i.name === 'Shield recharger')]]);
  const help = type('help').join('\n'); for (const n of NAMES) assert.match(help, new RegExp(`^${n}: `, 'm')); assert.match(type('ping')[0], /42 ms/); assert.equal(type('rules').length, RULES.length + 1);
});
test('what it does not understand changes nothing and says what there is; most needs a run', () => {
  const { did, type } = desk(); for (const l of ['', '   ', 'ff', 'ff maybe', 'goal 7', 'goal', 'damage', 'damage off', 'gravity 9', 'map', 'map moon', 'give', 'give hook', 'give x', 'dance', 'constructor', '__proto__', 'ff constructor', 'help me']) type(l); assert.deepEqual(did, []); assert.match(type('gravity 9')[0], /0\.25/); assert.match(type('map moon')[0], new RegExp(MAPS[0].id)); assert.match(type('dance')[0], /help/);
  const lobby = desk(false); for (const l of ['heal', 'goto', 'lobby', 'score', 'give frag']) assert.match(lobby.type(l)[0], /Only during a run/); lobby.type('start'); lobby.type('ammo on'); assert.equal(lobby.did.length, 2);
});
test('a layout left on Russian or Ukrainian, and Tab', () => { assert.equal(latin('аа щт'), 'ff on'); assert.equal(latin('ыефке'), 'start'); assert.equal(latin('іефке'), 'start'); assert.equal(complete('gr'), 'gravity '); assert.equal(complete('g'), 'g'); assert.equal(complete(''), ''); assert.equal(complete('map f'), 'map f'); });
