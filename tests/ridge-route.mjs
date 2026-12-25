/* The whole way through Hallam Ridge for two, as lists of tasks for tests/walker.mjs: route(0) is for the host, route(1) for the guest (owner: do not read this before you have played it). They walk, turn, melt and
   open what has to be, ride the air, fight and leave. Only their aim is made easy (shooter of route.mjs). Nothing is imported here, so that a page can load it too */
const BASE = -3.4, UP = 3.4, TOP = 6.8, NAMES = { m1: ['east', 'north', 'south'], m2: ['east', 'up'], m3: ['south', 'east', 'north'], m4: ['east', 'south', 'north'], m5: ['east', 'north'], m6: ['east', 'north', 'west'], m7: ['north', 'east', 'south', 'west', 'up'] }, far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const hold = (eng, w, dt) => { w.hold = ['reload']; if (eng.mode.grab) { w.off = .3; return; } if ((w.off = (w.off ?? 0) - dt) < 0) { w.off = .3; w.press = ['reload']; } else if (w.off < .1) w.hold = []; };
const task = (title, f, long = 90) => Object.assign(f, { title, far: long });
export const to = (x, v, y = 0, near = .7) => task(`to ${x} ${v} ${y}`, (eng, w, dt) => w.walk(eng, { x, v, y, near }, dt));
export const wait = (title, ok, long = 120) => task(title, (eng, w, dt) => !!ok(eng.mode, eng, w, dt), long);
/* stand there, look at that point, hold Reload until it is done */
export const use = (title, x, v, y, tx, tv, done) => { let there = false; return task(title, (eng, w, dt) => { if (done(eng.mode)) return true; if (!there) { there = w.walk(eng, { x, v, y, near: .35 }, dt); return false; } if (Math.hypot(eng.player.p.x - x, eng.player.p.z + v) > .9) there = false; w.yaw = Math.atan2(tx - x, tv - v); hold(eng, w, dt); return false; }); };
export const points = (m, id) => NAMES[id][m.log.m[id]];
const turn = (id, name, x, v, y, tx, tv) => use(`${id} ${name}`, x, v, y, tx, tv, m => points(m, id) === name);
/* where the air carries: into the shaft, up, and out at the top towards this place */
export const ride = (x, v, ex, ev, ey) => task(`up at ${x} ${v}`, (eng, w, dt) => { const P = eng.player; if (P.grounded && Math.abs(P.p.y - ey) < .5) return true; if (P.p.y > ey - .1) { w.go = { x: ex, z: -ev }; w.yaw = Math.atan2(ex - P.p.x, ev + P.p.z); } else if (far(P.p, { x, z: -v }) > .8 && P.grounded) w.walk(eng, { x, v, near: .7 }, dt); else w.go = far(P.p, { x, z: -v }) > .3 ? { x, z: -v } : null; return false; });
/* straight at it, down an edge as well */
const drop = (x, v, y) => task(`down to ${x} ${v}`, (eng, w) => { const P = eng.player; if (P.grounded && Math.abs(P.p.y - y) < .5 && far(P.p, { x, z: -v }) < 1.5) return true; w.go = { x, z: -v }; w.yaw = Math.atan2(x - P.p.x, v + P.p.z); return false; });
const melted = id => m => m.log.melted.includes(id), POSTS = m => m.steel.vats;
/* the fight in the hall. side: 0 leads, 1 keeps away and shoots. First under the light, then behind a post, then round and round */
const fight = side => wait('the hall', (m, eng, w, dt) => {
  if (m.log.goal !== 'held') return true; const b = m.beast, P = eng.player; if (!b) { w.walk(eng, { x: side ? 6 : 1.3, v: 57, near: .5 }, dt); return false; } const go = (x, v) => { if (far(P.p, { x, z: -v }) > .5) w.walk(eng, { x, v, near: .4 }, dt); };
  if (b.phase === 1) { const v = m.t % 12 < 6 ? 57 : 60; go(side ? 9 : 1.2, side ? 55 : v); return false; }
  if (b.phase === 2) { const left = b.place.vats.map((q, i) => ({ ...q, i })).filter(q => !m.log.cut.includes(q.i)), q = left.sort((p, o) => Math.hypot(p.x - b.p.x, p.v + b.p.z) - Math.hypot(o.x - b.p.x, o.v + b.p.z))[0]; if (!q || b.act === 'open') { go(b.p.x > 0 ? b.p.x - 5 : b.p.x + 5, -b.p.z > 63 ? -b.p.z - 5 : -b.p.z + 5); return false; } const l = b.lamp, x = q.x - l.x, z = -q.v - l.z, d = Math.hypot(x, z) || 1, s = 1.1 + side * .8; go(Math.max(-14, Math.min(14, q.x + x / d * s)), Math.max(52, Math.min(75.6, q.v - z / d * s))); return false; }
  const a = m.t * .55 + side * Math.PI; go(Math.sin(a) * 8.6, 63.8 + Math.cos(a) * 8.6); return false;
}, 600);
const last = [wait('it is open', m => m.log.goal === 'open' || m.log.goal === 'taken', 200)], out = [to(0, 74.6), wait('out', (m, eng, w) => { w.go = { x: 0, z: -82 }; return m.over; })];
export function route(side) {
  const below = [to(-3, 3.9), to(-12, 4, BASE), to(-14.6, 11.4, BASE), to(-31, 11.5), to(-35.2, 16)];
  if (!side) return [...below, to(-37.6, 21), wait('the first gate', m => m.net.works('r1')), to(-41, 5.5), wait('air', m => m.net.works('f1')), ride(-37, 5.5, -37, 9.8, TOP), use('bolt-roof', -36.8, 14.3, TOP, -36.8, 15.4, m => m.log.doors.includes('bolt-roof')), turn('m3', 'east', -27.5, 23.4, TOP, -26.4, 24.2), wait('the bridge', melted('s1')),
    to(-18, 24.4, TOP), to(2, 25, TOP), to(22, 24.2, TOP), to(28.6, 32.4, TOP), to(44.8, 32, TOP), to(44.8, 23.2, UP), to(39, 11.8, UP), to(25.3, 13.4, UP), to(25.3, 21), use('the shield', 21.4, 27, 0, 20.8, 27.4, m => m.log.port), turn('m4', 'south', 32, 23, 0, 33, 24.2), wait('the hatch', melted('s2')), use('m4 away', 32, 23, 0, 33, 24.2, m => points(m, 'm4') !== 'south'), to(35.6, 10),
    to(27, 10, BASE), to(25.3, 15.4, BASE), to(28.6, 22, BASE), to(20.9, 19.8, BASE), to(3.2, 16.4, BASE), turn('m5', 'north', 1.2, 23.3, 0, 0, 24.2), to(3.3, 28), to(9.6, 35.4), wait('air', m => m.net.works('f3')), ride(12.1, 40.7, 15.6, 41.6, UP), to(15.4, 44, UP), to(8, 44, UP), drop(1, 43.6, 0), turn('m6', 'north', 1, 42.9, 0, 0, 41.8), wait('the great door', melted('s3')),
    to(3, 48.4), to(1.3, 56), fight(0), turn('m7', 'up', 1.2, 63, 0, 0, 63.8), ...last, use('the core', 1.6, 62.4, 0, 0, 63.8, m => m.log.goal === 'taken'), ...out];
  return [...below, turn('m1', 'north', -36.3, 22.9, 0, -35.2, 24.2), wait('the first gate', m => m.net.works('r1')), turn('m1', 'south', -36.3, 22.9, 0, -35.2, 24.2), wait('he is up', m => m.log.doors.includes('bolt-roof')), turn('m1', 'east', -36.3, 22.9, 0, -35.2, 24.2), turn('m2', 'up', -27.4, 23, 0, -26.4, 24.2), wait('the bridge', melted('s1')), turn('m2', 'east', -27.4, 23, 0, -26.4, 24.2),
    to(-31, 14, TOP), to(-18, 24.4, TOP), to(2, 25, TOP), to(22, 24.2, TOP), to(25.3, 21), wait('the hatch', melted('s2')), wait('away', m => points(m, 'm4') !== 'south'), to(35.6, 10), to(27, 10, BASE), to(20.9, 19.8, BASE), use('bolt-yard', 7.7, 16.5, 0, 7.7, 15.4, m => m.log.doors.includes('bolt-yard')), wait('light', m => points(m, 'm5') === 'north'), to(9.6, 35.4), wait('the great door', melted('s3')), to(5, 48.4), to(6, 56), fight(1), ...last, wait('taken', m => m.log.goal === 'taken'), ...out];
}
