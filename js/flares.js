/* The signal rocket over somebody who has just been shot down: it leaves the body, climbs to the ceiling or as high as it
   can, bursts and sinks, glowing, for a moment. Only a picture: nobody in the game sees it, and it hides nobody. */
import { cast } from './core/world.js';
import { clamp } from './core/util.js';

export const LEAVE = .16, CLIMB = .5, GLOW = 1.5;          // seconds: on the ground, on the way up, burning; the sound (audio.js, ROCKET) leaves with it
const HIGH = 6.5, SPARE = .8, FEW = 6, HOT = [5.5, .75, .28], REACH = 8;   // metres it climbs at most and stays under a ceiling; rockets at once; its colour; how far its light goes
const soft = k => 1 - (1 - k) ** 3;

export class Flares {
  constructor(cap) { this.cap = cap; this.reset(); }
  reset() { this.all = []; this.bits = []; }
  event(e) {
    if (e.name !== 'kill' || e.small) return; const { x, z } = e.at, y = e.at.y + 1.1, high = clamp(cast(x, y, z, 0, 1, 0, HIGH + SPARE) - SPARE, .2, HIGH);
    if (this.all.length >= FEW) this.all.shift(); this.all.push({ x, y, z, high, t: -LEAVE, burst: false, turn: Math.random() * 6.28 });
  }
  spit(p, v, life, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random() * 2 - 1, s = v * (.4 + .6 * Math.random()), w = Math.sqrt(1 - u * u); this.bits.push({ p: [...p], v: [Math.cos(a) * w * s, u * s, Math.sin(a) * w * s], t: 0, life: life * (.5 + .5 * Math.random()) }); } }
  /* flashes: the lights of this picture; the shots and blasts are in there already and come first when there are too many */
  draw(items, flashes, dt) {
    const { cap } = this;
    this.all = this.all.filter(f => {
      f.t += dt; if (f.t < 0) return true; if (f.t > CLIMB + GLOW) return false;
      const up = f.t < CLIMB, k = up ? 1 : 1 - (f.t - CLIMB) / GLOW, sway = Math.sin(f.turn + f.t * 5) * .05, h = up ? f.high * soft(f.t / CLIMB) : f.high - (f.t - CLIMB) ** 2 * .35, at = [f.x + sway, f.y + Math.max(0, h), f.z], beat = .85 + .15 * Math.sin(f.t * 61 + f.turn), glow = [...HOT.map(v => v * beat * (.25 + .75 * k)), 1];
      if (up) { const tail = f.high * soft(Math.max(0, f.t - .09) / CLIMB); items.push({ mesh: cap, a: [at[0], f.y + tail, at[2]], b: at, r: [.008, .03], glow, alpha: .7, noShadow: true }); if (Math.random() < dt * 60) this.spit(at, .8, .35, 1); }
      else if (!f.burst) { f.burst = true; this.spit(at, 4.2, .7, 24); }
      items.push({ mesh: cap, a: at, b: at, r: Array(2).fill(.06 * (.4 + .6 * k)), glow, noShadow: true }, { mesh: cap, a: at, b: at, r: Array(2).fill((up ? .14 : .32) * (.5 + .5 * k)), glow, alpha: .22 * k, noShadow: true });
      flashes.push({ at, dir: [0, -1, 0], reach: REACH, colour: HOT.map(v => v * (up ? .7 : 1.4) * beat * k) }); return true;
    });
    this.bits = this.bits.filter(b => { b.t += dt; const k = 1 - b.t / b.life; if (k <= 0) return false; b.v[1] -= 5 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; items.push({ mesh: cap, a: b.p, b: b.p.map((v, i) => v - b.v[i] * .02), r: [.014 * k, .006 * k], glow: [...HOT.map(v => v * (.3 + .7 * k)), 1], noShadow: true }); return true; });
  }
}
