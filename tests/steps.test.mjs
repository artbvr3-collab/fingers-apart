/* Footsteps: who is heard, how far, on what floor, and that they come from the feet of the picture. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { SITES } from '../js/core/sites.js';
import { site } from '../js/core/site.js';
import { setLevel, support } from '../js/core/world.js';
import { FEEL, Player } from '../js/core/player.js';
import { rng } from '../js/core/util.js';
import { building } from '../js/core/rooms.js';
import { figure } from '../js/figure.js';
import { SURFACES, STEP, Steps, carry, heavy, surface } from '../js/steps.js';

const person = more => ({ grounded: true, state: 'run', down: 0, dead: 0, low: 0, speed: FEEL.jog, ...more });
test('a jog and a sprint are heard; crouched, aiming, healing, in the air, in a roll or down nobody is', () => {
  assert.ok(heavy(person())); assert.ok(heavy(person({ speed: FEEL.sprint })));
  for (const quiet of [{ speed: FEEL.crouch, low: 1 }, { speed: FEEL.aiming, zoom: 1 }, { speed: FEEL.healing }, { grounded: false }, { state: 'roll' }, { state: 'slide' }, { down: 1 }, { dead: .3 }, { speed: 0 }]) assert.ok(!heavy(person(quiet)), JSON.stringify(quiet));
});
test('a step gets quieter all the way and ends at STEP.far', () => {
  assert.equal(carry(0), 1); for (let d = 1; d < STEP.far; d++) assert.ok(carry(d) < carry(d - 1)); assert.ok(carry(STEP.far / 2) > .3); assert.equal(carry(STEP.far), 0); assert.equal(carry(99), 0);
});
test('every floor has a sound of its own kind, and the files for it exist', () => {
  for (const on of SURFACES) for (let i = 1; i <= 5; i++) assert.ok(existsSync(new URL(`../sounds/step-${on}-${i}.flac`, import.meta.url)), `${on} ${i}`);
  assert.equal(surface(null, { x: 0, y: 0, z: 0 }), 'tile');
  const at = { factory: { hall: 'concrete', control: 'tile', catwalk: 'metal' }, institute: { arrivals: 'tile', drill: 'concrete' }, quay: { concourse: 'tile', luggage: 'wood', cafe: 'wood' }, cistern: { mess: 'wood', vaults: 'metal', forest: 'concrete' } };
  for (const plan of SITES) {
    const level = site(plan), met = {}; setLevel(level);
    for (const z of level.zones) for (const s of z.spots) { const p = { x: s.x, y: support(s.x, s.z, s.y, .16), z: s.z }, on = surface(level, p); assert.ok(SURFACES.includes(on)); (met[z.id] ||= new Set()).add(on); }
    for (const [zone, on] of Object.entries(at[plan.id])) assert.deepEqual([...met[zone]], [on], `${plan.id} ${zone}`);
    /* half way up every stair */
    for (const q of level.ramps) { const m = (q.a + q.b) / 2, x = q.along === 'x' ? m : (q.x0 + q.x1) / 2, z = q.along === 'x' ? (q.z0 + q.z1) / 2 : m; assert.equal(surface(level, { x, y: (q.y0 + q.y1) / 2, z }), 'metal', `${plan.id}: a stair`); }
  }
  const snowy = SITES.find(p => p.id === 'institute'), level = site(snowy); setLevel(level); let snow = 0; for (const b of level.solid) if (b.kind === 'lid' || b.kind === 'deck') if (surface(level, { x: (b.x0 + b.x1) / 2, y: b.y1, z: (b.z0 + b.z1) / 2 }) === 'snow') snow++; assert.ok(snow, 'the terrace');
  setLevel(null); for (const [id, on] of [['baths', 'tile'], ['station', 'concrete'], ['lab', 'tile'], ['depot', 'concrete']]) { const level = building(rng(5), id); assert.equal(surface(level, { x: 0, y: 0, z: -1 }), on, id); }
});
test('the steps come with the feet: about three a second in a jog, more in a sprint, none crouched, those of an enemy with place and distance', () => {
  setLevel(null);
  const walk = (speed, more = {}) => {
    const P = Object.assign(new Player(0, 0), more); P.v.z = -speed; const f = Object.assign(new Player(3, 0), more); f.v.z = -speed; const S = new Steps(), scene = { pose: {}, poses: new WeakMap([[f, {}]]) }, dt = 1 / 100; let own = [], his = [];
    P.running = f.running = speed > 4;
    for (let t = 0; t < 4; t += dt) { for (const q of [P, f]) q.p.z -= speed * dt; figure(P, P.p, dt, scene.pose); figure(f, f.p, dt, scene.poses.get(f)); for (const e of S.after({ player: P, foes: [f], level: null }, scene)) (e.own ? own : his).push(e); } return [own, his];
  };
  const [jog, foe] = walk(FEEL.jog), [run] = walk(FEEL.sprint), [low] = walk(FEEL.crouch, { low: 1 });
  assert.ok(jog.length >= 9 && jog.length <= 15, `jog ${jog.length}`); assert.ok(run.length > jog.length && run.length < 20, `sprint ${run.length}`); assert.equal(low.length, 0);
  assert.ok(Math.abs(foe.length - jog.length) <= 1); assert.ok(foe.every(e => Math.abs(e.far - 3) < .01 && e.at && e.on === 'tile')); assert.ok(jog.every(e => !e.at));
});
