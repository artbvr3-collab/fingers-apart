/* node --test tests/ridge-finish.test.mjs   Two pages of Chrome begin Hallam Ridge in the lobby and play it to the end in real time (five to eight minutes) over a line that is late and loses pictures: tests/ridge-route.mjs
   through the pretend pad. On the way each page is loaded again once and goes on where it was. Only their aim is made easy, and the enemies hit for a fifth. SHOW=DIR: progress and pictures (owner: they show the level) */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { chrome, sleep } from '../tools/chrome.mjs'; import { yard, log, pad, playing, poor, same } from './pair.mjs';
const LONG = 900e3;
test('from the lobby to the end over a poor line; each of them loads the page again on the way', { skip: !chrome && 'no Chrome here', timeout: LONG + 60e3 }, async () => {
  const y = await yard('Hallam Ridge'), { a, b } = y, pages = [a, b], began = Date.now(), say = t => process.env.SHOW && console.log(`${((Date.now() - began) / 1000).toFixed(0)} s ${t}`); try {
    await a.eval(`trainer.eng.mode.deed('foes', 'damage 0.2'); 0`);
    const walk = (p, i, done = 0) => p.eval(`(async () => { const [{ Walker }, { route }, { shooter }, { clear }] = await Promise.all([import('/tests/walker.mjs'), import('/tests/ridge-route.mjs'), import('/tests/route.mjs'), import('/js/core/world.js')]); const w = window.__w = new Walker(route(${i}).slice(${done})), hit = shooter(clear), own = w.input.bind(w); w.done = ${done};
      w.input = (eng, dt) => { if (eng.mode.log.boss && eng.mode.log.goal === 'held') { eng.player.hp = 100; eng.player.shield = 70; } hit(eng, dt); return own(eng, dt); }; __pad.bot = w; return 0; })()`);   // they neither dodge nor heal: in the last fight their health is kept up
    const look = p => p.eval(`(() => { const m = trainer.eng?.mode, w = window.__w; return { state: trainer.state, over: !!m?.over, stuck: w?.stuck, done: w?.done, task: w?.tasks[0]?.title, says: document.getElementById('ui').innerText.slice(0, 200) }; })()`);
    for (const [i, p] of pages.entries()) { await poor(p); await walk(p, i); }
    const again = async i => { const p = pages[i], { done } = await look(p), n = (await log(p)).n; say(`page ${i} is loaded again after ${done} tasks`); await p.go(); await pad(p); await playing(p); await poor(p); await walk(p, i, done); await same(a, b, 15000); assert.ok((await log(p)).n >= n, 'the record is not older than before'); };
    const seen = [], due = [[1, l => l.melted.includes('s1')], [0, l => l.melted.includes('s2')]]; let q;
    for (;;) { await sleep(1000); q = await Promise.all(pages.map(look)); if (q.every(p => p.over) || q.some(p => p.stuck) || Date.now() - began > LONG) break; const l = q[0].over ? null : await log(a); if (!l) continue; const now = l.goal !== 'held' ? l.goal : l.boss ? `last ${l.boss}` : `melted ${l.melted.length}`; if (seen.at(-1) !== now) { seen.push(now); say(now); }
      if (due.length && due[0][1](l)) await again(due.shift()[0]); }
    assert.ok(q.every(p => p.over), JSON.stringify([seen, q])); assert.equal(due.length, 0, 'both pages were loaded again'); for (const s of ['last 1', 'last 2', 'last 3']) assert.ok(seen.includes(s), JSON.stringify(seen));
    await sleep(3500); for (const p of pages) assert.match((await look(p)).says, /Hallam Ridge: out/); if (process.env.SHOW) for (const [i, p] of pages.entries()) await p.shot(`${process.env.SHOW}/end-${i}.png`); assert.deepEqual([a.errors, b.errors], [[], []]);
  } finally { await y.close(); }
});
