/* A comment in the middle of a line of a shader switches off everything behind it without an error: each uniform that is declared must still be used once the comments are gone. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { NIGHT, AIR, LAST } from '../js/glsl-site.js';
import { SNOW, FLAKES } from '../js/glsl-snow.js';
import fs from 'node:fs';

for (const [name, text] of Object.entries({ LAST, SNOW, NIGHT, FLAKES: `${FLAKES.VERT}\n${FLAKES.FRAG}` })) test(`${name}: nothing it is given is lost behind a comment`, () => {
  const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''), names = [...code.matchAll(/uniform\s+(?:highp\s+)?\w+\s+([^;{]+);/g)].flatMap(m => m[1].split(',').map(q => q.trim().replace(/\[.*/, '')));
  const own = names.filter(n => !['uFP', 'uFC', 'uFN', 'uMove', 'uLive', 'uSpotM', 'uMoonK', 'uStill', 'uTaps', 'uIn'].includes(n));   // shared lists that not every pass needs whole
  assert.ok(own.length > 3); for (const n of own) assert.ok(code.match(new RegExp(`\\b${n}\\b`, 'g')).length > 1, `${n} is declared and never used`);
});

/* Direct3D, on which Chrome on Windows draws, cannot read a shadow map in a vertex shader: the program fails at its first draw and takes the whole picture with it. On the Mac nobody would notice */
test('no vertex shader reads a shadow map', async () => {
  const js = new URL('../js/', import.meta.url); let n = 0; for (const name of fs.readdirSync(js).filter(f => /^glsl.*\.js$/.test(f))) for (const [key, q] of Object.entries(await import(new URL(name, js)))) for (const [k, text] of typeof q === 'string' ? [[key, q]] : q && typeof q === 'object' ? Object.entries(q) : []) {
    if (typeof text !== 'string' || !/gl_Position\s*=/.test(text)) continue; n++; const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''), maps = [...code.matchAll(/uniform\s+(?:highp\s+)?sampler\w*Shadow\s+([^;]+);/g)].flatMap(m => m[1].split(',').map(v => v.trim()));
    for (const m of maps) assert.doesNotMatch(code, new RegExp(`texture\\w*\\(\\s*${m}\\b`), `${name} ${key}.${k} reads ${m}`);
  }
  assert.ok(n > 4, `${n} vertex shaders seen`);
});
