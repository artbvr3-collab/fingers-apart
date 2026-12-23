/* Grenades: one in the hand of the player. Heal (heal.js) owns the stock and the wheel, this reads the buttons: `grenade` takes
   the last one into the hand or puts it away, holding `fire` brings the arm back, letting go throws. No cooking: the time of a
   grenade begins when it leaves the hand, so it can be held as long as one likes.
   P.nade: { i: which of the ITEMS, t: seconds in the hand, armed: the trigger was pulled, arm: seconds the arm has been going back,
   free: let go, go: seconds of the swing } ; P.toss: { i, t }: the arm after the throw. */
import { ITEMS, FRAG, SMOKE } from './heal.js';

/* seconds: until it can be thrown; the arm goes back; the swing until it leaves the hand; the gun is back after it; after putting it away */
export const DRAW = .3, BACK = .25, SWING = .07, AFTER = .35, AWAY = .2;

export class Nades {
  constructor(eng, heal) { Object.assign(this, { eng, heal, P: eng.player, thrown: 0 }); heal.hand = this; }
  take(i) {
    const { P, heal } = this; if (P.down > 0 || P.nade?.i === i) return; heal.cancel(); heal.want = -1; heal.nade = i; P.nade = { i, t: 0, armed: false, arm: 0, free: false, go: 0 }; P.reload = 0; P.load = null; this.eng.emit('draw', { item: i });
  }
  /* back into the pocket; the gun comes up again */
  away() { const { P } = this; if (!P.nade) return; P.nade = null; P.unready = Math.max(P.unready, AWAY); this.eng.emit('stow'); }
  relax() { const n = this.P.nade; if (n) Object.assign(n, { armed: false, free: false, arm: 0, go: 0 }); }

  step(h, pressed, { held }) {
    const { P, heal } = this; if (P.toss && (P.toss.t += h) > AFTER) P.toss = null; if (P.down > 0) { P.nade = P.toss = null; return; }
    if (pressed.includes('grenade')) { if (P.nade) this.away(); else { const i = heal.stock[heal.nade] ? heal.nade : [FRAG, SMOKE].find(q => heal.stock[q]) ?? heal.nade; if (heal.stock[i]) this.take(i); else this.eng.emit('healNo', { why: 'none', item: i }); return; } }
    const n = P.nade; if (!n) return;
    if (pressed.includes('swap')) { this.away(); return; } if (pressed.includes('reload')) { this.away(); P.buf.reload = AWAY; return; }
    if (P.swap) return; n.t += h; if (pressed.includes('fire')) { n.armed = true; n.free = false; }
    if (P.state === 'roll') { n.armed = n.armed && !!held.fire; n.free = false; n.arm = n.go = 0; return; }   // both arms are needed; who still holds the trigger goes on afterwards
    if (!n.armed || n.t < DRAW) return; if (!held.fire) n.free = true; n.arm += h; if (n.free && n.arm >= BACK && (n.go += h) >= SWING) this.launch(n.i);
  }
  launch(i) {
    const { P, heal } = this; heal.stock[i]--; this.thrown++; if (!heal.stock[i]) heal.nade = [FRAG, SMOKE].find(q => heal.stock[q]) ?? i;
    P.nade = null; P.toss = { i, t: 0 }; P.unready = Math.max(P.unready, AFTER); this.eng.emit('toss', { item: i });
  }
}
export const isNade = i => !!ITEMS[i]?.nade;
