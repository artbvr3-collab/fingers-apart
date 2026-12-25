/* node --test tests/mate.test.mjs   the other player out of packets: over a bad line, and out of nonsense; the room of the server. No Chrome. */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process';
import { Mate, pack, unpack, deed, LATE } from '../js/core/mate.js';
import { Engine } from '../js/core/engine.js'; import { Duo } from '../js/modes/duo.js'; import { defaultSettings as defaults } from '../js/core/settings.js'; import { rng } from '../js/core/util.js'; import { SITES } from '../js/core/sites.js'; import { guard } from '../tools/chrome.mjs';

const duo = (place, side, seed = 7, mate = new Mate()) => { const eng = new Engine(defaults()); const mode = new Duo(eng, { place, seed, side, mate, level: 3, status: () => 'x' }); return { eng, mode, mate }; };
const wire = q => JSON.parse(JSON.stringify(q)), player = () => duo('factory', 1).eng.player;

test('a figure over a line of 60 ms, uneven and with every tenth packet lost, runs evenly and close to where it is', () => {
  const R = rng(3), P = player(), M = new Mate(), way = [], SKEW = 5000; Object.assign(P.p, { x: 0, y: 0, z: 0 }); P.v = { x: 5, y: 0, z: 0 }; P.yaw = 1;
  for (let n = 0, t = 100, worst = 0; n < 900; n++, t += 1 / 60) {
    P.p.x = 5 * (t - 100); if (R() > .1) way.push({ at: t + .06 + R() * .02, q: wire(pack(P, t + SKEW)) }); for (const w of way.filter(w => w.at <= t)) { M.take(w.q, t); way.splice(way.indexOf(w), 1); }
    const was = M.here ? M.p.x : null; M.step(1 / 60, t); if (n > 120) { const step = M.p.x - was; worst = Math.max(worst, Math.abs(step - 5 / 60)); assert.ok(step >= 0, 'never back'); assert.ok(worst < .06, `a jerk of ${worst.toFixed(3)} m`); assert.ok(P.p.x - M.p.x < 5 * .22, `${((P.p.x - M.p.x) / 5).toFixed(3)} s behind`); }
  }
  assert.ok(M.late >= LATE.least && M.late < .12, `${M.late} s kept back`); assert.ok(Math.abs(M.yaw - 1) < 1e-3);
});
test('without news it goes on for a moment, stands, and counts as away; a leap is no run; a new clock is accepted', () => {
  const P = player(), M = new Mate(); Object.assign(P.p, { x: 0, y: 0, z: 0 }); P.v = { x: 4, y: 0, z: 0 }; P.running = true; let t = 10; for (let n = 0; n < 60; n++, t += 1 / 60) { P.p.x += 4 / 60; M.take(wire(pack(P, t)), t); M.step(1 / 60, t); }
  const end = P.p.x; for (let n = 0; n < 120; n++, t += 1 / 60) M.step(1 / 60, t); assert.ok(M.p.x > end && M.p.x - end < 4 * LATE.guess + .01); assert.equal(M.speed, 0); assert.equal(M.running, false); assert.ok(M.away(t));
  P.p.x = 50; for (let n = 0; n < 30; n++, t += 1 / 60) { M.take(wire(pack(P, t)), t); M.step(1 / 60, t); assert.ok(M.p.x < end + 1 || M.p.x > 49, `${M.p.x} is on no way`); } assert.ok(M.p.x > 49); assert.ok(!M.away(t));
  M.reset(); for (let n = 0; n < 30; n++, t += 1 / 60) { M.take(wire(pack(P, 1 + n / 60)), t); M.step(1 / 60, t); } assert.ok(M.here);
});
test('the time there and back is measured, however long the other side holds a packet', () => {
  const A = new Mate(), P = player(); for (let n = 0, t = 50; n < 100; n++, t += 1 / 60) A.take(wire(pack(P, 900 + t, { echo: t - .09, held: .03 })), t); assert.ok(Math.abs(A.ping - .06) < .002, String(A.ping));
});
test('the gun on the body comes along too, and one that does not exist is no packet', () => {
  const P = player(), M = new Mate(); Object.assign(P, { slots: [3, 2], weapon: 3 }); let t = 5; for (let n = 0; n < 30; n++, t += 1 / 60) { M.take(wire(pack(P, t)), t); M.step(1 / 60, t); } assert.deepEqual([M.weapon, M.other], [3, 2]); P.slots = [3, 9]; assert.equal(M.take(wire(pack(P, t)), t), false);
});
test('a shot is shown when the figure gets there, once', () => {
  const P = player(), M = new Mate(); let got = 0, t = 5; for (let n = 0; n < 60; n++, t += 1 / 60) { M.take(wire(pack(P, t)), t); if (n === 30) assert.ok(M.hear({ k: 'shot', t, weapon: 1, to: [1, 2, 3] })); const due = M.step(1 / 60, t); if (due.length) { got += due.length; assert.ok(n > 30 && n < 36, `frame ${n}`); assert.deepEqual(due[0].to, { x: 1, y: 2, z: 3 }); assert.equal(M.flash, 1); } } assert.equal(got, 1);
});
test('nonsense from the other machine is thrown away', () => {
  const good = wire(pack(player(), 1)), at = (i, v) => good.map((w, k) => k === i ? v : w); assert.ok(unpack(good)); for (const bad of [null, {}, 'x', [], good.slice(1), [...good, 1], at(0, null), at(3, '1'), at(3, 1e6), at(5, 1e12), good.map(() => 99)]) assert.equal(unpack(bad), null, JSON.stringify(bad)?.slice(0, 40));
  for (let i = 0; i < good.length; i++) for (const v of [-1e8, 1e8, -7, .5, 1e3]) { const q = unpack(at(i, v)); if (q) { const M = new Mate(); M.take(at(i, v), 1); M.step(1 / 60, 1); assert.ok(Number.isFinite(M.p.x + M.yaw + M.pitch + M.cool) && Math.abs(M.p.x) <= 520); } }
  for (const bad of [null, 1, {}, { k: 'shot', t: 1 }, { k: 'shot', t: 1, weapon: '__proto__', to: [1, 2, 3] }, { k: 'shot', t: 1, weapon: 0, to: [1, 2] }, { k: 'shot', weapon: 0, to: [1, 2, 3] }, { k: 'toss', t: 1, i: 0, at: [0, 0, 0], v: [0, 0, 0] }, { k: 'toss', t: 1, i: 4, at: [0, 0, 0], v: [0, 1e9, 0] }, { k: 'quit', t: 1 }]) assert.equal(deed(bad), null, JSON.stringify(bad));
});
test('both build the same site; it is empty and open, and the arrow leads to the other one', () => {
  for (const { id } of SITES) {
    const a = duo(id, -1), b = duo(id, 1); assert.deepEqual(a.eng.level.solid, b.eng.level.solid, id); assert.equal(a.eng.foes.length, 0); assert.ok(a.eng.level.gates.filter(g => !['start', 'exit'].includes(g.id)).every(g => g.open), 'the gates'); assert.ok(Math.abs(a.eng.player.p.x - b.eng.player.p.x) > 1);
    const P = b.eng.player, z = a.eng.level.zones.at(-1), idle = { lx: 0, ly: 0, rx: 0, ry: 0, pressed: new Set(), held: new Set(), aim: 0, fire: false }; const n = b.mode.nav, u = n.cell(z.at.x, z.at.z, z.at.y); Object.assign(P.p, { x: n.X[u], y: n.Y[u], z: n.Z[u] }); for (let n = 0, t = 1; n < 90; n++, t += 1 / 60) { a.mate.take(wire(pack(P, t)), t); a.mate.step(1 / 60, t); }
    a.mode.look = 0; a.mode.progress(.1); const far = Math.hypot(P.p.x - a.eng.player.p.x, P.p.z - a.eng.player.p.z); if (far > 6) { assert.equal(a.mode.way?.name, 'Friend', id); assert.ok(a.mode.way.far >= far * .8, `${id}: ${a.mode.way.far} m of ${far}`); }
  }
});
test('a grenade of the other one hurts nobody, and there are never too many', () => {
  const { eng, mode } = duo('factory', 1), P = eng.player, hp = P.hp + P.shield; for (let i = 0; i < 50; i++) mode.lob({ i: 4, at: { x: P.p.x, y: 1, z: P.p.z }, v: { x: 0, y: 0, z: 0 } }); assert.ok(mode.nades.live.length <= 6); for (let n = 0; n < 240 * 6; n++) mode.nades.step(1 / 240, [], { held: new Set() }); assert.equal(P.hp + P.shield, hp); assert.equal(mode.nades.live.filter(n => n.i === 4).length, 0, 'they have gone off');
});
test('the room: an offer reaches the host, the answer the guest; nobody else gets in, and nothing big or foreign is taken', async () => {
  const web = spawn('python3', ['serve.py', '--port', '0'], { cwd: new URL('../', import.meta.url), stdio: ['ignore', 'pipe', 'ignore'] }), release = guard([web]);
  try {
    const port = await new Promise((ok, no) => { web.stdout.once('data', d => ok(+String(d).match(/:(\d+)\//)[1])); web.once('exit', () => no(new Error('serve.py did not start'))); });
    const post = async (path, body, type = 'application/json') => { const r = await fetch(`http://127.0.0.1:${port}${path}`, { method: 'POST', headers: { 'Content-Type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) }); return [r.status, await r.json().catch(() => null)]; }, R = '/net/abcdefgh23';
    assert.equal((await post(`${R}/guest`, { id: 'g', sdp: 'o' }))[0], 404, 'no room'); assert.deepEqual(await post(`${R}/host`, { key: 'k' }), [200, { offer: null }]); assert.equal((await post(`${R}/host`, { key: 'other' }))[0], 403);
    const held = post(`${R}/host`, { key: 'k', wait: 10 }), t = Date.now(), answer = post(`${R}/guest`, { id: 'g', sdp: 'offer', wait: 10 }); assert.deepEqual(await held, [200, { offer: { id: 'g', sdp: 'offer' } }]); await post(`${R}/host`, { key: 'k', seen: 'g', answer: { id: 'g', sdp: 'yes' } }); assert.deepEqual(await answer, [200, { answer: 'yes' }]); assert.ok(Date.now() - t < 3000, 'at once');
    assert.deepEqual(await post(`${R}/host`, { key: 'k', seen: 'g' }), [200, { offer: null }]); assert.deepEqual(await post(`${R}/guest`, { id: 'h' }), [200, { answer: null }], 'an answer is for one guest only');
    for (const [path, body, type, code] of [[`${R}/host`, '{', undefined, 400], [`${R}/host`, '[1]', undefined, 400], [`${R}/host`, { key: 5 }, undefined, 400], [`${R}/host`, '{"key":"\\ud800"}', undefined, 400], [`${R}/host`, `{"key":"k","wait":-1${'0'.repeat(400)}}`, undefined, 200], [`${R}/host`, { key: 'k' }, 'text/plain', 400], [`${R}/guest`, { id: 'g', sdp: 'x'.repeat(30000) }, undefined, 400], [`${R}/guest`, 'x'.repeat(90000), undefined, 413], ['/net/abc/host', { key: 'k' }, undefined, 404], [`${R}/rooms`, { key: 'k' }, undefined, 404], ['/net/../serve.py/host', { key: 'k' }, undefined, 404], ['/', {}, undefined, 404]]) assert.equal((await post(path, body, type))[0], code, `${path} ${String(body).slice(0, 20)}`);
    const all = []; for (let i = 0; i < 25; i++) all.push((await post(`/net/room${String(i).padStart(6, '0')}/host`, { key: 'k' }))[0]); assert.equal(all.filter(s => s === 200).length, 19); assert.equal(all.at(-1), 503, 'only so many rooms'); assert.deepEqual(await (await fetch(`http://127.0.0.1:${port}/net`)).json(), { url: null });
  } finally { web.kill(); release(); }
});

test('the password: six digits that let one friend in, once; the host has the next one at once; whoever guesses is stopped', async () => {
  const web = spawn('python3', ['serve.py', '--port', '0'], { cwd: new URL('../', import.meta.url), stdio: ['ignore', 'pipe', 'ignore'] }), release = guard([web]);
  try {
    const port = await new Promise((ok, no) => { web.stdout.once('data', d => ok(+String(d).match(/:(\d+)\//)[1])); web.once('exit', () => no(new Error('serve.py did not start'))); }), post = async (path, body) => { const r = await fetch(`http://127.0.0.1:${port}/net/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return [r.status, await r.json()]; };
    const t = Date.now(), [, { offer, pass }] = await post('lobbylobby/host', { key: 'k', pass: '', wait: 10 }); assert.equal(offer, null); assert.match(pass, /^\d{6}$/); assert.ok(Date.now() - t < 2000, 'at once'); assert.equal((await post('lobbylobby/host', { key: 'k', pass }))[1].pass, pass, 'the same until it is used');
    const held = post('lobbylobby/host', { key: 'k', pass, wait: 10 }); await new Promise(r => setTimeout(r, 100)); assert.deepEqual(await post('enter', { pass }), [200, { code: 'lobbylobby' }]); const next = (await held)[1].pass; assert.ok(next !== pass && /^\d{6}$/.test(next)); assert.ok(Date.now() - t < 4000, 'the new one at once'); assert.equal((await post('enter', { pass }))[0], 404, 'it works once');
    for (const bad of [{}, { pass: 5 }, { pass: '' }, { pass: 'x'.repeat(50) }]) assert.equal((await post('enter', bad))[0], 400); for (let i = 0; i < 9; i++) assert.equal((await post('enter', { pass: `no${i}` }))[0], 404); assert.equal((await post('enter', { pass: next }))[0], 429, 'too many tries, even with the right one');
  } finally { web.kill(); release(); }
});
