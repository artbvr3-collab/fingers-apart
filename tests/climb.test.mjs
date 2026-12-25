/* node --test tests/climb.test.mjs   over something low out of a sprint, up onto it otherwise, a pull-up at something tall: when they begin and when not, the way, what the buttons do meanwhile, the figure, the other player. No Chrome. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js'; import { Site } from '../js/modes/site.js'; import { Free } from '../js/modes/free.js'; import { Versus, freshMatch } from '../js/modes/versus.js';
import { site, close, zoneAt } from '../js/core/site.js'; import { SITES, siteOf } from '../js/core/sites.js'; import { FEEL, Player } from '../js/core/player.js'; import { ahead, onto, caught, wayOf, inOf } from '../js/core/vault.js';
import { setLevel, hits, support, cast, zones } from '../js/core/world.js'; import { Mate, pack, unpack } from '../js/core/mate.js'; import { figure } from '../js/figure.js'; import { BONE, REST, HEAD, add } from '../js/bones.js'; import { TROT } from '../js/moves.js';
import { FRAG } from '../js/core/heal.js'; import { GUNS } from '../js/core/combat.js'; import { defaultSettings } from '../js/core/settings.js'; import { rng } from '../js/core/util.js';

const idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }, F = { ly: -1 }, H = 1 / 240, EAST = Math.PI / 2;
const open = l => { for (const g of l.gates) if (!['start', 'exit'].includes(g.id)) { g.open = true; g.k = 1; } close(l); return l; };
/* somebody alone in the open factory (or elsewhere), 1.75 m before a crate 1.2 m high and 1.4 m deep that is always there */
function alone({ place = 'factory', at = [-5.7, 0, -5.2], yaw = EAST } = {}) {
  const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(3), place }), P = e.player; e.foes = []; m.t = 1; m.crew.step = m.act = m.progress = () => {}; open(e.level); Object.assign(P.p, { x: at[0], y: at[1], z: at[2] }); P.yaw = P.body = yaw; P.reach = null; e.snap(); return e;
}
const go = (e, sec, input = {}, fps = 240) => { for (let i = 0; i < Math.round(sec * fps); i++) e.frame(1 / fps, { ...idle, ...input, pressed: i ? [] : input.pressed || [] }); return e.player; };
/* sprints up and presses jump: now she vaults. up(): the same in a jog, so she gets up onto it; pull(): at the stack of 2.4 m */
const begun = (e, press = {}) => { go(e, .35, { ...F, pressed: ['sprint'] }); const v = e.player.speed; go(e, H, { ...F, ...press, pressed: ['jump', ...press.pressed || []] }); assert.equal(e.player.state, 'vault'); return v; };
const up = (e, press = {}) => { go(e, .475, F); go(e, H, { ...F, ...press, pressed: ['jump', ...press.pressed || []] }); assert.equal(e.player.state, 'climb'); };
const STACK = { at: [-3.2, 0, -7.6] }, pull = (e, press = {}) => { go(e, .52, F); go(e, H, { ...F, ...press, pressed: ['jump', ...press.pressed || []] }); assert.equal(e.player.state, 'climb'); assert.ok(e.player.move.high > 2.3); };
const rest = (e, input = F, each) => { let n = 0; for (; e.player.move && n < 480; n++) { e.frame(H, { ...idle, ...input }); each?.(e.player); } assert.ok(n < 480); return e.player; };
const count = (e, name) => e.events.filter(q => q.name === name).length;

test('a sprint goes over the crate, a little slower on top as in ARC Raiders, and goes on at full speed', () => {
  {
    const e = alone(), P = e.player, v = begun(e); let least = 99, top = 0; const { time } = P.move; assert.ok(time >= FEEL.vaultLeast && time <= FEEL.vaultMost, `${time}`); rest(e, F, () => { least = Math.min(least, P.speed); top = Math.max(top, P.p.y); });
    assert.ok(P.p.x > -2.2 + FEEL.radius, `${P.p.x}`); assert.ok(P.grounded && Math.abs(P.p.y) < 1e-9); assert.ok(least > v * .7 && Math.abs(P.speed - v) < v * .05, `${v} before, ${least} least, ${P.speed} after`); assert.ok(top < .61, `lower than a jump: ${top}`); assert.equal(count(e, 'vault'), 1); assert.equal(count(e, 'palm'), 1); assert.equal(count(e, 'land'), 1); assert.equal(count(e, 'jump'), 0);
    go(e, 2 * H, F); assert.ok(P.running && P.rush > .5, 'the sprint goes on');
  }
});
test('jogging, pushed against it or standing with the stick free she gets up onto it and stays there; the stack of 2.4 m as well', () => {
  for (const [name, start] of [['jog', e => up(e)], ['pushed', e => { go(e, 1, F); go(e, H, { ...F, pressed: ['jump'] }); }], ['standing', e => { go(e, 1, F); go(e, .2); go(e, H, { pressed: ['jump'] }); }], ['stack', e => pull(e)], ['stack, standing', e => { go(e, 1, F); go(e, .2); go(e, H, { pressed: ['jump'] }); }]]) {
    const tall = name.startsWith('stack'), e = alone(tall ? STACK : {}), P = e.player; start(e); assert.equal(P.state, 'climb', name); const { to, time, high } = P.move; assert.ok(Math.abs(time - FEEL.climbTime - FEEL.climbMore * high) < H); rest(e, {}); go(e, .5); assert.ok(P.grounded && Math.abs(P.p.y - (tall ? 2.4 : 1.2)) < 1e-6, `${name}: ${P.p.y}`); assert.ok(Math.hypot(P.p.x - to.x, P.p.z - to.z) < .01, name); assert.ok(P.speed < .01); assert.equal(count(e, 'climb'), 1); assert.equal(count(e, 'jump'), 0);
  }
  let last = 0; const e = alone(), P = e.player; up(e); rest(e, F, q => q.move && (last = q.speed)); assert.ok(P.p.x < -3.1, 'the way itself ends before the far edge'); assert.ok(last > 2.6 && P.speed > 2.8, `it ends in a jog: ${last}, ${P.speed}`); go(e, .1, F); assert.ok(P.speed > 2.8 && P.p.y === 1.2, 'and she goes on');
});
test('the push that brought her up ends at the edge; let go and pushed again, a jump, a sprint or another way takes her on', () => {
  for (const [start, from, y] of [[up, {}, 1.2], [pull, STACK, 2.4]]) {
    const top = () => { const e = alone(from); start(e); rest(e); go(e, 1.5, F); assert.ok(e.player.grounded && Math.abs(e.player.p.y - y) < 1e-6 && e.player.speed < .01, `stays at ${y}: ${e.player.p.y}`); return e; };
    let e = top(); go(e, .1); go(e, 1.2, F); assert.ok(e.player.p.y < y - .5, 'pushed again: down'); e = top(); go(e, .8, { ...F, pressed: ['sprint'] }); assert.ok(e.player.p.y < y, 'a sprint'); e = top(); go(e, H, { ...F, pressed: ['jump'] }); go(e, .3, F); assert.ok(!e.player.grounded || e.player.move || e.player.p.y !== y, 'a jump');
    e = top(); const { x, z } = e.player.p; go(e, .1, { ly: 1 }); assert.ok(Math.hypot(e.player.p.x - x, e.player.p.z - z) > .1, 'back');
  }
});
test('the guard at the edge: the camera may turn, a wall may turn her aside, the stick may be eased; a roll goes where the stick points', () => {
  const top = () => { const e = alone(STACK); pull(e); rest(e); go(e, 1, F); assert.equal(e.player.p.y, 2.4); return e; }, free = q => q.stay === null;
  { const e = top(), P = e.player; for (let i = 0; i < 240 * 4; i++) { P.yaw += Math.PI * 1.5 / 960; e.frame(H, { ...idle, ...F }); assert.equal(P.p.y, 2.4, `turned by ${i / 960 * 270} degrees`); } assert.ok(!free(P)); }
  { const e = top(), P = e.player; go(e, 1.5, { ly: -.16 }); assert.ok(!free(P) && P.speed < .01 && P.p.y === 2.4, 'eased, not let go'); go(e, 1, F); assert.equal(P.p.y, 2.4); go(e, .1, { ly: -.05 }); assert.ok(free(P), 'let go'); }
  { const e = top(), P = e.player; P.yaw += .8; go(e, .1, F); go(e, H, { ...F, pressed: ['roll'] }); go(e, 2 * H, { lx: 0, ly: -1 }); assert.equal(P.state, 'roll'); const d = P.dir, s = Math.sin(P.yaw), c = Math.cos(P.yaw); assert.ok(d.x * s - d.z * c > .99, 'along the stick'); }
  { const e = top(), P = e.player; const f = { ...F, lx: .5 }; go(e, .05, f); go(e, H, { ...f, pressed: ['slide'] }); go(e, .05, f); go(e, H, { ...f, pressed: ['slide'] }); go(e, 2 * H, f); assert.equal(P.state, 'roll', 'pressed twice'); const s = Math.sin(P.yaw), c = Math.cos(P.yaw); assert.ok(P.dir.x * c + P.dir.z * s > .3, 'to the side the stick points to, not where she looks'); }
  /* along a wall, a corner of the top is before her: for every angle */
  const l = open(site(siteOf('factory'))); for (const deg of [20, 40, 60]) for (const side of [1, -1]) { const e = alone(STACK), P = e.player; e.level = { ...l, index: null, shut: [], solid: [{ x0: -1, x1: 1, z0: -1, z1: 1, y0: 0, y1: 2, kind: 'crate' }, { x0: .85, x1: 1.2, z0: -9, z1: 9, y0: 2, y1: 5, kind: 'wall' }] }; Object.assign(P.p, { x: 0, y: 2, z: 0 }); P.yaw = EAST; P.go('run'); P.stay = { dir: { x: 1, z: 0 }, stick: null }; const a = deg * side * Math.PI / 180; go(e, 3, { lx: Math.sin(a), ly: -Math.cos(a) }); assert.equal(P.p.y, 2, `${deg * side} degrees along a wall: ${P.p.z}`); }
});
test('jump and crouch in the same picture: she climbs, does not let go, and does not crouch up there', () => {
  const e = alone(STACK), P = e.player; go(e, .52, F); go(e, H, { ...F, pressed: ['jump', 'slide'] }); assert.equal(P.state, 'climb'); rest(e, {}); go(e, .4); assert.ok(P.p.y === 2.4 && P.low === 0);
});
test('a jog over a railing vaults; what is too deep or has no room behind is climbed onto in a sprint, too', () => {
  const r = alone({ at: [-9.6, 3.4, -27.8] }); go(r, .2, F); go(r, H, { ...F, pressed: ['jump'] }); assert.equal(r.player.state, 'vault'); const b = alone(); go(b, .35, { ...F, pressed: ['sprint'] }); b.level.shut = [{ x0: -1.9, x1: -1.6, z0: -7, z1: -3, y0: 0, y1: 3, kind: 'wall' }]; go(b, H, { ...F, pressed: ['jump'] }); assert.equal(b.player.state, 'climb', 'a wall behind it');
  const s = alone(); go(s, 1.2, F); go(s, .2); s.player.yaw = -EAST; go(s, .1, { pressed: ['jump'] }); assert.equal(s.player.state, 'run', 'looks away from it');
});
test('over a railing with a drop behind she falls the rest', () => {
  const e = alone({ place: 'factory', at: [-9.6, 3.4, -27.8] }), P = e.player; go(e, .2, F); go(e, H, { ...F, pressed: ['jump'] }); go(e, .3, F); assert.equal(P.state, 'vault'); rest(e); assert.ok(!P.grounded && P.v.y < -1); go(e, 1.2); assert.ok(P.grounded && P.p.y < .1, `${P.p.y}`);
});
test('with nothing to vault the jump is step for step the old one', () => {
  const trace = (zoned, at, yaw, script) => { const e = alone({ at, yaw }); if (!zoned) e.level.zones = null; const out = [], hold = e.mode; e.mode = { step() {}, rand: () => .5, tune: hold.tune }; for (const [sec, i] of script) for (let k = 0; k < sec * 240; k++) { e.frame(H, { ...idle, ...i, pressed: k ? [] : i.pressed || [] }); const { p, v, eye, state } = e.player, c = e.cam; out.push([p.x, p.y, p.z, v.x, v.y, v.z, eye, c.x, c.y, c.z, state].join()); } return out; };
  const S = [[.4, F], [1, { ...F, pressed: ['jump'] }], [.6, { ly: -1, rx: .3, pressed: ['sprint'] }], [.9, { ly: -1, lx: .4, pressed: ['jump'] }], [.4, {}], [1, { pressed: ['jump'] }]];
  for (const [at, yaw] of [[[-9, 0, -7], 0], [[-5.7, 0, -5.2], EAST + .9]]) assert.deepEqual(trace(true, at, yaw, S), trace(false, at, yaw, S), `${at}`);
  { const e = alone(); go(e, .1, {}); go(e, .1, { ...F, pressed: ['jump'] }); assert.equal(e.player.state, 'run', 'too far away'); assert.ok(!e.player.grounded); }
  { const e = alone({ at: [-9.6, 3.4, -27.8] }); go(e, 1, F); go(e, .2); go(e, .1, { pressed: ['jump'] }); assert.equal(e.player.state, 'run', 'standing at a railing'); assert.ok(!e.player.grounded); }
  /* the pool has blocks 1 m high and no areas */
  const pool = new Engine(defaultSettings()); new Free(pool, { rand: rng(7) }); const P = pool.player; Object.assign(P.p, { x: 0, z: -18, y: support(0, -18, 0) }); P.yaw = 0; go(pool, 1, F); assert.equal(zones(), null); go(pool, .1, { ...F, pressed: ['jump'] }); assert.equal(P.state, 'run'); assert.ok(!P.grounded);
});
test('no move at glass, a shut gate, a stair, a wall, a stack, a corner, too steep an angle, under a low ceiling, into something or out of the map', () => {
  const l = open(site(siteOf('factory'))); setLevel(l); const dir = a => ({ x: Math.cos(a), z: Math.sin(a) }), tries = (p, a = 0) => ahead(p, dir(a), 2.85), at = { x: -4.1, y: 0, z: -5.15 }; assert.ok(tries(at)); assert.ok(tries(at, .3));
  assert.equal(tries({ ...at, z: -5.15 + 1.2 }, -55 * Math.PI / 180), null, '55 degrees'); assert.equal(tries({ ...at, z: -4.55 }), null, 'a corner'); assert.equal(tries({ x: -1.35, y: 0, z: -7.6 }), null, 'a stack');
  /* one thing before an open floor, with this kind and size */
  const alone1 = (b, more = []) => { const q = { bounds: l.bounds, solid: [{ x0: 1, x1: 2, z0: -3, z1: 3, y0: 0, y1: 1.1, kind: 'crate', ...b }, ...more], zones: [{ id: 'a', rect: [-9, -9, 9, 9, -.1, 5] }], base: 0 }; setLevel(q); return tries({ x: .3, y: 0, z: 0 }); };
  assert.ok(alone1({})); assert.ok(alone1({ x1: 1.08, thin: true, kind: 'rail' })); for (const kind of ['glass', 'gate']) assert.equal(alone1({ x1: 1.08, thin: true, kind }), null, kind); assert.equal(alone1({ kind: 'step', step: true }), null, 'a stair'); assert.equal(alone1({ y1: 3.4, kind: 'wall' }), null, 'a wall'); assert.equal(alone1({ y1: 1.35 }), null); assert.equal(alone1({ y1: .45 }), null); assert.equal(alone1({ x1: 2.6 }), null, 'too deep');
  const wall = { x0: 2.4, x1: 2.7, z0: -3, z1: 3, y0: 0, y1: 3, kind: 'wall' }; assert.equal(alone1({}, [wall]), null, 'nowhere to land'); assert.equal(alone1({}, [{ ...wall, x0: 0, x1: 4, y0: 2.1 }]), null, '1 m of room above'); assert.ok(alone1({}, [{ ...wall, x0: 0, x1: 4, y0: 2.35 }]));
  /* up onto it */
  const tops = (b, more, p = { x: .3, y: 0, z: 0 }, a = 0) => { alone1(b, more); return onto(p, dir(a), 2.85); }; assert.ok(tops({})); assert.ok(tops({ y1: 2.5, x1: 5 })); assert.ok(tops({}, [], undefined, .65)); assert.equal(tops({}, [], undefined, .75), null, 'more than 40 degrees'); assert.equal(tops({ y1: 2.55 }), null, 'too tall'); assert.equal(tops({ y1: .45 }), null, 'too low'); assert.equal(tops({ x1: 1.5 }), null, 'too narrow'); assert.equal(tops({}, [], { x: .3, y: 0, z: 2.95 }), null, 'a corner');
  for (const kind of ['glass', 'gate', 'step', 'wall', 'sill', 'under', 'roof']) assert.equal(tops({ kind }), null, kind); assert.equal(tops({ thin: true, kind: 'rail', x1: 1.08 }), null); assert.equal(tops({}, [{ ...wall, x0: 0, x1: 4, y0: 2.9 }]), null, '1.8 m of room over the top'); assert.ok(tops({}, [{ ...wall, x0: 0, x1: 4, y0: 3, y1: 4 }])); assert.equal(tops({}, [{ x0: 1, x1: 1.08, z0: -3, z1: 3, y0: 1.1, y1: 2.2, kind: 'rail', thin: true }]), null, 'a railing on its edge');
  alone1({}); zones()[0].rect[2] = 2.2; assert.equal(tries({ x: .3, y: 0, z: 0 }), null, 'out of the map');
});
test('on all maps, 8 seeds: every landing is free, inside the map, and can be left', () => {
  let n = 0; for (const plan of [...SITES, siteOf('crossdock'), siteOf('proving')]) for (let seed = 1; seed <= 8; seed++) {
    const l = site(plan, rng(seed)); setLevel(l); const free = (x, y, z) => !hits(x, z, y, FEEL.tall, FEEL.radius - .01).length; let here = 0;
    for (const b of l.solid) if (b.y1 - b.y0 < 4 && !['earth', 'roof', 'lid', 'deck', 'step'].includes(b.kind)) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.8, .6], [-.6, .8]]) {
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, x = dx ? cx - Math.sign(dx) * ((b.x1 - b.x0) / 2 + .55) : cx, z = Math.abs(dz) === 1 ? cz - dz * ((b.z1 - b.z0) / 2 + .55) : cz, y = support(x, z, b.y1 - .5, .1); if (b.y1 - y > 1.31 || !free(x, y, z)) continue;
      for (const v of [0, 2.85, 5.3]) {
        for (const m of [ahead, onto].map(f => f({ x, y, z }, { x: dx, z: dz }, v)).filter(Boolean)) { here++; const { to } = m, ground = support(to.x, to.z, to.y, FEEL.radius * .5), text = `${plan.id} ${seed}: ${b.kind} from ${[x, y, z].map(q => q.toFixed(2))} along ${[dx, dz]}`; assert.ok(free(to.x, to.y, to.z) && free(to.x, ground, to.z), `${text}: into something`); assert.ok(zoneAt(l.zones, { ...to, y: ground + .3 }), `${text}: out of the map`);
        for (const k of [0, 1]) { const q = wayOf(m, k * m.time), w = k ? to : m.from; assert.ok(Math.hypot(q.x - w.x, q.y - w.y, q.z - w.z) < 1e-6, text); }
        /* a step to some side, or over something again */
        const p = { x: to.x, y: ground, z: to.z }; assert.ok([...Array(16)].some((_, i) => { const a = i * Math.PI / 8, d = { x: Math.cos(a), z: Math.sin(a) }; return [.3, .6, .9].every(s => free(p.x + d.x * s, p.y, p.z + d.z * s)) || ahead(p, d, 0) || onto(p, d, 0); }), `${text}: a trap`); if (m.climb) for (let k = 0; k <= 1; k += .05) { const q = wayOf(m, k * m.time); assert.ok(!hits(q.x, q.z, q.y, 1.2, FEEL.radius - .02).filter(c => !m.over || !c.thin).length, `${text}: in something at ${k}`); }
      } }
    } n += here; if (plan.id !== 'crossdock') assert.ok(here > 20, `${plan.id}: only ${here}`);
  } if (process.env.SHOW) console.log(n, 'landings');
});
/* before the rail of a stair in the factory, on the floor beside it: 2.4 m over her feet, 1.24 m, and on the stair itself; before a balcony whose floor she can reach, its rail not */
/* she takes no hold at a floor over her with a rail on it (FEEL.railFloor); the pull-up over one is still there and stays in order */
const FLOOR = FEEL.railFloor, pulls = t => { FEEL.railFloor = 9; t.after(() => { FEEL.railFloor = FLOOR; }); };
test('no hold where a rail stands at the edge of a floor over her: neither from the ground nor in the air, by the rail or by the edge; a rail on her own floor is vaulted', () => {
  const m = (y0, y, air) => { setLevel({ bounds: site(siteOf('factory')).bounds, solid: [{ x0: 1, x1: 6, z0: -3, z1: 3, y0: y0 - .25, y1: y0, kind: 'deck' }, { x0: .96, x1: 1.04, z0: -3, z1: 3, y0, y1: y0 + 1.1, kind: 'rail', thin: true }], zones: [{ id: 'a', rect: [-9, -9, 9, 9, -.1, 9] }], base: 0 }); const p = { x: .4, y, z: 0 }, d = { x: 1, z: 0 }; return air ? caught(p, d, { x: 2.85, y: 0, z: 0 }) : ahead(p, d, 2.85) || ahead(p, d, 0, -1, true) || onto(p, d, 2.85); };
  for (const floor of [.3, .6, 1, 1.4, 1.8, 2.2, 2.4]) assert.equal(m(floor, 0), null, `${floor} m`); for (const under of [.1, .4, .8, 1.2, 1.6, 1.9]) assert.equal(m(5, 5 - under, true), null, `${under} m under it, in the air`); assert.ok(m(.2, 0) && !m(.2, 0).climb); assert.ok(m(5, 5.1, true) && !m(5, 5.1, true).climb, 'over it from above');
  const e = alone(TALL), P = press(e); assert.equal(P.move, null); go(e, 1.5, F); assert.ok(P.p.z > -10.4, 'she stays before it');
});
const TALL = { at: [-.96, 0, -9.35], yaw: 0 }, LOW = { at: [.93, 0, -9.35], yaw: 0 }, press = (e, input = F, before = .1) => { go(e, before, input); go(e, H, { ...input, pressed: ['jump'] }); return e.player; }, turned = (w, deg) => ({ ...w, yaw: (w.yaw || 0) + deg * Math.PI / 180 });
test('a stair rail: low with a hand on it, tall with both hands; straight and at an angle, pushed and standing; she stands on the stair behind it', t => {
  pulls(t);
  for (const [name, where, state, y] of [['tall', TALL, 'climb', 1.43], ['low', LOW, 'vault', .3]]) for (const deg of [0, 30, -30, 45, -45]) for (const input of [F, {}]) {
    const e = alone(turned(where, deg)), text = `${name}, ${deg} degrees, ${input.ly ? 'jog' : 'standing'}`, P = press(e, input); assert.ok(P.move && (Math.abs(deg) > 30 || P.state === state), text); assert.ok(name !== 'tall' || P.move.over && P.move.high > 2 && P.move.rise === 0, text); const { yaw } = P; rest(e, input, q => q.move && assert.ok(Math.abs(q.yaw - yaw) < 1e-9)); go(e, .2);
    assert.ok(P.grounded && P.state === 'run', text); assert.ok(P.p.z < -10.4, `${text}: ${P.p.z}`); assert.ok(Math.abs(P.p.y - y) < .75, `${text}: ${P.p.y}`); assert.equal(hits(P.p.x, P.p.z, P.p.y, FEEL.tall, FEEL.radius - .01).length, 0, text);
  }
});
test('from the stair over its rail: pushed however deep it is, only looking when the floor is not far down', () => {
  const l = open(site(siteOf('factory'))); setLevel(l); const rails = l.solid.filter(b => b.kind === 'banister' && b.slope), seen = { near: 0, deep: 0, not: 0 };
  for (const b of rails) for (const k of [1, -1]) { const X = b.x1 - b.x0 < .1, x = X ? b.x0 + .04 - k * .5 : (b.x0 + b.x1) / 2, z = X ? (b.z0 + b.z1) / 2 : b.z0 + .04 - k * .5, d = X ? { x: k, z: 0 } : { x: 0, z: k }, y = support(x, z, b.y1 - .9, .17); if (b.y1 - y > 1.6 || hits(x, z, y, 1.8, .34).length) continue;
    const m = ahead({ x, y, z }, d, 2), s = ahead({ x, y, z }, d, 0, -1, true); if (!m || m.climb) continue; assert.ok(Math.abs(m.high - 1.06) < .3, `the real height, not that of the box: ${m.high}`); const down = y - support(m.to.x, m.to.z, m.to.y, .17); if (down > 1.35) { seen.deep++; assert.equal(s, null, `${down} m down`); } else if (down < 1.25) { seen[s ? 'near' : 'not']++; } }
  assert.ok(seen.near > 20 && seen.deep > 5 && seen.not <= 2, JSON.stringify(seen));
});
test('the edge of a floor under a rail she cannot reach: up and over; nobody ends on a rail; not at glass or a gate, not into something', t => {
  pulls(t);
  const l = open(site(siteOf('factory'))), world = (y0, more = []) => { setLevel({ bounds: l.bounds, solid: [{ x0: 1, x1: 6, z0: -3, z1: 3, y0: y0 - .25, y1: y0, kind: 'deck' }, { x0: .96, x1: 1.04, z0: -3, z1: 3, y0, y1: y0 + 1.1, kind: 'rail', thin: true }, ...more], zones: [{ id: 'a', rect: [-9, -9, 9, 9, -.1, 9] }], base: 0 }); return ahead({ x: .3, y: 0, z: 0 }, { x: 1, z: 0 }, 2.85); };
  const m = world(2.2); assert.ok(m?.over && Math.abs(m.high - 2.2) < 1e-9 && Math.abs(m.rise - 1.1) < 1e-9); assert.ok(m.to.y === 2.2 && m.to.x > 1.35); assert.equal(world(2.6), null, 'out of reach'); assert.ok(world(1.2).rise === 0, 'the rail itself');
  for (const kind of ['glass', 'gate']) assert.equal(world(1.2, [{ x0: .94, x1: .96, z0: -3, z1: 3, y0: 1.2, y1: 4, kind, thin: true }]), null, kind); assert.equal(world(1.2, [{ x0: 1.6, x1: 1.8, z0: -3, z1: 3, y0: 1.2, y1: 4, kind: 'wall' }]), null, 'a wall behind it'); assert.equal(world(1.2, [{ x0: 0, x1: 4, z0: -3, z1: 3, y0: 3, y1: 4, kind: 'deck' }]), null, 'no room above');
});
test('at 30 and 45 degrees she goes over what she goes over straight on, and keeps her speed', () => {
  for (const deg of [0, 30, -30, 45, -45]) for (const [x1, kind] of [[1.08, 'rail'], [2.15, 'crate']]) { const l = open(site(siteOf('factory'))); setLevel({ bounds: l.bounds, solid: [{ x0: 1, x1, z0: -6, z1: 6, y0: 0, y1: 1.1, kind, thin: kind === 'rail' }], zones: [{ id: 'a', rect: [-9, -9, 9, 9, -.1, 9] }], base: 0 });
    const a = deg * Math.PI / 180, d = { x: Math.cos(a), z: Math.sin(a) }, p = { x: .4, y: 0, z: 0 }, m = ahead(p, d, 5); assert.ok(m, `${kind} ${deg}`); assert.ok(m.to.x > x1 + FEEL.radius - .01, `${kind} ${deg}: ${m.to.x}`); const v = t => { const a = wayOf(m, t), b = wayOf(m, t + H); return Math.hypot(b.x - a.x, b.z - a.z) / H; }; assert.ok(Math.abs(v(0) - 5) < .4 && Math.abs(v(m.time - H) - 5) < .4, `${kind} ${deg}: ${v(0)} and ${v(m.time - H)} m/s`); for (let t = 0; t < m.time - H; t += .02) assert.ok(v(t) > 1.9, `${kind} ${deg}: ${v(t)} m/s at ${t}`); }
});
for (const seed of [1, 2, 3]) for (const old of [false, true]) test(`rails on all maps, seed ${seed}, ${old ? 'with pull-ups over them' : 'as the game is'}, straight and at an angle: every landing is free, inside the map and can be left; nothing but the rail is in the way`, t => {
  if (old) pulls(t);
  let n = 0, tall = 0; for (const plan of [...SITES, siteOf('crossdock'), siteOf('proving')]) {
    const l = site(plan, rng(seed)); setLevel(l); for (const b of l.solid) if (['rail', 'banister'].includes(b.kind)) { const X = b.x1 - b.x0 < b.z1 - b.z0, half = (X ? b.z1 - b.z0 : b.x1 - b.x0) / 2;
      for (let w = -half + .1; w < half; w += 1.3) for (const k of [1, -1]) for (const up of [1.1, 2.3, 3.5]) { const x = X ? b.x0 + .04 - k * .6 : (b.x0 + b.x1) / 2 + w, z = X ? (b.z0 + b.z1) / 2 + w : b.z0 + .04 - k * .6, y = support(x, z, b.y1 - up, .17); if (hits(x, z, y, 1.8, .34).length || !zoneAt(l.zones, { x, y: y + .3, z })) continue;
        for (const a of [0, .6]) for (const still of [false, true]) { const c = Math.cos(a) * k, s = Math.sin(a), d = X ? { x: c, z: s } : { x: s, z: c }, m = ahead({ x, y, z }, d, still ? 0 : 2.85, -1, still); if (!m) continue; n++; tall += +!!m.over; const { to } = m, ground = support(to.x, to.z, to.y, FEEL.radius * .5), text = `${plan.id} ${seed}: ${b.kind} from ${[x, y, z].map(q => q.toFixed(2))} along ${[d.x.toFixed(1), d.z.toFixed(1)]}`;
          for (const q of [to.y, ground]) assert.equal(hits(to.x, to.z, q, FEEL.tall, FEEL.radius - .01).length, 0, `${text}: into something`); assert.ok(zoneAt(l.zones, { ...to, y: ground + .3 }), `${text}: out of the map`); if (still) assert.ok(ground > y - FEEL.railDown - .01, `${text}: thrown off`); const e = wayOf(m, m.time), o = wayOf(m, 0); assert.ok(Math.hypot(e.x - to.x, e.y - to.y, e.z - to.z) < 1e-6 && Math.hypot(o.x - x, o.y - y, o.z - z) < 1e-6, text);
          for (let t = 0; t <= 1; t += .1) { const q = wayOf(m, t * m.time); assert.equal(hits(q.x, q.z, q.y, 1.2, FEEL.radius - .03).filter(c => !['rail', 'banister'].includes(c.kind) && !(c.y1 <= m.hand.y + (m.rise || 0) && !m.over)).length, 0, `${text}: in something at ${t}`); }
          const free = (x, z) => { const g = support(x, z, ground, FEEL.radius * .5); return !hits(x, z, g, FEEL.tall, FEEL.radius - .01).some(c => c.y1 > ground + .01); } /* what she steps down from is not in the way */; assert.ok([...Array(16)].some((_, i) => { const a = i * Math.PI / 8, d = { x: Math.cos(a), z: Math.sin(a) }; return [.15, .3, .5].every(s => free(to.x + d.x * s, to.z + d.z * s)) || ahead({ ...to, y: ground }, d, 0); }), `${text}: a trap`); } } } }
  if (process.env.SHOW) console.log(n, 'ways over a rail,', tall, 'pull-ups'); assert.ok(old ? n > 1000 && tall > 330 : n > 300 && !tall, `${n}, ${tall}`);
});
test('the look belongs to the right stick, the camera is in no box and does not jerk', () => {
  for (const [where, start] of [[{}, begun], [{}, up], [STACK, pull]]) for (const pitch of [-.35, 0, .35]) for (const side of [1, -1]) {
    const e = alone(where), P = e.player; P.side = P.shoulder = side; P.pitch = pitch; start(e); let last = { ...e.cam }; const { yaw } = P; for (let i = 0; i < 80; i++) { e.frame(1 / 60, { ...idle, ...(start === begun ? F : {}) }); const c = e.cam, d = Math.hypot(c.x - last.x, c.y - last.y, c.z - last.z); assert.ok(d < .25, `${d} m in a picture`); assert.ok(cast(c.x, c.y, c.z, 0, 1, 0, .01) > 0, 'inside'); last = { ...c }; } assert.ok(Math.abs(P.yaw - yaw) < 1e-9 && Math.abs(P.pitch - pitch) < 1e-9);
  }
  const e = alone(), f = alone(), look = { ...F, rx: .5, ry: .2 }; begun(e); go(e, .4, look); go(f, .35); go(f, H); go(f, .4, { rx: .5, ry: .2 }); assert.ok(Math.abs(e.player.yaw - f.player.yaw) < 1e-9 && Math.abs(e.player.pitch - f.player.pitch) < 1e-9);
});
test('the same at 30, 60 and 240 pictures a second', () => {
  const at = (fps, sprint) => { const e = alone(); go(e, sprint ? 11 / 30 : .5, { ...F, pressed: sprint ? ['sprint'] : [] }, fps); go(e, sprint ? .8 : 1.2, { ...(sprint ? F : {}), pressed: ['jump'] }, fps); const { x, y, z } = e.player.p; assert.equal(count(e, sprint ? 'vault' : 'climb'), 1); return [x, y, z]; }; for (const sprint of [true, false]) { const want = at(240, sprint); for (const fps of [30, 60]) at(fps, sprint).forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 1e-6, `${fps}: ${v}, ${want[i]}`)); }
});

test('no aiming and no shot meanwhile; a held trigger and a late press shoot soon after it, with every gun', () => {
  for (let gun = 0; gun < GUNS.length; gun++) for (const start of [begun, up]) {
    const e = alone(), P = e.player; P.weapon = gun; P.slots = [gun, (gun + 1) % 4]; start(e); const n = P.shots, held = { fire: true, aim: true }; rest(e, { ...F, held }, () => assert.equal(P.zoom, 0)); assert.equal(P.shots, n, GUNS[gun].name); let t = 0; for (; P.shots === n && t < 1; t += H) e.frame(H, { ...idle, held, pressed: GUNS[gun].auto ? [] : ['fire'] }); assert.ok(t > FEEL.raise - .02 && t < FEEL.raise + .03, `${GUNS[gun].name}: ${t}`);
  }
  const e = alone(), P = e.player; begun(e); go(e, P.move.time - .19, F); const n = P.shots; go(e, H, { ...F, pressed: ['fire'] }); rest(e); go(e, .25); assert.equal(P.shots, n + 1, 'pressed in the last .2 s');
});
test('a reload runs on and its arc arrives with the first shot; a swap runs on; the gun on the back stays there', () => {
  const e = alone(), P = e.player; P.ammo[P.weapon] = 0; go(e, .2, { pressed: ['reload'] }); P.reload = .5; Object.assign(P.p, { x: -5.7, y: 0, z: -5.2 }); begun(e); let last = 0, back = false; rest(e, F, () => { if (P.load) { back ||= P.load.part < last; last = P.load.part; assert.ok(last < 1); } }); assert.ok(!back); assert.ok(P.ammo[P.weapon] > 0, 'loaded on the way'); go(e, FEEL.raise + .01); assert.equal(P.load?.part, 1);
  const s = alone(), Q = s.player, was = Q.weapon; begun(s, { pressed: ['swap'] }); rest(s); assert.notEqual(Q.weapon, was); const b = alone(); b.player.bare = true; begun(b); rest(b, { ...F, held: { aim: true } }, q => q.move && assert.ok(q.bare)); go(b, .1, { held: { aim: true } }); assert.ok(!b.player.bare);
});
test('healing breaks off, a grenade stays in the hand and the arm begins again, no blow with the baton', () => {
  const e = alone(), P = e.player, { heal } = e.mode; P.hp = 40; go(e, .1, { pressed: ['heal'] }); Object.assign(P.p, { x: -4.1 }); assert.ok(P.healing); go(e, .05, F); go(e, 2 * H, { ...F, pressed: ['jump'] }); assert.equal(P.state, 'climb'); go(e, 2 * H, F); assert.equal(P.healing, null); assert.equal(heal.use, null);
  const g = alone(), G = g.player; go(g, H, {}); g.mode.nades.take(FRAG); go(g, .4, { pressed: ['fire'], held: { fire: true } }); Object.assign(G.p, { x: -4.1 }); go(g, .05, { ...F, held: { fire: true } }); assert.ok(G.nade.arm > 0); go(g, 2 * H, { ...F, held: { fire: true }, pressed: ['jump'] }); assert.equal(G.state, 'climb'); rest(g, { ...F, held: { fire: true } }, q => q.move && assert.equal(q.nade?.arm, 0)); go(g, .1, { held: { fire: true } }); assert.ok(G.nade.arm > 0, 'goes on afterwards');
  const b = alone(), B = b.player; go(b, .4, F); go(b, .075, { ...F, pressed: ['melee'] }); assert.ok(B.melee); B.v.x = 2.85; B.p.x = -4.4; go(b, 2 * H, { ...F, pressed: ['jump'] }); assert.equal(B.state, 'climb'); go(b, H, { ...F, pressed: ['melee'] }); assert.equal(B.melee, null);
});
test('crouch waits for the end: a slide out of a sprint, else a crouch; let go, the sprint is over; jump at the end jumps', () => {
  const a = alone(); begun(a); go(a, .05, { ...F, pressed: ['slide'] }); rest(a); go(a, 3 * H, F); assert.equal(a.player.state, 'slide'); const b = alone(); begun(b); go(b, .05, { ly: -.6, pressed: ['slide'] }); b.player.sprint = false; rest(b, { ly: -.6 }); go(b, .4, { ly: -.6 }); assert.equal(b.player.low, 1);
  const c = alone(); begun(c); rest(c, {}); go(c, .3); assert.ok(!c.player.sprint && c.player.speed < .01); const d = alone(); begun(d); go(d, d.player.move.time - .1, F); go(d, H, { ...F, pressed: ['jump'] }); go(d, .3, F); assert.ok(!d.player.grounded);
  const low = alone(), P = low.player; go(low, .4, { pressed: ['slide'] }); assert.equal(P.low, 1); P.p.x = -4.1; go(low, 2 * H, { ...F, pressed: ['jump'] }); assert.equal(P.state, 'climb'); rest(low, {}); assert.equal(P.low, 0, 'out of a crouch she stands up');
});
test('crouch, a knockdown and something that closes above let go of the edge until the body is over it, afterwards she ends up on top', () => {
  for (const [name, act] of [['crouch', e => go(e, H, { pressed: ['slide'] })], ['knockdown', e => { e.player.down = 1.5; go(e, H); }], ['gate', e => { const { to } = e.player.move; e.level.shut = [{ x0: to.x - .1, x1: to.x + .1, z0: -9, z1: -6, y0: 2.4, y1: 5, kind: 'gate' }]; go(e, H); }]]) for (const part of [.05, .3, .55, .66, .78]) {
    if (name === 'gate' && part > .7) continue; const e = alone(STACK), P = e.player; pull(e); go(e, P.move.time * part, {}); const over = part > inOf(P.move); act(e); assert.equal(P.state, over ? 'climb' : 'run', `${name} ${part}`); if (over) rest(e, {}); go(e, 1.2); assert.ok(P.grounded && Math.abs(P.p.y - (over ? 2.4 : 0)) < 1e-6, `${name} ${part}: ${P.p.y}`); assert.ok(!hits(P.p.x, P.p.z, P.p.y, 1, FEEL.radius - .01).length, 'in the box');
  }
});
test('a knockdown does not stop it, a push neither; a gate that closes behind it sends her back', () => {
  const e = alone(), P = e.player; begun(e); go(e, .2, F); P.down = 1.5; P.v.z += 5; rest(e); assert.ok(P.p.x > -1.9 && Math.abs(P.p.z + 5.2) < .01); assert.ok(P.down > 0); go(e, .5); assert.ok(P.grounded);
  const g = alone(), G = g.player; begun(g); const { from, to } = G.move; go(g, .3, F); g.level.shut = [{ x0: to.x - .1, x1: to.x + .1, z0: -9, z1: 0, y0: 0, y1: 3, kind: 'gate' }]; rest(g, {}); assert.ok(Math.hypot(G.p.x - from.x, G.p.y - from.y) < .05, `${G.p.x}, ${from.x}`); assert.equal(G.state, 'run'); assert.ok(G.speed < .1);
  assert.equal(e.mode.occupied, false); const o = alone(); begun(o); assert.equal(o.mode.occupied, true); assert.equal(o.player.tall, FEEL.vaultTall); assert.ok(!o.player.dodging);
});

const place = (M, b, [x, y, z]) => [0, 1, 2].map(r => M[b * 12 + r * 4] * x + M[b * 12 + r * 4 + 1] * y + M[b * 12 + r * 4 + 2] * z + M[b * 12 + r * 4 + 3]), apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const ankle = (M, i) => place(M, BONE.leg[i] + 4, REST.limbs[i].leg[2].o), knee = (M, i) => place(M, BONE.leg[i] + 3, REST.limbs[i].leg[1].o), wrist = (M, i) => place(M, BONE.arm[i] + 4, REST.limbs[i].arm[2].o), palmOf = (M, i) => place(M, BONE.arm[i] + 4, add(REST.limbs[i].arm[2].o, REST.limbs[i].arm[2].y, .08));
test('the palm lies on the top, feet, knees and hips go over it, nothing jumps: both characters, both shoulders, every gun', () => {
  const railing = { at: [-9.75, 3.4, -27.8] }; for (const [where, sprint, before] of [[{}, true], [railing, false, .22]]) for (const manner of [null, TROT]) for (const side of [1, -1]) for (const gun of [0, 1, 2, 3, 'bare']) {
    const e = alone(where), P = e.player, pose = { manner }, h = 1 / 120, text = `${before || (sprint ? 'sprint' : 'jog')}, ${manner ? 'Detective' : 'Scavenger'}, side ${side}, gun ${gun}`; P.side = P.shoulder = side; if (gun === 'bare') P.bare = true; else P.weapon = gun; let last = null, held = 0, m = null, worst = [0, 0, 0];
    const run = i => { e.frame(h, { ...idle, ...F, ...i }); figure(P, P.p, h, pose); }; for (let t = 0; t < (before || (sprint ? .35 : .475)); t += h) run({ pressed: sprint && !t ? ['sprint'] : [] });
    for (let i = 0; i < 150; i++) {
      run({ pressed: i ? [] : ['jump'] }); m ||= P.move; assert.ok(m, `${text}: no vault`); const M = pose.bones; assert.ok(M.every(Number.isFinite)); const { dir: d, hand } = m, along = q => (q[0] - hand.x) * d.x + (q[2] - hand.z) * d.z;
      if (P.move) { for (const [name, q] of [['hips', place(M, BONE.pelvis, REST.pelvis.o)], ...[0, 1].flatMap(k => [['ankle', ankle(M, k)], ['knee', knee(M, k)]])]) { const s = along(q); assert.ok(!(s > -m.near + .01 && s < m.far - .01 && q[1] < hand.y - .02), `${text}: ${name} in it by ${hand.y - q[1]} at ${P.time / m.time}`); } if (apart(palmOf(M, side > 0 ? 1 : 0), [hand.x, hand.y, hand.z]) < .08) held += h; }
     const now = { f: [0, 1].map(k => ankle(M, k)), w: [0, 1].map(k => wrist(M, k)), c: BONE.coat.map((b, k) => place(M, b, add(REST.coat[k].o, [0, -1, 0], .52))), p: { ...P.p } }; if (last) ['f', 'w', 'c'].forEach((k, j) => now[k].forEach((q, n) => { const o = last[k][n]; worst[j] = Math.max(worst[j], Math.hypot(q[0] - o[0] - now.p.x + last.p.x, q[1] - o[1] - now.p.y + last.p.y, q[2] - o[2] - now.p.z + last.p.z)); })); last = now;
    }
    if (process.env.SHOW) console.log(text, 'on it', held.toFixed(3), 's, foot, hand, hem', worst.map(v => v.toFixed(3)).join()); assert.ok(held > (where.at ? .05 : .1), `${text}: the hand is on it for ${held} s`); assert.ok(worst[0] < .2 && worst[1] < .15 && worst[2] < .2, `${text}: a jump of ${worst}`);
  }
});
test('up onto it: hands on the edge, nothing of the body in the box, nothing jumps: both characters, both shoulders, every gun', () => {
  for (const [where, before] of [[{}, .475], [{}, 1], [STACK, .52], [STACK, 1]]) for (const manner of [null, TROT]) for (const side of [1, -1]) for (const gun of [0, 1, 2, 3, 'bare']) {
    const e = alone(where), P = e.player, pose = { manner }, h = 1 / 120, tall = where === STACK, text = `${tall ? 'stack' : 'crate'} after ${before} s, ${manner ? 'Detective' : 'Scavenger'}, side ${side}, gun ${gun}`; P.side = P.shoulder = side; if (gun === 'bare') P.bare = true; else P.weapon = gun; let last = null, m = null, worst = [0, 0, 0]; const held = [0, 0], run = i => { e.frame(h, { ...idle, ...i }); figure(P, P.p, h, pose); }; for (let t = 0; t < before; t += h) run(F);
    for (let i = 0; i < 180; i++) {
      run({ ...(i ? {} : F), pressed: i ? [] : ['jump'] }); m ||= P.move; assert.ok(m?.climb, `${text}: no way up`); const M = pose.bones; assert.ok(M.every(Number.isFinite)); const { dir: d, hand } = m, along = q => (q[0] - hand.x) * d.x + (q[2] - hand.z) * d.z;
      for (const [name, q] of [['hips', place(M, BONE.pelvis, REST.pelvis.o)], ['chest', place(M, BONE.chest, REST.chest.o)], ...[0, 1].flatMap(k => [['ankle', ankle(M, k)], ['knee', knee(M, k)], ['toes', place(M, BONE.leg[k] + 4, [k ? -.1 : .1, .03, .14])]])]) assert.ok(along(q) < .02 || q[1] > hand.y - .02, `${text}: ${name} in it by ${hand.y - q[1]} at ${P.time / m.time}`);
      for (const k of [0, 1]) { const q = palmOf(M, k); if (P.move && Math.abs(q[1] - hand.y) < .08 && Math.abs(along(q) - (tall ? .04 : .12)) < .08) held[k] += h; }
      const now = { f: [0, 1].map(k => ankle(M, k)), w: [0, 1].map(k => wrist(M, k)), c: BONE.coat.map((b, k) => place(M, b, add(REST.coat[k].o, [0, -1, 0], .52))), p: { ...P.p } }; if (last) ['f', 'w', 'c'].forEach((k, j) => now[k].forEach((q, n) => { const o = last[k][n]; worst[j] = Math.max(worst[j], Math.hypot(q[0] - o[0] - now.p.x + last.p.x, q[1] - o[1] - now.p.y + last.p.y, q[2] - o[2] - now.p.z + last.p.z)); })); last = now;
    }
    if (process.env.SHOW) console.log(text, 'hands on it', held.map(v => v.toFixed(2)).join(), 's, foot, hand, hem', worst.map(v => v.toFixed(3)).join()); assert.ok(tall ? Math.min(...held) > .4 : held[side > 0 ? 1 : 0] > .2, `${text}: hands on it ${held}`); assert.ok(worst.every(w => w < .2), `${text}: a jump of ${worst}`);
  }
});
test('a pull-up: she pushes herself up first, then each knee comes forward over the edge; no leg goes out sideways, no foot behind her back', () => {
  for (const top of [1.5, 2, 2.5, 2.9]) for (const manner of [null, TROT]) for (const side of [1, -1]) {
    const P = nearby([thing(top)], { x: -1 }), pose = { manner }, text = `${top} m, ${manner ? 'Detective' : 'Scavenger'}, side ${side}`; P.side = P.shoulder = side; let m = null, out = 0, behind = -1, done = false;
    for (let i = 0; i < 700 && !(m && !P.move); i++) { const pressed = !done && P.p.x > (top > 2.5 ? -.2 : .35) ? ['jump'] : []; done ||= pressed.length > 0; steps(P, 2, { pressed }); figure(P, P.p, 2 * H, pose); m ||= P.move; if (!P.move || P.time / m.time < .2) continue;
      for (const k of [0, 1]) { const M = pose.bones, hip = place(M, BONE.leg[k] + 1, REST.limbs[k].leg[0].o), q = knee(M, k), a = ankle(M, k); out = Math.max(out, Math.atan2((q[2] - hip[2]) * (k ? -1 : 1), Math.hypot(q[0] - hip[0], q[1] - hip[1])) * 180 / Math.PI); behind = Math.max(behind, a[1] - hip[1]); } }
    assert.ok(m?.climb && m.high > FEEL.vaultTo, `${text}: no pull-up`); if (process.env.SHOW) console.log(text, 'thigh out', out.toFixed(0), 'ankle over the hip', behind.toFixed(2)); assert.ok(out < 45, `${text}: a thigh is ${out} degrees out to the side`); assert.ok(behind < -.15, `${text}: an ankle comes up to ${behind} m from the hip`);
  }
});
test('over a tall rail: both hands on it, a foot steps on it, one hand stays; nothing jumps, nothing rests: both characters, both shoulders', t => {
  pulls(t);
  for (const manner of [null, TROT]) for (const side of [1, -1]) for (const gun of [0, 1, 'bare']) {
    const e = alone(TALL), P = e.player, pose = { manner }, text = `${manner ? 'Detective' : 'Scavenger'}, side ${side}, gun ${gun}`, h = 1 / 120; P.side = P.shoulder = side; if (gun === 'bare') P.bare = true; else P.weapon = gun; let last = null, m = null, stood = 0, both = 0, one = 0, worst = 0, order = []; const run = i => { e.frame(h, { ...idle, ...i }); figure(P, P.p, h, pose); }, note = n => order.includes(n) || order.push(n); for (let i = 0; i < 12; i++) run(F);
    for (let i = 0; i < 160; i++) { run({ ...F, pressed: i ? [] : ['jump'] }); m ||= P.move; assert.ok(m?.over, text); const M = pose.bones, { dir: d, hand } = m, right = { x: -d.z, z: d.x }, bar = q => hand.y + m.tilt * ((q[0] - hand.x) * right.x + (q[2] - hand.z) * right.z), off = q => Math.hypot((q[0] - hand.x) * d.x + (q[2] - hand.z) * d.z, q[1] - bar(q)), palms = [0, 1].map(k => off(palmOf(M, k)) < .09), feet = [0, 1].map(k => ankle(M, k));
      if (P.move) { if (palms[0] && palms[1]) { both += h; note('both hands'); } else if (palms[m.e > 0 ? 0 : 1] && order.includes('foot on it')) { one += h; note('one hand'); } if (off([feet[m.e > 0 ? 1 : 0][0], feet[m.e > 0 ? 1 : 0][1] - .08, feet[m.e > 0 ? 1 : 0][2]]) < .05) { stood += h; note('foot on it'); }
        for (const [n, q] of [['hips', place(M, BONE.pelvis, REST.pelvis.o)], ['foot', feet[0]], ['foot', feet[1]]]) assert.ok(Math.abs((q[0] - hand.x) * d.x + (q[2] - hand.z) * d.z) > .05 || q[1] > bar(q) - .02, `${text}: ${n} through the rail at ${P.time / m.time}`); }
      const now = [...feet, wrist(M, 0), wrist(M, 1)]; if (last) now.forEach((q, k) => { worst = Math.max(worst, Math.hypot(q[0] - last[k][0], q[1] - last[k][1], q[2] - last[k][2])); }); last = now; }
    if (process.env.SHOW) console.log(text, 'both hands', both.toFixed(2), 'one', one.toFixed(2), 'foot on it', stood.toFixed(2), 'fastest', worst.toFixed(3), order.join()); assert.ok(both > .35 && one > .08 && stood > .08, `${text}: ${both}, ${one}, ${stood}`); assert.equal(order.join(), 'both hands,foot on it,one hand', text); assert.ok(worst < .15, `${text}: ${worst} m in a picture`);
  }
});
test('the gun is on the back during a pull-up and never floats: once it is before her, a hand has it', t => {
  pulls(t);
  for (const [where, start] of [[STACK, pull], [TALL, e => press(e)]]) for (const side of [1, -1]) for (const gun of [0, 1, 2, 3]) { const e = alone(where), P = e.player, pose = {}, frame = e.frame.bind(e); P.side = P.shoulder = side; P.weapon = gun; let back = false, was = 0; e.frame = (dt, i) => { frame(dt, i); figure(P, P.p, dt, pose); back ||= pose.bare > .98; if (back && pose.bare < .45) { const g = place(pose.bones, BONE.gun, [0, -.075, -.012]), d = Math.min(...[0, 1].map(i => apart(g, palmOf(pose.bones, i)))); was = Math.max(was, d); } }; start(e); rest(e); go(e, .3); assert.ok(back && was < (side > 0 ? .13 : .18) /* the right hand takes it from the body and passes it to the left one, as everywhere */, `gun ${gun}, side ${side}: ${was} m from the hand`); }
});
test('hands open at an edge and the shoulders go up with them; running, aiming and reloading they are fists and the shoulders stay', () => {
  const size = (M, b) => Math.hypot(M[b * 12], M[b * 12 + 4], M[b * 12 + 8]), joint = (M, i) => apart(place(M, BONE.arm[i] + 1, REST.limbs[i].arm[0].o), place(M, BONE.chest, add(REST.chest.o, [i ? -.18 : .18, .06, 0])));
  for (const manner of [null, TROT]) { const e = alone(STACK), P = e.player, pose = { manner }; let opened = 0, up = 0; const run = (n, i, each) => { for (let k = 0; k < n; k++) { e.frame(H, { ...idle, ...i, pressed: k ? [] : i.pressed || [] }); figure(P, P.p, H, pose); each(pose.bones); } }, plain = M => [0, 1].forEach(i => { assert.ok(size(M, BONE.fist[i]) > .99 && size(M, BONE.palm[i]) < .01); assert.ok(joint(M, i) < 1e-5); });
    P.ammo[P.weapon] = 1; run(60, { held: { aim: true } }, plain); run(60, { pressed: ['reload'] }, plain); run(125, F, plain); run(200, { ...F, pressed: ['jump'] }, M => { if (P.move) for (const i of [0, 1]) { opened += size(M, BONE.palm[i]) > .99 && size(M, BONE.fist[i]) < .01; up = Math.max(up, joint(M, i)); } }); assert.ok(opened * H > .8 && up > .05 && up < .16, `open for ${opened * H} s, the shoulder ${up} m up`); }
});
test('hips, head and camera flow: no stop on the way, no kick from one step to the next', () => {
  for (const [name, where, start, input] of [['vault', {}, begun, F], ['up on top', {}, up, {}], ['up on top, on the move', {}, up, F], ['stack', STACK, pull, {}], ['stack, on the move', STACK, pull, F], ['tall rail', TALL, e => press(e), F], ['tall rail at 45 degrees', turned(TALL, 45), e => press(e), F], ['low rail', LOW, e => press(e), F]]) for (const manner of [null, TROT]) {
    const e = alone(where), P = e.player, pose = { manner }, frame = e.frame.bind(e), rows = []; e.frame = (dt, i) => { frame(dt, i); figure(P, P.p, dt, pose); if (P.move || rows.length) rows.push([place(pose.bones, BONE.pelvis, REST.pelvis.o), place(pose.bones, BONE.head, HEAD), [e.cam.x, e.cam.y, e.cam.z]]); }; start(e); rest(e, input); const n = rows.length; go(e, .15, input);
    ['hips', 'head', 'camera'].forEach((part, k) => { const v = rows.slice(1).map((r, i) => r[k].map((c, j) => (c - rows[i][k][j]) / H)); let still = 0, jolt = 0, at = 0; v.forEach((q, i) => { if (i > 8 && i < n - 8 && Math.hypot(...q) < .12) still += H; const j = i ? Math.hypot(...q.map((c, j) => c - v[i - 1][j])) : 0; if (j > jolt) { jolt = j; at = i / n; } }); if (process.env.SHOW) console.log(name, part, 'still', still.toFixed(3), 'jolt', jolt.toFixed(2), 'at', at.toFixed(2)); assert.ok(still < .04, `${name}: ${part} still for ${still} s`); assert.ok(jolt < (part === 'camera' ? 1 : 3.5), `${name}: ${part} jolts by ${jolt} m/s at ${at}`); });
  }
});
test('the other player gets the whole move, and a bullet at the head meets the head that is drawn', t => {
  pulls(t);
  const e = new Engine(defaultSettings()), mate = new Mate(), m = new Versus(e, { place: 'crossdock', seed: 5, side: -1, mate, level: 3, status: () => '', ping: () => 0, match: freshMatch(), say() {} }), { them: rival } = m; m.t = 1;
  for (const [where, runs, state] of [[{}, 42, 'vault'], [{}, 57, 'climb'], [STACK, 63, 'climb'], [TALL, 12, 'climb']]) {
  const a = alone(where), P = a.player, own = {}, seen = {}, wire = () => { const q = unpack(JSON.parse(JSON.stringify(pack(P, 1)))); assert.ok(q); mate.show(q, q, 0, 0); mate.here = true; figure(P, P.p, 1 / 120, own); figure(mate, mate.p, 1 / 120, seen); }; for (let i = 0; i < runs; i++) { a.frame(1 / 120, { ...idle, ...F, pressed: i || state === 'climb' ? [] : ['sprint'] }); wire(); }
  let n = 0; for (let i = 0; i < 160; i++) {
    a.frame(1 / 120, { ...idle, ...F, pressed: i ? [] : ['jump'] }); wire(); assert.equal(mate.state, P.state); if (!i) assert.equal(P.state, state); if (P.move) { n++; assert.equal(mate.move.e, P.move.e); assert.equal(!!mate.move.over, !!P.move.over); assert.ok(Math.abs((mate.move.tilt || 0) - (P.move.tilt || 0)) < 1e-3); assert.ok(Math.abs(mate.move.hand.x - P.move.hand.x) < 1e-3); const k = rival.skull, head = place(seen.bones, BONE.head, HEAD); assert.ok(Math.hypot(k.x - head[0], k.y - head[1], k.z - head[2]) < .12, `${P.time / P.move.time}: ${[k.x - head[0], k.y - head[1], k.z - head[2]]}`); } else assert.equal(mate.move, null);
    for (const b of [BONE.head, BONE.arm[1] + 4, BONE.leg[0] + 4]) assert.ok(apart(place(own.bones, b, [0, 1, 0]), place(seen.bones, b, [0, 1, 0])) < .02);
  } assert.ok(n > 50);
  }
});

/* CATCHING IN THE AIR. Somebody alone before a few boxes, +x is ahead; her own steps only, so the numbers are exact */
const nearby = (solid, p = {}, v = {}) => { setLevel({ solid, shut: [], ramps: [], base: 0, zones: [{ id: 'a', rect: [-50, -50, 50, 50, -10, 50] }] }); const P = new Player(0, 0); Object.assign(P.p, { x: 0, y: 0, z: 0 }, p); Object.assign(P.v, v); P.yaw = P.body = EAST; if (P.p.y > 0) { P.grounded = false; P.leapt = true; P.airTime = 9; } P.heardOf = []; return P; };
const steps = (P, n, i = {}, each) => { for (let k = 0; k < n; k++) { P.step(H, { x: 0, y: -1, held: {}, ...i, pressed: k ? [] : i.pressed || [] }, name => P.heardOf.push(name)); each?.(P); } return P; };
const thing = (y1, more = {}) => ({ x0: 1, x1: 4, z0: -4, z1: 4, y0: 0, y1, kind: 'stack', ...more }), balcony = y => [{ x0: 1, x1: 6, z0: -4, z1: 4, y0: y - .25, y1: y, kind: 'deck' }, { x0: .96, x1: 1.04, z0: -4, z1: 4, y0: y, y1: y + 1.1, kind: 'rail', thin: true }];
const AT = { x: .5, y: 3 }, caughtBy = (P, i, n = 60) => { for (let k = 0; k < n && !P.move && !P.grounded; k++) steps(P, 1, i); return P.move; };
test('in the air her hands take an edge at the height of shins, hips, chest and over the head: from where she is, with the speed she has, no hang', () => {
  for (const [name, high] of [['shin', .55], ['hips', .9], ['chest', 1.35], ['overhead', 1.75], ['long arms', 1.95]]) for (const [vx, vy] of [[0, 0], [2.85, 0], [2.85, -1.2], [5.3, -.5], [2.85, 2]]) {
    const text = `${name}, ${vx} and ${vy} m/s`, y0 = 5, P = nearby([thing(y0 + high)], { x: .5 - .04 * vx, y: y0 }, { x: vx, y: vy }), apex = vy > 0 && vy * vy / 42 >= high - .25; if (high > 1.9 && vy < -1) continue; let last = { ...P.p }, was = { x: vx, y: vy }, still = 0, hung = 0, lowest = y0, t = 0; steps(P, 1); if (apex) { assert.equal(P.move, null, `${text}: she gets there without hands`); continue; }
    assert.equal(P.state, 'climb', text); const m = P.move, k0 = m.begin; assert.ok(Math.abs(m.high - high) < 1e-9); assert.ok(Math.abs(P.p.x - last.x - vx * H) < .012 && Math.abs(P.p.y - y0 - vy * H) < .006, `${text}: ${P.p.x - last.x}, ${P.p.y - y0} m in the first step`);
    for (last = { ...P.p }, t = H; P.move; t += H) { steps(P, 1, {}, q => { const v = { x: (q.p.x - last.x) / H, y: (q.p.y - last.y) / H }; assert.ok(Math.hypot(v.x - was.x, v.y - was.y) < 1.2, `${text}: a jolt of ${Math.hypot(v.x - was.x, v.y - was.y)} m/s at ${q.time / m.time}`); was = v; last = { ...q.p }; if (t > .03 && q.time < m.time * .5) { still = Math.hypot(v.x, v.y) < .15 ? still + H : 0; hung = Math.max(hung, still); } lowest = Math.min(lowest, q.p.y); assert.ok(!hits(q.p.x, q.p.z, q.p.y, 1.2, FEEL.radius - .02).length, `${text}: in the box`); }); }
    assert.ok(hung <= .1, `${text}: hangs for ${hung} s`); assert.ok(lowest > y0 + high - FEEL.catchTo - .01, `${text}: farther down than her arms are long`); assert.ok(Math.abs(t - m.time * (1 - k0)) < 2 * H); steps(P, 30, { y: 0 }); assert.ok(P.grounded && Math.abs(P.p.y - y0 - high) < 1e-9, text); if (process.env.SHOW) console.log(text, t.toFixed(2), 's, hung', hung.toFixed(3));
  }
  /* the higher she is, the shorter */
  const long = h => { const m = steps(nearby([thing(5 + h)], { x: .5, y: 5 }), 1).move; return m.time * (1 - m.begin); }; assert.ok(long(.6) < long(1.2) && long(1.2) < long(1.9) && long(.6) < .7 && long(1.9) < 1.75, `${long(.6)}, ${long(1.9)}`);
});
test('a jump from the ground catches edges up to 3.1 m, not 3.2 m; a thing she could climb from the floor, but jumped at too early, as well', () => {
  for (const [top, sprint] of [[1.6, false], [2.4, false], [2.9, false], [3.1, false], [2.9, true], [3.2, false]]) for (const press of [1, 1.25, 1.5]) { const P = nearby([thing(top)], { x: -3 }); steps(P, 1, { pressed: sprint ? ['sprint'] : [] }); while (P.p.x < 1 - press) steps(P, 1); steps(P, 1, { pressed: ['jump'] }); assert.equal(P.state, 'run'); let high = 0; steps(P, 400, {}, q => { if (q.move) high = q.move.high; }); const text = `${top} m, pressed ${press} m before it${sprint ? ', sprint' : ''}`; if (top > 3.15) assert.equal(high, 0, text); else { assert.ok(high > .5 && high <= FEEL.catchTo, `${text}: ${high}`); assert.ok(P.grounded && Math.abs(P.p.y - top) < 1e-9, `${text}: ${P.p.y}`); } }
});
test('the press: a jump counts, off an edge only Jump held or pressed again; the stick has to point there, crouch refuses', () => {
  const fresh = () => nearby([thing(4.5)], AT); assert.ok(caughtBy(fresh()));
  for (const [name, i] of [['free', { y: 0 }], ['drifting', { y: -.15 }], ['back', { y: 1 }], ['aside', { x: 1, y: 0 }], ['crouch', { held: { slide: true } }]]) assert.equal(caughtBy(fresh(), i), null, name);
  for (const [name, i, does] of [['nothing', {}, false], ['held', { held: { jump: true } }, true], ['pressed', { pressed: ['jump'] }, true]]) { const P = fresh(); P.leapt = false; steps(P, 1, i); assert.equal(!!P.move, does, name); }
  /* really off an edge: from a deck over a gap to the next one, 1.2 m higher */
  for (const held of [{}, { jump: true }]) { const P = nearby([{ x0: -5, x1: -1, z0: -4, z1: 4, y0: 0, y1: 4, kind: 'deck' }, thing(4.9, { x0: -.05 })], { x: -2.5, y: 4 }); P.grounded = true; P.leapt = false; let got = false; steps(P, 300, { held }, q => { got ||= !!q.move; }); assert.equal(got, !!held.jump, `held: ${!!held.jump}`); }
});
test('crouch and the stick pulled back let go, from the floor too; the same edge waits 0.4 s, another one does not', () => {
  for (const [name, i] of [['crouch', { y: 0, pressed: ['slide'] }], ['pulled back', { y: 1 }]]) { const P = nearby([thing(9)], { x: .5, y: 7.3 }); steps(P, 1); assert.ok(P.move); steps(P, 40); steps(P, 1, i); assert.equal(P.state, 'run', name); assert.ok(!P.grounded && !P.move); const y = P.p.y; let n = 0; P.p.y = y; for (; n < 200 && !P.move; n++) { P.p.y = y; P.v.y = 0; P.buf.slide = 0; steps(P, 1, { held: { jump: true } }); } assert.ok(Math.abs(n * H - FEEL.catchAgain) < 3 * H, `${name}: again after ${n * H} s`); }
  { const P = nearby([thing(9)], { x: .5, y: 7.3 }); steps(P, 1); steps(P, 1, { y: 1 }); steps(P, 1, { y: 0 }); for (let k = 0; k < 150; k++) { P.p.y = 7.3; P.v.y = 0; steps(P, 1); } assert.equal(P.move, null, 'without a new press never again'); }
  { const Q = nearby([thing(9)], { x: .5, y: 7.3 }); steps(Q, 1); steps(Q, 1, { y: 1 }); setLevel({ solid: [thing(8.5)], shut: [], ramps: [], base: 0, zones: zones() }); steps(Q, 1, { held: { jump: true } }); assert.ok(Q.move, 'another edge at once'); }
  const e = alone(STACK); pull(e); go(e, .3, F); go(e, H, { ly: 1 }); assert.equal(e.player.state, 'run'); go(e, 1); assert.ok(e.player.grounded && e.player.p.y < 1e-9);
});
test('never glass, a shut gate, a wall, a roof, a sill, a stair, something narrow, without room for hands, body or head, or out of the map; not in the pool', () => {
  const get = (solid, zone) => { const P = nearby(solid, AT); if (zone) zones()[0].rect = zone; return caughtBy(P, {}, 40); }; assert.ok(get([thing(4.5)])); for (const kind of ['glass', 'gate', 'wall', 'roof', 'sill', 'under', 'step']) assert.equal(get([thing(4.5, { kind, step: kind === 'step', thin: kind === 'glass' })]), null, kind); assert.equal(get([thing(4.5, { x1: 1.4 })]), null, 'narrow');
  const block = { x0: 1.2, x1: 4, z0: -4, z1: 4, y0: 4.5, y1: 9, kind: 'wall' }; assert.equal(get([thing(4.5), block]), null, 'something on it'); assert.equal(get([thing(4.5), { ...block, x0: 0, y0: 6.2 }]), null, 'a ceiling'); assert.ok(get([thing(4.5), { ...block, x0: 0, y0: 6.4 }])); assert.equal(get([thing(4.5), { ...block, x0: 1, x1: 1.06, y1: 6, kind: 'glass', thin: true }]), null, 'glass on its edge'); assert.equal(get([thing(4.5)], [-50, -50, 1.2, 50, -10, 50]), null, 'out of the map');
  const P = nearby([thing(4.5)], AT); setLevel({ solid: [thing(4.5)], shut: [], ramps: [], base: 0 }); assert.equal(caughtBy(P), null, 'no areas');
});
test('a floor above with a railing: over it, by the rail or by the edge under it; a rail at the height of her hips with one hand', t => {
  pulls(t);
  for (const [floor, y, state] of [[5, 4.2, 'climb'], [5, 3.4, 'climb'], [5, 4.9, 'vault'], [5, 5.4, 'vault']]) for (const vy of [0, -1]) for (const vx of [0, 2.85]) { const P = nearby(balcony(floor), { x: .4, y }, { x: vx, y: vy }), text = `${y} under ${floor}, ${vx}, ${vy}`, m = caughtBy(P); assert.ok(m, text); assert.equal(P.state, state, text); while (P.move) steps(P, 1, {}, q => assert.ok(!hits(q.p.x, q.p.z, q.p.y, 1.2, FEEL.radius - .03).some(b => !b.thin), `${text}: in the floor at ${q.time / m.time}`)); steps(P, 20, { y: 0 }); assert.ok(P.grounded && P.p.y === floor && P.p.x > 1.04 + FEEL.radius - .01, `${text}: ${P.p.x}, ${P.p.y}`); }
});
test('at 0 to 44 degrees and turned to every side: caught, on top, no jump in place', () => {
  for (const deg of [0, 20, -35, 44]) for (const v of [0, 2.85, 5.3]) { const a = deg * Math.PI / 180, P = nearby([thing(4.6)], { x: .45, y: 3 }, { x: v * Math.cos(a), z: v * Math.sin(a) }); P.yaw += a; const m = caughtBy(P), text = `${deg} degrees, ${v} m/s`; assert.ok(m, text); let last = { ...P.p }; while (P.move) steps(P, 1, {}, q => { const d = Math.hypot(q.p.x - last.x, q.p.y - last.y, q.p.z - last.z); assert.ok(d < .035, `${text}: ${d} m in a step`); last = { ...q.p }; }); assert.ok(Math.abs(P.p.y - 4.6) < 1e-9, text); }
});
test('on all maps, 3 seeds: whatever she catches in the air, the landing is free, inside the map and can be left, and nothing is in the way', () => {
  let n = 0; const kinds = new Set(); for (const plan of [...SITES, siteOf('crossdock'), siteOf('proving')]) for (let seed = 1; seed <= 3; seed++) { const l = site(plan, rng(seed)); setLevel(l); const free = (x, y, z) => !hits(x, z, y, FEEL.tall, FEEL.radius - .01).length; let here = 0;
    for (const b of l.solid) if (!['earth', 'lid', 'step'].includes(b.kind)) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const half = dx ? (b.z1 - b.z0) / 2 : (b.x1 - b.x0) / 2; for (let w = -half + .3; w <= Math.max(half - .3, -half + .3); w += 1.7) for (const high of [.6, 1.1, 1.7, 1.95]) for (const [v, vy] of [[2.85, 0], [0, -2], [5.3, 3]]) {
      const x = dx ? (dx > 0 ? b.x0 - .5 : b.x1 + .5) : (b.x0 + b.x1) / 2 + w, z = dz ? (dz > 0 ? b.z0 - .5 : b.z1 + .5) : (b.z0 + b.z1) / 2 + w, p = { x, y: b.y1 - high, z }; if (!free(x, p.y, z) || !zoneAt(l.zones, { ...p, y: p.y + .3 }) || support(x, z, p.y, .17) > p.y) continue; const m = caught(p, { x: dx, z: dz }, { x: dx * v, y: vy, z: dz * v }); if (!m) continue; here++; kinds.add(b.kind);
      const { to } = m, ground = support(to.x, to.z, to.y, FEEL.radius * .5), text = `${plan.id} ${seed}: ${b.kind} from ${[x, p.y, z].map(q => q.toFixed(2))} along ${[dx, dz]}`; assert.ok(free(to.x, to.y, to.z) && free(to.x, ground, to.z), `${text}: into something`); assert.ok(zoneAt(l.zones, { ...to, y: ground + .3 }), `${text}: out of the map`); const s = wayOf(m, (m.begin || 0) * m.time), o = wayOf(m, m.time); assert.ok(Math.hypot(s.x - x, s.y - p.y, s.z - z) < 1e-6 && Math.hypot(o.x - to.x, o.y - to.y, o.z - to.z) < 1e-6, text);
      for (let k = m.begin || 0; k <= 1; k += .06) { const q = wayOf(m, k * m.time); assert.ok(!hits(q.x, q.z, q.y, 1.2, FEEL.radius - .03).some(c => !c.thin), `${text}: in something at ${k}`); assert.ok(q.y >= support(q.x, q.z, q.y, 0) - .31, `${text}: in the floor`); }
      const at = { x: to.x, y: ground, z: to.z }; assert.ok([...Array(16)].some((_, i) => { const a = i * Math.PI / 8, d = { x: Math.cos(a), z: Math.sin(a) }; return [.15, .3, .5].every(s => { const X = to.x + d.x * s, Z = to.z + d.z * s; return free(X, support(X, Z, ground, .17), Z); }) || ahead(at, d, 0) || onto(at, d, 0); }), `${text}: a trap`); } } n += here; if (plan.id !== 'crossdock') assert.ok(here > 50, `${plan.id}: only ${here}`); }
  if (process.env.SHOW) console.log(n, 'catches', [...kinds].join()); for (const k of ['glass', 'gate', 'wall', 'roof', 'sill', 'under']) assert.ok(!kinds.has(k), k); assert.ok(n > 1000);
});
test('a catch is the same at 30, 60 and 240 pictures a second', () => {
  const at = fps => { const e = alone(STACK), P = e.player; P.p.x = -2.7; go(e, .1, F, fps); go(e, .2, { ...F, pressed: ['jump'] }, fps); let seen = P.move; go(e, .4, F, fps); seen ||= P.move; assert.ok(seen && seen.begin > 0, `${fps}: caught`); go(e, 1.2, {}, fps); assert.equal(count(e, 'jump'), 1); assert.equal(count(e, 'climb'), 1); assert.ok(Math.abs(P.p.y - 2.4) < 1e-9); return [P.p.x, P.p.y, P.p.z, seen.high, seen.from.x]; }, want = at(240); for (const fps of [30, 60]) at(fps).forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 1e-6, `${fps}: ${v}, ${want[i]}`));
});
test('a jump with nothing to catch is step for step the old one, Jump held or not, along walls and over what it clears by itself', () => {
  const run = (zoned, solid, input) => { const P = nearby(solid, { x: -4 }); if (!zoned) setLevel({ solid, shut: [], ramps: [], base: 0 }); const out = []; steps(P, 60, input); steps(P, 260, { ...input, pressed: ['jump'] }, q => out.push([q.p.x, q.p.y, q.p.z, q.v.x, q.v.y, q.v.z, q.eye, q.dip, q.state].join())); return out; };
  for (const solid of [[], [thing(9, { kind: 'wall' })], [thing(3.4)], [thing(.7, { x0: -1.6 })]]) for (const input of [{}, { held: { jump: true } }, { x: .5, y: -.8 }]) assert.deepEqual(run(true, solid, input), run(false, solid, input), JSON.stringify(solid));
});
test('caught in the air: both hands get to the edge, no limb jumps, both characters; the other player sees the same', t => {
  pulls(t);
  const mate = new Mate(); for (const [name, solid, x] of [['2.9 m', [thing(2.9)], -.2], ['2 m', [thing(2)], -.2], ['balcony', balcony(2), -.2]]) for (const manner of [null, TROT]) for (const side of [1, -1]) {
    const P = nearby(solid, { x: -2 }), pose = { manner }, seen = { manner }, h = 2 * H, text = `${name}, ${manner ? 'Detective' : 'Scavenger'}, side ${side}`; P.side = P.shoulder = side; P.arms = GUNS; P.ammo = GUNS.map(w => w.mag); let last = null, m = null, worst = 0, done = false; const held = [0, 0];
    for (let i = 0; i < 400; i++) { const pressed = !done && P.p.x > x ? ['jump'] : []; done ||= pressed.length > 0; steps(P, 2, { y: m && !P.move ? 0 : -1, pressed }); m ||= P.move; const q = unpack(JSON.parse(JSON.stringify(pack(P, 1)))); mate.show(q, q, 0, 0); figure(P, P.p, h, pose); figure(mate, mate.p, h, seen); const M = pose.bones; assert.ok(M.every(Number.isFinite)); assert.equal(mate.state, P.state); if (P.move) for (const b of [BONE.head, BONE.arm[1] + 4, BONE.leg[0] + 4]) { const off = apart(place(M, b, [0, 1, 0]), place(seen.bones, b, [0, 1, 0])); assert.ok(off < .02, `${text}: bone ${b} is ${off} m off for the other one, ${P.state}, picture ${i}`); }
      if (P.move) for (const k of [0, 1]) { const w = palmOf(M, k); if (Math.abs(w[1] - m.hand.y) < .09 && Math.abs(w[0] - m.hand.x) < .12) held[k] += h; } const now = [ankle(M, 0), ankle(M, 1), wrist(M, 0), wrist(M, 1)].map(q => [q[0] - P.p.x, q[1] - P.p.y, q[2] - P.p.z]); if (last) now.forEach((q, k) => { worst = Math.max(worst, apart(q, last[k])); }); last = now; }
    assert.ok(m?.begin > 0, `${text}: no catch`); if (process.env.SHOW) console.log(text, 'high', m.high.toFixed(2), 'hands', held.map(v => v.toFixed(2)).join(), 'fastest', worst.toFixed(3)); assert.ok(m.high > FEEL.vaultTo ? Math.min(...held) > (m.over ? .15 : .3) : held[m.e > 0 ? 0 : 1] > .15, `${text}: hands on it for ${held}`); assert.ok(worst < .2, `${text}: a limb jumps by ${worst}`);
  }
});
