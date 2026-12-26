/* node tools/stuffs.mjs DIR      photographs of materials (ambientCG, 1K-JPG, each set unpacked in DIR/NAME) become the sheets in stuffs/
   Two pictures of a set: NAME.c.webp, how the colour of a place differs from the middle colour of the whole (the root of a quarter of it, so 1 lies at one half and the
   colours of the game stay what they are), with the dirt in the corners in it; NAME.n.webp, which way the surface leans (red, green) and how rough it is (blue).
   Needs ffmpeg and cwebp. What they are laid on: js/stuffs.js; where they come from: stuffs/CREDITS.md. */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { SHEETS, SIZE } from '../js/stuffs.js';
const [dir] = process.argv.slice(2); if (!dir) { console.error('node tools/stuffs.mjs DIR'); process.exit(2); }
const out = new URL('../stuffs/', import.meta.url).pathname, big = 1 << 28, lin = v => (v /= 255, v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const read = (name, kind) => { const f = path.join(dir, name, `${name}_1K-JPG_${kind}.jpg`); return fs.existsSync(f) ? execFileSync('ffmpeg', ['-loglevel', 'error', '-i', f, '-vf', `scale=${SIZE}:${SIZE}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: big }) : null; };
const write = (file, data, q) => { const png = path.join(dir, path.basename(file) + '.png'); execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${SIZE}x${SIZE}`, '-i', '-', png], { input: data }); execFileSync('cwebp', ['-quiet', '-q', String(q), '-m', '6', '-sharp_yuv', png, '-o', file]); console.log(path.basename(file), fs.statSync(file).size); };
for (const { name } of SHEETS) {
  const c = read(name, 'Color'), n = read(name, 'NormalGL'), r = read(name, 'Roughness'), ao = read(name, 'AmbientOcclusion'), N = SIZE * SIZE, mid = [0, 0, 0], one = Buffer.alloc(N * 3), two = Buffer.alloc(N * 3);
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) mid[k] += lin(c[i * 3 + k]) / N;
  for (let i = 0; i < N; i++) { const dark = ao ? .45 + .55 * ao[i * 3] / 255 : 1; for (let k = 0; k < 3; k++) one[i * 3 + k] = Math.min(255, Math.round(Math.sqrt(lin(c[i * 3 + k]) / mid[k] * dark / 4) * 255)); two[i * 3] = n[i * 3]; two[i * 3 + 1] = n[i * 3 + 1]; two[i * 3 + 2] = r[i * 3]; }
  write(`${out}${name}.c.webp`, one, 82); write(`${out}${name}.n.webp`, two, 86); console.log(name, 'middle colour', mid.map(v => v.toFixed(3)).join(' '));
}
