/* node --test tests/models.test.mjs   the people: sound meshes, and what is drawn is what can be hit */
import { GUNS } from '../js/core/combat.js';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { ALL, LOOKS, LAMP, guns, model } from '../js/models.js';
import { SKINS, wear } from '../js/skins.js';
import { SETTINGS } from '../js/core/settings.js';
import { FLOATS } from '../js/sculpt.js';
import { BONE, BONES } from '../js/bones.js';
import { figure } from '../js/figure.js';
import { Foe } from '../js/core/foe.js';

const all = w => { for (;;) { const q = w.next(); if (q.done) return q.value; } }, made = Object.fromEntries([...Object.keys(ALL).map(id => [id, all(model(id))]), ...SKINS.map(s => [s.id, all(wear(s))])]), own = SKINS.map(s => s.id);
/* the corners of a mesh in the pose of an enemy, with the bone each follows most */
function posed({ data }, bones) {
  const out = []; for (let i = 0; i < data.length; i += FLOATS) { const [x, y, z] = data.subarray(i, i + 3), a = data[i + 12], b = data[i + 13], k = data[i + 14], at = (n, r) => { const o = n * 12 + r * 4; return bones[o] * x + bones[o + 1] * y + bones[o + 2] * z + bones[o + 3]; }; out.push({ bone: k > .5 ? b : a, at: [0, 1, 2].map(r => at(a, r) * (1 - k) + at(b, r) * k) }); } return out;
}
const foe = (low, weapon) => { const f = new Foe('camper', { x: 3, y: 0, z: -2, low, out: { x: 3, y: 0, z: -2 } }, () => .9, { x: 3, y: 0, z: 5 }, weapon), pose = {}; f.low = low; for (let i = 0; i < 40; i++) figure(f, f.p, .05, pose); return { f, pose }; };

test('every mesh is sound, and light enough for a picture full of people', () => {
  for (const [id, { fine, far, coarse }] of Object.entries(made)) {
    for (const m of [fine, far, coarse]) { const n = m.data.length / FLOATS; assert.ok(m.data.every(Number.isFinite), id); assert.ok(m.index.every(i => i < n), id); for (let i = 0; i < m.data.length; i += FLOATS) { assert.ok(m.data[i + 12] < BONES && m.data[i + 13] < BONES); for (let k = 6; k < 9; k++) assert.ok(m.data[i + k] >= 0 && m.data[i + k] <= 1); } }
    const count = m => m.index.length / 3; assert.ok(count(fine) < 1e5, `${id}: ${count(fine)}`); assert.ok(own.includes(id) || count(far) < 4e4, `${id} from afar: ${count(far)}`); assert.ok(count(coarse) < 2e4, `the shadow of ${id}: ${count(coarse)}`);
  }
  assert.equal(guns().length, GUNS.length);
});
test('a skin is only a look: the same height, floor, hands and lamps for all of them, a name for each, and nothing like the red of the enemies', () => {
  assert.equal(new Set(own).size, own.length); assert.ok(own.every(id => !(id in ALL))); const names = SETTINGS.find(s => s.id === 'skin'); assert.equal(names.max, SKINS.length - 1); assert.equal(names.def, 0); assert.equal(own[0], 'hero'); assert.ok(SKINS.every((_, i) => names.show(i)));
  const facts = id => { const { data } = made[id].fine, hand = [], lamps = [], red = []; let top = 0, low = 0; for (let i = 0; i < data.length; i += FLOATS) { const p = [...data.subarray(i, i + 3)], [r, g, b] = data.subarray(i + 6, i + 9); top = Math.max(top, p[1]); low = Math.min(low, p[1]); if (data[i + 9] === LAMP) lamps.push(...p); if ([...BONE.fist, ...BONE.palm].includes(data[i + 12]) /* closed and open */ && data[i + 14] === 0) hand.push(...p); if (r > .12 && r > 3.5 * Math.max(g, b)) red.push(i); } return { top, low, hand, lamps, red: red.length }; }, first = facts('hero'); assert.ok(first.hand.length && first.lamps.length);
  for (const { id, file } of SKINS) { const f = facts(id); assert.deepEqual(f.hand, first.hand, id); if (file) continue; assert.ok(Math.abs(f.top - first.top) < .006, `${id}: ${f.top} m`); assert.ok(Math.abs(f.low - first.low) < .002, `${id}: ${f.low} m`); assert.deepEqual(f.lamps, first.lamps, id); if (id !== 'hero') assert.equal(f.red, 0, `${id} is as red as an enemy`); }
});
test('a figure from outside is whole: every corner on bones that exist, as tall as the others, on the floor, with its pictures and a word on whose it is', () => {
  const files = SKINS.filter(s => s.file); assert.ok(files.length); for (const { id, file } of files) {
    const path = new URL(`../${file}`, import.meta.url), b = readFileSync(path.pathname + '.bin'), size = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + size)), at = 4 + size, end = at + head.corners * 32; assert.equal(at % 4, 0); assert.equal(b.length, end + head.index * 4, id); assert.ok(head.index / 3 < 4e4, id);
    let top = 0, low = 0; for (let o = at; o < end; o += 32) { const y = b.readFloatLE(o + 4); top = Math.max(top, y); low = Math.min(low, y); assert.ok(Number.isFinite(b.readFloatLE(o)) && Number.isFinite(b.readFloatLE(o + 8))); assert.equal(b[o + 20], 9); assert.ok(b[o + 24] < BONES && b[o + 25] < BONES); }
    const data = made.hero.fine.data; let high = 0, floor = 0; for (let i = 0; i < data.length; i += FLOATS) { high = Math.max(high, data[i + 1]); floor = Math.min(floor, data[i + 1]); } assert.ok(Math.abs(top - high) < .006, `${id}: ${top} m`); assert.ok(Math.abs(low - floor) < .002, `${id}: ${low} m`);
    for (let o = end; o < b.length; o += 4) assert.ok(b.readUInt32LE(o) < head.corners); assert.equal(head.groups.reduce((n, g) => n + g[1], 0), head.index); head.pictures.forEach((kind, i) => assert.ok(existsSync(`${path.pathname}.${i}.${kind}`))); assert.ok(readFileSync(new URL('../people/CREDITS.md', import.meta.url), 'utf8').includes(file.split('/').pop()));
  }
});
test('the head of every enemy is where head hits count, the trunk where the others do', () => {
  for (const id of LOOKS) for (const low of [0, 1]) for (const weapon of [0, 1]) {
    const { f, pose } = foe(low, weapon), all = posed(made[id].fine, pose.bones), s = f.skull, text = `${id}, low ${low}, weapon ${weapon}`;
    const head = all.filter(q => q.bone === BONE.head).map(q => q.at), box = [0, 1, 2].map(k => { const v = head.map(p => p[k]); return [Math.min(...v), Math.max(...v)]; }), mid = box.map(([a, b]) => (a + b) / 2), off = Math.hypot(mid[0] - s.x, mid[1] - s.y, mid[2] - s.z);
    const out = head.filter(p => Math.hypot(p[0] - s.x, p[1] - s.y, p[2] - s.z) > s.r + .06).length / head.length;
    const trunk = all.filter(q => q.bone === BONE.chest || q.bone === BONE.spine).map(q => q.at), wide = trunk.filter(p => Math.hypot(p[0] - f.p.x, p[2] - f.p.z) > f.shape.r + .05).length / trunk.length;
    if (process.env.SHOW) console.log(text, 'head off', off.toFixed(3), 'out', out.toFixed(3), 'trunk out', wide.toFixed(3), 'top', box[1][1].toFixed(2), 'width', (box[0][1] - box[0][0]).toFixed(2), (box[1][1] - box[1][0]).toFixed(2), (box[2][1] - box[2][0]).toFixed(2));
    assert.ok(off < .07, `${text}: the head is ${off.toFixed(3)} m beside its shape`); assert.ok(out < .1, `${text}: ${out.toFixed(3)} of the head sticks out`); assert.ok(wide < .1, `${text}: ${wide.toFixed(3)} of the trunk sticks out`);
  }
});
