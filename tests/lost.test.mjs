/* node --test tests/lost.test.mjs   the graphics card drops the picture in a headless Chrome. About 20 s. */
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict'; import { open, chrome, sleep, until } from '../tools/chrome.mjs';
import { VERT } from '../js/glsl-people.js';
const opt = { skip: !chrome && 'no Chrome here' }; let c, p;
before(async () => { if (!chrome) return; c = await open(); p = await c.page({ w: 900, h: 560 });
  await p.go(); }); after(() => c?.close());
const text = () => p.eval('document.getElementById("ui").innerText'), lose = () => p.eval(`{ const g = document.getElementById('view').getContext('webgl2'); window.__x = g.getExtension('WEBGL_lose_context'); __x.loseContext(); } 0`), drawn = () => p.eval('document.getElementById("view").getContext("webgl2").isContextLost()');

test('people are read without plain bytes, for which Chrome on Windows makes the program anew in the middle of a run', opt, async () => {
  const slots = await p.eval('(() => { const q = trainer.scene.r.people, g = q.gl; return q.slots.map(([, type, unit]) => type === g.FLOAT || unit); })()'); assert.ok(slots.length === 6 && slots.every(Boolean)); assert.match(VERT, /iQ \* 255\./);
});
test('lost and given back: the run is paused, the picture is made anew and the run goes on', opt, async () => {
  await p.eval('__pad.on = true; 0'); await until(() => p.eval('!!trainer.input.raw'), 3000, 'gamepad'); await p.eval('trainer.start("rooms", "freight"); 0'); await until(() => p.eval('trainer.state === "play" && trainer.eng.mode.t > .5'), 20000, 'run');
  await lose(); await until(() => p.eval('trainer.state === "pause"'), 2000, 'pause'); assert.match(await text(), /graphics card reset/); await p.eval('window.__old = trainer.scene; __x.restoreContext(); 0'); await until(() => p.eval('trainer.scene !== __old'), 5000, 'another scene'); await p.eval('trainer.resume(); 0'); await sleep(1500);
  assert.equal(await p.eval('trainer.state'), 'play'); assert.equal(await drawn(), false);
});
test('lost for good: nobody sits before a white page, it offers a reload; if the picture does come back, so does the pause', opt, async () => {
  await lose(); await until(async () => /Reload the page/.test(await text()), 6000, 'the way out'); await p.eval('trainer.resume(); 0'); await sleep(300); assert.equal(await p.eval('trainer.state'), 'pause', 'no run without a picture'); await until(async () => /Reload the page/.test(await text()), 2000, 'the way out again');
  await p.eval('__x.restoreContext(); 0'); await until(async () => /Paused/.test(await text()), 5000, 'the pause'); assert.equal(await drawn(), false); assert.deepEqual(p.errors.filter(e => !/context/i.test(e)), []);
});
