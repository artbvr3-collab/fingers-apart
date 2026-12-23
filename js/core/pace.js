/* Keeps the game at the rate of the screen, whatever it is (60, 100, 120…): a machine that misses turns of the
   screen gets a coarser picture rather than a jerky one. The turn of the screen is learned in the menus, where
   nothing is drawn. No DOM. */
const LEARN = 40, WINDOW = 60, SETTLE = 30, LEAST = .5, STEP = .85, CALM = 8, TRIES = 2;   // frames, frames, frames, share, share, seconds, times in a run
const middle = a => [...a].sort((x, y) => x - y)[a.length >> 1];

export class Pace {
  constructor() { this.turn = 1000 / 60; this.idle = []; this.kinds = {}; this.start('pool'); }
  /* a run begins or goes on; every kind of place keeps the sharpness it has found, so a new run does not begin with stutter */
  start(kind) { this.kind = kind; this.kinds[kind] ??= 1; this.skip = SETTLE; this.times = []; this.quiet = 0; this.since = Infinity; this.failed = 0; }
  get sharp() { return this.kinds[this.kind]; }
  set sharp(v) { this.kinds[this.kind] = v; }
  /* a frame of a menu, milliseconds since the one before */
  rest(ms) { this.idle.push(ms); if (this.idle.length < LEARN) return; const m = middle(this.idle); this.idle.length = 0; if (m > 3 && m < 40) this.turn = m; }
  /* a frame of a run; every WINDOW frames gives what was seen, otherwise null */
  play(ms) {
    if (this.skip > 0) { this.skip--; return null; } const t = this.times; t.push(ms); if (t.length < WINDOW) return null;
    const mid = middle(t), worst = Math.max(...t), seconds = t.reduce((a, b) => a + b, 0) / 1000; if (mid < this.turn * .8) this.turn = Math.max(3, mid);   // the window went to a faster screen
    const missed = t.filter(v => v > this.turn * 1.5).length; t.length = 0;
    /* one missed turn is an accident, four in a window are a machine that cannot keep up. Often another program has
       taken the graphics card for a moment, so the sharpness comes back, until it has failed to hold TRIES times */
    this.since += seconds;
    if (missed >= 4) { if (this.since < CALM) this.failed++; this.since = Infinity; this.quiet = 0; this.sharp = Math.max(LEAST, this.sharp * STEP); this.skip = 3; }
    else if (missed > 1 || this.sharp >= 1) this.quiet = 0;
    else if ((this.quiet += seconds) >= CALM && this.failed < TRIES) { this.sharp = Math.min(1, this.sharp / STEP); this.since = 0; this.quiet = 0; }
    return { mid, worst, missed, sharp: this.sharp };
  }
}
