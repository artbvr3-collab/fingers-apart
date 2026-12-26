/* node --test tests/level-texts.test.mjs   the sheets and hints of the second level for two: every sheet hangs on a wall where somebody can stand before it, every step has its three hints */
import test from 'node:test'; import assert from 'node:assert/strict';
import { site } from '../js/core/site.js'; import { RIDGE } from '../js/core/ridge.js'; import { PAPERS } from '../js/core/ridge-papers.js'; import { Floors } from '../js/core/nav.js'; import { setLevel } from '../js/core/world.js'; import { STAGES, stage, where } from '../js/core/ridge-hints.js'; import * as book from '../js/core/ridge-log.js';

const level = site(RIDGE), solid = level.solid.filter(b => !b.loose), holds = (x, y, z) => solid.find(b => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1);
test('every sheet hangs on a wall, and there is room and a floor before it', () => {
  assert.equal(PAPERS.length, book.PAPERS); const bad = []; PAPERS.forEach(({ at: [x, v, y, way] }, i) => { const s = Math.round(Math.sin(way * Math.PI / 180)), c = -Math.round(Math.cos(way * Math.PI / 180)), P = d => [x + s * d, -v + c * d], [bx, bz] = P(-.1), [fx, fz] = P(.6), [nx, nz] = P(.02);
    if (!holds(bx, y + 1.5, bz)) bad.push(`${i}: no wall behind it`); if (holds(nx, y + 1.5, nz)) bad.push(`${i}: in the wall`); for (const h of [.4, 1, 1.7]) if (holds(fx, y + h, fz)) bad.push(`${i}: ${holds(fx, y + h, fz).kind} before it`); if (!solid.some(b => Math.abs(b.y1 - y) < .02 && fx > b.x0 && fx < b.x1 && fz > b.z0 && fz < b.z1) && y !== Math.min(...RIDGE.floors)) bad.push(`${i}: no floor`); }); assert.deepEqual(bad, []);
});
test('a sheet says something, and not too much for one look', () => { const long = PAPERS.filter(({ title, text, by }) => !title || !by || text.join(' ').length >= 440).map(p => `${p.title} ${p.text.join(' ').length}`); assert.deepEqual(long, []); });
test('three hints for every step, and every step of the way has its own', () => {
  const bad = []; for (const [id, q] of Object.entries(STAGES)) { if (q.length !== 3) bad.push(id); q.forEach((t, i) => { if (t.length < 15 || t.length > 235) bad.push(`${id} ${i}: ${t.length}`); }); } assert.deepEqual(bad, []);
  const l = book.freshLog(1), seen = book.STEPS.map((_, i) => stage(book.at(i, l))); assert.deepEqual(seen, ['mirror', 'rise', 'bridge', 'port', 'cellar', 'cut', 'salt', 'door', 'plates', 'plates', 'core', 'out']); for (const s of seen) assert.ok(STAGES[s]); assert.deepEqual([1, 2, 3].map(boss => stage({ ...book.at(9, l), boss })), ['plates', 'carries', 'floor']); assert.equal(stage({ ...book.at(10, l), goal: 'open' }), 'take');
});
test('after a hint the arrow leads somewhere one can stand, for every step but the last fight', () => {
  setLevel(level); const nav = new Floors({ ...level, gates: [], shut: [], plan: RIDGE }); for (const id of Object.keys(STAGES)) for (const step of book.STEPS.keys()) { const w = where(id, book.at(step, book.freshLog())); if (['plates', 'carries', 'floor'].includes(id)) { assert.equal(w, null); continue; } const [x, v, y] = w.at; assert.ok(w.name && nav.cell(x, -v, y) >= 0, `${id}: ${w.name} at ${w.at}`); }
});
