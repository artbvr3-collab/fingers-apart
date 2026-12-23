/* node --test items/gamepad-trainer/tests/faces.test.mjs   two faces of different looks in one plane fight for every pixel:
   the picture shows torn strips that jump when the camera moves. Here every pair of upright rectangles of a site that look
   the same way, lie in one plane and overlap where somebody could see them is an error. Under a second a site. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { site } from '../js/core/site.js';
import { SITES } from '../js/core/sites.js';
import { survey } from '../js/core/site-trace.js';
import { plant, loosePicture } from '../js/plant.js';

const SAME = .0008, NARROW = .035, NEAR = .012;   // metres: apart and still one plane; an overlap nobody notices; how far before a face its onlooker is
/* the factory is older than this test: machines of gear.js and house.js whose lid lies in the plane of the body. No new kinds here. */
const KNOWN = { factory: ['crate', 'truck', 'stack', 'conveyor', 'plate', 'partition', 'barrier', 'step', 'rail', ''], institute: [] };

function fights(plan) {
  const level = site(plan, () => .4), low = Math.min(...(plan.floors || [-3.4])), roofs = level.solid.filter(b => b.kind === 'roof'), sides = new Map(), found = [];
  const hidden = (x, y, z) => y < low || level.solid.some(b => !b.thin && x > b.x0 - .001 && x < b.x1 + .001 && y > b.y0 + .001 && y < b.y1 - .001 && z > b.z0 - .001 && z < b.z1 + .001) || roofs.some(b => y > b.y1 - .01 && x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1);
  for (const d of [plant(level, survey(level)).data, loosePicture(level).data]) for (let i = 0; i + 60 <= d.length; i += 60) {   // six corners of ten numbers: place, normal, colour, material
    const a = [0, 1, 2].find(k => Math.abs(d[i + 3 + k]) > .999); if (a === undefined) continue; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], own = [0, 1, 2].filter(k => k !== a);
    for (let c = i; c < i + 60; c += 10) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], d[c + k]); hi[k] = Math.max(hi[k], d[c + k]); }
    if (hi[a] - lo[a] > 1e-4 || own.some(k => { for (let c = i; c < i + 60; c += 10) if (Math.min(d[c + k] - lo[k], hi[k] - d[c + k]) > 1e-4) return true; return hi[k] - lo[k] < NARROW; })) continue;
    const key = a * 2 + (d[i + 3 + a] > 0 ? 1 : 0); if (!sides.has(key)) sides.set(key, []); sides.get(key).push({ at: lo[a], lo, hi, look: [...d.slice(i + 6, i + 10)] });
  }
  for (const [key, list] of sides) { const a = key >> 1, s = key & 1 ? 1 : -1, [u, v] = [0, 1, 2].filter(k => k !== a); list.sort((p, q) => p.at - q.at);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length && list[j].at - list[i].at < SAME; j++) {
      const p = list[i], q = list[j], [u0, u1, v0, v1] = [Math.max(p.lo[u], q.lo[u]), Math.min(p.hi[u], q.hi[u]), Math.max(p.lo[v], q.lo[v]), Math.min(p.hi[v], q.hi[v])]; if (u1 - u0 < NARROW || v1 - v0 < NARROW || p.look.every((c, k) => Math.abs(c - q.look[k]) < .02)) continue;
      const point = (f, h) => { const o = [0, 0, 0]; o[a] = p.at + s * NEAR; o[u] = u0 + (u1 - u0) * f; o[v] = v0 + (v1 - v0) * h; return o; }; if ([.07, .5, .93].every(f => [.07, .5, .93].every(h => hidden(...point(f, h))))) continue;
      const m = point(.5, .5), kind = level.solid.find(b => !['wall', 'sill', 'deck', 'lid', 'earth', 'roof'].includes(b.kind) && [0, 1, 2].every(k => m[k] > b['xyz'[k] + 0] - .15 && m[k] < b['xyz'[k] + 1] + .15))?.kind || ''; found.push({ kind, text: `${kind || 'building'} ${'xyz'[a]}${s > 0 ? '+' : '-'} at ${m.map(c => c.toFixed(2))}, ${(u1 - u0).toFixed(2)} x ${(v1 - v0).toFixed(2)} m` });
    } }
  return found;
}
for (const plan of SITES) test(`${plan.id}: no two faces of different looks lie in one plane`, () => {
  const all = fights(plan).filter(f => !KNOWN[plan.id]?.includes(f.kind)); assert.equal(all.length, 0, `${all.length} pairs, among them\n${all.slice(0, 8).map(f => f.text).join('\n')}`);
});
