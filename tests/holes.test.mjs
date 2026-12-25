/* tools/holes.mjs finds a hole that was made on purpose, and nothing where there is none: the Freight Yard as plant.js draws it, without a page and without what moves */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare, Bvh, soup } from '../tools/rays.mjs';
import { accepts } from '../tools/holes.mjs';
import harmless from '../tools/levels/freight.mjs';
import { site } from '../js/core/site.js';
import { siteOf } from '../js/core/sites.js';
import { survey } from '../js/core/site-trace.js';
import { plant, loosePicture, dressOf } from '../js/plant.js';
const plan = siteOf('freight'), level = site(plan), P = plant(level, survey(level)), house = soup('house', P.data), rest = [soup('loose', loosePicture(level).data)], glass = [soup('glass', P.glass)], few = { coarse: 6, fine: .5, rays: 40 };   // so coarse that a long hole is several single rays
const look = still => compare({ level, plan, plain: dressOf(plan.id).plain, eyes: 12, limit: few, scene: { still: [still, ...rest], glass } }),
  walls = r => [...r.found, ...r.small].filter(f => f.type === 'gap' && f.kind === 'wall');
/* the same picture without the triangles that lie in this box */
const without = ([x0, v0, y0, x1, v1, y1]) => { const keep = []; for (let i = 0; i < house.m.length; i++) if (![0, 3, 6].every(k => { const [x, y, z] = house.p.subarray(i * 9 + k, i * 9 + k + 3); return x > x0 && x < x1 && y > y0 && y < y1 && -z > v0 && -z < v1; })) keep.push(i); const s = { name: 'house', p: new Float32Array(keep.length * 9), m: new Float32Array(keep.length), c: new Float32Array(keep.length * 3) }; keep.forEach((i, n) => { s.p.set(house.p.subarray(i * 9, i * 9 + 9), n * 9); s.m[n] = house.m[i]; s.c.set(house.c.subarray(i * 3, i * 3 + 3), n * 3); }); return [s, house.m.length - keep.length]; };

test('the tree finds the same triangle as going through all of them', () => {
  const p = house.p.subarray(0, 9 * 3000), tree = new Bvh(p); let hits = 0; for (let n = 0; n < 400; n++) {
    const a = n * 2.4, o = [p[n * 63 % p.length - n * 63 % p.length % 3] + 1, 1.5 + n % 5, p[(n * 63 - n * 63 % 3) % p.length + 2] + 1], d = [Math.cos(a) * .8, Math.sin(n) * .6, Math.sin(a) * .8], l = Math.hypot(...d); d.forEach((v, i) => { d[i] = v / l; }); let best = Infinity;
    for (let i = 0; i < p.length; i += 9) { const e = new Bvh(p.subarray(i, i + 9)).cast(...o, ...d, 100); if (e < best) best = e; } const t = tree.cast(...o, ...d, 100); assert.ok(best === t || Math.abs(best - t) < 1e-3, `${best} ${t}`); hits += t < 100;
  } assert.ok(hits > 40, `only ${hits} hits`);
});
test('no hole in the walls of the yard as it is, and one that is made is found where it is', async () => {
  const good = await look(house); assert.deepEqual(walls(good).map(f => f.at), []); const [bad, gone] = without([-50, .1, .6, -5, .3, 1.4]); assert.ok(gone > 0, 'nothing taken away'); const found = walls(await look(bad)); assert.ok(found.length > 3, `found ${found.length} times`);
  for (const f of found) { assert.ok(f.from.v > 0 && f.to.v < .4 && f.from.y > .55 && f.to.y < 1.35 && f.from.x > -50 && f.to.x < -5, JSON.stringify(f)); assert.ok(Number.isFinite(f.eye.yaw) && f.eye.v > .3, 'somebody has to see it'); }
});
test('what is accepted is accepted by place and size, and says why', () => {
  for (const h of harmless.harmless) assert.ok(h.type && h.why?.length > 10); const f = { type: 'gap', kind: 'wall', size: [1, 1, 0], from: { x: 0, v: 0, y: 0 }, to: { x: 1, v: 0, y: 1 } }; assert.equal(accepts(harmless.harmless, f), undefined); assert.ok(accepts([{ type: 'gap', in: [-1, -1, 2, 1] }], f)); assert.equal(accepts([{ type: 'gap', most: .5 }], f), undefined);
});
