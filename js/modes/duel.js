/* Movement duel: the buoy moves and shoots back. Bursts punish standing still (from higher
   levels they also lead a steady run), a low wave has to be jumped over, a high one passes over
   a crouch, a slide or a roll, a shell falls where the player is heading.
   Dodge is the same enemy that cannot be sunk and attacks much more often. */
import { Mode } from './mode.js';
import { floor, cast, HALF_X, HALF_Z } from '../core/world.js';

export const WAVE = { low: { from: 0, to: .45 }, high: { from: 1.15, to: 1.5 } }, BLAST = 2.1;
const SHOT = 10, RING = 25, SHELL = 25, REACH = 26, CLOSE = 1.05;
/* what the buoy may do: [kind, from which level, how often] */
const DUEL = [['burst', 0, 5], ['low', .3, 2.4], ['high', 1.1, 2.4], ['bomb', 1.8, 2.4]], DODGE = [['burst', 0, 4], ['low', 0, 3], ['high', .4, 3], ['bomb', 0, 3]];

export class Duel extends Mode {
  id = 'duel'; armed = true; kinds = DUEL; hurry = 1; gain = 1;
  constructor(eng, o) { super(eng, { length: 120, ...o }); this.shots = []; this.waves = []; this.zones = []; this.attack = null; this.wait = 1; this.burst = 0; this.idle = 0; this.kills = 0; this.falls = 0; this.taken = 0; this.dodged = 0; this.streak = 0; this.best = 0; this.lastKind = ''; }
  spawn() { super.spawn(); const e = this.eng.enemy; e.hp = e.full = 100 + this.diff.level * 8; this.attack = null; this.burst = 0; }

  step(h, pressed) {
    const live = super.step(h, pressed), { eng } = this, P = eng.player, e = eng.enemy;
    this.fly(h); if (!live) return;
    this.streak += h; this.best = Math.max(this.best, this.streak);
    if (e.hp <= 0 && e.dead <= 0) { this.spawn(); this.wait = 1; return; }
    if (e.dead > 0 || P.down > 0) return;
    this.idle = P.speed < 1 ? this.idle + h : 0;
    if (this.burst > 0) { this.gap -= h; if (this.gap <= 0) { this.fire(); this.burst--; this.gap = .13; } return; }
    if (this.attack) {
      this.attack.t += h; e.charge = this.attack.t / this.tune.warn;
      if (e.charge >= 1) {
        const { kind } = this.attack; this.attack = null; e.charge = 0; this.wait = this.tune.attackEvery * this.hurry * (.75 + this.rand() * .5);
        if (kind === 'burst') { this.burst = this.tune.shots; this.gap = 0; } else if (kind === 'bomb') this.lob(); else { this.waves.push({ kind, x: e.p.x, z: e.p.z, r: .6, done: false }); eng.emit('wave', { kind }); }
      }
    } else if ((this.wait -= h * (this.idle > .8 ? 3 : 1)) <= 0 && eng.valid) {
      const kind = this.idle > .8 ? 'burst' : this.pick(); this.lastKind = kind;
      this.attack = { kind, t: 0 }; eng.emit('warn', { kind });
    }
  }
  pick() {   // by weight, and the same thing twice in a row is half as likely
    const all = this.kinds.filter(k => this.diff.level >= k[1]).map(([k, , w]) => [k, k === this.lastKind ? w / 2 : w]); let r = this.rand() * all.reduce((s, k) => s + k[1], 0);
    for (const [k, w] of all) if ((r -= w) < 0) return k; return all[0][0];
  }
  lob() {
    const P = this.eng.player, k = this.tune, X = HALF_X - .5, Z = HALF_Z - .5;
    for (let i = 0; i < k.bombs; i++) { const a = this.rand() * 6.28, far = i ? 2 + this.rand() * 2.5 : 0, time = k.bombTime + i * .16, lead = i ? .5 : .7 * this.rand(), x = P.p.x + P.v.x * time * lead + Math.cos(a) * far, z = P.p.z + P.v.z * time * lead + Math.sin(a) * far;
      this.zones.push({ x: Math.max(-X, Math.min(X, x)), z: Math.max(-Z, Math.min(Z, z)), t: 0, time }); }
    this.eng.emit('lob');
  }
  fire() {
    const { eng, tune, rand } = this, P = eng.player, e = eng.enemy.p, y = e.y + 1.3, ty = P.p.y + P.tall * .6;
    const far = Math.hypot(P.p.x - e.x, P.p.z - e.z), lead = tune.lead * (.5 + rand()) * far / tune.shotSpeed;
    const dx = P.p.x + P.v.x * lead - e.x + (rand() - .5) * .5, dy = ty - y, dz = P.p.z + P.v.z * lead - e.z + (rand() - .5) * .5, d = Math.hypot(dx, dy, dz) || 1, s = tune.shotSpeed / d;
    this.shots.push({ x: e.x, y, z: e.z, vx: dx * s, vy: dy * s, vz: dz * s, t: 0, near: false }); eng.emit('enemyShot');
  }
  fly(h) {
    const P = this.eng.player, { p } = P;
    this.shots = this.shots.filter(s => {
      const v = Math.hypot(s.vx, s.vy, s.vz), run = cast(s.x, s.y, s.z, s.vx / v, s.vy / v, s.vz / v, v * h, 0, false);
      s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h; s.t += h;
      if (run < v * h - 1e-9 || Math.abs(s.x) > HALF_X || Math.abs(s.z) > HALF_Z || s.y < floor(s.x, s.z) || s.t > 4) { this.dodged++; return false; }
      const off = Math.hypot(s.x - p.x, s.z - p.z), level = s.y > p.y - .05 && s.y < p.y + P.tall + .05;
      if (off < .42 && level && P.down <= 0) { if (!P.dodging) { this.wound(SHOT, s); return false; } this.saved(s, .25); }
      else if (off < CLOSE && !s.near && P.down <= 0 && (s.x - p.x) * s.vx + (s.z - p.z) * s.vz > 0) { s.near = true; this.diff.hit(.08); this.eng.emit('whiz'); }   // flew past
      return true;
    });
    this.waves = this.waves.filter(w => {
      w.r += this.tune.waveSpeed * h; const up = p.y - floor(p.x, p.z), band = WAVE[w.kind];
      if (!w.done && Math.hypot(p.x - w.x, p.z - w.z) < w.r) {      // the front reaches the player once
        w.done = true; if (P.down <= 0) { if (up < band.to && up + P.tall > band.from) this.wound(RING, w); else { this.dodged++; this.saved(w, .6); } }
      }
      return w.r < REACH;
    });
    this.zones = this.zones.filter(b => {
      if ((b.t += h) < b.time) return true; const d = Math.hypot(p.x - b.x, p.z - b.z), up = p.y - floor(p.x, p.z); this.eng.emit('boom', { at: { x: b.x, y: floor(b.x, b.z), z: b.z }, far: d });
      if (P.down <= 0) { if (d < BLAST && up < .8 && !P.dodging) this.wound(SHELL, b); else { this.dodged++; if (d < BLAST + 2.5) this.saved(b, .4); } }
      return false;
    });
  }
  saved(what, weight) { if (what.saved) return; what.saved = true; this.diff.hit(weight * this.gain); this.eng.emit('dodge'); }
  wound(n, from) {
    if (this.t < 0 || this.over) return; const P = this.eng.player; this.taken++; this.streak = 0; P.hp -= n; P.hurt = 0; this.diff.miss(.25); this.eng.emit('hurt', { n, from: { x: from.x, z: from.z } });
    if (P.hp <= 0) { P.hp = 100; P.down = 1.6; P.sprint = false; P.want = 0; this.falls++; this.shots = []; this.waves = []; this.zones = []; this.attack = null; this.burst = 0; this.wait = 2.2; this.eng.enemy.charge = 0; this.diff.miss(1.5); this.eng.emit('down'); }
  }
  hitEnemy(damage) {
    const e = this.eng.enemy; if (this.t < 0 || this.over || e.dead) return; e.hp -= damage;
    if (e.hp <= 0) { e.hp = 0; e.dead = .9; e.charge = 0; this.attack = null; this.burst = 0; this.kills++; this.diff.hit(2); this.eng.emit('kill', { at: { ...e.p } }); }
  }
  pulse(share) { if (share >= .6) this.diff.hit(.4); else if (share < .2) this.diff.miss(.3); }
  get score() { return `Сбито: ${this.kills}`; }
  result() { return { ...super.result(), kills: this.kills, falls: this.falls, taken: this.taken, dodged: this.dodged, best: this.best }; }
}

export class Dodge extends Duel {
  id = 'dodge'; kinds = DODGE; hurry = .5; gain = 2.2;
  constructor(eng, o) { super(eng, { length: 60, ...o }); }
  spawn() { super.spawn(); this.eng.enemy.hp = this.eng.enemy.full = Infinity; }
  hitEnemy() {}
  pulse() {}                                                                  // here only the legs decide
  get score() { return `Без попаданий: ${Math.floor(this.streak)} с`; }
}
