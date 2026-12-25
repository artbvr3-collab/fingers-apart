/* node tools/walkby.mjs PLAN OUTDIR [--only way|walls|edges|states|boss] [--from N] [--to N] [--step 3] [--way FILE.json] [--state NAME] [--bright 1.8] [--slow]
   node tools/walkby.mjs PLAN OUT.png --at x,v,y,yaw,pitch [--state NAME]      one picture from that eye (degrees; yaw 0 looks north, 90 east)
   node tools/walkby.mjs PLAN OUTDIR --at FILE      sheets of every eye in that file, for instance what tools/holes.mjs has printed
   The whole of a big level on contact sheets, not chosen places of it: sheet-001.jpg …, 30 numbered pictures on each, and index.json with the number, place and direction of every one.
     way     every 3 m along the ways of the two walkers: ahead, back, up
     walls   every wall from both sides, near (2 m, along it) and far (8 m)
     edges   ends of roofs and floors from below and from above, stairs from below and from the top
     states  everything that can be switched, each from some places; boss: its phases from all sides, then the place after it
   What there is to go along and to switch stands in tools/levels/PLAN.mjs; without it: the ways between the checkpoints, the steps of the console, no boss.
   --way: [[[x, v, y] …] of the first walker, [[x, v, y] …] of the second]; --from, --to: numbers of pictures; --state: the way, walls and edges in that state. --bright: dark places lifted, to look for holes in them. A hundred pictures a second. */
import fs from 'node:fs';
import path from 'node:path';
import { open } from './chrome.mjs';
import { about, degrees, enter, gentle, hold, options, put, states } from './level.mjs';
import { eyesOf } from './rays.mjs';
import { site, zoneAt } from '../js/core/site.js';
import { siteOf } from '../js/core/sites.js';
import { Floors } from '../js/core/nav.js';
import { cast, setLevel } from '../js/core/world.js';
const o = options(process.argv.slice(2), ['slow']), [id, out] = o._, plan = siteOf(id); if (!plan || !out) { console.error('node tools/walkby.mjs PLAN OUTDIR [--only way|walls|edges|states|boss]\nnode tools/walkby.mjs PLAN OUT.png --at x,v,y,yaw,pitch'); process.exit(2); }
const COLS = 6, ROWS = 5, W = 300, H = 169, CAP = 15, EYE = 1.7, own = await about(id), level = site(plan), DEG = 180 / Math.PI, only = o.at !== undefined ? [] : o.only ? String(o.only).split(',') : ['way', 'walls', 'edges', 'states', 'boss'];
const { places } = eyesOf({ level, plan }); setLevel(level); const nav = new Floors({ ...level, gates: [], shut: [], plan }), grid = new Map(), cellOf = (x, z) => `${Math.floor(x / 3)},${Math.floor(z / 3)}`; for (const e of places) if (e.y - e.foot > 1.5) { const k = cellOf(e.x, e.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(e); }
const around = (x, z, r) => { const q = [], n = Math.ceil(r / 3), i = Math.floor(x / 3), k = Math.floor(z / 3); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) q.push(...grid.get(`${i + a},${k + b}`) || []); return q; }, sees = (e, x, y, z) => { const d = Math.hypot(x - e.x, y - e.y, z - e.z); return cast(e.x, e.y, e.z, (x - e.x) / d, (y - e.y) / d, (z - e.z) / d, d, 0, false) > d - .12; }, view = (e, x, y, z, what) => ({ what, at: [e.x, -e.z, e.y, Math.atan2(x - e.x, e.z - z) * DEG, Math.atan2(y - e.y, Math.hypot(x - e.x, z - e.z)) * DEG] });

/* ---- where to look from ---- */
function* way() {
  const step = +o.step || 3, two = o.way ? JSON.parse(fs.readFileSync(o.way, 'utf8')) : own.way || plan.way || [(plan.checkpoints || []).filter((_, i) => i % 2 === 0), (plan.checkpoints || []).filter((_, i) => i % 2 === 1)];
  for (const [who, list] of two.entries()) { const line = []; let miss = null; for (let i = 0; i + 1 < list.length; i++) { const [x, v, y = 0] = list[i], [a, b, c = 0] = list[i + 1], f = nav.field(a, -b, c); let at = { x, y, z: -v }; line.push(at); for (let n = 0; n < 2000; n++) { const q = nav.ahead(f, at.x, at.z, at.y); if (!q) break; line.push(at = q); } if (Math.hypot(at.x - a, at.z + b) > 1.5) { miss = [x, v, y]; console.error(`way ${who + 1}: no way on foot from ${list[i]} to ${list[i + 1]}`); } }
    let left = 0, last = line[0]; const spots = []; for (const q of line) { left -= Math.hypot(q.x - last.x, q.z - last.z); last = q; if (left <= 0) { spots.push(q); left = step; } } for (const [i, q] of spots.entries()) { const n = spots[i + 1] || q, p = spots[i + 1] ? q : spots[i - 1] || q, yaw = Math.atan2(n.x - p.x, p.z - n.z) * DEG, e = [q.x, -q.z, q.y + EYE]; for (const [what, t, u] of [['ahead', 0, 0], ['back', 180, 0], ['up', 0, 48]]) yield { what: `${who + 1} ${what}`, at: [...e, yaw + t, u] }; } }
}
function* walls() {   // the faces of the same wall in one row, a spot every 5 m, on every floor before it
  const had = new Set(); for (const b of level.solid) if (b.kind === 'wall' && b.y1 - b.y0 > 1) for (const [k, s] of [['x', -1], ['x', 1], ['z', -1], ['z', 1]]) {
    const j = k === 'x' ? 'z' : 'x', at = b[k + (s > 0 ? 1 : 0)], long = b[j + 1] - b[j + 0]; if (long < 1) continue; const n = Math.max(1, Math.round(long / 5)); for (let i = 0; i < n; i++) for (const [far, name] of [[2, 'near'], [8, 'far']]) {
      const q = b[j + 0] + long * (i + .5) / n, spot = d => k === 'x' ? { x: at + s * d, z: q } : { x: q, z: at + s * d }, o = spot(.02); let best = null, score = 1.6; const t = spot(far); for (const e of around(t.x, t.z, 3)) { if (e.foot + 2.4 > b.y1 + 2 || e.y < b.y0 || (e[k] - at) * s < .5) continue; const c = Math.hypot(e.x - t.x, e.z - t.z); if (c < score && sees(e, o.x, Math.min(b.y1 - .1, Math.max(b.y0 + .1, e.y)), o.z)) { score = c; best = e; } } if (!best) continue;
      const key = `${name}${k}${s}${at.toFixed(1)},${Math.floor(q / 5)},${Math.round(best.foot)}`; if (had.has(key)) continue; had.add(key); const to = spot(0); if (name === 'near') to[j] += 2.4; yield view(best, to.x, best.y - (name === 'near' ? .5 : -.3), to.z, name);
    } }
}
function* edges() {
  const had = new Set(), one = function* (x, y, z, near, what) { const key = `${what}${Math.round(x / 3)},${Math.round(y)},${Math.round(z / 3)}`; if (had.has(key)) return; const all = around(x, z, 12).map(e => [Math.abs(Math.hypot(e.x - x, e.z - z) - near), e]).filter(([, e]) => what === 'over' ? e.foot > y - 1 && e.foot < y + 3 : e.y < y).sort((a, b) => a[0] - b[0]).slice(0, 60), hit = all.find(([, e]) => sees(e, x, y, z)); if (hit) { had.add(key); yield view(hit[1], x, y, z, what); } };
  for (const b of level.solid) if (['roof', 'lid', 'deck'].includes(b.kind)) for (const [x, sx] of [[b.x0, -1], [b.x1, 1]]) for (const [z, sz] of [[b.z0, -1], [b.z1, 1]]) { yield* one(x + sx * .05, b.y0 - .03, z + sz * .05, 6, 'under'); yield* one(x - sx * .05, b.y1 + .05, z - sz * .05, 5, 'over'); }
  for (const r of level.ramps) { const along = r.along, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, at = t => along === 'x' ? [t, z] : [x, t], dir = Math.sign(r.b - r.a); for (const [t, y, tt, ty, what] of [[r.a - dir * 1.5, r.y0, r.b, r.y1 + 1, 'stairs up'], [r.b + dir * 1, r.y1, r.a, r.y0 + .5, 'stairs down']]) { const [ax, az] = at(t), [bx, bz] = at(tt); yield view({ x: ax, y: y + EYE, z: az }, bx, ty, bz, what); }
    const m = [x, (r.y0 + r.y1) / 2 - .4, z], e = around(x, z, 6).filter(e => e.foot < r.y0 + .5 && Math.hypot(e.x - x, e.z - z) > 2 && sees(e, ...m)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (e) yield view(e, ...m, 'stairs'); }
}
const rounds = ([x, v, y]) => [[7, 1.7, 0], [7, 1.7, 60], [7, 1.7, 120], [7, 1.7, 180], [7, 1.7, 240], [7, 1.7, 300], [14, 1.7, 30], [14, 1.7, 150], [14, 1.7, 270], [3, 1.4, 45], [3, 1.4, 225], [11, 8, 100]].map(([d, h, a]) => { const e = { x: x + Math.sin(a / DEG) * d, y: y + h, z: -v - Math.cos(a / DEG) * d }; return view(e, x, y + 2.4, -v, `from ${a}`); });

/* ---- the pictures ---- */
const rest = gentle(o.slow), c = await open(), t0 = Date.now(), list = o.at !== undefined && fs.existsSync(String(o.at)), one = o.at !== undefined && !list, index = [];
try {
  const p = await enter(c, id, one ? { w: 1280, h: 720 } : { w: 600, h: 338 }); await hold(p); await p.eval(`document.head.append(Object.assign(document.createElement('style'), { textContent: 'body * { visibility: hidden !important } #view { visibility: visible !important }' })); trainer.torch = false; 0`);
  const all = await states(p, plan, own.states), named = n => [...all, ...own.boss || [], ...own.after || []].find(s => s.name === n) || (() => { throw new Error(`no state "${n}": ${all.map(s => s.name).join(', ')}`); })(); if (o.state) await put(p, named(o.state));
  if (one) { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); await p.eval(`__eye(${degrees(String(o.at).split(',').map(Number))}); __draw(4); 0`); await p.shot(out); console.log(out); }
  else {
    fs.mkdirSync(out, { recursive: true }); await p.eval(`(() => { const c = window.__sheet = document.createElement('canvas'); c.width = ${COLS * W}; c.height = ${ROWS * (H + CAP)}; const x = c.getContext('2d'); window.__clear = () => { x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); }; __clear();
      window.__tile = (i, q, text) => { __eye(q); __draw(2); const u = i % ${COLS} * ${W}, v = Math.floor(i / ${COLS}) * ${H + CAP}; x.filter = 'brightness(${+o.bright || 1})'; x.drawImage(trainer.scene.r.canvas, u + 1, v + ${CAP}, ${W - 2}, ${H - 1}); x.filter = 'none'; x.fillStyle = '#111'; x.fillRect(u, v, ${W}, ${CAP}); x.fillStyle = '#fff'; x.font = '11px Menlo, monospace'; x.fillText(text, u + 3, v + 11, ${W - 6}); }; return 0; })()`);
    let n = 0, on = 0, sheet = null; const from = +o.from || 1, to = +o.to || Infinity, side = a => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((a % 360) + 360) % 360 / 45) % 8];
    const flush = async () => { if (!on) return; const file = `sheet-${String(Math.ceil((sheet) / (COLS * ROWS))).padStart(3, '0')}.jpg`; fs.writeFileSync(path.join(out, file), Buffer.from((await p.eval(`__sheet.toDataURL('image/jpeg', .82)`)).split(',')[1], 'base64')); await p.eval('__clear(); 0'); on = 0; };
    const wants = more => n + more >= from && n < to, take = async (list, part, state = o.state || '') => { for (const q of list) {
      n++; if (n < from || n > to) continue; const slot = (n - 1) % (COLS * ROWS), [x, v, y, yaw, pitch] = q.at; if (on && Math.ceil(n / (COLS * ROWS)) !== Math.ceil(sheet / (COLS * ROWS))) await flush(); await p.eval(`__tile(${slot}, ${degrees(q.at)}, ${JSON.stringify(`${n} x${x.toFixed(1)} v${v.toFixed(1)} y${(y).toFixed(1)} ${side(yaw)} ${q.what || part}${state && part !== 'way' && part !== 'walls' ? ` ${state}` : ''}`)}); 0`); on++; sheet = n; index.push({ n, part, state, what: q.what || '', x: +x.toFixed(2), v: +v.toFixed(2), y: +y.toFixed(2), yaw: Math.round(yaw), pitch: Math.round(pitch), place: plan.zones.find(z => z.id === zoneAt(level.zones, { x, y: y - EYE + .05, z: -v }))?.name || '', sheet: `sheet-${String(Math.ceil(n / (COLS * ROWS))).padStart(3, '0')}.jpg` }); await rest();
    } }, say = part => console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s  ${part}: up to number ${n}`);
    for (const [name, f] of [['way', way], ['walls', walls], ['edges', edges]]) if (only.includes(name)) { await take([...f()], name); say(name); }
    const some = [[plan.start.x, -plan.start.z, (plan.start.y || 0) + EYE, 0, 0], ...(plan.checkpoints || []).slice(0, 5).map(([x, v, y = 0]) => [x, v, y + EYE, 0, 0])].map(at => ({ at }));
    if (only.includes('states')) { for (const s of all) { const list = s.at?.map(at => ({ at })) || some; if (wants(list.length)) await put(p, s); await take(list, 'states', s.name); } say('states'); }
    if (only.includes('boss')) { for (const s of [...own.boss || [], ...own.after || []]) { await put(p, s); const at = s.around && await p.eval(typeof s.around === 'string' ? `(${s.around})(trainer.eng.mode, trainer.eng)` : JSON.stringify(s.around)); if (s.around && !at) throw new Error(`${s.name}: nobody there`); await take([...at ? rounds(at) : [], ...(s.at || []).map(at => ({ at }))], 'boss', s.name); } say('boss'); }
    if (list) await take(fs.readFileSync(o.at, 'utf8').split('\n').map(l => l.match(/(-?[\d.]+(?:,-?[\d.]+){4})\s*$/)?.[1]).filter(Boolean).map(l => ({ at: l.split(',').map(Number) })), 'at');
    await flush(); fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index, null, 1)); console.log(`${index.length} pictures on ${new Set(index.map(i => i.sheet)).size} sheets in ${out}`);
  }
  if (p.errors.length) { console.log('ERRORS', p.errors.slice(0, 5)); process.exitCode = 1; }
} finally { await c.close(); }
