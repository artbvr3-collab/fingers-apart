/* The signal rocket: how it flies, and which lights get a place. And from which side a sound comes. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { launch, rise, heat, leave, BURN, WAY } from '../js/core/flare.js';
import { setLevel } from '../js/core/world.js';
import { chosen, LIGHT } from '../js/flares.js';
import { heard } from '../js/ears.js';
import { rng } from '../js/core/util.js';

const under = high => setLevel({ base: 0, solid: [{ x0: -60, x1: 60, z0: -60, z1: 60, y0: high, y1: high + 1 }] });
function fly(seed) { const n = launch({ x: 0, y: 1.1, z: 0 }, rng(seed)), at = []; let struck = 0; while (n.t < BURN) { if (rise(n) > 1.2) struck++; at.push({ t: n.t, y: n.y, v: n.v.y, away: Math.hypot(n.x, n.z) }); } return { n, at, struck, top: Math.max(...at.map(q => q.y)) }; }
test('in a high hall it slows down on the way up, turns and sinks slowly', () => {
  under(30); for (let s = 1; s < 9; s++) { const { at, top, struck } = fly(s), turn = at.find(q => q.v < 0), early = at[12].y - at[0].y, late = at.find(q => q.t > turn.t - .1).y; assert.ok(top > 5.5 && top < 8, `${top}`); assert.equal(struck, 0); assert.ok(turn.t > .6 && turn.t < 1.2); assert.ok(early > 3 * (top - late), 'fast first'); const sink = at.filter(q => q.t > turn.t + .8).map(q => -q.v); assert.ok(Math.max(...sink) < 2, `${Math.max(...sink)}`); assert.ok(at.at(-1).away > .2 && at.at(-1).away < 6); }
});
test('under a low ceiling it bounces off, never leaves the room and comes to rest on the floor', () => {
  under(3); for (let s = 1; s < 9; s++) { const { n, top, struck } = fly(s); assert.ok(struck >= 1); assert.ok(top <= 3 - WAY.r + .001, `${top}`); assert.ok(n.rest && Math.abs(n.y - WAY.r) < .01, `${n.y}`); }
});
test('it burns out softly; after a head shot it leaves later', () => { assert.equal(heat(-1), 0); assert.equal(heat(BURN + .1), 0); assert.equal(heat(1), 1); assert.ok(heat(BURN - .05) < .1); assert.ok(leave({ head: true }) > leave({}) + .1); });
test('shots do not take the place of the red light, and it never costs more than one', () => {
  const s = [1, 2, 3, 4].map(id => ({ id })), red = { keep: true }; assert.deepEqual(chosen(s, 3), s.slice(0, 3)); assert.deepEqual(chosen([...s, red], 3), [s[0], s[1], red]); assert.deepEqual(chosen([s[0], red], 3), [s[0], red]); assert.deepEqual(chosen([], 3), []); assert.ok(LIGHT.colour[0] > 10 * LIGHT.colour[1]);
});
test('a sound from the left is louder, brighter and earlier in the left ear, wherever one looks', () => {
  for (const yaw of [0, 1, 2.5, -2]) {
    const s = Math.sin(yaw), c = Math.cos(yaw), ear = { x: 3, y: 1.6, z: -2, f: { x: s, z: -c } }, at = (right, ahead) => ({ x: 3 + c * right + s * ahead, y: 1.6, z: -2 + s * right - c * ahead });
    const [l, r] = heard(ear, at(-8, 0)); assert.ok(l.gain > 2.5 * r.gain && l.low > 5 * r.low && r.delay > .0005 && l.delay === 0); const [a, b] = heard(ear, at(8, 0)); assert.ok(Math.abs(a.gain - r.gain) < 1e-9 && Math.abs(b.low - l.low) < 1e-6);
    const [m, n] = heard(ear, at(0, 8)); assert.ok(Math.abs(m.gain - n.gain) < 1e-9 && Math.abs(m.gain - 1) < 1e-6); const [p, q] = heard(ear, at(0, -8)); assert.ok(p.low < .5 * m.low && Math.abs(p.gain - q.gain) < 1e-9, 'behind is duller'); const [u, v] = heard(ear, { x: 3, y: 5, z: -2 }); assert.ok(Math.abs(u.gain - v.gain) < 1e-9, 'overhead has no side');
  }
});
