/* node --test tests/greyfield.test.mjs   the big test map (notes/big.md): can everything be reached and left, does the light know the open sky, is a run there one that ends */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Floors } from '../js/core/nav.js';
import { site, close, zoneAt } from '../js/core/site.js';
import { GREYFIELD as PLAN } from '../js/core/greyfield.js';
import { SITES, ARENAS, RANGES } from '../js/core/sites.js';
import { cellsOf, survey } from '../js/core/site-trace.js';
import { grid } from '../js/core/site-light.js';
import { setLevel } from '../js/core/world.js';

const at = p => `${p.x.toFixed(1)} ${(-p.z).toFixed(1)} ${(p.y || 0).toFixed(1)}`, inside = (l, x, y, z, r = 0) => l.solid.find(b => !b.thin && !b.step && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && y > b.y0 && y < b.y1);
const flood = (n, from) => { const seen = new Uint8Array(n.n), q = [from]; seen[from] = 1; for (let i = 0; i < q.length; i++) for (let s = 0; s < 4; s++) for (const k of [n.walk[q[i] * 4 + s], n.drop[q[i] * 4 + s]]) if (k >= 0 && !seen[k] && !n.blocked[k]) { seen[k] = 1; q.push(k); } return { seen, q }; };

test('every hiding place, thing and checkpoint can be reached and left', () => {
  const l = site(PLAN); l.gates.find(g => g.id === 'start').k = 1; close(l); setLevel(l); const n = new Floors(l), { seen, q } = flood(n, n.cell(PLAN.start.x, PLAN.start.z)), home = n.field(PLAN.start.x, PLAN.start.z, 0), bad = [];
  assert.deepEqual(q.filter(k => home[k] < 0).slice(0, 5).map(k => at({ x: n.X[k], y: n.Y[k], z: n.Z[k] })), []);
  const good = (what, p) => { const c = n.cell(p.x, p.z, p.y); if (!(c >= 0 && seen[c] && home[c] >= 0)) bad.push(`${what} ${at(p)}: no way`); else if (Math.hypot(n.X[c] - p.x, n.Z[c] - p.z) > .5 || Math.abs(n.Y[c] - p.y) > .3) bad.push(`${what} ${at(p)}: nobody stands here`); const b = inside(l, p.x, p.y + .5, p.z, .3); if (b) bad.push(`${what} ${at(p)}: in a ${b.kind}`); };
  for (const z of l.zones) { good('middle', z.at); for (const s of z.spots) { good(z.id, s); good(z.id, s.out); if (zoneAt(l.zones, s) !== z.id) bad.push(`${z.id} ${at(s)}: in ${zoneAt(l.zones, s)}`); } } for (const c of l.checkpoints) good('checkpoint', c); for (const [x, v, y] of PLAN.shelves) good('thing', { x, y, z: -v });
  assert.deepEqual(bad, []); setLevel(null);
});
test('the light covers the whole of it, and that of the smaller maps is what it was', () => {
  const c = cellsOf(PLAN), b = PLAN.bounds, s = survey(site(PLAN)); assert.ok(c.x <= b.x0 && c.z <= b.z0 && c.x + c.n[0] * c.size[0] >= b.x1 && c.z + c.n[2] * c.size[2] >= b.z1); assert.ok(s.cells.most <= 7, `${s.cells.most} lamps meet`);
  assert.ok(Math.abs(c.x / 1.1 - Math.round(c.x / 1.1)) < 1e-9 && Math.abs(c.z / 1.1 - Math.round(c.z / 1.1)) < 1e-9); for (const p of [...SITES, ...ARENAS, ...RANGES]) { assert.deepEqual(cellsOf(p).n, [42, 8, 52]); assert.deepEqual(grid(site(p)).n, [42, 12, 52]); }
});
