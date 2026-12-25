/* node tools/shape.mjs PLAN-ID   the shape of a big level in numbers ("Its shape" in notes/plan-T-564.md), out of its plan, before anything is painted.
   shape(plan) gives them back, faults(numbers) says in words what is out of bounds. The block of the level in the plan (`…Works`) may hold
     way: [[x, v, y, 'up'], …], the main way as somebody walks it who knows it; 'up': something carries people to this point
     long: { through: [holes], areas: [[area, area]] }, lines of sight that are long on purpose: all that go through these openings, all between these areas */
import { site, close, zoneAt } from '../js/core/site.js';
import { Floors, CELL } from '../js/core/nav.js';
import { clear, setLevel } from '../js/core/world.js';
import { siteOf } from '../js/core/sites.js';

export const BOUNDS = { outline: .65, walk: [4500, 6500], open: .15, bare: 350, changes: 8, heights: 3, crossings: 3, line: 35, slit: 40 };   // slit: so many of the pairs of two areas may see each other over a longer line: that is a gap between two things, not a view (a place every 1.6 m asks)
const SQUARE = 1.1, EYE = 1.5, SAME = 12;   // metres: squares of the outline; eyes; two crossings are one when both ways are that near to it
/* the largest rectangle of ones in a grid, in cells */
function largest(rows) {
  let best = 0; const w = rows[0]?.length || 0, up = new Int32Array(w); for (const row of rows) { for (let i = 0; i < w; i++) up[i] = row[i] ? up[i] + 1 : 0; const stack = []; for (let i = 0; i <= w; i++) { const h = i < w ? up[i] : 0; let from = i; while (stack.length && stack.at(-1)[1] >= h) { const [a, b] = stack.pop(); best = Math.max(best, b * (i - a)); from = a; } stack.push([from, h]); } } return best;
}
export function shape(plan) {
  const l = site(plan); for (const g of l.gates) g.k = 1; close(l); setLevel(l); const n = new Floors(l), seen = new Uint8Array(n.n), q = [], put = k => { if (k >= 0 && !seen[k]) { seen[k] = 1; q.push(k); } }; put(n.cell(plan.start.x, plan.start.z)); for (const z of l.zones) put(n.cell(z.at.x, z.at.z, z.at.y));
  for (let i = 0; i < q.length; i++) for (let s = 0; s < 4; s++) { put(n.walk[q[i] * 4 + s]); put(n.drop[q[i] * 4 + s]); }
  const heights = [...new Set([...(plan.floors || [-3.4, 0, 3.4]), ...plan.decks.map(d => d[4] ?? 3.4)])], level = k => heights.find(y => Math.abs(n.Y[k] - y) < .06), ramp = k => l.ramps.some(r => n.X[k] > r.x0 && n.X[k] < r.x1 && n.Z[k] > r.z0 && n.Z[k] < r.z1 && n.Y[k] > r.y0 - .1 && n.Y[k] < r.y1 + .1), floor = q.filter(k => level(k) !== undefined || ramp(k)), zone = new Map(floor.map(k => [k, zoneAt(l.zones, { x: n.X[k], y: n.Y[k] + .05, z: n.Z[k] })]));
  /* the outline: squares with somewhere to stand in or right beside them */
  const squares = new Set(); for (const k of floor) for (const a of [-.7, 0, .7]) for (const b of [-.7, 0, .7]) squares.add(`${Math.floor((n.X[k] + a) / SQUARE)} ${Math.floor((n.Z[k] + b) / SQUARE)}`); const all = [...squares].map(s => s.split(' ').map(Number)), side = i => Math.max(...all.map(s => s[i])) - Math.min(...all.map(s => s[i])) + 1, outline = all.length / (side(0) * side(1));
  /* which areas touch */
  const touch = new Map(l.zones.map(z => [z.id, new Set()])), join = (a, b) => { if (a && b && a !== b) { touch.get(a).add(b); touch.get(b).add(a); } }; for (const k of floor) for (let s = 0; s < 4; s++) for (const m of [n.walk[k * 4 + s], n.drop[k * 4 + s]]) if (m >= 0) join(zone.get(k), zone.get(m)); for (const [a, b] of plan.links) join(a, b); for (const h of plan.holes) if (h[4] && h[5]) join(h[4], h[5]);
  const hub = l.zones.filter(z => touch.get(z.id).size >= l.zones.length - 1).map(z => z.id);
  /* open spaces: the floor of one area at one height, as far as one gets on it; `bare`: the largest rectangle in it on which nothing stands and nothing goes down */
  const walk = floor.length * CELL * CELL, done = new Set(), spaces = []; for (const k of floor) if (!done.has(k) && level(k) !== undefined) { const o = [k]; done.add(k); for (let i = 0; i < o.length; i++) for (let s = 0; s < 4; s++) { const m = n.walk[o[i] * 4 + s]; if (m >= 0 && seen[m] && !done.has(m) && level(m) === level(k) && zone.get(m) === zone.get(k)) { done.add(m); o.push(m); } } if (o.length * CELL * CELL < 40) continue;
    const I = o.map(m => Math.round((n.X[m] - n.x0) / CELL - .5)), J = o.map(m => Math.round((n.Z[m] - n.z0) / CELL - .5)), i0 = I.reduce((a, b) => Math.min(a, b)), j0 = J.reduce((a, b) => Math.min(a, b)), rows = Array.from({ length: J.reduce((a, b) => Math.max(a, b)) - j0 + 1 }, () => new Uint8Array(I.reduce((a, b) => Math.max(a, b)) - i0 + 1)); o.forEach((_, i) => { rows[J[i] - j0][I[i] - i0] = 1; }); spaces.push({ zone: zone.get(k), y: level(k), m2: o.length * CELL * CELL, bare: largest(rows) * CELL * CELL }); }
  spaces.sort((a, b) => b.m2 - a.m2);
  /* the main way */
  const block = Object.entries(plan).find(([k]) => k.endsWith('Works'))?.[1] || {}, points = block.way, path = []; let carried = 0;
  if (points) for (let i = 0; i + 1 < points.length; i++) { const [a, b] = [points[i], points[i + 1]], f = n.field(b[0], -b[1], b[2]); let c = n.cell(a[0], -a[1], a[2]); if (!path.length) path.push(c); if (f[c] < 0 || b[3]) { carried++; path.push(n.cell(b[0], -b[1], b[2])); continue; } while (f[c] > 0) { let next = -1; for (let s = 0; s < 4 && next < 0; s++) for (const m of [n.walk[c * 4 + s], n.drop[c * 4 + s]]) if (m >= 0 && f[m] === f[c] - 1) next = m; path.push(c = next); } }
  const floors = []; for (const k of path) { const y = level(k); if (y !== undefined && floors.at(-1) !== y) floors.push(y); }
  const crossings = []; for (let i = 0; i < path.length; i++) for (let j = i + 20; j < path.length; j++) { const a = path[i], b = path[j]; if (Math.abs(n.X[a] - n.X[b]) < .3 && Math.abs(n.Z[a] - n.Z[b]) < .3 && Math.abs(n.Y[a] - n.Y[b]) > 2.5 && !crossings.some(([p, r]) => Math.hypot(n.X[a] - n.X[path[p]], n.Z[a] - n.Z[path[p]]) < SAME * CELL && Math.abs(n.Y[a] - n.Y[path[p]]) < 1 && Math.abs(n.Y[b] - n.Y[path[r]]) < 1)) crossings.push([i, j]); }
  /* long lines, from eye to eye */
  const lookers = floor.filter(k => level(k) !== undefined && Math.round(n.X[k] / CELL - .5) % 4 === 0 && Math.round(n.Z[k] / CELL - .5) % 4 === 0), long = new Map(), spare = block.long || {}, slits = l.holes.filter(h => spare.through?.includes(h.id)).map(h => { const [axis, at] = h.wall.split(' '); return axis === 'v' ? { along: 'z', other: 'x', at: -at, a: h.a, b: h.b, y0: h.y0, y1: h.y1 } : { along: 'x', other: 'z', at: +at, a: -h.b, b: -h.a, y0: h.y0, y1: h.y1 }; }), inSlit = (o, p) => slits.some(h => { const k = (h.at - o[h.along]) / (p[h.along] - o[h.along]); if (!(k > 0 && k < 1)) return false; const u = o[h.other] + (p[h.other] - o[h.other]) * k, y = o.y + (p.y - o.y) * k; return u > h.a - .1 && u < h.b + .1 && y > h.y0 - .1 && y < h.y1 + .1; }); let far = 0, meant = 0;
  for (let i = 0; i < lookers.length; i++) for (let j = i + 1; j < lookers.length; j++) { const a = lookers[i], b = lookers[j], d = Math.hypot(n.X[a] - n.X[b], n.Z[a] - n.Z[b]); if (d <= BOUNDS.line) continue; far++; const from = { x: n.X[a], y: n.Y[a] + EYE, z: n.Z[a] }, to = { x: n.X[b], y: n.Y[b] + EYE, z: n.Z[b] }; if (!clear(from, to)) continue; if (inSlit(from, to) || spare.areas?.some(p => p.includes(zone.get(a)) && p.includes(zone.get(b)) && (p[0] === p[1]) === (zone.get(a) === zone.get(b)))) { meant++; continue; } const name = [zone.get(a), zone.get(b)].sort().join(' + '), o = long.get(name) || { n: 0, most: 0 }; o.n++; if (d > o.most) Object.assign(o, { most: d, a: [n.X[a], -n.Z[a], n.Y[a]].map(v => +v.toFixed(1)), b: [n.X[b], -n.Z[b], n.Y[b]].map(v => +v.toFixed(1)) }); long.set(name, o); }
  setLevel(null);
  return { id: plan.id, outline, hub, walk, spaces, changes: Math.max(0, floors.length - 1), heights: new Set(floors).size, floors, crossings: crossings.map(([i, j]) => [n.X[path[i]], -n.Z[path[i]], n.Y[path[i]], n.Y[path[j]]].map(v => +v.toFixed(1))), metres: path.length * CELL, carried, way: !!points,
    looks: { far, meant, lines: [...long].map(([areas, o]) => ({ areas, ...o })).sort((a, b) => b.n - a.n) } };
}
/* what is out of bounds, in words */
export function faults(s) {
  const B = BOUNDS, out = [], big = s.spaces[0]; if (s.outline > B.outline) out.push(`outline: ${(s.outline * 100).toFixed(0)} % of its rectangle`); if (s.hub.length) out.push(`hub: ${s.hub} touches all others`); if (s.walk < B.walk[0] || s.walk > B.walk[1]) out.push(`walk: ${s.walk.toFixed(0)} m²`);
  if (big.m2 > B.open * s.walk) out.push(`open: ${big.zone} is ${(big.m2 / s.walk * 100).toFixed(0)} % of everything`); for (const q of s.spaces) if (q.bare > B.bare) out.push(`bare: nothing divides ${q.bare.toFixed(0)} m² of ${q.zone}`);
  if (s.way) { if (s.changes < B.changes) out.push(`way: only ${s.changes} changes of floor`); if (s.heights < B.heights) out.push(`way: only ${s.heights} heights`); if (s.crossings.length < B.crossings) out.push(`way: crosses itself ${s.crossings.length} times`); }
  for (const q of s.looks.lines) if (q.n > B.slit) out.push(`line: ${q.most.toFixed(0)} m, ${q.areas}, ${q.n} pairs`); return out;
}
if (process.argv[1]?.endsWith('shape.mjs')) {
  const plan = siteOf(process.argv[2]); if (!plan) { console.log('node tools/shape.mjs PLAN-ID'); process.exit(1); } const s = shape(plan), big = s.spaces[0], line = (a, b) => console.log(a.padEnd(26), b);
  line('outline', `${(s.outline * 100).toFixed(1)} % of its rectangle`); line('touches all others', s.hub.join() || 'nobody'); line('to walk on', `${s.walk.toFixed(0)} m²`); line('largest open space', `${big.zone} at ${big.y}: ${big.m2.toFixed(0)} m², ${(big.m2 / s.walk * 100).toFixed(1)} %; its largest bare rectangle ${big.bare.toFixed(0)} m²`);
  for (const q of s.spaces.slice(1, 8)) line('', `${q.zone} at ${q.y}: ${q.m2.toFixed(0)} m², bare ${q.bare.toFixed(0)}`); if (s.way) { line('main way', `${s.metres.toFixed(0)} m, carried ${s.carried} times`); line('changes of floor', `${s.changes}: ${s.floors.join(' ')}`); line('crosses itself', `${s.crossings.length}: ${s.crossings.map(c => c.join(' ')).join(' | ')}`); }
  line('lines beyond 35 m', `${s.looks.lines.reduce((a, q) => a + q.n, 0)} of ${s.looks.far} pairs; ${s.looks.meant} more on purpose`); for (const q of s.looks.lines) line('', `${q.areas}: ${q.n} pairs, up to ${q.most.toFixed(0)} m, ${q.a} to ${q.b}`); const f = faults(s); console.log(f.length ? `\nout of bounds:\n  ${f.join('\n  ')}` : '\nall within bounds');
}
