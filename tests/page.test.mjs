/* node --test items/gamepad-trainer/tests/page.test.mjs   the page in a headless Chrome with a pretend pad. About 45 s. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { open, chrome, sleep, until } from '../tools/chrome.mjs';

const opt = { skip: !chrome && 'no Chrome here' }; let c, p;
before(async () => { if (chrome) { c = await open(); p = await c.page({ w: 1200, h: 750 }); } }); after(() => c?.close());
const text = () => p.eval('document.getElementById("ui").innerText'), tap = (i, ms) => p.eval(`__tap(${i}, ${ms || 90})`), fresh = async (pad = true, query = '') => { await p.go(); await p.eval('localStorage.clear()'); await p.go(query); if (pad) { await p.eval('__pad.on = true; 0'); await sleep(150); } };
const click = t => p.eval(`(() => { const b = [...document.querySelectorAll('#ui button')].find(b => b.innerText.includes(${JSON.stringify(t)})); if (!b) throw new Error('no button ${t}'); b.click(); })()`);

test('without a pad the page says so, and a run does not start', opt, async () => {
  await fresh(false); assert.match(await text(), /No gamepad detected/); await click('Balls'); assert.match(await text(), /The browser can’t see a gamepad yet/); assert.equal(await p.eval('trainer.state'), 'menu');
  await p.eval('__pad.on = true; 0'); await sleep(200); assert.match(await text(), /Everything the browser reports/); await p.eval('__pad.on = false; 0'); await sleep(200); assert.match(await text(), /see a gamepad yet/);
});
test('the pad alone walks the menu; at rest the arena is not redrawn', opt, async () => {
  await fresh(); await until(() => p.eval('trainer.lit'), 20000, 'the light of the factory, traced in the menu'); for (let i = 0; i < 4; i++) await tap(13); assert.match(await p.eval('document.activeElement.innerText'), /Other modes/); assert.equal(await p.eval('trainer.pick'), 'institute'); await until(() => p.eval('trainer.lit'), 30000, 'the light of the other site'); await sleep(200);
  const d = await p.eval('__draws'); await sleep(500); assert.equal(await p.eval('__draws'), d);
  await tap(13); await tap(0); assert.match(await text(), /Settings/); const fov = await p.eval('trainer.settings.fov'); await tap(15); await tap(15); assert.equal(await p.eval('trainer.settings.fov'), fov + 2);
  await tap(1); assert.match(await text(), /Fingers apart/); await p.go(); assert.equal(await p.eval('trainer.settings.fov'), fov + 2, 'kept');
});
test('every button shows on the check screen; rebinding swaps and is kept', opt, async () => {
  await fresh(); await click('Gamepad check'); for (let i = 0; i < 17; i++) await tap(i, 40); assert.equal(await p.eval('document.querySelectorAll(".cells .was").length'), 17);
  await tap(0, 1000); assert.match(await text(), /Button layout/); await click('Roll'); await sleep(100); await tap(1); assert.match(await text(), /Roll: B\. “Crouch, slide” is now on RB/);
  await p.go(); await p.eval('__pad.on = true; 0'); await sleep(150); assert.deepEqual(await p.eval('[trainer.input.profile.actions.roll.i, trainer.input.profile.actions.slide.i]'), [1, 5]);
});
test('an unknown pad: sticks and an axis trigger are named by hand', opt, async () => {
  await fresh(false); await p.eval('Object.assign(__pad, { on: true, id: "Odd pad", mapping: "", a: [0, 0, 0, -1, -1, 0], b: Array(12).fill(0) }); 0'); await sleep(200); await click('Gamepad check'); assert.match(await text(), /recognize this gamepad/);
  await p.eval('trainer.quit()'); await click('Gamepad check'); await click('Assign buttons'); await click('Detect sticks');
  for (const [i, v] of [[0, 1], [1, 1], [2, 1], [5, -1]]) { await sleep(350); await p.eval(`__pad.a[${i}] = ${v}; 0`); await sleep(120); await p.eval(`__pad.a[${i}] = 0; 0`); await sleep(120); }
  await until(async () => /Sticks detected/.test(await text()), 3000, 'sticks'); assert.deepEqual(await p.eval('trainer.input.profile.sticks.ry'), { i: 5, s: -1 });
  await click('Fire'); await sleep(100); for (const v of [-.4, .5, 1, .2, -1]) { await p.eval(`__pad.a[4] = ${v}; 0`); await sleep(50); } await until(async () => /Fire: Axis 4/.test(await text()), 3000, 'trigger');
  await p.eval('__pad.a[4] = .9; 0'); await sleep(100); assert.equal(await p.eval('trainer.input.held.fire'), true);
});
for (const [mode, name] of [['balls', 'Balls'], ['rooms', 'Rooms'], ['factory', 'Factory'], ['institute', 'Institute'], ['track', 'Target and commands'], ['duel', 'Duel on the move'], ['hold', 'Pure tracking'], ['precise', 'Precise shot'], ['dodge', 'Dodging']]) test(`${mode}: from the menu to the results`, opt, async () => {
  await fresh(true, mode === 'rooms' ? '?old' : ''); await p.eval('__bot({})'); if (!['balls', 'rooms', 'factory', 'institute'].includes(mode)) await click('Other modes'); await click(name); assert.equal(await p.eval('trainer.state'), 'play'); await p.eval(`trainer.eng.mode.diff.level = ${mode === 'duel' ? 2 : 0}; trainer.eng.mode.length = 14; 0`);
  await sleep(1500); await tap(9); assert.match(await text(), /Paused/); const t = await p.eval('trainer.eng.mode.t'); await sleep(300); assert.equal(await p.eval('trainer.eng.mode.t'), t); await sleep(600); await tap(1);
  await until(() => p.eval('trainer.state === "results"'), 25000, 'results'); await tap(0); assert.equal(await p.eval('trainer.state'), 'results', 'a late press does not skip the results'); const s = await text(); if (mode === 'track' || mode === 'duel') { assert.match(s, /Button cost in this run/); assert.match(s, /Not enough data|Too few presses/); } assert.match(s, { balls: /reloads were quick/, rooms: /(0 of 8\nrooms cleared|rooms cleared[^]*per room)[^]*damage taken/, factory: /areas cleared[^]*damage taken/, institute: /Institute[^]*areas cleared[^]*damage taken/, track: /commands cleared/, duel: /buoys sunk/, hold: /time on target/, precise: /shots on target/, dodge: /attacks dodged/ }[mode]); assert.equal(await p.eval('JSON.parse(localStorage["gamepad-trainer-v1"]).runs.length'), 1);
  await click('Main menu'); assert.match(await text(), /Past results/); await click('Past results'); assert.match(await text(), new RegExp(name)); if (mode === 'rooms') { assert.equal(await p.eval('trainer.eng'), null); await click('Main menu'); await click('Balls'); await sleep(200); assert.ok(await p.eval('trainer.eng.level === null && !trainer.eng.foes')); }
});
test('rooms: LB heals and opens the wheel; the reticle follows its settings', opt, async () => {
  await fresh(true, '?old'); await click('Rooms'); await until(() => p.eval('trainer.eng.mode.at === 1'), 6000, 'the first room'); await p.eval('trainer.eng.foes = []; trainer.eng.mode.progress = () => {}; trainer.eng.player.hp = 30; 0'); await p.eval('__pad.b[4] = 1; 0'); await sleep(450); assert.equal(await p.eval('document.getElementById("wheel").hasAttribute("hidden")'), false);
  await p.eval('__pad.a[3] = -1; 0'); await sleep(150); assert.match(await p.eval('document.querySelector("#wheel g.on").textContent'), /Medkit/); await p.eval('__pad.b[4] = 0; 0'); await sleep(100); await p.eval('__pad.a[3] = 0; 0'); assert.equal(await p.eval('document.getElementById("use").hidden'), false); await until(() => p.eval('trainer.eng.player.hp === 100'), 6000, 'health');
  const r = () => p.eval('+document.querySelector("#reticle .ring.line").getAttribute("r")'); const calm = await r(); assert.ok(calm > 13, `${calm}`); await p.eval('__pad.a[0] = 1; 0'); await sleep(350); assert.ok(await r() > calm * 1.25, 'wider on the move'); await p.eval('__pad.a[0] = 0; __pad.b[6] = 1; 0'); await sleep(500); assert.equal(await r(), 12, 'closed when aiming'); await p.eval('__pad.b[6] = 0; 0'); await p.eval('trainer.settings.ringSpread = false; trainer.settings.ringSize = 9; 0'); await sleep(100); assert.equal(await r(), 9); await p.eval('trainer.settings.dotSize = 0; 0'); await sleep(100); assert.equal(await p.eval('document.querySelector("#reticle .spot.line").getAttribute("display")'), 'none');
});
test('a reload draws its arc around the reticle, without ring and dot as well; a swap takes it away', opt, async () => {
  await fresh(); await click('Warm-up'); await until(() => p.eval('trainer.state === "play"'), 3000, 'run'); await p.eval('Object.assign(trainer.settings, { ringSize: 0, dotSize: 0, reticleAlpha: .1 }); 0'); const arc = () => p.eval(`(() => { const g = document.querySelector('#reticle .load'); return [g.getAttribute('display'), parseFloat(g.lastChild.getAttribute('stroke-dasharray')), g.classList.contains('done'), +getComputedStyle(g).opacity]; })()`), press = async a => tap(await p.eval(`trainer.input.profile.actions.${a}.i`), 60);
  assert.equal((await arc())[0], 'none'); await p.eval('trainer.eng.player.ammo[0] = 0; 0'); await press('reload'); await sleep(500); const [shown, part, done, clear] = await arc(); assert.equal(shown, 'inline'); assert.ok(part > .15 && part < .8, `${part}`); assert.equal(done, false); assert.equal(clear, 1);
  await until(async () => (await arc())[2], 3000, 'the sign at the end'); assert.equal(await p.eval('trainer.eng.player.reload'), 0); await until(async () => (await arc())[0] === 'none', 1000, 'its end'); await p.eval('trainer.eng.player.ammo[0] = 0; 0'); await press('reload'); await sleep(200); assert.equal((await arc())[0], 'inline'); await press('swap'); assert.equal((await arc())[0], 'none');
});
test('a shot of the Anvil throws the reticle on the screen itself, and it is back in the middle before the next one', opt, async () => {
  await fresh(); await p.eval('trainer.start("rooms", "factory"); trainer.eng.mode.t = 1; trainer.eng.mode.step = () => {}; trainer.eng.foes = []; trainer.eng.player.weapon = 1; 0'); await sleep(300);
  const r = await p.eval(`(async () => { const P = trainer.eng.player, dot = document.querySelector('#reticle .spot.line'), y = () => { const b = dot.getBoundingClientRect(); return innerHeight / 2 - (b.top + b.bottom) / 2; }, seen = []; const calm = y(); __tap(trainer.input.profile.actions.fire.i, 60); for (const end = performance.now() + 1700; performance.now() < end;) { await new Promise(requestAnimationFrame); seen.push([P.shots && 1.5 - P.cool, y()]); } return { calm, top: Math.max(...seen.map(s => s[1])), late: Math.max(...seen.filter(s => s[0] > 1).map(s => Math.abs(s[1]))), shots: P.shots }; })()`);
  assert.equal(r.shots, 1); assert.ok(Math.abs(r.calm) < .6, `${r.calm}`); assert.ok(r.top > 750 * .08, `${r.top} px up`); assert.ok(r.late < .6, `${r.late} px off`);
});
test('the older buildings are out of the menu, and a choice of one falls back to the factory', opt, async () => {
  await fresh(); assert.doesNotMatch(await text(), /Rooms|Baths|Station|Lab|Depot/); await p.eval('trainer.start("rooms", "depot")'); assert.equal(await p.eval('trainer.eng.level.place'), 'factory'); await p.eval('trainer.pick = "any"; trainer.start("rooms")'); assert.equal(await p.eval('trainer.eng.level.place'), 'factory');
});
test('rooms, with ?old: a building can be chosen and stays chosen; brightness reaches the picture', opt, async () => {
  for (const n of ['Baths', 'Station', 'Lab', 'Depot']) { await fresh(true, '?old'); await click(n); assert.equal(await p.eval('trainer.eng.level.place'), n.toLowerCase()); await sleep(400); await p.eval('trainer.start("rooms")'); assert.equal(await p.eval('trainer.eng.level.place'), n.toLowerCase()); await p.eval('trainer.settings.bright = 1.6; trainer.settings.detail = 0; 0'); await sleep(250); await p.eval('trainer.settings.detail = 1; 0'); await sleep(250); }
  await fresh(true, '?old'); await click('Rooms'); const first = await p.eval('trainer.eng.level.place'); await p.eval('trainer.start("rooms")'); assert.notEqual(await p.eval('trainer.eng.level.place'), first);
});
test('factory: the first in the menu and the usual choice; the arrow leads; the floors and gates are drawn', opt, async () => {
  await fresh(); assert.match(await p.eval('document.querySelectorAll("#ui .list .go")[1].innerText'), /Factory/); await p.eval('trainer.start("rooms")'); assert.equal(await p.eval('trainer.eng.level.place'), 'factory'); await sleep(3600);
  assert.equal(await p.eval('document.getElementById("way").hidden'), false); assert.match(await p.eval('document.getElementById("way").innerText'), /Loading dock\s+(\d+ m|clear it)/); await p.eval('trainer.eng.foes = []; trainer.eng.mode.act = () => {}; 0');
  for (const [x, y, z] of [[0, -3.4, -26.6], [-14, 3.4, -10], [20, 3.4, -32], [8.4, 0, -41.5]]) { await p.eval(`trainer.eng.player.p = { x: ${x}, y: ${y}, z: ${z} }; 0`); await sleep(250); } const d = await p.eval('__draws'); await sleep(200); assert.ok(await p.eval('__draws') > d);
  await p.eval('for (const z of trainer.eng.level.zones) trainer.eng.mode.done(z); 0'); await sleep(300); assert.match(await p.eval('document.getElementById("hud").innerText'), /All clear/); assert.ok(await p.eval('trainer.eng.foes.length >= 2 && trainer.eng.level.gates.find(g => g.id === "exit").open'));
});
test('institute: beside the factory in the menu, and the last choice stays; all levels are drawn; the way out is on the highest', opt, async () => {
  await fresh(); assert.match(await p.eval('document.querySelectorAll("#ui .list .go")[2].innerText'), /Institute/); await click('Institute'); assert.equal(await p.eval('trainer.eng.level.place'), 'institute'); await sleep(3600); assert.match(await p.eval('document.getElementById("way").innerText'), /Arrivals\s+(\d+ m|clear it)/); await p.eval('trainer.eng.foes = []; trainer.eng.mode.act = () => {}; 0');
  for (const [x, y, z] of [[0, -3.4, -20], [0, 0, -23.6], [-10, 3.4, -9], [0, 6.8, -18.7], [4, 6.8, -41]]) { await p.eval(`trainer.eng.player.p = { x: ${x}, y: ${y}, z: ${z} }; 0`); await sleep(250); } const d = await p.eval('__draws'); await sleep(200); assert.ok(await p.eval('__draws') > d);
  await p.eval('for (const z of trainer.eng.level.zones) trainer.eng.mode.done(z); 0'); await sleep(300); assert.match(await p.eval('document.getElementById("hud").innerText'), /All clear/); assert.ok(await p.eval('trainer.eng.foes.length >= 2 && trainer.eng.foes.every(f => f.p.y > 6)')); await p.eval('trainer.start("rooms")'); assert.equal(await p.eval('trainer.eng.level.place'), 'institute');
});
test('a step of the sharpness leaves the canvas alone, which would stop the game; a new window size reaches it', opt, async () => {
  const seen = () => p.eval(`[canvasOf().width, canvasOf().height, ...trainer.scene.r.inner, trainer.scene.r.gl.getError()]`); await fresh(); await p.eval(`window.canvasOf = () => document.getElementById('view'); 0`); await click('Warm-up'); await until(() => p.eval('trainer.state === "play"'), 3000, 'run'); await sleep(200);
  const [w, h, ...full] = await seen(); assert.deepEqual(full, [w, h, 0]); await p.eval('trainer.pace.play = () => null; trainer.pace.sharp = .5; 0'); await sleep(200); assert.deepEqual(await seen(), [w, h, Math.round(w / 2), Math.round(h / 2), 0]);
  await p.size(1000, 600); try { await sleep(300); const [a, b, c, d] = await seen(); assert.ok(Math.abs(a / b - 1000 / 600) < .01 && Math.abs(a / c - 2) < .01 && Math.abs(b / d - 2) < .01, `${[a, b, c, d]}`); } finally { await p.size(1200, 750); }
});
test('losing the pad in a run pauses it', opt, async () => { await fresh(); await click('Warm-up'); await sleep(200); await p.eval('__pad.on = false; 0'); await sleep(200); assert.match(await text(), /Gamepad connection lost/); });
test('no errors in the console', opt, () => assert.deepEqual(p.errors, []));
