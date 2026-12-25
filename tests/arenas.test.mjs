/* node --test tests/arenas.test.mjs   the three maps with a contest of their own (notes/bouts.md): fair, open everywhere, no place to get stuck, light that can be worked out. No Chrome. */
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { MARROW } from '../js/core/marrow.js'; import { VANTRY } from '../js/core/vantry.js'; import { ARK } from '../js/core/ark.js'; import { site, close, UP } from '../js/core/site.js'; import { Floors } from '../js/core/nav.js'; import { setLevel, clear, hits } from '../js/core/world.js'; import { surveying } from '../js/core/site-trace.js'; import { FEEL } from '../js/core/player.js';
const open = plan => { const l = site(plan); for (const g of l.gates) { g.open = true; g.k = 1; } close(l); setLevel(l); return l; }, r = v => Math.round(v * 1000) / 1000 + 0, say = p => `${p.x.toFixed(1)} ${(-p.z).toFixed(1)} ${p.y.toFixed(1)}`;
const lengthOf = plan => -plan.yard.z - 2.8, HALF = plan => ({ box: b => [-b.x1, -b.x0, -lengthOf(plan) - b.z1, -lengthOf(plan) - b.z0], at: p => [-p.x, p.y, -lengthOf(plan) - p.z] }), SIDE = () => ({ box: b => [-b.x1, -b.x0, b.z0, b.z1], at: p => [-p.x, p.y, p.z] });

for (const [plan, way, kind] of [[MARROW, HALF, 'turned half round'], [VANTRY, HALF, 'turned half round'], [ARK, SIDE, 'in the mirror']]) {
  test(`${plan.id}: it is the same ${kind}: everything solid, every lamp and every place to get up`, () => {
    const l = open(plan), { box, at } = way(plan), same = (list, a, b) => { const all = new Set(list.map(a)); return list.map(b).filter(k => !all.has(k)); };
    assert.deepEqual(same(l.solid, b => [b.x0, b.x1, b.z0, b.z1, b.y0, b.y1].map(r).concat(b.kind).join(), b => [...box(b), b.y0, b.y1].map(r).concat(b.kind).join()), []);
    for (const list of [l.lamps, l.checkpoints]) assert.deepEqual(same(list, p => [p.x, p.y, p.z].map(r).join(), p => at(p).map(r).join()), []); setLevel(null);
  });
  test(`${plan.id}: every floor belongs together; places to begin, to get up and to use can be reached and are free`, () => {
    const l = open(plan), n = new Floors(l), home = n.field(0, 2.8, 0), lost = []; let up = 0;
    const good = (what, p, near = .5) => { const k = n.cell(p.x, p.z, p.y); assert.ok(k >= 0 && home[k] >= 0, `${what} ${say(p)}: no way`); assert.ok(Math.hypot(n.X[k] - p.x, n.Z[k] - p.z) < near && Math.abs(n.Y[k] - p.y) < .3, `${what} ${say(p)}: nobody stands here`); }, free = (what, p) => assert.equal(hits(p.x, p.z, p.y, FEEL.tall, FEEL.radius).length, 0, `${what} ${say(p)}: something stands here`);
    for (const c of l.checkpoints) { good('checkpoint', c); free('checkpoint', c); } for (const z of l.zones) good(z.id, z.at);
    const { bout } = plan, spot = ([x, v, y]) => ({ x, y, z: -v }); for (const p of bout.parts || []) for (const who of ['host', 'guest']) { good(p.name, spot(p[who])); free(p.name, spot(p[who])); } for (const at of [bout.attack, bout.defend]) if (at) { good('post', spot(at)); free('post', spot(at)); }
    for (const at of [...bout.lifts || [], ...(bout.cells || []).map(c => c.at)]) { const p = spot(at), round = [...home.keys()].filter(k => home[k] >= 0 && Math.abs(n.Y[k] - p.y) < .3 && Math.hypot(n.X[k] - p.x, n.Z[k] - p.z) < 2.1); assert.ok(round.length >= 5, `${say(p)}: only ${round.length} places to use it from`); }
    for (let k = 0; k < n.n; k++) { const p = { x: n.X[k], y: n.Y[k], z: n.Z[k] }; if (p.x < plan.bounds.x0 + .9 || p.x > plan.bounds.x1 - .9 || p.z > -.4 || p.z < -lengthOf(plan) + .4) continue; if (l.ramps.some(q => p.x > q.x0 && p.x < q.x1 && p.z > q.z0 && p.z < q.z1)) continue; const floor = [0, UP].some(y => Math.abs(p.y - y) < .1); if (home[k] < 0 && (floor && !l.solid.some(b => b.kind === 'roof' && Math.abs(b.y0 - p.y) < .5 && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1) || p.y < 1)) lost.push(say(p)); if (home[k] >= 0 && Math.abs(p.y - UP) < .1) up++; }
    assert.deepEqual(lost.slice(0, 8), [], `${lost.length} places are cut off`); assert.ok(up > 40, `${up} places upstairs`); setLevel(null);
  });
  test(`${plan.id}: nobody looks from where one begins to where the other does`, () => {
    const l = open(plan); for (const g of l.gates) { const own = plan.bout.gates?.flat().includes(g.id); if (own) g.k = 0; } close(l); const eye = ([x, v, y], dx = 0, h = 1.6) => ({ x: x + dx, y: y + h, z: -v }), V = lengthOf(plan), pairs = [...plan.bout.kind === 'front' ? plan.bout.parts.map(p => [p.host, p.guest]) : [[[0, .5, 0], [0, V - .5, 0]]], ...plan.bout.attack ? [[plan.bout.attack, plan.bout.defend]] : []];
    for (const [a, b] of pairs) for (const h of [1, 1.6]) assert.ok(!clear(eye(a, 0, h), eye(b, 0, h)), `${a} ${b} at ${h}`); setLevel(null);
  });
  test(`${plan.id}: the light can be worked out: not too many lamps meet anywhere, none hangs in something`, () => { const l = site(plan), g = surveying(l); for (;;) if (g.next().done) break; for (const q of l.lamps) assert.ok(!l.solid.some(b => q.x > b.x0 && q.x < b.x1 && q.z > b.z0 && q.z < b.z1 && q.y > b.y0 && q.y < b.y1), `${q.x} ${-q.z} ${q.y}`); });
}
test('ark: both cells are as far from the one who attacks as from each other’s side, and the one who defends is not much nearer', () => {
  const l = open(ARK), n = new Floors(l), { bout } = ARK, way = (p, c) => { const f = n.field(p[0], -p[1], p[2]), q = n.cell(c[0], -c[1] + 1.6, 0); return f[q] * .55; }, [a, b] = bout.cells.map(c => [way(bout.attack, c.at), way(bout.defend, c.at)]); assert.ok(Math.abs(a[0] - b[0]) < 1.2 && Math.abs(a[1] - b[1]) < 1.2, `${a} ${b}`); assert.ok(a[1] < a[0] && a[0] - a[1] < 18, `${a}`); setLevel(null);
});
