/* Hints for the Freight Yard. Only for whoever asks, and with two only when both ask (owner): nothing here ever speaks by itself. Every step of the way has three, one after the other:
   where to look, what is wrong there, what to do. stage(log) says which step the players are at, out of the record alone (yard-log.js). */
import { on, bare } from './yard-log.js';

export const STAGES = {
  power: ['The yard is fed from one building, in the north west corner.', 'In the substation there are four levers, and only two lines can be on at a time.', 'Throw the orange lever, for the gates. The line that has been on longest goes off for it.'],
  gates: ['Two gates in the yard carry orange lamps.', 'They have no power. The orange line feeds both of them.', 'In the substation, switch the gates on. Then go to the depot, east of the yard.'],
  hook: ['Behind the depot, in the north east corner, there is a store.', 'The loader guards the way. In front it is armour, and it cannot turn while it charges.', 'Let it run into a wall and shoot the green battery at its back. Then open the chest in the store.'],
  control: ['The windows over the north side of the yard belong to whoever steers the crane.', 'No stairs lead up there from outside, and the door below is bolted from within.', 'Pull yourself up to a roof with the snap hook and walk over the roofs into the control room.'],
  crane: ['The crane has a lamp of its own. It is blue when it can move.', 'The crane has no power.', 'The control room has the same four levers. Switch the crane on there.'],
  pile: ['Look at the yard from the desk in the control room.', 'Two containers stand on the yellow one, and the crane takes only the upper one.', 'Put the red one on a free place, then the blue one on another. After the first one somebody comes: be ready.'],
  lift: ['Go back to the desk in the control room.', 'Nothing stands on the yellow container any more.', 'Take the yellow container with the crane.'],
  coming: ['The big gate in the north of the yard is open.', 'Something in there wants the container too.', 'Look for a place with a way out, near the glowing rings on the ground.'],
  plates: ['Look at the rings on the ground, and at what the crane can carry.', 'No shot goes through its plates, but the crane still has ballast to drop.', 'Bring ballast over a ring, from the desk or with the lever at the west wall. One lures it under, the other lets go. Alone, shoot the load while it hangs over it.'],
  dark: ['Only one building in the yard still has power.', 'It tore the line out of the control room. The levers in the substation still work.', 'One keeps it busy, the other switches the crane on in the substation. Then drop ballast on it once more.'],
  again: ['The crane works again.', 'One leg is broken. Its plates still hold.', 'Ballast over a ring, lure it under, let go: the same once more.'],
  open: ['Look at its sides when it turns.', 'Its plates hang open at both sides and at the back, not in front.', 'One runs before it, the other shoots at the glowing core from the side. Ballast hurts it too.'],
  free: ['It still has the container on its back.', 'The container is not locked any more.', 'Stand next to it and hold Reload.'],
  out: ['You came in from the south.', 'The big gate next to your way in is open now.', 'Go out through the main gate in the gatehouse, both of you.'],
};
export function stage(l) {
  if (l.goal === 'taken') return 'out'; if (l.goal === 'free') return 'free'; if (l.goal === 'up') return l.boss === 0 ? 'coming' : l.boss === 1 ? on(l, 'crane') ? 'plates' : 'crane' : l.boss === 2 ? l.cut || !on(l, 'crane') ? 'dark' : 'again' : 'open';
  if (l.control) return !on(l, 'crane') ? 'crane' : bare(l) && !l.move ? 'lift' : 'pile'; if (l.hook) return 'control'; if (on(l, 'gates') || l.doors.includes('bolt-depot')) return 'hook'; return l.used ? 'gates' : 'power';
}
/* who has asked, and how much has been told. The page of the host keeps it */
export class Hints {
  told = {}; asked = [false, false];
  /* side 0 or 1 asks; two: must both? Gives { id, n } when there is something to tell, else null */
  ask(side, two, log) { this.asked[side] = true; if (two && !this.asked.every(Boolean)) return null; this.asked = [false, false]; const id = stage(log), n = Math.min(2, (this.told[id] ?? -1) + 1); this.told[id] = n; return { id, n }; }
}
export const hint = (id, n) => Object.hasOwn(STAGES, id) && STAGES[id][n] || null;
