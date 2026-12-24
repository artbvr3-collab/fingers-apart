/* node tools/climbs.mjs OUT.js NAME=FILE.glb#Clip@END@RATE …   a way up onto something out of a clip: the pose of the whole body until END seconds, RATE times a second, for js/core/clip.js.
   The clip: the left hand holds, the right foot goes up first. Lengths are scaled to the limbs of js/bones.js; [away from that hand, up from the top, forward from
   the edge], both taken from where that hand and that foot stand still. A turned bone is two directions: along it and to its front. `a`: the leg that goes first and the arm
   on its side, `b`: the others. hip, footA, footB: places; neck: from the hips; handA, handB: from the shoulder; shrug: the shoulder against the chest [out, up, forward]; elbow, knee: which way it bends */
import { writeFileSync } from 'node:fs';
import { LEG, ARM, NECK, HIP } from '../js/bones.js';
import { GAIT } from '../js/figure.js';
import { glb, sub, len, app, median } from './moves.mjs';
const LIP = .10, GRASP = -.04;   // metres from the edge to the wrist of a hand that lies on top; of one that holds the edge itself
const SOURCES = { 'UAL2_Standard.glb': 'the Universal Animation Library 2 by Quaternius', 'mesh2motion.glb': 'Mesh2Motion (github.com/Mesh2Motion/mesh2motion-app)' };

function up(file, clip, end, rate) {
  const { dt, frames } = glb(file, clip, true), legs = median(frames.map(q => len(sub(q.thigh[0].p, q.shin[0].p)) + len(sub(q.shin[0].p, q.foot[0].p)))), arms = len(sub(frames[0].arm[0].p, frames[0].low[0].p)) + len(sub(frames[0].low[0].p, frames[0].hand[0].p)), k = (LEG[0] + LEG[1]) / legs, flip = p => [-p[0], p[1], p[2]], at = p => flip(p).map(v => v * k), mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  const rest = glb(file, 'A_TPose', true).frames[0], trunk = len(sub(rest.neck.p, mid(rest.thigh[0].p, rest.thigh[1].p)));
  /* how far a shoulder has moved against the chest */
  const against = (q, s) => { const d = sub(q.arm[s].p, q.chest.p), r = q.chest.r; return [0, 1, 2].map(c => (r[c] * d[0] + r[c + 3] * d[1] + r[c + 6] * d[2]) * k); }, still = [0, 1].map(s => against(rest, s)), loose = (q, s) => sub(against(q, s), still[s]).map((v, c) => c ? v : s ? v : -v);
  /* the hand and the first foot stand still on top: there is the edge */
  const speed = (i, j) => len(sub(j(frames[i + 1]).p, j(frames[i]).p)) * k / dt, high = at(frames[0].foot[1].p)[1] + .5, stood = j => frames.slice(0, -1).filter((q, i) => speed(i, j) < .8 && at(j(q).p)[1] > high).map(q => at(j(q).p)), palm = stood(q => q.hand[1]), sole = stood(q => q.foot[0]); if (palm.length < 3 || sole.length < 3) throw new Error(`${clip}: nothing it stands on`);
  const top = median(sole.map(p => p[1])) - GAIT.ankle, edge = median(palm.map(p => p[2])) - (median(palm.map(p => p[1])) < top ? GRASP : LIP), place = p => { const [x, y, z] = at(p); return [x, y - top, z - edge]; }, turned = r => [...flip(app(r, [0, 1, 0])), ...flip(app(r, [0, 0, 1]))];
  const bend = (a, m, b) => { const u = sub(b, a), g = sub(m, a), t = u.reduce((s, v, i) => s + v * g[i], 0) / u.reduce((s, v) => s + v * v, 0), d = g.map((v, i) => v - u[i] * t), l = len(d); return flip(d).map(v => v / l); };
  const rows = frames.map(q => { const hips = mid(q.thigh[0].p, q.thigh[1].p), out = { hip: place(hips), pelvis: turned(q.hips.r), neck: flip(sub(q.neck.p, hips)).map(v => v * (NECK - HIP[1]) / trunk), chest: turned(q.chest.r), head: turned(q.head.r) };
    ['A', 'B'].forEach((n, s) => { const e = s ? 1 : -1; Object.assign(out, { ['hand' + n]: flip(sub(q.hand[s].p, q.arm[s].p)).map(v => v * (ARM[0] + ARM[1]) / arms), ['elbow' + n]: bend(q.arm[s].p, q.low[s].p, q.hand[s].p), ['grip' + n]: [...flip(app(q.hand[s].r, [e, 0, 0])), ...flip(app(q.hand[s].r, [0, 0, 1]))] /* in the T-pose: fingers out, thumb ahead */, ['shrug' + n]: loose(q, s), ['foot' + n]: place(q.foot[s].p), ['knee' + n]: bend(q.thigh[s].p, q.shin[s].p, q.foot[s].p), ['sole' + n]: turned(q.foot[s].r) }); }); return out; });
  const step = Math.round(1 / dt / rate); if (process.env.SHOW) console.log(clip, { top, edge, palm: palm.length * dt, sole: sole.length * dt });
  return { rate, ...Object.fromEntries(Object.keys(rows[0]).map(id => [id, rows.filter((_, i) => i % step === 0 && i * dt <= end + 1e-3).flatMap(r => r[id].map(v => +v.toFixed(/hip|neck|hand|foot|shrug/.test(id) ? 3 : 2) || 0))])) };
}
const [out, ...jobs] = process.argv.slice(2), all = jobs.map(j => { const [name, src] = [j.slice(0, j.indexOf('=')), j.slice(j.indexOf('=') + 1)], [file, what] = src.split('#'), [clip, end = 99, rate = 30] = what.split('@'); return [name, up(file, clip, +end, +rate), `"${clip}" of ${SOURCES[file.split(/[\\/]/).pop()]}`]; });
writeFileSync(out, `/* Made by tools/climbs.mjs from ${all.map(a => a[2]).join(' and ')}, all CC0 (people/CREDITS.md). What is what: there. Do not edit. */\nexport const CLIPS = {\n${all.map(([n, m]) => `  ${n}: {\n${Object.entries(m).map(([k, v]) => `    ${k}: ${JSON.stringify(v).replace(/(-?)0\./g, '$1.')},`).join('\n')}\n  },`).join('\n')}\n};\n`); console.log(`${out}: ${all.length}`);
