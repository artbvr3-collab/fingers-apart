/* Health and shield out of a pocket: a tap of the button uses the item chosen last, holding it opens a wheel where the
   right stick points at one. Rooms own one of these; it reads the input, slows the player and gives the health. */
import { HEALTH, SHIELD } from './combat.js';
export const ITEMS = [   // in the order of the wheel: up, right, down, left. seconds to use, health at once or charge of the shield over some seconds, at the start of a run, at most, how often one lies around
  { name: 'Medkit', time: 3.6, hp: 75, start: 1, max: 2, often: 2 },
  { name: 'Stim', time: .6, hp: 25, start: 0, max: 2, often: 1.5 },
  { name: 'Bandage', time: 1.6, hp: 30, start: 2, max: 5, often: 5 },
  { name: 'Shield recharger', short: 'Shield', time: 2, charge: 40, over: 10, start: 3, max: 5, often: 5 },
];
const HOLD = .2, TILT = .5, GRACE = .1, REST = .3, WAIT = .5;   // seconds until the wheel; how far the stick is tilted; stick and button let go almost together; the look waits for the stick to come back; a tap during a roll is kept

export class Heal {
  constructor(P, emit) { Object.assign(this, { P, emit, stock: ITEMS.map(i => i.start), last: 2, hold: -1, open: false, pick: -1, away: 0, calm: 0, want: -1, wait: 0, use: null, used: 0, healed: 0, charge: 0, rate: 0 }); }
  /* the look stands still */
  get still() { return this.open || this.calm > 0; }
  get part() { return this.use ? this.use.t / ITEMS[this.use.i].time : 0; }
  full(i) { return ITEMS[i].charge ? this.P.shield + this.charge >= SHIELD : this.P.hp >= HEALTH; }
  add(i) { if (this.stock[i] >= ITEMS[i].max) return false; this.stock[i]++; if (!this.stock[this.last] || this.stock.every((n, j) => j === i || !n)) this.last = i; return true; }
  save() { return { stock: [...this.stock], last: this.last }; }
  restore({ stock, last }) { this.stop(); this.charge = 0; this.stock = [...stock]; this.last = last; }
  stop() { this.use = this.P.healing = null; this.hold = -1; this.open = this.P.lock = false; this.want = -1; this.calm = 0; }
  cancel() { if (!this.use) return; this.use = this.P.healing = null; this.emit('healStop'); }
  choose(i) {
    if (!this.stock[i]) { this.emit('healNo', { why: 'none', item: i }); return; } this.last = i;
    if (this.full(i)) this.emit('healNo', { why: 'full', item: i }); else { this.want = i; this.wait = WAIT; }
  }
  step(h, pressed, { held, rx, ry }) {
    const { P } = this; if (P.down > 0) { this.stop(); this.charge = 0; return; }
    /* a recharger works on by itself, hits do not stop it */
    if (this.charge > 0) { const n = Math.min(this.charge, this.rate * h); this.charge -= n; P.shield = Math.min(SHIELD, P.shield + n); if (P.shield >= SHIELD) this.charge = 0; }
    /* the button */
    if (pressed.includes('heal') && !this.use) { this.hold = 0; this.pick = -1; this.away = 9; }
    if (this.hold >= 0) {
      if (held.heal) { this.hold += h; if (!this.open && this.hold > HOLD) { this.open = true; this.emit('wheel'); } }
      if (this.open) { if (Math.hypot(rx, ry) > TILT) { const i = (Math.round(Math.atan2(rx, -ry) / (Math.PI * 2 / ITEMS.length)) + ITEMS.length) % ITEMS.length; if (i !== this.pick) this.emit('wheelPick'); this.pick = i; this.away = 0; } else if ((this.away += h) > GRACE) this.pick = -1; }
      if (!held.heal) { const { open, pick } = this; this.hold = -1; this.open = false; if (!open) this.choose(this.last); else { this.calm = REST; if (pick >= 0) this.choose(pick); } }
    }
    if (this.calm > 0) this.calm = Math.hypot(rx, ry) < .2 ? 0 : this.calm - h; P.lock = this.open;
    /* the item */
    if (this.want >= 0) { if ((this.wait -= h) <= 0) this.want = -1; else if (P.state === 'run' && P.grounded && !P.swap) { this.use = { i: this.want, t: 0 }; this.want = -1; P.healing = ITEMS[this.use.i]; P.reload = 0; P.sprint = false; this.emit('healStart', { item: this.use.i }); return; } }
    if (!this.use) return; if (P.state !== 'run' || P.swap || pressed.includes('fire')) { this.cancel(); return; }
    const { i } = this.use, item = ITEMS[i]; if ((this.use.t += h) < item.time) return;
    if (item.charge) { this.charge += item.charge; this.rate = item.charge / item.over; } else { const got = Math.min(HEALTH - P.hp, item.hp); P.hp += got; this.healed += got; } this.used++; this.stock[i]--; this.use = P.healing = null; if (!this.stock[i]) { const next = [2, 0, 1, 3].find(j => this.stock[j]); if (next !== undefined) this.last = next; } this.emit('healed', { item: i });
  }
}
