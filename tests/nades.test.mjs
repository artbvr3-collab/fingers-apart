/* node --test tests/nades.test.mjs   the wheel of six, a grenade in the hand, its flight, the blast and the smoke. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Site } from '../js/modes/site.js';
import { Rooms } from '../js/modes/rooms.js';
import { ITEMS, FRAG, SMOKE, nearest, sectors } from '../js/core/heal.js';
import { DRAW, BACK, SWING, AFTER, FLY, FUSE, fly, due } from '../js/core/nades.js';
import { clear, meet, setLevel, support } from '../js/core/world.js';
import { figure } from '../js/figure.js';
import { VIEWS } from '../tools/look.mjs';
import { loadOf, SWAP } from '../js/core/player.js';
import { recoilOf } from '../js/core/recoil.js';
import { defaults } from '../js/core/bindings.js';
import { close, zoneAt } from '../js/core/site.js';
import { blastAt, spare, wound, HEALTH, SHIELD } from '../js/core/combat.js';
import { Foe } from '../js/core/foe.js';
import { Cloud, CLOUD, VEIL, CELL as GRID, SIZE, W, H, veiled } from '../js/core/smoke.js';
import { rng } from '../js/core/util.js';
import { SITES } from '../js/core/sites.js';

const PLACES = SITES.map(p => p.id);
const [MED, STIM, BAND, CELL] = [0, 1, 2, 3], idle = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }, FIRE = { held: { fire: true } }, HOLD = { held: { heal: true } };
/* a site with open gates and nobody in it; the run neither ends nor sends anybody */
const site = (place = 'factory', at = null, seed = 3) => { const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(seed), level: 3, place }); m.t = 1; for (const g of m.level.gates) { g.open = true; g.k = 1; } close(m.level); m.nav.gates(); e.foes = []; m.progress = () => {}; if (at) { const [x, v, y, yaw = 0] = at; e.player.p = { x, y, z: -v }; e.snap(); e.face(yaw * Math.PI / 180); } return e; };
const go = (e, sec, input = {}, fps = 120) => { for (let i = 0; i < Math.round(sec * fps); i++) e.frame(1 / fps, { ...idle, ...input, pressed: i ? [] : input.pressed || [] }); return e.player; };
const names = e => e.events.splice(0).map(q => q.name), tap = (e, a, held = {}) => go(e, 1 / 120, { pressed: [a], held });

test('the wheel: straight up, right, down and left are the four things of before, the grenades lie between them', () => {
  for (const n of [4, 6]) { assert.deepEqual([0, 90, 180, 270].map(d => nearest(d, n)), [MED, STIM, BAND, CELL]); const s = sectors(n); assert.ok(Math.abs(s.reduce((a, [, from, to]) => a + to - from, 0) - 360) < 1e-9); for (let d = 0; d < 360; d++) { const i = nearest(d + .01, n), [, from, to] = s[i]; assert.ok([d, d - 360].some(q => q + .01 >= from && q + .01 <= to), `${d}: ${i}`); } assert.ok(s.every(([, from, to]) => to - from >= 50)); }
  assert.deepEqual([50, 310].map(d => nearest(d, 6)), [FRAG, SMOKE]); assert.ok(ITEMS[FRAG].nade && ITEMS[SMOKE].nade && !ITEMS[CELL].nade);
});
test('a grenade from the wheel comes into the hand and is not used up; a tap goes on healing', () => {
  const e = site(), P = e.player, H = e.mode.heal; go(e, .4, { ...HOLD, pressed: ['heal'] }); assert.ok(H.open); go(e, .1, { ...HOLD, rx: .77, ry: -.64 }); assert.equal(H.pick, FRAG); go(e, .1); assert.equal(P.nade?.i, FRAG); assert.equal(H.stock[FRAG], 1); assert.equal(H.last, BAND, 'the tap still means the bandage');
  P.hp = 40; tap(e, 'heal', { heal: true }); go(e, .1); assert.equal(P.nade, null); assert.equal(H.use?.i, BAND); go(e, 2); assert.equal(P.hp, 70); assert.equal(H.stock[FRAG], 1);
  P.hp = 100; tap(e, 'grenade'); tap(e, 'heal', { heal: true }); go(e, .1); assert.equal(P.nade?.i, FRAG, 'nothing to heal: it stays in the hand');
});
test('one press takes the last grenade, another one puts it away; the swap and the reload button do so too, and nothing twice', () => {
  const e = site(), P = e.player, H = e.mode.heal; tap(e, 'grenade'); assert.equal(P.nade.i, FRAG); go(e, .5); tap(e, 'grenade'); assert.equal(P.nade, null); assert.equal(H.stock[FRAG], 1);
  tap(e, 'grenade'); go(e, .4); const gun = P.weapon; tap(e, 'swap'); go(e, 1); assert.equal(P.nade, null); assert.equal(P.weapon, gun, 'the gun is the same'); assert.equal(P.swap, 0);
  P.ammo[gun] = 3; tap(e, 'grenade'); go(e, .4); assert.equal(P.reload, 0); tap(e, 'reload'); go(e, .05); assert.equal(P.nade, null); assert.ok(P.reload > 0, 'puts away and reloads'); go(e, 3); assert.equal(P.ammo[gun], P.arms[gun].mag); assert.equal(P.reloads, 1);
});
test('holding the trigger brings the arm back, letting go throws; a short tap throws too; the gun does not shoot', () => {
  for (const hold of [1 / 60, .1, .6, 2]) for (const early of [0, .5]) {
    const e = site(), P = e.player, H = e.mode.heal; tap(e, 'grenade'); go(e, early); e.events.length = 0; go(e, hold, { ...FIRE, pressed: ['fire'] }); if (hold > .5) assert.ok(P.nade && H.stock[FRAG] === 1, 'held'); go(e, DRAW + BACK + SWING); assert.equal(P.nade, null, `${hold} ${early}`); assert.equal(H.stock[FRAG], 0); assert.equal(P.shots, 0); assert.deepEqual(names(e).filter(n => n === 'toss'), ['toss']); assert.equal(H.nade, SMOKE, 'the other one is next');
  }
  const e = site(), P = e.player; tap(e, 'grenade'); go(e, .4); tap(e, 'fire', { fire: true }); go(e, BACK + SWING); go(e, .1, { ...FIRE, pressed: ['fire'] }); assert.equal(P.shots, 0, 'the gun is not back yet'); go(e, AFTER, FIRE); assert.ok(P.shots > 0);
});
test('in the air, running, sliding and crouched it goes as well; a roll lowers the arm and keeps the grenade', () => {
  for (const [a, more] of [['jump', {}], ['sprint', { ly: -1 }], ['slide', {}]]) { const e = site('factory', [0, 14, 0, a === 'jump' ? 180 : 0]), P = e.player; /* looking at the crate there she would get up onto it */ tap(e, 'grenade'); go(e, .4, more); go(e, .15, { ...more, pressed: [a] }); go(e, .3, { ...more, ...FIRE, pressed: ['fire'] }); go(e, .15, more); assert.equal(e.mode.heal.stock[FRAG], 0, a); }
  const e = site('factory', [0, 14, 0]), P = e.player, H = e.mode.heal; tap(e, 'grenade'); go(e, .4); go(e, .3, { ...FIRE, pressed: ['fire'] }); go(e, .2, { ...FIRE, pressed: ['roll'], ly: -1 }); assert.equal(P.state, 'roll'); assert.equal(P.nade.arm, 0); go(e, 1); assert.equal(H.stock[FRAG], 1, 'let go in the roll: not thrown'); assert.ok(P.nade);
  go(e, .3, { ...FIRE, pressed: ['fire'] }); go(e, .9, { ...FIRE, pressed: ['roll'], ly: -1 }); assert.ok(P.nade.arm > .1, 'still held: the arm goes back again'); go(e, .3); assert.equal(H.stock[FRAG], 0);
});
test('taking one breaks a reload off without its sign, and the throw of an Anvil shot goes on below it', () => {
  const e = site(), P = e.player; P.ammo[P.weapon] = 0; tap(e, 'reload'); go(e, .5); assert.ok(loadOf(P)); tap(e, 'grenade'); assert.equal(P.reload, 0); assert.equal(loadOf(P), null); go(e, .5); tap(e, 'grenade'); go(e, .3); assert.equal(P.load, null); assert.equal(P.ammo[P.weapon], 0);
  tap(e, 'swap'); go(e, 1); tap(e, 'fire', { fire: true }); go(e, .1); const r = recoilOf(P); assert.ok(r.gun > .3, `${r.gun}`); const twin = site(), Q = twin.player; tap(twin, 'swap'); go(twin, 1); tap(twin, 'fire', { fire: true }); go(twin, .1); tap(e, 'grenade'); tap(twin, 'jump'); go(e, .2); go(twin, .2); assert.deepEqual(recoilOf(P), recoilOf(Q)); assert.ok(SWAP > 0);
});
test('a pause with the trigger held throws nothing, and with the wheel open uses nothing', () => {
  const e = site(), P = e.player, H = e.mode.heal; tap(e, 'grenade'); go(e, .4); go(e, .5, { ...FIRE, pressed: ['fire'] }); H.relax(); go(e, 1); assert.ok(P.nade); assert.equal(P.nade.arm, 0); assert.equal(H.stock[FRAG], 1); go(e, .3, { ...FIRE, pressed: ['fire'] }); go(e, .3); assert.equal(H.stock[FRAG], 0);
  P.hp = 30; go(e, .4, { ...HOLD, pressed: ['heal'] }); go(e, .1, { ...HOLD, ry: 1 }); assert.ok(H.open); H.relax(); go(e, .5); assert.ok(!H.open && !H.use && !P.lock);
});
test('no grenade left: it says so; a knockdown takes it out of the hand and gives the saved ones back', () => {
  const e = site(), P = e.player, m = e.mode, H = m.heal; H.stock[FRAG] = 0; tap(e, 'grenade'); assert.equal(P.nade.i, SMOKE, 'the other one instead'); tap(e, 'grenade'); H.stock[SMOKE] = 0; e.events.length = 0; tap(e, 'grenade'); assert.equal(P.nade, null); assert.ok(names(e).includes('healNo'));
  H.stock[SMOKE] = 1; tap(e, 'grenade'); m.killer = null; m.wound(999, { x: 0, z: 0, vx: 0, vz: 0, by: null }); go(e, .1); assert.equal(P.nade, null); go(e, 2); assert.deepEqual([H.stock[FRAG], H.stock[SMOKE]], [1, 1]);
});
test('the older rooms keep the wheel of four and have no grenades', () => {
  const e = new Engine(defaultSettings()), m = new Rooms(e, { rand: rng(2) }); m.t = 1; assert.equal(m.heal.stock.length, 4); e.foes = []; tap(e, 'grenade'); assert.equal(e.player.nade, null); for (let i = 0; i < 300; i++) assert.ok(m.thing() < 4);
});
test('the button is new: a saved layout keeps its own, and gets this one only if D-pad up is free', async () => {
  const saved = q => { const d = defaults(); delete d.actions.grenade; Object.assign(d.actions, q); return { v: 2, pads: { mine: d } }; }, load = async (data, n) => { globalThis.localStorage = { getItem: () => JSON.stringify(data), setItem() {} }; return (await import(`../js/store.js?${n}`)).store.profile('mine').actions; };
  const a = await load(saved({}), 1); assert.deepEqual(a.grenade, { k: 'b', i: 12 }); assert.deepEqual(a.heal, { k: 'b', i: 4 }); const b = await load(saved({ jump: { k: 'b', i: 12 } }), 2); assert.equal(b.grenade, null); assert.deepEqual(b.jump, { k: 'b', i: 12 }); delete globalThis.localStorage;
});
test('older layouts change once: no button for the roll, the light on D-pad right, the swapped pair of version 3 back, and nothing anybody chose is taken away', async () => {
  const b = i => ({ k: 'b', i }), before = q => { const d = defaults(); delete d.actions.light; Object.assign(d.actions, { shoulder: b(11), roll: b(5) }, q); return d; };
  const load = async (n, v, q) => { let kept = JSON.stringify({ v, pads: { mine: before(q) }, settings: { fov: 95, sensX: 300, volume: .3 } }); globalThis.localStorage = { getItem: () => kept, setItem: (_, s) => { kept = s; } }; const { store } = await import(`../js/store.js?light${n}`), a = store.profile('mine').actions; return { store, kept: () => JSON.parse(kept), ids: [a.shoulder, a.roll, a.light].map(q => q && q.i) }; };
  const one = await load(1, 2); assert.deepEqual(one.ids, [11, null, 15]); assert.deepEqual([one.store.settings.fov, one.store.settings.sensX, one.store.settings.volume], [80, 115, .3]); one.store.save(); assert.equal(one.kept().v, 5); assert.equal(one.kept().pads.mine.actions.roll, null);
  assert.deepEqual((await load(2, 2, { jump: b(15) })).ids, [11, null, null], 'D-pad right is taken'); assert.deepEqual((await load(3, 2, { shoulder: b(13), roll: b(1), slide: b(5) })).ids, [13, 1, 15], 'chosen by hand');
  const back = await load(4, 3, { shoulder: b(15), light: b(11), roll: null }); assert.deepEqual(back.ids, [11, null, 15]); assert.equal(back.store.settings.sensX, 300); assert.deepEqual((await load(5, 3, { shoulder: b(13), light: b(11) })).ids, [13, 5, 11], 'only the swapped pair');
  assert.deepEqual((await load(6, 4, { shoulder: b(15), light: b(11) })).ids, [15, 5, 11], 'only once'); delete globalThis.localStorage;
});
test('no button is judged by what happens with a grenade in the hand', () => {
  const e = site(), m = e.mode; assert.ok(!m.metered('grenade') && !m.metered('heal')); assert.ok(m.metered('swap') && !m.occupied); tap(e, 'grenade'); assert.ok(!m.metered('swap') && !m.metered('reload') && m.metered('jump')); assert.ok(m.occupied);
});

/* the flight */
const inside = (level, n, r) => [...level.solid.filter(b => !b.thin || b.kind === 'glass'), ...level.shut].find(b => ['x', 'y', 'z'].every(c => n[c] > b[c + '0'] - r && n[c] < b[c + '1'] + r));
test('it flies as the arc says, on every site, through no wall and no floor', () => {
  for (const place of PLACES) for (const [name, [x, v, y, yaw]] of Object.entries(VIEWS[place])) for (const pitch of [-35, 0, 25]) {
    const e = site(place, [x, v, y, yaw]), P = e.player, N = e.mode.nades; go(e, .02); P.pitch = pitch * Math.PI / 180; go(e, .02); const id = `${place} ${name} ${pitch}`;
    for (const i of [FRAG, SMOKE]) {
      const arc = N.arc(i), n = N.aim(i), from = { x: P.p.x, y: P.p.y + P.eye, z: P.p.z }; assert.ok(clear(from, n), `${id}: starts behind a wall`); assert.ok(!inside(e.level, n, FLY.r - .01), `${id}: starts in a wall`);
      while (!due(n)) { fly(n); const b = inside(e.level, n, FLY.r - .02); assert.ok(!b, `${id}: in ${JSON.stringify(b)}`); assert.ok(n.y > N.floor, `${id}: fell out of the world`); } assert.deepEqual([n.x, n.y, n.z], arc.end, id);
    }
  }
});
test('the thrown one takes that way too, whatever the frame rate', () => {
  for (const fps of [30, 60, 144, 500]) { const e = site('factory', [0, 14, 0, 20]), N = e.mode.nades; tap(e, 'grenade'); go(e, .4); tap(e, 'fire', { fire: true }); let arc, at; const all = []; for (let k = 0; k < 6 * fps && !at; k++) { if (!N.live.length) arc = N.arc(FRAG); e.frame(1 / fps, idle); for (const q of e.events.splice(0)) { all.push(q.name); if (q.name === 'blast') at = q.at; } } assert.ok(at, `${fps}`); [at.x, at.y, at.z].forEach((v, i) => assert.ok(Math.abs(v - arc.end[i]) < 1e-6, `${fps}: ${v} ${arc.end[i]}`)); assert.ok(all.filter(n => n === 'clink').length >= 1); assert.equal(N.live.length, 0); }
});
test('how far it goes: ten metres looking level, two looking down, more upwards; running adds nothing', () => {
  const reach = (deg, v = 0) => { const n = { i: FRAG, x: 0, y: 1.7, z: 0, t: 0, v: { x: 0, y: 0, z: 0 } }; const a = (deg + 9) * Math.PI / 180; n.v = { x: 0, y: FLY.speed * Math.sin(a), z: -FLY.speed * Math.cos(a) }; setLevel({ solid: [] }); while (!n.floor && n.t < 5) fly(n); setLevel(null); return -n.z; };
  assert.ok(Math.abs(reach(0) - 9.8) < .5, `${reach(0)}`); assert.ok(reach(-40) < 2.6); assert.ok(reach(20) > 14);
  const at = move => { const e = site('factory', [0, 14, 0]), P = e.player; go(e, .5, move); const n = e.mode.nades.aim(FRAG); return Math.hypot(n.v.x, n.v.y, n.v.z); }; assert.ok(Math.abs(at({}) - at({ ly: -1 })) < 1e-9);
});
test('glass and shut gates throw it back, a railing lets it through, and it can leave the padding of a box', () => {
  const box = { x0: -1, x1: 1, y0: 0, y1: 3, z0: -.1, z1: .1 }, on = more => setLevel({ solid: [{ ...box, ...more }] }), p = { x: 0, y: 1, z: 1 }, d = { x: 0, y: 0, z: -2 };
  on({}); assert.deepEqual([meet(p, d, .1).axis, meet(p, d, .1).sign], ['z', 1]); assert.ok(Math.abs(meet(p, d, .1).k - .4) < 1e-9); on({ thin: true, kind: 'glass' }); assert.ok(meet(p, d, .1)); on({ thin: true, kind: 'rail' }); assert.equal(meet(p, d, .1), null);
  on({}); const near = { x: 0, y: 1, z: .15 }; assert.equal(meet(near, { x: 0, y: 0, z: 1 }, .1), null); assert.equal(meet(near, { x: 0, y: 0, z: -1 }, .1).k, 0); setLevel(null);
  const e = site('factory'), g = e.level.gates.find(q => q.id !== 'start' && q.id !== 'exit'), b = g.box, m = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, z: (b.z0 + b.z1) / 2 }, wide = b.x1 - b.x0 > b.z1 - b.z0, a = { ...m, [wide ? 'z' : 'x']: m[wide ? 'z' : 'x'] - .6 }, w = { x: 0, y: 0, z: 0, [wide ? 'z' : 'x']: 1.2 }; setLevel(e.level); assert.equal(meet(a, w, .06), null); g.open = false; g.k = 0; close(e.level); assert.ok(meet(a, w, .06));
});
test('the arm: out of the belt, back behind the head, and the hand is where the grenade leaves', () => {
  for (const side of [1, -1]) { const e = site('factory', [0, 14, 0]), P = e.player, pose = {}, look = (sec, more) => { const n = Math.round(sec * 120); let at; for (let i = 0; i < n; i++) { e.frame(1 / 120, { ...idle, ...more, pressed: i ? [] : more?.pressed || [] }); figure(P, P.p, 1 / 120, pose); at = pose.palm?.at || at; } return at; };
    look(.1); if (side < 0) { look(.02, { pressed: ['shoulder'] }); look(.6); } look(.01, { pressed: ['grenade'] }); const belt = look(.05), ready = look(.6), back = look(.5, { ...FIRE, pressed: ['fire'] }), last = look(BACK), start = e.mode.nades.live[0]; assert.ok(start); assert.ok(ready[1] > belt[1] + .2, 'comes up'); assert.ok(back[2] > ready[2] + .3, 'goes back'); assert.ok(back[1] > ready[1] + .1); assert.ok(back[0] * side > .2, 'on the side of the camera'); assert.ok(last[2] < back[2] - .4, 'swings over'); assert.equal(pose.palm, null); assert.ok(last.every(Number.isFinite)); assert.ok(last[1] > P.p.y + 1.4 && Math.abs(last[0] - P.p.x) < .7); }
});

/* the blast */
const enemy = (e, [x, v, y = 0], kind = 'camper', watch) => { const p = { x, y, z: -v }, z = e.level.zones.find(q => q.id === zoneAt(e.level.zones, p)) || e.level.zones[0], f = new Foe(kind, { ...p, out: p }, rng(5), watch || { x, y, z: -v - 5 }); f.zone = z; f.spots = z.spots; f.from = { gone: false }; f.p = { ...p }; e.foes.push(f); return f; };
test('80 damage near by, less with every metre, none from 7.5 m on; nobody who is unhurt dies of it', () => {
  assert.deepEqual([0, 2, 4.75, 7.5, 9].map(blastAt), [80, 80, 40, 0, 0]); const full = { hp: HEALTH, shield: SHIELD }, bare = { hp: HEALTH, shield: 0 }; wound(full, blastAt(1)); wound(bare, blastAt(1)); assert.ok(Math.abs(full.hp - 49.75) < .01, `${full.hp}`); assert.equal(full.shield, 0); assert.equal(bare.hp, 20);
  for (const hp of [100, 40, 12, 1.5]) for (const shield of [0, 20, 70]) { const b = { hp, shield }, n = spare(b, 80); assert.ok(n >= 0 && n <= 80); wound(b, n); assert.ok(b.hp >= 1 - 1e-9, `${hp} ${shield}: ${b.hp}`); if (n < 80) assert.ok(Math.abs(b.hp - 1) < 1e-9); }
});
test('it goes to everybody in the open, half of it to the thrower; not through a crate, a wall or a floor', () => {
  const e = site('factory'), m = e.mode, P = e.player; go(e, .05); const { x, z } = P.p, a = enemy(e, [x + 1.5, -z]), b = enemy(e, [x - 4, -z]); setLevel(e.level); const free = clear({ x, y: .2, z: z - 1 }, { x: b.p.x, y: 1, z: b.p.z }); m.blast({ x, y: .06, z: z - 1 }); assert.ok(a.hp < 60, `${a.hp}`); if (free) assert.ok(b.hp < 100 && b.hp > a.hp); assert.ok(P.hp < 100 && P.hp > 70, `${P.hp}`); assert.equal(m.blasted, free ? 2 : 1); assert.equal(m.fired, 0); assert.equal(m.landed, 0);
  P.hp = 3; P.shield = 0; m.blast({ x, y: .06, z }); assert.ok(Math.abs(P.hp - 1) < 1e-9); assert.equal(P.down, 0); m.blast({ x, y: .06, z }); assert.equal(P.down, 0); assert.equal(m.deaths, 0);
  const wall = { x0: -.2, x1: .2, y0: 0, y1: 2, z0: -3, z1: 3 }, k = site('factory'), n = k.mode; k.foes = []; const f = enemy(k, [1.2, 0]), g = enemy(k, [-1.2, 0]); k.player.p = { x: 50, y: 0, z: 0 }; const l = k.level; k.level = { ...l, solid: [wall], index: null, shut: [], ramps: [] }; setLevel(k.level); n.blast({ x: -2, y: .06, z: 0 }); assert.ok(g.hp < 100); assert.equal(f.hp, 100, 'behind the wall');
});
test('whoever dies of it stays dead, counts as knocked out and does not spoil the accuracy', () => {
  const e = site('factory', [0, 14, 0]), m = e.mode; go(e, .05); const f = enemy(e, [1, 14]); f.shield = 0; f.hp = 30; m.blast({ x: 1.5, y: .06, z: -14 }); assert.ok(f.down && f.from.gone); assert.equal(m.kills, 1); assert.equal(m.fired, 0); assert.ok(names(e).includes('kill')); assert.equal(m.result().blasted, 1);
});
test('an enemy runs from a frag at its feet, out of its reach or behind something, and does not shoot meanwhile', () => {
  for (const place of PLACES) {   // the player is high over the roof, where no window shows him
    let ran = 0, hurt = 0, stay = 0, bare = 0; for (let k = 0; k < 24; k++) { const e = site(place, null, 3 + k), m = e.mode; m.retune = () => {}; m.foe = { ...m.foe, flee: 1 }; const z = e.level.zones[k % e.level.zones.length], s = z.spots[k % z.spots.length]; e.player.p = { x: 200, y: 200, z: 200 }; const f = enemy(e, [s.x, -s.z, s.y]); f.alert = true; f.yaw = 0; const n = { i: FRAG, id: 1, x: s.x, y: (s.y || 0) + .06, z: s.z - 1, v: { x: 0, y: 0, z: 0 }, t: 1, met: .9, rest: true }; m.nades.live.push(n); bare += clear({ x: n.x, y: n.y + .2, z: n.z }, { x: s.x, y: s.y + .5, z: s.z }); let at; for (let i = 0; i < 600 && m.nades.live.length; i++) e.frame(1 / 120, idle); ran += Math.hypot(f.p.x - s.x, f.p.z - s.z) > 1.5; hurt += f.hp < 70; assert.ok(!e.events.some(q => q.name === 'foeShot')); assert.equal(f.refuge && m.nades.live.length, null); }
    assert.ok(bare >= 12 && ran >= bare * .8 && hurt <= 6, `${place}: ${ran} went elsewhere, ${bare} of 24 had nothing between them and it, ${hurt} were hit`);   // who stays has something between them
    for (let k = 0; k < 8; k++) { const e = site(place, null, 3 + k), m = e.mode; m.retune = () => {}; m.foe = { ...m.foe, flee: 0 }; const s = e.level.zones[k].spots[0]; e.player.p = { x: 200, y: 200, z: 200 }; const f = enemy(e, [s.x, -s.z, s.y]); m.nades.live.push({ i: FRAG, id: 1, x: s.x, y: (s.y || 0) + .06, z: s.z - 1, v: { x: 0, y: 0, z: 0 }, t: 1.5, met: 1, rest: true }); go(e, 1); stay += Math.hypot(f.p.x - s.x, f.p.z - s.z) < 1; } assert.equal(stay, 8);
  }
});

/* the smoke */
const puff = (e, at, sec = 2) => { setLevel(e.level); const c = new Cloud(at); for (let i = 0; i < sec * 240; i++) c.step(1 / 240); e.level.clouds.push(c); return c; }, each = (c, f) => { for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) for (let i = 0; i < W; i++) f(c.mid(i, j, k), c.full[c.cell(i, j, k)], c.way[c.cell(i, j, k)]); };
const open = { solid: [{ x0: -50, x1: 50, y0: -.4, y1: 0, z0: -50, z1: 50 }], shut: [], ramps: [], base: -9 };
test('in the open: four metres to every side, round, full in .8 s, gone after twelve', () => {
  setLevel(open); const c = new Cloud({ x: 0, y: .06, z: 0 }); let grown = 0; for (let i = 0; i < 240 * CLOUD.life; i++) { c.step(1 / 240); if (!grown && c.front >= CLOUD.reach) grown = c.t; } assert.ok(Math.abs(grown - CLOUD.grow) < .02); assert.ok(c.dead || c.t > CLOUD.life - .01); assert.ok(c.strength < 1e-3); setLevel(null);
  const wide = [0, 0, 0]; let below = 0; each(c, (p, n) => { if (n > .1) { [p.x, p.y, p.z].forEach((v, i) => { wide[i] = Math.max(wide[i], Math.abs(v)); }); if (p.y < 0) below++; } }); assert.equal(below, 0, 'nothing under the floor'); assert.ok(wide[0] > 3 && wide[0] < 4.2 && Math.abs(wide[0] - wide[2]) < .1, `${wide}`); assert.ok(wide[1] > 2 && wide[1] < 3.2, `${wide}`);
  let odd = 0, cells = 0; each(c, (p, n) => { const d = Math.hypot(p.x, p.z); if (p.y < .7 && p.y > 0) { cells++; if (d < 2.4 && n < .9 || d > 4.4 && n > 0) odd++; } }); assert.ok(cells && !odd, `${odd} cells of ${cells}`);
});
test('never through a wall, a floor or glass: every cell with smoke hangs together with the grenade through free cells', () => {
  for (const place of PLACES) for (const [name, [x, v, y]] of Object.entries(VIEWS[place])) {
    const e = site(place), c = puff(e, { x, y: y + .06, z: -v }), id = `${place} ${name}`; let cells = 0; each(c, (p, n, d) => { if (!(n > 0)) return; cells++; assert.ok(!inside(e.level, p, -1e-6), `${id}: smoke in a wall at ${p.x} ${p.y} ${p.z}`); assert.ok(d >= Math.hypot(p.x - x, p.z + v) - .2, `${id}: a short cut`); }); assert.ok(cells > 40, `${id}: ${cells} cells`);
  }
  for (const kind of ['wall', 'glass']) { setLevel({ ...open, solid: [...open.solid, { x0: 1, x1: 1.1, y0: 0, y1: 9, z0: -20, z1: 20, thin: kind === 'glass', kind }] }); const c = new Cloud({ x: 0, y: .06, z: 0 }); for (let i = 0; i < 240; i++) c.step(1 / 240); each(c, (p, n) => assert.ok(!(p.x > 1.1 && n > 0), kind)); setLevel(null); }
});
test('it hides alike in both directions, and lets a neighbour at arm\'s length be seen', () => {
  setLevel(open); const c = new Cloud({ x: 0, y: .06, z: 0 }), r = rng(8); for (let i = 0; i < 480; i++) c.step(1 / 240); const at = () => ({ x: (r() - .5) * 14, y: r() * 2.5, z: (r() - .5) * 14 }); let hidden = 0; for (let i = 0; i < 2000; i++) { const a = at(), b = at(); assert.equal(veiled([c], a, b), veiled([c], b, a)); hidden += veiled([c], a, b); } assert.ok(hidden > 300 && hidden < 1700, `${hidden}`);
  const eye = x => ({ x, y: 1.5, z: 0 }); assert.ok(veiled([c], eye(-6), eye(6))); assert.ok(veiled([c], eye(0), eye(6))); assert.ok(!veiled([c], eye(0), eye(.8))); assert.ok(!veiled([c], { x: -6, y: 4, z: 0 }, { x: 6, y: 4, z: 0 }), 'over it'); assert.ok(!veiled([], eye(-6), eye(6))); setLevel(null);
});
/* the player and an enemy eight metres apart in the open, looking at each other */
const FAR = 8, pair = () => {
  const e = site('factory'), P = e.player, m = e.mode; go(e, .05); setLevel(e.level); const at = (q, k, y) => ({ x: q.x + k * q.dx, y: q.y + y, z: q.z + k * q.dz }); let to = null;
  for (const [x, v, y] of Object.values(VIEWS.factory)) for (let a = 0; a < 360 && !to; a += 10) { const q = { x, y, z: -v, dx: Math.sin(a * Math.PI / 180), dz: -Math.cos(a * Math.PI / 180), a }; if ([.4, .9, 1.5].every(h => clear(at(q, -.6, h), at(q, FAR + .6, h), .35)) && [0, 2, 4, 6, 8].every(k => Math.abs(support(q.x + k * q.dx, q.z + k * q.dz, y) - y) < .05)) to = q; }
  assert.ok(to, 'an open line'); P.p = { x: to.x, y: to.y, z: to.z }; e.snap(); e.face(to.a * Math.PI / 180); go(e, .02); const t = at(to, FAR, 0), f = enemy(e, [t.x, -t.z, t.y], 'camper', { ...P.p }); f.yaw = f.to(P.p); return { e, m, P, f, half: at(to, FAR / 2, .06) };
};
test('two of them look at each other: with smoke between them neither sees the other, the reticle stays grey, bullets go through', () => {
  const see = clouds => { const { e, m, P, f, half } = pair(); m.foe = { ...m.foe }; f.yaw = f.to(P.p); if (clouds) puff(e, half); return { e, f, P }; };
  const a = see(false); go(a.e, .4); assert.ok(a.f.see && a.f.vis && a.e.valid, 'without smoke'); const b = see(true); go(b.e, .4); assert.ok(!b.f.see && !b.f.vis && !b.e.valid && !b.e.on); b.P.ads = 1; b.f.hp = 1; b.f.shield = 0; const { cam: c } = b.e, q = b.f.p, at = { x: q.x - c.x, y: q.y + 1 - c.y, z: q.z - c.z }; b.P.yaw = Math.atan2(at.x, -at.z); b.P.pitch = Math.atan2(at.y, Math.hypot(at.x, at.z)); go(b.e, .3, { held: { aim: true } }); for (let i = 0; i < 40 && !b.f.down; i++) go(b.e, .05, { held: { aim: true, fire: true }, pressed: i ? [] : ['fire'] }); assert.ok(b.f.down || b.f.hp < 1, 'a bullet through the smoke hits');
});
test('an enemy that loses the player in smoke fires one burst at the old place, another one when it hears a shot, and a pusher goes there, not to the player', () => {
  const { e, m, P, f, half } = pair(); f.yaw = f.to(P.p); f.step = Foe.prototype.step; go(e, .3); assert.ok(f.see); e.events.length = 0;
  puff(e, half, 1); const old = { ...P.p }; go(e, .1); assert.ok(!f.see && f.hid > 4); const count = () => names(e).filter(n => n === 'foeShot').length; P.p = { x: old.x + .8, y: old.y, z: old.z }; e.snap(); go(e, 3); const first = count(); assert.ok(first <= Math.ceil(m.foe.burst / 2), `${first}`); go(e, 2); assert.equal(count(), 0, 'then it is quiet'); assert.equal(f.at.x, old.x);
  f.wait = 0; m.alarm(); assert.ok(f.guess); go(e, 2); const second = count(); assert.ok(second >= 1 && second <= Math.ceil(m.foe.burst / 2), `${second}`);
  f.kind = 'pusher'; f.at = { x: f.p.x + 1.2, y: 0, z: f.p.z }; const goal = { ...f.at }; go(e, 1.5); assert.ok(f.hid || f.see); if (!f.see) assert.ok(Math.hypot(f.p.x - goal.x, f.p.z - goal.z) < .8, 'at the last known place');
});
test('grenades lie on free shelves, one for every quiet area; they can be picked up, two of a kind at most, and the things a seed gave before stay the same', () => {
  for (const place of PLACES) for (let s = 1; s <= 40; s++) {
    const m = new Site(new Engine(defaultSettings()), { rand: rng(s), level: 3, place }), { loot, zones } = m.level, id = `${place} ${s}`, there = loot.filter(l => l.item > 3); assert.equal(new Set(loot.map(l => `${l.x} ${l.y} ${l.z}`)).size, loot.length, `${id}: two things in one place`); assert.ok(loot.slice(loot.length - there.length).every(l => l.item > 3), `${id}: after the others`);
    assert.ok(there.length >= zones.filter(z => z.quiet).length, `${id}: ${there.length}`);
  }
  const e = site('factory'), { heal: H, level } = e.mode, P = e.player, lay = () => { level.loot.push({ x: P.p.x, y: P.p.y + .8, z: P.p.z, item: FRAG, taken: false }); go(e, .1); return level.loot.at(-1).taken; }; H.stock[FRAG] = 1; assert.ok(lay()); assert.equal(H.stock[FRAG], 2); assert.ok(!lay()); assert.equal(H.stock[FRAG], 2);
});
test('at most three clouds, none after a knockdown, and the work of one step stays small', () => {
  const e = site('institute'), N = e.mode.nades, { x, y, z } = e.player.p; for (let i = 0; i < 4; i++) { N.burst({ i: SMOKE, x, y: y + .06, z }, 0); go(e, .1); } assert.equal(N.clouds.length, CLOUD.most); assert.equal(e.level.clouds, N.clouds); let most = 0; for (let i = 0; i < 60; i++) { const t = performance.now(); go(e, 1 / 60); most = Math.max(most, performance.now() - t); } assert.ok(most < 12, `${most} ms`); N.clear(); assert.equal(e.level.clouds.length, 0);
});
