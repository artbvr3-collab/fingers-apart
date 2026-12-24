/* node tools/coat.mjs people/NAME   after fit.mjs, for a figure with a long coat: what hangs below the belt around the legs is taken off the bones of the
   legs, where every corner followed only one of them and the back tore, and given to the three of `BONE.coat` (js/bones.js, `skirts` in js/figure.js) */
import { readFileSync, writeFileSync } from 'node:fs';
import { BONE, HIP } from '../js/bones.js';
const BAND = .34;   // metres below the belt in which the coat goes over from the body to its own bones: it bends there instead of folding at the belt
const file = process.argv[2] + '.bin', b = readFileSync(file), n = b.readUInt32LE(0), H = JSON.parse(b.subarray(4, 4 + n)), at = 4 + n, TOP = HIP[1], V = Array.from({ length: H.corners }, (_, i) => [0, 4, 8].map(k => b.readFloatLE(at + i * 32 + k))), tri = Array.from({ length: H.index }, (_, i) => b.readUInt32LE(at + H.corners * 32 + i * 4));
/* pieces that hang together below the belt; corners at one place count as one */
const same = new Map(), id = V.map(v => { const k = v.map(x => Math.round(x * 2e4)).join(); if (!same.has(k)) same.set(k, same.size); return same.get(k); }), up = [...Array(same.size).keys()], find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, low = new Set();
for (let i = 0; i < tri.length; i += 3) { const t = tri.slice(i, i + 3); if (t.every(k => V[k][1] < TOP)) for (const k of t) { low.add(k); up[find(id[k])] = find(id[t[0]]); } }
const pieces = {}; for (const k of low) (pieces[find(id[k])] ??= []).push(k); const coat = Object.values(pieces).filter(l => l.length > 200 && Math.min(...l.map(k => V[k][1])) > .15 && Math.max(...l.map(k => Math.abs(V[k][0]))) > .24); if (coat.length !== 1) throw new Error(`${coat.length} pieces look like a coat`);
const [R, L, B] = BONE.coat, smooth = (a, c, x) => { const t = Math.max(0, Math.min(1, (x - a) / (c - a))); return t * t * (3 - 2 * t); }; for (const k of coat[0]) { const [x, , z] = V[k], turn = Math.abs(Math.atan2(x, -z)) * 180 / Math.PI, o = at + k * 32; b[o + 23] = Math.round(smooth(5, 85, turn) * 255); b[o + 24] = B; b[o + 25] = x < 0 ? L : R; b[o + 26] = BONE.pelvis; b[o + 27] = Math.round((1 - smooth(0, BAND, TOP - V[k][1])) * 255); }
/* the belt itself does not go along with a thigh */
let belt = 0; const near = new Set(coat[0].map(k => id[k])); for (let i = 0; i < tri.length; i += 3) { const t = tri.slice(i, i + 3); if (t.some(k => near.has(id[k]))) for (const k of t) if (!low.has(k) && !near.has(id[k])) { const o = at + k * 32; if (b[o + 25] >= BONE.leg[0]) { b[o + 24] = b[o + 25] = BONE.pelvis; b[o + 23] = 0; belt++; } } }
writeFileSync(file, b); console.log(`${file}: ${coat[0].length} corners of the coat, ${belt} of the belt`);
