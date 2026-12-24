/* A team that belongs to one area of a site and walks through the rooms next to it (`roam` of the plan: { from, rooms }). squad.js asks it for
   the enemies of that area; without the field nothing here is used, and nothing of it draws dice.
     Calm: after a while the team goes to another room, together. Never more than MOST in a room: when somebody lives there already, some of the
       team wait in the area it belongs to, by the way in.
     In a fight: squad.js plans for it as for every team, only that all its rooms are its ground, so it may go round through a room.
     It falls back when one of it is down or has lost the shield: into places out of sight, one after the other, waits a moment and comes
       again from another side, to where the player was last seen or heard. It knows no more than any other team. */
import { clear } from './world.js';
import { zoneAt } from './site.js';

const TICK = .25, FIRST = 3, STOP = [7, 15], WALK = 30, LAST = 2;          // seconds: between two thoughts; before it sets out for the first time; in a room; the longest way to the next one; rooms it does not go back to at once
const CALLED = 4, FAR = 34, PAUSE = [2.5, 5.5], COVER = 1.6, RUN = 14, AGAIN = 22;   // it falls back only while it knows where the player is: seconds since the last news; metres of the way; seconds: hidden, until the last one follows, the longest way, until it may fall back again
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), sees = (p, at, h = 1.5) => clear({ x: at.x, y: (at.y || 0) + 1.5, z: at.z }, { x: p.x, y: (p.y || 0) + h, z: p.z }, .05), from = (at, p) => Math.atan2(p.x - at.x, at.z - p.z);

export class Roam {
  constructor(crew, { from: id, rooms }) {
    this.crew = crew; this.zone = crew.zone(id); this.rooms = [this.zone, ...rooms.map(r => crew.zone(r))]; this.spots = this.rooms.flatMap(z => z.spots); this.zone.team = true; for (const c of this.zone.cast || []) if (c.kind === 'rat') c.kind = 'runner'; this.reset();
  }
  reset() { this.wait = FIRST; this.been = [this.zone]; this.room = this.zone; this.many = 0; this.rest = 0; this.back = null; this.count = { walk: 0, back: 0, again: 0 }; }
  has(f) { return f.zone === this.zone && !f.hunt; }
  where(p) { const id = zoneAt(this.crew.level.zones, p); return this.rooms.find(z => z.id === id); }
  between([a, b]) { return a + this.crew.rand() * (b - a); }
  /* the area somebody counts for: where he is at home, or for one of the team where he is going to */
  counts(f, id) { return this.has(f) ? (f.task?.room || (f.task?.spot || f.spot).zone) === id : f.zone.id === id || f.spot.zone === id; }
  full(id, f, most) { let n = 0; for (const o of this.crew.foes) if (o !== f && o.dead <= 0 && !o.down && this.counts(o, id)) n++; return n >= most; }
  /* what those of the team do now; false: a fight, squad.js goes on */
  step(b, men, src, k, most) {
    const { crew } = this; this.most = most; this.rest = Math.max(0, this.rest - TICK);
    if (this.back) { if (this.retreat(b, men, src)) return true; this.back = null; b.plan = null; for (const f of men) { f.mute = false; if (f.task?.do === 'go') f.task = null; } }
    if (!src?.at) { this.many = men.length; b.heard = 0; this.walk(men); return true; }
    for (const f of men) { if (f.task?.why === 'walk') f.task = null; f.spots = [...new Set([this.zone, this.where(f.p) || this.zone])].flatMap(z => z.spots); } this.wait = STOP[0];
    const lost = men.length < this.many || men.some(f => f.shield <= 0 && !f.fled); if (lost && (men.length > 1 || !this.count.back) && !this.rest && b.news < CALLED && men.length) { this.many = men.length; for (const f of men) if (f.shield <= 0) f.fled = true; if (this.leave(b, men, src)) return true; } this.many = Math.max(this.many, men.length); return false;
  }

  /* --- calm --- */
  walk(men) {
    for (const f of men) if (f.task) { if (f.task.why !== 'walk' || f.task.done || f.task.t > WALK) f.task = null; } if (!men.length || men.some(f => f.task) || (this.wait -= TICK) > 0) return; const { crew } = this; this.wait = this.between(STOP);
    const near = crew.next.get(this.room.id), way = crew.nav.field(men[0].p.x, men[0].p.z, men[0].p.y), open = p => { const c = crew.nav.cell(p.x, p.z, p.y); return c >= 0 && way[c] >= 0; }, fits = z => z === this.zone ? men.length : this.most - crew.foes.filter(o => o.dead <= 0 && !o.down && !this.has(o) && this.counts(o, z.id)).length;
    const may = this.rooms.filter(z => z !== this.room && (z === this.zone || near.has(z.id) || this.room !== this.zone && crew.next.get(this.zone.id).has(z.id)) && fits(z) > 0 && open(z.at)), fresh = may.filter(z => !this.been.includes(z)), pool = fresh.length ? fresh : may; if (!pool.length) return;
    const to = pool[Math.floor(crew.rand() * pool.length)], order = [...men].sort((p, q) => flat(p.p, to.at) - flat(q.p, to.at)), n = Math.min(fits(to), men.length), used = []; let mid = null; this.room = to; this.been = [to, ...this.been].slice(0, LAST); this.count.walk++;
    order.forEach((f, i) => {
      const z = i < n ? to : this.zone, goal = i < n ? mid || to.at : to.at, s = z.spots.filter(q => !used.includes(q) && crew.free(q, f) && open(q)).map(q => [flat(q, goal) + Math.abs(q.y - goal.y) * 2 + (i ? 0 : crew.rand() * 8), q]).sort((p, q) => p[0] - q[0])[0]?.[1]; if (!s) return;
      used.push(s); mid ||= s; f.home = f.spot = s; f.spots = z.spots; f.mute = false; f.task = { do: 'go', why: 'walk', at: s.out, spot: s, t: -i * .6, slow: true };
    });
  }
  /* after a fight nobody walks back to where he stood before */
  home(f) { const s = this.spots.filter(q => this.crew.free(q, f)).sort((p, q) => flat(p, f.p) + Math.abs(p.y - f.p.y) * 3 - flat(q, f.p) - Math.abs(q.y - f.p.y) * 3)[0]; if (s) f.home = s; f.spots = this.rooms.find(z => z.id === f.home.zone).spots; this.room = this.zone; }

  /* --- falls back and comes again --- */
  leave(b, men, src) {
    const at = { ...src.at }, last = men.length > 1 ? men.filter(f => f.shield > 0).sort((p, q) => q.see - p.see || q.hp + q.shield - p.hp - p.shield)[0] : null, x = men.reduce((n, f) => n + f.p.x, 0) / men.length, z = men.reduce((n, f) => n + f.p.z, 0) / men.length;
    this.back = { at, side: from(at, { x, z }), left: men.filter(f => f !== last), last, t: 0, state: 'go', room: null, went: 0 }; b.plan = b.search = null; return true;
  }
  /* a place the player does not see from where he was, in the same room as the others if there is one */
  hide(f, o) {
    const { crew } = this, { nav } = crew, way = nav.field(f.p.x, f.p.z, f.p.y), here = this.where(o.at); let best = null, score = Infinity;
    for (const s of this.spots) {
      const c = nav.cell(s.out.x, s.out.z, s.out.y), l = c < 0 || way[c] < 0 ? Infinity : way[c] * .4, d = flat(s, o.at); if (l > FAR || d < 7 || !crew.free(s, f)) continue; const n = l + (here?.id === s.zone ? 12 : 0) + (o.room && o.room !== s.zone ? 8 : 0) - Math.min(d, 18) * .6;
      if (n < score && !sees(s, o.at, .9) && !sees(s.out, o.at)) { score = n; best = s; }
    } return best;
  }
  /* true: still at it */
  retreat(b, men, src) {
    const { crew } = this, o = this.back; o.t += TICK; if (!men.length) return false;
    if (o.state === 'go') {
      if (o.last && o.t > COVER) { o.left.push(o.last); o.last = null; } const f = o.left.shift();   // one after the other, also because looking for a way takes time
      if (f && men.includes(f)) { const s = this.hide(f, o); if (s && crew.go(f, s, o.at, 'back')) { f.answer = null; o.room ||= s.zone; o.went++; } }
      for (const q of men) if (q.task?.why === 'back' && q.task.do === 'go' && q.task.done) { crew.hold(q, q.task.spot, 'back'); q.up = false; q.timer = 2; }
      if (o.left.length || o.last || o.t < RUN && men.some(q => q.task?.why === 'back' && q.task.do === 'go')) return true; if (!o.went) { this.rest = AGAIN / 2; return false; } this.count.back++; this.rest = AGAIN; o.state = 'wait'; o.t = 0; o.pause = this.between(PAUSE); return true;
    }
    if (men.some(q => q.see && q.eye > .4)) return false;   // found, or has found him
    if (o.state === 'wait') { if (o.t < o.pause) return true; o.state = 'come'; o.t = 0; o.left = [...men]; o.came = 0; if (src?.at) o.at = { ...src.at }; }
    const f = o.left.shift(); if (f && men.includes(f)) { const how = { side: o.side, most: 48, walk: true }, s = crew.post(f, o.at, this.spots, how) || crew.post(f, o.at, this.spots, { ...how, least: .6 }); if (s && crew.go(f, s, o.at, 'again')) { if (!o.came++) this.count.again++; } }
    for (const q of men) if (q.task?.why === 'again' && q.task.do === 'go' && q.task.done) { crew.hold(q, q.task.spot, 'again'); q.up = true; q.timer = 2; }
    return o.left.length > 0 || o.t < RUN && men.some(q => q.task?.why === 'again' && q.task.do === 'go');
  }
}
