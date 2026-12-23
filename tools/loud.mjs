/* node items/gamepad-trainer/tools/loud.mjs   how loud the old and the new shots come out of the game's own mixer: loudest 50 ms, peak (under 1), seconds of tail down to -35 dB.
   Every sound starts after .6 s: the limiter of the browser swallows whatever comes in its first moments. */
import { open } from './chrome.mjs';
const c = await open(), p = await c.page(); await p.go();
console.log(await p.eval(`(async () => { const Off = OfflineAudioContext, res = []; let k = 0; const shot = (w, far) => far === undefined ? { name: 'shot', weapon: w, every: w ? 1.5 : .088 } : { name: 'foeShot', weapon: w, far };
  const cases = { anvil: [shot(1), 1], stitcher: [shot(0), 1], 'stitcher burst': [shot(0), 15], 'light pistol': [{ name: 'shot', weapon: 1, every: .2 }, 1], 'foe anvil 8 m': [shot(1, 8), 1], 'foe stitcher burst 8 m': [shot(0, 8), 6], 'blast 4 m': [{ name: 'blast', far: 4 }, 1], 'reload anvil': [{ name: 'reload', weapon: 1, time: 1 }, 1] };
  for (const vol of [.5, 1]) for (const [name, [e, times]] of Object.entries(cases)) for (const real of [false, true]) { let ctx; window.AudioContext = function () { ctx = new Off(2, 44100 * 5, 44100); Object.defineProperty(ctx, 'state', { value: 'running' }); return ctx; }; const m = await import('/items/gamepad-trainer/js/audio.js?w' + k++); m.setVolume(vol); dispatchEvent(new Event('keydown')); await m.samples().ready; m.setReal(real);
    for (let i = 0; i < times; i++) ctx.suspend(.6 + Math.round(i * .0882 * 344) / 344).then(() => { m.play(e); ctx.resume(); });
    const d = (await ctx.startRendering()).getChannelData(0); let peak = 0, loud = 0, end = 0; for (const v of d) peak = Math.max(peak, Math.abs(v)); const E = []; for (let i = 0; i + 2205 < d.length; i += 441) { let s = 0; for (let j = i; j < i + 2205; j++) s += d[j] * d[j]; E.push(Math.sqrt(s / 2205)); } loud = Math.max(...E); E.forEach((v, i) => { if (v > loud * .0178) end = i; }); const last = 60 + (times - 1) * 8.82;
    if (vol === .5 || real) res.push([vol, name, real ? 'new' : 'old', 'loud', loud.toFixed(3), 'peak', peak.toFixed(2), 'tail', ((end - last) / 100).toFixed(2) + ' s'].join(' ')); }
  return res.join('\\n'); })()`)); await c.close();
