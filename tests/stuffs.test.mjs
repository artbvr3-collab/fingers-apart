/* The photographs of materials: all there, small enough to send to a friend, named with their source, and served. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SHEETS, STUFFS } from '../js/stuffs.js';
const at = f => new URL(`../${f}`, import.meta.url);
test('every sheet has its two pictures and a line about where it comes from', () => {
  const said = fs.readFileSync(at('stuffs/CREDITS.md'), 'utf8'); let all = 0;
  for (const { name } of SHEETS) { assert.ok(said.includes(`\`${name}\``), `${name} has no source`); for (const k of ['c', 'n']) { const b = fs.readFileSync(at(`stuffs/${name}.${k}.webp`)); assert.equal(b.toString('latin1', 8, 12), 'WEBP'); all += b.length; } }
  assert.ok(all < 6e6, `${all} bytes`); assert.match(fs.readFileSync(at('serve.py'), 'utf8'), /SERVED = .*"stuffs"/);
});
test('no material has two sheets, and the table of the shader has them all', () => {
  assert.equal(new Set(SHEETS.map(s => s.on)).size, SHEETS.length); const row = STUFFS.match(/int\[32\]\(([^)]*)\)/)[1].split(',').map(Number); for (const [i, s] of SHEETS.entries()) assert.equal(row[s.on], i);
});
test('the mountains on the horizon are there, with their source', () => { const b = fs.readFileSync(at('stuffs/alps_field.webp')); assert.ok(b.length < 1.5e6, `${b.length} bytes`); assert.ok(fs.readFileSync(at('stuffs/CREDITS.md'), 'utf8').includes('`alps_field`')); assert.match(fs.readFileSync(at('js/dress-ridge.js'), 'utf8'), /back: \['alps_field'/); });
