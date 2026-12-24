/* node tools/dress.mjs astronaut|andromeda OUT.glb IN.glb [HELMET.glb]: what has to be done to a downloaded figure before fit.mjs can take it.
   astronaut: stands up straight, loses her round dome and the head in it, gets another helmet, everything red becomes amber.
   andromeda: a robot out of loose parts gets joints: every part goes with one bone, the short cape with bones of its own.
   Shine and metal of a picture go into every corner (`_SHINE`, read by fit.mjs). Needs ffmpeg for the pictures. */
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const [kind, out, src, extra] = process.argv.slice(2), AMBER = [242, 163, 42];

const SIZE = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 1], 5126: [4, 'readFloatLE', 1] }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const times = (a, b) => { const r = Array(16).fill(0); for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) for (let k = 0; k < 4; k++) r[c * 4 + q] += a[k * 4 + q] * b[c * 4 + k]; return r; };
const own = n => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [a, b, c] = n.scale || [1, 1, 1], [p, q, r] = n.translation || [0, 0, 0]; return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, p, q, r, 1]; };
const put = (m, v, w = 1) => [0, 1, 2].map(r => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * w), unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
/* a GLB as a list of parts, every corner in the space of the whole model; a skinned one as it was bound, not as it was posed */
function open(path) {
  const b = readFileSync(path), n = b.readUInt32LE(12), G = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), world = [], names = [];
  const read = i => { const a = G.accessors[i], v = G.bufferViews[a.bufferView], [s, get, full] = SIZE[a.componentType], w = WIDE[a.type], step = v.byteStride || s * w, at = (v.byteOffset || 0) + (a.byteOffset || 0); return Array.from({ length: a.count }, (_, q) => Array.from({ length: w }, (_, k) => bin[get](at + q * step + k * s) / (a.normalized ? full : 1))); };
  const walk = (i, M, up) => { world[i] = times(M, own(G.nodes[i])); names[i] = up; for (const c of G.nodes[i].children || []) walk(c, world[i], G.nodes[i].name); }; for (const r of G.scenes[0].nodes) walk(r, own({}), '');
  const pixels = i => { if (i === undefined) return null; const im = G.images[G.textures[i].source], v = G.bufferViews[im.bufferView], input = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), out = execFileSync('ffmpeg', ['-v', 'error', '-i', '-', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { input, maxBuffer: 1 << 28 }), side = Math.sqrt(out.length / 3); if (side % 1) throw new Error('a picture is not square'); return { out, side }; };
  const looks = G.materials.map(m => { const p = m.pbrMetallicRoughness || {}; return { colour: pixels(p.baseColorTexture?.index), shine: pixels(p.metallicRoughnessTexture?.index), light: pixels(m.emissiveTexture?.index), relief: pixels(m.normalTexture?.index), rough: p.roughnessFactor ?? 1 }; });
  const parts = G.nodes.flatMap((node, i) => node.mesh === undefined ? [] : G.meshes[node.mesh].primitives.map(p => { const a = p.attributes, M = node.skin === undefined ? world[i] : own({}); return { name: names[i], look: looks[p.material], P: read(a.POSITION).map(v => put(M, v)), N: read(a.NORMAL).map(v => unit(put(M, v, 0))), T: read(a.TEXCOORD_0), J: a.JOINTS_0 === undefined ? null : read(a.JOINTS_0), W: a.WEIGHTS_0 === undefined ? null : read(a.WEIGHTS_0), I: read(p.indices).map(v => v[0]) }; }));
  /* where a joint is while bound: the inverse of a matrix without shear, one scale */
  const joints = G.skins?.[0] && read(G.skins[0].inverseBindMatrices).map((m, k) => { const s = m[0] ** 2 + m[1] ** 2 + m[2] ** 2, t = [12, 13, 14].map(j => m[j]); return { name: G.nodes[G.skins[0].joints[k]].name, at: [0, 1, 2].map(c => -(m[c * 4] * t[0] + m[c * 4 + 1] * t[1] + m[c * 4 + 2] * t[2]) / s) }; });
  return { parts, joints };
}
/* pieces that hang together, corners at one place count as one: the number of a piece for every triangle, and its box */
function pieces({ P, I }) {
  const at = new Map(), id = P.map(v => { const k = v.map(x => Math.round(x * 1e4)).join(); if (!at.has(k)) at.set(k, at.size); return at.get(k); }), up = [...Array(at.size).keys()], find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, boxes = new Map(), of = [];
  for (let t = 0; t < I.length; t += 3) for (const k of [1, 2]) up[find(id[I[t + k]])] = find(id[I[t]]);
  for (let t = 0; t < I.length; t += 3) { const k = find(id[I[t]]), b = boxes.get(k) || { n: 0, lo: [9e9, 9e9, 9e9], hi: [-9e9, -9e9, -9e9] }; boxes.set(k, b); of.push(b); b.n++; for (let j = 0; j < 3; j++) P[I[t + j]].forEach((x, r) => { b.lo[r] = Math.min(b.lo[r], x); b.hi[r] = Math.max(b.hi[r], x); }); } return of;
}
const keep = (part, good) => { const of = pieces(part); return { ...part, I: part.I.filter((_, i) => good(of[Math.floor(i / 3)])) }; };
/* how bright a picture shines at a corner: [gloss, metal] */
const shineOf = ({ shine, rough }, [u, v]) => { if (!shine) return [0, 0]; const w = k => Math.min(shine.side - 1, Math.floor((k - Math.floor(k)) * shine.side)), o = (w(v) * shine.side + w(u)) * 3; return [1 - Math.min(1, shine.out[o + 1] / 255 * rough), shine.out[o + 2] / 255]; };
/* what gives light in the original is only paint here: nobody has a light of their own (notes/people.md) */
const painted = ({ colour, light }, change) => { const o = Buffer.from(colour.out); for (let i = 0; i < o.length; i += 3) { if (light) for (let k = 0; k < 3; k++) o[i + k] = Math.max(o[i + k], light.out[i + k]); const c = change?.([o[i], o[i + 1], o[i + 2]], i); if (c) for (let k = 0; k < 3; k++) o[i + k] = Math.max(0, Math.min(255, c[k])); } return execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${colour.side}x${colour.side}`, '-i', '-', '-frames:v', '1', '-q:v', '2', '-pix_fmt', 'yuvj444p', '-f', 'mjpeg', '-'], { input: o, maxBuffer: 1 << 28 }); };

/* parts: [{ P, N, T, S (shine), J, W, I, pic }]; joints: [{ name, at }] */
function save(path, parts, joints, pictures) {
  const chunks = [], views = [], accessors = []; let size = 0; const add = b => { views.push({ buffer: 0, byteOffset: size, byteLength: b.length }); const pad = Buffer.alloc((4 - b.length % 4) % 4); chunks.push(b, pad); size += b.length + pad.length; return views.length - 1; };
  const list = (rows, type, kind = 5126) => { const flat = rows.flat(), a = kind === 5126 ? Float32Array.from(flat) : kind === 5125 ? Uint32Array.from(flat) : Uint16Array.from(flat); accessors.push({ bufferView: add(Buffer.from(a.buffer)), componentType: kind, count: rows.length, type }); return accessors.length - 1; };
  const meshes = [{ primitives: parts.map(p => { const used = new Map(), I = p.I.map(k => { if (!used.has(k)) used.set(k, used.size); return used.get(k); }), of = a => [...used.keys()].map(k => a[k]); return { attributes: { POSITION: list(of(p.P), 'VEC3'), NORMAL: list(of(p.N), 'VEC3'), TEXCOORD_0: list(of(p.T), 'VEC2'), _SHINE: list(of(p.S), 'VEC2'), JOINTS_0: list(of(p.J), 'VEC4', 5123), WEIGHTS_0: list(of(p.W), 'VEC4') }, indices: list(I.map(k => [k]), 'SCALAR', 5125), material: p.pic }; }) }];
  const inverse = list(joints.map(({ at }) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...at.map(v => -v), 1]), 'MAT4'), G = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0, ...joints.map((_, i) => i + 1)] }], nodes: [{ mesh: 0, skin: 0 }, ...joints.map(j => ({ name: j.name, translation: j.at }))], meshes, skins: [{ joints: joints.map((_, i) => i + 1), inverseBindMatrices: inverse }], materials: pictures.map((_, i) => ({ pbrMetallicRoughness: { baseColorTexture: { index: i } } })), textures: pictures.map((_, i) => ({ source: i })), images: pictures.map(p => ({ bufferView: add(p), mimeType: 'image/jpeg' })), accessors, bufferViews: views, buffers: [{ byteLength: size }] };
  let text = Buffer.from(JSON.stringify(G)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]); const h = Buffer.alloc(20), t = Buffer.alloc(8); h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + text.length + size, 8); h.writeUInt32LE(text.length, 12); h.writeUInt32LE(0x4e4f534a, 16); t.writeUInt32LE(size, 0); t.writeUInt32LE(0x004e4942, 4); writeFileSync(path, Buffer.concat([h, text, t, ...chunks]));
  console.log(`${path}: ${parts.reduce((s, p) => s + p.I.length / 3, 0)} triangles, ${pictures.length} pictures`);
}

if (kind === 'astronaut') {
  const A = open(src), H = open(extra), [gear, body] = A.parts, head = A.joints.findIndex(j => /Head_/.test(j.name)), neck = A.joints[head].at, tall = 18.4;
  /* the dome is the one round piece around the head; of the body only the suit stays, the head inside is never seen */
  const suit = keep(body, b => b.lo[1] < tall / 2), rest = keep(gear, b => !(b.hi[1] > neck[1] + 1.8 && b.lo[1] > neck[1] - 1.5));
  const all = H.parts.flatMap(p => p.P), lo = [0, 1, 2].map(k => Math.min(...all.map(v => v[k]))), hi = [0, 1, 2].map(k => Math.max(...all.map(v => v[k]))), K = 3.05 / (hi[1] - lo[1]), at = [neck[0], neck[1] - .42, neck[2] + .22], seat = v => [at[0] + (v[0] - (lo[0] + hi[0]) / 2) * K, at[1] + (v[1] - lo[1]) * K, at[2] + (v[2] - (lo[2] + hi[2]) / 2) * K];
  const helmet = H.parts.map(p => ({ ...p, P: p.P.map(seat), J: p.P.map(() => [head, 0, 0, 0]), W: p.P.map(() => [1, 0, 0, 0]), pic: 2 }));
  const amber = ([r, g, b]) => { const much = Math.max(0, Math.min(1, (r - Math.max(g, b) * 2.2) / 90)); return much ? [r, g, b].map((v, k) => v + (AMBER[k] * r / 255 - v) * much) : null; };
  const parts = [{ ...rest, pic: 0 }, { ...suit, pic: 1 }, ...helmet].map(p => ({ ...p, S: p.T.map(t => shineOf(p.look, t)) })); /* the visor is a nebula in the original: here a mirror without a colour of its own, everything else of the helmet stays */
  const sky = H.parts[0].look.light.out, dark = (c, i) => Math.max(sky[i], sky[i + 1], sky[i + 2]) > 6 || Math.max(...c) < 14 ? [16, 19, 25] : amber(c); save(out, parts, A.joints, [painted(gear.look, amber), painted(body.look, amber), painted({ ...H.parts[0].look, light: null }, dark)]);
} else if (kind === 'andromeda') {
  const A = open(src), S = [['Left', 1], ['Right', -1]];
  const joints = [['Hips', [0, .02, 0]], ['Spine', [0, .16, 0]], ['Spine2', [0, .34, 0]], ['Neck', [0, .62, .01]], ['Head', [0, .70, .03]], ...S.flatMap(([n, e]) => [[n + 'Arm', [e * .245, .61, -.02]], [n + 'ForeArm', [e * .31, .22, -.015]], [n + 'Hand', [e * .31, -.05, .04]], [n + 'UpLeg', [e * .085, .02, .015]], [n + 'Leg', [e * .135, -.40, .05]], [n + 'Foot', [e * .135, -.80, .015]]]), ['Cape', [-.1, .60, -.06]]].map(([name, at]) => ({ name: 'mixamorig:' + name, at }));
  const TRUNK = { Middle: 'Hips', Middlearmor: 'Hips', Joints1: 'Hips', Neck: 'Neck', Helmet: 'Head', Head: 'Head', Wires2: 'Head', Cape: 'Cape' }, LIMB = { Upperarms: 'Arm', Upperarms2: 'Arm', Joints3: 'Arm', Bolt: 'Arm', Joints5: 'ForeArm', Underarms: 'ForeArm', ArmArmor1: 'ForeArm', Hands: 'Hand', Legs1: 'UpLeg', Legs2: 'UpLeg', Joints2: 'Leg', Legs3: 'Leg', Legarmor: 'Leg', Joints4: 'Foot', Shoes: 'Foot' };
  const parts = A.parts.map(p => { const name = p.name.replace('_low', ''), of = pieces(p), where = []; p.I.forEach((k, i) => { const b = of[Math.floor(i / 3)], x = (b.lo[0] + b.hi[0]) / 2, y = (b.lo[1] + b.hi[1]) / 2, side = x > 0 ? 'Left' : 'Right'; where[k] = LIMB[name] ? side + LIMB[name] : TRUNK[name] || (name === 'Details' ? y > .4 ? side + 'Arm' : 'Hips' : y < .3 ? 'Spine' : 'Spine2'); });
    return { ...p, S: p.T.map(t => name === 'Cape' ? [0, 0] : shineOf(p.look, t)), J: p.P.map((_, k) => [Math.max(0, joints.findIndex(j => j.name === 'mixamorig:' + where[k])), 0, 0, 0]), W: p.P.map(() => [1, 0, 0, 0]) }; });
  /* all of it has one picture: one part, drawn at once */
  const one = { P: [], N: [], T: [], S: [], J: [], W: [], I: [], pic: 0 }; for (const p of parts) { const from = one.P.length; for (const k of ['P', 'N', 'T', 'S', 'J', 'W']) for (const v of p[k]) one[k].push(v); for (const k of p.I) one.I.push(k + from); } /* the game has no relief pictures: its folds, seams and the shade in its corners are painted on, as if the light came from above */
  const { look } = A.parts[0], { relief, shine } = look, lit = (c, i) => { const [x, y] = [0, 1].map(k => relief.out[i + k] / 127.5 - 1), k = Math.max(.25, 1 + .45 * y + .18 * x) * (.45 + .55 * shine.out[i] / 255) * 1.12; return c.map(v => v * k); };
  save(out, [one], joints, [painted(look, lit)]);
} else throw new Error('astronaut or andromeda');
