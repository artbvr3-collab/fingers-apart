/* The reticle: a circle with a dot, drawn from the settings; the game and the settings screen use the same one. */
import { COLOURS, verticalFov } from './core/settings.js';
import { READY } from './core/player.js';
const NS = 'http://www.w3.org/2000/svg', put = (e, a) => { for (const [k, v] of Object.entries(a)) if (e.getAttribute(k) !== String(v)) e.setAttribute(k, v); };
/* two groups: the reticle itself with the opacity of the settings, and the arc of a reload around it, always clear to see */
export function makeReticle(svg) {
  const make = (t, cls) => { const e = document.createElementNS(NS, t); if (cls) e.setAttribute('class', cls); return e; }, g = make('g'), own = make('g'), load = make('g', 'load'); own.append(...['ring under', 'ring line', 'spot under', 'spot line'].map(c => make('circle', c)));
  load.append(...['edge', 'track', 'arc'].map(c => make('circle', c))); put(load, { display: 'none' }); put(load.lastChild, { pathLength: 1, transform: 'rotate(-90)' }); g.append(own, load); svg.prepend(g); return g;
}
/* radius in pixels of a cone of `spread` radians, on a screen this many pixels high */
export const conePixels = (spread, s, ads, height) => Math.tan(spread) / Math.tan(verticalFov(s.fov, ads) / 2) * height / 2;
/* The arc of a reload: thicker than any circle of the settings, on a dark band of its own, so that it is read on white and on black;
   it lies outside the circle and the dot and is there without them. LOAD: smallest radius, distance to the circle, width, and how
   far the sign at the end jumps outwards, in pixels */
const LOAD = { least: 21, gap: 7, width: 5, jump: 13 };
function drawLoad(g, load, r, s) {
  put(g, { display: load ? 'inline' : 'none' }); if (!load) return; const [edge, track, arc] = g.children, k = load.part < 1 ? 0 : Math.min(1, load.since / READY), R = (Math.max(LOAD.least, (s.ringSize ? r + s.ringWidth / 2 : 0) + LOAD.gap) + LOAD.jump * (1 - (1 - k) ** 3)).toFixed(1), done = load.part >= 1;
  g.classList.toggle('done', done); put(g, { opacity: (1 - k * k).toFixed(2) }); put(edge, { r: R, 'stroke-width': LOAD.width + 3 }); put(track, { r: R, 'stroke-width': LOAD.width }); put(arc, { r: R, 'stroke-width': LOAD.width, 'stroke-dasharray': done ? 'none' : `${load.part.toFixed(3)} 2` });
}
export function drawReticle(g, s, { radius = 0, on = false, jolt = 0, height = 0, turn = 0, load = null } = {}) {
  const [own, arc] = g.children, [ringUnder, ring, dotUnder, dot] = own.children, r = (Math.max(s.ringSize, s.ringSpread ? radius : 0) + jolt * height * .008).toFixed(1), colour = on ? s.reticleColour === 1 ? '#ff5a3c' : '#f7c22d' : (COLOURS[Math.round(s.reticleColour)] || COLOURS[0])[1];
  const up = jolt * height * .066;   // shares of the screen height: the throw, and above how much the circle opens
  put(g, { transform: `translate(${(up * turn).toFixed(1)} ${(-up).toFixed(1)})` }); put(own, { opacity: s.reticleAlpha }); for (const e of [ringUnder, ring]) put(e, { r, display: s.ringSize ? 'inline' : 'none' }); for (const e of [dotUnder, dot]) put(e, { display: s.dotSize ? 'inline' : 'none' });
  put(ringUnder, { 'stroke-width': +(s.ringWidth + 1.8).toFixed(1) }); put(ring, { 'stroke-width': s.ringWidth, stroke: colour }); put(dotUnder, { r: +(s.dotSize + .9).toFixed(1) }); put(dot, { r: s.dotSize, fill: colour }); drawLoad(arc, load, +r, s);
}
