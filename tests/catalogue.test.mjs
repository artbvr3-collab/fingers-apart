/* node --test tests/catalogue.test.mjs   nothing in the game is missing in the menu, and everything there says what it is. No Chrome */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { WAYS, SOLO, TOGETHER, TRAINING, MODE_NAME, nameOf, playersOf, playing } from '../js/core/catalogue.js';
import { SITES, ARENAS, RANGES, TRIALS, LEVELS, siteOf } from '../js/core/sites.js'; import { MAPS, RULES } from '../js/core/room.js';
const ids = lists => lists.flatMap(g => g.list).map(e => e.id), all = [...SOLO, ...TOGETHER, ...TRAINING].flatMap(g => g.list);

test('every map and every mode has its place: alone, for two, training', () => {
  assert.deepEqual(ids(SOLO).sort(), [...SITES, ...TRIALS, ...LEVELS].map(s => s.id).sort()); assert.deepEqual(ids(TOGETHER).sort(), MAPS.map(s => s.id).sort());
  const main = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8'), modes = main.match(/const MODES = \{([^}]*)\}/)[1].match(/\w+(?=:)/g); assert.ok(modes.length > 9);
  assert.deepEqual(ids(TRAINING).sort(), [...RANGES.map(s => s.id), ...modes.filter(m => m !== 'rooms')].sort()); for (const m of modes) assert.ok(MODE_NAME[m], m); for (const s of ARENAS) assert.ok(ids(TOGETHER).includes(s.id));
});
test('everything says what it is and for how many; the first screen names every building', () => {
  for (const e of all) { assert.ok(nameOf(e), e.id); assert.ok(e.text.length > 12 && !/\.$/.test(e.text), `${e.id}: ${e.text}`); assert.match(playersOf(e), /^(one player|two players|one or two players)$/); }
  for (const s of SITES) assert.ok(WAYS[0].text.includes(s.name)); assert.deepEqual(WAYS.map(w => w.id), ['solo', 'friend', 'training']);
});
test('every contest stands beside its map, and its rule counts only there', () => {
  const on = RULES.find(r => r.id === 'bout').on; for (const e of TOGETHER.flatMap(g => g.list)) { assert.equal(!!e.contest, !!siteOf(e.id).bout, e.id); assert.equal(on(e.id), !!e.contest); }
  assert.deepEqual(TOGETHER[0].list.map(e => [nameOf(e), e.contest]), [['The Marrow', 'Front line'], ['Vantry’s', 'Last lift'], ['The Ark', 'The drill']]);
});
test('the pause knows what is being played', () => {
  assert.equal(playing('rooms', 'marrow', { two: true, bout: true }).name, 'Front line, The Marrow'); assert.match(playing('rooms', 'marrow', { two: true }).text, /plain duel/); assert.match(playing('rooms', 'factory').text, /Nine areas/); assert.match(playing('rooms', 'factory', { two: true }).text, /No enemies/); assert.equal(playing('rooms', 'depot').name, 'Rooms');
  for (const e of TRAINING.flatMap(g => g.list)) assert.equal(playing(e.mode ? e.id : 'rooms', e.id).text, e.text); for (const s of [...SITES, ...TRIALS, ...LEVELS, ...RANGES]) assert.ok(playing('rooms', s.id).text);
});
