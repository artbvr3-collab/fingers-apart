/* Short synthesised sounds. Browsers allow sound only after a click or a key, so the context
   is made at the first of them; a pad alone may leave the game silent. */
let ctx = null, out = null, noise = null, volume = .5;
export const setVolume = v => { volume = v; if (out) out.gain.value = v * v; };
function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  try { ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
  out = ctx.createGain(); out.connect(ctx.destination); setVolume(volume); noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { passive: true });
export const audible = () => ctx?.state === 'running' && volume > 0;
function tone(f0, f1, time, gain, type = 'sine', delay = 0) { const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + time); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + time); o.connect(g).connect(out); o.start(t); o.stop(t + time + .02); }
function hiss(f, q, time, gain, delay = 0) { const t = ctx.currentTime + delay, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + time); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .2); s.stop(t + time); }
const SOUND = {
  shot: e => { hiss(e.weapon ? 1500 : 2100, .8, .09, .5); tone(e.weapon ? 210 : 260, 70, .07, .35, 'triangle'); if (e.hit) tone(1500, 1250, .04, .12, 'sine', .015); },
  reload: () => { hiss(3200, 4, .05, .4); hiss(2500, 4, .06, .4, .22); }, loaded: () => hiss(3800, 5, .05, .5), swap: () => { hiss(1800, 3, .08, .35); hiss(3000, 5, .04, .35, .16); },
  jump: () => hiss(700, 1, .12, .25), land: () => hiss(260, 1, .1, .5), roll: () => hiss(420, .8, .32, .35), slide: () => hiss(900, .7, .5, .25),
  call: () => { tone(660, 660, .09, .3, 'triangle'); tone(990, 990, .13, .3, 'triangle', .08); }, verdict: e => e.kind === 'ok' ? (tone(880, 880, .08, .22), tone(1320, 1320, .16, .22, 'sine', .07)) : tone(220, 150, .22, .3, 'triangle'),
  warn: e => tone(e.kind === 'low' ? 300 : e.kind === 'high' ? 900 : 520, e.kind === 'low' ? 420 : e.kind === 'high' ? 620 : 700, .3, .16, 'sawtooth'), wave: () => { tone(120, 45, .5, .5); hiss(400, .6, .5, .3); }, enemyShot: () => tone(700, 240, .1, .14, 'square'),
  hurt: () => { tone(160, 60, .2, .5, 'triangle'); hiss(500, 1, .12, .4); }, down: () => tone(300, 50, .8, .4, 'triangle'), kill: () => { hiss(900, .6, .3, .5); tone(500, 1200, .18, .22, 'triangle'); }, dodge: () => tone(700, 1000, .09, .14), end: () => [523, 659, 784].forEach((f, i) => tone(f, f, .3, .2, 'triangle', i * .12)),
};
export function play(e) { if (audible()) SOUND[e.name]?.(e); }
