/* "Button tax": how much tracking accuracy each action costs.
   Accuracy is the share of time the reticle was on the target. It is measured apart from
   all presses (the baseline) and in a short window around every press. The tax is the
   difference in percentage points. Time when the target could not be aimed at (dead,
   behind a block) belongs to neither. */
export const PRE = 0.15, POST = 0.6;
export const SURE = 2.5;   // a loss is named only when it is this many errors large: about 1 false alarm in 20 runs of a bot with harmless buttons
export const MIN_PRESSES = 5, MIN_CLEAN = 5;   // presses of an action / seconds without presses

export class TaxMeter {
  constructor() { this.open = []; this.acts = {}; this.base = { on: 0, all: 0 }; this.recent = []; }
  /* moving: is the left stick pushed; on: is the reticle on target; valid: can it be judged at all */
  sample(t, dt, on, valid, moving) {
    this.recent.push({ t, dt, on, valid, moving });
    while (this.open.length && t > this.open[0].t + POST) this.close(this.open.shift());
    for (const w of this.open) this.add(w, this.recent.at(-1));
    // a sample is known to be clean only once PRE has passed with no press after it
    while (this.recent.length && this.recent[0].t < t - PRE) {
      const s = this.recent.shift();
      if (s.valid && !s.taken) { this.base.all += s.dt; if (s.on) this.base.on += s.dt; }
    }
  }
  press(action, t) {
    const w = { action, t, on: 0, all: 0, span: 0, before: false, dropped: 0 };
    for (const s of this.recent) this.add(w, s);
    w.before = this.recent.length > 0 && this.recent.at(-1).moving;
    this.open.push(w);
  }
  add(w, s) {
    s.taken = true; w.span += s.dt;
    if (s.valid) { w.all += s.dt; if (s.on) w.on += s.dt; }
    if (s.t > w.t && !s.moving) w.dropped += s.dt;
  }
  close(w) {
    const a = this.acts[w.action] ??= { n: 0, on: 0, all: 0, sq: 0, moved: 0, stopped: 0 };
    if (w.before) { a.moved++; if (w.dropped > .08) a.stopped++; }
    if (w.all < w.span * .5) return;   // the target was hidden for most of the window
    const share = w.on / w.all; a.n++; a.on += share; a.all++; a.sq += share * share;   // every press weighs the same
  }
  finish() {   // a window cut by the end of the run is not a fair sample, drop it
    for (const s of this.recent) if (s.valid && !s.taken) { this.base.all += s.dt; if (s.on) this.base.on += s.dt; }
    this.open = []; this.recent = [];
    return { base: { ...this.base }, acts: structuredClone(this.acts) };
  }
}

/* Rows for the results screen, the most expensive action first, those without enough data last.
   `runs` is one or several finish() results. Every run is compared with its own baseline,
   so an easy day and a hard day can be put together. A handful of presses is a noisy sample:
   `error` is the standard error in points, `sure` says that the loss stands out of it. */
export function taxTable(runs) {
  const acts = {}; let on = 0, all = 0;
  for (const { base, acts: found } of runs) {
    on += base.on; all += base.all;
    const fair = base.all >= MIN_CLEAN, level = fair ? base.on / base.all : 0;
    for (const [id, a] of Object.entries(found)) {
      const r = acts[id] ??= { id, n: 0, seen: 0, sum: 0, acc: 0, sq: 0, moved: 0, stopped: 0 };
      r.seen += a.n; r.moved += a.moved; r.stopped += a.stopped;
      if (fair && a.n) { const got = a.on / a.all; r.n += a.n; r.sum += (level - got) * a.n; r.acc += got * a.n; r.sq += Math.max(0, (a.sq ?? 0) - got * got * a.n); }
    }
  }
  const rows = Object.values(acts).filter(r => r.seen || r.moved).map(r => r.n >= MIN_PRESSES
    ? { id: r.id, n: r.n, enough: true, tax: r.sum / r.n * 100, error: Math.max(Math.sqrt(r.sq / (r.n - 1) / r.n), .5 / r.n) * 100, accuracy: r.acc / r.n * 100, moved: r.moved, stopped: r.stopped }
    : { id: r.id, n: r.seen, enough: false, tax: null, accuracy: null, moved: r.moved, stopped: r.stopped });
  for (const r of rows) r.sure = r.enough && r.tax > SURE * r.error;
  rows.sort((p, q) => q.enough - p.enough || (p.enough ? q.tax - p.tax : q.n - p.n) || p.id.localeCompare(q.id));
  return { baseline: all >= MIN_CLEAN ? on / all * 100 : null, rows };
}
