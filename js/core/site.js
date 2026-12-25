/* A site: one connected building on several floors, put together from tables (factory.js, institute.js).
   Plans are drawn in x (west is negative) and v, metres from the south wall inwards (z = −v). Everything solid is an
   axis-aligned box { x0, x1, y0, y1, z0, z1, kind }, floors and roofs too; world.js explains `thin`, `step`, ramps and gates.
   Floors lie UP apart, from BASE upwards. The main walls stand on multiples of 1.1 m, so that the points of the bounced light
   (site-light.js) fall on both sides of them and never inside.
   Rules for every plan, all tested in tests/site.test.mjs: every hiding place, thing and checkpoint can be reached and left;
   every area keeps at least WAYS open ways in; 1.25 m between things, 1.2 m high cover, 1.45 m openings to crouch under.
   What a plan holds:
     zones: the areas, { id, name, rect: [x0, v0, x1, v1, y0, y1], at: where the pointer leads, y: its floor, tint: the painted foot of the
       walls, crowd: how likely one more enemy is, few: never fewer than that, doors: where somebody may come from, if there is no hole in a wall,
       spots: hiding places, [x, v] or [x, v, x2, v2] with the place to look out from, or [x, v, 'low'] behind low cover; the level is `y` or the last number }
     holes: in the walls, [name, wall, from, to, area, area, options]; wall: 'v 12.1' runs along x, 'x -11' runs along v; y: the floor it
       stands on; kind: door (default), under (crouch), window (over a sill), or pane, glass from y0 to y1; the last two without a gate
     links: ways without a wall; optional: gates, `shut` of them are closed at the start and open when one of their areas is clear
     walls: [line, from, to, bottom, top]; roofs: [x0, v0, x1, v1, y]; ground, dug: the ground and what is dug out of it, open: where that has no lid
     decks: floors above, [x0, v0, x1, v1, y (UP)]; gaps: holes in them; stairs: [across0, across1, axis, foot, direction it climbs, y at the foot]
     rails, panes: [x0, v0, x1, v1, y, (height)]; things: machines and cover, [kind, x0, v0, x1, v1, height, y of its floor]; loose: cover that is there in half of the runs
     pack: a big level with a backpack and finite ammunition (modes/field.js); chests: crates to open there, [x, v, y, the side they open to: n, s, e, w];
     air: [x0, v0, x1, v1] where places without a roof are lit too; without it only what is indoors gets light
     shelves: things to find lie here; checkpoints: after a knockdown, the nearest nobody can see; start, yard: where a run begins and ends
     floors: the heights of all floors, [BASE, 0, UP] if left out; sky: holes in the roof, bars: how far apart and how many fields the bars across them make; snowfall: where flakes fall in
     ledge: the height of roofs that are floors: hands hold on to a wall that ends there
     layered: floors lie over and under each other nearly everywhere: whoever steps off a crate looks for the floor beside it more carefully
       (the factory does without, its ways are tuned as they are)
     loud: areas that are never quiet; crew: who comes in through the exit at the end: into which area, where they stand (x), where they look
     dark: black between the lamps; only tests ask for it: they allow less light and want places where nobody is noticed without the highlight and the flashlight
     drop: whoever is lower than this in a game against each other has gone overboard and lost (the ship)
     bout: the contest of a map for two (modes/bout.js): { kind, text, … }
     roam: { from, rooms }: the enemies of this area are one team that also walks through these rooms, falls back into them and comes from there (roam.js) */
import { Index } from './world.js';
import { CAMERA, SIZE } from './rooms.js';
import { hang } from './site-light.js';

export const UP = 3.4, BASE = -3.4, SLAB = .25, WAYS = 3, RAIL = 1.1;
const CHEST = [1.1, .6, .62];                                    // a crate to open: long, deep, high
const T = SIZE.wall / 2, RUN = .6, TREAD = .3;   // half a wall; slope of the stairs; depth of a step

const box = (kind, x0, v0, x1, v1, y0, y1, more) => ({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: -Math.max(v0, v1), z1: -Math.min(v0, v1), y0, y1, kind, ...more });
/* rectangles without a rectangle */
const minus = (list, [a, b, c, d]) => list.flatMap(([x0, v0, x1, v1]) => { if (a >= x1 || c <= x0 || b >= v1 || d <= v0) return [[x0, v0, x1, v1]]; const l = Math.max(x0, a), r = Math.min(x1, c); return [[x0, v0, l, v1], [r, v0, x1, v1], [l, v0, r, b], [l, d, r, v1]].filter(q => q[2] - q[0] > .001 && q[3] - q[1] > .001); });
const tall = { door: [0, SIZE.doorHigh], under: [0, SIZE.under], window: [SIZE.low, SIZE.windowHigh] };
/* is there nothing but the sky over this point? Null for a plan that is all indoors */
const outside = ({ air, roofs, decks }) => air ? (x, y, z) => x > air[0] && x < air[2] && -z > air[1] && -z < air[3] && ![...roofs, ...decks.filter(d => d[4] > UP)].some(([a, b, c, d, top]) => top >= y && x > a - T && x < c + T && -z > b - T && -z < d + T) : null;
const openings = plan => plan.holes.map(([id, wall, a, b, from, to, o = {}]) => { const kind = o.kind || 'door', y = o.y || 0, [y0, y1] = o.tall || tall[kind]; return { id, wall, a, b, from, to, kind, y, y0: y + y0, y1: y + y1, gate: !!o.gate || plan.optional.includes(id) }; });

function walls(solid, list, holes) {
  for (const [line, from, to, bottom, top] of list) {
    const [axis, at] = line.split(' '), c = +at, put = (a, b, y0, y1, kind = 'wall') => { if (b - a > .001 && y1 - y0 > .001) solid.push(axis === 'v' ? box(kind, a, c - T, b, c + T, y0, y1) : box(kind, c - T, a, c + T, b, y0, y1)); };
    const here = holes.filter(h => h.wall === line && h.a >= from && h.b <= to && h.y0 < top), cuts = [...new Set([from - T, to + T, ...here.flatMap(h => [h.a, h.b])])].sort((p, q) => p - q);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i], b = cuts[i + 1]; let y = bottom;
      for (const h of here.filter(q => q.a <= a && q.b >= b && q.y1 > y).sort((p, q) => p.y0 - q.y0)) { put(a, b, y, h.y0, h.kind === 'window' && h.y0 - y < 1.3 ? 'sill' : 'wall'); if (h.kind === 'under') { put(a, b, h.y1, h.y + SIZE.doorHigh, 'under'); y = h.y + SIZE.doorHigh; } else y = h.y1; if (h.kind === 'pane') glass(solid, axis, c, a, b, h.y0, h.y1); }
      put(a, b, y, top);
    }
  }
}
/* glass: thin, so it stops bodies and nothing else. Looks, bullets, light and the camera go through, and it is always clear enough to see that */
const glass = (solid, axis, c, a, b, y0, y1) => solid.push(axis === 'v' ? box('glass', a, c - .03, b, c + .03, y0, y1, { thin: true }) : box('glass', c - .03, a, c + .03, b, y0, y1, { thin: true }));
/* steps are boxes down to the floor; the ramp carries the feet from half a step before the first one; a railing on both sides */
function stairs(solid, ramps, list) {
  for (const [a, b, axis, foot, dir, y] of list) {
    const n = Math.round(UP / RUN / TREAD), t = UP / RUN / n, rise = UP / n, along = axis === 'x' ? 'x' : 'z', sign = axis === 'x' ? dir : -dir, start = axis === 'x' ? foot : -foot, put = (kind, p, q, l, r, y0, y1, more) => { const m = [start + sign * p, start + sign * q].sort((u, w) => u - w); solid.push(axis === 'x' ? { x0: m[0], x1: m[1], z0: -r, z1: -l, y0, y1, kind, ...more } : { x0: l, x1: r, z0: m[0], z1: m[1], y0, y1, kind, ...more }); };
    for (let i = 0; i < n; i++) put('step', i * t, (i + 1) * t, a, b, y, y + (i + 1) * rise, { step: true });
    for (const [l, r] of [[a - .04, a + .04], [b - .04, b + .04]]) for (let i = 0; i < 6; i++) put('banister', i * UP / RUN / 6, (i + 1) * UP / RUN / 6, l, r, y, y + (i + 1) * UP / 6 + 1, { thin: true, slope: { along, a: start, b: start + sign * UP / RUN, y0: y, y1: y + UP } });
    const s0 = start - sign * t / 2, s1 = start + sign * (n * t - t / 2), e = [s0, s1 + sign * (t / 2 + .1)].sort((u, w) => u - w); ramps.push(axis === 'x' ? { along, x0: e[0], x1: e[1], z0: -b, z1: -a, a: s0, b: s1, y0: y, y1: y + UP, n } : { along, x0: a, x1: b, z0: e[0], z1: e[1], a: s0, b: s1, y0: y, y1: y + UP, n });
  }
}
const thing = ([kind, x0, v0, x1, v1, h, y = 0]) => kind === 'pipes' ? box(kind, x0, v0, x1, v1, y + SIZE.under, y + h) : kind === 'scanner' ? box(kind, x0, v0, x1, v1, SIZE.under, h) : box(kind, x0, v0, x1, v1, y, y + h);
const spotOf = (zone, q) => { const s = [...q], low = s.includes('low'), n = s.filter(v => v !== 'low'), y = n.length % 2 ? n.pop() : zone.y || 0, p = { x: n[0], y, z: -n[1] }; return { ...p, low, zone: zone.id, out: n.length > 2 ? { x: n[2], y, z: -n[3] } : p, done: false }; };

/* the id of the area a point lies in */
export function zoneAt(zones, p) { const v = -p.z; return zones.find(({ rect: [a, b, c, d, e, f] }) => p.x >= a && p.x < c && v >= b && v < d && p.y >= e && p.y < f)?.id; }

/* What changes from run to run comes from `rand`; without it the whole building stands open and has all its loose cover. */
export function site(plan, rand = null) {
  const solid = [], ramps = [], holes = openings(plan); walls(solid, plan.walls, holes); for (const [a, b, c, d, y] of plan.roofs) solid.push(box('roof', a - T, b - T, c + T, d + T, y, y + .3));
  let earth = plan.ground; for (const d of plan.dug) earth = minus(earth, d); for (const r of earth) solid.push(box('earth', ...r, BASE - .3, 0)); let lids = [], dug = []; for (const d of plan.dug) { let own = [d]; for (const p of dug) own = minus(own, p); dug.push(...own); let part = [d]; for (const o of plan.open) part = minus(part, o); for (const p of lids) part = minus(part, p); lids.push(...part); } for (const r of lids) solid.push(box('lid', ...r, -SLAB, 0));
  for (const [a, b, c, d, y = UP] of plan.decks) for (const r of plan.gaps.filter(g => (g[4] ?? UP) === y).reduce(minus, [[a, b, c, d]])) solid.push(box('deck', ...r, y - SLAB, y)); stairs(solid, ramps, plan.stairs);
  for (const [a, b, c, d, y] of plan.rails) solid.push(box('rail', a === c ? a - .04 : a, b === d ? b - .04 : b, a === c ? a + .04 : c, b === d ? b + .04 : d, y, y + RAIL, { thin: true }));
  for (const [a, b, c, d, y, h = 3] of plan.panes || []) glass(solid, a === c ? 'x' : 'v', a === c ? a : b, a === c ? b : a, a === c ? d : c, y, y + h);
  const chests = (plan.chests || []).map(([x, v, y, way]) => { const [w, d] = way === 'n' || way === 's' ? CHEST : [CHEST[1], CHEST[0]], b = box('chest', x - w / 2, v - d / 2, x + w / 2, v + d / 2, y, y + CHEST[2]); solid.push(b); return { x, y, z: -v, way, box: b, holds: [], open: false, k: 0 }; });
  for (const t of plan.things) solid.push(thing(t)); for (const t of plan.loose) if (!rand || rand() < .5) solid.push({ ...thing(t), loose: true });

  /* gates: a shutter in the hole, `k` 1 is open */
  const gates = holes.filter(h => h.gate).map(h => { const [axis, at] = h.wall.split(' '), c = +at; return { ...h, axis, open: true, k: 1, x: axis === 'v' ? (h.a + h.b) / 2 : c, z: axis === 'v' ? -c : -(h.a + h.b) / 2, box: axis === 'v' ? box('gate', h.a, c - .06, h.b, c + .06, h.y0, h.y1) : box('gate', c - .06, h.a, c + .06, h.b, h.y0, h.y1) }; }), gate = id => gates.find(g => g.id === id);
  for (const id of ['start', 'exit']) Object.assign(gate(id), { open: false, k: 0 });
  /* things that stand here or there, like the containers of a crane: a box each, there or not (k 0 is there), with the rest of the gates */
  for (const { id, kind, at: [x0, v0, x1, v1, y0, y1] } of plan.moving || []) gates.push({ id, moving: true, axis: 'v', open: true, k: 1, x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, box: box(kind, x0, v0, x1, v1, y0, y1) });
  const ways = {}; for (const [a, b] of [...holes.filter(h => h.from).map(h => [h.from, h.to]), ...plan.links]) for (const z of [a, b]) ways[z] = (ways[z] || 0) + 1;
  if (rand) { const pool = [...plan.optional]; for (let n = 0; n < plan.shut && pool.length;) { const g = gate(pool.splice(Math.floor(rand() * pool.length), 1)[0]); if (ways[g.from] <= WAYS || ways[g.to] <= WAYS) continue; ways[g.from]--; ways[g.to]--; g.open = false; g.k = 0; n++; } }

  if (plan.ledge) for (const b of solid) if (b.kind === 'wall' && Math.abs(b.y1 - plan.ledge) < .01) b.ledge = true;

  const zones = plan.zones.map(z => ({ ...z, y: z.y || 0, at: { x: z.at[0], y: z.y || 0, z: -z.at[1] }, spots: z.spots.map(s => spotOf(z, s)), doors: holes.filter(h => h.from === z.id || h.to === z.id).map(h => { const [axis, at] = h.wall.split(' '); return axis === 'v' ? { x: (h.a + h.b) / 2, y: h.y, z: -at } : { x: +at, y: h.y, z: -(h.a + h.b) / 2 }; }).concat((z.doors || []).map(([x, v]) => ({ x, y: z.y, z: -v }))), clear: false }));
  const { bounds } = plan, level = { place: plan.id, plan, base: BASE, bounds, solid, ramps, index: new Index(solid, bounds), shut: [], gates, holes, zones, loot: [], chests, camera: { ...CAMERA, rise: true }, lamps: hang(plan.lamps), high: plan.high, dug, sky: outside(plan), checkpoints: plan.checkpoints.map(([x, v, y]) => ({ x, y, z: -v })) };
  close(level); return level;
}
/* takes the gates as they stand now */
export const close = level => { level.shut = level.gates.filter(g => g.k < .6).map(g => g.box); };
