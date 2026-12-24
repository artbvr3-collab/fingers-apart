/* node --test tests/light.test.mjs   the light of the sites: what site-trace.js finds out about the
   building, and, in Chrome, whether an enemy of every look can be seen at every hiding place, in the dark ones too. About 25 seconds a site; the names
   begin with the site, for --test-name-pattern. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { site } from '../js/core/site.js';
import { SITES } from '../js/core/sites.js';
import { CONE } from '../js/core/lamps.js';
import { rng } from '../js/core/util.js';
import { CELLS, CHANNELS, bars, lampsAt, point, shoot, spot, survey, within, WAYS } from '../js/core/site-trace.js';
import { LOOKS } from '../js/models.js';
import { chrome, open, until } from '../tools/chrome.mjs';

for (const plan of SITES) {
const level = site(plan), found = survey(level), live = level.lamps.flatMap((l, i) => l.dead ? [] : [i]), at = p => p.map(v => v.toFixed(2)).join(' ');

test(`${plan.id}: most of the building lies in the dark: lamps are dead, others hang in the open, every area keeps some`, () => {
  assert.ok(live.length <= level.lamps.length * .65); assert.ok(level.lamps.some(l => l.worn && !l.dead));
  for (const l of level.lamps) assert.ok(within(found.tree, l.x, l.y - .1, l.z) < 0, `a lamp in a wall ${at([l.x, l.y, l.z])}`);
  for (const z of level.zones) assert.ok(z.spots.some(s => lampsAt(found.cells, s.out.x, s.out.y + 1, s.out.z).length), `no lamp at all in ${z.id}`);
});
test(`${plan.id}: the tree finds the same box as asking them all`, () => {
  const rand = rng(5), { boxes, tree } = found; let hits = 0;
  for (let i = 0; i < 1500; i++) {
    const o = [rand() * 42 - 21, rand() * 12 - 3.4, 2 - rand() * 48], a = rand() * 6.28, y = rand() * 2 - 1, r = Math.sqrt(1 - y * y), d = [Math.cos(a) * r, y, Math.sin(a) * r]; if (within(tree, ...o) >= 0) continue; let t = 60;
    for (const b of boxes) { const q = [[b.x0, b.x1], [b.y0, b.y1], [b.z0, b.z1]].map(([p, q], k) => [(p - o[k]) / d[k], (q - o[k]) / d[k]].sort((a, b) => a - b)), near = Math.max(...q.map(v => v[0])), far = Math.min(...q.map(v => v[1])); if (near <= far && near >= 0 && near < t) t = near; }
    const h = shoot(tree, ...o, ...d, 60); assert.ok(Math.abs(h.t - t) < 1e-3, `${at(o)} → ${at(d)}: ${h.t}, not ${t}`); hits += h.box >= 0;
  }
  assert.ok(hits > 800);
});
test(`${plan.id}: every side has its own place on the sheet, with room around it`, () => {
  const { all, w, h } = found.sheet, taken = new Uint8Array(w * h); assert.ok(w <= 1024 && h <= 1024, `${w}×${h}`);
  for (const c of all) { assert.ok(c.x > 0 && c.y > 0 && c.x + c.w < w && c.y + c.h < h); for (let y = c.y - 1; y <= c.y + c.h; y++) for (let x = c.x - 1; x <= c.x + c.w; x++) { const inner = x >= c.x && y >= c.y && x < c.x + c.w && y < c.y + c.h, k = y * w + x; assert.ok(!taken[k] || !inner && taken[k] === 1, `two sides at ${x} ${y}`); taken[k] = inner ? 2 : 1; } }
  const c = all[0], b = found.boxes[c.box]; assert.deepEqual(spot(found.sheet, c, c.u0, c.v0), [c.x / w, c.y / h]); assert.ok(b[WAYS[c.side >> 1][0] + '0'] <= c.u0 + 1e-9);
});
test(`${plan.id}: a cell names every lamp that shines into it, each in a channel of its own`, () => {
  const { cells, tree } = found, rand = rng(9), wrong = []; let asked = 0; assert.ok(cells.channel.every((c, i) => level.lamps[i].dead ? c === -1 : c >= 0 && c < CHANNELS));
  for (const s of found.sheet.all) for (let k = 0; k < 4; k++) {
    const u = s.u0 + (s.u1 - s.u0) * (.02 + rand() * .96), v = s.v0 + (s.v1 - s.v0) * (.02 + rand() * .96), p = point(found.boxes[s.box], s.side, u, v, .05); if (within(tree, ...p) >= 0) continue; const ids = lampsAt(cells, ...p); assert.equal(new Set(ids.map(i => cells.channel[i])).size, ids.length);
    for (const i of live) { const l = level.lamps[i], d = [l.x - p[0], l.y - .06 - p[1], l.z - p[2]], r = Math.hypot(...d); if (r > l.reach * .93 || d[1] < r * (CONE + .04)) continue; asked++; if (!ids.includes(i) && shoot(tree, ...p, ...d.map(q => q / r), r, true).box < 0) wrong.push(`lamp ${i} at ${at(p)}`); }
  }
  assert.ok(asked > 2000); assert.deepEqual(wrong, []);
});
test(`${plan.id}: the holes in the roof lie under the open sky and between the walls, with bars across them`, () => {
  assert.equal(new Set(bars(level).map(b => b.kind)).size, 1);
  for (const [x0, v0, x1, v1] of plan.sky) { const x = (x0 + x1) / 2 + .13, z = -(v0 + v1) / 2 + .13, h = shoot(found.tree, x, 20, z, 0, -1, 0, 40); assert.ok(h.box >= 0 && found.boxes[h.box].kind !== 'roof', `${x0} ${v0}: ${found.boxes[h.box].kind}`); assert.ok(20 - h.t < plan.high - .5, 'something stands in the hole'); }
});
test(`${plan.id}: an enemy can be seen at every hiding place, the flashlight turned away`, { skip: !chrome && 'no Chrome here' }, async () => {
  const c = await open(); try {
    const start = async p => { await p.go(); await p.eval('__pad.on = true; 0'); await until(() => p.eval('!!trainer.input.raw'), 5000, 'the gamepad'); await until(() => p.eval('trainer.scene.r.people.done'), 20000, 'the figures'); await p.eval(`trainer.start('rooms', '${plan.id}')`); await until(() => p.eval('trainer.lit'), 60000, 'the light'); }, p = await c.page({ w: 960, h: 540 }); await start(p);
    const [bad, most, mid] = await p.eval(`(() => { const { gl } = trainer.scene.r, f = gl.createFramebuffer(), { w, h } = trainer.scene.works.survey.sheet, a = new Float32Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, trainer.scene.works.light.trace.sheet, 0); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, a); gl.deleteFramebuffer(f); const all = []; let bad = 0; for (const c of trainer.scene.works.survey.sheet.all) for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) { const v = a.subarray((y * w + x) * 4, (y * w + x) * 4 + 4); if (!v.every(q => q >= 0 && q < 1e3)) bad++; all.push(Math.max(v[0], v[1], v[2])); } all.sort((a, b) => a - b); return [bad, all.at(-1), all[all.length >> 1]]; })()`);
    assert.equal(bad, 0); assert.ok(most > (plan.dark ? .1 : .3) && most < 20, `the brightest square has ${most}`); assert.ok(mid > (plan.dark ? .005 : .016) && mid < .12, `dim, but more than the least there is: ${mid}`);
    /* a dark site (`dark` of the plan) keeps the rule for the highlight, and has two of its own without it: the flashlight aside, at a third of the places or more nobody notices who is there; the light on them, and they can be made out everywhere */
    const night = async (id, q) => { if (!plan.dark) return []; const ask = aside => q.eval(`import('/tests/seen.mjs').then(m => m.seen(trainer, { look: '${id}', marks: false, aside: ${aside} }))`), away = (await ask(24)).filter(q => q.far !== null), lit = (await ask(0)).filter(q => q.far !== null), hard = away.filter(q => q.far < .05 && q.share < .4).length / away.length; console.log(`${plan.id}, ${id}, without the highlight: ${(hard * 100).toFixed(0)} % of the places hide him`); return [...hard < 1 / 3 ? [`${id}: only ${hard} of the places are dark`] : [], ...lit.filter(q => q.far < .05 || q.share < .45).map(q => `${id}: in the light, ${q.zone} ${q.at} from ${q.from}: ${q.far}, ${q.share}`)]; };
    const look = async (id, q) => { const all = await q.eval(`import('/tests/seen.mjs').then(m => m.seen(trainer, { look: '${id}' }))`), r = all.filter(q => q.far !== null); assert.ok(r.length > all.length * .95, `${all.length - r.length} places without a view`); assert.deepEqual(q.errors, []); return r.filter(q => q.far < .09 || q.share < .7).map(q => `${id}: ${q.zone} ${q.at} from ${q.from}: ${q.far}, ${q.share}`).concat(await night(id, q)); };
    const more = await Promise.all(LOOKS.slice(1).map(async id => { const q = await c.page({ w: 960, h: 540 }); await start(q); return look(id, q); }).concat(look(LOOKS[0], p))); assert.deepEqual(more.flat(), []);
  } finally { await c.close(); }
});
}
test('without the highlight nothing on an enemy shines by itself, and in the dark one can be missed', { skip: !chrome && 'no Chrome here' }, async () => {
  const c = await open(); try {
    const p = await c.page({ w: 640, h: 360 }); await p.go(); await p.eval('__pad.on = true; 0'); await until(() => p.eval('!!trainer.input.raw'), 5000, 'the gamepad'); await p.eval(`trainer.start('rooms', 'factory'); 0`); await until(() => p.eval('trainer.lit'), 60000, 'the light');
    const ask = marks => p.eval(`import('/tests/seen.mjs').then(m => m.seen(trainer, { marks: ${marks}, every: 5, look: '${LOOKS[0]}' }))`), on = await ask(true), off = await ask(false), both = on.map((q, i) => [q.far, off[i].far]).filter(q => q[0] !== null && q[1] !== null), mean = k => both.reduce((s, q) => s + q[k], 0) / both.length;
    assert.ok(both.length > 5); assert.ok(mean(1) < mean(0) * .8, `${mean(0)} ${mean(1)}`); assert.ok(both.some(q => q[1] < .05), `nobody is hard to see: ${both.map(q => q[1])}`);
    const own = await p.eval(`(async () => { const { Foe } = await import('/js/core/foe.js'), { scene: S, eng: e } = trainer, q = e.level.zones[0].spots[0].out, f = new Foe('camper', { ...q, out: q }, () => .3, e.player.p, 0); f.zone = e.level.zones[0]; f.hit(); e.foes = [f]; e.frame(1 / 60, { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }); return [true, false].map(marks => { e.s = { ...e.s, marks }; S.draw(e, 0); const who = S.people.find(p => p.look !== 'hero'), n = S.people.indexOf(who) + 1, me = S.people.find(p => p.look === 'hero'); return [!!who.glow, who.visor > 0, S.rough.some(r => r.who === n && r.glow), !!me.glow || me.visor > 0 || S.rough.some(r => r.who === -1 && r.glow)]; }); })()`);   // the last one: the player, who never shines
    assert.deepEqual(own, [[true, true, true, false], [false, false, false, false]]); assert.deepEqual(p.errors, []);
  } finally { await c.close(); }
});
/* a run has up to 25 enemies; there was room for 16 people, and the others fired unseen */
test('nobody is left out of the picture or of the mirrors, however many there are', { skip: !chrome && 'no Chrome here' }, async () => {
  const c = await open(); try {
    const p = await c.page({ w: 640, h: 360 }); await p.go(); await p.eval('__pad.on = true; 0'); await until(() => p.eval('!!trainer.input.raw'), 5000, 'the gamepad'); await until(() => p.eval('trainer.scene.r.people.done'), 20000, 'the figures'); await p.eval(`trainer.start('rooms', 'institute'); 0`); await until(() => p.eval('trainer.lit'), 60000, 'the light');
    const ask = crowd => p.eval(`import('/tests/seen.mjs').then(m => m.seen(trainer, { every: 9, look: '${LOOKS[0]}', crowd: ${crowd} }))`), alone = await ask(0), there = alone.filter(q => q.far !== null); assert.ok(there.length > 2, 'seen alone');
    for (const crowd of [24, 45]) { const all = await ask(crowd); alone.forEach((q, i) => { if (q.far !== null) assert.ok(all[i].far !== null && Math.abs(all[i].far - q.far) < .05, `${crowd} others, ${q.zone}: ${all[i].far}, alone ${q.far}`); }); }
    const [rough, room] = await p.eval(`import('/js/glsl-site.js').then(m => { const { scene: S, eng: e } = trainer, one = e.foes[0]; e.foes = Array.from({ length: 30 }, () => one); S.draw(e, 0); return [S.rough.length, m.LIMBS]; })`); assert.ok(rough > 400 && rough <= room, `${rough} capsules, room for ${room}`); assert.deepEqual(p.errors, []);
  } finally { await c.close(); }
});
test('a shot of the Stitcher is a ball of fire that lights the place, smaller when aiming; an enemy who fires has one too', { skip: !chrome && 'no Chrome here' }, async () => {
  const c = await open(); try {
    const p = await c.page({ w: 640, h: 360 }); await p.go(); await p.eval('__pad.on = true; 0'); await until(() => p.eval('!!trainer.input.raw'), 5000, 'the gamepad'); await until(() => p.eval('trainer.scene.r.people.done'), 20000, 'the figures'); await p.eval(`trainer.start('rooms', 'factory'); 0`); await until(() => p.eval('trainer.scene.people?.length > 0'), 20000, 'a picture');
    const r = await p.eval(`(async () => { const { Foe } = await import('/js/core/foe.js'), { scene: S, eng: e } = trainer, P = e.player, { gl } = S.r; trainer.state = 'still'; e.foes = []; P.weapon = 0;
      const look = () => { S.draw(e, 0, { torch: false }); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); let sum = 0; for (let i = 0; i < a.length; i += 4) sum += a[i] + a[i + 1] + a[i + 2]; return { sum: sum / w / h, fires: S.fires.map(f => f.size * f.k) }; }, fire = () => S.event({ name: 'shot', weapon: 0, every: .088, to: { x: P.p.x, y: P.p.y + 1, z: P.p.z - 5 } });
      const out = [look()]; fire(); out.push(look()); P.ads = 1; out.push(look()); P.ads = 0; S.flash = 0; const at = { x: P.p.x, y: P.p.y, z: P.p.z - 4 }, f = new Foe('camper', { ...at, out: at }, () => .3, P.p, 0); f.zone = e.level.zones[0]; f.kick = 1; e.foes = [f]; e.frame(0, { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] }); out.push(look()); return out; })()`);
    const [still, hip, aimed, foe] = r; assert.deepEqual(still.fires, []); assert.ok(hip.fires.length === 1 && hip.fires[0] > .3, `${hip.fires}`); assert.ok(hip.sum > still.sum * 1.1, `${still.sum} ${hip.sum}`); assert.ok(aimed.fires[0] < hip.fires[0] * .7, `${aimed.fires}`); assert.ok(foe.fires.length === 1 && foe.fires[0] > .3, `${foe.fires}`); assert.deepEqual(p.errors, []);
  } finally { await c.close(); }
});
test('the flashlight goes off and on with its button, the glass on the strap too, and stays off in the next run', { skip: !chrome && 'no Chrome here' }, async () => {
  const c = await open(); try {
    const p = await c.page({ w: 640, h: 360 }); await p.go(); await p.eval('__pad.on = true; 0'); await until(() => p.eval('!!trainer.input.raw'), 5000, 'the gamepad'); await until(() => p.eval('trainer.scene.r.people.done'), 20000, 'the figures'); const start = async () => { await p.eval(`trainer.start('rooms', 'factory'); 0`); await until(() => p.eval('trainer.scene.people?.length > 0'), 20000, 'a picture'); };
    const look = () => p.eval(`(() => { const { scene: S, eng } = trainer, { gl } = S.r, w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, a = new Uint8Array(w * h * 4); S.draw(eng, 0, { torch: trainer.torch }); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); let sum = 0; for (let i = 0; i < a.length; i += 4) sum += a[i] + a[i + 1] + a[i + 2]; return { on: trainer.torch, sum: sum / w / h, glass: Math.max(...S.people.find(q => q.look === 'hero').lamps) }; })()`);
    await start(); const lit = await look(); await p.eval('__tap(15)'); const dark = await look(); assert.ok(lit.on && !dark.on); assert.ok(lit.sum > dark.sum * 1.15, `${lit.sum} ${dark.sum}`); assert.ok(lit.glass > .5 && dark.glass === 0);
    await start(); assert.equal((await look()).on, false); await p.eval('__tap(15)'); const again = await look(); assert.ok(again.on && again.glass > .5); assert.deepEqual(p.errors, []);
  } finally { await c.close(); }
});
