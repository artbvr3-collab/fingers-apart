/* Screens around the game. Every screen is a function that fills #ui; nothing here knows the engine. */
import { store } from './store.js';
import { SETTINGS, BLOCKS, UNIT } from './core/settings.js';
import { ACTIONS, ACTION_NAME, bindingName, pressName, buttonName, pressure, assign, Capture, pushedAxis } from './core/bindings.js';
import { makeReticle, drawReticle, conePixels } from './reticle.js';
import { PLACES } from './core/plans.js';
import { SITES, LEVELS, siteOf } from './core/sites.js';
import { RULES } from './core/room.js';
import { WAYS, SOLO, TOGETHER, TRAINING, MODE_NAME, nameOf, playersOf, find, playing } from './core/catalogue.js';
import { KIT } from './modes/balls.js';
import { deadzone, curve } from './core/stick.js';
import { taxTable, MIN_PRESSES } from './core/tax.js';
import { audible } from './audio.js';
import { isFull, canFull, setFull } from './full.js';
import { TROUBLE, spaced } from './together.js';
import { enter } from './net.js';

const TAXED = new Set(['track', 'duel', 'dodge']);   // where presses are part of the job
const SHOT = new Set(['balls', 'turn', 'circuit', 'range']);   // balls for two guns
const root = document.getElementById('ui');
export const HERE = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);   // on the computer the server runs on; a friend comes from outside
export function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) { if (v === undefined || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); }
  e.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false)); return e;
}
const NS = 'http://www.w3.org/2000/svg', svg = (t, a = {}, ...kids) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); e.append(...kids); return e; };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const dec = v => v.toFixed(1);
const clock = s => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
/* a run in one number, as the lists of results and the menu show it */
function valueOf(r) {
  if (r.mode === 'hold') return `${Math.round(r.share * 100)}%`; if (SHOT.has(r.mode)) return `${r.hits} of ${r.balls}`; if (r.mode === 'precise') return `${r.hits} of ${r.fired}`; if (r.mode === 'dodge') return `${plural(r.taken, 'hit', 'hits')} taken`;
  if (r.mode === 'rooms') return r.rooms === r.of ? clock(r.seconds) : `${r.rooms} of ${r.of} ${siteOf(r.place) ? 'areas' : 'rooms'}`; const v = taxTable([r.tax]).baseline; return v === null ? '—' : `${Math.round(v)}%`;
}
/* where the pad goes from here: up and down to the nearest row and the nearest thing in it, in the own column as long as there is something, left and right along the row */
function beside(all, from, k) {
  const box = e => { const r = (e.closest('.row') || e).getBoundingClientRect(); return { e, l: r.left, r: r.right, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2, h: r.height }; }, a = box(from), s = k === 'up' || k === 'left' ? -1 : 1, rest = all.filter(e => e !== from).map(box);
  if (k === 'left' || k === 'right') return rest.filter(q => Math.abs(q.y - a.y) < Math.max(q.h, a.h) / 2 && s * (q.x - a.x) > 1).sort((p, q) => s * (p.x - q.x))[0]?.e;
  const below = rest.filter(q => s * (q.y - a.y) > 6), own = below.filter(q => q.l < a.r - 2 && q.r > a.l + 2), ahead = own.length ? own : below, row = Math.min(...ahead.map(q => s * (q.y - a.y))), off = q => Math.max(0, q.l - a.l, a.l - q.r); return ahead.filter(q => s * (q.y - a.y) < row + 10).sort((p, q) => off(p) - off(q) || p.l - q.l)[0]?.e;
}
const btn = (text, onclick, plain) => h(plain ? 'button.btn.plain' : 'button.btn', { type: 'button', onclick }, text);

export class UI {
  constructor(app) { this.app = app; this.tick = null; this.back = null; this.name = ''; }
  show(name, el, { tick = null, back = null, lock = false, focus } = {}) { this.name = name; this.tick = tick; this.back = back; this.lock = lock; this.turn = null; if (!['check', 'bind', 'ask'].includes(name)) this.home = null; root.replaceChildren(el); (focus || el.querySelector('button, input'))?.focus({ preventScroll: true }); if (name === 'check') tick(0); }
  /* a run ends or breaks off with sticks tilted and buttons being hammered: 
     presses are ignored for a moment, and what is held counts only after it was let go */
  settle() { this.calm = .7; this.stale = new Set(['up', 'down', 'left', 'right', 'ok', 'back', 'menu']); }
  hide() { this.name = ''; this.tick = this.back = null; this.lock = false; root.replaceChildren(); }

  /* the pad walks through whatever can be focused */
  nav(keys, dt, held) {
    if (this.calm > 0) { this.calm -= dt; return; }
    if (this.stale?.size) { for (const k of this.stale) if (!held[k]) this.stale.delete(k); keys = keys.filter(k => !this.stale.has(k)); }
    if (this.lock || !keys.length) return; const all = [...root.querySelectorAll('button, input')].filter(e => !e.disabled && e.tabIndex >= 0 && e.offsetParent), at = all.indexOf(document.activeElement);
    for (const k of keys) {
      const e = document.activeElement, range = e?.type === 'range';
      if (k === 'ok') { if (at >= 0 && !range) { e.click(); return; } } else if (k === 'back') { this.back?.(); return; }
      else if ((k === 'left' || k === 'right') && range) { k === 'left' ? e.stepDown() : e.stepUp(); e.dispatchEvent(new Event('input')); }
      else if ((k === 'up' || k === 'down') && e?.turn) e.turn(k === 'up' ? 1 : -1);
      else if (k === 'prev' || k === 'next' || (k === 'left' || k === 'right') && e?.role === 'tab') { this.turn?.(k === 'prev' || k === 'left' ? -1 : 1, e?.role === 'tab'); return; }
      else if ((k === 'left' || k === 'right') && e?.type === 'checkbox') { if (e.checked !== (k === 'right')) e.click(); }
      else if (k !== 'menu') { const to = at < 0 ? all[0] : beside(all, e, k); to?.focus({ preventScroll: true }); (to?.closest('.row') || to)?.scrollIntoView({ block: 'nearest' }); }
    }
  }
  /* which pad there is; if a browser still keeps the sound back although buttons are pressed, what to do about it */
  padLine() {
    const el = h('p.pad', { role: 'status' }); let was, mute = 0; const tick = (dt = 0) => {
      const { input, settings } = this.app; if (audible() || !settings.volume) mute = 0; else if (input.touched || mute) mute += dt || .001; const now = input.raw ? mute > .8 ? 'mute' : input.raw.id || 'Unnamed gamepad' : ''; if (now === was) return; was = now; el.classList.toggle('on', !!now);
      el.textContent = now === 'mute' ? 'Click once with the mouse to turn the sound on' : now ? now.replace(/\s*\(.*$/, '') || now : 'No gamepad detected. Connect one and press any button on it';
    }; tick(); return { el, tick };
  }

  /* one of a list: its name between two arrows. What another one of its kind (`other`) has already is stepped over. For the pad and the keyboard it is a slider without its track, the arrows are for the mouse.
     get, set: where the number is kept, if not in the settings; the row then has show(), for a number somebody else has changed */
  pick(d) {
    const { app } = this, get = d.get || (() => app.settings[d.id]), set = d.set || (v => { app.settings[d.id] = v; app.changed(); }), inp = h('input', { type: 'range', min: d.min, max: d.max, step: 1, value: get(), oninput: () => { const was = get(); let v = +inp.value; if (d.other && v === app.settings[d.other]) { v += Math.sign(v - was); if (v < d.min || v > d.max) v = was; } inp.value = v; set(v); show(); } }), out = h('output'), turn = by => h('button', { type: 'button', tabIndex: -1, 'aria-label': by < 0 ? 'Previous' : 'Next', onclick: () => { by < 0 ? inp.stepDown() : inp.stepUp(); inp.dispatchEvent(new Event('input')); inp.focus(); } }, by < 0 ? '‹' : '›'), prev = turn(-1), next = turn(1), show = () => { const v = get(), off = !!d.off?.(); inp.value = v; inp.disabled = off; row.classList.toggle('off', off); out.textContent = d.show(v); inp.setAttribute('aria-valuetext', d.show(v)); prev.disabled = off || v <= d.min; next.disabled = off || v >= d.max; };
    const row = h('label.row.pick', {}, h('span', {}, d.name), h('.', {}, prev, inp, out, next)); show(); return Object.assign(row, { show });
  }
  /* the first screen: the three things one can come for, each with what is in it */
  menu() {
    const { app } = this, pad = this.padLine(), item = (title, go) => h('button.go.small', { type: 'button', onclick: go }, h('b', {}, title));
    const first = !store.checked && h('button.go', { type: 'button', onclick: () => this.check() }, h('b', {}, 'Gamepad and buttons'), h('span', {}, 'Start here: is the gamepad detected, does every button work')), wide = canFull() && item('', () => { const on = !isFull(); app.settings.full = app.wasFull = on; store.save(); setFull(on, true); }), name = () => { const t = isFull() ? 'Leave full screen' : 'Full screen'; if (wide && wide.firstChild.textContent !== t) wide.firstChild.textContent = t; };
    const ways = WAYS.map(w => h('button.way', { type: 'button', onclick: () => this[w.id]() }, h('b', {}, w.name), h('span', {}, w.text))); name();
    this.show('menu', h('section.sign.menu', {}, h('h1', {}, 'Fingers apart'), first, h('.ways', {}, ways),
      h('.list.across.foot', { role: 'group', 'aria-label': 'Everything else' }, item('Settings', () => this.settings()), store.checked && item('Gamepad and buttons', () => this.check()), store.runs.length > 0 && item('Past results', () => this.history()), wide), pad.el), { tick: dt => { pad.tick(dt); name(); }, focus: !this.way && first || ways[Math.max(0, WAYS.findIndex(w => w.id === this.way))] });
  }
  /* one thing to play: its name, for how many, what it is, how it went the last time */
  entry(e, onfocus) {
    const { app } = this, run = store.last(e.mode ? e.id : 'rooms', 1, r => e.mode || siteOf(r.place)?.id === e.id)[0], kept = e.mode ? e.id !== 'free' : !siteOf(e.id).range && !LEVELS.includes(siteOf(e.id));
    return h('button.go.entry', { type: 'button', onfocus, onclick: () => e.mode ? app.start(e.id) : app.start('rooms', e.id) }, h('b', {}, nameOf(e)), h('em', {}, playersOf(e)), h('span', {}, e.text), kept && h('i', {}, run ? `last time ${valueOf(run)}${e.mode ? `, difficulty ${dec(store.levels[e.id] || 0)}` : ''}` : 'not played yet'));
  }
  group(g, entries) { return h('.group', { role: 'group', 'aria-label': g.name }, h('h3', {}, g.name), entries); }
  solo() {
    const { app } = this, pad = this.padLine(), all = SOLO.map(g => [g, g.list.map(e => this.entry(e, SITES.some(s => s.id === e.id) ? () => { app.pick = e.id; } : undefined))]), maps = SOLO[0].list; this.way = 'solo';
    const d = SETTINGS.find(q => q.id === 'level'), out = h('output', {}, d.show(app.settings.level)), level = h('label.row', {}, h('span', {}, 'Difficulty'), h('input', { type: 'range', min: d.min, max: d.max, step: d.step, value: app.settings.level, oninput: e => { app.settings.level = +e.target.value; app.changed(); out.textContent = d.show(app.settings.level); } }), out);
    const old = app.old && h('.group', { role: 'group', 'aria-label': 'Older buildings' }, h('h3', {}, 'Older buildings, eight rooms in a row'), h('.list.across', {}, [{ id: 'any', name: MODE_NAME.rooms }, ...PLACES].map(p => h('button.go.small', { type: 'button', onclick: () => app.start('rooms', p.id) }, h('b', {}, p.name)))));
    this.show('solo', h('section.sign.menu.solo', {}, h('h2', {}, 'Play alone'), all.map(([g, list]) => this.group(g, list)), old, h('.group', {}, h('h3', {}, 'Before you start'), level, ['gun1', 'gun2', 'skin'].map(id => this.pick(SETTINGS.find(q => q.id === id)))), h('.bar', {}, btn('Main menu', () => this.menu(), true), pad.el)), { tick: pad.tick, back: () => this.menu(), focus: all[0][1][Math.max(0, maps.findIndex(e => e.id === app.pick))] });
  }
  training() {
    const pad = this.padLine(), [first, balls, skills] = TRAINING.map(g => this.group(g, g.list.map(e => this.entry(e)))); this.way = 'training';
    this.show('training', h('section.sign.lobby.training', {}, h('h2', {}, 'Training'), h('.halves', {}, h('.', {}, first, balls), h('.', {}, skills)), h('.bar', {}, btn('Main menu', () => this.menu(), true), pad.el)), { tick: pad.tick, back: () => this.menu() });
  }
  /* two players: into the lobby of a friend with its password, or open one. The digits: typed, pasted, or turned with up and down on the pad */
  friend(note = '') {
    const { app } = this, pad = this.padLine(), said = h('p.lead', { role: 'status' }, note); this.way = 'friend'; const own = h('button.go', { type: 'button', onclick: () => app.meet({ role: 'host' }) }, h('b', {}, 'Open a lobby'), h('span', {}, 'You get a password to tell your friend. Map and rules come next, both of you may change them')); let busy = false;
    const digits = Array.from({ length: 6 }, (_, i) => { const b = h('button.digit', { type: 'button', onclick: () => (digits[i + 1] || join).focus() }, '–'), put = v => { b.textContent = v; b.setAttribute('aria-label', `Digit ${i + 1}: ${v}`); }; put('–'); return Object.assign(b, { put, turn: by => put(`${b.textContent === '–' ? by > 0 ? 0 : 9 : (+b.textContent + by + 10) % 10}`) }); }), word = () => digits.map(b => b.textContent).join('');
    const join = btn('Join', async () => {
      if (busy) return; if (!/^\d{6}$/.test(word())) { said.textContent = 'The password has six digits'; digits.find(b => b.textContent === '–')?.focus(); return; } busy = true; said.textContent = 'Looking for the lobby…'; const { code, why } = await enter(word()); busy = false; if (this.name !== 'friend' || !said.isConnected) return; if (code) { app.meet({ role: 'guest', code }); return; }
      said.textContent = { wrong: 'No lobby has this password. Each one works only once: ask your friend for the one they see now', often: 'Too many wrong passwords. Wait a minute and try again', server: 'The server of the game does not answer. Try again' }[why]; if (why === 'wrong') { digits.forEach(b => b.put('–')); digits[0].focus(); }
    });
    const type = (i, text) => { const all = text.replace(/\D/g, ''); for (const c of all) digits[i++]?.put(c); (digits[i] || join).focus(); if (all && i >= 6) join.click(); }, box = h('.digits', { role: 'group', 'aria-label': 'Password' }, digits, join);
    box.addEventListener('keydown', e => { const i = digits.indexOf(document.activeElement); if (i < 0 && e.key !== 'Backspace' || e.metaKey || e.ctrlKey) return; if (/^\d$/.test(e.key)) { e.preventDefault(); type(i, e.key); } else if (e.key === 'Backspace') { const at = i < 0 ? 5 : digits[i].textContent === '–' ? Math.max(0, i - 1) : i; digits[at].put('–'); digits[at].focus(); } });
    const what = TOGETHER.map(g => h('.', {}, h('h3', {}, g.name), g.list[0].contest ? h('dl', {}, g.list.flatMap(e => [h('dt', {}, e.contest, h('span', {}, nameOf(e))), h('dd', {}, e.text)])) : h('p.lead', {}, g.list.map(nameOf).join(', ') + (g.list[0].short === 'no enemies' ? ': no enemies when two play' : ''))));
    const el = h('section.sign.lobby.friend', {}, h('h2', {}, 'Play with a friend'), h('.halves', {}, h('.doors', {}, own, h('.', {}, h('h3', {}, 'Your friend has a lobby'), h('p.lead', {}, 'Type the password they tell you.')), box, said), h('.what', {}, what)), h('.bar', {}, btn('Main menu', () => this.menu(), true), pad.el));
    el.addEventListener('paste', e => { e.preventDefault(); const text = e.clipboardData.getData('text').replace(/\D/g, ''); if (text) type(0, text); }); this.show('friend', el, { tick: pad.tick, back: () => this.menu(), focus: HERE ? own : digits[0] });
  }
  /* what both have agreed on, and may change at any time: before a run, and during one from the pause (`inGame`). The other one changes the same things meanwhile, so everything is read anew when the room is another one */
  lobby(mates, inGame = false) {
    const { app } = this, pad = this.padLine(), { host } = mates, inside = () => this.lobby(mates, inGame), local = HERE;
    /* who is here */
    const line = h('p.pad', { role: 'status' }), note = h('p.lead', {}), pass = h('b'), where = h('span'), copy = btn('Copy both', async () => { let t = 'Copied'; try { await navigator.clipboard.writeText(`${where.textContent} password ${mates.pass}`); } catch { t = 'Copy it by hand'; } copy.textContent = t; setTimeout(() => { copy.textContent = 'Copy both'; }, 1500); }, true), invite = h('.invite', {}, h('span', {}, 'Your friend opens'), where, h('span', {}, 'and types'), pass, copy); where.className = 'where'; where.textContent = location.origin;
    /* on this very computer the page has an address nobody else can open: tools/share.py gives it another one */
    const address = async () => { try { const { url } = await (await fetch('/net')).json(); where.textContent = url || location.origin; note.textContent = url ? '' : 'This address works only on this computer. To let a friend in from outside, run “python3 tools/share.py” in the folder of the game and leave it running: the address here changes by itself.'; } catch { /* the line says so */ } };
    /* what is played */
    const about = h('p.lead', {}), hint = h('p.lead', {}), all = TOGETHER.flatMap(g => g.list), maps = all.map(e => h('button.map', { type: 'button', onclick: () => mates.map(e.id) }, h('b', {}, nameOf(e)), h('em', {}, e.short))), go = btn('', () => mates.start());
    const rows = RULES.map(r => { const get = () => mates.room.rules[r.id], off = () => !!r.fight && !mates.room.rules.ff || !!r.on && !r.on(mates.room.place); let row; if (r.list) row = this.pick({ name: r.name, min: 0, max: r.list.length - 1, get: () => r.list.indexOf(get()), set: i => mates.rule(r.id, r.list[i]), show: i => r.show(r.list[i]), off }); else { const inp = h('input', { type: 'checkbox', onchange: e => mates.rule(r.id, e.target.checked) }), out = h('output'); row = Object.assign(h('label.row', {}, h('span', {}, r.name), inp, out), { show: () => { inp.checked = get(); inp.disabled = off(); row.classList.toggle('off', off()); out.textContent = off() ? '' : r.show(get()); } }); } row.addEventListener('focusin', () => { hint.textContent = r.hint; }); return row; });
    const read = () => { const { place, run, rules } = mates.room; all.forEach((e, i) => { const on = e.id === place; maps[i].classList.toggle('picked', on); maps[i].setAttribute('aria-pressed', on); if (e.contest) maps[i].lastChild.textContent = rules.bout ? e.contest : 'plain duel'; }); const e = find(TOGETHER, place); about.textContent = !e.contest ? e.text : rules.bout ? `${e.contest}: ${e.text}` : `${siteOf(place).about}. A plain duel for points`; for (const r of rows) r.show(); go.textContent = !run ? 'Start' : run.place === place ? 'Start again' : `Go to ${siteOf(place).name}`; };
    const mine = ['gun1', 'gun2', 'skin'].map(id => this.pick(SETTINGS.find(q => q.id === id))), leave = btn('Leave', () => app.quit(), true);
    const sides = i => h('h3', {}, i === 4 ? 'Map' : 'Rules for both', app.input.standard && h('kbd', {}, buttonName(i, app.input.standard)));   // LB and RB go from one side to the other: on the rules left and right change them
    let seen = null, asked = 0; const tick = dt => {
      pad.tick(dt); if (mates.room !== seen) { seen = mates.room; read(); } const alone = !mates.met, away = host && alone; invite.hidden = !away || !mates.pass; note.hidden = !away; if (away && local && (asked -= dt) <= 0) { asked = 3; address(); } const p = mates.pass && spaced(mates.pass); if (pass.textContent !== p) pass.textContent = p;
      const why = mates.said && !(host && mates.said === 'nobody') ? host && mates.said === 'server' ? 'The server of the game does not answer. Trying again…' : TROUBLE[mates.said] : '', said = alone && !mates.left && why ? why : mates.missing || `Your friend is here${mates.ping ? `, ${mates.ping} ms there and back` : ''}. ${SETTINGS.find(q => q.id === 'skin').show(mates.mate.skin)}`; if (line.textContent !== said) line.textContent = said; line.classList.toggle('on', !alone);
      go.disabled = !host && !mates.known; const wait = mates.room.run && !app.input.raw && !inGame; if (wait) line.textContent = 'The run is on. Press any button on your gamepad';
    }; read();
    this.show('lobby', h('section.sign.lobby', {}, h('.head', {}, h('h2', {}, inGame ? 'Map and rules' : 'Lobby'), line, invite, note), h('.halves', {}, h('.', {}, sides(4), h('.maps', {}, TOGETHER.map(g => this.group(g, g.list.map(e => maps[all.indexOf(e)])))), about), h('.', {}, sides(5), h('.rows', {}, rows), hint, !inGame && h('.rows.mine', {}, h('h3', {}, 'You'), mine))),
      h('.bar', {}, go, inGame && btn('Back', () => app.paused(), true), !inGame && btn('Settings', () => this.settings(inside, true), true), btn('Console', () => app.console.toggle(true), true), !inGame && leave, pad.el)), { tick, back: inGame ? () => app.paused() : null, focus: go });
    this.turn = by => { const e = by < 0 ? maps.find(b => b.classList.contains('picked')) : root.querySelector('.rows input:not(:disabled)'); e?.focus({ preventScroll: true }); e?.scrollIntoView({ block: 'nearest' }); }; tick(0);
  }

  /* ---- what the browser sees ---- */
  /* from: the screen to go back to, if not the main menu; it is kept while buttons are assigned */
  check(from) {
    if (from) this.home = from; const leave = this.home || (() => this.menu()), outName = this.home ? 'Back' : 'Main menu';
    const { app } = this, { input } = app; let shape = '', live = null, hold = { a: 0, b: 0 }, armed = false; const seen = new Set();
    const body = h('.', {}), toBind = btn('Assign buttons', () => this.bind()), out = btn(outName, () => leave(), true), barA = h('i'), barB = h('i'); toBind.append(barA); out.append(barB);
    const tip = h('p.lead', {}), el = h('section.sign.wide', {}, h('h2', {}, 'Gamepad and buttons'), body, tip, h('.bar', {}, toBind, out));
    const none = () => h('.', {}, h('p.pad', {}, 'The browser can’t see a gamepad yet'), h('ol.lead', { style: 'padding-left:1.2em;margin-top:1rem;display:grid;gap:.4rem' }, h('li', {}, 'Press any button on the gamepad: the browser hides it until the first press.'), h('li', {}, 'Try another connection: cable, dongle or Bluetooth. On a Mac some gamepads show up over only one of them.'), h('li', {}, 'Try another gamepad mode (Xbox, Switch, Android) and another browser: Chrome, Firefox, Safari.'), h('li', {}, 'Still nothing? Open this page on a Windows computer.')));
    const build = pad => {
      const st = input.standard, ring = k => { const raw = svg('circle', { r: 5, fill: '#ff5a3c' }), use = svg('circle', { r: 9, fill: 'none', stroke: '#eef6f4', 'stroke-width': 3 }), dead = svg('circle', { r: 0, fill: '#31536b' }); return { k, raw, use, dead, el: h('figure', {}, svg('svg', { viewBox: '-112 -112 224 224' }, svg('circle', { r: 104, fill: '#16344a' }), dead, svg('path', { d: 'M-104 0H104M0-104V104', stroke: '#31536b' }), use, raw), h('figcaption')) }; };
      const L = ring('l'), R = ring('r'), trig = ['aim', 'fire'].map(a => ({ a, bar: h('u'), num: h('span'), name: ACTION_NAME[a] })), cells = pad.buttons.map((_, i) => h('span', {}, buttonName(i, st))), axes = pad.axes.map(() => ({ bar: h('u'), num: h('span') })), does = ACTIONS.map(a => ({ a: a.id, el: h('li', {}, h('span', {}, a.name), h('b', {}, pressName(input.profile.actions, a.id, st))) }));
      body.replaceChildren(h('.check', {}, h('.', { style: 'display:grid;gap:1.4rem;align-content:start' }, h('p.pad.on', {}, pad.id || 'Unnamed gamepad'), !st && h('p.lead', {}, 'The browser doesn’t recognize this gamepad’s layout. Set up its sticks and buttons on the next screen.'), h('.sticks', {}, L.el, R.el), h('.trig', {}, trig.flatMap(t => [h('span', {}, t.name), h('.gauge', {}, t.bar), t.num]))),
        h('.', { style: 'display:grid;gap:1.4rem;align-content:start' }, h('.', {}, h('h3', { style: 'margin-bottom:.5rem' }, 'Everything the browser reports'), h('.cells', {}, cells)), !st && h('.trig', {}, axes.flatMap((a, i) => [h('span', {}, `Axis ${i}`), h('.gauge', {}, a.bar), a.num])), h('.', {}, h('h3', { style: 'margin-bottom:.3rem' }, 'What it does in the game'), h('ul.does', {}, does.map(d => d.el))))));
      live = p => { const s = app.settings; for (const [q, x, y, dz, name] of [[L, input.sticks.lx, input.sticks.ly, s.deadLeft, 'Left, move'], [R, input.sticks.rx, input.sticks.ry, s.deadRight, 'Right, aim']]) { q.dead.setAttribute('r', dz * 100); q.raw.setAttribute('cx', x * 100); q.raw.setAttribute('cy', y * 100); const d = deadzone(x, y, dz); q.use.setAttribute('cx', d.x * 100); q.use.setAttribute('cy', d.y * 100); q.el.lastChild.textContent = `${name}: ${Math.round(Math.hypot(x, y) * 100)}%`; }
        for (const t of trig) { const v = pressure(p, input.profile.actions[t.a]); t.bar.style.width = v * 100 + '%'; t.num.textContent = Math.round(v * 100) + '%'; }
        p.buttons.forEach((b, i) => { const on = b.pressed || b.value > .35; if (on) seen.add(i); cells[i]?.classList.toggle('on', on); cells[i]?.classList.toggle('was', seen.has(i)); }); axes.forEach((a, i) => { a.bar.style.width = (p.axes[i] + 1) * 50 + '%'; a.num.textContent = dec(p.axes[i]); }); for (const d of does) d.el.classList.toggle('on', !!input.held[d.a]); };
    };
    this.show('check', el, { lock: true, focus: toBind, back: () => leave(), tick: dt => {
      const p = input.raw, now = p ? `${p.id}/${p.buttons.length}/${p.axes.length}` : 'none'; if (now !== shape) { shape = now; live = null; seen.clear(); if (p) { build(p); store.checked = true; store.save(); } else body.replaceChildren(none()); tip.textContent = p ? 'Press everything in turn, including paddles and extra bumpers: they light up as the buttons they mirror. Underlined ones are already checked.' : ''; const st = input.standard, a = input.profile?.actions; toBind.firstChild.textContent = p ? `Assign buttons: hold ${st ? buttonName(0, st) : bindingName(a.jump)}` : 'Assign buttons'; toBind.hidden = !p; out.firstChild.textContent = p ? `${outName}: hold ${st ? buttonName(1, st) : bindingName(a.slide)}` : outName; (p ? toBind : out).focus(); }
      if (!p) return; live(p); const { ok, back } = input.navHeld; if (!ok && !back) armed = true;   // the press that opened the screen does not count
      hold.a = armed && ok ? hold.a + dt : 0; hold.b = armed && back ? hold.b + dt : 0; barA.style.width = Math.min(1, hold.a / .8) * 100 + '%'; barB.style.width = Math.min(1, hold.b / .8) * 100 + '%'; if (hold.a > .8) this.bind(); else if (hold.b > .8) leave();
    } });
  }
  bind(focusId, note = '') {
    const { input } = this.app; if (!input.raw) return this.check(); const st = input.standard, { actions, sticks } = input.profile, status = h('p.lead', { role: 'status' }, note || 'Set up paddles and extra bumpers on the gamepad itself: the game sees the button they mirror.');
    const rows = ACTIONS.map(a => { const b = h('button.go.small', { type: 'button', onclick: () => this.capture(a) }, h('b', {}, a.name), h('em', {}, pressName(actions, a.id, st))); if (a.id === focusId) b.dataset.focus = '1'; return b; });
    const el = h('section.sign.side', {}, h('h2', {}, 'Button layout'), status, h('.list', {}, rows), h('.list', {}, h('button.go.small', { type: 'button', onclick: () => this.sticks() }, h('b', {}, 'Detect sticks'), h('em', {}, `axes ${sticks.lx.i}, ${sticks.ly.i}, ${sticks.rx.i}, ${sticks.ry.i}`))), h('.bar', {}, btn('Done', () => this.check()), btn('Reset to defaults', () => { store.resetProfile(input.id); input.reload(); this.bind(null, 'Default layout restored.'); }, true)));
    this.show('bind', el, { back: () => this.check(), focus: el.querySelector('[data-focus]') || rows[0], tick: () => { if (!input.raw) this.check(); } });
  }
  ask(title, text, { tick, cancel }) { const count = h('p'), el = h('.ask', {}, h('h2', {}, title), h('p', {}, text), count, btn('Cancel', cancel, true)); let left = 10; this.show('ask', el, { lock: true, back: cancel, tick: dt => { left -= dt; count.textContent = `Waiting: ${Math.max(0, Math.ceil(left))} s`; if (left <= 0) cancel(); else tick(); } }); }
  capture(a) {
    const { input } = this.app, s = input.profile.sticks, cap = new Capture(input.raw, Object.values(s).map(x => x.i)), done = () => this.bind(a.id);
    this.ask(a.name, 'Press and release a button for this action', { cancel: done, tick: () => { if (!input.raw) return this.check(); const got = cap.read(input.raw, performance.now() / 1000); if (!got) return;
      const { actions, swapped } = assign(input.profile.actions, a.id, got); store.setProfile(input.id, { sticks: s, actions }); input.reload(); input.buttons.held[a.id] = true; if (swapped) input.buttons.held[swapped] = true; input.navHeld = { ...input.navHeld, ok: true, back: true };
      this.bind(a.id, `${ACTION_NAME[a.id]}: ${bindingName(got, input.standard)}.` + (swapped ? ` “${ACTION_NAME[swapped]}” ${actions[swapped] ? `is now on ${bindingName(actions[swapped], input.standard)}` : 'has no button now'}.` : '')); } });
  }
  sticks() {
    const { input } = this.app, steps = [['lx', 'Left stick right'], ['ly', 'Left stick down'], ['rx', 'Right stick right'], ['ry', 'Right stick down']], got = {}, end = () => this.bind();
    const next = i => { if (i === steps.length) { store.setProfile(input.id, { sticks: got, actions: input.profile.actions }); input.reload(); return this.bind(null, 'Sticks detected.'); }
      let start = null, calm = 0, axis = null; const [k, text] = steps[i]; this.ask(text, 'Push it all the way and let go', { cancel: end, tick: () => { const p = input.raw; if (!p) return this.check();
        if (!start) { this.prev ??= [...p.axes]; calm = p.axes.every((v, j) => Math.abs(v - this.prev[j]) < .03) ? calm + 1 : 0; this.prev = [...p.axes]; if (calm > 10) { start = [...p.axes]; this.prev = null; } return; }   // wait until the previous stick is back
        axis ||= pushedAxis(start, p.axes, Object.values(got).map(a => a.i)); if (axis && Math.abs(p.axes[axis.i] - start[axis.i]) < .25) { got[k] = axis; next(i + 1); } } }); };
    this.prev = null; next(0);
  }

  /* ---- settings ---- */
  settings(from = () => this.menu(), inGame = false) {
    const { app } = this, s = app.settings, plot = h('canvas', { width: 340, height: 340, role: 'img', 'aria-label': 'Graph: right stick tilt against turn speed' }), read = h('p.lead', {}), hint = h('p.hint', { role: 'status' });
    const line = d => {
      const tell = el => { el.addEventListener('focusin', () => { hint.textContent = d.hint || ''; }); return el; }; if (d.pick) return tell(this.pick(d)); const out = h('output'), show = () => { out.textContent = d.bool ? (s[d.id] ? 'On' : 'Off') : d.show(s[d.id]); }, set = v => { s[d.id] = v; app.changed(); show(); };
      const inp = d.bool ? h('input', { type: 'checkbox', checked: s[d.id], onchange: e => set(e.target.checked) }) : h('input', { type: 'range', min: d.min, max: d.max, step: d.step, value: s[d.id], oninput: e => set(+(+e.target.value).toFixed(2)) }); show(); return tell(h('label.row', {}, h('span', {}, d.name), inp, out));
    };
    const sample = text => { const el = svg('svg', { viewBox: '-68 -85 136 170' }); return { g: makeReticle(el), el: h('figure', {}, el, h('figcaption', {}, text)) }; }, hip = sample('From the hip'), zoomed = sample('Aimed');
    const rows = h('.rows', {}), about = h('p.lead', {}), side = { aim: [h('h3', {}, 'Right stick response'), plot, read], reticle: [h('.preview', { role: 'img', 'aria-label': 'The reticle from the hip and aimed' }, hip.el, zoomed.el)] }, aside = h('.aside', {}), reset = btn('Reset to defaults', () => { for (const d of SETTINGS) if (d.block === this.block) s[d.id] = d.def; app.changed(); open(this.block); }, true);
    const buttons = () => h('button.go', { type: 'button', onclick: () => this.check(() => this.settings(from, inGame)) }, h('b', {}, 'Gamepad and buttons'), h('span', {}, 'What each button does, and how to change it'));
    const tabs = BLOCKS.map(([id, name]) => h('button.tab', { type: 'button', role: 'tab', id: 'tab-' + id, onclick: () => open(id) }, name)), open = (id, onTab) => { this.block = id; BLOCKS.forEach(([b], i) => { tabs[i].setAttribute('aria-selected', b === id); tabs[i].tabIndex = b === id ? 0 : -1; }); hint.textContent = ''; about.textContent = BLOCKS.find(b => b[0] === id)[2]; rows.replaceChildren(...SETTINGS.filter(d => d.block === id && (d.id !== 'full' || canFull())).map(line), ...id === 'aim' ? [buttons()] : []); rows.setAttribute('aria-labelledby', 'tab-' + id); aside.replaceChildren(...side[id] || [], hint); el.scrollTop = 0; (onTab ? tabs[BLOCKS.findIndex(b => b[0] === id)] : rows.querySelector('input')).focus({ preventScroll: true }); };
    const el = h('section.sign.panel', {}, h('h2', {}, 'Settings'), h('.tabs', { role: 'tablist' }, app.input.standard && h('kbd', {}, buttonName(4, app.input.standard)), tabs, app.input.standard && h('kbd', {}, buttonName(5, app.input.standard))), about, h('.tune', { role: 'tabpanel' }, rows, aside),
      h('.bar', {}, btn(inGame ? 'Back' : 'Main menu', from), !inGame && btn('Try it in the warm-up', () => app.start('free'), true), reset));
    const g = plot.getContext('2d'); let last = ''; this.show('settings', el, { back: from, tick: () => {
      drawReticle(hip.g, s, { radius: Math.min(60, conePixels(KIT[0].hip, s, 0, innerHeight)) }); drawReticle(zoomed.g, s, { radius: conePixels(KIT[0].aimed, s, 1, innerHeight) });
      const { rx, ry } = app.input.sticks, m = Math.min(1, Math.hypot(rx, ry)), key = [m.toFixed(3), s.curve, s.deadRight, s.sensX].join(); if (key === last) return; last = key; const W = 340, X = v => 20 + v * 300, Y = v => 320 - v * 300, f = v => curve(deadzone(v, 0, s.deadRight).m, s.curve);
      g.clearRect(0, 0, W, W); g.fillStyle = '#31536b'; g.fillRect(X(0), Y(1), 300 * s.deadRight, 300); g.strokeStyle = '#31536b'; g.lineWidth = 2; g.strokeRect(20, 20, 300, 300); g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(1), Y(1)); g.stroke(); g.strokeStyle = '#eef6f4'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); for (let v = 0; v <= 1.001; v += .01) g.lineTo(X(v), Y(f(v))); g.stroke();
      g.fillStyle = '#ff5a3c'; g.beginPath(); g.arc(X(m), Y(f(m)), 10, 0, 7); g.fill(); read.textContent = `Stick ${Math.round(m * 100)}%, turn ${Math.round(f(m) * s.sensX * UNIT)}°/s`; } });
    this.turn = (by, onTab) => { const n = BLOCKS.findIndex(b => b[0] === this.block) + by; if (BLOCKS[n]) open(BLOCKS[n][0], onTab); }; open(BLOCKS.some(b => b[0] === this.block) ? this.block : BLOCKS[0][0]);
  }

  pause(mode, why, duo = false) {
    const { app } = this, pad = this.padLine(), free = mode === 'free', level = !!app.eng?.mode.through, now = playing(mode, app.place, { two: duo, bout: !!app.eng?.mode.bout });
    this.show('pause', h('section.sign.side', { style: 'margin:auto' }, h('.', {}, h('h2', {}, 'Paused'), h('p.now', {}, now.name), !level && now.text && h('p.lead', {}, now.text)), why && h('p.lead', {}, why), duo && h('p.lead', {}, 'Your friend plays on.'), pad.el, h('.list', {}, h('button.go', { type: 'button', onclick: () => app.resume() }, h('b', {}, 'Resume')), level && h('button.go', { type: 'button', onclick: () => { app.resume(); app.eng.mode.askHint(); } }, h('b', {}, 'Ask for a hint'), h('span', {}, duo ? 'You get it when you both ask' : 'Where to look, then what is wrong, then what to do')), duo && h('button.go', { type: 'button', onclick: () => this.lobby(app.mates, true) }, h('b', {}, 'Map and rules'), h('span', {}, 'For both of you, also the friendly fire')), h('button.go', { type: 'button', onclick: () => this.settings(() => this.pause(mode, '', duo), true) }, h('b', {}, 'Settings')), h('button.go', { type: 'button', onclick: () => this.check(() => this.pause(mode, '', duo)) }, h('b', {}, 'Gamepad and buttons'), h('span', {}, 'What each button does')), duo && h('button.go', { type: 'button', onclick: () => app.console.toggle(true) }, h('b', {}, 'Console'), h('span', {}, 'Also with the key above Tab, while you play')), duo && h('button.go', { type: 'button', onclick: () => app.mates.end() }, h('b', {}, 'Back to the lobby'), h('span', {}, 'Ends the run for both')), level && h('button.go', { type: 'button', onclick: () => { const no = app.deed('noclip'); if (!no) app.resume(); } }, h('b', {}, app.eng.player.ghost ? 'Noclip off' : 'Noclip'), h('span', {}, 'Fly through everything, nobody notices you')), level && !duo && h('button.go', { type: 'button', onclick: () => app.console.toggle(true) }, h('b', {}, 'Console'), h('span', {}, 'Also with the key above Tab, while you play')), !free && !duo && h('button.go', { type: 'button', onclick: () => app.restart() }, h('b', {}, 'Restart')), h('button.go', { type: 'button', onclick: () => app.quit() }, h('b', {}, 'Main menu'), !free && h('span', {}, duo ? 'You leave your friend' : 'This run won’t be saved')))), { tick: pad.tick, back: () => app.resume() });
  }

  /* the picture is gone and the browser does not bring it back; whatever was on the screen returns if it does after all */
  gone(duo) {
    const { name, tick, back, lock, turn, home } = this, was = [...root.childNodes], pad = this.padLine(); this.under = () => { Object.assign(this, { name, tick, back, lock, turn, home }); root.replaceChildren(...was); };
    this.show('gone', h('section.sign.side', { style: 'margin:auto' }, h('h2', {}, 'No picture'), h('p.lead', {}, 'The graphics card has stopped, and the browser does not start it again. A reload of the page does.'), duo && h('p.lead', {}, 'You come back to your friend, without a password.'), pad.el, h('.list', {}, h('button.go', { type: 'button', onclick: () => location.reload() }, h('b', {}, 'Reload the page')))), { tick: pad.tick }); this.settle();
  }
  found() { if (this.name === 'gone') this.under(); this.under = null; }

  /* ---- results ---- */
  /* the end of a level that is played through once (modes/level.js); mates: both see it, and either of them ends it for both; outro: its last sentence */
  through(run, mates, outro) {
    const { app } = this, pad = this.padLine(), fact = (v, t) => h('div', {}, h('b', {}, v), h('span', {}, t)), end = mates ? btn('Back to the lobby', () => mates.end()) : btn('Once more', () => app.restart());
    this.show('through', h('section.sign.wide', {}, h('h2', {}, `${siteOf(run.place).name}: out`), h('p.lead', {}, outro), h('.facts', {}, fact(clock(run.seconds), 'time'), fact(run.deaths, 'times knocked down'), fact(run.kills, 'enemies down'), run.fired > 0 && fact(`${Math.round(run.landed / run.fired * 100)}%`, 'shots that hit'), run.ofPapers && fact(`${run.papers} of ${run.ofPapers}`, 'papers found'), fact(`${run.chests} of ${run.ofChests}`, 'crates opened')), pad.el, h('.bar', {}, end, btn('Main menu', () => app.quit(), true))), { tick: pad.tick, focus: end });
  }
  taxBlock(runs) {
    const { baseline, rows } = taxTable(runs.map(r => r.tax)), worst = rows.find(r => r.sure), top = Math.max(30, ...rows.filter(r => r.enough).map(r => r.tax)), box = h('.tax');
    for (const r of rows) {
      const name = h('span', {}, ACTION_NAME[r.id] || r.id, r.moved ? h('small', {}, r.stopped ? `stopped moving ${r.stopped} of ${r.moved}` : 'kept moving') : null);
      if (!r.enough) { box.append(name, h('span.none', {}, `Not enough data: ${r.n} of ${MIN_PRESSES} presses`)); continue; }
      const loss = Math.round(r.tax), u = h(r.sure ? 'u' : 'u.weak'); u.style.width = Math.max(0, r.tax) / top * 100 + '%'; box.append(name, h('.line', {}, u), h('span.val', {}, h('b', {}, loss > 0 ? `−${plural(loss, 'pt', 'pts')}` : loss < 0 ? `+${plural(-loss, 'pt', 'pts')}` : '0'), ` ± ${Math.max(1, Math.round(r.error))}`, h('small', {}, plural(r.n, 'press', 'presses'))));
    }
    const text = baseline === null ? 'Too little time without presses, so there is nothing to compare with.' : worst ? `The costliest button is “${ACTION_NAME[worst.id].toLowerCase()}”: it takes ${plural(Math.round(worst.tax), 'point', 'points')} off your accuracy.` : rows.some(r => r.enough) ? runs.length > 4 ? 'No button throws off your aim clearly more than random variation does.' : 'Nothing certain yet: the difference is within random variation. A few more runs will tell.' : 'Too few presses to tell yet. Play again, the data adds up.';
    return { baseline, el: h('.', { style: 'display:grid;gap:1rem' }, h('h3', {}, text), rows.length ? box : null, rows.some(r => r.enough && !r.sure) && h('p.lead', {}, 'A striped bar is a loss within random variation: too early to read anything into it.')) };
  }
  results(run, all = false) {
    const { app } = this, runs = all ? store.last(run.mode) : [run], taxed = TAXED.has(run.mode), tax = taxed && this.taxBlock(runs), like = r => siteOf(r.place) === siteOf(run.place), prev = store.last(run.mode, 2, like).at(-2), works = siteOf(run.place), c = run.counts, before = prev && prev !== run ? taxTable([prev.tax]).baseline : null, fact = (v, t) => h('div', {}, h('b', {}, v), h('span', {}, t));
    const one = taxTable([run.tax]).baseline, facts = [taxed && one !== null && fact(`${Math.round(one)}%`, before === null || before === undefined ? 'on target without presses' : `on target without presses, last time ${Math.round(before)}%`)];
    const was = k => prev && prev !== run && Number.isFinite(prev[k]) ? prev[k] : null, times = v => v.toFixed(2) + ' s';
    if (run.mode === 'hold') facts.push(fact(`${Math.round(run.share * 100)}%`, 'time on target' + (was('share') !== null ? `, last time ${Math.round(was('share') * 100)}%` : '')), fact(`${dec(run.best)} s`, 'longest without losing it'));
    else if (SHOT.has(run.mode)) {
      facts.push(fact(`${run.hits} of ${run.balls}`, 'balls popped' + (was('hits') !== null ? `, last time ${prev.hits} of ${prev.balls}` : '')), run.pace !== null && fact(times(run.pace), 'per ball' + (was('pace') !== null ? `, last time ${times(was('pace'))}` : '')), run.fired > 0 && fact(`${Math.round(run.landed / run.fired * 100)}%`, 'shots that hit'),
        fact(`${run.quicks} of ${run.reloads}`, 'reloads were quick'), fact(run.dry, 'times the trigger clicked empty'), fact(run.wrong, 'hits with the wrong weapon'), Number.isFinite(run.find) && fact(times(run.find), (run.mode === 'turn' ? 'from a new side to the first hit' : 'from new balls to the first hit') + (was('find') !== null ? `, last time ${times(was('find'))}` : '')),
        run.mode === 'circuit' && fact(run.laps, 'circles reached' + (was('laps') !== null ? `, last time ${was('laps')}` : '')), Number.isFinite(run.share) && fact(`${Math.round(run.share * 100)}%`, 'on the big ball while tracking it' + (was('share') !== null ? `, last time ${Math.round(was('share') * 100)}%` : '')), run.longest > 0 && fact(`${Math.round(run.longest)} m`, 'the longest shot'), run.corners > 0 && fact(`${run.peeked} of ${run.corners}`, 'balls behind pillars' + (run.spotted ? `, spotted ${run.spotted}` : '')));
    } else if (run.mode === 'rooms') {
      const each = r => r.rooms ? r.seconds / r.rooms : null, last = prev && prev !== run ? each(prev) : null;
      facts.push(fact(`${run.rooms} of ${run.of}`, works ? 'areas cleared' : 'rooms cleared'), fact(clock(run.seconds), 'time' + (was('seconds') !== null && prev.rooms === prev.of ? `, last time ${clock(prev.seconds)}` : '')), each(run) !== null && fact(`${dec(each(run))} s`, (works ? 'per area' : 'per room') + (last !== null ? `, last time ${dec(last)} s` : '')), fact(run.deaths, 'times knocked down' + (was('deaths') !== null ? `, last time ${prev.deaths}` : '')), fact(run.taken, 'damage taken' + (was('taken') !== null ? `, last time ${prev.taken}` : '')),
        fact(run.kills, 'enemies down'), run.pace !== null && fact(times(run.pace), 'from seeing an enemy to downing it' + (was('pace') !== null ? `, last time ${times(prev.pace)}` : '')), run.fired > 0 && fact(`${Math.round(run.landed / run.fired * 100)}%`, 'shots that hit'), run.heads !== undefined && run.landed > 0 && fact(`${Math.round(run.heads / run.landed * 100)}%`, 'of the hits were heads'), fact(`${run.quicks} of ${run.reloads}`, 'reloads were quick'), run.used !== undefined && fact(run.used, 'items used'), run.thrown > 0 && fact(run.thrown, `grenades thrown, ${run.blasted || 'no'} hit${run.blasted === 1 ? '' : 's'}`), run.healed !== undefined && fact(run.healed, 'health healed'));
    } else if (run.mode === 'precise') facts.push(fact(`${run.hits} of ${run.fired}`, 'shots on target'), fact(run.lost, 'balls got away'), run.pace !== null && fact(times(run.pace), 'per ball' + (was('pace') !== null ? `, last time ${times(was('pace'))}` : '')));
    else if (run.mode === 'dodge') facts.push(fact(run.taken, 'hits taken' + (was('taken') !== null ? `, last time ${was('taken')}` : '')), fact(run.dodged, 'attacks dodged'), fact(`${Math.floor(run.best)} s`, 'longest without being hit'), fact(run.falls, 'knockdowns'));
    else if (c) { const n = c.ok + c.aim + c.wrong + c.late; facts.push(fact(`${c.ok} of ${n}`, 'commands cleared')); if (n > c.ok) facts.push(fact(n - c.ok, 'missed: ' + [c.aim && `lost the target ${c.aim}`, c.late && `too late ${c.late}`, c.wrong && `wrong button ${c.wrong}`].filter(Boolean).join(', '))); } else facts.push(fact(run.kills, 'buoys sunk'), fact(run.taken, 'hits taken'), fact(run.falls, 'knockdowns'));
    facts.push(fact(`${Math.round(run.moved * 100)}%`, 'time moving'), fact(dec(run.level), run.mode === 'rooms' ? 'difficulty' : `final difficulty, peak ${dec(run.peak)}`));
    const again = btn('Play again', () => app.start(run.mode)), to = run.mode === 'rooms' ? 'solo' : 'training', many = store.last(run.mode).length > 1;
    this.show('results', h('section.sign.wide', {}, h('h2', {}, MODE_NAME[run.mode] + (run.place ? `: ${works ? works.name : PLACES.find(p => p.id === run.place)?.name}` : '')), h('.facts', {}, facts), taxed && h('h2', { style: 'font-size:1.5rem' }, all ? `Button cost over the last ${runs.length} runs` : 'Button cost in this run'), tax && tax.el, h('.bar', {}, again, taxed && many && btn(all ? 'This run only' : 'Recent runs together', () => this.results(run, !all), true), btn(to === 'solo' ? 'Other maps' : 'Other drills', () => app.quit(to), true), btn('Main menu', () => app.quit(), true))), { back: () => app.quit(to), focus: again });
  }
  history() {
    const inside = r => siteOf(r.place), groups = Object.keys(MODE_NAME).flatMap(m => m === 'rooms' ? [...SITES.map(s => [m, s.name, store.last(m, 10, r => r.place === s.id)]), [m, MODE_NAME[m], store.last(m, 10, r => !inside(r))]] : [[m, MODE_NAME[m], store.last(m)]]).filter(g => g[2].length);
    this.show('history', h('section.sign.wide', {}, h('h2', {}, 'Past results'), ...groups.map(([m, title, runs]) => { const t = TAXED.has(m) && this.taxBlock(runs), what = m === 'hold' ? 'Time on target' : SHOT.has(m) ? 'Balls popped' : m === 'rooms' ? 'Time' : m === 'precise' ? 'Hits' : m === 'dodge' ? 'Hits taken' : 'On target without presses'; return h('.', { style: 'display:grid;gap:1rem' }, h('h2', { style: 'font-size:1.5rem' }, title), h('p.lead', {}, `Recent runs: ${runs.length}. ${what}, oldest to newest: ${runs.map(valueOf).join(', ')}.`), t && t.el); }), h('.bar', {}, btn('Main menu', () => this.menu()))), { back: () => this.menu() });
  }
}
