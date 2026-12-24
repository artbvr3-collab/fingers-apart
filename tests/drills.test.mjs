/* Turnaround, Circuit, Near and far: several balls at once, on more than one side. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { Turnaround, Circuit, Range, CIRCLE, TURNS } from '../js/modes/drills.js';
import { Balls, KIT, SMG, PISTOL } from '../js/modes/balls.js';
import { BLOCKS, HALF_X, HALF_Z } from '../js/core/world.js';
import { defaultSettings } from '../js/core/settings.js';
import { rng, wrap } from '../js/core/util.js';
import { Bot, play } from './bot.mjs';

const idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] };
const fresh = (M, o = {}) => { const e = new Engine(defaultSettings()); new M(e, { rand: rng(7), ...o }); return e; };
const go = (e, sec, input = {}, fps = 120) => { for (let i = 0; i < Math.round(sec * fps); i++) e.frame(1 / fps, { ...idle, ...input, pressed: i ? [] : input.pressed || [] }); return e.player; };
const way = (a, b) => Math.atan2(b.x - a.x, a.z - b.z), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

for (const M of [Turnaround, Circuit, Range]) test(`${M.name}: a good player pops most of them, a poor one fewer, whoever leaves the buttons alone is stuck`, () => {
  const sum = (o, level) => [1, 2, 3].map(i => play(fresh(M, { rand: rng(i), level }), new Bot(o))).reduce((s, r) => { for (const k of ['hits', 'balls', 'dry', 'level']) s[k] = (s[k] || 0) + r[k]; return s; }, {});
  const good = sum({}, 0), poor = sum({ skill: .3 }, 2), lazy = sum({ buttons: false }, 0); assert.ok(good.hits > good.balls * .75 && good.dry < 6, JSON.stringify(good)); assert.ok(poor.hits < good.hits * .8 && poor.level < good.level, JSON.stringify(poor)); assert.ok(lazy.hits < good.hits * .4, JSON.stringify(lazy));
});
test('nothing is in the air during the countdown; then balls keep moving, stay in the pool and leave in time', () => {
  for (const M of [Turnaround, Circuit, Range]) { const e = fresh(M, { level: 5 }); go(e, 2.9); assert.equal(e.flock.length, 0); assert.equal(e.enemy, null); let seen = 0; const bot = new Bot({ shoot: false }), born = new Map();
    for (let i = 0; i < 60 * 60; i++) { e.frame(1 / 60, bot.input(e, 1 / 60)); for (const b of e.flock) { seen++; if (!born.has(b)) born.set(b, i); assert.ok(Math.abs(b.p.x) < HALF_X && Math.abs(b.p.z) < HALF_Z); assert.ok((i - born.get(b)) / 60 < 13, 'gone after a while'); } } assert.ok(seen > 500, `${M.name} ${seen}`); }
});
test('one shot pops one ball, the others stay; the wrong gun does nothing', () => {
  const e = fresh(Turnaround), m = e.mode; go(e, 3.4); assert.equal(e.flock.length, 2); const [a, b] = e.flock; assert.equal(a.gun, PISTOL); assert.ok(e.flock.includes(e.enemy)); e.enemy = a; m.hitEnemy(99, SMG); assert.equal(m.wrong, 1); assert.equal(e.flock.length, 2); m.hitEnemy(99, PISTOL); assert.deepEqual(e.flock, [b]); assert.equal(m.hits, 1); go(e, .1); assert.equal(e.enemy, b);
  assert.equal(new Engine(defaultSettings()).flock, null); assert.equal(fresh(Balls).flock, null);
});
test('the reticle takes the ball it is on, also when another one is nearer', () => {
  const e = fresh(Turnaround); go(e, 3.4); for (const b of e.flock) { const c = e.cam, x = b.p.x - c.x, y = b.p.y - c.y, z = b.p.z - c.z, l = Math.hypot(x, y, z); e.cam = { ...c, f: { x: x / l, y: y / l, z: z / l } }; e.lookFlock(); assert.equal(e.enemy, b); assert.ok(e.on && e.valid); }
});
test('turnaround: the next side is behind, with the other gun; the arrow names it and goes when it is in view', () => {
  let n = 0, wide = 0, swaps = 0; for (let s = 1; s < 5; s++) { const e = fresh(Turnaround, { rand: rng(s), level: 3 }), m = e.mode, bot = new Bot(); let old = null, gun = null, sets = 0; for (let i = 0; i < 60 * 60; i++) { e.frame(1 / 60, bot.input(e, 1 / 60)); if (m.sets === sets) continue; sets = m.sets; if (old !== null) { n++; if (Math.abs(wrap(m.look - old)) > 2) wide++; } old = m.look; if (m.t > TURNS.sides + 1 && m.t < TURNS.mixed) { const g = e.flock[0]?.gun; assert.ok(e.flock.every(b => b.gun === g)); if (gun !== null && g !== gun) swaps++; gun = g; } } }
  assert.ok(n > 40 && wide > n * .75, `${wide} of ${n} turns are wide`); assert.ok(swaps > 15, `${swaps} swaps`);
  const e = fresh(Turnaround), P = e.player; go(e, 3.4); const [a, b] = e.flock; P.yaw = way(P.p, a.p) + Math.PI; assert.match(e.mode.way.name, /^2 striped$/); P.yaw = way(P.p, b.p); assert.equal(e.mode.way, null);
});
test('circuit: circles are reachable and send up balls; standing still costs their time', () => {
  for (let s = 1; s < 30; s++) { const e = fresh(Circuit, { rand: rng(s) }), m = e.mode, { p } = e.player; go(e, .1); assert.ok(Math.abs(wrap(way(p, m.goal) - e.player.yaw)) < .9, 'the first one is in view'); for (let i = 0; i < 20; i++) { const q = m.goal; assert.ok(!BLOCKS.some(b => q.x > b.x0 - CIRCLE && q.x < b.x1 + CIRCLE && q.z > b.z0 - CIRCLE && q.z < b.z1 + CIRCLE)); assert.ok(far(p, q) > 4, `${far(p, q)}`); p.x = q.x; p.z = q.z; m.lay(); } }
  const last = input => { const e = fresh(Circuit), m = e.mode; go(e, 3.1); Object.assign(e.player.p, { x: m.goal.x, z: m.goal.z }); go(e, .05, input); assert.equal(m.laps, 1); assert.equal(e.flock.length, 2); m.goal = { x: 99, z: 99 }; let t = 0; for (; e.flock.length && t < 20; t += 1 / 60) e.frame(1 / 60, { ...idle, ...input, lx: input.lx ? Math.sign(Math.sin(t * 2)) || 1 : 0 }); return t; };
  const still = last({}), run = last({ lx: 1 }); assert.ok(run > still * 1.8, `${run} s on the move, ${still} s standing`);
});
test('near and far: the big ball goes along with the player, the small ones are farther the harder it is', () => {
  const e = fresh(Range), P = e.player; go(e, 3.4); const [b] = e.flock; assert.equal(e.flock.length, 1); assert.equal(b.gun, SMG); assert.ok(b.full <= KIT[SMG].mag * KIT[SMG].damage * .9, 'one magazine is enough'); b.life = 99; for (let i = 0; i < 8; i++) { go(e, .5, { ly: -1 }); assert.ok(far(b.p, P.p) < 10.5, `${far(b.p, P.p)}`); }
  const reach = level => { let sum = 0, n = 0; for (let s = 1; s < 12; s++) { const e = fresh(Range, { rand: rng(s), level }), m = e.mode; m.big = true; m.next(); for (const b of e.flock) { sum += far(b.p, e.player.p); n++; assert.equal(b.gun, PISTOL); } } return sum / n; }, a = reach(0), z = reach(10); assert.ok(a > 10 && z > a * 1.4 && z > 20, `${a} m, ${z} m`);
});
