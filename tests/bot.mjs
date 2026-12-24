/* A player made of arithmetic: aims with the right stick through the same dead zone and curve as a person. */
import { wrap, clamp } from '../js/core/util.js';
import { UNIT } from '../js/core/settings.js';
import { clear, headroom } from '../js/core/world.js';

export class Bot {
  constructor({ skill = 1, obey = true, move = true, dodge = true, shoot = true, buttons = true, nades = false, slip = {} } = {}) { Object.assign(this, { skill, obey, move, dodge, shoot, buttons, nades, slip }); this.t = 0; this.held = {}; this.side = 1; this.slipUntil = -1; this.plan = null; }
  input(eng, dt) {
    this.t += dt; const P = eng.player, e = eng.enemy, c = eng.cam, m = eng.mode, s = eng.s, pressed = [], press = a => { if (a === 'roll') { pressed.push('slide'); this.again = this.t + .15; } else pressed.push(a);   // a roll has no button of its own: crouch twice
      if (this.slip[a]) this.slipUntil = this.t + this.slip[a]; };
    if (m.deaths > (this.fell || 0)) { this.fell = m.deaths; m.diff.level = Math.max(0, m.diff.level - 1); }   // in the buildings only the player changes the difficulty: this one turns it down after every knockdown, or a run might never end
    if (this.t >= this.again) { this.again = Infinity; pressed.push('slide'); }
    let rx = 0, ry = 0, lx = 0, ly = 0;
    if (e && c && this.t > this.slipUntil) {
      const lead = .07 * this.skill, ex = e.p.x + (e.v.x - P.v.x) * lead - c.x, high = m.id === 'rooms' && !clear(c, { x: e.p.x, y: e.p.y + (e.shape.from + e.shape.to) / 2, z: e.p.z }) ? e.shape.to + .1 : m.id === 'rooms' ? e.shape.to - .05 : (e.shape.from + e.shape.to) / 2, ey = e.p.y + high - c.y, ez = e.p.z + (e.v.z - P.v.z) * lead - c.z;
      const want = (err, sens) => { const k = clamp(err * 9 * this.skill / (sens * (1 + (s.sensAds - 1) * P.ads) * UNIT * Math.PI / 180), -1, 1), p = Math.pow(Math.abs(k), 1 / s.curve); return p < .01 ? 0 : Math.sign(k) * (s.deadRight + p * (.97 - s.deadRight)); };
      rx = want(wrap(Math.atan2(ex, -ez) - P.yaw - P.punch.x), s.sensX); ry = -want(Math.atan2(ey, Math.hypot(ex, ez)) - P.pitch - P.punch.y, s.sensY);
    }
    if (this.move) { if (Math.floor(this.t / 1.7) % 2) this.side = -1; else this.side = 1; lx = this.side; const d = e ? Math.hypot(e.p.x - P.p.x, e.p.z - P.p.z) : 9; ly = d > 9 ? -.7 : .1; }
    if (m.goal && this.move) { const dx = m.goal.x - P.p.x, dz = m.goal.z - P.p.z, d = Math.hypot(dx, dz) || 1, c = Math.cos(P.yaw), q = Math.sin(P.yaw); lx = (dx * c + dz * q) / d; ly = (-dx * q + dz * c) / d; }   // the circuit: on to the circle, whatever it looks at
    const cmd = m.command; this.low = P.want ? (this.low || 0) + dt : 0; if (this.low > .8 && !cmd && m.id !== 'rooms') { this.low = 0; press('slide'); }   // stand up again
    if (this.dodge) for (const b of m.zones || []) { const dx = P.p.x - b.x, dz = P.p.z - b.z, d = Math.hypot(dx, dz) || 1; if (d < 2.6) { const c = Math.cos(P.yaw), q = Math.sin(P.yaw); lx = (dx * c + dz * q) / d; ly = (-dx * q + dz * c) / d; break; } }
    if (this.obey && cmd?.left && cmd.left < .75 && this.done !== m.judge.cmd) { this.done = m.judge.cmd; press(cmd.action); }
    if (this.dodge && m.waves) for (const w of m.waves) { const left = (Math.hypot(P.p.x - w.x, P.p.z - w.z) - w.r) / m.tune.waveSpeed; if (!w.done && left < .22 && left > 0 && w.seen !== this) { w.seen = this; press(w.kind === 'low' ? 'jump' : 'roll'); } }
    if (m.kit && !e && this.buttons && !P.reload && !P.swap && P.ammo[P.weapon] < P.arms[P.weapon].mag * .5 && this.t > (this.free || 0)) { press('reload'); this.free = this.t + .3; }
    if (m.kit && e && !e.gone && this.buttons) {   // the right weapon, the right shoulder, a reload in time
      if (m.side) lx = ly = 0; const ready = this.t > (this.free || 0), act = a => { press(a); this.free = this.t + .3; };
      if (ready && !P.reload && !P.swap) { if (P.weapon !== e.gun) act('swap'); else if (m.side && m.side !== P.shoulder) act('shoulder'); else if (P.ammo[P.weapon] <= 1) act('reload'); }
    }
    if (m.id === 'rooms' && m.nav) ({ lx, ly, rx, ry } = this.explore(eng, dt, press, { lx, ly, rx, ry }));
    this.held.aim = (m.kit && !!e && !e.gone) || (m.id === 'rooms' && eng.valid && !P.healing); const zoomed = !P.arms[0].hip || P.ads > .85;
    this.held.fire = this.shoot && zoomed && !P.healing && (!!m.waves || m.id === 'rooms' || m.id === 'precise' || (m.kit && P.weapon === e?.gun)) && eng.on && (((m.id === 'rooms' || eng.flock) && P.arms[P.weapon].auto) || Math.floor(this.t * 6) % 2 === 0); if (this.held.fire && !this.was) press('fire'); this.was = this.held.fire;
    if (this.nades && m.nades) ({ rx, ry } = this.lob(eng, dt, press, { rx, ry })); return { lx, ly, rx, ry, held: { ...this.held }, pressed };
  }
}
/* grenades: a frag at somebody who was there a moment ago and has hidden, smoke between itself and an enemy when it is badly hurt */
const LOOKS = Array.from({ length: 16 }, (_, i) => (i * 5 - 50) * Math.PI / 180);
/* what a player reads off the arc that is shown: the look that brings it nearest to the place, and how near */
const read = (eng, a, yaw) => LOOKS.map(up => { const cam = { ...eng.cam, f: { x: Math.sin(yaw) * Math.cos(up), y: Math.sin(up), z: -Math.cos(yaw) * Math.cos(up) } }, [x, y, z] = Object.create(eng.mode.nades, { eng: { value: { cam, level: eng.level } } }).arc(a.i).end; return [Math.hypot(x - a.x, y - a.y, z - a.z), up]; }).reduce((p, q) => q[0] < p[0] ? q : p);
Bot.prototype.lob = function (eng, dt, press, s) {
  const P = eng.player, m = eng.mode, H = m.heal, e = eng.enemy; if (eng.valid) this.seen = { x: e.p.x, y: e.p.y, z: e.p.z, t: this.t }; if (P.down > 0) this.aim = null; const q = this.seen, d = q ? Math.hypot(q.x - P.p.x, q.z - P.p.z) : 0;
  if (!this.aim && q && !P.nade && !P.healing && !P.reload && this.t > (this.next || 0)) { const ago = this.t - q.t; let i = -1; if (H.stock[4] && !eng.valid && ago > .35 && ago < 2.5 && d > 6 && d < 14 && Math.abs(q.y - P.p.y) < 1) i = 4; if (H.stock[5] && P.hp < 55 && P.shield < 20 && ago < 1 && d > 5) i = 5; if (i > 0) { this.next = this.t + 5; H.nade = i; press('grenade'); const k = i === 5 ? Math.min(1, 3.7 / d) : 1; this.aim = { i, x: P.p.x + (q.x - P.p.x) * k, y: q.y, z: P.p.z + (q.z - P.p.z) * k, t: 0, up: 0 }; } }
  const a = this.aim; if (!a) return s; a.t += dt; this.held.fire = false; if (a.t > 2.5 || !P.nade && a.t > .1) { if (P.nade) press('grenade'); this.aim = null; return s; }
  const way = Math.atan2(a.x - P.p.x, P.p.z - a.z), yaw = wrap(way - P.yaw); if (P.nade && !P.nade.armed && a.t > (a.read || 0)) { a.read = a.t + .15; [a.off, a.up] = read(eng, a, way); if (a.t > .3 && a.off > 3) { press('grenade'); this.aim = null; return s; } }
  const rise = a.up - P.pitch; if (P.nade?.t > .35 && Math.abs(yaw) < .06 && Math.abs(rise) < .08 && !P.nade.armed) { press('fire'); this.held.fire = true; } this.was = false;
  const turn = v => { const c = clamp(v * 3, -1, 1); return Math.abs(c) < .02 ? 0 : Math.sign(c) * (.12 + Math.abs(c) * .8); }; return { rx: turn(yaw), ry: -turn(rise) };
};
/* rooms: looks into the hiding places one after another, then out through the exit */
Bot.prototype.explore = function (eng, dt, press, s) {
  const P = eng.player, m = eng.mode, e = eng.enemy, other = 1 - P.weapon; if (eng.valid && !P.reload && !P.swap && !P.healing && P.ammo[P.weapon] < 1 && P.ammo[other] > 0 && this.t > (this.free || 0)) { press('swap'); this.free = this.t + .3; }   // nobody reloads in front of an enemy with another loaded gun at hand
  if (!P.reload && !P.swap && (P.ammo[P.weapon] <= 1 || (!e && P.ammo[P.weapon] < P.arms[P.weapon].mag * .6)) && this.t > (this.free || 0)) { press('reload'); this.free = this.t + .3; }
  /* somebody in sight it cannot hit, and who does not come: after a while it walks on, as a person would, and farther when a minute has gone by without a shot */
  this.stare = eng.valid && m.fired === this.count ? (this.stare || 0) + dt : 0; this.dull = m.fired === this.count && m.cleared === this.rid ? (this.dull || 0) + dt : 0; this.count = m.fired; this.rid = m.cleared; if (this.stare > 6) { this.stare = 0; this.bored = this.t + 3; } if (this.dull > 60) { this.dull = 40; this.bored = this.t + 12; } const busy = eng.valid && !(this.t < this.bored);
  const H = m.heal, need = P.hp < 60 ? [2, 0, 1].find(i => H.stock[i]) : undefined, item = need ?? (P.shield + H.charge <= 35 && H.stock[3] ? 3 : undefined);
  /* hurt or without a loaded gun, and somebody sees it: out of sight first, still facing the enemy */
  const flee = busy && (P.reload || item !== undefined && P.hp + P.shield < 70) ? this.shelter(eng) : null, goal = flee || (m.level.zones ? this.roam(eng) : this.chain(eng));
  if (item !== undefined && !eng.valid && !P.healing && !P.reload && this.t > (this.sip || 0)) { H.last = item; press('heal'); this.sip = this.t + 1; }
  const q = m.nav.ahead(m.nav.field(goal.x, goal.z, goal.y), P.p.x, P.p.z, P.p.y) || goal, dx = q.x - P.p.x, dz = q.z - P.p.z, d = Math.hypot(dx, dz) || 1, c = Math.cos(P.yaw), n = Math.sin(P.yaw), run = busy && !flee ? 0 : 1; let { lx, ly, rx, ry } = s;
  const under = [0, .4, .8].some(k => headroom(P.p.x + dx / d * k, P.p.z + dz / d * k, P.p.y, .45) < 1.8); if (under !== !!P.want && this.t > (this.bow || 0)) { press('slide'); this.bow = this.t + .4; }
  if (!busy) { rx = clamp(wrap(Math.atan2(dx, -dz) - P.yaw) * 1.5, -1, 1); ry = clamp(P.pitch * 3, -1, 1); }
  return { lx: run ? (dx * c + dz * n) / d : lx * .8, ly: run ? (-dx * n + dz * c) / d : 0, rx, ry };
};
/* the nearest hiding place, or the doorway it came through, that no enemy looks into */
Bot.prototype.shelter = function (eng) {
  const P = eng.player, m = eng.mode, L = m.level, up = (p, y) => ({ x: p.x, y: (p.y || 0) + y, z: p.z }), places = L.zones ? (L.zones.find(z => z.id === m.at(P.p))?.spots || []) : [...L.rooms[m.at].spots, ...[-1.5, 1.5].map(x => ({ x: L.doors[m.at].x + x, z: L.doors[m.at].z + 1 }))], foes = eng.foes.filter(f => !f.down);
  const far = q => Math.hypot(q.x - P.p.x, q.z - P.p.z) + Math.abs((q.y || 0) - P.p.y) * 3; return places.filter(q => far(q) < 9 && !foes.some(f => clear(up(f.p, 1.5), up(q, 1.1)))).sort((a, b) => far(a) - far(b))[0] || null;
};
/* a chain of rooms: every hiding place, then the exit */
Bot.prototype.chain = function (eng) {
  const P = eng.player, m = eng.mode, { rooms, doors } = m.level, room = rooms[m.at], home = P.p.z > room.z1;
  if (this.room !== room || m.deaths !== this.died) { this.room = room; this.died = m.deaths; this.todo = room.spots.map(q => q.out); }
  if (!this.todo.length && eng.foes.some(f => !f.down) && Math.hypot(doors[m.at + 1].x - P.p.x, room.z0 + 1.2 - P.p.z) < 1.5) this.todo = room.spots.map(q => q.out);   // somebody is still here: look again
  const last = room.i > 8, goal = home || !this.todo.length ? { x: doors[last || home ? m.at : m.at + 1].x, z: last ? room.z1 - 1.5 : (home ? room.z1 - .8 : room.z0 + 1.2) } : this.todo[0]; if (!home && this.todo.length && Math.hypot(goal.x - P.p.x, goal.z - P.p.z) < 1.2) this.todo.shift();
  return goal;
};
/* a site: the hiding places of the area the pointer names, the nearest first; when the gate is open, out */
Bot.prototype.roam = function (eng) {
  const P = eng.player, m = eng.mode; if (m.final) return m.way?.to || eng.level.plan.yard; const zone = m.next; if (!zone) return P.p;
  if (this.zone !== zone || m.deaths !== this.died || !this.todo.length) { this.zone = zone; this.died = m.deaths; this.todo = zone.spots.map(q => q.out); }
  const near = q => m.walk(q); if (!this.now || !this.todo.includes(this.now)) this.now = this.todo.map(q => [near(q), q]).sort((a, b) => a[0] - b[0])[0][1]; if (Math.hypot(this.now.x - P.p.x, this.now.z - P.p.z) < 1.2 && Math.abs(this.now.y - P.p.y) < .5) { this.todo = this.todo.filter(q => q !== this.now); this.now = null; return P.p; } return this.now;
};
export function play(eng, bot, fps = 60, until = 400) { let n = 0; for (; !eng.mode.over && n < until * fps; n++) { eng.frame(1 / fps, bot.input(eng, 1 / fps)); bot.watch?.(eng); } return eng.mode.result(); }
