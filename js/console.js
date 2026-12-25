/* The console of two players, opened with the key above Tab, in the lobby and during a run, which goes on meanwhile. It lists what has been changed
   and by whom, and takes the commands of core/commands.js. On a pad the same is under “Map and rules”. */
import { command, complete, DEEDS } from './core/commands.js';
const MOST = 200, KEYS = new Set(['Backquote', 'IntlBackslash']);   // lines kept; the key above Tab, which some Mac keyboards call by the other name

export class Console {
  /* app: { mates, tellAll(lines): shows the lines in the run } */
  constructor(app, el = document.getElementById('console')) {
    Object.assign(this, { app, el, log: el.querySelector('ol'), line: el.querySelector('input'), past: [], at: 0 });
    el.querySelector('form').addEventListener('submit', e => { e.preventDefault(); this.run(this.line.value); this.line.value = ''; });
    addEventListener('keydown', e => { if (!KEYS.has(e.code) || e.metaKey || e.ctrlKey || e.altKey || !app.mates && !app.eng?.mode.through && el.hidden) return; e.preventDefault(); if (!e.repeat) this.toggle(); });
    this.line.addEventListener('keydown', e => {
      if (KEYS.has(e.code)) return; e.stopPropagation();   // Esc and the arrows are the menu's otherwise
      if (e.key === 'Escape') this.toggle(false); else if (e.key === 'Tab') { e.preventDefault(); this.line.value = complete(this.line.value, Object.keys(this.tries || {})); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); this.at = Math.max(0, Math.min(this.past.length, this.at + (e.key === 'ArrowUp' ? -1 : 1))); this.line.value = this.past[this.at] || ''; }
    });
  }
  /* the commands of the level that is being played, or null */
  get tries() { const m = this.app.eng?.mode; return m?.through ? m.tries : null; }
  toggle(open = this.el.hidden) {
    if (open === !this.el.hidden) return; if (open) this.from = document.activeElement; this.el.hidden = !open; if (open) { if (!this.log.childElementCount) this.print(`${this.app.mates ? 'Both of you have this console. ' : ''}Type help for all commands`); this.line.focus(); this.log.scrollTop = this.log.scrollHeight; } else { this.line.blur(); if (this.from?.isConnected) this.from.focus({ preventScroll: true }); }
  }
  /* nobody is there any more */
  clear() { this.toggle(false); this.log.replaceChildren(); this.past = []; this.at = 0; }
  print(text, cls = '') { const li = document.createElement('li'); li.textContent = text; li.className = cls; this.log.append(li); while (this.log.childElementCount > MOST) this.log.firstChild.remove(); this.log.scrollTop = this.log.scrollHeight; }
  /* what somebody has changed */
  note(lines, theirs) { for (const l of lines) this.print(`${theirs ? 'Friend' : 'You'}: ${l}`, theirs ? 'theirs' : 'own'); }
  run(text) {
    const { app } = this, { mates } = app, { tries } = this; if (!mates && !tries || !text.trim()) return; if (this.past.at(-1) !== text) this.past.push(text); this.at = this.past.length; this.print(`> ${text}`, 'typed'); if (text.trim().toLowerCase() === 'clear') { this.log.replaceChildren(); return; }
    const done = (name, item) => { const no = app.deed(name, item); if (!no) this.note([`${name}${item === undefined || item === '' ? '' : typeof item === 'string' ? ` ${item}` : ', it is in your pocket'}`], false); return no; };
    if (!mates) { for (const l of command(text, { room: null, live: true, tries, ping: 0, deed: done })) this.print(l); return; }
    for (const l of command(text, { room: mates.room, live: !!mates.fight, tries, ping: mates.met ? mates.ping : 0, map: id => mates.map(id), rule: (id, v) => mates.rule(id, v), reset: () => mates.reset(), start: () => mates.start(), end: () => mates.end(), score: () => mates.score(), deed: done })) this.print(l);
  }
  told(name) { this.print(`Friend ${DEEDS[name]}`, 'theirs'); }
}
