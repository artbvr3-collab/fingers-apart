/* node --test tests/bout.test.mjs   the three contests for two (notes/bouts.md): the record by itself, then both sides in one process with a line of 100 ms between them. No Chrome. */
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { apply, champion, cleanBout, cleanOp, freshBout, landing, BANK, DRILL, LIFT, READY, REST, ROUNDS, SEEK, OVER, FAR, LATE } from '../js/core/bout.js';
import { Engine } from '../js/core/engine.js'; import { Bout } from '../js/modes/bout.js'; import { freshMatch } from '../js/modes/versus.js'; import { freshRules } from '../js/core/room.js'; import { Mate, pack } from '../js/core/mate.js'; import { defaultSettings } from '../js/core/settings.js'; import { MARROW } from '../js/core/marrow.js'; import { VANTRY } from '../js/core/vantry.js'; import { ARK } from '../js/core/ark.js';
const H = 1 / 60, LINE = .1, IDLE = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }, run = (l, ...ops) => ops.reduce((l, op) => { const q = apply(l, typeof op === 'string' ? { do: op } : op); assert.ok(q, JSON.stringify(op)); return q; }, l), fell = who => ({ do: 'fell', who });

test('front line: every duel moves the front; three more than the other one break through; both down is nobody’s', () => {
  let l = run(freshBout('front', 5), 'go', fell('guest'), 'settle'); assert.deepEqual([l.front, l.host, l.won], [1, 1, 'host']); assert.equal(apply(l, fell('host')), null, 'decided is decided'); l = run(l, 'next', 'go', fell('host'), fell('guest'), 'settle'); assert.deepEqual([l.front, l.won], [1, 'draw']);
  l = run(l, 'next', 'go', fell('host'), 'settle', 'next'); assert.equal(l.front, 0); for (let i = 0; i < FAR; i++) { assert.equal(champion(l), null); l = run(l, ...(l.phase === 'ready' ? [] : ['next']), 'go', fell('host'), 'settle'); } assert.equal(champion(l), 'guest'); l = run(l, 'next'); assert.equal(l.phase, 'over'); const n = l.n; l = run(l, 'anew'); assert.deepEqual([l.phase, l.front, l.guest, l.game, l.n], ['ready', 0, 0, 2, n + 1]);
  const late = run({ ...freshBout('front', 5), no: LATE + 1 }, 'go', fell('guest'), 'settle'); assert.equal(late.front, 2);
});
test('last lift: a row is worth more and more, whoever falls loses it all, only what went down counts', () => {
  let l = run(freshBout('lift', 9), 'go', fell('guest'), fell('guest'), fell('guest'), fell('guest')); assert.equal(l.carry.host, 1 + 2 + 3 + 3); assert.equal(apply(l, { do: 'bank', who: 'host' }), null, 'no lift'); l = run(l, fell('host')); assert.deepEqual([l.carry, l.streak], [{ host: 0, guest: 10 }, { host: 0, guest: 1 }]);
  l = run(l, 'lift', { do: 'bank', who: 'guest' }); assert.deepEqual([l.guest, l.carry.guest, l.streak.guest], [10, 0, 0]); assert.equal(apply(l, { do: 'bank', who: 'guest' }), null); l = run({ ...l, carry: { host: 0, guest: BANK } }, { do: 'bank', who: 'guest' }); assert.deepEqual([l.phase, champion(l)], ['over', 'guest']);
  const swap = run(freshBout('lift', 9), 'go', fell('guest'), fell('guest'), { ...fell('guest') }, fell('host'), { do: 'fell', who: 'guest', both: true }); assert.deepEqual(swap.carry, { host: 1, guest: 7 }, 'each gets what the other one had, and one for the fall');
  let at = 0; const met = new Set(); for (let no = 1; no < 40; no++) { const to = landing(9, no, at); assert.notEqual(to, at); met.add(at = to); } assert.equal(met.size, 3);
});
test('the drill: only the one who attacks sets it, only the other one stops it; sides change, but not after a draw', () => {
  let l = run(freshBout('drill', 3), 'go'); assert.equal(apply(l, { do: 'set', who: 'guest', at: 'a' }), null); assert.equal(apply(l, { do: 'set', who: 'host', at: 'x' }), null); assert.equal(apply(l, 'open'), null); l = run(l, { do: 'set', who: 'host', at: 'b' }); assert.equal(apply(l, { do: 'late' }), null); assert.equal(apply(l, { do: 'stop', who: 'host' }), null);
  assert.deepEqual([run(l, { do: 'open' }).won, run(l, { do: 'stop', who: 'guest' }).won, run(freshBout('drill', 3), 'go', 'late').won], ['host', 'guest', 'guest']); assert.equal(run(l, 'open', 'next').attack, 'guest'); assert.equal(run(l, fell('host'), fell('guest'), 'settle', 'next').attack, 'host'); assert.equal(run(l, 'open', 'next').drill, null);
  l = { ...freshBout('drill', 3), host: ROUNDS - 1 }; assert.equal(run(l, 'go', fell('guest'), 'settle', 'next').phase, 'over');
});
test('what comes over the line is looked at: nonsense is no record, and a guest speaks only for themself', () => {
  const l = run(freshBout('lift', 9), 'go', fell('guest'), 'lift'); assert.deepEqual(cleanBout(JSON.parse(JSON.stringify(l))), l); for (const bad of [null, {}, { ...l, n: -1 }, { ...l, kind: 'x' }, { ...l, phase: 'x' }, { ...l, lift: { no: 1, at: 7, here: true } }, { ...l, carry: { host: '1', guest: 0 } }, { ...l, fell: ['x'] }, { ...l, attack: 'x' }, { ...l, front: 9 }]) assert.equal(cleanBout(bad), null);
  assert.deepEqual(cleanOp({ do: 'fell', who: 'host', both: true }), { do: 'fell', who: 'guest' }); for (const no of ['go', 'settle', 'open', 'late', 'anew', '__proto__', 'constructor']) assert.equal(cleanOp({ do: no }), null); assert.equal(apply(l, { do: 'constructor' }), null);
});

/* two players and the line between them; `gone`: nothing arrives */
function pair(place, rules = {}) {
  let t = 100; const g = { gone: false }, mail = [], events = [[], []], sides = [0, 1].map(i => { const eng = new Engine(defaultSettings()), mate = new Mate(), m = new Bout(eng, { place, rules: { ...freshRules(), arrow: false, ...rules }, seed: 5, side: i ? 1 : -1, mate, level: 0, status: () => g.gone ? 'away' : '', ping: () => 200, match: freshMatch(), say: q => mail.push({ at: t + LINE, to: 1 - i, word: JSON.parse(JSON.stringify(q)) }) }); return { eng, mate, m, P: eng.player, input: IDLE }; });
  const go = (sec, each) => { for (let n = Math.round(sec / H); n > 0; n--) { t += H; sides.forEach((s, i) => mail.push({ at: t + LINE, to: 1 - i, list: pack(s.P, t, { life: s.m.life }) }));
    for (const w of mail.splice(0)) if (w.at > t) mail.push(w); else if (!g.gone) { const s = sides[w.to]; if (w.list) s.mate.take(w.list, t); else if (w.word.k === 'hurt') s.m.harmed(w.word); else if (w.word.k === 'took') s.m.took(w.word); else if (w.word.k === 'bout') s.m.heard(w.word); }
    sides.forEach((s, i) => { s.mate.step(H, t); s.eng.frame(H, { ...IDLE, ...s.input }); events[i].push(...s.eng.events.splice(0)); s.input = IDLE; }); each?.(); } };
  /* i shoots the other one dead, as the line tells it */
  const kill = i => { const a = sides[i], b = sides[1 - i]; for (let k = 0; k < 3; k++) a.m.say({ k: 'hurt', life: b.m.life, by: 'gun', weapon: 1, head: true }); }, until = (what, sec, name) => { for (let i = 0; i < sec / .1; i++) { if (what()) return; go(.1); } assert.fail(`never: ${name}`); };
  const put = (i, [x, v, y]) => { const { P, eng } = sides[i]; Object.assign(P.p, { x, y, z: -v }); P.v = { x: 0, y: 0, z: 0 }; eng.snap(); }, hold = (i, sec) => { let first = true; go(sec, () => { sides[i].input = { held: { reload: true }, pressed: first ? ['reload'] : [] }; first = false; }); };
  const same = () => assert.deepEqual(sides[0].m.bout, sides[1].m.bout); return Object.assign(g, { sides, events, go, kill, until, put, hold, same, count: (i, name) => events[i].filter(e => e.name === name).length, said: i => events[i].filter(e => e.name === 'bout').map(e => e.text) });
}
const near = (P, [x, v, y]) => Math.hypot(P.p.x - x, P.p.z + v, P.p.y - y) < .4;

test('front line: both stand still until it begins; the one who wins goes on to the next part, the shutters are down', () => {
  const g = pair('marrow'), [a, b] = g.sides, { parts } = MARROW.bout; g.go(1, () => { a.input = { ly: -1, held: { sprint: true }, pressed: ['jump'] }; }); assert.ok(near(a.P, parts[2].host) && near(b.P, parts[2].guest), JSON.stringify([a.P.p, b.P.p, a.m.t])); assert.ok(a.m.t < 0); g.kill(0); g.go(1); assert.equal(b.P.hp, 100, 'nobody is hurt before');
  g.until(() => a.m.bout.phase === 'fight' && b.m.bout.phase === 'fight', READY + 2, 'fight'); assert.ok(a.m.t >= 0 && b.m.t >= 0); assert.ok(a.m.level.gates.filter(q => !q.id.startsWith('start') && q.id !== 'exit').every(q => q.k < .6), 'shut'); assert.ok(a.m.level.gates.find(q => q.id === 'start').k < .1);
  g.kill(0); g.go(1); g.same(); assert.deepEqual([a.m.bout.front, a.m.bout.won], [1, 'host']); assert.equal(g.count(0, 'kill'), 1); assert.ok(b.P.down > 0, 'stays down'); assert.ok(g.said(0).includes('Forward') && g.said(1).includes('Back')); g.kill(1); g.go(.5); assert.equal(a.P.hp, 100, 'nor after');
  g.go(REST); assert.equal(a.m.bout.phase, 'ready'); assert.ok(near(a.P, parts[3].host) && near(b.P, parts[3].guest), JSON.stringify([a.P.p, b.P.p])); assert.ok(b.P.down <= 0 && b.P.hp === 100 && b.P.shield === 70); assert.match(a.m.lines, /you 2, friend 4/); assert.match(b.m.lines, /you 4, friend 2/);
  for (let k = 0; k < 2; k++) { g.until(() => a.m.bout.phase === 'fight', 8, 'fight'); g.go(.3); g.kill(0); g.go(1); } g.until(() => b.m.bout.phase === 'over', 6, 'over'); assert.match(a.m.intro, /You win/); assert.match(b.m.intro, /You lose/); g.until(() => b.m.bout.game === 2, OVER + 1, 'the next match'); g.go(.5); g.same(); assert.ok(near(a.P, parts[2].host)); assert.equal(a.m.bout.front, 0);
});
test('front line: both within half a second is a draw; after a while an arrow leads them to each other', () => {
  const g = pair('marrow'), [a, b] = g.sides; g.until(() => b.m.bout.phase === 'fight', 6, 'fight'); g.go(SEEK - 2); assert.equal(a.m.way, null); g.go(3); assert.ok(a.m.way && b.m.way); g.kill(0); g.kill(1); g.go(1); g.same(); assert.equal(a.m.bout.won, 'draw'); assert.equal(a.m.bout.front, 0);
});
test('last lift: trophies, the lift comes when it was said, a held button sends them down; whoever falls gets up elsewhere', () => {
  const g = pair('vantry'), [a, b] = g.sides, { lifts } = VANTRY.bout; g.until(() => b.m.bout.phase === 'fight', 6, 'fight'); g.go(.5); g.kill(1); g.go(1); g.same(); assert.deepEqual(a.m.bout.carry, { host: 0, guest: 1 }); g.go(2.5); assert.ok(a.P.down <= 0 && a.P.hp === 100); g.go(.3); g.kill(1); g.go(3.5); assert.equal(b.m.bout.carry.guest, 3); assert.match(b.m.lines, /You 0 \+ 3/);
  assert.ok(!b.m.bout.lift.here); assert.equal(b.m.way.name, 'Main hall'); g.until(() => b.m.bout.lift.here, LIFT.away, 'the lift'); const [x, v, y] = lifts[b.m.bout.lift.at]; g.put(1, [x + 1.7, v, y]); g.go(.3); assert.equal(b.m.target?.id, 'lift'); g.hold(1, .1); g.go(.3); assert.equal(b.m.bout.carry.guest, 3, 'a short press is a reload'); g.hold(1, LIFT.hold + .6); g.go(.4); g.same(); assert.deepEqual([a.m.bout.guest, a.m.bout.carry.guest], [3, 0]);
  g.until(() => a.m.bout.lift.no === 2, LIFT.stay + 2, 'the next one'); assert.notEqual(a.m.bout.lift.at, 0); g.go(.3); g.same();
});
test('last lift: both walk out of their ends by themselves, in the first match and in the next one', () => {
  const g = pair('vantry'), { sides } = g, out = [s => s.P.p.z < -1.5, s => s.P.p.z > VANTRY.yard.z + 4.3], gate = (s, id) => s.m.level.gates.find(q => q.id === id);
  for (const game of [1, 2]) {
    g.until(() => sides.every(s => s.m.bout.phase === 'ready' && s.m.bout.game === game), OVER + 2, 'ready'); g.go(1); for (const s of sides) assert.ok(gate(s, 'start').k < .6 && gate(s, 'exit').k < .6, `match ${game}: shut before it begins`);
    g.until(() => sides.every(s => s.m.bout.phase === 'fight'), READY + 2, 'fight'); g.go(2.5, () => { for (const s of sides) s.input = { ly: -1 }; });
    sides.forEach((s, i) => { assert.ok(out[i](s), `match ${game}, ${i ? 'guest' : 'host'} is still in: ${JSON.stringify(s.P.p)}`); assert.ok(gate(s, 'start').k === 1 && gate(s, 'exit').k === 1, 'both see both doors open'); });
    if (game === 1) { sides[0].m.adopt({ ...sides[0].m.bout, host: BANK, phase: 'over', n: sides[0].m.bout.n + 1 }); sides[0].m.tell(); g.until(() => sides[1].m.bout.phase === 'over', 2, 'over'); }
  }
});
test('the drill: the one who attacks sets it, it works by itself, the other one stops it; next round the sides are changed', () => {
  const g = pair('ark'), [a, b] = g.sides, { cells, attack, defend } = ARK.bout, beside = c => [c.at[0] + (c.at[0] < 0 ? 1.6 : -1.6), c.at[1], 0]; g.until(() => b.m.bout.phase === 'fight', 6, 'fight'); assert.ok(near(a.P, attack) && near(b.P, defend)); g.put(1, beside(cells[0])); g.go(.3); assert.equal(b.m.target, null);
  g.put(1, defend); g.put(0, beside(cells[0])); g.go(.3); assert.equal(a.m.target?.id, 'a'); g.hold(0, DRILL.set + .5); g.go(.3); g.same(); assert.equal(b.m.bout.drill, 'a'); assert.ok(Math.abs(a.m.clock - b.m.clock) < .3); assert.equal(b.m.way.name, 'Cell A'); g.put(0, attack); g.put(1, beside(cells[0])); g.hold(1, DRILL.stop + .5); g.go(.3); g.same(); assert.deepEqual([a.m.bout.guest, a.m.bout.why], [1, 'stop']);
  g.until(() => a.m.bout.phase === 'fight' && b.m.bout.phase === 'fight', REST + READY + 2, 'the next round'); assert.ok(near(b.P, attack) && near(a.P, defend)); g.put(1, beside(cells[1])); g.go(.2); g.hold(1, DRILL.set + .5); g.go(DRILL.work + .5); g.same(); assert.deepEqual([a.m.bout.guest, a.m.bout.why], [2, 'open']);
  g.until(() => a.m.bout.phase === 'fight', REST + READY + 2, 'the third'); g.go(DRILL.limit + .5); assert.deepEqual([a.m.bout.why, a.m.bout.won], ['late', 'guest']);
});
test('the host waits for a friend who is away, and the duel begins anew when they are back', () => {
  const g = pair('ark'), [a, b] = g.sides; g.until(() => b.m.bout.phase === 'fight', 6, 'fight'); g.gone = true; g.go(DRILL.limit + 5); assert.equal(a.m.bout.phase, 'fight'); assert.equal(a.m.bout.host + a.m.bout.guest, 0); g.gone = false; a.m.joined(); b.m.joined(); g.go(.5); g.same(); assert.equal(a.m.bout.phase, 'ready'); assert.ok(near(a.P, ARK.bout.attack)); g.until(() => b.m.bout.phase === 'fight', 6, 'again');
});
test('whoever jumps over the side of the ship has lost the duel, in a plain duel it is a point', () => {
  const g = pair(MARROW.id), { sides: [a, b] } = g; g.until(() => a.m.bout.phase === 'fight' && b.m.bout.phase === 'fight', 6, 'the fight'); g.put(1, [13, 23, -1]); g.until(() => a.m.bout.won !== null && b.m.bout.won !== null, 4, 'decided'); assert.equal(b.m.bout.won, 'host'); g.same();
});
