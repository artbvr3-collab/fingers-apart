/* The desk of the crane while somebody stands at it: which container, and where to. It takes the pad like the inventory (field.js: bag), the fight goes on
   around it. The picture is js/desk-panel.js. In the fight with the walking crane it chooses a pad for the ballast instead, and lets it fall.
     up, down, left, right: the next one that way, as she sees the yard from the desk: south is ahead; ok; back */
import { FREIGHT_YARD as Y } from '../core/freight.js';
import { BOXES, SLOTS, loose, free, bare, holder } from '../core/yard-log.js';

const WAY = { left: [1, 0], right: [-1, 0], up: [0, -1], down: [0, 1] }, TITLE = { a: 'the red container', b: 'the blue container' };
export class Desk {
  desk = 'crane';   // which panel shows it (js/hud.js: PANELS)
  constructor(mode) { this.mode = mode; this.box = null; this.cell = 0; }
  get log() { return this.mode.log; }
  /* what can be chosen now: { id, x, v, name, why: not possible, and the reason } */
  get list() {
    const { log, box } = this; if (log.goal === 'up') return Y.pads.map((q, i) => ({ id: i, x: q.x, v: q.v, name: `Pad ${i + 1}` })); if (log.goal !== 'held') return [];
    if (box === null) return [...BOXES.map(b => { const s = Y.slots.find(q => q.id === log.slots[b]); return { id: b, x: s.x + (s.y > 5 ? .9 : 0), v: s.v + (s.y > 5 ? 1.1 : 0), name: `Take ${TITLE[b]}`, why: log.move ? 'The crane is moving' : loose(log, b) ? '' : 'Another one stands on it' }; }), ...(bare(log) ? [{ id: 'goal', x: 0, v: 44.2, name: 'Lift the yellow container', why: log.move ? 'The crane is moving' : '' }] : [])];
    return SLOTS.filter(s => free(log, box, s)).map(s => Y.slots.find(q => q.id === s)).map(s => ({ id: s.id, x: s.x, v: s.v, name: s.name })).concat([]);
  }
  get here() { const { list } = this; return list[Math.min(this.cell, list.length - 1)] || null; }
  get title() { const { log, mode } = this; return !mode.power('crane') ? 'No power for the crane' : log.goal === 'up' ? mode.lift?.held ? 'The ballast hangs. Let it fall when it stands under it' : 'Ballast: over which pad?' : log.goal !== 'held' ? 'Nothing left to lift' : log.move ? 'The crane is moving' : this.box === null ? 'What shall the crane take?' : 'Where to?'; }
  get acts() { const { here, log, mode } = this, out = { back: this.box !== null ? 'Another one' : 'Step back' }; if (!mode.power('crane')) return out; if (log.goal === 'up' && mode.lift?.held) out.ok = 'Let it fall'; else if (here && !here.why && !log.move) out.ok = log.goal === 'up' ? 'Bring it there' : this.box !== null ? 'Put it there' : here.id === 'goal' ? 'Lift it' : 'Take it'; return out; }
  press(what) {
    const { mode, list, here } = this, { emit } = mode.eng; if (what in WAY) { if (!here) return; const [dx, dy] = WAY[what]; let best = -1, score = Infinity; list.forEach((q, i) => { const x = (q.x - here.x) * dx + (q.v - here.v) * dy, y = Math.abs((q.x - here.x) * dy) + Math.abs((q.v - here.v) * dx); if (q !== here && x > .3 && x + y * 2 < score) { score = x + y * 2; best = i; } }); if (best >= 0) { this.cell = best; emit('bagMove'); } return; }
    if (what === 'back') { if (this.box !== null) { this.cell = BOXES.indexOf(this.box); this.box = null; emit('bagMove'); } else mode.shut(); return; } if (what !== 'ok') return; if (!this.acts.ok) { emit('packFull'); return; } emit('bagMove');
    if (this.log.goal === 'up') { mode.ballast(mode.lift?.held ? { do: 'drop' } : { do: 'hang', pad: here.id }); return; } if (this.box === null) { if (here.id === 'goal') { mode.change({ do: 'lift' }); return; } this.box = here.id; this.cell = 0; return; }
    if (mode.change({ do: 'move', box: this.box, to: here.id }) !== false) { this.box = null; this.cell = 0; }
  }
  get standing() { return Object.fromEntries(SLOTS.map(s => [s, holder(this.log, s)])); }
}
