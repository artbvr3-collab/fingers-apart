/* The inventory while it is open: where the cursor is, what lies there and what the buttons do with it. As long as it is there the pad belongs to it
   alone (Field.claim), and the fight goes on around her. The picture is js/satchel.js, what is carried core/pack.js.
     ok    use it, put it on, carry the gun, load it          move   between the quick slots and the pack
     drop  put it down                                        back   shut it, or leave the choice of a quick slot */
import { STUFF, SLOTS, QUICK, PIERCE, ARMS, VEST } from '../core/pack.js';
import { ITEMS, HOOK } from '../core/heal.js';
import { GUNS } from '../core/combat.js';

/* the places as they lie on the screen: guns and shield left, the pack and under it the quick slots right. x, y, width, height */
export const CELLS = [
  ...[0, 1].map(i => ({ part: 'gun', i, x: 0, y: i * 1.5, w: 4, h: 1.5 })), { part: 'vest', i: 0, x: 0, y: 3, w: 4, h: 1 },
  ...Array.from({ length: SLOTS }, (_, i) => ({ part: 'pack', i, x: 4.5 + i % 4 * 1.5, y: Math.floor(i / 4), w: 1.5, h: 1 })), ...Array.from({ length: QUICK }, (_, i) => ({ part: 'quick', i, x: 4.5 + i, y: 3, w: 1, h: 1 })),
];
const at = (part, i) => CELLS.findIndex(c => c.part === part && c.i === i), WAY = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
/* the next place in that direction: the nearest one, and among those straight ahead the one most in line */
export function beside(from, what, allowed = () => true) {
  const a = CELLS[from], [dx, dy] = WAY[what], mid = c => [c.x + c.w / 2, c.y + c.h / 2], [ax, ay] = mid(a); let best = from, score = Infinity;
  CELLS.forEach((c, i) => {
    if (i === from || !allowed(c)) return; const ahead = dx ? dx > 0 ? c.x - a.x - a.w : a.x - c.x - c.w : dy > 0 ? c.y - a.y - a.h : a.y - c.y - c.h; if (ahead < -1e-6) return;
    const [x, y] = mid(c), off = dx ? Math.max(0, c.y - a.y - a.h + .01, a.y - c.y - c.h + .01) : Math.max(0, c.x - a.x - a.w + .01, a.x - c.x - c.w + .01), s = ahead + off * 4 + (dx ? Math.abs(y - ay) : Math.abs(x - ax)) * .1; if (s < score) { score = s; best = i; }
  });
  return best;
}

export class Bag {
  constructor(field) { Object.assign(this, { field, pack: field.pack, cell: at('pack', 0), choosing: null }); }
  get place() { return CELLS[this.cell]; }
  /* { k, n } of what lies in a place, or null */
  thing({ part, i }) {
    const { pack } = this, P = pack.P; if (part === 'gun') return { k: ARMS + P.slots[i], n: 1 }; if (part === 'vest') return { k: VEST + pack.worn, n: 1 }; return part === 'quick' ? pack.inQuick(i) : pack.stacks[i] || null;
  }
  /* what the buttons do here, in words; a button that does nothing is not named */
  get acts() {
    const { pack, field } = this, { P } = pack, { part } = this.place, q = this.thing(this.place), out = {}; if (this.choosing !== null) return { ok: 'Put it here', back: 'Cancel' }; out.back = 'Close'; if (!q) return out; const s = STUFF[q.k], hand = GUNS[P.weapon].name;
    if (part === 'gun') { if (s.gun !== P.weapon) out.ok = 'Take in hand'; return out; } if (part === 'vest') return out;
    if (s.gun !== undefined) out.ok = `Swap for the ${hand}`; else if (s.vest !== undefined) out.ok = 'Put on'; else if (q.k >= PIERCE) { if (!pack.hot[P.weapon]) out.ok = `Load the ${hand}`; } else if (q.k <= HOOK && q.n) out.ok = ITEMS[q.k].nade || ITEMS[q.k].tool ? 'Take in hand' : 'Use';
    if (part === 'quick') out.move = 'To the backpack'; else if (q.k <= HOOK && !pack.quick.includes(q.k)) out.move = 'To quick use'; if (!s.keep && q.n) out.drop = 'Put down'; return out;
  }
  /* one press: up, down, left, right, ok, move, drop, back */
  press(what) {
    const { field, pack, choosing } = this, { emit } = field.eng; if (what in WAY) { const to = beside(this.cell, what, choosing === null ? undefined : c => c.part === 'quick'); if (to !== this.cell) { this.cell = to; emit('wheelPick'); } return; }
    const { part, i } = this.place, q = this.thing(this.place);
    if (choosing !== null) { if (what === 'ok') pack.reach(choosing, i); if (what === 'ok' || what === 'back') { this.choosing = null; if (what === 'back') this.cell = this.from; emit('bagMove'); } return; }
    if (what === 'back') { field.shut(); return; } if (!this.acts[what] || !q) return; const { k, n } = q, s = STUFF[k];
    if (what === 'drop') { field.drop(q); return; }
    if (what === 'move') { if (part === 'quick') { if (pack.stow(i)) emit('bagMove'); else emit('packFull'); } else if (pack.reach(k)) emit('bagMove'); else { this.choosing = k; this.from = this.cell; this.cell = at('quick', 0); emit('wheelPick'); } return; }
    if (part === 'gun') field.hand(s.gun); else if (s.gun !== undefined) field.wield(s.gun); else if (s.vest !== undefined) { pack.change(s.vest); emit('bagMove'); }
    else if (k >= PIERCE) field.load(k); else { if (ITEMS[k].nade || ITEMS[k].tool) field.shut(); field.heal.choose(k); }
  }
}
