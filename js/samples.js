/* Sounds from files in ../sounds, made by tools/sounds.py. They are fetched and decoded once the browser
   allows sound; until then, and for a file that is missing, `hit` says false and the synthesised sound plays. */
const TAKES = { anvil: 3, stitcher: 4, 'anvil-open': 1, 'anvil-in': 1, 'anvil-shut': 1, 'stitcher-out': 1, 'stitcher-in': 1, 'stitcher-bolt': 1, toro: 3, 'toro-in': 3, 'toro-pump': 2, ferro: 3, 'ferro-open': 1, 'ferro-in': 1, 'ferro-shut': 1, blast: 2, hall: 1,
  jump: 3, land: 3, roll: 2, slide: 2, cloth: 3, empty: 2, swap: 2, 'foe-reload': 3, draw: 2, stow: 2, toss: 2, swing: 2, baton: 1, zap: 3, clink: 4, smoke: 2, heal: 2, hurt: 3, crack: 3, whiz: 3, gate: 1, head: 3, burn: 2, flare: 3, hook: 3, 'hook-on': 3, 'hook-pull': 2, 'hook-off': 2,
  'step-concrete': 5, 'step-tile': 5, 'step-metal': 5, 'step-wood': 5, 'step-snow': 5,
  alarm: 1, bolt: 1, break: 1, cough: 2, 'crane-drop': 1, 'crane-land': 1, 'crane-move': 1, crash: 1, dying: 1, engine: 1, gas: 1, hydraulic: 1, lever: 2, 'power-down': 1, 'power-up': 1, rev: 1, servo: 1, slam: 1, stomp: 3, sweep: 1,   // the machines of the freight yard
  beam: 1, grab: 1, hiss: 1, howl: 1, saw: 1,   // the works and machines of the second level for two
  'drill-run': 1, 'drill-set': 1, 'drill-stop': 1, gavel: 1, horn: 1, 'lift-bell': 1, 'lift-cage': 1, 'lift-run': 1, 'pod-open': 1, trophy: 1 };   // the contests for two
const LOUD = new Set(['anvil', 'stitcher', 'toro', 'ferro', 'blast', 'crane-drop', 'crash', 'slam', 'dying']);   // these take the way with more room for the hit
const EDGE = .2;                               // a loop carries this much of itself on both ends
export class Samples {
  bank = {}; last = {}; missing = []; loop = null; busy = []; lines = {};
  constructor(ctx, out, loud, ears) {
    this.ctx = ctx; this.out = out; this.loud = loud; this.ears = ears;
    this.ready = Promise.all(Object.entries(TAKES).flatMap(([name, n]) => { this.bank[name] = []; return Array.from({ length: n }, async (_, i) => {
      try { const r = await fetch(new URL(`../sounds/${name}-${i + 1}.flac`, import.meta.url)); if (!r.ok) throw new Error(r.status); this.bank[name].push(await ctx.decodeAudioData(await r.arrayBuffer())); } catch { this.missing.push(`${name}-${i + 1}`); }
    }); }));
  }
  /* never the same take twice in a row, and never quite the same pitch. low: a filter for what is far away; hold: can be broken off by `cut`;
     line: of one gun; every shot pushes the echo of the one before down, so a burst stays single shots and the last one rolls out in full;
     at: where in the world it comes from, left out: from everywhere */
  hit(name, { gain = 1, rate = 1, low = 0, delay = 0, vary = .03, hold = false, line = '', at = null } = {}) {
    const all = this.bank[name]; if (!all?.length) return false; const { ctx } = this;
    let i = Math.floor(Math.random() * all.length); if (all.length > 1 && i === this.last[name]) i = (i + 1) % all.length; this.last[name] = i;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = all[i]; s.playbackRate.value = rate + (Math.random() * 2 - 1) * vary; g.gain.value = gain; let end = g;
    if (low) { end = ctx.createBiquadFilter(); end.type = 'lowpass'; end.frequency.value = low; g.connect(end); } s.connect(g); const bus = LOUD.has(name) ? this.loud : this.out; end.connect(at ? this.ears.way(at, bus, delay + all[i].duration / s.playbackRate.value + .1) : bus); s.start(ctx.currentTime + delay);
    if (line) { const was = this.lines[line], t = ctx.currentTime + delay; if (was && t - was.t < 1) was.g.gain.setTargetAtTime(was.gain * .22, t, .02); this.lines[line] = { g, gain, t }; }
    if (hold) { const b = { s, g }; this.busy.push(b); s.onended = () => { this.busy = this.busy.filter(q => q !== b); }; } return true;
  }
  /* the last shot of a line goes down to `k` after so many seconds, to let something else be heard */
  aside(line, delay, k) { const was = this.lines[line]; if (was) was.g.gain.setTargetAtTime(was.gain * k, this.ctx.currentTime + delay, .008); }
  /* what was being done has been broken off */
  cut() { const t = this.ctx.currentTime; for (const { s, g } of this.busy) { g.gain.setTargetAtTime(0, t, .012); s.stop(t + .08); } this.busy = []; }
  /* endless sounds of machines, each by its own id: how loud and how fast now, told again every frame; what is not told any more fades out. list: [{ id, name, gain, rate, low }] */
  hum(list) {
    const t = this.ctx.currentTime, hums = this.hums ??= new Map(); for (const { id, name, gain, rate = 1, low = 16000 } of list) {
      const b = this.bank[name]?.[0]; if (!b) continue; let q = hums.get(id); if (!q) { const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = EDGE; s.loopEnd = b.duration - EDGE; f.type = 'lowpass'; g.gain.value = 0; s.connect(f).connect(g).connect(this.out); s.start(t, EDGE); hums.set(id, q = { s, f, g }); }
      q.g.gain.setTargetAtTime(gain, t, .12); q.s.playbackRate.setTargetAtTime(rate, t, .12); q.f.frequency.setTargetAtTime(low, t, .1);
    } for (const [id, q] of hums) if (!list.some(l => l.id === id)) { q.g.gain.setTargetAtTime(0, t, .15); q.s.stop(t + 1); hums.delete(id); }
  }
  /* one endless sound under everything else; null is silence */
  under(name, gain = 1) {
    if (this.loop?.name === name) return; const t = this.ctx.currentTime;
    if (this.loop) { this.loop.g.gain.setTargetAtTime(0, t, .15); this.loop.s.stop(t + 1); this.loop = null; } const b = name && this.bank[name]?.[0]; if (!b) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = EDGE; s.loopEnd = b.duration - EDGE; g.gain.value = 0; g.gain.setTargetAtTime(gain, t, .5); s.connect(g).connect(this.out); s.start(t, EDGE); this.loop = { name, s, g };
  }
}
