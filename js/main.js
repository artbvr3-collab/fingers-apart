/* The page: one loop that reads the pad, moves the game and draws. In menus the arena is a
   still picture, drawn once, so an open tab does not heat the machine.
   URL: ?fps shows frame times, ?old puts the older buildings (Baths, Station, Lab, Depot) back into the menu. */
import { store } from './store.js';
import { Input } from './input.js';
import { Engine } from './core/engine.js';
import { nextStart } from './core/difficulty.js';
import { rng } from './core/util.js';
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
import { UI } from './ui.js';
import { Hud } from './hud.js';
import { Scene } from './scene.js';
import { play, setVolume, setReal, setHits, setPlace } from './audio.js';

const MODES = { track: Track, duel: Duel, hold: Hold, precise: Precise, balls: Balls, turn: Turnaround, circuit: Circuit, range: Range, rooms: Rooms, dodge: Dodge, free: Free }, params = new URLSearchParams(location.search), canvas = document.getElementById('view'), fpsBox = document.getElementById('fps'), hudBox = document.getElementById('hud');
/* strong motor, milliseconds, weak motor */
const RUMBLE = { shot: e => e.weapon ? e.every > .6 ? [1, 130, 1] : [.55, 70, .8] : [.22, 45, .5], kill: e => e.small ? null : [.8, 140, .8], hurt: e => e.head === undefined ? [.9, 160, .7] : [Math.min(1, .3 + e.n / 30), 60 + Math.min(100, e.n * 4), .5], crack: e => e.own ? [1, 220, 1] : null, down: () => [1, 350, 1], toss: () => [.2, 40, .5], blast: e => e.far < 22 ? [Math.min(1, 1.2 - e.far / 24), 120 + 160 * Math.max(0, 1 - e.far / 12), Math.max(.2, 1 - e.far / 16)] : null, boom: e => e.far < 8 ? [1 - e.far / 9, 180, .5] : null, land: () => [.25, 50, 0] };
let scene = null; try { scene = new Scene(canvas); } catch (e) { if (e.message !== 'no webgl2') throw e; }

const app = {
  settings: store.settings, input: new Input(), eng: null, state: 'menu', still: true, wait: 0, pace: new Pace(),
  torch: true,   // the flashlight, on until the player turns it off, also in the next run
  get scene() { return scene; },
  old: params.has('old'), pick: siteOf(store.last('rooms', 1)[0]?.place)?.id || SITES[0].id,   // which building: the last one
  offers(place) { return !!siteOf(place) || this.old && (place === 'any' || PLACES.some(p => p.id === place)); },
  get lit() { return !!scene?.traced(this.state === 'menu' ? this.pick : this.place); },   // the light of the site is traced
  get sharp() { return this.state === 'play' ? this.pace.sharp : 1; },   // a menu is one still frame, it can be sharp
  changed() { store.save(); scene.dress(this.settings.skin); const m = this.eng?.mode; if (m?.id === 'rooms') m.diff.level = this.settings.level; setVolume(this.settings.volume); setReal(this.settings.real); setHits(this.settings.hits); if (this.state !== 'play') this.still = true; },
  /* place: a site or, with ?old, one of the older buildings or 'any' for a new one of them every time; left out, the last choice stays; what the menu does not offer becomes the first site */
  start(id, place) {
    if (!this.input.raw) { ui.check(); return; } if (place) this.pick = place; if (id === 'rooms') { if (!this.offers(this.pick)) this.pick = SITES[0].id; const other = PLACES.filter(p => p.id !== this.place); this.place = this.pick !== 'any' ? this.pick : other[Math.floor(Math.random() * other.length)].id; }
    const runs = store.last('track', 6), counts = {}; for (const r of runs) for (const [a, v] of Object.entries(r.tax.acts)) counts[a] = (counts[a] || 0) + v.n;
    this.eng = new Engine(this.settings); new (id === 'rooms' && siteOf(this.place) ? Site : MODES[id])(this.eng, { level: id === 'rooms' ? this.settings.level : nextStart(store.levels[id] ?? (id === 'balls' ? store.levels.precise : ['turn', 'circuit', 'range'].includes(id) ? store.levels.balls : 0)), counts, place: this.place }); scene.reset(); this.go(); this.wait = 0;
  },
  go() { scene.dress(this.settings.skin); scene.ready(); ui.hide();   // whoever is still being made is waited for in frame()
    hudBox.hidden = false; document.body.classList.add('play'); this.state = 'play'; this.pace.start(this.eng.level ? 'rooms' : 'pool'); setPlace(this.eng.mode.id === 'rooms' ? this.place : 'pool'); },
  stop() { hudBox.hidden = true; document.body.classList.remove('play'); this.still = true; setPlace(null); },
  pause(why) { if (this.state !== 'play') return; this.state = 'pause'; this.stop(); ui.pause(this.eng.mode.id, why); ui.settle(); },
  resume() { if (!this.input.raw) return; this.eng.mode.heal?.relax(); this.go(); this.wait = 1; },
  quit() { this.state = 'menu'; this.eng = null; this.stop(); ui.menu(); },
  finish() { const m = this.eng.mode, run = { at: Date.now(), ...m.result() }; if (m.id !== 'rooms') store.levels[m.id] = m.diff.level; store.addRun(run); this.state = 'results'; this.stop(); play({ name: 'end' }); ui.results(run); ui.settle(); },
};
const ui = new UI(app), hud = new Hud(), stage = poster();

/* the picture behind the menu: a real moment of the game, always the same one */
function poster() {
  const eng = new Engine({ ...store.settings, fov: 50.5 }); new Free(eng, { rand: rng(11) }); const s = { lx: .5, ly: -1, rx: 0, ry: 0, held: {}, pressed: ['sprint'] };
  for (let i = 0; i < 52; i++) { eng.frame(1 / 60, s); s.pressed = []; }
  const view = eng.view.bind(eng); eng.view = () => { const v = view(), wide = innerWidth > 900, x = v.p.x - (wide ? 3.1 : 1), z = v.p.z + 3.5, f = [.14, -.03, -1], l = Math.hypot(...f); return { ...v, cam: { x, y: 1.55, z, far: 3, f: { x: f[0] / l, y: f[1] / l, z: f[2] / l } } }; };
  Object.assign(eng.enemy.p, { x: eng.player.p.x + 1.7, z: eng.player.p.z - 5.5 }); eng.enemy.p.y = 0; eng.prev.ref = null; return eng;
}
/* how many pixels are lit at most: a big screen gets a coarser picture, the letters over it stay sharp.
   Meant for 100 frames a second on a 4K screen with an M5: a frame has 10 ms, and nearly all of it goes by the pixel */
const PIXELS = { rooms: [.85e6, 1.05e6, 1.8e6], pool: [1.5e6, 2e6, 2.6e6] };
function size() { if (scene) { const most = PIXELS[app.eng?.level ? 'rooms' : 'pool'][app.settings.detail], k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(most / (innerWidth * innerHeight))); scene.r.size(innerWidth * k, innerHeight * k, app.sharp); } }
addEventListener('resize', () => { app.still = true; }); document.addEventListener('visibilitychange', () => { if (document.hidden) app.pause('The tab was hidden.'); app.still = true; }); addEventListener('blur', () => app.pause('The window lost focus, and the browser only reads the gamepad in a focused window.'));
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); app.pause('The graphics card reset the picture.'); }); canvas.addEventListener('webglcontextrestored', () => { scene = new Scene(canvas); scene.dress(app.settings.skin); app.still = true; });
addEventListener('keydown', e => { if (e.key === 'Escape') app.state === 'play' ? app.pause() : ui.back?.(); else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (document.activeElement?.type !== 'range') { e.preventDefault(); const lock = ui.lock; ui.lock = false; ui.calm = 0; ui.stale = null; ui.nav([e.key === 'ArrowDown' ? 'down' : 'up'], 0, {}); ui.lock = lock; } } });

const SOON = performance.now() + 350;   // the menu first, then the light of the chosen site
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const real = (now - last) / 1000, dt = Math.min(.1, Math.max(0, real)); last = now; app.input.poll(dt); const { input } = app;
  if (app.state === 'play') {
    if (!input.raw) app.pause('Gamepad connection lost.'); else if (input.pressed.includes('pause')) app.pause();
    else if (!scene.ready()) hud.say('Getting ready', 'info', .1);   // started right after the page was opened: the countdown waits for a moment
    else {
      const { eng } = app; if (input.pressed.includes('light') && eng.level?.zones && eng.player.down <= 0) { app.torch = !app.torch; play({ name: 'light', on: app.torch }); }
      if (app.wait > 0) app.wait -= dt; else eng.frame(dt, { ...input.sticks, held: input.held, pressed: input.pressed.filter(a => a !== 'light') });
      for (const e of eng.events.splice(0)) { scene.event(e); hud.event(e, eng.mode); play(e); const r = app.settings.rumble && RUMBLE[e.name]?.(e); if (r) input.rumble(...r); }
      if (eng.mode.over) app.finish(); else { size(); scene.draw(eng, dt, { torch: app.torch }); hud.draw(eng, dt, input, app.wait); show(app.pace.play(real * 1000)); }
    }
  } else { if (scene && now > SOON && scene.wants(app.pick) && scene.prepare(app.pick)) app.still = true; app.pace.rest(real * 1000); ui.nav(input.nav, dt, input.navHeld); ui.tick?.(dt); if (app.still && scene && app.state !== 'play') { app.still = false; size(); scene.draw(app.eng || stage, 1, { torch: app.torch }); } }
}
function show(r) { if (r && params.has('fps')) { fpsBox.hidden = false; fpsBox.textContent = `${Math.round(1000 / r.mid)} fps of ${Math.round(1000 / app.pace.turn)}, worst frame ${dec1(r.worst)} ms, missed ${r.missed}, sharpness ${Math.round(r.sharp * 100)}%`; } }
const dec1 = v => v.toFixed(1);
if (scene) { scene.dress(app.settings.skin); setVolume(app.settings.volume); setReal(app.settings.real); setHits(app.settings.hits); ui.menu(); window.trainer = app; requestAnimationFrame(frame); }
else { const p = document.createElement('p'); p.className = 'sign side'; p.textContent = 'This browser has no WebGL2, and the arena needs it. Open the page in a recent Chrome, Firefox or Safari.'; document.getElementById('ui').append(p); }
