/* A comment in the middle of a line of a shader switches off everything behind it without an error: each uniform that is declared must still be used once the comments are gone. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { NIGHT, AIR, LAST } from '../js/glsl-site.js';
import { SNOW, FLAKES } from '../js/glsl-snow.js';

for (const [name, text] of Object.entries({ LAST, SNOW, NIGHT, FLAKES: FLAKES.VERT })) test(`${name}: nothing it is given is lost behind a comment`, () => {
  const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''), names = [...code.matchAll(/uniform\s+(?:highp\s+)?\w+\s+([^;{]+);/g)].flatMap(m => m[1].split(',').map(q => q.trim().replace(/\[.*/, '')));
  const own = names.filter(n => !['uFP', 'uFC', 'uFN', 'uMove', 'uLive', 'uSpotM', 'uMoonK', 'uStill', 'uTaps', 'uIn'].includes(n));   // shared lists that not every pass needs whole
  assert.ok(own.length > 3); for (const n of own) assert.ok(code.match(new RegExp(`\\b${n}\\b`, 'g')).length > 1, `${n} is declared and never used`);
});
