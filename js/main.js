/* The page: one loop that reads the pad, moves the game and draws. In menus the arena is a
   still picture, drawn once, so an open tab does not heat the machine.
   URL: ?fps shows frame times, ?old puts the older buildings (Baths, Station, Lab, Depot) back into “Play alone”. */
import { store } from './store.js';
import { Input } from './input.js';
import { Engine } from './core/engine.js';
import { nextStart } from './core/difficulty.js';
import { Pace } from './core/pace.js';
import { Track } from './modes/track.js';
import { Duel, Dodge } from './modes/duel.js';
import { Hold } from './modes/hold.js';
import { Precise } from './modes/precise.js';
import { Balls } from './modes/balls.js';
import { Turnaround, Circuit, Range } from './modes/drills.js';
import { Rooms } from './modes/rooms.js';
import { Site } from './modes/site.js';
import { SITES, siteOf } from './core/sites.js';
import { PLACES } from './core/plans.js';
import { Free } from './modes/free.js';
import { Versus } from './modes/versus.js';
import { Bout } from './modes/bout.js';
import { Proving } from './modes/proving.js';
import { Field } from './modes/field.js';
import { LEVEL_MODES } from './modes/levels.js';
import { Together, kept } from './together.js';
import { Console } from './console.js';
import { DEEDS } from './core/commands.js';
import { UI, HERE } from './ui.js';
import { Hud } from './hud.js';
import { Scene } from './scene.js';
import { stage } from './stage.js';
import { play, listen, wake, setVolume, setReal, setPlace, setMusic, score, hum } from './audio.js';
import { Mood } from './core/mood.js';
import { Steps } from './steps.js';
import { press, goOn, onLeave, setFull, changing } from './full.js';

const MODES = { track: Track, duel: Duel, hold: Hold, precise: Precise, balls: Balls, turn: Turnaround, circuit: Circuit, range: Range, rooms: Rooms, dodge: Dodge, free: Free }, params = new URLSearchParams(location.search), canvas = document.getElementById('view'), fpsBox = document.getElementById('fps'), hudBox = document.getElementById('hud');
/* strong motor, milliseconds, weak motor */
const RUMBLE = { shot: e => e.weapon ? e.every > .6 ? [1, 130, 1] : [.55, 70, .8] : [.22, 45, .5], kill: e => e.small || e.theirs ? null : [.8, 140, .8], hurt: e => e.head === undefined ? [.9, 160, .7] : [Math.min(1, .3 + e.n / 30), 60 + Math.min(100, e.n * 4), .5], crack: e => e.own ? [1, 220, 1] : null, down: () => [1, 350, 1], toss: () => [.2, 40, .5], swing: () => [.12, 40, .35], hook: () => [.35, 70, .7], hookOn: () => [.15, 30, .5], hookPull: () => [.6, 160, .3], zap: () => [.85, 110, 1], blast: e => e.far < 22 ? [Math.min(1, 1.2 - e.far / 24), 120 + 160 * Math.max(0, 1 - e.far / 12), Math.max(.2, 1 - e.far / 16)] : null, boom: e => e.far < 8 ? [1 - e.far / 9, 180, .5] : null, land: () => [.25, 50, 0], climb: e => e.tall ? [.2, 60, .3] : null, palm: () => [.15, 30, .25] };
let scene = null; try { scene = new Scene(canvas); } catch (e) { if (e.message !== 'no webgl2') throw e; }

/* what a run of a level for two needs to go on after a reload of the page; it stays in this tab. Whose it is, the level sees by itself (modes/level.js: recall) */
const OWN = 'level', own = { get() { try { return JSON.parse(sessionStorage.getItem(OWN)); } catch { return null; } }, set(q) { try { sessionStorage.setItem(OWN, JSON.stringify(q)); } catch { /* then it begins anew */ } } };
const app = {
  settings: store.settings, input: new Input(), eng: null, state: 'menu', still: true, wait: 0, pace: new Pace(),
  behind: null,   // the building the menu shows
  torch: true,   // the flashlight, on until the player turns it off, also in the next run
  get scene() { return scene; },
  wasFull: store.settings.full,
  old: params.has('old'), pick: siteOf(store.last('rooms', 1)[0]?.place)?.id || SITES[0].id,   // which building: the last one
  offers(place) { return SITES.some(s => s.id === place) || this.old && (place === 'any' || PLACES.some(p => p.id === place)); },
  get lit() { return !!scene?.traced(this.state === 'menu' ? this.pick : this.place); },   // the light of the site is traced
  get sharp() { return this.state === 'play' ? this.pace.sharp : 1; },   // a menu is one still frame, it can be sharp
  changed() { store.save(); scene.dress(this.settings.skin); if (this.settings.full !== this.wasFull) setFull(this.wasFull = this.settings.full, true); const m = this.eng?.mode; m?.carry?.(); if (m?.id === 'rooms' && !m.mate) m.diff.level = this.settings.level; setVolume(this.settings.volume); setMusic(this.settings.music); setReal(this.settings.real); if (this.state !== 'play') this.still = true; },
  /* place: a site, a range or a test map (those are no choice of a building and are not kept) or, with ?old, one of the older buildings or 'any' for a new one of them every time; left out, the last choice stays; what the menu does not offer becomes the first site */
  start(id, place) {
    this.part();
    if (!this.input.raw) { ui.check(); return; } const { range, trial } = id === 'rooms' && siteOf(place) || {}, through = id === 'rooms' && LEVEL_MODES[place]; if (range || trial || through) this.place = place; else { if (place) this.pick = place; if (id === 'rooms') { if (!this.offers(this.pick)) this.pick = SITES[0].id; const other = PLACES.filter(p => p.id !== this.place); this.place = this.pick !== 'any' ? this.pick : other[Math.floor(Math.random() * other.length)].id; } }
    const runs = store.last('track', 6), counts = {}; for (const r of runs) for (const [a, v] of Object.entries(r.tax.acts)) counts[a] = (counts[a] || 0) + v.n;
    this.mood = new Mood(); this.eng = new Engine(this.settings); new (through || (range ? Proving : id === 'rooms' && siteOf(this.place) ? siteOf(this.place).pack ? Field : Site : MODES[id]))(this.eng, { level: id === 'rooms' ? this.settings.level : nextStart(store.levels[id] ?? (id === 'balls' ? store.levels.precise : ['turn', 'circuit', 'range'].includes(id) ? store.levels.balls : 0)), counts, place: this.place }); scene.reset(); this.go(); this.wait = 0;
  },
  /* the music: a piece of its own for the menu, in a building what fits the moment. Without any: the exercises, the range, and two against each other, who listen for steps; a contest says itself when there is time for some */
  mood: new Mood(), tune: null,
  sing(dt) {
    const m = this.eng?.mode; if (this.state === 'play') { if (this.wait <= 0) this.tune = m.bout ? m.song : m.id !== 'rooms' || m.versus || siteOf(this.place)?.range ? null : this.mood.after(dt, m.theme); } else if (this.state !== 'pause') this.tune = 'menu';
    score(this.tune, this.state === 'pause');
  },
  /* the same once more */
  restart() { const { range, trial } = this.eng.level?.plan || {}; this.start(this.eng.mode.id, range || trial || this.eng.mode.through ? this.place : undefined); },
  /* playing together: a lobby is opened here ({ role: 'host' }), or one is entered with the code its password gave ({ role: 'guest', code }) */
  mates: null,
  meet(o) { this.part(); this.pick = siteOf(this.pick)?.id || SITES[0].id; this.mates = new Together(this, { place: this.pick, ...o }); this.lobby(); },
  /* no longer together */
  part() { if (!this.mates) return; this.mates.close(); this.mates = null; typed.clear(); if (this.eng) this.eng.mate = null; },
  /* the lobby, with no run behind it */
  lobby() { if (this.mates.running) { this.mates.running = 0; this.mates.mate.reset(); } this.state = 'menu'; this.eng = null; this.stop(); document.body.classList.remove('lit'); ui.lobby(this.mates); },
  /* the run both have agreed on begins, or somebody is back in it. A friend may also come later */
  both() {
    const { mates } = this, { room: { run: { place, seed }, rules }, mate, host } = mates; if (mates.running) mate.reset(); mates.running = seed; this.place = place; if (SITES.some(s => s.id === place)) this.pick = place;
    this.mood = new Mood(); this.eng = new Engine(this.settings); new (LEVEL_MODES[place] || (siteOf(place).range ? Proving : siteOf(place).bout && rules.bout ? Bout : Versus))(this.eng, { place, seed, side: host ? -1 : 1, mate, rules, status: () => mates.trouble, ping: () => mates.ping, match: mates.match, say: q => mates.say(q), show: q => mates.show(q), keep: own }); scene.reset(); this.go(); this.wait = 0;
  },
  /* one of the two has changed something: `lines` say what */
  agreed(was, { rules, place }, theirs, lines) {
    if (rules !== was.rules) this.mates?.fight?.obey(rules); if (!this.eng && SITES.some(s => s.id === place)) this.pick = place; typed.note(lines, theirs); if (this.state === 'play' && lines.length) hud.say(`${theirs ? 'Friend: ' : ''}${lines.slice(0, 2).join(', ')}`, 'info', 2.2);
  },
  told(name) { typed.told(name); if (this.state === 'play') hud.say(`Your friend ${DEEDS[name]}`, 'info', 1.6); },
  go() { scene.dress(this.settings.skin); scene.ready(); ui.hide(); goOn(); this.behind = null; document.body.classList.add('lit');   // whoever is still being made is waited for in frame()
    hudBox.hidden = false; document.body.classList.add('play'); this.state = 'play'; this.pace.start(this.eng.level ? 'rooms' : 'pool'); setPlace(this.eng.mode.id === 'rooms' ? this.place : 'pool'); },
  stop() { hudBox.hidden = true; document.body.classList.remove('play'); this.still = true; setPlace(null); },
  /* something the console or a button does to the run, alone or for both; gives a line if it cannot be done */
  deed(name, item) { return this.mates ? this.mates.deed(name, item) : this.eng?.mode.through ? this.eng.mode.deed(name, item) : 'Only during a run'; },
  pause(why) { if (this.state !== 'play') return; this.state = 'pause'; this.stop(); ui.pause(this.eng.mode.id, why, !!this.mates); ui.settle(); },
  paused() { ui.pause(this.eng.mode.id, '', !!this.mates); },
  resume() { if (!this.input.raw) return; this.eng.mode.heal?.relax(); this.go(); this.wait = 1; },
  /* to: the screen after it, 'menu', 'solo' or 'training' */
  quit(to = 'menu') { this.part(); this.state = 'menu'; this.eng = null; this.stop(); document.body.classList.remove('lit'); ui[to](); },
  /* a level that is played through once: what it was like, for both */
  through() { this.state = 'results'; this.stop(); play({ name: 'end' }); ui.through(this.eng.mode.result(), this.mates, this.eng.mode.outro); ui.settle(); },
  finish() { const m = this.eng.mode, run = { at: Date.now(), ...m.result() }; if (m.id !== 'rooms') store.levels[m.id] = m.diff.level; store.addRun(run); this.state = 'results'; this.stop(); play({ name: 'end' }); ui.results(run); ui.settle(); },
};
const ui = new UI(app), hud = new Hud(), typed = app.console = new Console(app), stages = {}, back = document.getElementById('back');

/* The picture behind the menu: the chosen building with the player in it (stage.js). Until its light is traced a photograph of the same
   view stands in for it (backs/, tools/backs.mjs), and the building comes in softly over that. */
function behind() {
  const place = siteOf(app.pick)?.id || app.behind || SITES[0].id; if (app.behind === place && back.dataset.place === place) return;
  if (back.dataset.place !== place) { back.dataset.place = place; back.style.backgroundImage = `url(backs/${place}.jpg)`; }
  const there = scene.r.people.done && scene.traced(place); document.body.classList.toggle('lit', there); if (!there || app.behind === place) return;
  stages[place] ??= stage(place, app.settings); scene.reset(); app.behind = place; app.still = true;
}
function still() {
  size(); if (app.eng) scene.draw(app.eng, 1, { torch: app.torch }); else if (app.behind) { const eng = stages[app.behind].fit(app.settings); scene.draw(eng, 1, { torch: false, lights: eng.lamp() }); }
}
/* how many pixels are lit at most: a big screen gets a coarser picture, the letters over it stay sharp.
   Meant for 100 frames a second on a 4K screen with an M5: a frame has 10 ms, and nearly all of it goes by the pixel */
const PIXELS = { rooms: [.85e6, 1.05e6, 1.8e6, 8.3e6], pool: [1.5e6, 2e6, 2.6e6, 8.3e6] };   // the last one, Ultra, is for a card far stronger than that: all of 4K
function size() { if (scene) { const most = PIXELS[app.eng?.level ? 'rooms' : 'pool'][app.settings.detail], k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(most / (innerWidth * innerHeight))); scene.r.size(innerWidth * k, innerHeight * k, app.sharp); } }
addEventListener('resize', () => { app.still = true; }); document.addEventListener('visibilitychange', () => { if (document.hidden) app.pause('The tab was hidden.'); app.still = true; });
const blurred = () => { if (changing()) setTimeout(blurred, 200); else if (!document.hasFocus()) lost(); }, lost = () => app.pause('The window lost focus, and the browser only reads the gamepad in a focused window.'); addEventListener('blur', () => changing() ? blurred() : lost()); onLeave(() => app.pause());
/* The graphics card has dropped everything. Mostly the browser gives it back at once and the picture is made anew; if it does not, only a reload helps, and the page says so */
const RESET = 'The graphics card reset the picture.', PATIENCE = 3000; let dead = 0;   // since when there is no picture
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = performance.now(); app.pause(RESET); });
canvas.addEventListener('webglcontextrestored', () => { scene = new Scene(canvas); scene.dress(app.settings.skin); app.behind = null; app.still = true; dead = 0; ui.found(); });
addEventListener('keydown', e => { if (e.key === 'Escape') app.state === 'play' ? app.pause() : ui.back?.(); else if (e.key?.startsWith('Arrow') && app.state !== 'play') { const k = e.key.slice(5).toLowerCase(); if (document.activeElement?.type !== 'range' || k === 'up' || k === 'down') { e.preventDefault(); const lock = ui.lock; ui.lock = false; ui.calm = 0; ui.stale = null; ui.nav([k], 0, {}); ui.lock = lock; } } });

const IDLE = { lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] };
const SOON = performance.now() + 350;   // the menu first, then the light of the chosen site
let last = performance.now(); const steps = new Steps();
function frame(now) {
  requestAnimationFrame(frame); const real = (now - last) / 1000, dt = Math.min(.1, Math.max(0, real)); last = now; app.sing(dt); app.input.poll(dt); const { input } = app; if (input.touched) { wake(); press(); }
  if (app.mates) { const { mates } = app, seed = mates.room.run?.seed || 0; if (seed !== mates.running && mates.known) { if (!seed) app.lobby(); else if (input.raw) app.both(); } done(mates.beat(mates.running ? app.eng : null, { torch: app.torch, still: app.state !== 'play' }), mates.mate); }
  if (dead) { app.pause(RESET); if (now - dead > PATIENCE && ui.name !== 'gone') ui.gone(!!app.mates); }
  if (app.state === 'play') {
    if (!input.raw) app.pause('Gamepad connection lost.'); else if (input.pressed.includes('pause')) app.pause();
    else if (!scene.ready()) hud.say('Getting ready', 'info', .1);   // started right after the page was opened: the countdown waits for a moment
    else {
      const { eng } = app, own = !!eng.mode.bag; if (own) for (const n of input.arrows) n === 'shut' ? eng.mode.shut() : eng.mode.browse(n);   // the inventory is open: nothing else hears the pad
      if (!own && input.pressed.includes('light') && eng.level?.zones && eng.player.down <= 0) { app.torch = !app.torch; play({ name: 'light', on: app.torch }); }
      if (app.wait > 0) app.wait -= dt; else eng.frame(dt, { ...input.sticks, held: input.held, pressed: input.pressed.filter(a => a !== 'light') });
      listen(eng.player.p, eng.player.yaw); if (eng.mode.hums) hum(eng.mode.hums()); app.mates?.tell(eng.events); for (const e of eng.events.splice(0)) { scene.event(e); hud.event(e, eng.mode); play(e); app.mood.hear(e); const r = app.settings.rumble && RUMBLE[e.name]?.(e); if (r) input.rumble(...r); }
      if (eng.mode.over) eng.mode.through ? app.through() : app.finish(); else { size(); scene.draw(eng, dt, { torch: app.torch }); steps.after(eng, scene).forEach(play); hud.draw(eng, dt, input, app.wait); show(app.pace.play(real * 1000)); }
    }
  } else { const { eng } = app; if (eng?.mode?.through && eng.mode.mate && !eng.mode.over && app.wait <= 0) { eng.frame(dt, IDLE); eng.events.length = 0; }   // what is shared goes on: the friend is still in there
    const next = app.mates?.room.place || app.pick; if (scene && !dead && now > SOON && scene.wants(next) && scene.prepare(next)) app.still = true; if (scene && !dead && app.state === 'menu') behind(); app.pace.rest(real * 1000); ui.nav(input.nav, dt, input.navHeld); ui.tick?.(dt); if (app.still && scene && !dead && app.state !== 'play') { app.still = false; still(); } }
}
/* does a bullet from a to b pass close by this head? */
function near(p, a, b) { const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, l = d.x * d.x + d.y * d.y + d.z * d.z || 1, q = { x: p.x - a.x, y: p.y + 1.6 - a.y, z: p.z - a.z }, k = Math.max(0, Math.min(1, (q.x * d.x + q.y * d.y + q.z * d.z) / l)), off = Math.hypot(q.x - d.x * k, q.y - d.y * k, q.z - d.z * k); return off > .35 && off < 1.05; }
/* what the other player has done: a shot sounds like one of an enemy, from their side */
function done(deeds, by) {
  if (app.state !== 'play') return; const me = app.eng.player.p, at = { x: by.p.x, y: by.p.y + 1.4, z: by.p.z }, far = Math.hypot(at.x - me.x, at.y - me.y, at.z - me.z);
  for (const d of deeds) { if (d.k === 'shot') { scene.event({ name: 'mateShot', by, to: d.to, weapon: d.weapon }); play({ name: 'foeShot', weapon: d.weapon, at, far }); if (app.eng.mode.versus && near(me, at, d.to)) play({ name: 'whiz', at: { x: me.x + (at.x - me.x) / far * .5, y: me.y + 1.6, z: me.z + (at.z - me.z) / far * .5 } }); } else if (d.k === 'reload') play({ name: 'foeReload', at, far }); else if (d.k === 'hook') play({ name: 'mateHook', at, far }); else if (d.k === 'toss') app.eng.mode.lob(d); }
}
function show(r) { if (r && params.has('fps')) { fpsBox.hidden = false; fpsBox.textContent = `${Math.round(1000 / r.mid)} fps of ${Math.round(1000 / app.pace.turn)}, worst frame ${dec1(r.worst)} ms, missed ${r.missed}, sharpness ${Math.round(r.sharp * 100)}%`; } }
const dec1 = v => v.toFixed(1);
if (scene) { scene.dress(app.settings.skin); setVolume(app.settings.volume); setMusic(app.settings.music); setReal(app.settings.real); setFull(app.settings.full); window.trainer = app; 
  /* back in the lobby after a reload; from outside comes only a friend with a password */
  const was = kept(); if (was) app.meet(was); else if (HERE) ui.menu(); else ui.friend(); requestAnimationFrame(frame); }
else { const p = document.createElement('p'); p.className = 'sign side'; p.textContent = 'This browser has no WebGL2, and the arena needs it. Open the page in a recent Chrome, Firefox or Safari.'; document.getElementById('ui').append(p); }
