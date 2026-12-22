/* Movement duel: the buoy moves and shoots back. Bursts punish standing still (from higher
   levels they also lead a steady run), a low wave has to be jumped over, a high one
   slid or rolled under. */
import { Mode } from './mode.js';
import { floor, cast, HALF_X, HALF_Z } from '../core/world.js';

export const WAVE = { low: { from: 0, to: .45 }, high: { from: 1.15, to: 1.5 } };
const SHOT = 10, RING = 25, REACH = 26;

export class Duel extends Mode {
  id = 'duel';
  constructor(eng, o) { super(eng, { length: 120, ...o }); this.shots = []; this.waves = []; this.attack = null; this.wait = 1.5; this.burst = 0; this.idle = 0; this.kills = 0; this.falls = 0; this.taken = 0; this.dodged = 0; this.clean = 0; }
  spawn() { super.spawn(); const e = this.eng.enemy; e.hp = e.full = 100 + this.diff.level * 8; this.attack = null; this.burst = 0; }

  step(h, pressed) {
    const live = super.step(h, pressed), { eng } = this, P = eng.player, e = eng.enemy;
    this.fly(h); if (!live) return;
    if (e.hp <= 0 && e.dead <= 0) { this.spawn(); this.wait = 1.2; return; }
    if (e.dead > 0 || P.down > 0) return;
    this.idle = P.speed < 1 ? this.idle + h : 0;
    if (this.burst > 0) { this.gap -= h; if (this.gap <= 0) { this.fire(); this.burst--; this.gap = .13; } return; }
    if (this.attack) {
      this.attack.t += h; e.charge = this.attack.t / this.tune.warn;
      if (e.charge >= 1) {
        const { kind } = this.attack; this.attack = null; e.charge = 0; this.wait = this.tune.attackEvery * (.75 + this.rand() * .5);
        if (kind === 'burst') { this.burst = this.tune.shots; this.gap = 0; } else { this.waves.push({ kind, x: e.p.x, z: e.p.z, r: .6, done: false }); eng.emit('wave', { kind }); }
      }
    } else if ((this.wait -= h * (this.idle > .8 ? 3 : 1)) <= 0 && eng.valid) {
      const L = this.diff.level, r = this.rand(), kind = this.idle > .8 || L < .8 || r < .5 ? 'burst' : L < 1.8 || r < .75 ? 'low' : 'high';
      this.attack = { kind, t: 0 }; eng.emit('warn', { kind });
    }
  }
  fire() {
    const { eng, tune, rand } = this, P = eng.player, e = eng.enemy.p, y = e.y + 1.3, ty = P.p.y + P.tall * .6;
    const far = Math.hypot(P.p.x - e.x, P.p.z - e.z), lead = tune.lead * (.5 + rand()) * far / tune.shotSpeed;
    const dx = P.p.x + P.v.x * lead - e.x + (rand() - .5) * .5, dy = ty - y, dz = P.p.z + P.v.z * lead - e.z + (rand() - .5) * .5, d = Math.hypot(dx, dy, dz) || 1, s = tune.shotSpeed / d;
    this.shots.push({ x: e.x, y, z: e.z, vx: dx * s, vy: dy * s, vz: dz * s, t: 0 }); eng.emit('enemyShot');
  }
  fly(h) {
    const P = this.eng.player, { p } = P;
    this.shots = this.shots.filter(s => {
      const v = Math.hypot(s.vx, s.vy, s.vz), run = cast(s.x, s.y, s.z, s.vx / v, s.vy / v, s.vz / v, v * h, 0, false);
      s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h; s.t += h;
      if (run < v * h - 1e-9 || Math.abs(s.x) > HALF_X || Math.abs(s.z) > HALF_Z || s.y < floor(s.x, s.z) || s.t > 4) { this.dodged++; return false; }
      if (!P.dodging && P.down <= 0 && Math.hypot(s.x - p.x, s.z - p.z) < .42 && s.y > p.y - .05 && s.y < p.y + P.tall + .05) { this.wound(SHOT); return false; }
      return true;
    });
    this.waves = this.waves.filter(w => {
      w.r += this.tune.waveSpeed * h; const up = p.y - floor(p.x, p.z), band = WAVE[w.kind];
      if (!w.done && Math.hypot(p.x - w.x, p.z - w.z) < w.r) {      // the front reaches the player once
        w.done = true; if (P.down <= 0) { if (up < band.to && up + P.tall > band.from) this.wound(RING); else { this.dodged++; this.diff.hit(.6); this.eng.emit('dodge'); } }
      }
      return w.r < REACH;
    });
  }
  wound(n) {
    if (this.t < 0 || this.over) return; const P = this.eng.player; this.taken++; P.hp -= n; P.hurt = 0; this.diff.miss(.25); this.eng.emit('hurt');
    if (P.hp <= 0) { P.hp = 100; P.down = 1.6; P.sprint = false; this.falls++; this.shots = []; this.waves = []; this.attack = null; this.burst = 0; this.wait = 2.5; this.eng.enemy.charge = 0; this.diff.miss(1.5); this.eng.emit('down'); }
  }
  hitEnemy(damage) {
    const e = this.eng.enemy; if (this.t < 0 || this.over || e.dead) return; e.hp -= damage;
    if (e.hp <= 0) { e.hp = 0; e.dead = .9; e.charge = 0; this.attack = null; this.burst = 0; this.kills++; this.diff.hit(2); this.eng.emit('kill', { at: { ...e.p } }); }
  }
  pulse(share) { if (share >= .6) this.diff.hit(.4); else if (share < .2) this.diff.miss(.3); }
  result() { return { ...super.result(), kills: this.kills, falls: this.falls, taken: this.taken, dodged: this.dodged }; }
}
