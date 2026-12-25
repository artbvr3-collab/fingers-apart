/* Somebody who walks through the Freight Yard by a list of things to do, in the engine alone or through the pretend pad of a page:
     const w = new Walker([{ x: 0, v: 40 }, { x: 47.6, v: 40 }]); eng.frame(dt, w.input(eng, dt));      page: await __walker([...])
   A task is a place ({ x, v, y, near }: metres from the south, height of the floor) or a function (eng, walker, dt) that answers true when
   it is done and may set walker.hold = ['reload'], walker.press = ['jump'], walker.yaw, walker.go. It keeps to the ways of the enemies (core/nav.js). */
export const idle = () => ({ lx: 0, ly: 0, rx: 0, ry: 0, held: {}, pressed: [] });
export class Walker {
  constructor(tasks = [], { run = true, patience = 25 } = {}) { this.tasks = [...tasks]; Object.assign(this, { run, patience, t: 0, still: 0, held: 0, round: 0, done: 0, stuck: null, log: [] }); }
  holds = true;   // in a page the buttons it holds are held on the pad as well (tools/chrome.mjs)
  get idle() { return !this.tasks.length; }
  input(eng, dt) {
    const i = idle(), P = eng.player, m = eng.mode; if (!this.tasks.length || P.down > 0 || m.t < 0) return i; this.hold = []; this.press = []; this.go = null; this.yaw = null;
    const task = this.tasks[0]; this.t += dt; let ok; if (typeof task === 'function') ok = task(eng, this, dt); else ok = this.walk(eng, task, dt);
    if (ok) { this.log.push(`${this.t.toFixed(1)} s`); this.tasks.shift(); this.done++; this.t = 0; this.was = null; this.still = 0; return i; } if (this.t > this.patience + (task.far || 0) && !this.stuck) this.stuck = `task ${this.done}: ${P.p.x.toFixed(1)} ${(-P.p.z).toFixed(1)} ${P.p.y.toFixed(1)}`;
    if (this.yaw !== null) P.yaw = this.yaw; if (this.go) { const a = Math.atan2(this.go.x - P.p.x, -(this.go.z - P.p.z)) - P.yaw; i.lx = Math.sin(a); i.ly = -Math.cos(a); if (this.run) i.held.sprint = true; }
    for (const k of this.hold) i.held[k] = true; i.pressed = this.press; return i;
  }
  /* one more step towards a place; true: there */
  walk(eng, { x, v, y = 0, near = .5 }, dt) {
    if (this.held && (this.calm = (this.calm || 0) + dt) > 6) this.held = this.calm = 0;
    const P = eng.player, z = -v, { nav } = eng.mode, d = Math.hypot(P.p.x - x, P.p.z - z); if (d < near && Math.abs(P.p.y - y) < .8) return true;
    let next = d < 6 && Math.abs(P.p.y - y) < .4 && nav.direct(P.p, { x, y, z }) ? { x, y, z } : nav.ahead(nav.field(x, z, y), P.p.x, P.p.z, P.p.y) || (d < 1.6 || this.lost > 1 ? { x, y, z } : null); this.lost = next && !(this.lost > 1 && d >= 1.6) ? 0 : (this.lost || 0) + dt; if (this.lost > 2) this.lost = 0; if (!next) return false;   // on top of something without a way down: straight on for a second
    this.was ??= { ...P.p }; if (Math.hypot(P.p.x - this.was.x, P.p.z - this.was.z) > .35) { this.was = { ...P.p }; this.still = 0; } else if ((this.still += dt) > .8) { this.press.push('jump'); this.still = -.6; this.calm = 0; if (++this.held > 1) this.round = .5 + .25 * this.held; }
    /* what no floor knows, like the wreck of the crane: to one side, the next time farther to the other */
    if ((this.round -= dt) > 0) { const s = this.held % 2 ? 4 : -4, x = next.x - P.p.x, z = next.z - P.p.z, l = Math.hypot(x, z) || 1; next = { x: P.p.x - z / l * s, y: next.y, z: P.p.z + x / l * s }; }
    this.go = next; this.yaw = Math.atan2(next.x - P.p.x, -(next.z - P.p.z)); return false;
  }
}
