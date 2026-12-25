/* Playing together, seen from the page: the line (net.js), the other player (core/mate.js) and what goes back and forth. The host opens a
   room, chooses the site and deals the seed; the guest comes in with the link `?join=CODE`. Whoever reloads or loses the line comes back
   into the same run. Over `state` go the numbers of pack(), RATE times a second, over `word` what happens once and must not get lost.
   main.js calls beat() in every frame. Notes: notes/together.md */
import { Link, word } from './net.js';
import { Mate, pack } from './core/mate.js';
import { siteOf } from './core/sites.js';
import { freshMatch, merge } from './modes/versus.js';
import { SKINS } from './skins.js';

const RATE = 60, VERSION = 8;
export const TROUBLE = { nobody: 'Nobody answers there yet. Is the page of your friend still open?', blocked: 'You two found each other, but your networks let no direct line through. Trying again…', server: 'The page of your friend cannot be reached. Trying again…', version: 'You two have different versions of the game. Reload both pages.' };
const skinOf = v => Number.isInteger(v) && SKINS[v] ? v : 0, seconds = () => performance.now() / 1000;

export class Together {
  /* app: { settings, start(this): both are there, run }; code: that of the link, or none for the host */
  constructor(app, { code, place }) {
    Object.assign(this, { app, role: code ? 'guest' : 'host', code: code || word(10), place, seed: 1 + Math.floor(Math.random() * 1e9), mate: new Mate(), match: freshMatch(), said: null, up: false, left: false, sent: 0, before: null, lastSkin: null, since: 0 });
    this.link = new Link(this.role, this.code, { open: () => this.open(), down: () => { this.up = false; this.mate.reset(); }, state: t => this.state(t), word: t => this.word(t), trouble: why => { this.said = why; } });
  }
  get host() { return this.role === 'host'; }
  say(q) { return this.link.send('word', JSON.stringify(q)); }
  open() { this.up = true; this.left = false; this.said = null; this.mate.reset(); this.lastSkin = this.app.settings.skin; this.say({ k: 'hello', version: VERSION, skin: this.lastSkin, match: this.match, ...(this.host ? { place: this.place, seed: this.seed } : {}) }); }
  state(text) { try { this.mate.take(JSON.parse(text), seconds()); } catch { /* no packet of ours */ } }
  word(text) {
    let q; try { q = JSON.parse(text); } catch { return; } if (!q || typeof q !== 'object') return; const { mate } = this;
    if (q.k === 'hello') {
      if (q.version !== VERSION) { this.said = 'version'; return; } mate.skin = skinOf(q.skin); merge(this.match, q.match); if (!this.host) { if (!siteOf(q.place) || !Number.isInteger(q.seed)) return; if (this.running && (q.place !== this.place || q.seed !== this.seed)) this.running = false; this.place = siteOf(q.place).id; this.seed = q.seed; } this.ready = true;
    } else if (q.k === 'skin') mate.skin = skinOf(q.skin); else if (q.k === 'score') merge(this.match, q.match); else if (q.k === 'hurt') this.fight?.harmed(q); else if (q.k === 'took') this.fight?.took(q); else if (q.k === 'bot') this.range?.theirs(q); else if (q.k === 'bye') { this.left = true; this.mate.reset(); } else mate.hear(q);
  }
  /* the fight against each other, if this is one */
  get fight() { const m = this.running && this.app.eng?.mode; return m?.versus ? m : null; }
  /* the shooting range, if they are there */
  get range() { const m = this.running && this.app.eng?.mode; return m?.bots ? m : null; }
  /* what the own player has just done */
  tell(events) {
    const t = seconds(); for (const e of events) { if (e.name === 'shot') this.say({ k: 'shot', t, weapon: e.weapon, to: [e.to.x, e.to.y, e.to.z] }); else if (e.name === 'reload') this.say({ k: 'reload', t }); else if (e.name === 'hook') this.say({ k: 'hook', t }); else if (e.name === 'toss') this.say({ k: 'toss', t, i: e.item, at: e.at, v: e.v }); }
  }
  /* once a frame, also in a pause: sends the own state and moves the other one. eng: the run, if there is one; still: it stands. Gives what the other one did */
  beat(eng, { torch, still }) {
    const now = seconds(), dt = Math.min(.1, this.before === null ? 0 : now - this.before); this.before = now; if (!eng) return []; const { mate, app } = this; if (this.up && app.settings.skin !== this.lastSkin) this.say({ k: 'skin', skin: this.lastSkin = app.settings.skin });
    if (this.up && now - this.sent >= .9 / RATE) { this.sent = now; this.link.send('state', JSON.stringify(pack(eng.player, now, { torch, still, life: eng.mode.life, ...mate.reply(now) }))); } return mate.step(dt, now);
  }
  /* what is wrong with the line or the other one, '' if nothing is */
  get trouble() {
    const { mate } = this; if (this.left) return 'Your partner has left'; if (this.said === 'version') return TROUBLE.version; if (!this.up) return this.host ? 'Waiting for your partner' : 'Looking for your partner'; if (mate.away(seconds())) return 'Your partner is away'; return '';
  }
  get ping() { return this.mate.ping === null ? 0 : Math.max(1, Math.round(this.mate.ping * 1000)); }
  /* a line about the other one, for the HUD */
  status() { return this.trouble || (this.ping ? `Together, ${this.ping} ms there and back` : 'Together'); }
  close() { this.say({ k: 'bye' }); const { link } = this; link.over = true; setTimeout(() => link.close(), 150); this.up = false; }   // the last word has to get out
}
