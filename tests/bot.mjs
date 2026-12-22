/* A player made of arithmetic: aims with the right stick through the same dead zone and curve as a person. */
import { BODY } from '../js/core/enemy.js';
import { wrap, clamp } from '../js/core/util.js';

export class Bot {
  constructor({ skill = 1, obey = true, move = true, dodge = true, shoot = true, slip = {} } = {}) { Object.assign(this, { skill, obey, move, dodge, shoot, slip }); this.t = 0; this.held = {}; this.side = 1; this.slipUntil = -1; this.plan = null; }
  input(eng, dt) {
    this.t += dt; const P = eng.player, e = eng.enemy, c = eng.cam, m = eng.mode, s = eng.s, pressed = [], press = a => { pressed.push(a); if (this.slip[a]) this.slipUntil = this.t + this.slip[a]; };
    let rx = 0, ry = 0, lx = 0, ly = 0;
    if (e && c && this.t > this.slipUntil) {
      const ex = e.p.x + e.v.x * .03 - c.x, ey = e.p.y + (BODY.from + BODY.to) / 2 - c.y, ez = e.p.z + e.v.z * .03 - c.z;
      const want = (err, sens) => { const k = clamp(err * 9 * this.skill / (sens * Math.PI / 180), -1, 1), p = Math.pow(Math.abs(k), 1 / s.curve); return p < .01 ? 0 : Math.sign(k) * (s.deadRight + p * (.97 - s.deadRight)); };
      rx = want(wrap(Math.atan2(ex, -ez) - P.yaw), s.sensX); ry = -want(Math.atan2(ey, Math.hypot(ex, ez)) - P.pitch, s.sensY);
    }
    if (this.move) { if (Math.floor(this.t / 1.7) % 2) this.side = -1; else this.side = 1; lx = this.side; const d = e ? Math.hypot(e.p.x - P.p.x, e.p.z - P.p.z) : 9; ly = d > 9 ? -.7 : .1; }
    const cmd = m.command;
    if (this.obey && cmd?.left && cmd.left < .75 && this.done !== m.judge.cmd) { this.done = m.judge.cmd; press(cmd.action); }
    if (this.dodge && m.waves) for (const w of m.waves) { const left = (Math.hypot(P.p.x - w.x, P.p.z - w.z) - w.r) / m.tune.waveSpeed; if (!w.done && left < .22 && left > 0 && w.seen !== this) { w.seen = this; press(w.kind === 'low' ? 'jump' : 'roll'); } }
    this.held.fire = this.shoot && !!m.waves && eng.on && Math.floor(this.t * 6) % 2 === 0; if (this.held.fire && !this.was) press('fire'); this.was = this.held.fire;
    return { lx, ly, rx, ry, held: { ...this.held }, pressed };
  }
}
export function play(eng, bot, fps = 60, until = 400) { let n = 0; for (; !eng.mode.over && n < until * fps; n++) { eng.frame(1 / fps, bot.input(eng, 1 / fps)); bot.watch?.(eng); } return eng.mode.result(); }
