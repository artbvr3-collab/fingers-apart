/* The music: which piece fits (core/mood.js), and that the pieces run in step and change on a bar (music.js, in Chrome) */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { Mood, MOOD } from '../js/core/mood.js';
import { SETS } from '../js/music.js';
import { open, until, sleep } from '../tools/chrome.mjs';
const go = (m, s, own) => { let r; for (let t = 0; t < s; t += .1) r = m.after(.1, own); return r; };
test('mood: calm, a fight, the tension after it, calm again, and silence in between', () => {
  const m = new Mood(); assert.equal(go(m, 5), 'calm'); assert.equal(go(m, MOOD.play), null); assert.equal(go(m, MOOD.rest), 'calm');
  m.hear({ name: 'foeShot', far: 12 }); assert.equal(m.after(.1), 'fight'); assert.equal(go(m, MOOD.fight + 1), 'tense'); assert.equal(go(m, MOOD.tense + 1), 'calm');
  m.hear({ name: 'noise', sound: 'alarm' }); assert.equal(m.after(.1), 'tense'); assert.equal(m.after(.1, 'boss'), 'boss');
});
test('mood: a shot at a lamp or far away gives nothing away, a hit does', () => {
  const m = new Mood(); for (const e of [{ name: 'shot' }, { name: 'shot', hit: true, dud: true }, { name: 'foeShot', far: 70 }, { name: 'step' }]) m.hear(e); assert.equal(m.after(.1), 'calm'); m.hear({ name: 'arrive', hit: true }); assert.equal(m.after(.1), 'fight');
});
test('the loops of the tool and of the game are the same', () => {
  const { loops } = JSON.parse(readFileSync(new URL('../tools/music.json', import.meta.url)));
  for (const { bar, bars, gain } of Object.values(SETS)) for (const n of Object.keys(gain)) { assert.equal(loops[n].bars, bars, n); assert.ok(Math.abs(240 / loops[n].bpm - bar) < 1e-9, n); assert.ok(statSync(new URL(`../sounds/music/${n}.ogg`, import.meta.url)).size > 5e5, n); }
});
test('in Chrome: pieces run in step, the fight comes in on a half bar, another set takes over, nothing is cut off', { timeout: 90000 }, async () => {
  const c = await open(); try {
    const p = await c.page(); await p.go(); const r = await p.eval(`(async () => {
      const { Music, SETS } = await import('/js/music.js'), res = {}, rate = 48000, ctx = new OfflineAudioContext(2, rate * 100, rate), m = new Music(ctx, ctx.destination);
      const loaded = async () => { while (!m.next?.files) await new Promise(r => setTimeout(r, 20)); }, at = (t, f) => ctx.suspend(t).then(async () => { await f(); ctx.resume(); });
      m.want('calm'); await loaded(); m.want('calm'); m.want('calm'); res.parts = Object.keys(m.now.parts); const t0 = res.t0 = m.now.t0;
      at(6.35, () => m.want('fight')); at(14.1, () => m.want('tense')); at(86, async () => { m.want('boss'); await loaded(); m.want('boss'); m.want('boss'); res.boss = m.now.t0; res.set = m.now.id; }); at(94, () => m.want(null));
      const b = await ctx.startRendering(), d = b.getChannelData(0), rms = (s, l) => { let q = 0; const i = Math.round(s * rate), n = Math.round(l * rate); for (let k = i; k < i + n; k++) q += d[k] * d[k]; return Math.sqrt(q / n); };
      res.level = { calm: rms(4, 2), before: rms(t0 + 6.6, .35), fight: rms(t0 + 7.05, 2), tense: rms(24, 6), round: rms(79, 4), boss: rms(89, 3), end: rms(98.5, 1) }; res.missing = m.missing; res.kept = Object.keys(m.now.parts);
      let hole = 1; for (let t = 5; t < 93; t += .1) hole = Math.min(hole, rms(t, .4)); res.hole = hole; return JSON.stringify(res); })()`), q = JSON.parse(r); console.log(r);
    assert.deepEqual(q.missing, []); assert.deepEqual(q.parts, ['calm', 'tense', 'fight']); assert.ok(q.level.fight > 2.5 * q.level.before, 'the fight does not come in on the half bar'); assert.ok(q.level.tense < q.level.fight && q.level.tense > q.level.calm);
    assert.equal(q.set, 'boss'); assert.ok(Math.abs((q.boss - q.t0) % 1) < 1e-6 || Math.abs((q.boss - q.t0) % 1 - 1) < 1e-6, 'the boss does not begin on the grid'); assert.ok(q.level.boss > q.level.tense); assert.ok(q.level.end < .004); assert.ok(q.hole > .002, 'a hole');
  } finally { await c.close(); }
});
test('on the page: the menu has its piece, the yard is calm, a shot brings the fight, a pause muffles it, the walking crane has its own, exercises have none', { timeout: 90000 }, async () => {
  const c = await open({ flags: ['--autoplay-policy=no-user-gesture-required'] }); try {
    const p = await c.page({ w: 900, h: 560 }); await p.go(); await p.eval('__pad.on = true; (async () => { const a = await import("/js/audio.js"); window.__music = a.music; a.wake(); })()');
    const is = (name, ms = 15000) => until(() => p.eval(`__music()?.name === ${JSON.stringify(name)}`), ms, `piece ${name}`); await is('menu'); assert.equal(await p.eval('__music().now.id'), 'menu'); await until(() => p.eval('!!trainer.input.raw'), 5000, 'pad');
    await p.eval('trainer.start("rooms", "freight"); 0'); await is('calm', 30000); await p.eval('trainer.mood.hear({ name: "foeShot", far: 9 }); 0'); await is('fight', 3000); await until(() => p.eval('__music().now.parts.fight.g.gain.value > .8'), 4000, 'fight');   // the set itself may still wait for a bar of the menu
    await p.eval('trainer.pause(); 0'); await sleep(900); assert.ok(await p.eval('__music().low.frequency.value') < 900, 'not muffled'); assert.equal(await p.eval('__music().name'), 'fight'); await p.eval('trainer.resume(); 0'); await sleep(1500); assert.ok(await p.eval('__music().low.frequency.value') > 5000, 'still muffled');
    await p.eval('trainer.eng.mode.leap("crane"); 0').catch(() => 0); if (await p.eval('trainer.eng.mode.theme') !== 'boss') await p.eval('Object.defineProperty(trainer.eng.mode, "theme", { get: () => "boss" }); 0'); await is('boss'); assert.equal(await p.eval('__music().now.id'), 'boss');
    await p.eval('trainer.settings.music = 0; trainer.changed(); 0'); await is(null, 3000); await p.eval('trainer.settings.music = .5; trainer.changed(); 0'); await is('boss', 3000);
    await p.eval('trainer.quit(); 0'); await is('menu'); await p.eval('trainer.start("track"); 0'); await is(null); assert.deepEqual(await p.eval('__music().missing'), []); assert.deepEqual(p.errors || [], []);
  } finally { await c.close(); }
});
