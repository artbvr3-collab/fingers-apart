/* node --test tests/melee.test.mjs   the gun on the back, running without it, and the blow with the shock baton. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Site } from '../js/modes/site.js';
import { Track } from '../js/modes/track.js';
import { FEEL, SWAP, HANDS } from '../js/core/player.js';
import { BATON, before } from '../js/core/melee.js';
import { GUNS, HEALTH, SHIELD } from '../js/core/combat.js';
import { Foe } from '../js/core/foe.js';
import { FRAG } from '../js/core/heal.js';
import { close } from '../js/core/site.js';
import { figure } from '../js/figure.js';
import { TROT } from '../js/moves.js';
import { BONE } from '../js/bones.js';
import { rng, wrap } from '../js/core/util.js';
import { VIEWS } from '../tools/look.mjs';

const idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }, H = 1 / 240;
/* the open floor of a site, looking down a free stretch, with nobody there but who is asked for: [metres ahead, metres to the right] */
function place(foes = []) {
  const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(3), level: 3, place: 'factory' }); m.t = 1; for (const g of m.level.gates) { g.open = true; g.k = 1; } close(m.level); m.nav.gates(); m.progress = () => {};
  const [x, v, y, yaw] = VIEWS.factory.dock; e.player.p = { x, y, z: -v }; e.player.yaw = e.player.body = yaw * Math.PI / 180; const { p, yaw: a } = e.player, s = Math.sin(a), c = Math.cos(a);
  e.foes = foes.map(([far, side]) => { const at = { x: p.x + s * far + c * side, y, z: p.z - c * far + s * side }, f = new Foe('camper', { ...at, out: at }, rng(5), p); f.zone = m.level.zones[0]; f.spots = []; return f; }); e.snap(); go(e, .05); e.events.length = 0; return e;
}
const go = (e, sec, input = {}, each = () => {}) => { for (let i = 0; i < Math.round(sec / H); i++) { e.frame(H, { ...idle, ...input, pressed: i ? [] : input.pressed || [] }); each((i + 1) * H); } return e.player; };
const names = e => e.events.splice(0).map(q => q.name), still = e => { for (const f of e.foes) f.think = f.step, f.step = () => {}; return e; };

test('a short press swaps as ever, a held one puts the gun on the back, and any of them ends one of these two ways', () => {
  let e = place(); go(e, .1, { pressed: ['swap'], held: { swap: true } }); let t = .1; while (e.player.weapon === 0 && t < 1) { go(e, H); t += H; } assert.ok(Math.abs(t - (SWAP - HANDS)) < .01, `the other gun after ${t} s`); go(e, .5); assert.equal(e.player.bare, false); assert.equal(e.player.swap, 0);
  e = place(); go(e, FEEL.stow + .02, { pressed: ['swap'], held: { swap: true } }); assert.deepEqual([e.player.bare, e.player.weapon, e.player.swap], [true, 0, 0]); assert.deepEqual(names(e), ['swap', 'bare']); go(e, 1, { held: { swap: true } }); assert.equal(e.player.bare, true, 'the button still held changes nothing');
  e = place(); go(e, .34, { pressed: ['swap'], held: { swap: true } }); go(e, .4); assert.deepEqual([e.player.bare, e.player.weapon], [false, 1], 'let go in between: a swap');
});
test('aiming, firing, reloading and swapping bring the same gun back; the shot waits for it', () => {
  for (const [what, input] of [['aim', { held: { aim: true } }], ['swap', { pressed: ['swap'] }], ['reload', { pressed: ['reload'] }], ['fire', { pressed: ['fire'], held: { fire: true } }]]) {
    const e = place(), P = e.player; P.weapon = 1; P.ammo[1] = 3; P.bare = true; let first = 0; go(e, .02, input, t => { if (P.shots && !first) first = t; }); assert.equal(P.bare, false, what); go(e, .6, { held: input.held || {} }, t => { if (P.shots && !first) first = t + .02; }); assert.deepEqual([P.weapon, P.bare], [1, false], what);
    if (what === 'fire') assert.ok(first > FEEL.unstow - .01 && first < FEEL.unstow + .03, `the shot after ${first} s`); else assert.equal(P.shots, 0); assert.equal(P.reload > 0, what === 'reload');
  }
  const e = place(), P = e.player; P.bare = true; go(e, .5, { held: { heal: false }, pressed: ['heal'] }); assert.equal(P.bare, true, 'healing leaves it there');
});
test('without a gun she runs faster, aimed and crouched she does not', () => {
  const run = (bare, input, pressed = []) => { const e = place(), P = e.player; P.bare = bare; go(e, .02, { ly: -1, pressed, ...input }); let best = 0; go(e, .9, { ly: -1, ...input }, () => { best = Math.max(best, P.speed); }); return best; };
  for (const [name, input, pressed, k] of [['jog', {}, [], FEEL.bare], ['sprint', {}, ['sprint'], FEEL.bare], ['crouch', {}, ['slide'], null]]) { const a = run(false, input, pressed), b = run(true, input, pressed); if (k) assert.ok(Math.abs(b / a - k) < .02, `${name}: ${a} and ${b}`); else assert.ok(b < a * 1.13); }
});
test('four blows knock an unhurt enemy down, whether the gun is in the hand or not; the shock holds him, and nobody else hears it', () => {
  for (const bare of [false, true]) {
    const e = place([[1.3, 0], [7, -1]]), P = e.player, [f, far] = e.foes; P.bare = bare; far.step = () => {}; assert.deepEqual([f.hp, f.shield], [HEALTH, SHIELD]);
    let hits = [], t = 0, n = 0; f.look = () => true; for (; t < 2.5 && !f.dead; t += H) { e.frame(H, { ...idle, pressed: Math.floor(t / .2) > n ? (n++, ['melee']) : t ? [] : ['melee'] }); for (const q of e.events.splice(0)) { if (q.name === 'zap') hits.push(t); if (q.name === 'foeShot') assert.fail('he shot while stunned'); } }
    assert.equal(hits.length, 4); assert.ok(Math.abs(hits[0] - BATON.hit) < .01, `the first lands after ${hits[0]}`); for (const i of [1, 2, 3]) assert.ok(hits[i] - hits[i - 1] > BATON.next - .01 && hits[i] - hits[i - 1] < BATON.next + .03, `${hits}`);
    assert.equal(far.alert, false); assert.equal(e.mode.kills, 1); assert.equal(e.mode.fired, 0, 'a blow is no shot'); assert.equal(P.bare, bare);
  }
});
test('it reaches only who stands near and in front, and nobody behind a wall', () => {
  for (const [at, hit] of [[[1.2, 0], true], [[1.1, .9], true], [[-1.2, 0], false], [[4.2, 0], false], [[0.2, 1.4], false]]) { const e = still(place([at])); go(e, .4, { pressed: ['melee'] }); assert.equal(names(e).includes('zap'), hit, `at ${at}`); }
  const e = still(place([[1.4, 0]])), f = e.foes[0], P = e.player; assert.equal(before(P, e.foes, 2, 1), f); f.p.y += 3; assert.equal(before(P, e.foes, 2, 1), null, 'on another floor');
  const { level } = e; let tried = 0; for (const b of level.solid) if (b.y1 - b.y0 > 2.4 && b.x1 - b.x0 < .5 && b.z1 - b.z0 > 2) { const z = (b.z0 + b.z1) / 2; Object.assign(P.p, { x: b.x0 - .4, y: b.y0, z }); Object.assign(f.p, { x: b.x1 + .4, y: b.y0, z }); P.yaw = Math.PI / 2; assert.equal(before(P, e.foes, 2, 1), null, `through a ${b.kind} at ${b.x0} to ${b.x1}, ${z}, ${b.y0} to ${b.y1}`); tried++; } assert.ok(tried > 2);
});
test('the step before a blow carries to somebody a little too far away, and never into him', () => {
  for (const far of [2, 2.4, 2.8]) { const e = still(place([[far, 0]])), P = e.player, f = e.foes[0], from = { ...P.p }; let near = 9; go(e, .5, { pressed: ['melee'] }, () => { near = Math.min(near, Math.hypot(P.p.x - f.p.x, P.p.z - f.p.z)); }); assert.ok(names(e).includes('zap'), `${far} m`); assert.ok(near > .7, `${near} m left`); assert.ok(Math.hypot(P.p.x - from.x, P.p.z - from.z) < far - .7); }
  const e = still(place()), from = { ...e.player.p }; go(e, .5, { pressed: ['melee'] }); assert.ok(Math.hypot(e.player.p.x - from.x, e.player.p.z - from.z) < .01, 'nobody there: no step');
});
test('a blow breaks a reload off, blocks shots, puts a grenade away and ends in a roll; the turn of the look stays the player’s', () => {
  let e = place([[1.4, .3]]), P = e.player; still(e); P.ammo[0] = 3; go(e, .2, { pressed: ['reload'] }); assert.ok(P.reload > 0); const { yaw } = P; go(e, .02, { pressed: ['melee'], held: { fire: true } }); assert.ok(P.melee && !P.reload && !P.load); go(e, .4, { held: { fire: true } }); assert.equal(P.shots, 0); assert.equal(P.yaw, yaw); go(e, .5, { held: { fire: true } }); assert.ok(P.shots > 0, 'the held trigger goes on afterwards');
  e = place(); P = e.player; e.mode.heal.stock[FRAG] = 1; go(e, .4, { pressed: ['grenade'] }); assert.ok(P.nade); go(e, .1, { pressed: ['melee'] }); assert.ok(!P.nade && P.melee); assert.equal(e.mode.heal.stock[FRAG], 1);
  e = place(); P = e.player; go(e, .05, { pressed: ['melee'] }); go(e, .05, { pressed: ['slide'] }); go(e, .05, { pressed: ['slide'] }); go(e, .1); assert.equal(P.state, 'roll'); assert.equal(P.melee, null);
  e = place(); P = e.player; go(e, .3, { pressed: ['heal'] }); P.hp = 20; go(e, .01); go(e, .3, { pressed: ['heal'] }); if (P.healing) { go(e, .05, { pressed: ['melee'] }); assert.equal(P.healing, null); }
  e = new Engine(defaultSettings()); const m = new Track(e, { rand: rng(1), level: 0 }); assert.equal(m.metered('melee'), false); assert.equal(m.metered('swap'), true); go(e, 4); go(e, .3, { pressed: ['melee'] }); assert.ok(names(e).includes('swing'), 'by the pool it only swings');
});
test('knocked down she gets up with the gun in her hands', () => {
  const e = place(), P = e.player; P.bare = true; go(e, .05, { pressed: ['melee'] }); e.mode.wound(999, { x: 0, z: 0, vx: 0, vz: 1 }); go(e, 1.8); assert.deepEqual([P.bare, P.melee], [false, null]);
});
test('the picture: gun and hands never jump, the baton is there for a blow only and in the hand that strikes', () => {
  for (const [name, act, far] of [['away and back', t => t < .6 ? { held: { swap: true }, pressed: t ? [] : ['swap'] } : t > 1.2 ? { held: { aim: true } } : {}, 0], ['blows', t => ({ pressed: [0, .3, .8].some(k => Math.abs(t - k) < H / 2) ? ['melee'] : [] }), 1], ['blows without a gun', t => ({ pressed: [0, .3, .8].some(k => Math.abs(t - k) < H / 2) ? ['melee'] : [] }), 1]]) for (const ly of [0, -1]) for (const gun of [0, 1]) {
    const e = place(), P = e.player, pose = { manner: TROT, sling: .165 }, at = b => [3, 7, 11].map(i => pose.bones[b * 12 + i]), hand = i => { const M = pose.bones, k = (BONE.arm[i] + 4) * 12, r = [.40, .9, 0]; return [0, 1, 2].map(j => M[k + j * 4] * (i ? -r[0] : r[0]) + M[k + j * 4 + 1] * r[1] + M[k + j * 4 + 2] * r[2] + M[k + j * 4 + 3]); }; P.weapon = gun; if (name.endsWith('without a gun')) P.bare = true;
    const draw = dt => figure(P, { ...P.p }, dt, pose); go(e, .6, { ly }, () => draw(H)); let was = null, fast = { gun: 0, hand: 0 }, rods = 0, over = 0; go(e, 0); for (let i = 0; i < 2.4 / H; i++) {
      const t = i * H, p0 = { ...P.p }; e.frame(H, { ...idle, ly, held: {}, pressed: [], ...act(t) }); draw(H); const now = { gun: at(BONE.gun), a: hand(0), b: hand(1) }, d = [P.p.x - p0.x, P.p.y - p0.y, P.p.z - p0.z], v = (a, b) => Math.hypot(...a.map((q, j) => q - b[j] - d[j])) / H; for (const k of Object.values(now)) assert.ok(k.every(Number.isFinite), name);
      if (was) { fast.gun = Math.max(fast.gun, v(now.gun, was.gun)); fast.hand = Math.max(fast.hand, v(now.a, was.a), v(now.b, was.b)); } was = now;
      if (pose.rod) { rods++; if (P.melee && P.melee.t > .1) { const h = P.melee.e > 0 ? now.a : now.b, o = P.melee.e > 0 ? now.b : now.a, away = q => Math.hypot(...pose.rod.at.map((k, j) => k - q[j])); over = Math.max(over, away(h) - away(o)); } }
    }
    assert.equal(!!rods, !!far, name); assert.ok(over < .06, `${name}: the other hand is nearer by ${over}`); assert.equal(pose.rod, null, `${name}: put away again`); assert.ok(fast.gun < 14, `${name}, gun ${gun}, ${ly}: the gun moves at ${fast.gun.toFixed(1)} m/s`); assert.ok(fast.hand < 26, `${name}, gun ${gun}, ${ly}: a hand moves at ${fast.hand.toFixed(1)} m/s`);
  }
});
