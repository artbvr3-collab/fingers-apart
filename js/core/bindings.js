/* What the browser reports about a pad → actions of the game.
   A binding is {k:'b', i} for a button or {k:'a', i, rest, peak} for an axis that acts
   as a button (triggers and d-pads of pads the browser does not recognise). */
import { clamp } from './util.js';

export const ACTIONS = [
  { id: 'aim', name: 'Aim', hold: true },
  { id: 'fire', name: 'Fire', hold: true },
  { id: 'jump', name: 'Jump' },
  { id: 'slide', name: 'Crouch, slide', hold: true },
  { id: 'roll', name: 'Roll' },
  { id: 'reload', name: 'Reload' },
  { id: 'swap', name: 'Swap weapon, hold to put it away', short: 'Swap weapon', hold: true },
  { id: 'melee', name: 'Shock baton' },
  { id: 'sprint', name: 'Sprint' },
  { id: 'shoulder', name: 'Swap shoulder' },
  { id: 'light', name: 'Flashlight' },
  { id: 'heal', name: 'Heal, hold for all items', hold: true },
  { id: 'grenade', name: 'Grenade' },
  { id: 'rounds', name: 'Special rounds' },
  { id: 'pack', name: 'Backpack' },
  { id: 'pause', name: 'Pause' },
];
export const ACTION_NAME = Object.fromEntries(ACTIONS.map(a => [a.id, a.short || a.name]));
export const CALL_NAME = { ...ACTION_NAME, slide: 'Crouch', shoulder: 'Other shoulder' };   // as a command

const b = i => ({ k: 'b', i });
/* the roll has no button of its own: a quick double press of crouch does it (player.js) */
export const defaults = () => ({
  sticks: { lx: { i: 0, s: 1 }, ly: { i: 1, s: 1 }, rx: { i: 2, s: 1 }, ry: { i: 3, s: 1 } },
  actions: { aim: b(6), fire: b(7), jump: b(0), slide: b(1), roll: null, reload: b(2), swap: b(3), melee: b(5), sprint: b(10), shoulder: b(11), light: b(15), heal: b(4), grenade: b(12), rounds: b(14), pack: b(8), pause: b(9) },
});

const STANDARD = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Xbox'];
const SONY = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'PS', 'Touchpad'];
/* `standard`: false when the browser does not know the pad, otherwise whose names are printed on it */
export const family = pad => pad.mapping !== 'standard' ? false : /054c|54c-|dual ?sense|dual ?shock|playstation/i.test(pad.id) ? 'sony' : 'xbox';
export const buttonName = (i, standard) => standard && (standard === 'sony' ? SONY : STANDARD)[i] || `Button ${i}`;
export const bindingName = (bind, standard) => !bind ? 'not assigned' : bind.k === 'b' ? buttonName(bind.i, standard) : `Axis ${bind.i}${bind.peak < bind.rest ? ' −' : ' +'}`;

/* what to press for an action, in words */
export const pressName = (actions, id, standard) => id === 'roll' && !actions?.roll && actions?.slide ? `${bindingName(actions.slide, standard)} twice` : bindingName(actions?.[id], standard);
/* Layouts of older versions `v`. Before 3 the roll sat on RB. Version 3 had shoulder and flashlight the other way round for some hours.
   A button chosen for anything else stays; a new action gets its usual button in store.js if nobody has it by then */
export function moved(actions, v) {
  const on = (id, i) => actions[id]?.k === 'b' && actions[id].i === i, out = { ...actions };
  if (v === 3) { if (on('shoulder', 15) && on('light', 11)) { out.shoulder = b(11); out.light = b(15); } } else if (on('roll', 5)) out.roll = null; return out;
}

/* How far a control is pressed, 0..1. */
export function pressure(pad, bind) {
  if (!bind) return 0;
  if (bind.k === 'b') { const v = pad.buttons[bind.i]; return v ? Math.max(v.value, v.pressed && !v.value ? 1 : 0) : 0; }
  const v = pad.axes[bind.i];
  return v === undefined ? 0 : clamp((v - bind.rest) / (bind.peak - bind.rest), 0, 1);
}
export const stick = (pad, a) => clamp((pad.axes[a.i] ?? 0) * a.s, -1, 1);

const DOWN = 0.35, UP = 0.2;   // two thresholds, or a trembling trigger would press many times
/* Keeps what is held and tells what has just been pressed. */
export class Buttons {
  held = {};
  read(pad, actions) {
    const pressed = [];
    for (const [id, bind] of Object.entries(actions)) {
      const v = pressure(pad, bind), was = !!this.held[id], now = v > (was ? UP : DOWN);
      if (now && !was) pressed.push(id);
      this.held[id] = now;
    }
    return pressed;
  }
}

/* Give `bind` to `id`; whoever had this control gets the old one of `id` instead. */
export function assign(actions, id, bind) {
  const same = (p, q) => p && q && p.k === q.k && p.i === q.i && (p.k === 'b' || (p.peak > p.rest) === (q.peak > q.rest));
  const out = { ...actions }, owner = Object.keys(out).find(k => k !== id && same(out[k], bind));
  if (owner) out[owner] = actions[id] || null;
  out[id] = bind;
  return { actions: out, swapped: owner || null };
}

/* Waits for one control to be used. Buttons that are already down are ignored until let go.
   An axis is accepted only after it has come back: only then its true resting value is known
   (some triggers report 0 until the first touch and rest at −1 afterwards). */
export class Capture {
  constructor(pad, sticks = []) { this.busy = new Set(pad.buttons.flatMap((v, i) => pressedNow(v) ? [i] : [])); this.start = [...pad.axes]; this.skip = new Set(sticks); this.axis = null; }
  read(pad, t) {
    for (let i = 0; i < pad.buttons.length; i++) {
      if (!pressedNow(pad.buttons[i])) this.busy.delete(i);
      else if (!this.busy.has(i)) return { k: 'b', i };
    }
    if (!this.axis) {
      const i = pad.axes.findIndex((v, i) => !this.skip.has(i) && Math.abs(v - this.start[i]) > .55);
      if (i >= 0) this.axis = { i, min: Math.min(this.start[i], pad.axes[i]), max: Math.max(this.start[i], pad.axes[i]), last: pad.axes[i], t };
      return null;
    }
    const a = this.axis, v = pad.axes[a.i], from = this.start[a.i];
    a.min = Math.min(a.min, v); a.max = Math.max(a.max, v);
    if (Math.abs(v - a.last) > .02) { a.last = v; a.t = t; }
    const back = Math.abs(v - from) < .25 || (v < -.9 && Math.abs(from) < .1 && a.max > .5);
    if (back && t - a.t > .15) return { k: 'a', i: a.i, rest: v, peak: a.max - v > v - a.min ? a.max : a.min };
    return null;
  }
}
const pressedNow = v => v.pressed || v.value > DOWN;

/* Which axis and in which sense the thumb has pushed; null until it is clear. */
export function pushedAxis(start, axes, skip = []) {
  let best = null, size = .6;
  axes.forEach((v, i) => { const d = v - (start[i] ?? 0); if (!skip.includes(i) && Math.abs(d) > size) { size = Math.abs(d); best = { i, s: Math.sign(d) }; } });
  return best;
}
