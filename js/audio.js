/* Short synthesised sounds. Browsers allow sound only after a click or a key, so the context
   is made at the first of them; a pad alone may leave the game silent. */
let ctx = null, out = null, noise = null, volume = .5;
export const setVolume = v => { volume = v; if (out) out.gain.value = v * v; };
function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  try { ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
  out = ctx.createGain(); const press = ctx.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 5; press.attack.value = .002; press.release.value = .09; out.connect(press).connect(ctx.destination); setVolume(volume); noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { passive: true });
export const audible = () => ctx?.state === 'running' && volume > 0;
function tone(f0, f1, time, gain, type = 'sine', delay = 0) { const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + time); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + time); o.connect(g).connect(out); o.start(t); o.stop(t + time + .02); }
function hiss(f, q, time, gain, delay = 0, type = 'bandpass') { const t = ctx.currentTime + delay, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + time); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .2); s.stop(t + time); }
const SOUND = {
  /* a crack, a body and a tail; a hit adds a dry knock of its own right behind it */
  shot: e => { const p = e.weapon; hiss(5200, .7, .025, .8); hiss(p ? 1300 : 1900, .5, p ? .16 : .09, p ? 1.1 : .7, 0, 'lowpass'); tone(p ? 190 : 230, 42, p ? .17 : .09, p ? 1 : .6, 'triangle'); hiss(600, .5, p ? .34 : .16, .16, .03); if (e.dud) tone(180, 90, .09, .5, 'square', .03); else if (e.hit) { tone(2100, 1500, .035, .4, 'square', .03); hiss(3400, 3, .04, .7, .03); tone(340, 120, .07, .5, 'triangle', .03); } },
  reload: () => { hiss(3200, 4, .05, .4); hiss(2500, 4, .06, .4, .22); }, empty: () => { hiss(4200, 6, .03, .7); tone(900, 700, .03, .15, 'square'); }, loaded: () => hiss(3800, 5, .05, .5), swap: () => { hiss(1800, 3, .08, .35); hiss(3000, 5, .04, .35, .16); },
  jump: () => hiss(700, 1, .12, .25), land: () => hiss(260, 1, .1, .5), roll: () => { hiss(420, .8, .32, .5); tone(120, 60, .12, .3, 'triangle', .1); }, slide: () => hiss(900, .7, .5, .4), crouch: () => hiss(500, 1, .12, .22), stand: () => hiss(650, 1, .13, .16), shoulder: () => hiss(1500, 2, .07, .22),
  call: () => { tone(660, 660, .09, .3, 'triangle'); tone(990, 990, .13, .3, 'triangle', .08); }, verdict: e => e.kind === 'ok' ? (tone(880, 880, .08, .22), tone(1320, 1320, .16, .22, 'sine', .07)) : tone(220, 150, .22, .3, 'triangle'),
  warn: e => tone(e.kind === 'low' ? 300 : e.kind === 'high' ? 900 : e.kind === 'bomb' ? 420 : 520, e.kind === 'low' ? 420 : e.kind === 'high' ? 620 : e.kind === 'bomb' ? 210 : 700, .3, .16, 'sawtooth'), wave: () => { tone(120, 45, .5, .5); hiss(400, .6, .5, .3); }, enemyShot: () => tone(700, 240, .1, .14, 'square'),
  foeShot: e => { const g = Math.max(.25, 1 - e.far / 16); hiss(1500, .6, .11, .75 * g, 0, 'lowpass'); hiss(4200, 1, .03, .5 * g); tone(260, 70, .09, .35 * g, 'triangle'); }, open: () => { hiss(700, .8, .4, .4, 0, 'lowpass'); tone(520, 780, .16, .2, 'triangle', .05); },
  hurt: () => { tone(150, 38, .26, 1, 'triangle'); hiss(420, .7, .16, .9, 0, 'lowpass'); hiss(2600, 2, .05, .4); }, whiz: () => { hiss(3000, 5, .09, .5); hiss(1500, 4, .12, .4, .05); }, lob: () => tone(900, 260, .5, .12), boom: e => { const g = Math.max(.25, 1.1 - e.far / 16); tone(110, 28, .5, g, 'triangle'); hiss(700, .4, .4, g, 0, 'lowpass'); hiss(2400, .6, .06, g * .6); }, lost: () => tone(300, 190, .14, .2), down: () => tone(300, 50, .8, .4, 'triangle'), kill: e => { hiss(1100, .4, e.small ? .14 : .34, .9, .02, 'lowpass'); if (!e.small) tone(130, 36, .34, .9, 'triangle', .02); tone(620, 620, .07, .26, 'triangle', .05); tone(1240, 1240, .16, .26, 'triangle', .11); }, dodge: () => tone(700, 1000, .09, .14), end: () => [523, 659, 784].forEach((f, i) => tone(f, f, .3, .2, 'triangle', i * .12)),
};
export function play(e) { if (audible()) SOUND[e.name]?.(e); }
