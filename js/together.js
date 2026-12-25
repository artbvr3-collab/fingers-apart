/* Playing together, seen from the page: the line (net.js), what the two have agreed on (core/room.js), the other player (core/mate.js) and
   what goes back and forth. The host opens a lobby and gets a password for the friend, who comes in with it; from then on both may do the
   same: choose the map, set the rules, start and end a run. Whoever reloads or loses the line comes back into the same lobby or run; what is
   needed for that stays in this tab (sessionStorage). Over `state` go the numbers of pack(), RATE times a second, over `word` what happens
   once and must not get lost. main.js calls beat() in every frame. Notes: notes/together.md */
import { Link, word } from './net.js';
import { Mate, pack } from './core/mate.js';
import { freshRoom, changed, newer, roomOf, choose, freshRules, news } from './core/room.js';
import { DEEDS } from './core/commands.js';
import { freshMatch, merge } from './modes/versus.js';
import { SKINS } from './skins.js';

const RATE = 60, VERSION = 13, PULSE = 1000, KEY = 'fingers-apart-room';   // packets a second; both need the same version, raise it with every change of packets or of the rules of a run; ms between two signs of life
export const TROUBLE = { nobody: 'Nobody answers there yet. Is the page of your friend still open?', blocked: 'You two found each other, but your networks let no direct line through. Trying again…', server: 'The page of your friend cannot be reached. Trying again…', version: 'You two have different versions of the game. Reload both pages.' };
const skinOf = v => Number.isInteger(v) && SKINS[v] ? v : 0, seconds = () => performance.now() / 1000;
/* the room this tab was in before a reload, or null */
export function kept() { try { const q = JSON.parse(sessionStorage.getItem(KEY)); return ['host', 'guest'].includes(q?.role) && /^[a-z0-9]{8,16}$/.test(q.code) ? q : null; } catch { return null; } }
const keep = q => { try { q ? sessionStorage.setItem(KEY, JSON.stringify(q)) : sessionStorage.removeItem(KEY); } catch { /* then a reload needs a new password */ } };

export class Together {
  /* app: { settings, eng, agreed(was, now, theirs): something has been changed, told(name): what the other one did with the console }; code: the guest's, for the password; key: only of a host who comes back */
  constructor(app, { role, code = word(10), key, place }) {
    Object.assign(this, { app, role, code, room: freshRoom(role, place), known: role === 'host', running: 0, mate: new Mate(), match: freshMatch(), said: null, up: false, met: false, left: false, sent: 0, before: null, lastSkin: null, trip: null, last: null });
    this.link = new Link(role, code, { open: () => this.open(), down: () => { this.up = this.met = false; this.last = this.trip = null; this.mate.reset(); }, state: t => this.state(t), word: t => this.word(t), trouble: why => { this.said = why; } }, key);
    keep({ role, code, key: this.link.key }); this.pulse = setInterval(() => { if (this.up) this.say({ k: 'here', t: seconds(), ...(this.last ? { echo: this.last.t, held: seconds() - this.last.at } : {}) }); }, PULSE);   // a timer goes on in a hidden tab, frames do not
  }
  get host() { return this.role === 'host'; }
  /* the password for the friend, '' while there is none */
  get pass() { return this.host ? this.link.pass : ''; }
  say(q) { return this.link.send('word', JSON.stringify(q)); }
  /* a picture of what moves in a level for two: the next one replaces it, so it may get lost */
  show(q) { if (this.up) this.link.send('state', JSON.stringify(q)); }
  open() { this.up = true; this.left = false; this.said = null; this.mate.reset(); this.lastSkin = this.app.settings.skin; this.say({ k: 'hello', version: VERSION, skin: this.lastSkin, match: this.match, room: this.room }); }
  state(text) { let q; try { q = JSON.parse(text); } catch { return; } if (Array.isArray(q)) this.mate.take(q, seconds()); else if (q?.y === 1 && this.met) this.fight?.seen?.(q); }
  word(text) {
    let q; try { q = JSON.parse(text); } catch { return; } if (!q || typeof q !== 'object') return; const { mate } = this;
    if (q.k === 'hello') { if (q.version !== VERSION) { this.said = 'version'; return; } mate.skin = skinOf(q.skin); this.hear(q.room); merge(this.match, q.match); this.known = this.met = true; this.fight?.joined?.(); }
    else if (!this.met) return;   // another version of the game
    else if (q.k === 'here') { if (Number.isFinite(q.t)) this.last = { t: q.t, at: seconds() }; const trip = seconds() - q.echo - q.held; if (trip >= 0 && trip < 5) this.trip = trip; }
    else if (q.k === 'room') this.hear(q.room); else if (q.k === 'skin') mate.skin = skinOf(q.skin); else if (q.k === 'score') merge(this.match, q.match); else if (q.k === 'hurt') this.fight?.harmed(q); else if (q.k === 'took') this.fight?.took(q); else if (q.k === 'level' || q.k === 'bout') { if (this.fight && !!this.fight.bout === (q.k === 'bout')) this.fight.heard?.(q); } else if (q.k === 'bot') this.range?.theirs(q);
    else if (q.k === 'did') { if (Object.hasOwn(DEEDS, q.name)) { this.app.told(q.name); if (q.name === 'bring') this.fight?.deed('goto'); } } else if (q.k === 'bye') { this.left = true; mate.reset(); } else mate.hear(q);
  }

  /* ---- what both may change ---- */
  hear(q) { const room = roomOf(q); if (room && newer(this.room, room)) this.take(room, true); }
  take(room, theirs) { const was = this.room; this.room = room; if (room.round > this.match.n) Object.assign(this.match, { n: room.round, host: 0, guest: 0 }); this.app.agreed(was, room, theirs, news(was, room)); }
  change(patch) { this.take(changed(this.room, this.role, patch), false); this.say({ k: 'room', room: this.room }); }
  map(place) { if (place !== this.room.place) this.change(choose(this.room, place)); }
  rule(id, value) { if (this.room.rules[id] !== value) this.change({ rules: { ...this.room.rules, [id]: value } }); }
  reset() { this.change({ rules: freshRules() }); }
  /* on the chosen map, for both, wherever they are */
  start() { this.change({ round: this.match.n + 1, run: { place: this.room.place, seed: 1 + Math.floor(Math.random() * 1e9) } }); }
  end() { if (this.room.run) this.change({ run: null }); }
  score() { this.change({ round: this.match.n + 1 }); }
  /* something in the own run; gives a line if it cannot be done */
  deed(name, item) { const { fight } = this; if (!fight) return 'Only during a run'; const no = fight.deed(name, item); if (!no) this.say({ k: 'did', name }); return no; }

  /* the run of the two, if there is one */
  get fight() { const m = this.running && this.app.eng?.mode; return m?.mate ? m : null; }
  /* the shooting range, if they are there */
  get range() { const m = this.fight; return m?.bots ? m : null; }
  /* what the own player has just done */
  tell(events) {
    const t = seconds(); for (const e of events) { if (e.name === 'shot') this.say({ k: 'shot', t, weapon: e.weapon, to: [e.to.x, e.to.y, e.to.z] }); else if (e.name === 'reload') this.say({ k: 'reload', t }); else if (e.name === 'hook') this.say({ k: 'hook', t }); else if (e.name === 'toss') this.say({ k: 'toss', t, i: e.item, at: e.at, v: e.v }); }
  }
  /* once a frame, also in a pause: sends the own state and moves the other one. eng: the run, if there is one; still: it stands. Gives what the other one did */
  beat(eng, { torch, still }) {
    const now = seconds(), dt = Math.min(.1, this.before === null ? 0 : now - this.before); this.before = now; const { mate, app } = this; if (this.up && app.settings.skin !== this.lastSkin) this.say({ k: 'skin', skin: this.lastSkin = app.settings.skin }); if (!eng) return [];
    if (this.up && now - this.sent >= .9 / RATE) { this.sent = now; this.link.send('state', JSON.stringify(pack(eng.player, now, { torch, still, life: eng.mode.life, ...mate.reply(now) }))); } return mate.step(dt, now);
  }
  /* what is wrong with the line, '' if they are both here */
  get missing() { if (this.said === 'version') return TROUBLE.version; if (this.left) return 'Your friend has left'; if (!this.met) return this.host ? 'Waiting for your friend' : 'Looking for your friend'; return ''; }
  /* the same for somebody in a run, who may still want to let the friend in */
  get trouble() { const { missing, pass } = this; return missing ? pass && this.said !== 'version' ? `${missing}, password ${spaced(pass)}` : missing : this.mate.away(seconds()) ? 'Your friend is away' : ''; }
  get ping() { const s = this.mate.ping ?? this.trip; return s === null ? 0 : Math.max(1, Math.round(s * 1000)); }
  close() { this.say({ k: 'bye' }); keep(null); clearInterval(this.pulse); const { link } = this; link.over = true; setTimeout(() => link.close(), 150); this.up = this.met = false; }   // the last word has to get out
}
export const spaced = pass => `${pass.slice(0, 3)} ${pass.slice(3)}`;
