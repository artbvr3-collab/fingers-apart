/* The fights of Hallam Ridge, for tests/bench.mjs, the last ones in the hall. The numbers of the crews are those of core/ridge-foes.js and core/ridge-machines.js (owner: nothing to read here before you have played it) */
import { Ridge } from '../../js/modes/ridge.js'; import { MIRRORS, points } from '../../js/core/ridge-log.js'; import { KEEPER } from '../../js/core/ridge-boss.js'; import { KEEPER as HALL } from '../../js/core/ridge.js';
export const LEVEL = { place: 'ridge', Level: Ridge };
const AIM = .5;   // machines are big and near: with the aim of 1 that hits two shots in five in the yard they would hit three in four here
const B = -3.4, T = 6.8, turn = (a, o) => { for (const [id, to] of Object.entries(o)) a.m.change({ do: 'mirror', id, to: MIRRORS[id].names.indexOf(to) }); }, won = ids => a => ids.every(i => a.m.log.gone.includes(i));
const fight = (name, step, ids, start, more = {}) => ({ name, step, ids, start, aim: AIM, won: won(ids), ...more });
/* ---- the last one: what two people do who have seen each of its phases once. One leads, the other one turns or shoots ---- */
const spot = (x, v, y = 0) => ({ x, y, z: -v }), flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), WAYS = { north: [0, 1], east: [1, 0], south: [0, -1], west: [-1, 0] }, NAMES = MIRRORS.m7.names;
const reach = (eng, at) => { const { nav } = eng.mode, P = eng.player, c = nav.cell(P.p.x, P.p.z, P.p.y); const d = c < 0 ? -1 : nav.field(at.x, at.z, at.y)[c]; return d >= 0 && d < 60; };   // and not over the stairs
/* first: he leads it over a lane that is dark, she turns the light on it while it is down */
function first(f, eng, b) {
  const m = eng.mode, P = eng.player, now = points(m.log, 'm7'), low = ['draw', 'drop', 'low'].includes(b.act), dx = b.p.x - HALL.x, dv = -b.p.z - HALL.v, lane = Object.keys(WAYS).find(k => { const [x, v] = WAYS[k]; return dx * x + dv * v > .5 && Math.abs(dx * v - dv * x) < 1.15; });
  if (!eng.mate) {   // alone: in the next dark lane, with a hand on the crank; turned as soon as it draws itself up, and away
    if (!f.lane || f.lane === now && !low) f.lane = ['east', 'west', 'north'].find(k => k !== now && reach(eng, spot(HALL.x + WAYS[k][0] * 1.5, HALL.v + WAYS[k][1] * 1.5))) || 'east'; const [x, v] = WAYS[f.lane]; f.saw = low ? (f.saw ?? f.t) : null; const go = low && now !== f.lane && f.t - f.saw > .3 && b.act !== 'drop';
    if (!low) return { want: { at: spot(HALL.x + x * 1.5, HALL.v + v * 1.5), near: .4 } };
    const corner = [[1.25, 1.25], [-1.25, 1.25], [1.25, -1.25], [-1.25, -1.25]].map(([a, c]) => spot(HALL.x + a, HALL.v + c)).filter(q => reach(eng, q)).sort((p, q) => flat(p, P.p) - flat(q, P.p) + (flat(q, b.p) - flat(p, b.p)) * .5)[0] || spot(1.25, 62.5); return { want: { at: corner, near: .35, use: go ? spot(HALL.x, HALL.v) : null } };
  }
  if (f.n) {   // at the crank, in a corner that neither lane goes through
    const corner = [[1.25, 1.25], [-1.25, 1.25], [1.25, -1.25], [-1.25, -1.25]].map(([x, v]) => spot(HALL.x + x, HALL.v + v)).filter(q => reach(eng, q)).sort((p, q) => flat(p, P.p) - flat(q, P.p))[0] || spot(1.25, 62.5); f.saw = low ? (f.saw ?? f.t) : null; const go = low && f.t - f.saw > .3 && lane && lane !== now;
    return { want: { at: corner, near: .35, use: go ? spot(HALL.x, HALL.v) : null } };
  }
  /* the next lane the mirror gets to */
  if (!f.lane || f.lane === now || f.t > f.again2) { const i = NAMES.indexOf(now); f.lane = [1, 2, 3, 4].map(k => NAMES[(i + k) % 5]).filter(k => k !== 'up' && k !== 'south').find(k => reach(eng, spot(HALL.x + WAYS[k][0] * 6.6, HALL.v + WAYS[k][1] * 6.6))) || 'east'; f.again2 = f.t + 12; }
  const [x, v] = WAYS[f.lane], s = 6.6 + Math.sin(f.t * .9) * .7; return { want: { at: spot(HALL.x + x * s, HALL.v + v * s), near: .5 } };
}
/* second: whoever the light is after gets behind a post, so that it hits the rope; the other one shoots at the lamp */
function second(f, eng, b) {
  const m = eng.mode, P = eng.player; if (b.act === 'open') return flat(b.p, P.p) > 7 ? { want: { at: { ...b.p, y: 0 }, near: 6, run: true } } : null;
  const M = eng.mate, mine = b.heeds(m.own) && !(M?.p && !(M.down > 0) && flat(M.p, b.spot) < flat(P.p, b.spot));   // whom it is after, one sees by its spot of light
  /* not below it, and not where the other one is */
  if (!b.carrying || !mine) { const o = eng.mate?.p || b.p, a = flat(o, P.p) < 5 ? Math.atan2(b.p.x - o.x, b.p.z - o.z) : Math.atan2(P.p.x - b.p.x, P.p.z - b.p.z), at = [0, .5, -.5, 1, -1, 1.6, -1.6, 2.2].map(d => ({ x: b.p.x + Math.sin(a + d) * 7.5, y: 0, z: b.p.z + Math.cos(a + d) * 7.5 })).find(q => reach(eng, q)); const d = flat(b.p, P.p); return at && (d < 5.5 || flat(o, P.p) < 4) ? { want: { at, near: .5, run: d < 4 } } : null; }
  const l = b.lamp, posts = HALL.vats.filter((_, i) => !m.log.cut.includes(i)).map(q => { const x = q.x - l.x, z = -q.v - l.z, d = Math.hypot(x, z) || 1; return { d, at: { x: q.x + x / d * 1.3, y: 0, z: -q.v + z / d * 1.3 } }; }).filter(q => q.d < 9 && q.d > 1.5 && reach(eng, q.at)).sort((p, q) => flat(p.at, P.p) - flat(q.at, P.p))[0];
  if (posts) return { want: { at: posts.at, near: .3, run: flat(posts.at, P.p) > 1.5, firm: true } };
  /* none near: round it at a run, the spot stays behind */
  const a = Math.atan2(P.p.x - b.p.x, P.p.z - b.p.z), at = [1, -1].map(s => { const k = a + s * .9 * (f.way3 ??= 1); return { x: b.p.x + Math.sin(k) * 7, y: 0, z: b.p.z + Math.cos(k) * 7 }; }).find(q => reach(eng, q)) || { x: 0, y: 0, z: -58 }; return { want: { at, near: .3, run: true, firm: true } };
}
export const last = (f, eng) => { const b = eng.foes.find(o => o.boss && !(o.dead > 0)); if (!b) return eng.mode.log.boss ? null : { want: { at: spot(f.n ? 1.6 : 3, 56), near: .5 } }; if (b.phase === 1) return first(f, eng, b); if (b.phase === 2) return second(f, eng, b); return null; };
const phase = (name, n, start, won, more = {}) => fight(name, 9, [KEEPER], start, { act: last, won, limit: 600, bounds: { wins: [.6, 1], hard: .2, first: .5 }, prepare: a => { a.m.change({ do: 'call', v: 2 }); for (const id of [15, 16]) a.m.change({ do: 'gone', id }); if (n > 1) { a.e.foes = a.e.foes.filter(f => !f.boss); a.m.change({ do: 'boss', v: n }); } }, ...more });
export const FIGHTS = [
  /* the first meeting with a kind, alone: it shows what it is, so it may be over sooner and hurt less */
  fight('1', 0, [41], [[-2.6, 3.4], [-1.4, 4.4]], { bounds: { long: [15, 120], first: .5, hard: .2, wins: [.7, 1] } }),
  fight('2', 1, [1, 2, 3, 47], [[-34.6, 22.4], [-31, 23]]),
  fight('3', 2, [4, 5, 6, 48], [[-28, 22.6, T], [-27.6, 26.6, T]], { prepare: a => turn(a, { m1: 'east', m2: 'up', m3: 'east' }) }),
  fight('4', 3, [7, 8, 9, 49], [[16.8, 23, T], [16.4, 25.4, T]]),
  fight('5', 5, [42, 43, 44], [[35.8, 11.8], [35.4, 12.4]], { prepare: a => turn(a, { m4: 'east' }) }),
  fight('6', 5, [45, 10, 11], [[21.2, 19.3, B], [21.4, 20.3, B]]),
  fight('7', 7, [12, 13, 14, 46, 15, 16], [[9.2, 34.2], [10.4, 34]]),
  /* each phase by itself, unhurt and with everything: only the time counts; how hard it is tells the whole */
  phase('last-1', 1, [[1.6, 53], [3, 53]], a => a.m.log.boss > 1), phase('last-2', 2, [[4, 60], [5, 64]], a => a.m.log.boss > 2), phase('last-3', 3, [[5, 57], [-5, 58]], a => a.m.log.goal !== 'held'),
  phase('last', 1, [[1.6, 53], [3, 53]], a => a.m.log.goal !== 'held', { bounds: { long: [120, 600] } }),
];
