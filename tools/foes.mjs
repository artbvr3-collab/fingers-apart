/* How the enemies of the sites behave, in numbers: a pretend player plays whole runs, nobody has to look.
     node items/gamepad-trainer/tools/foes.mjs [factory|institute|all] [runs] [level …]
   out: share of the fight time with somebody away from their area (4 m past its edge), most: the most of them at once;
   wide: share of the time with two or more in sight of the player who stand 55° or more apart; think: the longest step in ms. */
import { Engine } from '../js/core/engine.js';
import { defaultSettings } from '../js/core/settings.js';
import { Site } from '../js/modes/site.js';
import { SITES } from '../js/core/sites.js';
import { rng, wrap } from '../js/core/util.js';
import { Bot } from '../tests/bot.mjs';

const [which = 'all', runs = 4, ...levels] = process.argv.slice(2), GAP = 55 * Math.PI / 180;
export const astray = (z, p, room = 4) => { const [a, b, c, d, e, f] = z.rect, v = -p.z; return Math.hypot(p.x - Math.max(a, Math.min(p.x, c)), v - Math.max(b, Math.min(v, d))) > room || p.y < e - 1.5 || p.y > f + .5; };
export function watch(place, seed, level, until = 900) {
  const e = new Engine(defaultSettings()), m = new Site(e, { rand: rng(seed), level, place }), bot = new Bot({ skill: .8 }), o = { fight: 0, out: 0, most: 0, wide: 0, two: 0, think: 0, tasks: {} }; let i = 0;
  for (; !m.over && i < 60 * until; i++) {
    const t = performance.now(); e.frame(1 / 60, bot.input(e, 1 / 60)); o.think = Math.max(o.think, performance.now() - t); e.events.length = 0; const { p } = e.player, live = e.foes.filter(f => !f.down); if (m.final || !live.some(f => f.alert)) continue;
    o.fight++; const n = live.filter(f => astray(f.zone, f.p)).length; if (n) o.out++; o.most = Math.max(o.most, n); for (const f of live) if (f.task) o.tasks[f.task.why || f.task.do] = (o.tasks[f.task.why || f.task.do] || 0) + 1 / 60;
    const eyes = live.filter(f => f.see).map(f => Math.atan2(f.p.x - p.x, p.z - f.p.z)); if (eyes.length > 1) { o.two++; if (eyes.some(a => eyes.some(b => Math.abs(wrap(a - b)) > GAP))) o.wide++; }
  }
  const r = m.result(); return { over: m.over, min: i / 3600, deaths: r.deaths, taken: r.taken, kills: r.kills, end: m.diff.level, helped: m.crew?.count, ...o, out: o.out / o.fight, wide: o.wide / o.fight, two: o.two / o.fight };
}
if (process.argv[1].endsWith('foes.mjs')) for (const { id } of SITES) if (which === 'all' || which === id) for (const level of levels.length ? levels.map(Number) : [1, 4, 7]) {
  const all = Array.from({ length: +runs }, (_, s) => watch(id, 100 + s, level)), mean = k => all.reduce((a, r) => a + r[k], 0) / all.length, tasks = {}, counts = {}; for (const r of all) { for (const [k, v] of Object.entries(r.tasks)) tasks[k] = Math.round((tasks[k] || 0) + v); for (const [k, v] of Object.entries(r.helped || {})) counts[k] = (counts[k] || 0) + v; }
  console.log(`${id} level ${level}: finished ${all.filter(r => r.over).length}/${all.length}, ${mean('min').toFixed(1)} min, deaths ${mean('deaths').toFixed(1)}, damage ${Math.round(mean('taken'))}, out ${Math.round(mean('out') * 100)}%, most ${Math.max(...all.map(r => r.most))}, two see ${(mean('two') * 100).toFixed(1)}%, wide ${(mean('wide') * 100).toFixed(1)}%, longest frame ${Math.max(...all.map(r => r.think)).toFixed(1)} ms`, JSON.stringify(tasks), JSON.stringify(counts));
}
