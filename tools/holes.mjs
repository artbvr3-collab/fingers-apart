/* node tools/holes.mjs PLAN [--json] [--state NAME|all] [--all] [--quick]
   Holes and naked faces of a big level: what is solid (core/world.js: cast) against the real triangles of its picture, read back from the page. Two to three minutes for one state.
     gap             the building stops looks and shots there, and nothing is drawn: one looks through a wall, into it, or at the sky
     see-through     the same through a thing that is much rounder than its box, or has an opening
     slit            two boxes with less than 5 cm between them, and light comes through
     unseen barrier  a pane or a railing that stops a body and is not drawn
     walk through, shoot through   a surface in the way of a body, or in reach, that nothing solid belongs to
     bare            the look that is there for lack of one of its own (plain of the dress), or a material that does not exist
     void            from there one looks down past everything
   --state: as tools/levels/PLAN.mjs has it switched (without: the start, gates as they stand); --all: accepted and small ones too (one ray at an edge, corners of things rounder than their box, what lies about to be picked up); --slow: with pauses that leave the computer to others; --quick: a fifth of the eyes, no small things found.
   Harmless ones are accepted in tools/levels/PLAN.mjs: harmless: [{ type, kind, in: [x0, v0, x1, v1, y0, y1], most: metres, why }]. The code is 1 when something is left. */
import { pathToFileURL } from 'node:url';
import { open } from './chrome.mjs';
import { about, enter, gentle, hold, options, put, states } from './level.mjs';
import { compare, dressed, eyesOf, soup, squareOf, stick } from './rays.mjs';
import { site, zoneAt } from '../js/core/site.js';
import { siteOf } from '../js/core/sites.js';
import { dressOf } from '../js/plant.js';

/* the picture of the level as it stands in the page now: { still, glass, moving(eye) } of rays.mjs; things are drawn only near the eye, so they are asked for every square of the map */
const PIECE = 300000;   // numbers in one answer of the page: a message of more than some megabytes never arrives
export async function picture(p, spots, meshes = new Map(), rest = () => {}) {
  const at = {}, floats = async (i, n) => { if (!meshes.has(i)) { const all = new Float32Array(n * 10); for (let k = 0; k < all.length; k += PIECE) { const b = Buffer.from(await p.eval(`__mesh(${i}, ${k}, ${PIECE})`), 'base64'); all.set(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), k); } meshes.set(i, all); } return meshes.get(i); }, still = [], glass = []; let first = true;
  for (const [key, e] of spots) { await rest(40, 0); const list = []; for (const i of await p.eval(`__things({ x: ${e.x}, y: ${e.y}, z: ${e.z}, yaw: 0, pitch: 0 })`)) { if (i.stick) { list.push(stick('moving', ...i.stick)); continue; } if (i.what === 'ink') continue; if (i.what === 'moving') { list.push(soup('moving', await floats(i.mesh, i.n), i.m, i.tint)); continue; } if (first) (i.what === 'glass' ? glass : still).push(soup(i.what, await floats(i.mesh, i.n))); } at[key] = list; first = false; }
  return { still, glass, at };
}
/* one state: what is found */
export async function inspect(p, plan, meshes, opt = {}) {
  const now = JSON.parse(await p.eval('JSON.stringify(__level())')), level = dressed(site(plan), now.solid, now.shut), spots = new Map(); for (const e of eyesOf({ level, plan }).places) if (!spots.has(squareOf(e))) spots.set(squareOf(e), e);
  const pic = await picture(p, spots, meshes, opt.rest); opt.log?.(`${spots.size} squares of the map drawn`); return { level, ...await compare({ level, plan, rest: opt.rest, plain: dressOf(plan.id).plain, eyes: opt.eyes, log: opt.log, scene: { still: pic.still, glass: pic.glass, moving: e => pic.at[squareOf(e)] } }) };
}
export const accepts = (list = [], f) => list.find(h => h.type === f.type && (!h.kind || h.kind === f.kind) && (!h.most || Math.max(...f.size) <= h.most) && (!h.in || (([x0, v0, x1, v1, y0 = -99, y1 = 99]) => f.from.x >= x0 && f.to.x <= x1 && f.from.v >= v0 && f.to.v <= v1 && f.from.y >= y0 && f.to.y <= y1)(h.in)));

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const o = options(process.argv.slice(2), ['json', 'all', 'quick', 'slow']), [id] = o._, plan = siteOf(id); if (!plan) { console.error('node tools/holes.mjs PLAN [--json] [--state NAME|all]'); process.exit(2); }
  const t0 = Date.now(), say = t => o.json || console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s  ${t}`), own = await about(id), rest = gentle(o.slow), c = await open(), all = []; let left = 0; const n = v => v.toFixed(1);
  try {
    const p = await enter(c, id, { w: 640, h: 360 }); await hold(p); const list = o.state ? (await states(p, plan, own.states)).filter(s => o.state === 'all' || s.name === o.state) : [null]; if (!list.length) throw new Error(`no state ${o.state}`); const meshes = new Map(); say('the level is there');
    for (const s of list) {
      if (s) await put(p, s); const r = await inspect(p, plan, meshes, { eyes: o.quick ? 700 : Infinity, log: say, rest }), name = s?.name || 'as it begins'; let taken = 0;
      for (const f of r.found) { const h = accepts(own.harmless, f); if (h) { f.accepted = h.why; taken++; } else left++; f.place = plan.zones.find(z => z.id === zoneAt(r.level.zones, { x: f.at.x, y: f.at.y + .05, z: -f.at.v }))?.name || 'outside'; f.look = `node tools/walkby.mjs ${id} hole.png${s ? ` --state '${s.name}'` : ''} --at=${[f.eye.x, f.eye.v, f.eye.y].map(v => v.toFixed(2)).join()},${f.eye.yaw.toFixed(0)},${f.eye.pitch.toFixed(0)}`; } all.push({ state: name, hidden: r.hidden, counts: r.counts, found: r.found });
      say(`${name}: ${r.found.length - taken} findings, ${taken} accepted, ${r.small.length} small ones, ${r.hidden} that nobody can see`); if (!o.json) for (const f of [...r.found, ...o.all ? r.small.map(f => ({ ...f, accepted: 'small', look: '' })) : []]) if (!f.accepted || o.all) console.log(`${f.accepted ? '  (ok) ' : ''}${f.type}: ${f.kind}${f.side ? `, ${f.side}` : ''} | ${f.place} | x ${n(f.at.x)} v ${n(f.at.v)} y ${f.at.y.toFixed(2)} | ${f.size.join(' x ')} m (x, y, v), from ${n(f.from.x)} ${n(f.from.v)} ${f.from.y.toFixed(2)} to ${n(f.to.x)} ${n(f.to.v)} ${f.to.y.toFixed(2)}${f.accepted ? ` | ${f.accepted}` : ''}\n    ${f.look}`);
    }
    if (o.json) console.log(JSON.stringify(all, null, 1)); if (p.errors.length) { console.error('ERRORS', p.errors.slice(0, 5)); left++; }
  } finally { await c.close(); }
  process.exitCode = left ? 1 : 0;
}
