/* Over something low without losing speed: one hand on top, the legs swing past it. And up onto something: with a hand on it if it is low,
   with both hands at its edge, a pull and a knee if it is taller. ahead() looks whether there is something to vault and room behind it, onto()
   whether one can get up there and stand, wayOf() is the way of the body, bodyOf() the posture that figure.js draws and versus.js aims at. All numbers of the feel
   are in FEEL (player.js). Nothing here changes anything, and without areas (the pool, the older buildings) there is nothing to vault or climb.
   A move: { dir: x, z, from, to: places of the feet, way: metres, time: seconds, pace, out: m/s before and after it, rush, high: metres from
   the feet to the top, e: the hand that is planted, 1 right, -1 left, hand: where in the world, near, far: metres the thing begins before
   that and ends behind it, fall: the share of the time from which it goes down, drops: the floor behind is lower than the move goes }
   Over a rail the way is the same: high is the rail where she crosses it, tilt: metres it climbs for every metre to her right (a stair).
   base, aside, drift: she comes in at an angle, or has to line up: the way begins at `from`, `aside` beside the straight one from `base`, with the speed
   `drift` along the face (metres in the time that takes), and has bent into the straight one at the share `turn`.
   The same way up: { climb: true, dir: straight at the face, from, to, wall: metres to where the body stands before it, way, time, pace, high, e,
   hand: the middle of the edge, near: metres from there to each hand, sideways, far: metres from the edge to where she stands in the end }
   Caught in the air (caught()) there are two more: air: m/s she went up or down when her hands got there, begin: the share of the time at which she comes in,
   because she need not jump to the edge any more
   A pull-up at a rail and over it: the same with over: true and rise: metres from the edge she holds up to the rail, 0 if she holds the rail itself; it ends on the floor behind */
import { FEEL } from './player.js';
import { hits, support, zones } from './world.js';
import { zoneAt } from './site.js';
import { clamp, lerp, smooth } from './util.js';
import { clipAt } from './clip.js';
import { CLIPS } from './climbs.js';

const GRAIN = .02, SKIN = .005, STAND = 1.7, SPARE = .1;   // metres: between two looks ahead; a wall one touches is not in the way; how much of the body has to pass; the thing goes on so far beside the way
const PLANT = [.26, .18, .1], IN = .1, UNDER = .35, DROP = .4;   // metres: from the middle to the hand, the first that finds a place; from an edge to the hand; the floor behind is so far below the top; falling begins so far down
export const PALM = .25;   // the share of the time at which the hand lands
const UP = .32, MID = .42, PAST = .74, FALL = .42, LATEST = .72, CREST = .015;   // shares of the time: the feet are as high as they get; the weight is on the hand; the hips are past the far edge, if there is room to land; going down begins at the earliest, at the latest; metres: the way is a flat arch up there
const HIPS = .93, OVER = .12, REACH = .32;   // metres from the feet to the hips; they stay so far over the top; the shoulders are ahead of the feet
const NEVER = new Set(['glass', 'step', 'gate']), BARE = new Set(['wall', 'sill', 'under', 'roof', 'rail', 'banister']);   // BARE: nobody stands on these
const GRIP = [.22, .13], SIDE = [.36, .26, .18], EDGE = .45, LEDGE = .6, HANG = 1.8, PULL = .3;   // metres: from the middle to each hand at an edge, to the one hand on something low; from the edge to where she stands, at most; a top is at least so deep; from the feet to hands that hold an edge; the feet are so far below the top when the body moves in
/* shares of the time, for something low, something tall, a tall rail: she stands before it (and has jumped to the edge: the pull begins at once), the feet are up; the body moves in, when they are only NEARLY up */
const LOW = { at: .20, up: .70, in: .46 }, TALL = { at: .18, up: .78, in: .58 }, OVER_IT = { at: .18, up: .62, in: .45 }, NEARLY = .24, CREEP = .03;
const partsOf = m => m.over ? OVER_IT : m.high > FEEL.vaultTo ? TALL : LOW;
const LAND = .3, BEHIND = 1.3, BEND = .6;   // metres: the landing behind a rail may be so much farther than right behind it; behind a tall one she falls from so far under its top, if the floor is lower; the share of the time in which a way over bends
const COMES = .12, BENDS = .16, SPENT = .25;   // caught in the air: the share of the time that is left out, crouching and the jump to the edge; the share in which her speed along the face runs out; metres under a top from which a jump gets her onto it without hands
const whole = t => Math.round(t * 240) / 240;   // seconds, in whole steps of the game: the last one is as long as the others
const climbs = (full, high, air) => whole(FEEL.climbTime + FEEL.climbMore * full + (air !== null && high > FEEL.vaultTo ? FEEL.climbCaught : 0));   // seconds for metres up; high: up to her hands
const isRail = b => b.thin && (b.kind === 'rail' || b.kind === 'banister');

/* over a box along a line, metres from o: [in, out, the axis its near face looks along], null beside it */
function across(b, o, dir) {
  let a = -Infinity, z = Infinity, on = ''; for (const c of ['x', 'z']) { const lo = b[c + '0'] - o[c], hi = b[c + '1'] - o[c]; if (Math.abs(dir[c]) < 1e-9) { if (lo > 0 || hi < 0) return null; continue; } const p = Math.min(lo / dir[c], hi / dir[c]), q = Math.max(lo / dir[c], hi / dir[c]); if (p > a) { a = p; on = c; } z = Math.min(z, q); } return a < z ? [a, z, on] : null;
}
/* the top of a box at a point: the rail of a stair is a slope there */
const topAt = (b, q) => { const s = b.slope; return s ? s.y0 + (s.y1 - s.y0) * (q[s.along] - s.a) / (s.b - s.a) + 1.03 : b.y1; };
/* the axis somebody going along dir looks along most, as a direction */
const square = dir => Math.abs(dir.x) > Math.abs(dir.z) ? { x: Math.sign(dir.x), z: 0 } : { x: 0, z: Math.sign(dir.z) };
/* places from p along d, w metres to the right of that */
const from = (p, d) => (s, w = 0) => ({ x: p.x + d.x * s - d.z * w, z: p.z + d.z * s + d.x * w });

/* The move over what stands before somebody with the feet at p who goes along dir (of length 1) with `speed`; e: the hand that is free; still: she
   stands and only looks there, then it has to be a rail with a floor behind it that is not far down; v: how she really moves. Null: a plain jump.
   First straight on; where that ends in the thing or in something behind it, square to its face */
export function ahead(p, dir, speed, e = -1, still = false, v = { x: dir.x * speed, z: dir.z * speed }) {
  const n = square(dir); if (!zones() || dir.x * n.x + dir.z * n.z < FEEL.vaultTurn) return null;
  const low = (q, way) => rail(q, n, speed, e, still, way) || !still && over(q, n, speed, e, way), tall = (q, way) => pull(q, n, speed, e, still, way); let m = rail(p, dir, speed, e, still) || !still && over(p, dir, speed, e) || bent(low, p, n, v, BEND) || bent(tall, p, n, v, OVER_IT.at);
  if (!m && nextTo(p, n, speed)) for (const w of LINE) if ((m = bent((q, way) => rail(q, n, speed, e, still, way), p, n, v, BEND, w) || bent(tall, p, n, v, OVER_IT.at, w))) break; return m;   // past the end of another rail or a column beside the way
}
const LINE = [.12, -.12, .24, -.24, .36, -.36];   // metres she goes to a side for that at most
/* What she takes hold of by herself in the air, with the feet at p, the stick along dir (of length 1) and the speed v: over a rail, up onto everything
   else, always square to the face. Null: she flies on */
export function caught(p, dir, v, e = -1) {
  const n = square(dir), F = FEEL, speed = Math.max(0, v.x * n.x + v.z * n.z), s = F.radius + reachIn(speed); if (!zones() || !hits(p.x + n.x * s / 2, p.z + n.z * s / 2, p.y, F.catchTo + .1, s / 2 + .1).length) return null;
  const air = v.y; return bent((q, way) => rail(q, n, speed, e, false, way, air) || pull(q, n, speed, e, false, way, air) || up(q, n, speed, e, way, air), p, n, v, 0, 0, true);
}
const reachIn = speed => FEEL.catchReach + FEEL.catchRun * speed;
/* seconds until she no longer falls or flies up by herself, and the metres that takes */
const spent = v => clamp(Math.abs(v) / FEEL.catchDrag, .03, .12), sinks = v => v * spent(v) / 2;
/* the hands get to something `high` over the feet and stay there while the arms take the fall; a jump that gets on top of it anyway is left alone; the floor is not in the way */
const holdable = (p, high, top, air) => (air > 0 ? air * air / 2 / FEEL.gravity < top - SPENT : high - sinks(air) <= FEEL.catchTo) && high <= FEEL.catchTo && support(p.x, p.z, p.y, FEEL.radius * .5) <= p.y + Math.min(0, sinks(air));
/* what a way up that begins in the air has besides */
const midair = (time, air) => air === null ? {} : { air, begin: whole(COMES * time) / time };
/* A way square to the face for somebody who comes in at an angle: what she has of speed along the face runs out while the way bends. Without room for that it
   begins where she is. to: instead of that so many metres to the right */
function bent(plan, p, n, v, turn, to = 0, flies = false) {
  const m = to ? null : plan(p, {}), begin = m?.begin || 0; if (flies) { if (!m) return null; turn = m.climb ? begin + BENDS : BEND; } const along = v.x * n.x + v.z * n.z, side = { x: v.x - n.x * along, z: v.z - n.z * along }, long = (m?.time ?? .7) * (turn - begin), x = to ? -n.z * to : side.x * long / 3, z = to ? n.x * to : side.z * long / 3; if (Math.hypot(x, z) < .01) return m;
  const base = { x: p.x + x, y: p.y, z: p.z + z }; if (!flies && Math.abs(support(base.x, base.z, p.y, FEEL.radius * .5) - p.y) > .2) return m; for (let k = .25; k <= 1; k += .25) if (hits(lerp(p.x, base.x, k), lerp(p.z, base.z, k), p.y, STAND, FEEL.radius - SKIN).length) return m;
  const q = plan(base, { pace: Math.max(0, along), from: { ...p }, base, aside: { x: -x, z: -z }, drift: { x: side.x * long, z: side.z * long }, turn }); return q && !(flies && q.climb !== m.climb) ? q : m;
}
/* nothing but the rail b is in the body's way; along its line the rail may go on */
const passes = (m, b, axis) => { for (let k = 0; k <= 1.001; k += .04) { const q = wayOf(m, k * m.time), tall = m.climb && k < .62 ? FEEL.tall : FEEL.vaultTall; if (hits(q.x, q.z, q.y, tall, FEEL.radius - .02).some(c => !(isRail(c) && c[axis + '0'] < b[axis + '1'] + .01 && c[axis + '1'] > b[axis + '0'] - .01))) return false; } return true; };
/* the rail next on the way, the highest if several stand there: [metres to it, to its other side, the axis its face looks along, the box, its height there], or null */
const nextRail = (list, p, d) => { const all = list.map(b => { const c = across(b, p, d); return c && [...c, b, topAt(b, { x: p.x + d.x * c[0], z: p.z + d.z * c[0] })]; }).filter(Boolean), least = Math.min(...all.map(c => c[0])), n = all.filter(c => c[0] < least + .01).sort((a, b) => b[4] - a[4])[0]; return n && isRail(n[3]) ? n : null; };
/* the rail stands on a floor over her, at its edge: there is nothing to hold on to (the owner's rule; FEEL.railFloor) */
const guards = (b, top, p, air) => top - (b.slope ? 1.03 : b.y1 - b.y0) - p.y > FEEL.railFloor - (air === null ? 0 : .2);
/* is there a rail before her at all */
const nextTo = (p, n, speed) => { const s = FEEL.radius + FEEL.vaultReach + FEEL.vaultRun * speed; return hits(p.x + n.x * s / 2, p.z + n.z * s / 2, p.y, FEEL.climbTo + .2, s / 2 + .1).some(isRail); };
/* metres it climbs for every metre to the right of somebody going along d */
const tiltOf = (b, d) => { const s = b.slope; return s ? (s.y1 - s.y0) / (s.b - s.a) * (s.along === 'x' ? -d.z : d.x) : 0; };
/* where one can stand behind a rail as high as `top`, s metres on. The floor may be lower, then the rest is a fall */
function behind(at, s, top, y0, least) {
  const F = FEEL, R = F.radius - SKIN, q = at(s), y = support(q.x, q.z, top - UNDER - .3, F.radius * .5), to = { ...q, y: Math.max(y, y0 - DROP) }; return y >= least && !hits(q.x, q.z, y, F.tall, R).length && !hits(q.x, q.z, to.y, F.tall, R).length && zoneAt(zones(), { ...q, y: y + .3 }) ? { to, drops: to.y - y > .01 } : null;
}
/* over a rail no higher than a vault goes: of a balcony or a stair, from either side of it */
function rail(p, d, speed, e, still, extra = {}, air = null) {
  const F = FEEL, R = F.radius - SKIN, at = from(p, d), met = s => { const q = at(s); return hits(q.x, q.z, p.y, STAND, R); }, reach = air === null ? Math.max(still ? F.climbReach : 0, F.vaultReach + F.vaultRun * speed) : reachIn(speed); let start = 0, m; while (!(m = met(start)).length) if ((start += GRAIN) > reach) return null;
  const n = nextRail(m, p, d); if (!n || Math.abs(d[n[2]]) < F.vaultTurn) return null; const [edge, end, axis, b, top] = n, high = top - p.y; if (guards(b, top, p, air) || high < F.vaultFrom || high > F.vaultTo || air !== null && !holdable(p, high, high, air)) return null;
  const c = at(edge + .01), side = axis === 'x' ? 'z' : 'x', row = hits(c.x, c.z, p.y, STAND, .6).filter(q => isRail(q) && q[axis + '0'] < b[axis + '1'] && q[axis + '1'] > b[axis + '0']), holds = (q, w = 0) => row.find(r => q[side] + w > r[side + '0'] - SKIN && q[side] + w < r[side + '1'] + SKIN); if (!holds(c, SPARE) || !holds(c, -SPARE)) return null;
  const least = still ? p.y - F.railDown : -Infinity, first = end + (F.radius + .001) / Math.abs(d[axis]), ways = []; let s = first, land; while (!(land = behind(at, s, top, p.y, least))) if ((s += GRAIN) > first + LAND) return null; ways.push([s, land]);
  while ((s += GRAIN) < Math.min(first + F.vaultFar, speed * F.vaultFly) && (land = behind(at, s, top, p.y, least))) ways[1] = [s, land];   // quick: as far as the speed goes
  for (const [way, { to, drops }] of ways.reverse()) {
    const lines = [-.3, 0, .3].map(w => across(b, at(0, w), d) || n), time = whole(clamp(way / Math.max(speed, F.vaultPace), F.vaultLeast, F.vaultMost)), move = settled({ dir: d, from: { ...p }, to, drops, way, time, high: high + .03, pace: speed, out: Math.max(speed, F.jog), rush: 0, e, fall: FALL, tilt: tiltOf(b, d), ...air === null ? {} : { air }, ...extra }, Math.max(...lines.map(l => l[1])));
    if (!passes(move, b, axis)) continue; for (const w of PLANT) { const l = across({ ...b, [side + '0']: -1e3, [side + '1']: 1e3 }, at(0, w * e), d), s = (l[0] + l[1]) / 2, q = at(s, w * e), r = holds(q); if (r) return { ...move, hand: { ...q, y: topAt(r, q) }, near: s - Math.min(...lines.map(l => l[0])), far: Math.max(...lines.map(l => l[1])) - s }; }
  } return null;
}
/* A rail that is taller than that: both hands at it, or at the edge of the floor it stands on, a pull, and over it onto what is behind */
function pull(p, d, speed, e, still, extra, air = null) {
  const F = FEEL, R = F.radius - SKIN, at = from(p, d), meets = (s, tall) => { const q = at(s); return hits(q.x, q.z, p.y, tall, R); }, most = air === null ? F.climbTo : F.catchTo, reach = air === null ? Math.max(F.climbReach, F.vaultReach + F.vaultRun * speed) : reachIn(speed); let start = 0, m; while (!(m = meets(start, F.climbTo + .2)).length) if ((start += GRAIN) > reach) return null;
  const n = nextRail(m, p, d); if (!n || !start) return null; const [edge, end, axis, b, top] = n, full = top - p.y; if (guards(b, top, p, air) || full <= F.vaultTo) return null; const high = full <= most ? full : b.y0 - p.y; if (high > most || high < F.vaultTo || air !== null && !holdable(p, high, full, air)) return null;
  const goes = (s, w) => { const q = at(s, w), i = at(s + .12, w); return hits(q.x, q.z, p.y, F.climbTo + .2, SKIN).some(isRail) && (high === full || Math.abs(support(i.x, i.z, b.y0) - b.y0) < .01); }, near = GRIP.find(w => goes((edge + end) / 2, w) && goes((edge + end) / 2, -w)); if (!near) return null;
  const wall = start - GRAIN; if (meets(wall, full + F.vaultRoom).length) return null; const first = end + F.radius + .001; let s = first, land; while (!(land = behind(at, s, top, top - BEHIND + DROP, still ? p.y - F.railDown : -Infinity))) if ((s += GRAIN) > first + LAND) return null;
  const tilt = high === full ? tiltOf(b, d) : 0, time = climbs(full, high, air), move = { climb: true, over: true, rise: full - high, tilt, dir: d, from: { ...p }, to: land.to, drops: land.drops, wall, way: s, time, high, pace: Math.max(0, speed), out: 0, rush: 0, e: Math.sign(tilt) || e /* on a stair the upper hand stays, the legs go over where it is lower */, fall: 0, hand: { ...at((edge + end) / 2), y: p.y + high }, near, far: s - (edge + end) / 2, ...midair(time, air), ...extra }; return passes(move, b, axis) ? move : null;
}
/* the hips are not let down onto the far edge, `last` metres on: going down begins later */
function settled(m, last) { let gone = 0; while (gone < 1 && placeOf(m, gone) < last + .05) gone += .01; while (m.fall < LATEST && liftOf(m, gone) < Math.min(m.high - FEEL.vaultLow, m.high + OVER - HIPS) - 2 * CREST) m.fall += .01; return m; }

/* over a crate, a desk, a sill */
function over(p, dir, speed, e, extra = {}) {
  const F = FEEL, all = zones(), R = F.radius - SKIN, at = from(p, dir), meets = (s, y, tall) => { const q = at(s); return hits(q.x, q.z, y, tall, R); };
  const reach = F.vaultReach + F.vaultRun * speed; let start = 0; while (!meets(start, p.y, STAND).length) if ((start += GRAIN) > reach) return null;
  const things = new Set(); let end = start; for (let m; (m = meets(end, p.y, STAND)).length; end += GRAIN) { if (end - start > F.vaultDeep + 2 * F.radius) return null; for (const b of m) { if (NEVER.has(b.kind) || b.y1 - p.y > F.vaultTo) return null; things.add(b); } }
  const list = [...things], top = Math.max(...list.map(b => b.y1)), high = top - p.y; if (high < F.vaultFrom) return null;
  /* straight enough, and not past a corner */
  const met = list.map(b => [...across(b, p, dir) || [Infinity], b]).sort((a, b) => a[0] - b[0])[0]; if (met.length < 4 || Math.abs(dir[met[2]]) < F.vaultTurn) return null;
  const side = met[2] === 'x' ? { x: 0, z: SPARE } : { x: SPARE, z: 0 }, edge = at(met[0] + .01); if ([1, -1].some(k => !hits(edge.x + side.x * k, edge.z + side.z * k, p.y, STAND, SKIN).length)) return null;
  /* where to land: as far as the speed goes, if there is room. The floor may be lower, then the rest is a fall */
  const lands = s => { const q = at(s), y = support(q.x, q.z, p.y, F.radius * .5), to = { ...q, y: Math.max(y, p.y - DROP) }; return top - y >= UNDER && !hits(q.x, q.z, y, F.tall, R).length && !hits(q.x, q.z, to.y, F.tall, R).length && zoneAt(all, { ...q, y: y + .3 }) ? { to, drops: to.y - y > .01 } : null; };
  let way = end, land = lands(way); if (!land) return null; const lines = [-.3, 0, .3].flatMap(k => list.map(b => across(b, at(0, k), dir)).filter(Boolean)), first = Math.min(...lines.map(c => c[0])), last = Math.max(...lines.map(c => c[1]));
  for (let s = end + GRAIN; s < Math.min(end + F.vaultFar, Math.max(speed * F.vaultFly, last / PAST)) && !meets(s, p.y, STAND).length; s += GRAIN) { const next = lands(s); if (!next) break; land = next; way = s; }
  for (let s = 0; s < way; s += GRAIN) if (meets(s, top, F.vaultRoom).length) return null;
  const time = whole(clamp(way / Math.max(speed, F.vaultPace), F.vaultLeast, F.vaultMost)), move = { dir, from: { ...p }, to: land.to, drops: land.drops, way, time, high, pace: speed, out: Math.max(speed, F.jog), rush: 0, e, fall: FALL, ...extra };
  settled(move, last);
  /* the hand goes where the shoulders are when the body is highest, on what is highest there */
  const want = placeOf(move, MID) + REACH; for (const w of PLANT) {
    const spots = list.filter(b => b.y1 > top - .1).map(b => { const c = across(b, at(0, w * e), dir); if (!c) return null; const lip = Math.min(IN, (c[1] - c[0]) / 2), s = clamp(want, c[0] + lip, c[1] - lip); return { s, b, off: Math.abs(s - want) }; }).filter(Boolean).sort((a, b) => a.off - b.off); if (!spots.length) continue;
    const { s, b } = spots[0], q = at(s, w * e); return { ...move, hand: { ...q, y: topAt(b, q) }, near: s - first, far: last - s };
  } return null;
}

/* the way up onto what stands before p along dir, low or tall, or null */
export function onto(p, dir, speed, e = -1, v = { x: dir.x * speed, z: dir.z * speed }) { const n = square(dir); return !zones() || dir.x * n.x + dir.z * n.z < FEEL.climbTurn ? null : bent((q, way) => up(q, n, speed, e, way), p, n, v, LOW.at); }
function up(p, n, speed, e, extra, air = null) {
  const F = FEEL, all = zones(), R = F.radius - SKIN, at = from(p, n), meets = (s, y, tall) => { const q = at(s); return hits(q.x, q.z, y, tall, R); };
  const reach = air === null ? Math.max(F.climbReach, F.vaultReach + F.vaultRun * speed) : reachIn(speed), tall = air === null ? STAND : F.catchTo + .1; let start = 0, m; while (!(m = meets(start, p.y, tall)).length) if ((start += GRAIN) > reach) return null;
  const b = m.map(b => [...across(b, p, n) || [Infinity], b]).sort((a, b) => a[0] - b[0])[0]; if (b.length < 4 || b[3].thin || NEVER.has(b[3].kind) || BARE.has(b[3].kind)) return null; const [edge, , , { y1: top }] = b, high = top - p.y; if (high < F.vaultFrom || high > F.climbTo || air !== null && !holdable(p, high, high, air)) return null;
  /* deep enough to stand on, room for the body before it and on it */
  const holds = (s, w = 0, r = 0) => { const q = at(s, w); return Math.abs(support(q.x, q.z, top, r) - top) < .01; }; let deep = 0; while (deep < 2 * EDGE && holds(edge + deep + .05)) deep += .05; if (deep < LEDGE) return null;
  const wall = Math.max(0, start - GRAIN), far = Math.min(EDGE, deep / 2), way = edge + far; const low = air === null ? 0 : Math.min(0, sinks(air)); if (meets(wall, p.y + low, high - low + F.vaultRoom).length || low && meets(0, p.y + low, STAND).length) return null; for (let s = wall; s <= way + GRAIN; s += GRAIN) if (meets(Math.min(s, way), top, F.climbRoom).length) return null;
  const to = { ...at(way), y: top }; if (!holds(way, 0, F.radius * .5) || !zoneAt(all, { ...to, y: top + .3 })) return null; const near = (high > F.vaultTo ? GRIP : SIDE).find(w => holds(edge + .06, w) && holds(edge + .06, -w)); if (!near) return null;
  const time = climbs(high, high, air); return { climb: true, dir: n, from: { ...p }, to, wall, way, time, high, pace: Math.max(0, speed), out: 0, rush: 0, e, fall: 0, drops: false, hand: { ...at(edge), y: top }, near, far, ...midair(time, air), ...extra };
}
/* the share of the time from which a body that lets go stands on top instead of falling */
export const inOf = m => partsOf(m).in;

const EVEN = .3;   // the share of the time in which a vault takes her speed down to an even one, and up again at the end
/* metres along the way at the share k of the time: even, or gathering speed where she had none. Upwards: to the wall, and later onto the top. It begins and ends with the speed she has then */
export const placeOf = (m, k) => {
  const { way, time, pace, out, wall } = m; if (!m.climb) { const a = EVEN, c = (way / time - (pace + out) * a / 3) / (1 - 2 * a / 3), i = Math.min(1, k / a), o = Math.max(0, (k - 1 + a) / a); return time * (c * k + ((pace - c) * (1 - (1 - i) ** 3) + (out - c) * o ** 3) * a / 3); }
  const C = partsOf(m), b = m.begin || 0, at = m.begin ? b + clamp(1.5 * wall / Math.max(pace, 2), .05, .8 * (C.in - b) * time) / time : C.at; return through([[b, 0], [at, wall - Math.min(CREEP, wall / 2)], [C.in, wall], ...m.over ? [[C.up, lerp(wall, way, .3)]] : [], [1, way]], k, pace * time, out * time);
};
/* metres the feet are over where they began: up, and down again until the end; into a fall it is one already */
export function liftOf(m, k) {
  const { high, from, to, fall, drops, rise = 0 } = m, F = FEEL, down = to.y - from.y; if (!m.climb) { const flown = m.air === undefined ? 0 : sinks(m.air), up = Math.max(.1, high - F.vaultLow, flown + 3 * CREST); return through([[0, 0], ...m.air === undefined ? [] : [[spent(m.air) / m.time, flown]], [UP, up - 2 * CREST], [(UP + fall) / 2, up], [fall, up - 2 * CREST], [1, down]], k, (m.air || 0) * m.time, drops ? 2 * (down - up) / (1 - fall) : 0); }
  const C = partsOf(m), hop = high > F.vaultTo ? Math.max(0, high - HANG) : 0, top = m.over ? high + rise - F.vaultLow : high, flies = m.begin !== undefined, hangs = flies ? [[m.begin, 0], [m.begin + spent(m.air) / m.time, sinks(m.air)]] : [[0, 0], [.04, 0], [C.at, hop]];
  return through(m.over ? [...hangs, [C.in, top - .12], [C.up, top], [.72, top - .03], [1, down]] : [...high > F.vaultTo || flies ? hangs : [[0, 0], [.09, .01]], [C.in, high - NEARLY], [C.up, high], [1, high]], k, (m.air || 0) * m.time, m.over && drops ? 2 * (down - top) / .28 : 0);
}
/* A number that goes through [share of the time, value], …: its speed never jumps and it never goes beyond two neighbours, so it only rests where it turns round
   (monotone cubic pieces, Fritsch and Butland). v0, v1: its speed at both ends, for a whole time */
export function through(keys, k, v0 = 0, v1 = 0) {
  const n = keys.length - 1; if (k <= keys[0][0]) return keys[0][1]; if (k >= keys[n][0]) return keys[n][1]; let i = 1; while (k > keys[i][0]) i++;
  const long = j => keys[j][0] - keys[j - 1][0], rise = j => (keys[j][1] - keys[j - 1][1]) / long(j), end = (v, r) => v * r <= 0 ? 0 : Math.sign(r) * Math.min(Math.abs(v), 3 * Math.abs(r));
  const speed = j => { if (!j) return end(v0, rise(1)); if (j === n) return end(v1, rise(n)); const a = rise(j), b = rise(j + 1), p = 2 * long(j + 1) + long(j), q = long(j + 1) + 2 * long(j); return a * b <= 0 ? 0 : (p + q) / (p / a + q / b); };
  const h = long(i), t = (k - keys[i - 1][0]) / h, u = 1 - t; return keys[i - 1][1] * u * u * (1 + 2 * t) + keys[i][1] * t * t * (3 - 2 * t) + h * t * u * (speed(i - 1) * u - speed(i) * t);
}
/* the posture at the share k: hip: metres from the feet to the hips, lean: of the trunk, forwards, over: 1 in the middle of it, when the weight is on the hand.
   feet: metres [up from the top, forward from the edge] where they really are; else the way says it. The other player's move comes without its way */
export function bodyOf(m, k, feet) {
  const { high, fall } = m; if (m.climb) return high > FEEL.vaultTo ? played(m, k, pulled(m, k), feet) : played(m, k, { hip: through([[0, HIPS], [.20, .86], [.70, HIPS], [1, HIPS]], k), lean: through([[0, .17], [.20, .60], [.80, .08], [1, .08]], k), over: 0 }, feet);
  if (feet) return vaulted(m, k, feet);
  const flat = Math.min(HIPS, high + .42 - Math.max(.1, high - FEEL.vaultLow)); return { hip: through([[0, HIPS], [.2, .9], [UP, flat], [fall, flat], [.9, .89], [1, .85]], k), lean: through([[0, .30], [.2, .85], [.34, 1.12], [fall, .72], [1, .28]], k), over: through([[.06, 0], [UP, .98], [fall, 1], [.95, 0]], k) };   // the knees give a little in the end
}
/* The recorded vault (tools/vaults.mjs) on the way of a real jump. The hips fly one arc, as anything thrown does: off the floor at FLIGHT[0], highest at FLIGHT[1], down again at FLIGHT[2] (shares of the
   time); over 1.2 m that takes .7 s by itself, so the whole move the .8 s that ARC Raiders has. WHEN: the moment of the recording at a share of the time, even, so nothing hurries or waits. Arms, trunk
   and legs are those of the recording from the hips; a foot stays over the floor and, near the thing, over its top (CLEARS), the first one from farther away (SOON). She slows down a little as she jumps: BACKS, metres the hips stay back then, and more if she begins close to it (CLOSE; 3.6 metres she makes at first in a whole time). PEAK: metres the hips are over the top at most, over something low and as high as she can.
   → besides what played() gives: lift: metres to add to a recorded ankle, from the feet of the game (B: the leg that goes first); hips: where the recorded ones are */
const FLIGHT = [.02, .44, .99], PEAK = [.56, .46], STANDS_AT = .85, CLEARS = .13, SITS = .22, BACKS = .10, CLOSE = .24, SOON = .18, WHEN = [[0, .48], [.12, .72], [.42, .89], [.72, 1.06], [.94, 1.22], [1, 1.28]], TOP = CLIPS.vault.top;
function vaulted(m, k, [up, on]) {
  const { near = .3, far = .3, high } = m, t = through(WHEN, k, 1.2, 1.2), tall = clamp((high - TOP) / .6, 0, 1), h = clipAt('vault', 'hip', t, m.e), n = clipAt('vault', 'neck', t, m.e), fell = Math.min(0, up + high), [a, c, z] = FLIGHT, u = k < c ? (c - k) / (c - a) : (k - c) / (z - c), rise = Math.max(.12, high + lerp(...PEAK, tall) - STANDS_AT), arc = rise * (1 - u * u), flown = -high + STANDS_AT + (arc + Math.sqrt(arc * arc + .006)) / 2,
    /* close to it at the start, or with much of it still before her, the arc is not enough: over the thing the hips are SITS above it at least */
    least = lerp(STANDS_AT - high, SITS, smooth(-near - .60, -near - .05, on) * smooth(far + .34, far - .04, on)), top = (flown + least + Math.sqrt((flown - least) ** 2 + .003)) / 2;
  const foot = id => { const p = clipAt('vault', 'foot' + id, t, m.e), y = Math.max(top + p[1] - h[1], .075 - high), s = on + p[2] - h[2], front = -near - .12 - s, off = front > 0 ? id === 'B' ? front * SOON : front : Math.max(s - far, 0); return lerp(y, Math.max(y, CLEARS), smooth(.34, .04, off)) - p[1] + fell - up; };
  const w = smooth(0, .16, k) * smooth(1, .86, k), lean = lerp(.30, .22, k), own = [0, .43 * Math.cos(lean) + .16 * Math.cos(lean * .6), .43 * Math.sin(lean) + .16 * Math.sin(lean * .6)];
  return { hip: lerp(lerp(HIPS, .87, k), top + fell - up, w), lean: lerp(lean, Math.atan2(n[2], n[1]), w), over: 0, side: h[0] * w, fore: -(BACKS + CLOSE * smooth(-.80, -.50, on + near - 3.6 * k)) * smooth(0, .10, k) * smooth(.55, .16, k), neck: own.map((v, i) => lerp(v, n[i], w)), roll: 0, bow: 0, w, t, e: m.e, clip: 'vault', lift: { A: foot('A'), B: foot('B') }, hips: h, holds: smooth(-1.40, -.85, on) * smooth(.40, .06, on) };
}
/* The recorded body (clip.js) over the posture made by hand. While it plays, its hand and its foot are on the real edge; from where she comes and to where she stands the
   hips stay with the feet of the game: `off`, metres [up, forward] that they are from the clip's, also for all that touches nothing. in, out: shares of the time in which it takes over and gives back; times: seconds of the clip at shares
   of the time; free, late: her own way fades away until, and comes back from; set: metres the whole is moved on; less: so much of the clip's bow is taken back; hang: from this
   second on the legs only hang from the hips; lands: feet
   and, between these shares of the time, hips go on to where she is going to stand, `land` metres farther than in the clip
   → besides hip and lean: side, fore: metres of the hips to the right of the feet and before them, neck: from the hips, roll: laid over to the right, w: how much it is the clip, t: seconds in it, e: its planted side */
const PLAYS = { low: { clip: 'up', in: [0, .20], out: [.72, 1], times: [[0, .04], [.20, .15], [.46, .34], [.75, .44], [1, .50]], end: .25, free: .34, late: .68, set: 0, less: .28 }, tall: { clip: 'pull', in: [.06, .20], out: [.86, 1], times: [[0, .10], [.18, .32], [.41, .98], [.53, 1.26], [.68, 1.64], [.82, 2.04], [1, 2.5]], end: 1.8, free: .30, late: .78, set: 0, lands: [.50, 1] }, over: { clip: 'pull', in: [.06, .20], out: [.38, .56], times: [[0, .10], [.18, .32], [.46, .92]], free: .30, late: .44, set: 0, hang: .62 } };
/* a direction leant forwards; laid over to the right */
export const tip = ([x, y, z], a) => { const c = Math.cos(a), s = Math.sin(a); return [x, y * c - z * s, z * c + y * s]; }, lay = ([x, y, z], a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c + y * s, y * c - x * s, z]; };
const BACK = [[.18, 0], [.32, .12], [.58, .20], [.74, 0]];   // in the middle of a pull at a rail the belly would be in the edge: metres the hips stay farther away from it, at shares of the time
function played(m, k, own, feet) {
  const tall = m.high > FEEL.vaultTo, C = PLAYS[m.over ? 'over' : tall ? 'tall' : 'low'], a = C.in[0], z = C.out[1], e = tall && !m.over ? -m.e : m.e, t = through(C.times, k, 0, C.end || 0), inW = m.rise ? 0 : smooth(...C.in, k), w = inW * smooth(z, C.out[0], k);   // from the edge of a floor up to its rail no clip goes
  const [up, on] = feet || [liftOf(m, k) - m.high - (m.rise || 0), placeOf(m, k) - m.way + m.far], h = clipAt(C.clip, 'hip', t, e), bow = -(C.less || 0) * Math.atan2(...clipAt(C.clip, 'neck', t, e).slice(1).reverse()), n = tip(clipAt(C.clip, 'neck', t, e), bow), f = Math.max(smooth(C.free, a, k), smooth(C.late, z, k)), land = C.lands ? m.far - C.set - clipAt(C.clip, 'hip', C.times.at(-1)[1], e)[2] : 0, ahead = land && smooth(...C.lands, k), off = [(up + own.hip - h[1]) * f, land && k > C.free ? land * ahead : (!m.over && k > C.free ? m.far - h[2] - C.set : on - h[2] - C.set) * f];
  const roll = (own.roll || 0) * (1 - w), side = own.side || 0, mine = [0, .43 * Math.cos(own.lean) + .16 * Math.cos(own.lean * .6), .43 * Math.sin(own.lean) + .16 * Math.sin(own.lean * .6)];
  return { hip: lerp(own.hip, h[1] + off[0] - up, m.over ? w : inW), lean: lerp(own.lean, Math.atan2(n[2], n[1]), w), over: own.over * (1 - w), side: lerp(side, h[0], w), fore: (m.over ? w * (h[2] + C.set + off[1] - on) + (own.fore || 0) * (1 - w) - through(BACK, k) : inW * (h[2] + C.set + off[1] - on)), neck: lay(mine.map((v, i) => lerp(v, n[i], w)), roll), roll, bow, hang: C.hang ? Math.min(t, C.hang) : t, w, t, e, off, set: C.set, clip: C.clip, land };
}
/* at an edge with long arms: the weight comes onto them and she pulls. Up over it (recorded); or, at a rail, the chest over it, the hips above it while a foot steps on it, laid over the hand that stays (roll), and down behind it */
function pulled(m, k) {
  const { high, over } = m, long = clamp(high - HANG + HIPS, .6, HIPS), hang = [[0, HIPS], [.09, .82], [.17, long], [.24, long - .05]];
  if (over) return { hip: through([...hang, [.46, .76], [.56, .86], [.68, .94], [.78, .92], [.88, .88], [1, .82]], k), lean: through([[0, .17], [.09, .12], [.18, .05], [.30, .16], [.46, .62], [.57, .80], [.70, .62], [.84, .38], [1, .2]], k), over: 0, side: -m.e * through([[.44, 0], [.60, .10], [.78, .08], [.95, 0]], k), fore: .12 * through([[.60, 0], [.80, 1], [.90, 1], [1, 0]], k), roll: m.e * through([[.42, 0], [.56, .46], [.68, .68], [.80, .60], [.92, .26], [1, 0]], k) };
  return { hip: through([...hang, [.80, HIPS], [1, HIPS]], k), lean: through([[0, .17], [.09, .1], [.18, .05], [.80, .08], [1, .08]], k), over: 0 };
}
/* the middle of the head t seconds into the move: metres over the feet, before them and to their right; p: where the feet are, body: where she faces */
export function headOf(m, t, p, body) { const { hip, lean, neck, side, fore } = bodyOf(m, clamp(t / m.time, 0, 1), [p.y - m.hand.y - (m.rise || 0), (p.x - m.hand.x) * Math.sin(body) - (p.z - m.hand.z) * Math.cos(body)]); return neck ? { y: hip + neck[1] + .15, ahead: fore + neck[2] + .03, side: side + neck[0] } : { y: hip + .43 * Math.cos(lean) + .16 * Math.cos(lean * .6) + .15, ahead: .43 * Math.sin(lean) + .16 * Math.sin(lean * .6) + .03, side: 0 }; }
/* where the feet are t seconds into the move */
export function wayOf(m, t) {
  const k = clamp(t / m.time, 0, 1), s = placeOf(m, k), b = m.base || m.from, q = { x: b.x + m.dir.x * s, y: m.from.y + liftOf(m, k), z: b.z + m.dir.z * s };
  if (m.aside && k < m.turn) { const b = m.begin || 0, w = Math.max(0, k - b) / (m.turn - b), u = 1 - w, a = u * u * (1 + 2 * w), d = w * u * u; q.x += m.aside.x * a + m.drift.x * d; q.z += m.aside.z * a + m.drift.z * d; } return q;
}
