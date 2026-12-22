/* Whole runs without a screen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { Track } from '../js/modes/track.js';
import { Duel, Dodge } from '../js/modes/duel.js';
import { Hold } from '../js/modes/hold.js';
import { Precise } from '../js/modes/precise.js';
import { Balls, KIT, SMG, PISTOL } from '../js/modes/balls.js';
import { Free } from '../js/modes/free.js';
import { FEEL, SWAP, QUICK } from '../js/core/player.js';
import { floor, BLOCKS, HALF_X, HALF_Z, cast } from '../js/core/world.js';
import { defaultSettings, cleanSettings, upgrade, verticalFov } from '../js/core/settings.js';
import { taxTable } from '../js/core/tax.js';
import { rng } from '../js/core/util.js';
import { Bot, play } from './bot.mjs';

const idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] };
const fresh = (M = Free, o = {}) => { const e = new Engine(defaultSettings()); new M(e, { rand: rng(7), ...o }); return e; };
const go = (e, sec, input = {}, fps = 120) => { for (let i = 0; i < Math.round(sec * fps); i++) e.frame(1 / fps, { ...idle, ...input, pressed: i ? [] : input.pressed || [] }); return e.player; };

test('movement and look are the same at 30, 60, 144 and 500 frames a second', () => {
  const at = fps => { const e = fresh(); const script = [[.5, { ly: -1 }], [.5, { ly: -1, pressed: ['sprint'] }], [.5, { ly: -1, lx: .5, pressed: ['slide'] }], [.5, { lx: -1, rx: .6, pressed: ['jump'] }], [1, { ly: -1, rx: -.4, ry: .3, pressed: ['roll'] }]];
    for (const [s, i] of script) go(e, s, i, fps); const P = e.player; return [P.p.x, P.p.y, P.p.z, P.yaw, P.pitch]; };
  const want = at(240); for (const fps of [30, 60, 144, 500]) at(fps).forEach((v, i) => assert.ok(Math.abs(v - want[i]) < (fps === 30 ? .25 : .13), `${fps} fps, ${i}: ${v} vs ${want[i]}`));
});
test('look speed is what the settings say', () => {
  const S = defaultSettings(), e = fresh(); go(e, .5, { rx: 1 }); assert.ok(Math.abs(e.player.yaw - Math.PI * S.sensX * .5 / 180) < .01);
  const f = fresh(); go(f, 1, { held: { aim: true } }); const y = f.player.yaw; go(f, .5, { rx: 1, held: { aim: true } }); assert.ok(Math.abs(f.player.yaw - y - Math.PI * S.sensX * S.sensAds * .5 / 180) < .01);
});
test('jump, sprint, slide, roll do what they promise', () => {
  const e = fresh(), P = e.player, y = P.p.y; let top = 0; e.frame(1 / 240, { ...idle, pressed: ['jump'] }); for (let i = 0; i < 240; i++) { e.frame(1 / 240, idle); top = Math.max(top, P.p.y - y); } assert.ok(Math.abs(top - FEEL.jump) < .03, `${top}`); assert.ok(P.grounded);
  go(e, .6, { lx: 1 }); assert.ok(Math.abs(P.speed - FEEL.jog) < .05); const s = fresh(); go(s, .6, { ly: -1, pressed: ['sprint'] }); assert.ok(Math.abs(s.player.speed - FEEL.sprint) < .05, `${s.player.speed}`);
  go(s, .1, { ly: -1, pressed: ['slide'] }); assert.equal(s.player.state, 'slide'); assert.ok(s.player.speed > FEEL.sprint); go(s, 1.2, { ly: -1 }); assert.equal(s.player.state, 'run');
  const r = fresh(), x = r.player.p.x; go(r, .2, { lx: 1, pressed: ['roll'] }); assert.ok(r.player.dodging); go(r, .5); const d = r.player.p.x - x; assert.ok(d > 3.5 && d < 5.5, `${d}`);
});
test('a press in the air is kept for the landing', () => { const e = fresh(); go(e, .6, { ly: -1, pressed: ['sprint'] }); go(e, .6, { ly: -1, pressed: ['jump'] }); assert.ok(!e.player.grounded); go(e, .25, { ly: -1, pressed: ['slide'] }); assert.equal(e.player.state, 'slide'); });
test('the crouch button slides only out of a sprint, otherwise it crouches and stands up', () => {
  for (const i of [{}, { ly: -1 }, { lx: 1 }]) { const e = fresh(), P = e.player; go(e, .5, i); go(e, .5, { ...i, pressed: ['slide'] }); assert.equal(P.state, 'run'); assert.equal(P.low, 1); assert.ok(P.tall < 1.15); assert.ok(P.speed <= FEEL.crouch + .01); go(e, .5, { ...i, pressed: ['slide'] }); assert.equal(P.low, 0); }
  const e = fresh(), P = e.player; go(e, .6, { ly: -1, pressed: ['sprint'] }); go(e, .1, { ly: -1, pressed: ['slide'] }); assert.equal(P.state, 'slide'); go(e, 1.1, { ly: -1 }); assert.equal(P.state, 'run'); assert.ok(P.low > .5, 'gets up, not at once'); go(e, .6, { ly: -1 }); assert.equal(P.low, 0); assert.ok(P.speed > FEEL.jog, 'and runs on');
});
test('a stance change is finished before the next: down, then up, in the time of both', () => {
  const e = fresh(), P = e.player; go(e, .05, { pressed: ['slide'] }); go(e, .1, { pressed: ['slide'] }); assert.ok(P.low > .4, 'still going down after the second press'); let top = 0, t = .15; for (; P.low > 0 && t < 2; t += 1 / 120) { e.frame(1 / 120, idle); top = Math.max(top, P.low); } assert.ok(top > .95); assert.ok(Math.abs(t - FEEL.crouchIn - FEEL.crouchOut) < .04, `${t}`);
});
test('nothing heavy is instant: jump, landing, swap, shot after a sprint', () => {
  const at = (e, input, done) => { let t = 0; for (; t < 3; t += 1 / 240) { e.frame(1 / 240, { ...idle, ...input, pressed: t ? [] : input.pressed || [] }); if (done(e.player)) return t; } return Infinity; };
  let e = fresh(); const up = at(e, { pressed: ['jump'] }, P => !P.grounded); assert.ok(up > .05 && up < .1, `${up}`); at(e, {}, P => P.grounded); assert.ok(at(e, { pressed: ['jump'] }, P => !P.grounded) > FEEL.landing, 'the second jump waits for the legs');
  e = fresh(); const s = at(e, { pressed: ['swap'] }, P => P.weapon === 1); assert.ok(s > .15 && s < SWAP); assert.ok(at(e, { held: { fire: true }, pressed: ['fire'] }, P => P.shots) > .2);
  e = fresh(); go(e, .6, { ly: -1, pressed: ['sprint'] }); const f = at(e, { ly: -1, held: { fire: true }, pressed: ['fire'] }, P => P.shots); assert.ok(f > .1 && f < .25, `${f}`); e = fresh(); assert.ok(at(e, { held: { fire: true }, pressed: ['fire'] }, P => P.shots) < .02, 'a ready weapon fires at once');
});
test('the other shoulder: the camera crosses, the reticle stays on its point', () => {
  const e = fresh(), P = e.player; go(e, .3); Object.assign(e, { enemy: null }); go(e, .1); const c = e.cam, d = e.depth(), at = { x: c.x + c.f.x * d, z: c.z + c.f.z * d }; go(e, .5, { pressed: ['shoulder'] }); assert.equal(P.side, -1); const n = e.cam, k = (at.z - n.z) / n.f.z, x = n.x + n.f.x * k; assert.ok(n.x < c.x - 1, 'moved'); assert.ok(Math.abs(x - at.x) < .12, `${x} vs ${at.x}`); go(e, .5, { pressed: ['shoulder'] }); assert.equal(P.side, 1);
});
test('recoil lifts the aim and gives it back', () => { const e = fresh(), P = e.player; go(e, .3); const p = P.pitch; go(e, .5, { held: { fire: true } }); assert.ok(P.punch.y > .004); go(e, 1); assert.ok(Math.abs(P.punch.y) < 1e-4 && P.pitch === p); });
test('reload and weapon swap do not stop the legs', () => { for (const a of ['reload', 'swap', 'fire']) { const e = fresh(); go(e, .5, { lx: 1 }); go(e, .1, { lx: 1, pressed: [a] }); assert.ok(e.player.speed > FEEL.jog - .1); } });
test('nobody gets into a wall or a block, and the camera stays inside', () => {
  const R = rng(3), e = fresh(), P = e.player; for (let i = 0; i < 400; i++) { go(e, .2, { lx: R() * 2 - 1, ly: R() * 2 - 1, rx: R() * 2 - 1, ry: R() - .5, pressed: [['jump', 'roll', 'slide', 'sprint', 'shoulder'][Math.floor(R() * 5)]] }, 60);
    const { p } = P, c = e.view().cam; for (const v of [p.x, p.y, p.z, c.x, c.y, c.z]) assert.ok(Number.isFinite(v)); assert.ok(Math.abs(p.x) < HALF_X && Math.abs(p.z) < HALF_Z && p.y > floor(p.x, p.z) - .01);
    for (const b of BLOCKS) { assert.ok(!(p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && p.y < b.y1 - .31), 'body in a block'); assert.ok(!(c.x > b.x0 && c.x < b.x1 && c.z > b.z0 && c.z < b.z1 && c.y < b.y1), 'camera in a block'); }
    assert.ok(Math.abs(c.x) < HALF_X && Math.abs(c.z) < HALF_Z && c.y > floor(c.x, c.z), `camera ${c.x} ${c.y} ${c.z} floor ${floor(c.x,c.z)} far ${c.far} player ${p.x} ${p.y} ${p.z} ${P.state}`); }
});
test('the buoy never rests, at any level', () => {
  for (const level of [0, 4, 10]) { const e = fresh(Track, { level }); let still = 0, worst = 0, path = 0; for (let i = 0; i < 60 * 60; i++) { e.mode.diff.level = level; const b = e.enemy.p, o = { ...b }; e.frame(1 / 60, { ...idle, lx: Math.sin(i / 90) }); const d = Math.hypot(b.x - o.x, b.z - o.z); path += d; still = d * 60 < .3 ? still + 1 / 60 : 0; worst = Math.max(worst, still); }
    assert.ok(worst < .7, `level ${level}: rested ${worst}`); assert.ok(path / 60 > e.mode.tune.speed * .6, `level ${level}: ${path / 60} m/s`); }
});
test('tracking: a careful player gets through and climbs, a deaf one is told so', () => {
  const good = play(fresh(Track), new Bot()); assert.ok(good.counts.ok >= 15, JSON.stringify(good.counts)); assert.ok(good.level > 2, `${good.level}`);
  const t = taxTable([good.tax]); assert.ok(t.baseline > 75, `${t.baseline}`); assert.ok(t.rows.filter(r => r.enough).length >= 3, JSON.stringify(t.rows));
  const deaf = play(fresh(Track, { level: 3 }), new Bot({ obey: false, skill: .05 })); assert.equal(deaf.counts.ok, 0); assert.ok(deaf.counts.late > 8); assert.ok(deaf.level < 1);
});
test('tracking: the thumb that slips on one button is found', () => {
  const ten = o => taxTable(Array.from({ length: 10 }, (_, i) => play(fresh(Track, { level: 1, rand: rng(i + 1) }), new Bot({ skill: .6, ...o })).tax)).rows, bad = ten({ slip: { swap: .4 } });
  const of = id => bad.find(r => r.id === id); assert.ok(of('swap').sure && of('swap').tax > of('reload').tax + 8, JSON.stringify(bad));   // a slide is dear by itself: the camera really drops
  const fine = ten({}).filter(r => r.id === 'swap' || r.id === 'reload'); assert.ok(fine.every(r => Math.abs(r.tax) < 10), 'harmless buttons cost next to nothing: ' + JSON.stringify(fine));
});
test('duel: standing still is punished, moving at the lowest level is safe from bursts', () => {
  const still = play(fresh(Duel), new Bot({ move: false, dodge: false, shoot: false })), run = play(fresh(Duel), new Bot({ dodge: false, shoot: false }));
  assert.ok(still.falls >= 3, `falls ${still.falls}`); assert.ok(run.taken < still.taken * .5, `${run.taken} vs ${still.taken}`);
});
test('duel: a good player wins, dodges waves and is measured', () => {
  const r = play(fresh(Duel, { level: 3 }), new Bot()); assert.ok(r.kills > 5, JSON.stringify(r)); assert.ok(r.dodged > 0); assert.ok(r.peak > 4); assert.ok(taxTable([r.tax]).baseline > 40);
});
test('waves: jump saves from the low one, a slide from the high one', () => {
  const hit = (kind, action, when) => { const e = fresh(Duel), m = e.mode; go(e, 3.2, { ly: -.6 }); m.wait = 99; const P = e.player; m.shots = []; m.taken = 0; m.waves = [{ kind, x: P.p.x, z: P.p.z - 9, r: .6, done: false }]; let done = false; for (let i = 0; i < 180; i++) { const w = m.waves[0], left = w ? Math.hypot(P.p.x - w.x, P.p.z - w.z) - w.r : 9, now = action && !done && left < when; if (now) done = true; e.frame(1 / 120, { ...idle, ly: -.8, pressed: now ? [action] : [] }); } return m.taken; };
  assert.equal(hit('low'), 1); assert.equal(hit('high'), 1); assert.equal(hit('low', 'jump', 3), 0); assert.equal(hit('high', 'slide', 3), 0); assert.equal(hit('high', 'roll', 3), 0);
});
test('plain tracking: a steady hand scores high and climbs, a poor one does not', () => { const a = play(fresh(Hold), new Bot()), b = play(fresh(Hold), new Bot({ skill: .3 })); assert.ok(a.share > .75 && a.level > 3, JSON.stringify(a)); assert.ok(b.share < .5 && b.level < 1); });
test('precise shots: balls never rest, hits and misses are counted, an ignored ball leaves', () => {
  const a = play(fresh(Precise), new Bot()); assert.ok(a.hits > 25 && a.hits <= a.fired && a.pace < 2, JSON.stringify(a)); const b = play(fresh(Precise), new Bot({ shoot: false, skill: .1 })); assert.equal(b.fired, 0); assert.ok(b.lost > 8);
  const e = fresh(Precise, { level: 0 }); go(e, 3.2); let slow = 9; for (let i = 0; i < 240; i++) { const p = { ...e.enemy.p }, was = e.enemy; e.frame(1 / 60, idle); if (was === e.enemy && e.enemy.pop > .8 && !(e.enemy.dead > 0)) slow = Math.min(slow, Math.hypot(e.enemy.p.x - p.x, e.enemy.p.y - p.y, e.enemy.p.z - p.z) * 60 > .02 ? 1 : 0); } assert.equal(slow, 1);
  const f = fresh(Precise), P = f.player; go(f, 3.3); P.pitch = -.8; go(f, .1, { pressed: ['fire'] }); assert.equal(f.mode.fired, 1); assert.equal(f.mode.hits, 0);
});
test('a reload with rounds left is quicker; in the balls nothing reloads by itself', () => {
  const at = (e, input, done) => { let t = 0; for (; t < 4; t += 1 / 240) { e.frame(1 / 240, { ...idle, ...input, pressed: t ? [] : input.pressed || [] }); if (done(e.player)) return t; } return Infinity; };
  const time = left => { const e = fresh(Balls), P = e.player; go(e, 3.2); P.ammo[PISTOL] = left; return at(e, { pressed: ['reload'] }, P => P.ammo[PISTOL] === KIT[PISTOL].mag); }, full = KIT[PISTOL].reload;
  assert.ok(Math.abs(time(0) - full) < .02); assert.ok(Math.abs(time(2) - full * QUICK) < .02);
  const e = fresh(Balls), P = e.player; go(e, 3.2); go(e, .1, { pressed: ['reload'] }); assert.equal(P.reload, 0, 'a full magazine is left alone'); P.ammo[PISTOL] = 0; go(e, .5, { held: { fire: true }, pressed: ['fire'] }); assert.equal(P.reload, 0); assert.equal(P.dry, 1);
});
test('balls: whoever uses the buttons pops them, whoever does not is stuck', () => {
  let corners = 0, peeked = 0; for (let i = 1; i < 7; i++) { const r = play(fresh(Balls, { rand: rng(i) }), new Bot()); assert.ok(r.hits > r.balls * .75, JSON.stringify(r)); assert.ok(r.quicks > 2 && r.dry < 4, JSON.stringify(r)); corners += r.corners; peeked += r.peeked; }
  assert.ok(corners > 20 && peeked > corners * .7, `${peeked} of ${corners}`);
  const lazy = play(fresh(Balls), new Bot({ buttons: false })); assert.ok(lazy.hits <= KIT[PISTOL].mag && lazy.lost > 8, JSON.stringify(lazy));
});
test('the wrong weapon does nothing; a pillar goes away with its ball and with the run', () => {
  const e = fresh(Balls), m = e.mode; go(e, 3.2); const hp = e.enemy.hp; m.hitEnemy(99, SMG); assert.equal(e.enemy.hp, hp); assert.equal(m.wrong, 1); m.hitEnemy(99, PISTOL); assert.equal(m.hits, 1);
  let ok = 0; for (let i = 0; i < 40; i++) { const e = fresh(Balls, { rand: rng(i) }), m = e.mode; e.player.yaw = i; go(e, .1); if (!m.hide()) continue; ok++; const { b } = m.cover, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, wall = () => cast(x - 1.5, b.y0 + 1.5, z, 1, 0, 0, 1.5, 0, false) < 1.4; assert.ok(wall()); i % 2 ? m.end(e.enemy, 1) : fresh(); assert.ok(!wall()); }
  assert.ok(ok > 30, `${ok} of 40`);
});
test('dodge: whoever stands gets hit, whoever moves mostly does not', () => { const a = play(fresh(Dodge), new Bot({ shoot: false })), b = play(fresh(Dodge), new Bot({ move: false, dodge: false, shoot: false })); assert.ok(b.taken > a.taken * 3 && b.falls > 2, `${a.taken} ${b.taken}`); assert.ok(a.dodged > 25); });
test('a shell hurts inside its circle only, and a roll goes through', () => {
  const hit = (dx, input = {}) => { const e = fresh(Duel), m = e.mode; go(e, 3.2); m.wait = 99; m.shots = []; m.taken = 0; const { p } = e.player; m.zones = [{ x: p.x + dx, z: p.z, t: .5, time: .7 }]; go(e, .3, input); return m.taken; };
  assert.equal(hit(0), 1); assert.equal(hit(2.6), 0); assert.equal(hit(0, { lx: 1, pressed: ['roll'] }), 0);
});
test('rays and settings', () => {
  assert.ok(Math.abs(cast(0, 1, 11, 1, 0, 0, 99) - 12.5) < 9); assert.ok(Math.abs(cast(0, .5, 11, 1, 0, 0, 99) - 5.9) < 1e-6);
  const s = cleanSettings({ fov: 999, sensX: 'x', invertY: true, junk: 1 }); assert.equal(s.fov, 110); assert.equal(s.sensX, defaultSettings().sensX); assert.deepEqual(upgrade({ sensX: 200, sensY: 90 }), { sensY: 90 }); assert.equal(s.invertY, true); assert.equal('junk' in s, false); assert.deepEqual(cleanSettings(null), defaultSettings());
  assert.ok(Math.abs(verticalFov(90) * 180 / Math.PI - 58.7) < .1);
});
