/* node --test tests/crossdock.test.mjs   the map for one against one: fair, open everywhere, no place to get stuck. */
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { CROSSDOCK as PLAN, V } from '../js/core/crossdock.js'; import { site, close } from '../js/core/site.js'; import { Floors } from '../js/core/nav.js'; import { setLevel, clear } from '../js/core/world.js'; import { surveying } from '../js/core/site-trace.js';
const open = () => { const l = site(PLAN); for (const g of l.gates) { g.open = true; g.k = 1; } close(l); setLevel(l); return l; }, r = v => Math.round(v * 1000) / 1000 + 0;

test('both ends are the same: everything solid and every lamp has its twin', () => {
  const l = open(), key = (b, t) => (t ? [-b.x1, -b.x0, -V - b.z1, -V - b.z0] : [b.x0, b.x1, b.z0, b.z1]).map(r).concat(r(b.y0), r(b.y1), b.kind).join(), all = l.solid.map(b => key(b)).sort(), turned = l.solid.map(b => key(b, true)).sort();
  assert.deepEqual(turned.filter(k => !all.includes(k)), []); const at = (p, t) => (t ? [-p.x, p.y, -V - p.z] : [p.x, p.y, p.z]).map(r).join(); for (const list of [l.lamps, l.checkpoints]) assert.deepEqual(list.map(p => at(p, true)).sort(), list.map(p => at(p)).sort()); setLevel(null);
});
test('from everywhere one gets everywhere, the bridge too', () => {
  const l = open(), n = new Floors(l), home = n.field(0, 2.8, 0); let up = 0, cut = 0; for (const c of l.checkpoints) { const k = n.cell(c.x, c.z, c.y); assert.ok(k >= 0 && home[k] > 0, JSON.stringify(c)); assert.ok(Math.hypot(n.X[k] - c.x, n.Z[k] - c.z) < .5); }
  for (let k = 0; k < n.n; k++) if (Math.abs(n.X[k]) < 10.6 && n.Z[k] < -.4 && n.Z[k] > -V + .4) { if (home[k] < 0) { if (n.Y[k] < 1 || Math.abs(n.Y[k] - 3.4) < .1) cut++; } else if (Math.abs(n.Y[k] - 3.4) < .1) up++; } assert.ok(up > 60, `${up} places on the bridge`); assert.equal(cut, 0); setLevel(null);
});
test('nobody is seen from cabin to cabin, nor getting up in the far corner', () => {
  open(); const eye = (x, v, y = 1.6) => ({ x, y, z: -v }); for (let a = -1; a <= 1; a += .25) for (let b = -1; b <= 1; b += .25) assert.ok(!clear(eye(a, .5), eye(b, V - .5)), `${a} ${b}`); setLevel(null);
});
test('the light can be worked out: not too many lamps meet anywhere', () => { const g = surveying(site(PLAN)); for (;;) if (g.next().done) break; });
