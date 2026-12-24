/* Two players on one site, for now without enemies: everything is clear, all gates are open, and the arrow leads to the other one. Both
   build the site from the same seed, so the loose cover stands in the same places. What the other one does comes from
   the line (core/mate.js, together.js); their grenades fly here once more by the same rules and hurt nobody. Notes: notes/together.md */
import { Site } from './site.js';
import { rng } from '../core/util.js';
import { support, setLevel } from '../core/world.js';
import { close } from '../core/site.js';

const BESIDE = .8, CLOSE = 4, MANY = 6;   // metres from the start to each of the two; metres at which nobody needs an arrow; grenades of the other one in the air at most
export class Duo extends Site {
  /* side: −1 the host, 1 the guest; mate: the other one, `status()`: a line about them */
  constructor(eng, { place, seed, side, mate, status, ping, level }) {
    super(eng, { place, level, rand: rng(seed) }); Object.assign(this, { duo: true, mate, status, ping, intro: 'The two of you have the place to yourselves, nobody else is here yet. The arrow leads to your partner' });
    this.swing(true, ...this.level.gates.filter(g => !['start', 'exit'].includes(g.id))); for (const g of this.level.gates) if (g.open) g.k = 1; close(this.level); this.nav.gates(); eng.mate = mate;
    setLevel(this.level); const p = eng.player.p; p.x += BESIDE * side; p.y = support(p.x, p.z, p.y + .3, .1); eng.snap();
  }
  /* nobody waits here, nothing lies around */
  fill() { for (const z of this.level.zones) Object.assign(z, { quiet: false, clear: true, cast: [] }); }
  progress(h) { if ((this.look -= h) > 0) return; this.look = .1; this.lead(); }
  lead() {
    const { mate, eng: { player: { p } }, nav } = this; if (!mate?.here) { this.way = null; return; } const to = { ...mate.p }, far = Math.hypot(to.x - p.x, to.y - p.y, to.z - p.z), rise = Math.abs(to.y - p.y) > 1.5 ? Math.sign(to.y - p.y) : 0; if (far < CLOSE) { this.way = null; return; }
    const walk = this.walk(to); if (!Number.isFinite(walk)) { this.way = { name: 'Partner', to, x: to.x, z: to.z, far, rise }; return; }   // in the air, or on top of something
    const f = nav.field(to.x, to.z, to.y); let q = p; for (let i = 0; i < 4; i++) q = nav.ahead(f, q.x, q.z, q.y) || q; this.way = { name: 'Partner', to, x: q.x, z: q.z, far: walk, rise };
  }
  /* a grenade of the other one */
  lob({ i, at, v }) { if (this.nades.live.filter(n => n.mate).length < MANY) this.nades.live.push({ i, ...at, v: { ...v }, t: 0, id: `mate ${this.nades.thrown}`, mate: true }); }
  blast(at, n) { return n?.mate ? 0 : super.blast(at); }
  get score() { return this.status?.() || ''; }
}
