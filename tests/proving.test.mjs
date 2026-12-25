/* node --test tests/proving.test.mjs   the shooting range, alone and as two with a line of 100 ms between them. No Chrome. */
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js'; import { Proving } from '../js/modes/proving.js'; import { PROVING as PLAN, MARKS, LINE, V } from '../js/core/proving.js'; import { SITES, siteOf } from '../js/core/sites.js'; import { Mate, pack } from '../js/core/mate.js'; import { defaultSettings } from '../js/core/settings.js'; import { rng } from '../js/core/util.js'; import { GUNS, HEALTH, SHIELD, FERRO } from '../js/core/combat.js'; import { FRAG } from '../js/core/heal.js'; import { Floors } from '../js/core/nav.js'; import { site, close } from '../js/core/site.js'; import { setLevel, clear } from '../js/core/world.js'; import { surveying } from '../js/core/site-trace.js'; import { FEEL } from '../js/core/player.js';
const H = 1 / 60, LINK = .1, IDLE = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }, F = { ly: -1 };
const alone = () => { const eng = new Engine(defaultSettings()), m = new Proving(eng, { rand: rng(1) }); m.rand = rng(3); go(eng, 3.6); return { eng, m, P: eng.player }; };
function go(eng, sec, input = {}, each) { for (let n = Math.round(sec / H), i = 0; i < n; i++) { eng.frame(H, { ...IDLE, ...input, pressed: i ? [] : input.pressed || [] }); each?.(i); } }
const put = ({ eng, P }, x, v, y = 0, yaw = 0) => { Object.assign(P.p, { x, y, z: -v }); P.v = { x: 0, y: 0, z: 0 }; P.go('run'); P.move = null; eng.face(yaw); go(eng, .25); };
const aim = (eng, q) => { for (let k = 0; k < 6; k++) { const c = eng.cam; eng.player.yaw += Math.atan2(q.x - c.x, c.z - q.z) - Math.atan2(c.f.x, -c.f.z); eng.player.pitch += Math.atan2(q.y - c.y, Math.hypot(q.x - c.x, q.z - c.z)) - Math.asin(c.f.y); go(eng, H); } };
const chest = b => ({ ...b.p, y: b.p.y + b.shape.mid });

test('it is no building of the menu; from the start one gets to every bot, onto the balcony and into all three parts; its lamps can be worked out', () => {
  assert.ok(siteOf('proving') === PLAN && !SITES.includes(PLAN)); const l = site(PLAN); for (const g of l.gates) { g.open = g.id !== 'exit'; g.k = +g.open; } close(l); setLevel(l); const n = new Floors(l), home = n.field(0, 2.8, 0);
  for (const [x, v, y] of [...PLAN.bots, ...PLAN.checkpoints, ...PLAN.zones.map(z => [...z.at, 0])]) { const k = n.cell(x, -v, y); assert.ok(k >= 0 && home[k] >= 0, `${x} ${v} ${y}`); assert.ok(Math.hypot(n.X[k] - x, n.Z[k] + v) < .6, `${x} ${v}`); } setLevel(null); const g = surveying(l); for (;;) if (g.next().done) break;
});
test('in the lane there is a bot at every mark, and it is seen from the line', () => {
  const { m } = alone(); for (const far of MARKS) { const b = m.bots.find(b => b.p.x < -5.5 && Math.abs(-b.p.z - LINE - far) < .01); assert.ok(b, `${far} m`); const head = { x: b.p.x, y: b.p.y + (b.squat ? 1.3 : 1.6), z: b.p.z }; assert.ok([-14, -12, -11, -9, -8].some(x => clear({ x, y: 1.6, z: -LINE }, head)), `${far} m`); }
});
test('the bots do nothing, whoever stands before them, shoots or reloads; they do not let her through', () => {
  const g = alone(), { eng, m, P } = g, was = JSON.stringify(m.bots.map(b => b.p)); assert.equal(m.bots.length, PLAN.bots.length); put(g, -7.4, 8.6); eng.events = []; go(eng, 6, { held: { fire: true } }); go(eng, 3, { pressed: ['reload'] }); assert.equal(eng.events.filter(e => ['foeShot', 'hurt', 'down', 'foeReload'].includes(e.name)).length, 0); assert.equal(P.hp + P.shield, HEALTH + SHIELD); assert.equal(JSON.stringify(m.bots.map(b => b.p)), was);
  for (const b of m.bots) assert.equal(b.low, +b.squat); const b = m.bots[0]; go(eng, 6); put(g, b.p.x, -b.p.z - 1.5); go(eng, 2, F); assert.ok(Math.hypot(P.p.x - b.p.x, P.p.z - b.p.z) > .4, 'through it');
});
test('one that is hit loses what the tables say and is whole after a while; one that falls is back in its place, and it goes on like that', () => {
  const g = alone(), { eng, m, P } = g, b = m.bots[0]; P.weapon = FERRO; put(g, -8, LINE); const shoot = () => { P.ammo[FERRO] = 1; P.cool = P.reload = 0; go(eng, .5, { held: { aim: true } }); aimHeld(eng, chest(b)); go(eng, H, { held: { aim: true, fire: true }, pressed: ['fire'] }); };
  shoot(); assert.equal(b.shield, SHIELD - GUNS[FERRO].damage); assert.match(m.score, /^40 damage, \d m$/); go(eng, 5); assert.equal(b.shield, SHIELD);
  for (let round = 0; round < 2; round++) { let n = 0; while (!(b.dead > 0) && n < 9) { shoot(); n++; } assert.ok(n > 2 && n < 6, `${n} rounds`); assert.match(m.score, /^Down in \d\.\d s/); go(eng, 1); assert.ok(!eng.foes.includes(b)); go(eng, 2); assert.ok(eng.foes.includes(b)); assert.deepEqual([b.hp, b.shield, b.dead, b.p], [HEALTH, SHIELD, 0, b.home]); }
  assert.equal(m.kills, 2); assert.equal(m.over, false);
});
const aimHeld = (eng, q) => { for (let k = 0; k < 6; k++) { const c = eng.cam; eng.player.yaw += Math.atan2(q.x - c.x, c.z - q.z) - Math.atan2(c.f.x, -c.f.z); eng.player.pitch += Math.atan2(q.y - c.y, Math.hypot(q.x - c.x, q.z - c.z)) - Math.asin(c.f.y); go(eng, H, { held: { aim: true } }); } };
test('the baton moves a bot, and it goes back; an own frag hurts them, and her never to death; what was used comes back into the pocket', () => {
  const g = alone(), { eng, m, P } = g, b = m.bots[6]; put(g, b.p.x + 1.3, -b.p.z, 0, -Math.PI / 2); go(eng, .8, { pressed: ['melee'] }); assert.equal(b.shield, SHIELD - 40); assert.ok(Math.hypot(b.p.x - b.home.x, b.p.z - b.home.z) > .1); go(eng, 5); assert.deepEqual([b.p, b.shield], [b.home, SHIELD]);
  P.shield = 0; P.hp = 5; const at = { x: b.p.x + .6, y: .1, z: b.p.z }; for (let i = 0; i < 4; i++) m.blast(at, {}); assert.ok(b.dead > 0); assert.ok(P.hp >= 1 && !(P.down > 0)); const had = [...m.heal.stock]; m.heal.stock[FRAG] = 0; m.heal.stock[2] = 0; go(eng, 12); assert.deepEqual(m.heal.stock, had);
});
/* a run along x from v on, Jump pressed so far before every edge; gives how she got over */
const run = (x, v, y, yaw, edges, sec, jumps = .75) => { const g = alone(), { eng, P } = g; put(g, x, v, y, yaw); const todo = [...edges], ways = []; let was = null; const along = () => Math.abs(yaw) > 1 ? P.p.x * Math.sign(yaw) : -P.p.z; go(eng, H, { ...F, pressed: ['sprint'] }); for (let i = 0; i < sec / H; i++) { const near = todo.length && todo[0] - along() < jumps && !P.move; if (near) todo.shift(); eng.frame(H, { ...IDLE, ...F, pressed: near ? ['jump'] : [] }); if (P.move && P.move !== was) ways.push([P.state, Math.round(P.move.high * 10) / 10]); was = P.move; } return { ...g, ways, along }; };
test('the row of vaults at a sprint: over all four, a hand on each', () => {
  const { ways, along } = run(-2.8, 4.5, 0, 0, [7.6, 11.6, 15.6, 19.56], 7, 1); assert.deepEqual(ways, [['vault', .6], ['vault', .9], ['vault', 1.2], ['vault', 1.1]]); assert.ok(along() > 21);
});
test('the ladder: every box can be got up on from the floor, the highest is as high as she can', () => {
  for (const [v, high] of [[25.4, 1.5], [28.6, 2], [31.8, 2.5]]) { const g = alone(); put(g, 1.3, v - .7); go(g.eng, .1, F); go(g.eng, H, { ...F, pressed: ['jump'] }); go(g.eng, 2.6); assert.equal(g.P.p.y, high); assert.equal(g.P.state, 'run'); } assert.equal(FEEL.climbTo, 2.5);
});
test('the gaps: a sprint and a jump carry her from container to container, up to the higher one and on to the balcony', () => {
  for (const [x, v, y, yaw, edge, high] of [[-2.9, 25, 2.4, 0, 27.6, 2.4], [-2.9, 30.2, 2.4, 0, 32.8, 2.4], [-3.9, 37.6, 2.4, Math.PI / 2, -1.5, 3.4], [1.3, 37.6, 3.4, Math.PI / 2, 3.6, 3.4]]) for (const before of [.7, .4]) {
    const g = alone(), { eng, P } = g, along = () => yaw ? P.p.x : -P.p.z; put(g, x, v, y, yaw); let jumped = false; for (let i = 0; i < 150; i++) { const now = !jumped && edge - along() < before; jumped ||= now; eng.frame(H, { ...IDLE, ...(along() < edge + 1 || !P.grounded ? F : {}), pressed: now ? ['jump'] : i ? [] : ['sprint'] }); } assert.equal(P.p.y, high, `from ${x} ${v} at ${y}, ${before}`); assert.ok(along() > edge + 2);
  }
});
test('onto the balcony from the crates before it: over its bare edge, not where it has a rail', () => {
  for (const x of [7.9, 11.3]) { const g = alone(); put(g, x, 29.9, 1.2); go(g.eng, .1, F); go(g.eng, .6, { ...F, pressed: ['jump'] }); go(g.eng, 2); if (x === 7.9) { assert.equal(g.P.p.y, 3.4, `${x}`); assert.ok(-g.P.p.z > 30.9); } else assert.ok(g.P.p.y < 1.3 && !g.P.move, `${x}: ${g.P.p.y}`); }
});
test('under the scanners: standing she is held up, crouched and in a slide she gets through', () => {
  const g = alone(); put(g, 5.9, 6); go(g.eng, 2, F); assert.ok(-g.P.p.z < 7.7, 'upright'); go(g.eng, .5, { pressed: ['slide'] }); go(g.eng, 1.6, F); assert.ok(-g.P.p.z > 8.4, 'crouched');
});

/* two of them, and the line */
function pair() {
  let t = 100; const mail = [], events = [[], []], sides = [0, 1].map(i => { const eng = new Engine(defaultSettings()), mate = new Mate(), m = new Proving(eng, { seed: 5, side: i ? 1 : -1, mate, status: () => 'Together', say: q => mail.push({ at: t + LINK, to: 1 - i, word: JSON.parse(JSON.stringify(q)) }) }); return { eng, mate, m, P: eng.player }; });
  const pass = sec => { for (let n = Math.round(sec / H); n > 0; n--) { t += H; sides.forEach((s, i) => mail.push({ at: t + LINK, to: 1 - i, list: pack(s.P, t, {}) })); for (const w of mail.splice(0)) if (w.at > t) mail.push(w); else if (w.list) sides[w.to].mate.take(w.list, t); else sides[w.to].m.theirs(w.word); sides.forEach((s, i) => { s.mate.step(H, t); s.eng.frame(H, IDLE); events[i].push(...s.eng.events.splice(0)); }); } }; pass(3.6); return { sides, pass, events };
}
test('two of them: both see the same bots in the same state, a fall is one for both and counts for whoever shot; both stand beside each other at the start', () => {
  const { sides: [a, b], pass, events } = pair(), state = s => s.m.bots.map(q => [q.hp, q.shield, q.dead > 0, q.away > 0]); assert.ok(Math.abs(Math.hypot(a.P.p.x - b.P.p.x, a.P.p.z - b.P.p.z) - 1.6) < .01); const hit = (s, i, weapon, head) => { s.eng.enemy = s.m.bots[i]; s.m.hitEnemy(0, weapon, 10, head); };
  hit(a, 2, FERRO, false); hit(b, 4, FERRO, true); pass(.3); assert.deepEqual(state(a), state(b)); assert.equal(b.m.bots[2].shield, 30); assert.ok(a.m.bots[4].hp < HEALTH);
  hit(a, 2, FERRO, true); hit(a, 2, FERRO, true); assert.ok(a.m.bots[2].dead > 0); pass(.3); assert.ok(b.m.bots[2].dead > 0); assert.deepEqual([a.m.kills, b.m.kills], [1, 0]); assert.equal(events[1].filter(e => e.name === 'kill' && e.theirs).length, 1); assert.match(a.m.score, /^Down .*\. Together$/); assert.equal(b.m.score.includes('Down'), false); pass(6); assert.deepEqual(state(a), state(b)); assert.ok(state(a).every(q => q.join() === '100,70,false,false'));
});
test('hits of both at the same moment, a baton and a frag: the bots stay the same on both sides', () => {
  const { sides: [a, b], pass } = pair(), hit = (s, i) => { s.eng.enemy = s.m.bots[i]; s.m.hitEnemy(0, FERRO, 10, true); }; hit(a, 0); hit(b, 0); pass(.2); for (const s of [a, b]) assert.ok(s.m.bots[0].hp >= 1 && !(s.m.bots[0].dead > 0), 'nobody saw it fall'); hit(b, 0); pass(.2); for (const s of [a, b]) assert.ok(s.m.bots[0].dead > 0 || s.m.bots[0].away > 0);
  const q = a.m.bots[6]; a.m.clubbed(q, { x: 1, z: 0 }); a.m.blast({ x: q.p.x - 1, y: .1, z: q.p.z }, {}); pass(1); const w = b.m.bots[6]; assert.deepEqual([w.hp, w.shield].map(Math.round), [q.hp, q.shield].map(Math.round)); assert.ok(q.shield < SHIELD - 40 || q.hp < HEALTH); assert.ok(Math.hypot(w.p.x - q.p.x, w.p.z - q.p.z) < .02); const hp = b.P.hp + b.P.shield; b.m.blast({ ...b.P.p, y: .1 }, { mate: true }); assert.equal(b.P.hp + b.P.shield, hp, 'their frag is harmless');
});
test('nonsense from the line changes nothing', () => {
  const { m } = alone(), was = JSON.stringify(m.bots.map(b => [b.hp, b.shield, b.dead, b.p])); for (const q of [null, {}, { i: 99, by: 'gun', weapon: 0 }, { i: -1, by: 'gun', weapon: 0 }, { i: '0', by: 'gun', weapon: 0 }, { i: 0, by: 'gun', weapon: 9 }, { i: 0, by: 'frag', n: 'x', down: true }, { i: 0, by: 'frag', n: null }, { i: 'length', by: 'baton', x: 1, z: 1 }, { i: 0, down: true }]) m.theirs(q); assert.equal(JSON.stringify(m.bots.map(b => [b.hp, b.shield, b.dead, b.p])), was); m.theirs({ i: 0, by: 'frag', n: 1e9 }); assert.ok(m.bots[0].hp > 1); assert.ok(V > 40);
});
