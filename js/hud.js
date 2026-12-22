/* Numbers and signs over the arena. Touches the page only when something has changed. */
import { CALL_NAME, bindingName } from './core/bindings.js';
import { MAX } from './core/difficulty.js';
import { dec } from './ui.js';
const $ = q => document.querySelector(q);
const VERDICT = { ok: 'Good', aim: 'Lost the target', wrong: 'Wrong button', late: 'Too late' }, WARN = { low: 'Low yellow wave: jump', high: 'High blue wave: crouch, slide or roll', bomb: 'Shell: get out of the circle' };
const GOAL = { track: 'Track the buoy and keep moving. A command counts only if your aim stays on the buoy', duel: 'Keep moving: stand still and you get hit. Stay on the buoy and shoot', hold: 'Keep your aim on the buoy and don’t stop moving', precise: 'One ball, one shot. Misses count', balls: 'Striped balls: pistol. Yellow balls: SMG. Reload before you run dry, it’s quicker', rooms: 'Eight rooms, some of them empty. Look into every corner from behind the wall. SMG up close, pistol from afar', dodge: 'The buoy can’t be sunk. Dodge, and keep your aim on it' };

export class Hud {
  constructor() { this.el = $('#hud'); this.seen = new Map(); this.note = 0; this.pain = 0; this.side = 0; this.from = null; this.mark = 0; this.big = 0; }
  set(q, prop, v) { const k = q + prop; if (this.seen.get(k) === v) return; this.seen.set(k, v); const e = $(q); if (prop === 'text') e.textContent = v; else if (prop === 'scale') e.style.transform = `scaleX(${v})`; else if (prop === 'grow') e.style.transform = `scale(${v})`; else if (prop === 'turn') e.style.transform = `rotate(${v}deg)`; else if (prop === 'hidden') e.hidden = v; else if (prop === 'opacity') e.style.opacity = v; else e.classList.toggle(prop, v); }
  say(text, kind, time = .8) { const n = $('#note'); n.textContent = text; n.className = kind; this.note = time; }
  event(e, mode) {
    if (e.name === 'verdict') this.say(VERDICT[e.kind], e.kind === 'ok' ? 'ok' : 'bad', e.kind === 'ok' ? .55 : .9);
    if (e.name === 'warn' && WARN[e.kind] && mode.diff.level < 4) this.say(WARN[e.kind], 'info', 1.6);
    if (e.name === 'shot' && e.dud) this.say(e.weapon ? 'Yellow needs the SMG' : 'Striped needs the pistol', 'bad', .7);
    if (e.name === 'empty') this.say('Empty: reload', 'bad', .8); if (e.name === 'loaded' && e.quick && (mode.id === 'balls' || mode.id === 'rooms')) this.say('Quick reload', 'ok', .45);
    if (e.name === 'ball' && mode.diff.level < 4 && (e.shoulder || e.kind === 'corner' || e.swap)) this.say(e.shoulder ? 'Stay behind the pillar, switch shoulders' : e.kind === 'corner' ? 'Stay behind the pillar' : e.kind === 'near' ? 'Yellow: SMG' : 'Striped: pistol', 'info', 1.1);
    if (e.name === 'shot' && e.hit && !e.dud) { this.mark = 1; this.big = 0; } if (e.name === 'kill') { this.mark = 1.7; this.big = 1; } if (e.name === 'lost') this.say(e.why === 'spotted' ? 'Spotted: you left the cover' : 'Got away', 'bad', e.why ? .9 : .4);
    if (e.name === 'open') this.say('Room clear', 'ok', .9);
    if (e.name === 'hurt') { this.pain = 1; if (mode.id === 'rooms') { this.from = e.from; this.side = 1; } } if (e.name === 'down') this.say(mode.id === 'rooms' ? 'Knocked down. Same room again' : 'Knocked down, get up', 'bad', 1.5);
  }
  draw(eng, dt, input, wait) {
    const m = eng.mode, P = eng.player, free = m.id === 'free', left = m.clock ?? m.length - Math.max(0, m.t), count = m.t < 0 && !free ? Math.ceil(-m.t) : wait > 0 ? Math.ceil(wait) : 0;
    this.set('#clock b', 'text', free ? 'Warm-up' : `${Math.floor(Math.ceil(left) / 60)}:${String(Math.ceil(left) % 60).padStart(2, '0')}`); this.set('#clock span', 'text', free ? 'Settings are in the pause menu' : m.score);
    this.set('#level', 'hidden', free); this.set('#level b', 'text', dec(m.diff.level)); this.set('#level u', 'scale', (m.diff.level / MAX).toFixed(3)); this.set('#reticle', 'on', eng.on && m.id !== 'precise'); this.set('#reticle .ticks', 'grow', (1 + P.kick * (P.weapon ? .9 : .55)).toFixed(2));
    this.mark = Math.max(0, this.mark - dt * 6); this.set('#mark', 'opacity', Math.min(1, this.mark * 1.5).toFixed(2)); this.set('#mark', 'grow', (.8 + .35 * Math.min(1, this.mark) + .25 * this.big).toFixed(2)); this.set('#mark', 'kill', !!this.big);
    const c = m.t >= 0 ? m.command : null; this.set('#call', 'hidden', !c || c.left === null); if (c && c.left !== null) { this.note = 0; this.set('#call b', 'text', CALL_NAME[c.action]); this.set('#call kbd', 'hidden', m.diff.level >= 3); this.set('#call kbd', 'text', bindingName(input.profile?.actions[c.action], input.standard)); this.set('#call u', 'scale', Math.max(0, c.left).toFixed(3)); }
    this.note -= dt; if (this.note <= 0) $('#note').className = '';
    const goal = count ? free || wait > 0 ? '' : GOAL[m.id] : ''; const key = `${count}|${goal}`; if (this.seen.get('hint') !== key) { this.seen.set('hint', key); const b = document.createElement('b'); b.textContent = count; $('#hint').replaceChildren(...(count ? [b, goal] : [])); }
    this.set('#health', 'hidden', !m.armed); this.set('#health u', 'scale', (Math.max(0, P.down > 0 ? 0 : P.hp) / 100).toFixed(2)); this.set('#health', 'low', P.hp < 35); this.set('#health b', 'text', P.down > 0 ? 0 : Math.ceil(P.hp));
    this.set('#ammo b', 'text', P.reload > 0 ? 'Reloading' : `${P.ammo[P.weapon]}`); this.set('#ammo', 'low', !P.reload && P.ammo[P.weapon] <= P.arms[P.weapon].mag * .34); this.set('#ammo span', 'text', P.arms[P.weapon].name); this.pain = Math.max(0, this.pain - dt * 2.5); this.set('#pain', 'opacity', (this.pain * (m.id === 'rooms' ? .35 : .7)).toFixed(2));
    /* where the bullet came from: an arc around the reticle */
    this.side = Math.max(0, this.side - dt * 1.1); this.set('#from', 'opacity', Math.min(1, this.side * 2).toFixed(2)); if (this.side > 0) this.set('#from', 'turn', Math.round((Math.atan2(this.from.x - P.p.x, P.p.z - this.from.z) - P.yaw) * 180 / Math.PI));
  }
}
