/* The page: one loop that reads the pad, moves the game and draws. In menus the arena is a
   still picture, drawn once, so an open tab does not heat the machine.
   URL: ?fps shows frame times. */
import { store } from './store.js';
import { Input } from './input.js';
import { Engine } from './core/engine.js';
import { nextStart } from './core/difficulty.js';
import { rng } from './core/util.js';
import { Track } from './modes/track.js';
import { Duel, Dodge } from './modes/duel.js';
import { Hold } from './modes/hold.js';
import { Precise } from './modes/precise.js';
import { Balls } from './modes/balls.js';
import { Rooms } from './modes/rooms.js';
import { PLACES } from './core/plans.js';
import { Free } from './modes/free.js';
import { UI } from './ui.js';
import { Hud } from './hud.js';
import { Scene } from './scene.js';
import { play, setVolume } from './audio.js';

const MODES = { track: Track, duel: Duel, hold: Hold, precise: Precise, balls: Balls, rooms: Rooms, dodge: Dodge, free: Free }, params = new URLSearchParams(location.search), canvas = document.getElementById('view'), fpsBox = document.getElementById('fps'), hudBox = document.getElementById('hud');
/* strong motor, milliseconds, weak motor */
const RUMBLE = { shot: e => e.weapon ? [.55, 70, .8] : [.22, 45, .5], kill: e => e.small ? null : [.8, 140, .8], hurt: e => e.head === undefined ? [.9, 160, .7] : [Math.min(1, .3 + e.n / 30), 60 + Math.min(100, e.n * 4), .5], crack: e => e.own ? [1, 220, 1] : null, down: () => [1, 350, 1], boom: e => e.far < 8 ? [1 - e.far / 9, 180, .5] : null, land: () => [.25, 50, 0] };
let scene = null; try { scene = new Scene(canvas); } catch (e) { if (e.message !== 'no webgl2') throw e; }

const app = {
  settings: store.settings, input: new Input(), eng: null, state: 'menu', still: true, wait: 0, sharp: 1, times: [],
  changed() { store.save(); setVolume(this.settings.volume); if (this.state !== 'play') this.still = true; },
  /* place: a building of the rooms, 'any' for a new one every time; left out, the last choice stays */
  start(id, place) {
    if (!this.input.raw) { ui.check(); return; } if (place) this.pick = place; if (id === 'rooms') { const other = PLACES.filter(p => p.id !== this.place); this.place = this.pick && this.pick !== 'any' ? this.pick : other[Math.floor(Math.random() * other.length)].id; }
    const runs = store.last('track', 6), counts = {}; for (const r of runs) for (const [a, v] of Object.entries(r.tax.acts)) counts[a] = (counts[a] || 0) + v.n;
    this.eng = new Engine(this.settings); new MODES[id](this.eng, { level: nextStart(store.levels[id] ?? (id === 'balls' ? store.levels.precise : id === 'rooms' ? store.levels.balls * .5 : 0)), counts, place: this.place }); scene.reset(); this.go(); this.wait = 0;
  },
  go() { ui.hide(); hudBox.hidden = false; document.body.classList.add('play'); this.state = 'play'; this.sharp = 1; this.quiet = this.raised = 0; this.times.length = 0; },
  stop() { hudBox.hidden = true; document.body.classList.remove('play'); this.still = true; },
  pause(why) { if (this.state !== 'play') return; this.state = 'pause'; this.stop(); ui.pause(this.eng.mode.id, why); ui.settle(); },
  resume() { if (!this.input.raw) return; this.go(); this.wait = 1; },
  quit() { this.state = 'menu'; this.eng = null; this.stop(); ui.menu(); },
  finish() { const m = this.eng.mode, run = { at: Date.now(), ...m.result() }; store.levels[m.id] = m.diff.level; store.addRun(run); this.state = 'results'; this.stop(); play({ name: 'end' }); ui.results(run); ui.settle(); },
};
const ui = new UI(app), hud = new Hud(), stage = poster();

/* the picture behind the menu: a real moment of the game, always the same one */
function poster() {
  const eng = new Engine({ ...store.settings, fov: 80 }); new Free(eng, { rand: rng(11) }); const s = { lx: .5, ly: -1, rx: 0, ry: 0, held: {}, pressed: ['sprint'] };
  for (let i = 0; i < 52; i++) { eng.frame(1 / 60, s); s.pressed = []; }
  const view = eng.view.bind(eng); eng.view = () => { const v = view(), wide = innerWidth > 900, x = v.p.x - (wide ? 3.1 : 1), z = v.p.z + 3.5, f = [.14, -.03, -1], l = Math.hypot(...f); return { ...v, cam: { x, y: 1.55, z, far: 3, f: { x: f[0] / l, y: f[1] / l, z: f[2] / l } } }; };
  Object.assign(eng.enemy.p, { x: eng.player.p.x + 1.7, z: eng.player.p.z - 5.5 }); eng.enemy.p.y = 0; eng.prev.ref = null; return eng;
}
/* how many pixels are lit at most: a big screen gets a coarser picture, the letters over it stay sharp */
const PIXELS = { rooms: [1e6, 1.5e6, 2.1e6], pool: [2.2e6, 3.4e6, 5e6] };
function size() { if (scene) { const most = PIXELS[app.eng?.level ? 'rooms' : 'pool'][app.settings.detail], k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(most / (innerWidth * innerHeight))) * app.sharp; scene.r.size(innerWidth * k, innerHeight * k); } }
addEventListener('resize', () => { app.still = true; }); document.addEventListener('visibilitychange', () => { if (document.hidden) app.pause('The tab was hidden.'); app.still = true; }); addEventListener('blur', () => app.pause('The window lost focus, and the browser only reads the gamepad in a focused window.'));
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); app.pause('The graphics card reset the picture.'); }); canvas.addEventListener('webglcontextrestored', () => { scene = new Scene(canvas); app.still = true; });
addEventListener('keydown', e => { if (e.key === 'Escape') app.state === 'play' ? app.pause() : ui.back?.(); else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (document.activeElement?.type !== 'range') { e.preventDefault(); const lock = ui.lock; ui.lock = false; ui.calm = 0; ui.stale = null; ui.nav([e.key === 'ArrowDown' ? 'down' : 'up'], 0, {}); ui.lock = lock; } } });

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const real = (now - last) / 1000, dt = Math.min(.1, Math.max(0, real)); last = now; app.input.poll(dt); const { input } = app;
  if (app.state === 'play') {
    if (!input.raw) app.pause('Gamepad connection lost.'); else if (input.pressed.includes('pause')) app.pause();
    else {
      const { eng } = app; if (app.wait > 0) app.wait -= dt; else eng.frame(dt, { ...input.sticks, held: input.held, pressed: input.pressed });
      for (const e of eng.events.splice(0)) { scene.event(e); hud.event(e, eng.mode); play(e); const r = app.settings.rumble && RUMBLE[e.name]?.(e); if (r) input.rumble(...r); }
      if (eng.mode.over) app.finish(); else { size(); scene.draw(eng, dt); hud.draw(eng, dt, input, app.wait); pace(real * 1000); }
    }
  } else { ui.nav(input.nav, dt, input.navHeld); ui.tick?.(dt); if (app.still && scene && app.state !== 'play') { app.still = false; app.sharp = 1; size(); scene.draw(app.eng || stage, 1, { hideTarget: false }); } }
}
/* a slow machine gets a coarser picture rather than a jerky one */
function pace(ms) {
  const t = app.times; t.push(ms); if (t.length < 90) return; const s = [...t].sort((a, b) => a - b), mid = s[45]; t.length = 0;
  if (params.has('fps')) { fpsBox.hidden = false; fpsBox.textContent = `frame ${dec1(mid)} ms, worst ${dec1(s[89])} ms, sharpness ${Math.round(app.sharp * 100)}%`; }
  /* one frame in five that took two turns of the screen is a stutter, though the middle one is fine;
     after eight quiet seconds the picture may get sharper again, twice in a run at most */
  if ((mid > 19 || s[71] > Math.max(24, mid * 1.4)) && app.sharp > .5) { app.sharp = Math.max(.5, app.sharp * .8); app.quiet = 0; }
  else if (app.sharp < 1 && s[85] < 19) { if (++app.quiet >= 5 && app.raised < 2) { app.sharp = Math.min(1, app.sharp / .8); app.raised++; app.quiet = 0; } } else app.quiet = 0;
}
const dec1 = v => v.toFixed(1);
if (scene) { setVolume(app.settings.volume); ui.menu(); window.trainer = app; requestAnimationFrame(frame); }
else { const p = document.createElement('p'); p.className = 'sign side'; p.textContent = 'This browser has no WebGL2, and the arena needs it. Open the page in a recent Chrome, Firefox or Safari.'; document.getElementById('ui').append(p); }
