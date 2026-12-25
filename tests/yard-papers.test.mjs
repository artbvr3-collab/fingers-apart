/* node --test tests/yard-papers.test.mjs   the sheets of paper of the Freight Yard: each hangs on a wall, where somebody can stand before it; found once, for both */
import test from 'node:test'; import assert from 'node:assert/strict';
import { site } from '../js/core/site.js'; import { FREIGHT } from '../js/core/freight.js'; import { PAPERS, LAST } from '../js/core/yard-papers.js'; import { freshLog, apply, at, cleanLog, cleanOp } from '../js/core/yard-log.js';

const level = site(FREIGHT), solid = level.solid.filter(b => !b.loose), holds = (x, y, z) => solid.find(b => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1);
test('every sheet hangs on a wall, and there is room and a floor before it', () => {
  PAPERS.forEach(({ at: q, title }) => { if (!q) return; const [x, v, y, way] = q, s = Math.sin(way * Math.PI / 180), c = -Math.cos(way * Math.PI / 180), P = d => [x + s * d, -v + c * d]; const [bx, bz] = P(-.1), [fx, fz] = P(.6);
    assert.ok(holds(bx, y + 1.5, bz), `${title}: no wall behind it`); assert.ok(!holds(...[P(.02)].map(([a, b]) => [a, y + 1.5, b])[0]), `${title}: in the wall`); for (const h of [.4, 1, 1.7]) assert.ok(!holds(fx, y + h, fz), `${title}: ${holds(fx, y + h, fz)?.kind} stands before it`); assert.ok(solid.some(b => Math.abs(b.y1 - y) < .02 && fx > b.x0 && fx < b.x1 && fz > b.z0 && fz < b.z1) || y === Math.min(...FREIGHT.floors), `${title}: no floor`); });
});
test('a sheet is found once, kept over a step, and what comes from the other machine is checked', () => {
  let l = apply(freshLog(3), { do: 'paper', id: 4 }); assert.deepEqual(l.papers, [4]); assert.equal(apply(l, { do: 'paper', id: 4 }), null); assert.deepEqual(at(5, l).papers, [4]); assert.deepEqual(cleanLog(JSON.parse(JSON.stringify(l))).papers, [4]);
  assert.equal(cleanLog({ ...l, papers: [LAST + 1] }), null); assert.equal(cleanOp({ do: 'paper', id: LAST + 1 }), null); assert.deepEqual(cleanOp({ do: 'paper', id: 2 }), { do: 'paper', id: 2 });
});
test('every sheet says something, and not too much for one look', () => { for (const { title, text, by } of PAPERS) { assert.ok(title && by && text.length); assert.ok(text.join(' ').length < 420, title); } });
