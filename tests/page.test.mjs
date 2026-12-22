/* node --test items/gamepad-trainer/tests/page.test.mjs   the page in a headless Chrome with a pretend pad. About 45 s. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { open, chrome, sleep, until } from '../tools/chrome.mjs';

const opt = { skip: !chrome && 'no Chrome here' }; let c, p;
before(async () => { if (chrome) { c = await open(); p = await c.page({ w: 1200, h: 750 }); } }); after(() => c?.close());
const text = () => p.eval('document.getElementById("ui").innerText'), tap = (i, ms) => p.eval(`__tap(${i}, ${ms || 90})`), fresh = async (pad = true) => { await p.go(); await p.eval('localStorage.clear()'); await p.go(); if (pad) { await p.eval('__pad.on = true; 0'); await sleep(150); } };
const click = t => p.eval(`(() => { const b = [...document.querySelectorAll('#ui button')].find(b => b.innerText.includes(${JSON.stringify(t)})); if (!b) throw new Error('no button ${t}'); b.click(); })()`);

test('without a pad the page says so, and a run does not start', opt, async () => {
  await fresh(false); assert.match(await text(), /Геймпад не виден/); await click('Цель и команды'); assert.match(await text(), /Браузер пока не видит геймпад/); assert.equal(await p.eval('trainer.state'), 'menu');
  await p.eval('__pad.on = true; 0'); await sleep(200); assert.match(await text(), /Всё, что сообщает браузер/); await p.eval('__pad.on = false; 0'); await sleep(200); assert.match(await text(), /не видит/);
});
test('the pad alone walks the menu; at rest the arena is not redrawn', opt, async () => {
  await fresh(); await tap(13); await tap(13); assert.match(await p.eval('document.activeElement.innerText'), /Дуэль/);
  const d = await p.eval('__draws'); await sleep(500); assert.equal(await p.eval('__draws'), d);
  for (let i = 0; i < 4; i++) await tap(13); await tap(0); assert.match(await text(), /Настройки/); const fov = await p.eval('trainer.settings.fov'); await tap(15); await tap(15); assert.equal(await p.eval('trainer.settings.fov'), fov + 2);
  await tap(1); assert.match(await text(), /Пальцы врозь/); await p.go(); assert.equal(await p.eval('trainer.settings.fov'), fov + 2, 'kept');
});
test('every button shows on the check screen; rebinding swaps and is kept', opt, async () => {
  await fresh(); await click('Проверка геймпада'); for (let i = 0; i < 17; i++) await tap(i, 40); assert.equal(await p.eval('document.querySelectorAll(".cells .was").length'), 17);
  await tap(0, 1000); assert.match(await text(), /Назначение кнопок/); await click('Кувырок'); await sleep(100); await tap(1); assert.match(await text(), /Кувырок: B\. Присесть, подкат теперь на «RB»/);
  await p.go(); await p.eval('__pad.on = true; 0'); await sleep(150); assert.deepEqual(await p.eval('[trainer.input.profile.actions.roll.i, trainer.input.profile.actions.slide.i]'), [1, 5]);
});
test('an unknown pad: sticks and an axis trigger are named by hand', opt, async () => {
  await fresh(false); await p.eval('Object.assign(__pad, { on: true, id: "Odd pad", mapping: "", a: [0, 0, 0, -1, -1, 0], b: Array(12).fill(0) }); 0'); await sleep(200); await click('Проверка геймпада'); assert.match(await text(), /не узнал раскладку/);
  await p.eval('trainer.quit()'); await click('Проверка геймпада'); await click('Назначить кнопки'); await click('Определить стики');
  for (const [i, v] of [[0, 1], [1, 1], [2, 1], [5, -1]]) { await sleep(350); await p.eval(`__pad.a[${i}] = ${v}; 0`); await sleep(120); await p.eval(`__pad.a[${i}] = 0; 0`); await sleep(120); }
  await until(async () => /Стики определены/.test(await text()), 3000, 'sticks'); assert.deepEqual(await p.eval('trainer.input.profile.sticks.ry'), { i: 5, s: -1 });
  await click('Выстрел'); await sleep(100); for (const v of [-.4, .5, 1, .2, -1]) { await p.eval(`__pad.a[4] = ${v}; 0`); await sleep(50); } await until(async () => /Выстрел: Ось 4/.test(await text()), 3000, 'trigger');
  await p.eval('__pad.a[4] = .9; 0'); await sleep(100); assert.equal(await p.eval('trainer.input.held.fire'), true);
});
for (const [mode, name] of [['track', 'Цель и команды'], ['duel', 'Дуэль на ходу'], ['hold', 'Чистый трекинг'], ['precise', 'Точный выстрел'], ['dodge', 'Уклонение']]) test(`${mode}: from the menu to the results`, opt, async () => {
  await fresh(); await p.eval('__bot({})'); await click(name); assert.equal(await p.eval('trainer.state'), 'play'); await p.eval(`trainer.eng.mode.diff.level = ${mode === 'duel' ? 2 : 0}; trainer.eng.mode.length = 14; 0`);
  await sleep(1500); await tap(9); assert.match(await text(), /Пауза/); const t = await p.eval('trainer.eng.mode.t'); await sleep(300); assert.equal(await p.eval('trainer.eng.mode.t'), t); await sleep(600); await tap(1);
  await until(() => p.eval('trainer.state === "results"'), 25000, 'results'); await tap(0); assert.equal(await p.eval('trainer.state'), 'results', 'a late press does not skip the results'); const s = await text(); if (mode === 'track' || mode === 'duel') { assert.match(s, /Цена кнопок в этом забеге/); assert.match(s, /Мало данных/); } assert.match(s, { track: /команд зачтено/, duel: /сбито буёв/, hold: /времени на цели/, precise: /выстрелов попали/, dodge: /раз увернулся/ }[mode]); assert.equal(await p.eval('JSON.parse(localStorage["gamepad-trainer-v1"]).runs.length'), 1);
  await click('В меню'); assert.match(await text(), /Прошлые результаты/); await click('Прошлые результаты'); assert.match(await text(), new RegExp(name));
});
test('losing the pad in a run pauses it', opt, async () => { await fresh(); await click('Разминка'); await sleep(200); await p.eval('__pad.on = false; 0'); await sleep(200); assert.match(await text(), /Связь с геймпадом пропала/); });
test('no errors in the console', opt, () => assert.deepEqual(p.errors, []));
