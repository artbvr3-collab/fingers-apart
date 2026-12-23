/* The reticle: a circle with a dot, drawn from the settings; the game and the settings screen use the same one. */
import { COLOURS, verticalFov } from './core/settings.js';
const NS = 'http://www.w3.org/2000/svg', put = (e, a) => { for (const [k, v] of Object.entries(a)) if (e.getAttribute(k) !== String(v)) e.setAttribute(k, v); };
export function makeReticle(svg) { const g = document.createElementNS(NS, 'g'), c = cls => { const e = document.createElementNS(NS, 'circle'); e.setAttribute('class', cls); return e; }; g.append(c('ring under'), c('ring line'), c('spot under'), c('spot line')); svg.prepend(g); return g; }
/* radius in pixels of a cone of `spread` radians, on a screen this many pixels high */
export const conePixels = (spread, s, ads, height) => Math.tan(spread) / Math.tan(verticalFov(s.fov, ads) / 2) * height / 2;
export function drawReticle(g, s, { radius = 0, on = false, jolt = 0, height = 0, turn = 0 } = {}) {
  const [ringUnder, ring, dotUnder, dot] = g.children, r = (Math.max(s.ringSize, s.ringSpread ? radius : 0) + jolt * height * .008).toFixed(1), colour = on ? s.reticleColour === 1 ? '#ff5a3c' : '#f7c22d' : (COLOURS[Math.round(s.reticleColour)] || COLOURS[0])[1];
  const up = jolt * height * .066;   // shares of the screen height: the throw, and above how much the circle opens
  put(g, { opacity: s.reticleAlpha, transform: `translate(${(up * turn).toFixed(1)} ${(-up).toFixed(1)})` }); for (const e of [ringUnder, ring]) put(e, { r, display: s.ringSize ? 'inline' : 'none' }); for (const e of [dotUnder, dot]) put(e, { display: s.dotSize ? 'inline' : 'none' });
  put(ringUnder, { 'stroke-width': +(s.ringWidth + 1.8).toFixed(1) }); put(ring, { 'stroke-width': s.ringWidth, stroke: colour }); put(dotUnder, { r: +(s.dotSize + .9).toFixed(1) }); put(dot, { r: s.dotSize, fill: colour });
}
