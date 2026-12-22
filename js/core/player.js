/* The runner: movement, weapon and the timers of both. All feel numbers are in FEEL.
   step() is always called with the same small step, so nothing here depends on the frame rate. */
import { ease, wrap, clamp } from './util.js';
import { slope, support, resolve, floor } from './world.js';

export const FEEL = {
  radius: .35, tall: 1.8, low: .9,
  jog: 4.5, sprint: 6.9, aiming: 2.8, crouch: 2.2,
  accel: 34, brake: 30, air: 10,              // m/s²: a jog is reached in 0.13 s, a full turn-round takes 0.27 s
  jump: 1.15, gravity: 21, fall: 27,          // metres up; heavier on the way down
  slide: 8.4, slideMin: 3, slideDrag: 5.6, slideTime: 1.05, slideSteer: 1.6,
  roll: .62, rollFast: 9.2, rollSlow: 4.6, rollRest: .35, dodgeFrom: .04, dodgeTo: .42,
  buffer: .14, coyote: .1, slideBuffer: .35,
  aimIn: 11,                                  // how fast the camera goes to the shoulder
};
export const WEAPONS = [
  { name: 'Автомат', mag: 24, every: .11, auto: true, damage: 9, reload: 1.6 },
  { name: 'Пистолет', mag: 8, every: .2, auto: false, damage: 24, reload: 1.2 },
];
const SWAP = .45;

export class Player {
  constructor(x = 0, z = 14) {
    this.p = { x, y: floor(x, z), z }; this.v = { x: 0, y: 0, z: 0 };
    this.yaw = 0; this.pitch = 0; this.body = 0;
    this.grounded = true; this.state = 'run'; this.time = 0;       // time spent in the state
    this.sprint = false; this.ads = 0; this.eye = 1.5; this.dip = 0; this.stride = 0; this.lean = 0;
    this.weapon = 0; this.ammo = WEAPONS.map(w => w.mag); this.reload = 0; this.swap = 0; this.cool = 0; this.kick = 0;
    this.buf = { jump: 0, roll: 0, slide: 0 }; this.airTime = 0; this.rest = 0; this.hp = 100; this.hurt = 9; this.down = 0;
  }
  get tall() { return this.state === 'slide' || this.state === 'roll' ? FEEL.low : this.crouched ? 1.1 : FEEL.tall; }
  get dodging() { return this.state === 'roll' && this.time > FEEL.dodgeFrom && this.time < FEEL.dodgeTo; }
  get speed() { return Math.hypot(this.v.x, this.v.z); }
  go(state) { this.state = state; this.time = 0; }

  /* in: { x, y (−1..1, up on the stick is −1), held: {}, pressed: [] }; emit(name, data) tells sound and picture */
  step(h, input, emit) {
    const F = FEEL, { p, v, buf } = this;
    let { x, y, held, pressed } = input;
    if (this.down > 0) { this.down -= h; x = y = 0; held = {}; pressed = []; }
    for (const k in buf) buf[k] = Math.max(0, buf[k] - h);
    for (const a of pressed) {
      if (a === 'jump' || a === 'roll') buf[a] = F.buffer;
      if (a === 'slide') buf.slide = this.grounded ? F.buffer : F.slideBuffer;
      if (a === 'sprint') this.sprint = true;
    }
    this.time += h; this.rest = Math.max(0, this.rest - h);

    const m = Math.min(1, Math.hypot(x, y)), s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const wx = m ? (x * c - y * s) / Math.hypot(x, y) : 0, wz = m ? (x * s + y * c) / Math.hypot(x, y) : 0;   // where the stick points in the world
    if (m < .5 || Math.atan2(Math.abs(x), -y) > 1.4) this.sprint = false;     // sprint ends when the stick is let go or pulled back
    const aiming = !!held.aim && this.state !== 'roll', busy = aiming || held.fire;
    this.running = this.sprint && !busy && this.state === 'run';

    /* what starts now */
    const free = this.state === 'run' || this.state === 'slide';
    if (buf.roll && this.grounded && free && !this.rest) {
      const d = m ? [wx, wz] : [s, -c]; this.dir = { x: d[0], z: d[1] }; buf.roll = 0; this.go('roll'); emit('roll');
    } else if (buf.jump && free && (this.grounded || this.airTime < F.coyote)) {
      v.y = Math.sqrt(2 * F.gravity * F.jump); this.grounded = false; this.airTime = 9; buf.jump = 0; if (this.state === 'slide') this.go('run'); emit('jump');
    } else if (buf.slide && this.grounded && this.state === 'run' && !this.rest && this.speed > F.slideMin) {
      const k = Math.max(this.speed, F.slide) / this.speed; v.x *= k; v.z *= k; buf.slide = 0; this.go('slide'); emit('slide');
    }

    /* horizontal speed */
    if (this.state === 'roll') {
      const k = Math.min(1, this.time / F.roll), sp = F.rollFast + (F.rollSlow - F.rollFast) * k * k; v.x = this.dir.x * sp; v.z = this.dir.z * sp;
      if (this.time >= F.roll) { this.rest = F.rollRest; this.go('run'); }
    } else if (this.state === 'slide') {
      if (this.grounded) {
        const sp = this.speed || 1e-6, left = Math.max(0, sp - F.slideDrag * h) / sp; v.x *= left; v.z *= left;
        v.z -= slope(p.z) * F.gravity * h;                                   // downhill carries
      }
      const sp = this.speed; if (m && sp > .1) { v.x += wx * F.slideSteer * m * h * 4; v.z += wz * F.slideSteer * m * h * 4; const n = this.speed; if (n > sp) { v.x *= sp / n; v.z *= sp / n; } }
      if (this.speed < F.slideMin || this.time > F.slideTime) { this.rest = .2; this.go('run'); }
    } else {
      this.crouched = !!held.slide && this.grounded;
      const top = this.crouched ? F.crouch : aiming ? F.aiming : this.running ? F.sprint : F.jog, tx = wx * m * top, tz = wz * m * top;
      const dx = tx - v.x, dz = tz - v.z, d = Math.hypot(dx, dz), a = (this.grounded ? m ? F.accel : F.brake : m ? F.air : 0) * h;
      if (d > 0) { const k = Math.min(1, a / d); v.x += dx * k; v.z += dz * k; }
    }

    /* up and down; the position uses the mean speed of the step, exact for constant gravity */
    if (!this.grounded) { const g = v.y > 0 ? F.gravity : F.fall; p.y += v.y * h - g * h * h / 2; v.y -= g * h; this.airTime += h; }
    p.x += v.x * h; p.z += v.z * h; resolve(p, v, F.radius, this.tall);
    const ground = support(p.x, p.z, p.y, F.radius * .5);
    if (this.grounded) { if (p.y - ground > .32) { this.grounded = false; this.airTime = 0; v.y = 0; } else p.y = ground; }
    else if (v.y <= 0 && p.y <= ground) { this.dip = Math.min(.16, -v.y * .017); p.y = ground; v.y = 0; this.grounded = true; this.airTime = 0; emit('land'); }

    /* weapon: hands work apart from legs, only a roll stops the shooting */
    const w = WEAPONS[this.weapon]; this.cool = Math.max(0, this.cool - h); this.kick = ease(this.kick, 0, 16, h);
    if (this.reload > 0 && (this.reload -= h) <= 0) { this.reload = 0; this.ammo[this.weapon] = w.mag; emit('loaded'); }
    this.swap = Math.max(0, this.swap - h);
    if (pressed.includes('swap')) { this.weapon = 1 - this.weapon; this.swap = SWAP; this.reload = 0; emit('swap'); }
    if (pressed.includes('reload') && !this.reload && !this.swap) this.startReload(emit);
    let shot = false;
    if ((w.auto ? held.fire : pressed.includes('fire')) && !this.cool && !this.reload && !this.swap && this.state !== 'roll') {
      if (this.ammo[this.weapon] > 0) { this.ammo[this.weapon]--; this.cool = w.every; this.kick = 1; shot = true; } else this.startReload(emit);
    }

    /* what the camera and the figure follow */
    this.ads = ease(this.ads, aiming ? 1 : 0, F.aimIn, h);
    this.eye = ease(this.eye, this.state === 'roll' ? 1.05 : this.state === 'slide' ? 1 : this.crouched ? 1.05 : 1.5, 9, h);
    this.dip = ease(this.dip, 0, 9, h); this.stride += this.speed * h;
    const face = this.state === 'roll' || this.state === 'slide' || (this.running && m) ? Math.atan2(v.x, -v.z) : this.yaw;
    this.body = wrap(this.body + wrap(face - this.body) * (1 - Math.exp(-16 * h)));
    this.lean = ease(this.lean, clamp((v.x * c + v.z * s) / F.sprint, -1, 1), 9, h);
    this.hurt += h; if (this.hurt > 4 && this.down <= 0) this.hp = Math.min(100, this.hp + 15 * h);
    return shot;
  }
  startReload(emit) { this.reload = WEAPONS[this.weapon].reload; emit('reload'); }
}

/* Over the right shoulder; closer when aiming. Never goes through a wall. */
export function cameraOf(p, cast) {
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), a = p.ads;
  const f = { x: s * cp, y: sp, z: -c * cp }, side = .6 + .02 * a, back = 3.1 - 1.0 * a, up = .16 - .02 * a;
  let x = p.p.x, y = p.p.y + p.eye + up - p.dip, z = p.p.z;
  const out = Math.max(0, Math.min(side, cast(x, y, z, c, 0, s, side + .2, .05) - .2)); x += c * out; z += s * out;
  let far = Math.max(.04, Math.min(back, cast(x, y, z, -f.x, -f.y, -f.z, back + .2, .05) - .2));
  /* the floor behind may be higher or the look may go up from below: stop where the ray meets it */
  const over = t => y - f.y * t - floor(x - f.x * t, z - f.z * t) - .22; let clear = 0;
  for (let i = 1; i <= 6; i++) { const t = far * i / 6, o = over(t); if (o < 0) { const q = over(clear); far = q > 0 ? clear + (t - clear) * q / (q - o) : clear; break; } clear = t; }
  return { x: x - f.x * far, y: y - f.y * far, z: z - f.z * far, f, far };
}
