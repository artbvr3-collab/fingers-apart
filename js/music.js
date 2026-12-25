/* The music: loops from ../sounds/music, made and cut by tools/music.py (notes/music.md). Pieces of one set have the same tempo, key and length: they run side
   by side from the same moment, only one is heard, and a change comes on a bar, so nothing has to be started or fitted. Another set waits until it is
   loaded, begins on a bar of the old one and takes its place. Only one set is kept decoded: a minute and a half of stereo is about 30 MB. */
const EDGE = .2;                               // seconds of itself a loop carries on both ends, as in samples.js
/* bar: seconds; gain: how loud a piece is, all files are equally loud; calm stays under the steps of an enemy */
export const SETS = {
  run: { bar: 2, bars: 40, gain: { calm: .2, tense: .4, fight: .9 } },
  boss: { bar: 1.6, bars: 48, gain: { boss: 1.1 } },
  menu: { bar: 4, bars: 18, gain: { menu: 1.1 } },
  duel: { bar: 2, bars: 40, gain: { duel: .8 } },   // the contests for two: between the duels, and while the drill runs
  siege: { bar: 2, bars: 40, gain: { siege: .6 } },
};
const setOf = name => Object.keys(SETS).find(k => name in SETS[k].gain) || null, SHUT = { low: 650, gain: .55 }, OPEN = 20000;   // how it sounds behind a pause
export class Music {
  now = null; next = null; name = null; still = false; missing = [];   // now: the set that plays { id, t0, parts: { name: { s, g } } }
  constructor(ctx, out) {
    this.ctx = ctx; this.bus = ctx.createGain(); this.low = ctx.createBiquadFilter(); this.low.type = 'lowpass'; this.low.frequency.value = OPEN; this.bus.connect(this.low).connect(out);
    globalThis.document?.addEventListener('visibilitychange', () => this.hush());
  }
  hush() { const t = this.ctx.currentTime; this.bus.gain.setTargetAtTime(globalThis.document?.hidden ? 0 : this.still ? SHUT.gain : 1, t, .12); this.low.frequency.setTargetAtTime(this.still ? SHUT.low : OPEN, t, .15); }
  /* the next moment on the grid of what plays, at least a little ahead; part: of a bar */
  border(part = 1) { const t = this.ctx.currentTime + .03; if (!this.now) return t; const { t0, id } = this.now, b = SETS[id].bar * part; return t0 + Math.max(0, Math.ceil((t - t0) / b)) * b; }
  /* told every frame: the piece that should be heard, null for silence; still: the game is paused */
  want(name, still = false) {
    if (still !== this.still) { this.still = still; this.hush(); }
    const id = setOf(name); if (id && id !== this.now?.id && this.next?.id !== id) this.load(id); if (!id || id === this.now?.id) this.next = null;
    if (this.next?.files) { const { files } = this.next, at = this.border(.5); this.next = null; this.end(at); this.begin(id, files, at); this.name = null; }
    if (name !== this.name && (!id || id === this.now?.id)) { this.turn(name); this.name = name; }
  }
  load(id) {
    const next = this.next = { id, files: null }, get = async name => { try { const r = await fetch(new URL(`../sounds/music/${name}.ogg`, import.meta.url)); if (!r.ok) throw new Error(r.status); return [name, await this.ctx.decodeAudioData(await r.arrayBuffer())]; } catch { this.missing.push(name); return null; } };
    Promise.all(Object.keys(SETS[id].gain).map(get)).then(all => { next.files = Object.fromEntries(all.filter(Boolean)); });
  }
  begin(id, files, at) {
    const { bar, bars } = SETS[id], parts = {}; for (const [name, b] of Object.entries(files)) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = EDGE; s.loopEnd = EDGE + bars * bar; g.gain.value = 0; s.connect(g).connect(this.bus); s.start(at, EDGE); parts[name] = { s, g }; }
    this.now = { id, t0: at, parts };
  }
  end(at) { if (!this.now) return; for (const { s, g } of Object.values(this.now.parts)) { g.gain.cancelScheduledValues(this.ctx.currentTime); g.gain.setTargetAtTime(0, at, .25); s.stop(at + 2.5); } this.now = null; }
  /* a fight breaks in on a half bar, everything else comes and goes slowly from the next bar on */
  turn(name) {
    if (!this.now) return; const { id, parts } = this.now, hard = name === 'fight' || name === 'boss', at = this.border(hard ? .5 : 1), t = this.ctx.currentTime;
    for (const [n, { g }] of Object.entries(parts)) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(n === name ? SETS[id].gain[n] : 0, at, hard ? n === name ? .02 : .1 : name === 'menu' ? .6 : 1.1); }
  }
}
