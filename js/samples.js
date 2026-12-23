/* Sounds from files in ../sounds, made by tools/sounds.py. They are fetched and decoded once the browser
   allows sound; until then, and for a file that is missing, `hit` says false and the synthesised sound plays. */
const TAKES = { anvil: 3, stitcher: 4, 'anvil-open': 1, 'anvil-in': 1, 'anvil-shut': 1, 'stitcher-out': 1, 'stitcher-in': 1, 'stitcher-bolt': 1, blast: 2, hall: 1 };
const EDGE = .2;                               // a loop carries this much of itself on both ends
export class Samples {
  bank = {}; last = {}; missing = []; loop = null; busy = [];
  constructor(ctx, out) {
    this.ctx = ctx; this.out = out;
    this.ready = Promise.all(Object.entries(TAKES).flatMap(([name, n]) => { this.bank[name] = []; return Array.from({ length: n }, async (_, i) => {
      try { const r = await fetch(new URL(`../sounds/${name}-${i + 1}.flac`, import.meta.url)); if (!r.ok) throw new Error(r.status); this.bank[name].push(await ctx.decodeAudioData(await r.arrayBuffer())); } catch { this.missing.push(`${name}-${i + 1}`); }
    }); }));
  }
  /* never the same take twice in a row, and never quite the same pitch. low: a filter for what is far away; hold: can be broken off by `cut` */
  hit(name, { gain = 1, rate = 1, low = 0, delay = 0, vary = .03, hold = false } = {}) {
    const all = this.bank[name]; if (!all?.length) return false; const { ctx } = this;
    let i = Math.floor(Math.random() * all.length); if (all.length > 1 && i === this.last[name]) i = (i + 1) % all.length; this.last[name] = i;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = all[i]; s.playbackRate.value = rate + (Math.random() * 2 - 1) * vary; g.gain.value = gain; let end = g;
    if (low) { end = ctx.createBiquadFilter(); end.type = 'lowpass'; end.frequency.value = low; g.connect(end); } s.connect(g); end.connect(this.out); s.start(ctx.currentTime + delay);
    if (hold) { const b = { s, g }; this.busy.push(b); s.onended = () => { this.busy = this.busy.filter(q => q !== b); }; } return true;
  }
  /* what was being done has been broken off */
  cut() { const t = this.ctx.currentTime; for (const { s, g } of this.busy) { g.gain.setTargetAtTime(0, t, .012); s.stop(t + .08); } this.busy = []; }
  /* one endless sound under everything else; null is silence */
  under(name, gain = 1) {
    if (this.loop?.name === name) return; const t = this.ctx.currentTime;
    if (this.loop) { this.loop.g.gain.setTargetAtTime(0, t, .15); this.loop.s.stop(t + 1); this.loop = null; } const b = name && this.bank[name]?.[0]; if (!b) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = EDGE; s.loopEnd = b.duration - EDGE; g.gain.value = 0; g.gain.setTargetAtTime(gain, t, .5); s.connect(g).connect(this.out); s.start(t, EDGE); this.loop = { name, s, g };
  }
}
