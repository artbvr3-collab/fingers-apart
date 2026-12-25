/* Short sounds: synthesised here, and everything physical (guns, moves, grenades, wounds, the hall of the factory) also from
   files (samples.js), which the setting “New sounds” turns on. Browsers allow sound only after a click, a key or
   (Chrome) a button of the pad: the context is made at once, so everything is loaded, and every press tries to start it. In an installed
   page, or where the player has allowed it, it starts by itself. */
import { Samples } from './samples.js';
import { Ears } from './ears.js';
import { Music } from './music.js';
import { leave } from './core/flare.js';
import { SMOKE } from './core/heal.js';
import { GUNS, ANVIL, TORO, FERRO } from './core/combat.js';
import { PUMP } from './core/recoil.js';
import { carry } from './steps.js';
let ctx = null, out = null, loud = null, noise = null, volume = .5, files = null, ears = null, way = null, real = null, place = null;   // way: where a synthesised sound goes that has a place in the world
let tune = null, song = null, share = .5;   // tune: the way of the music, past the limiter of the sounds; share: how loud it is next to them, .5 is as it was made
export const setVolume = v => { volume = v; if (out) { out.gain.value = v * v; loud.gain.value = v * v * BOOST; tune.gain.value = v * v * share * share * 4; } };
export const setMusic = v => { share = v; setVolume(volume); };
/* told every frame which piece fits now (core/mood.js) */
export const score = (name, still) => { if (audible()) song.want(share ? name : null, still); };
export const music = () => song;   // for the tests
/* shots and blasts from files have a way of their own: louder than everything else, and the limiter lets the first milliseconds through, which make a shot feel loud */
const BOOST = 1.7;
/* the last thing on the way: up to .7 nothing changes, louder is bent softly under 1 instead of crackling */
const ROOF = Float32Array.from({ length: 4097 }, (_, i) => { const x = (i / 2048 - 1) * 4, a = Math.abs(x); return a < .7 ? x : Math.sign(x) * (.7 + .29 * Math.tanh((a - .7) / .29)); });
export function wake() {
  if (ctx) { if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {}); return; }
  try { ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
  const roof = ctx.createGain(), soft = ctx.createWaveShaper(); roof.gain.value = .25; soft.curve = ROOF; roof.connect(soft).connect(ctx.destination);
  out = ctx.createGain(); const press = ctx.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 5; press.attack.value = .002; press.release.value = .09; out.connect(press).connect(roof);
  loud = ctx.createGain(); const top = ctx.createDynamicsCompressor(); top.threshold.value = -6; top.knee.value = 6; top.ratio.value = 8; top.attack.value = .006; top.release.value = .16; loud.connect(top).connect(roof); tune = ctx.createGain(); tune.connect(roof); song = new Music(ctx, tune); setVolume(volume); noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  ears = new Ears(ctx); files = new Samples(ctx, out, loud, ears); files.ready.then(surround);
}
for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { passive: true });
export const audible = () => ctx?.state === 'running' && volume > 0;
function tone(f0, f1, time, gain, type = 'sine', delay = 0) { const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + time); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + time); o.connect(g).connect(way || out); o.start(t); o.stop(t + time + .02); }
/* something struck: the higher a partial, the shorter it rings */
const bell = (f, time, gain, delay = 0) => { for (const [m, g, t] of [[1, 1, 1], [2.76, .4, .5], [5.4, .16, .28]]) if (f * m < 15000) tone(f * m, f * m * .996, time * t, gain * g, 'sine', delay); };
function hiss(f, q, time, gain, delay = 0, type = 'bandpass') { const t = ctx.currentTime + delay, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + time); s.connect(b).connect(g).connect(way || out); s.start(t, Math.random() * .2); s.stop(t + time); }
/* Of the hits only the one in the head is heard (the owner's choice): short, hard, high, without a tune. A body and a shield are told by the reticle
   and the sparks, a kill by the signal rocket. It comes behind the crack of the shot, much later with the Anvil: .185 s, as measured in ARC Raiders
   (notes/anvil.md), so its blow is over before the hit is told; the echo of the own shot steps back for it */
const behind = e => e.weapon && e.every > .6 ? .185 : .025, ASIDE = .4;
function struck(e) { if (e.dud) return knock(e); if (!e.hit || !e.head) return; const at = behind(e); files.hit('head', { delay: at, vary: .02, gain: 1.4 }); tone(230, 85, .07, .5, 'triangle', at); tone(3350, 3120, .06, .16, 'triangle', at); files.aside('own', at, ASIDE); }
/* the old one: a dry knock of its own right behind the shot, the same with both kinds of guns */
function knock(e) { if (e.dud) tone(180, 90, .09, .5, 'square', .03); else if (e.head) { tone(2900, 2500, .11, .5, 'triangle', .03); tone(4350, 3900, .07, .25, 'sine', .03); hiss(5200, 4, .04, .7, .03); } else if (e.hit) { tone(2100, 1500, .035, .4, 'square', .03); hiss(3400, 3, .04, .7, .03); tone(340, 120, .07, .5, 'triangle', .03); } }
/* how loud a step is: the own ones stay under those of the others, which are what one listens for */
const tread = e => (.7 + .3 * Math.min(1, e.speed / 5.3)) * (e.own ? .7 : 2.4 * carry(e.far)), TREAD = { concrete: [420, .07], tile: [1300, .035], metal: [2100, .09], wood: [300, .08], snow: [3400, .14] };
const SOUND = {
  step: e => { const g = tread(e), [f, t] = TREAD[e.on]; hiss(f, 1.2, t, .5 * g); tone(e.on === 'metal' ? 520 : 130, e.on === 'metal' ? 470 : 60, t, .16 * g, 'triangle'); },
  /* a crack, a body and a tail; a hit adds a dry knock of its own right behind it */
  arrive: e => knock(e),   // the hit of a bullet that took its time
  shot: e => { const p = e.weapon; hiss(5200, .7, .025, .8); hiss(p ? 1300 : 1900, .5, p ? .16 : .09, p ? 1.1 : .7, 0, 'lowpass'); tone(p ? 190 : 230, 42, p ? .17 : .09, p ? 1 : .6, 'triangle'); if (p && e.every > .6) { tone(95, 30, .32, .9); hiss(260, .5, .5, .35, .02, 'lowpass'); } hiss(600, .5, p ? .34 : .16, .16, .03); knock(e); },
  reload: () => { hiss(3200, 4, .05, .4); hiss(2500, 4, .06, .4, .22); }, empty: () => { hiss(4200, 6, .03, .7); tone(900, 700, .03, .15, 'square'); }, loaded: () => hiss(3800, 5, .05, .5), swap: () => { hiss(1800, 3, .08, .35); hiss(3000, 5, .04, .35, .16); },
  jump: () => hiss(700, 1, .12, .25), land: () => hiss(260, 1, .1, .5), climb: e => { hiss(600, .8, .16, .35); if (e.tall) hiss(420, .8, .3, .35, e.time * .45); }, vault: () => { hiss(600, .8, .16, .35); hiss(380, 1, .14, .3, .12); }, roll: () => { hiss(420, .8, .32, .5); tone(120, 60, .12, .3, 'triangle', .1); }, slide: () => hiss(900, .7, .5, .4), crouch: () => hiss(500, 1, .12, .22), stand: () => hiss(650, 1, .13, .16), shoulder: () => hiss(1500, 2, .07, .22),
  light: e => { hiss(4600, 6, .018, .6); tone(e.on ? 2300 : 1700, 1400, .022, .16, 'square'); },   // the switch of the flashlight
  call: () => { tone(660, 660, .09, .3, 'triangle'); tone(990, 990, .13, .3, 'triangle', .08); }, verdict: e => e.kind === 'ok' ? (tone(880, 880, .08, .22), tone(1320, 1320, .16, .22, 'sine', .07)) : tone(220, 150, .22, .3, 'triangle'),
  warn: e => tone(e.kind === 'low' ? 300 : e.kind === 'high' ? 900 : e.kind === 'bomb' ? 420 : 520, e.kind === 'low' ? 420 : e.kind === 'high' ? 620 : e.kind === 'bomb' ? 210 : 700, .3, .16, 'sawtooth'), wave: () => { tone(120, 45, .5, .5); hiss(400, .6, .5, .3); }, enemyShot: () => tone(700, 240, .1, .14, 'square'),
  foeShot: e => { const g = Math.max(.25, 1 - e.far / 16), big = e.weapon ? 1.5 : 1; hiss(1500 / big, .6, .11 * big, .75 * g, 0, 'lowpass'); hiss(4200, 1, .03, .5 * g); tone(260 / big, 70 / big, .09 * big * big, .35 * g * big, 'triangle'); }, foeReload: e => { const g = Math.max(.2, 1 - e.far / 16); hiss(3000, 4, .05, .4 * g); hiss(2300, 4, .06, .4 * g, .22); },
  crack: e => { const f = e.own ? .6 : 1; for (const [k, t] of [[2600, 0], [3500, .03], [1900, .07]]) tone(k * f, k * f * .7, .16, .28, 'triangle', t); hiss(6000 * f, 2, .2, .6); }, open: () => { hiss(700, .8, .4, .4, 0, 'lowpass'); tone(520, 780, .16, .2, 'triangle', .05); },
  reach: () => { tone(587, 587, .07, .2, 'triangle'); tone(880, 880, .12, .2, 'triangle', .06); },   // a circle of the circuit
  wheel: () => hiss(2400, 3, .06, .25), wheelPick: () => tone(980, 900, .035, .16, 'triangle'), draw: () => { hiss(1500, 2, .09, .3); tone(1700, 1500, .03, .12, 'square', .1); }, stow: () => hiss(1200, 2, .1, .25), toss: () => { hiss(900, .8, .2, .5); tone(2600, 2100, .05, .16, 'triangle'); },
  clink: e => { const g = Math.max(.12, 1 - e.far / 24) * Math.min(1, .3 + e.v / 8); tone(e.item === 4 ? 1500 : 2100, e.item === 4 ? 1100 : 1700, .07, .3 * g, 'triangle'); tone(3300, 2900, .04, .16 * g); hiss(2600, 3, .03, .5 * g); },
  /* a crack, a blow that is felt more than heard, a roar that rolls away and splinters coming down */
  blast: e => { const g = Math.max(.3, 1.15 - e.far / 26); hiss(4200, .4, .05, 1.2 * g); tone(130, 24, .75, 1.5 * g); tone(74, 20, 1.1, 1 * g, 'triangle', .015); hiss(520, .4, .45, 1.6 * g, .005, 'lowpass'); hiss(190, .5, .5, 1.3 * g, .12, 'lowpass'); for (const [t, q] of [[.28, 3100], [.36, 4300], [.45, 2600], [.58, 3700]]) hiss(q, 5, .05, .22 * g, t); },
  hiss: e => { const g = Math.max(.15, 1 - e.far / 22); tone(420, 160, .1, .35 * g, 'triangle'); for (let i = 0; i < 5; i++) hiss(2400 - i * 220, .6, .48, .42 * g * (1 - i * .16), i * .3); },
  /* the baton: a whoosh; the click with which it opens before the first blow; a slap with a crackle of current */
  swing: e => { hiss(700, .9, .16, .5, .05); if (!e.n) { hiss(3600, 5, .03, .5); hiss(4200, 6, .025, .4, .04); } }, zap: () => { tone(170, 60, .1, .8, 'triangle'); hiss(500, .7, .08, .8, 0, 'lowpass'); for (let i = 0; i < 6; i++) { hiss(5200 - i * 260, 2, .02, .7, i * .032); tone(118, 112, .024, .3, 'square', i * .032); } },
  /* the snap hook: a pop of compressed air with the line running out, a clank, a winch that gathers speed, the click with which it lets go */
  hookDraw: () => { hiss(1500, 2, .09, .3); tone(1300, 1100, .03, .14, 'square', .1); }, hook: () => { hiss(2600, .6, .06, 1); tone(300, 90, .08, .6, 'triangle'); hiss(5200, 3, .32, .3, .04); }, hookOn: e => { const g = 1 / (1 + (e.far / 14) ** 1.5); bell(620, .22, .5 * g); hiss(3400, 2, .04, .8 * g); },
  hookPull: () => { tone(150, 520, 1.1, .16, 'sawtooth'); hiss(2100, 2, .48, .2); hiss(2700, 2, .48, .2, .45); }, hookOff: () => { hiss(4200, 5, .03, .6); tone(900, 1500, .12, .12, 'triangle', .02); }, mateHook: e => hiss(2600, .6, .06, 1 / (1 + (e.far / 12) ** 1.5)), hookNo: () => tone(230, 190, .1, .22, 'square'),
  bare: () => { hiss(1200, 2, .1, .3); hiss(2600, 5, .03, .3, .12); }, unstow: () => { hiss(1700, 3, .08, .35, .08); hiss(3000, 5, .04, .35, .2); },
  healStart: () => { hiss(1300, 1.5, .16, .45); hiss(2300, 2, .1, .3, .16); }, healStop: () => tone(360, 200, .16, .22, 'triangle'), healed: () => { tone(523, 523, .12, .22, 'triangle'); tone(784, 784, .22, .24, 'triangle', .09); }, healNo: () => tone(230, 190, .1, .22, 'square'), loadNo: () => tone(230, 190, .1, .22, 'square'), packFull: () => tone(230, 190, .1, .22, 'square'),
  /* the backpack: a latch and a lid that falls back; cloth; something put down */
  chest: e => { if (e.first) { hiss(900, 3, .05, .5); tone(210, 120, .22, .3, 'triangle', .03); hiss(1600, 2, .2, .22, .05); } if (e.got.length) { tone(520, 520, .07, .22, 'triangle', .16); tone(780, 780, .12, .22, 'triangle', .22); } }, bag: e => hiss(e.open ? 1500 : 1100, 2, .09, .3), bagMove: () => { hiss(1300, 2, .05, .25); tone(260, 200, .06, .2, 'triangle'); }, dropped: () => { hiss(700, 2, .07, .4); tone(180, 110, .09, .3, 'triangle'); },
  pickup: () => { tone(660, 660, .07, .22, 'triangle'); tone(990, 990, .12, .22, 'triangle', .06); },
  hurt: e => { const g = e.head === undefined ? 1 : Math.min(1, .35 + e.n / 25); tone(150, 38, .26 * g, g, 'triangle'); hiss(420, .7, .16 * g, .9 * g, 0, 'lowpass'); hiss(2600, 2, .05, .4 * g); if (e.head) tone(1250, 1100, .2, .45, 'triangle'); }, whiz: () => { hiss(3000, 5, .09, .5); hiss(1500, 4, .12, .4, .05); }, lob: () => tone(900, 260, .5, .12), boom: e => { const g = Math.max(.25, 1.1 - e.far / 16); tone(110, 28, .5, g, 'triangle'); hiss(700, .4, .4, g, 0, 'lowpass'); hiss(2400, .6, .06, g * .6); }, lost: () => tone(300, 190, .14, .2), down: () => tone(300, 50, .8, .4, 'triangle'), kill: e => { hiss(1100, .4, e.small ? .14 : .34, .9, .02, 'lowpass'); if (!e.small) tone(130, 36, .34, .9, 'triangle', .02); tone(620, 620, .07, .26, 'triangle', .05); tone(1240, 1240, .16, .26, 'triangle', .11); }, dodge: () => tone(700, 1000, .09, .14), end: () => [523, 659, 784].forEach((f, i) => tone(f, f, .3, .2, 'triangle', i * .12)),
};
/* The same events from files; a gun and a frag get a short synthesised crack on top, the files are a little soft there. false: there is none, take the synthesised one. The reload comes in three parts: the last one belongs to
   `loaded`, so the gun snaps shut in the very moment it can fire again */
const NAMES = [['stitcher-out', 'stitcher-in', 'stitcher-bolt'], ['anvil-open', 'anvil-in', 'anvil-shut'], [null, 'toro-in', 'toro-pump'], ['ferro-open', 'ferro-in', 'ferro-shut']], SHOTS = ['stitcher', 'anvil', 'toro', 'ferro'], INSERT = .52, COCK = .87, PUSH = .12;   // PUSH: seconds a shell clicks before it counts
/* a revolver is loaded round by round (`rounds` in combat.js): seconds to the cases falling out, to the first round, from one to the next, and what is left after the last */
const ROUNDS = { out: .72, first: 1.43, each: .7, rest: .7 };
const REAL = {
  /* the boots of the others are a little heavier; far away a step is duller */
  step: e => files.hit('step-' + e.on, { at: e.at, gain: tread(e), rate: e.own ? 1.03 : .95, vary: .05, low: e.own ? 0 : 16000 / (1 + e.far / 12) }),
  /* the quick pistol of the other modes is the same gun with a lighter round */
  arrive: e => { struck(e); return true; },
  shot: e => { if (!files.hit(SHOTS[e.weapon], e.weapon && e.every < .6 ? { rate: 1.3, gain: .55, line: 'own' } : { line: 'own' })) return false; if (e.weapon) hiss(5200, .7, e.every < .6 ? .025 : .012, .5); if (e.weapon === ANVIL && e.every > .6 && !e.last) files.hit('empty', { gain: .3, delay: COCK, hold: true }); if (e.weapon === TORO && !e.last) files.hit('toro-pump', { delay: PUMP.from, hold: true }); struck(e); return true; },
  /* a shot fills a hall: from the other end of a room it is hardly quieter, only duller; it gets quiet beyond that */
  foeShot: e => files.hit(SHOTS[e.weapon], { at: e.at, line: 'foe' + e.weapon, gain: .85 / (1 + (e.far / 22) ** 1.5), low: 16000 / (1 + e.far / 14) }),
  reload: e => { const n = NAMES[e.weapon]; files.cut(); if (e.weapon === TORO) { const { first, each, shut } = GUNS[TORO].rounds; for (let t = first - PUSH; t < e.time - shut; t += each) if (!files.hit(n[1], { delay: t, hold: true })) return false; if (e.time > GUNS[TORO].reload - .05) files.hit(n[2], { delay: e.time - shut, hold: true }); return true; }
    if (e.weapon === FERRO) return files.hit(n[0], { delay: .1, hold: true }) && files.hit(n[1], { delay: e.time * .7, hold: true });
    if (e.weapon && e.time > 2) { if (!files.hit(n[0], { delay: .08, hold: true })) return false; files.hit(n[0], { delay: ROUNDS.out, rate: .8, hold: true }); for (let t = ROUNDS.first; t < e.time - ROUNDS.rest + .05; t += ROUNDS.each) files.hit(n[1], { delay: t, hold: true }); return true; }
    return files.hit(n[0], { hold: true }) && files.hit(n[1], { delay: e.time * INSERT, hold: true }); },
  /* the pump is racked only if the shotgun was empty, and that begins before it can shoot */
  loaded: e => { files.cut(); return e.weapon === TORO ? true : files.hit(NAMES[e.weapon][2]); },
  blast: e => { const g = Math.max(.3, 1.15 - e.far / 26); if (!files.hit('blast', { gain: g, low: 18000 / (1 + e.far / 12), vary: .06 })) return false; hiss(4200, .4, .05, 1.2 * g); return true; },
  /* a ball pops. A person is told by the signal rocket (core/flare.js): it pops, climbs and burns, where he was */
  kill: e => { if (e.small) { hiss(1500, .6, .07, .7, .03, 'lowpass'); tone(430, 130, .06, .4, 'triangle', .03); return true; }
    const at = e.at && { ...e.at, y: (e.at.y || 0) + 2.5 }, far = e.at ? ears.far(e.at) : 0, delay = leave(e); if (!files.hit('flare', { delay, at, gain: 2 / (1 + (far / 30) ** 1.5) })) return false; files.hit('burn', { delay: delay + .25, at, gain: 1 / (1 + (far / 14) ** 1.5) }); return true; },
  jump: () => files.hit('jump'), land: () => files.hit('land'), roll: () => files.hit('roll'), vault: () => files.hit('cloth', { rate: .85, gain: 1.2 }), climb: e => { if (!files.hit('cloth', { rate: .9, gain: 1.1 })) return false; if (e.tall) files.hit('cloth', { rate: .75, gain: 1.2, delay: e.time * .45 }); return true; }, slide: () => files.hit('slide'),
  crouch: () => files.hit('cloth', { rate: .92 }), stand: () => files.hit('cloth', { rate: 1.08, gain: .8 }), shoulder: () => files.hit('cloth', { rate: 1.35, gain: .6 }),
  empty: () => files.hit('empty'), swap: () => files.hit('swap'), draw: () => files.hit('draw'), stow: () => files.hit('stow'), swing: e => { if (!files.hit('swing', { delay: .05, rate: e.n % 2 ? 1.08 : 1 })) return false; if (!e.n) files.hit('baton'); return true; }, zap: () => files.hit('zap', { vary: .05 }),
  bare: () => files.hit('stow', { rate: .85 }), unstow: () => files.hit('swap', { delay: .06 }), toss: () => files.hit('toss', { rate: .8 }), healStart: () => files.hit('heal', { hold: true }),
  hookDraw: () => files.hit('draw', { rate: .85 }), hook: () => files.hit('hook'), hookOn: e => files.hit('hook-on', { at: e.at, gain: 1.5 / (1 + (e.far / 16) ** 1.5), low: 16000 / (1 + e.far / 18) }), hookPull: () => files.hit('hook-pull', { hold: true }), hookOff: () => { files.cut(); return files.hit('hook-off'); },
  mateHook: e => files.hit('hook', { at: e.at, gain: 1 / (1 + (e.far / 12) ** 1.5), low: 15000 / (1 + e.far / 12) }),
  foeReload: e => files.hit('foe-reload', { at: e.at, gain: 1 / (1 + (e.far / 12) ** 1.5), low: 14000 / (1 + e.far / 12) }),
  /* a can of smoke is lighter and duller than a frag */
  clink: e => files.hit('clink', { rate: e.item === SMOKE ? .78 : 1, gain: Math.min(1, .25 + e.v / 9) / (1 + (e.far / 12) ** 1.5), low: 15000 / (1 + e.far / 14) }),
  /* the file is the pop and the first second, the rest of the cloud is hissed */
  hiss: e => { const g = Math.max(.15, 1 - e.far / 22); if (!files.hit('smoke', { gain: 1.6 * g, low: 15000 / (1 + e.far / 14) })) return false; for (let i = 2; i < 6; i++) hiss(2000 - i * 180, .6, .48, .4 * g * (1 - i * .15), i * .3); return true; },
  hurt: e => { const g = e.head === undefined ? 1 : Math.min(1, .45 + e.n / 25); if (!files.hit('hurt', { gain: g })) return false; tone(150, 38, .22 * g, .5 * g, 'triangle'); if (e.head) tone(1250, 1100, .2, .45, 'triangle'); return true; },
  /* the own shield breaks lower than that of an enemy */
  crack: e => files.hit('crack', { rate: e.own ? .72 : 1.05, gain: e.own ? 1.2 : 1 }), whiz: e => files.hit('whiz', { at: e.at }),
  open: () => { if (!files.hit('gate')) return false; tone(520, 780, .16, .2, 'triangle', .05); return true; },
  boom: e => files.hit('blast', { rate: 1.25, gain: .6 * Math.max(.25, 1.1 - e.far / 16), low: 16000 / (1 + e.far / 12) }),
};
/* the contests for two (modes/bout.js). at: where the lift or the drill is; what decides a duel sounds the same for both, only the few notes after it are one's own */
const from = (sound, at, loud = 1, reach = 24, rate = 1, delay = 0) => REAL.noise({ sound, at, loud, reach, rate, delay }), own = won => won === null ? tone(440, 440, .2, .2, 'triangle', .1) : won ? (tone(587, 587, .1, .2, 'triangle', .1), tone(880, 880, .22, .2, 'triangle', .2)) : (tone(392, 392, .1, .2, 'triangle', .1), tone(262, 250, .26, .22, 'triangle', .2));
Object.assign(REAL, {
  lift: e => { if (!from('lift-cage', e.at, e.here ? 1 : .8)) return false; if (e.here) from('lift-bell', e.at, 1.3, 34, 1, .15); return true; }, trophy: e => files.hit('trophy', { rate: 1 + .06 * Math.min(5, e.n) }), banked: e => { if (!from('gavel', e.at, 1.3, 30, 1, .1)) return false; own(e.own); return true; },
  drill: e => from('drill-set', e.at, 1.3, 30), duel: e => { own(e.won); if (e.why === 'open') from('pod-open', e.at, 1.4, 34); else if (e.why === 'stop') from('drill-stop', e.at, 1.3, 30); if (e.kind === 'front' && e.won !== null) files.hit('horn', { rate: e.won ? .92 : .74, gain: .9, delay: .35 }); return true; },
});
Object.assign(SOUND, {
  lift: e => { if (e.here) tone(1347, 1340, .7, .25, 'sine'); }, trophy: () => tone(980, 1180, .12, .2, 'triangle'), banked: e => { tone(200, 90, .08, .5, 'triangle'); own(e.own); }, drill: () => tone(90, 300, .6, .25, 'sawtooth'), duel: e => own(e.won),
  tick: e => { tone(1250, 1050, .03, .16, 'triangle'); if (e.n === 1) tone(1250, 1050, .03, .16, 'triangle', .5); }, duelGo: () => { tone(660, 660, .07, .24, 'triangle'); tone(990, 990, .16, .26, 'triangle', .07); },
});
/* machines: { sound: a file, at, loud, reach: metres where it has half of its loudness, rate, delay }. Without files a thump does */
REAL.noise = e => { const far = e.at ? ears.far(e.at) : 0, reach = e.reach || 18; return files.hit(e.sound, { at: e.at && { x: e.at.x, y: (e.at.y || 0) + 1.2, z: e.at.z }, gain: (e.loud || 1) / (1 + (far / reach) ** 1.5), low: 17000 / (1 + far / (reach * 1.4)), rate: e.rate || 1, delay: e.delay || 0, vary: .03 }); };
SOUND.noise = e => { const g = (e.loud || 1) * .5 / (1 + ((e.at ? ears.far(e.at) : 0) / (e.reach || 18)) ** 1.5); hiss(700, 1, .1, g); tone(150, 60, .2, g, 'triangle'); };
/* what machines hum just now, every frame: [{ id, name, at, gain, reach, rate }]; [] is silence */
export function hum(list) { if (!audible() || !files) return; files.hum(!real ? [] : list.map(q => { const far = ears.far(q.at), reach = q.reach || 14; return { id: q.id, name: q.name, gain: q.gain / (1 + (far / reach) ** 1.6), rate: q.rate || 1, low: 9000 / (1 + far / reach) }; }).filter(q => q.gain > .01)); }
const BREAKS = new Set(['swap', 'swing', 'healStart', 'healStop', 'draw', 'down']);   // these end a reload
const PLACED = new Set(['foeShot', 'foeReload', 'whiz', 'step', 'hookOn', 'mateHook']);   // these come from a side
export function play(e) { if (!audible()) return; if (BREAKS.has(e.name)) files.cut(); if (real && REAL[e.name]?.(e)) return; way = e.at && PLACED.has(e.name) ? ears.way(e.at, out, 2) : null; SOUND[e.name]?.(e); way = null; }
/* where the player is and which way they look, for every frame of a run */
export function listen(p, yaw) { ears?.turn({ x: p.x, y: p.y + 1.6, z: p.z, f: { x: Math.sin(yaw), z: -Math.cos(yaw) } }); }
/* the hall of the factory hums while a run is going there; `at` is the place, null in the menus */
const surround = () => files?.under(real && place === 'factory' ? 'hall' : null);
export function setPlace(at) { place = at; surround(); if (!at) { files?.cut(); files?.hum([]); } }
/* files or not; a change is heard at once, with a shot of the Anvil */
export function setReal(on) { const was = real; real = on; surround(); if (was !== null && was !== on) play({ name: 'shot', weapon: 1, every: 1.5 }); }
export const samples = () => files;   // for the tests
wake();   // at last: everything above is there
