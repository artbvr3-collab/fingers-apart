/* node --test tests/versus.test.mjs   one against one, both sides in one process: a line of 100 ms each way between them. No Chrome. */
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js'; import { Versus, GOAL, freshMatch, merge, harm } from '../js/modes/versus.js'; import { Mate, pack } from '../js/core/mate.js'; import { defaultSettings } from '../js/core/settings.js'; import { rng } from '../js/core/util.js'; import { GUNS } from '../js/core/combat.js'; import { FRAG } from '../js/core/heal.js';
const LINE = .1, H = 1 / 60, IDLE = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] };

/* two players and the line between them */
function pair() {
  let t = 100; const mail = [], events = [[], []], sides = [0, 1].map(i => { const eng = new Engine(defaultSettings()), mate = new Mate(), m = new Versus(eng, { place: 'crossdock', seed: 5, side: i ? 1 : -1, mate, level: 3 * i, status: () => '', ping: () => 200, match: freshMatch(), say: q => mail.push({ at: t + LINE, to: 1 - i, word: JSON.parse(JSON.stringify(q)) }) }); return { eng, mate, m, P: eng.player, input: IDLE }; });
  const go = (sec, each) => { for (let n = Math.round(sec / H); n > 0; n--) { t += H; sides.forEach((s, i) => mail.push({ at: t + LINE, to: 1 - i, list: pack(s.P, t, { life: s.m.life }) }));
    for (const w of mail.splice(0)) if (w.at > t) mail.push(w); else { const s = sides[w.to]; if (w.list) s.mate.take(w.list, t); else if (w.word.k === 'hurt') s.m.harmed(w.word); else if (w.word.k === 'took') s.m.took(w.word); else if (w.word.k === 'score') merge(s.m.match, w.word.match); }
    sides.forEach((s, i) => { s.mate.step(H, t); s.eng.frame(H, { ...IDLE, ...s.input }); for (const e of s.eng.events.splice(0)) { events[i].push(e); if (e.name === 'toss') { const [x, y, z] = e.at, [a, b, c] = e.v; sides[1 - i].m.lob({ i: e.item, at: { x, y, z }, v: { x: a, y: b, z: c } }); } } s.input = IDLE; }); each?.(); } };
  /* A stands in the open 6 m from B and looks at the chest */
  const face = () => { const [a, b] = sides; Object.assign(a.P.p, { x: 0, y: 0, z: -3 }); Object.assign(b.P.p, { x: 0, y: 0, z: -9 }); a.eng.face(0); b.eng.face(Math.PI); go(.5); };
  /* the camera turns until its ray meets that point of B as A sees B */
  const aim = y => { const { eng, mate } = sides[0]; for (let k = 0; k < 6; k++) { const c = eng.cam, q = y === 'head' ? sides[0].m.rival.skull : { ...mate.p, y: mate.p.y + y }, yaw = Math.atan2(q.x - c.x, c.z - q.z), flat = Math.hypot(q.x - c.x, q.z - c.z); eng.player.yaw += yaw - Math.atan2(c.f.x, -c.f.z); eng.player.pitch += Math.atan2(q.y - c.y, flat) - Math.asin(c.f.y); go(H); } };
  go(3.2); return { sides, events, go, face, aim, count: (i, name) => events[i].filter(e => e.name === name).length };
}
const FIRE = { held: { fire: true, aim: true }, pressed: ['fire'] }, AIM = { held: { aim: true } };

test('both begin in their own cabins, behind gates that open at the same time, with the same forgiveness whatever their difficulty is', () => {
  const { sides: [a, b] } = pair(); assert.deepEqual([a.P.p.z, b.P.p.z].map(Math.round), [3, -29]); for (const s of [a, b]) assert.ok(s.m.level.gates.filter(g => ['start', 'exit'].includes(g.id)).every(g => g.open)); assert.equal(a.eng.tolerance, b.eng.tolerance);
});
test('a bullet costs the other one what the tables say, more in the head; the shooter sees no damage on their own side', () => {
  const g = pair(), [a, b] = g.sides; g.face(); g.aim(1.1); const n = g.count(0, 'shot'); a.input = { held: {}, pressed: [] }; let k = 0; g.go(.05, () => { a.input = FIRE; }); g.go(.5); k = g.events[0].filter(e => e.name === 'shot' && e.hit).length; assert.ok(k > 0, `${g.count(0, 'shot') - n} shots`);
  const heads = g.events[0].filter(e => e.name === 'shot' && e.hit && e.head).length, cost = GUNS[0].damage * (k - heads + heads * GUNS[0].head); assert.ok(Math.abs(70 - b.P.shield - cost) < .01, `${70 - b.P.shield} for ${k} hits, ${heads} of them heads`); assert.equal(a.P.hp + a.P.shield, 170); assert.equal(g.count(1, 'hurt'), k);
  assert.ok(harm({ by: 'gun', weapon: 1, head: true }).n > harm({ by: 'gun', weapon: 1, head: false }).n * 2);
});
test('a trigger held kills: one point, both know it, the fallen gets up far away and unhurt; late bullets do not hurt the next life', () => {
  const g = pair(), [a, b] = g.sides; g.face(); let shots = 0; for (let i = 0; i < 400 && !b.P.down; i++) { g.aim(1.1); a.input = FIRE; g.go(H); if (++shots % 25 === 0) a.P.ammo[0] = 30; } assert.ok(b.P.down > 0, 'never fell'); for (const e of [1, 2]) a.m.say({ k: 'hurt', life: 2, by: 'gun', weapon: 1, head: true });
  g.go(.4); assert.deepEqual([a.m.match, b.m.match], [{ n: 1, host: 1, guest: 0 }, { n: 1, host: 1, guest: 0 }]); assert.equal(g.count(0, 'kill'), 1); assert.match(a.m.score, /You 1, friend 0/); assert.match(b.m.score, /You 0, friend 1/); assert.ok(a.m.rival.dead);
  g.go(2.2); assert.equal(b.P.down <= 0, true); assert.equal(b.P.hp + b.P.shield, 170); assert.ok(Math.hypot(b.P.p.x - a.P.p.x, b.P.p.z - a.P.p.z) > 12); assert.equal(a.m.rival.dead, 0); g.go(1); assert.equal(b.P.hp + b.P.shield, 170);
});
test('the baton costs and pushes; a frag of the other one can kill, the own one never does', () => {
  const g = pair(), [a, b] = g.sides; Object.assign(a.P.p, { x: 0, y: 0, z: -3 }); Object.assign(b.P.p, { x: 0, y: 0, z: -4.3 }); a.eng.face(0); g.go(.5); a.input = { pressed: ['melee'] }; g.go(.8); assert.equal(b.P.shield, 30); assert.equal(g.count(0, 'zap'), 1);
  const [c, d] = pair().sides, near = P => ({ x: P.p.x + .5, y: P.p.y + .1, z: P.p.z }); c.P.shield = d.P.shield = 0; c.P.hp = d.P.hp = 20; c.m.blast(near(c.P), {}); assert.ok(c.P.down <= 0 && c.P.hp >= 1 && c.P.hp < 20); assert.equal(c.m.match.guest, 0); d.m.blast(near(d.P), { mate: true }); assert.ok(d.P.down > 0); assert.equal(d.m.match.host, 1);
});
test('a grenade flies on both sides and hurts the one beside it', () => {
  const g = pair(), [a, b] = g.sides; g.face(); g.go(.2); const v = { x: 0, y: 1, z: -5 }, at = { x: 0, y: 1.4, z: -4 }; b.m.lob({ i: FRAG, at, v }); g.go(5); assert.ok(b.P.shield < 70 || b.P.hp < 100, 'nothing'); assert.equal(g.count(0, 'stung'), 1); assert.equal(a.P.hp + a.P.shield, 170);
});
test(`at ${GOAL} the match is over: both are home, nobody can be hurt, and the next one begins at nil`, () => {
  const g = pair(), [a, b] = g.sides; a.m.match.host = b.m.match.host = GOAL - 1; g.face(); b.P.hp = 5; b.P.shield = 0; a.m.say({ k: 'hurt', life: b.m.life, by: 'gun', weapon: 1, head: true }); g.go(.5);
  for (const [s, z] of [[a, 3], [b, -29]]) { assert.ok(s.m.t < -5); assert.equal(Math.round(s.P.p.z), z); assert.equal(s.P.hp, 100); } assert.match(a.m.intro, /You win, 10 to 0/); assert.match(b.m.intro, /You lose, 0 to 10/); assert.ok(a.m.rival.dead); a.m.say({ k: 'hurt', life: b.m.life, by: 'gun', weapon: 1, head: true }); g.go(1); assert.equal(b.P.hp, 100);
  g.go(6.5); assert.deepEqual([a.m.match, b.m.match], [{ n: 2, host: 0, guest: 0 }, { n: 2, host: 0, guest: 0 }]); assert.ok(a.m.t > 0 && b.m.t > 0 && !a.m.rival.dead);
});
test('the score survives a guest who reloads; nonsense changes nothing', () => {
  const own = freshMatch(); assert.ok(merge(own, { n: 3, host: 4, guest: 2 })); assert.deepEqual(own, { n: 3, host: 4, guest: 2 }); assert.ok(!merge(own, freshMatch())); assert.ok(merge(own, { n: 3, host: 1, guest: 5 })); assert.deepEqual(own, { n: 3, host: 4, guest: 5 }); for (const q of [null, {}, { n: 4, host: -1, guest: 0 }, { n: 9, host: 'x', guest: 0 }, { n: Infinity, host: 0, guest: 0 }]) assert.ok(!merge(own, q));
  for (const q of [null, {}, { by: 'gun', weapon: 9 }, { by: 'gun', weapon: '__proto__' }, { by: 'baton', x: null, z: 1 }, { by: 'x', n: 1e9 }]) assert.equal(harm(q), null);
});
