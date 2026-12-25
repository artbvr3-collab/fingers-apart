/* Reads the pad once per frame: raw state for the check screen, sticks and actions for the game,
   and moves through menus. The pad touched last wins when several are connected. */
import { Buttons, stick, family } from './core/bindings.js';
import { standardPad } from './core/pads.js';
import { store } from './store.js';

const REPEAT_FIRST = .38, REPEAT = .11;
export class Input {
  constructor() { this.buttons = new Buttons(); this.index = null; this.raw = null; this.profile = null; this.held = {}; this.pressed = []; this.nav = []; this.arrows = []; this.sticks = { lx: 0, ly: 0, rx: 0, ry: 0 }; this.navHeld = {}; this.navTime = {}; this.standard = false; }
  list() { try { return [...navigator.getGamepads()].filter(p => p && p.connected !== false && (p.buttons.length > 3 || p.axes.length > 1)).map(standardPad); } catch { return []; } }
  poll(dt) {
    const pads = this.list(); this.nav = []; this.arrows = []; this.pressed = []; this.touched = false;
    const busy = pads.find(p => p.index !== this.index && p.buttons.some(b => b.pressed)); let pad = pads.find(p => p.index === this.index);
    if (!pad || (busy && !pad.buttons.some(b => b.pressed))) pad = busy || pad || pads[0];
    if (!pad) { this.raw = null; this.index = null; this.profile = null; this.buttons.held = {}; this.held = {}; this.sticks = { lx: 0, ly: 0, rx: 0, ry: 0 }; this.navHeld = {}; return; }
    if (pad.index !== this.index || !this.profile || this.id !== pad.id) { this.index = pad.index; this.id = pad.id; this.profile = store.profile(pad.id); }
    this.raw = pad; this.standard = family(pad); this.touched = pad.buttons.some(b => b.pressed);
    this.pressed = this.buttons.read(pad, this.profile.actions); this.held = this.buttons.held;
    const s = this.profile.sticks; this.sticks = { lx: stick(pad, s.lx), ly: stick(pad, s.ly), rx: stick(pad, s.rx), ry: stick(pad, s.ry) };
    const b = i => !!pad.buttons[i]?.pressed, st = this.standard, { lx, ly } = this.sticks, big = Math.abs(lx) > Math.abs(ly) ? 'x' : 'y';
    const now = { up: st && b(12) || big === 'y' && ly < -.6, down: st && b(13) || big === 'y' && ly > .6, left: st && b(14) || big === 'x' && lx < -.6, right: st && b(15) || big === 'x' && lx > .6, ok: st ? b(0) : !!this.held.jump, back: st ? b(1) : !!this.held.slide, drop: st ? b(2) : !!this.held.reload, move: st ? b(3) : !!this.held.swap, menu: !!this.held.pause, prev: st && b(4), next: st && b(5) };
    for (const [k, v] of Object.entries(now)) {
      if (v && !this.navHeld[k]) { this.nav.push(k); this.navTime[k] = REPEAT_FIRST; } else if (v && 'updownleftright'.includes(k) && (this.navTime[k] -= dt) <= 0) { this.nav.push(k); this.navTime[k] = REPEAT; }
    }
    this.navHeld = now;
    /* the same for the inventory, which is shut by the button that opened it as well; the menus know nothing of `drop` and `move` */
    this.arrows = this.nav.filter(k => k !== 'menu' && k !== 'prev' && k !== 'next'); if (this.pressed.includes('pack')) this.arrows.push('shut'); this.nav = this.nav.filter(k => k !== 'drop' && k !== 'move');
  }
  reload() { this.profile = this.id === undefined ? null : store.profile(this.id); }
  rumble(strong, ms, weak = strong * .6) { try { this.raw?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {}); } catch { /* not every pad can */ } }
}
