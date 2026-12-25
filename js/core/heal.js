/* The pocket: a tap of the button uses the healing item chosen last, holding it opens a wheel where the right stick points at
   one. A healing item is used at once, a grenade or the hook comes into the hand (nades.js, hook.js), and a tap never does that. Rooms own one of
   these; it reads the input, slows the player and gives the health. The older rooms have only the first four things.
   With a backpack (`pack`, pack.js) the wheel has only what lies in the quick slots, and the buttons mean nothing else. */
import { HEALTH, SHIELD } from './combat.js';
export const ITEMS = [   // their numbers never change. seconds to use, health at once or charge of the shield over some seconds, at the start of a run, at most, how often one lies around
  { name: 'Medkit', time: 3.6, hp: 75, start: 1, max: 2, often: 2 },
  { name: 'Stim', time: .6, hp: 25, start: 0, max: 2, often: 1.5 },
  { name: 'Bandage', time: 1.6, hp: 30, start: 2, max: 5, often: 5 },
  { name: 'Shield recharger', short: 'Shield', time: 2, charge: 40, over: 10, start: 3, max: 5, often: 5 },
  { name: 'Frag', nade: true, note: '80 damage', start: 1, max: 2, often: 0 },   // the site itself lays these out
  { name: 'Smoke', nade: true, note: 'hides you', start: 1, max: 2, often: 0 },
  { name: 'Snap hook', short: 'Hook', tool: true, note: 'pulls 20 m', start: 1, max: 1, often: 0 },   // never used up, it has a charge of its own
];
export const HEALS = 4, FRAG = 4, SMOKE = 5, HOOK = 6;
/* where they lie on the wheel, degrees from the top to the right; the nearest one is meant. Straight up, right, down and left are the
   same four healing things on every wheel, the grenades and the hook lie between them */
const AT = { 4: [0, 90, 180, 270], 6: [0, 100, 180, 260, 50, 310], 7: [0, 90, 180, 270, 45, 315, 135] }, apart = (a, b) => Math.abs((a - b + 540) % 360 - 180);
export const EVEN = Array.from({ length: 6 }, (_, i) => i * 60);   // the wheel of the quick slots, the first one straight up
export const nearest = (deg, n, at = AT[n]) => at.reduce((best, a, i) => apart(a, deg) < apart(at[best], deg) ? i : best, 0);
/* [middle, from, to] of every part, in degrees */
export const sectors = (n, at = AT[n]) => { const order = at.map((a, i) => [a, i]).sort((p, q) => p[0] - q[0]), out = []; order.forEach(([a, i], k) => { const p = order[(k + n - 1) % n][0], q = order[(k + 1) % n][0]; out[i] = [a, a - (a - p + 360) % 360 / 2, a + (q - a + 360) % 360 / 2]; }); return out; };
const HOLD = .2, TILT = .5, GRACE = .1, REST = .3, WAIT = .5;   // seconds until the wheel; how far the stick is tilted; stick and button let go almost together; the look waits for the stick to come back; a tap during a roll is kept

export class Heal {
  /* `n`: how many of the ITEMS there are here; `hand` is set by nades.js, `hook` by hook.js */
  constructor(P, emit, n = HEALS) { Object.assign(this, { P, emit, n, hand: null, hook: null, nade: FRAG, stock: ITEMS.slice(0, n).map(i => i.start), last: 2, hold: -1, open: false, pick: -1, away: 0, calm: 0, want: -1, wait: 0, use: null, used: 0, healed: 0, charge: 0, rate: 0 }); }
  /* the look stands still */
  get still() { return this.open || this.calm > 0; }
  get part() { return this.use ? this.use.t / ITEMS[this.use.i].time : 0; }
  /* what the wheel shows, in its order: numbers of ITEMS, null: an empty quick slot; and where */
  get parts() { return this.pack ? this.pack.quick : ITEMS.slice(0, this.n).map((_, i) => i); }
  get at() { return this.pack ? EVEN : AT[this.n]; }
  /* how many of these the buttons can reach */
  ready(i) { return !this.pack || this.pack.quick.includes(i) ? this.stock[i] : 0; }
  /* the buttons mean something that is there, if there is anything */
  settle() { if (!this.ready(this.last)) this.last = [2, 0, 1, 3].find(j => this.ready(j)) ?? this.last; if (!this.ready(this.nade)) this.nade = [FRAG, SMOKE].find(j => this.ready(j)) ?? this.nade; }
  /* as much as the shield holds that she wears */
  get most() { return this.P.plate ?? SHIELD; }
  full(i) { return ITEMS[i].charge ? this.P.shield + this.charge >= this.most : this.P.hp >= HEALTH; }
  add(i) { if (this.stock[i] >= ITEMS[i].max) return false; this.stock[i]++; this.came(i); return true; }
  /* one more of these is there: does a button now mean them? */
  came(i) { if (!ITEMS[i]) return; if (this.pack) { this.settle(); return; } if (ITEMS[i].nade) { if (!this.stock[this.nade]) this.nade = i; } else if (!this.stock[this.last] || this.stock.every((n, j) => j === i || !n)) this.last = i; }
  save() { return { stock: [...this.stock], last: this.last, nade: this.nade }; }
  restore({ stock, last, nade }) { this.stop(); this.charge = 0; this.stock = [...stock]; this.last = last; this.nade = nade ?? this.nade; }
  /* after a pause nothing is held any more, and that must not choose or throw anything */
  relax() { this.hold = -1; this.open = this.P.lock = false; this.hand?.relax(); this.hook?.relax(); }
  stop() { this.use = this.P.healing = null; this.hold = -1; this.open = this.P.lock = false; this.want = -1; this.calm = 0; }
  cancel() { if (!this.use) return; this.use = this.P.healing = null; this.emit('healStop'); }
  choose(i) {
    if (!this.stock[i]) { this.emit('healNo', { why: 'none', item: i }); return; } if (ITEMS[i].nade) { this.hand?.take(i); return; } if (ITEMS[i].tool) { this.hook?.take(); return; } if (this.ready(i)) this.last = i;
    if (this.full(i)) this.emit('healNo', { why: 'full', item: i }); else { this.want = i; this.wait = WAIT; this.hand?.away(); this.hook?.away(); }
  }
  step(h, pressed, { held, rx, ry }) {
    const { P } = this; if (P.down > 0) { this.stop(); this.charge = 0; return; }
    /* a recharger works on by itself, hits do not stop it */
    if (this.charge > 0) { const n = Math.min(this.charge, this.rate * h); this.charge -= n; P.shield = Math.min(this.most, P.shield + n); if (P.shield >= this.most) this.charge = 0; }
    /* the button */
    if (pressed.includes('heal') && !this.use) { this.hold = 0; this.pick = -1; this.away = 9; }
    if (this.hold >= 0) {
      if (held.heal) { this.hold += h; if (!this.open && this.hold > HOLD) { this.open = true; this.emit('wheel'); } }
      if (this.open) { if (Math.hypot(rx, ry) > TILT) { const i = nearest(Math.atan2(rx, -ry) * 180 / Math.PI, this.n, this.at); if (i !== this.pick) this.emit('wheelPick'); this.pick = i; this.away = 0; } else if ((this.away += h) > GRACE) this.pick = -1; }
      if (!held.heal) { const { open, pick } = this; this.hold = -1; this.open = false; if (!open) { if (this.ready(this.last)) this.choose(this.last); else this.emit('healNo', { why: 'none', item: this.last }); } else { this.calm = REST; const i = this.parts[pick]; if (i !== undefined && i !== null) this.choose(i); } }
    }
    if (this.calm > 0) this.calm = Math.hypot(rx, ry) < .2 ? 0 : this.calm - h; P.lock = this.open;
    /* the item */
    if (this.want >= 0) { if ((this.wait -= h) <= 0) this.want = -1; else if (P.state === 'run' && P.grounded && !P.swap) { this.use = { i: this.want, t: 0 }; this.want = -1; P.healing = ITEMS[this.use.i]; P.reload = 0; P.sprint = false; this.emit('healStart', { item: this.use.i }); return; } }
    if (!this.use) return; if (P.state !== 'run' || P.swap || pressed.includes('fire') || pressed.includes('melee')) { this.cancel(); return; }
    const { i } = this.use, item = ITEMS[i]; if ((this.use.t += h) < item.time) return;
    if (item.charge) { this.charge += item.charge; this.rate = item.charge / item.over; } else { const got = Math.min(HEALTH - P.hp, item.hp); P.hp += got; this.healed += got; } this.used++; this.stock[i]--; this.use = P.healing = null; if (!this.stock[i]) { const next = [2, 0, 1, 3].find(j => this.ready(j)); if (next !== undefined) this.last = next; } this.emit('healed', { item: i });
  }
}
