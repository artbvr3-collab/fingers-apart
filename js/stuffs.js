/* Photographs of materials (stuffs/, made by tools/stuffs.mjs), laid over the painted ones of glsl.js. Which sheet lies on which material, and how many metres it covers;
   only a place whose dress says `stuffs: true` fetches them. Until they are there, or when they do not come, the painted materials stand as before. */
export const SIZE = 1024, SHEETS = [
  { name: 'Concrete046', on: 5, wide: 2.8 }, { name: 'Concrete047A', on: 29, wide: 2.6 }, { name: 'Bricks085', on: 25, wide: 1.8 }, { name: 'PaintedMetal012', on: 27, wide: 2.6 },
  { name: 'CorrugatedSteel005', on: 11, wide: 1.9 }, { name: 'Planks023A', on: 15, wide: 1.8 }, { name: 'DiamondPlate008C', on: 16, wide: 1.1 }, { name: 'Rock051', on: 30, wide: 3.2 }, { name: 'Grass004', on: 31, wide: 2.2 },
];
/* the picture of the land on the horizon (tools/backdrop.mjs): its size, and from how many degrees under the horizon to how many over it */
export const WIDE = 8192, HIGH = 776, LOW = -4, TOP = 30.1;
/* what the photographs do to a material, in the place of its painted one: `real` is its number, m is -1 so that SURFACE passes it by. The joints, runs of water, oil and wet places of the
   painted ones stay, because they keep to the building and not to the sheet. The pictures are read with slopes taken from the place itself, or an edge would show where the side changes */
export const STUFFS = `
uniform mediump sampler2DArray uStuffs; uniform float uStuff; const int SHEET[32] = int[32](${Array.from({ length: 32 }, (_, m) => SHEETS.findIndex(s => s.on === m)).join(', ')}); const float ONCE[${SHEETS.length}] = float[${SHEETS.length}](${SHEETS.map(s => (1 / s.wide).toFixed(5)).join(', ')});
int stuffed(float m){ int k = int(m + .5); return uStuff > 0. && k < 32 ? SHEET[k] : -1; }`;
export const LAID = `  if (sheet >= 0) {
    m = int(vM + .5); vec3 px = dFdx(vP), py = dFdy(vP), T = flatUp || an.z >= an.x ? vec3(1, 0, 0) : vec3(0, 0, 1), B = flatUp ? vec3(0, 0, 1) : vec3(0, 1, 0); vec2 way = vec2(1, -1) * ONCE[sheet], at = u * way, gx = vec2(dot(px, T), dot(px, B)) * way, gy = vec2(dot(py, T), dot(py, B)) * way;
    if (m == 5 || m == 29) { vec2 id = floor(u / (m == 5 ? vec2(1.8, 1.4) : vec2(3.))); at += vec2(h1(id + 17.), h1(id + 41.)); }   // every panel and every slab was cast by itself, so the sheet does not repeat
    vec3 a = textureGrad(uStuffs, vec3(at, sheet * 2), gx, gy).rgb, e = textureGrad(uStuffs, vec3(at, sheet * 2 + 1), gx, gy).rgb; a *= a * 4.; vec2 lean = e.rg * 2. - 1.; float s = fbm(u * .7), deep = 1.; rough = clamp(e.b, .2, .95); vec3 bare = c;
    if (m == 27) { float l = dot(a, vec3(.3, .59, .11)), chip = smoothstep(.62, .30, l) * smoothstep(.44, .58, fbm(u * .55 + 21.)); c = mix(c * mix(vec3(1), max(a, vec3(.75)), .7) * (.80 + .34 * s), vec3(.135, .066, .034) * (.55 + a * 1.9), chip); rough = mix(.40 + .16 * s, .78, chip); metal = chip * .15; }
    else { float l = dot(a, vec3(.3, .59, .11)); if (m == 30) a = mix(a, vec3(l), smoothstep(.30, .60, dot(bare, vec3(.3, .59, .11)))); c *= a * (.76 + s * .48); if (m == 25) c = mix(c, vec3(.21, .19, .165) * (.7 + .3 * s), smoothstep(1.35, 2.1, l) * .8); }   // pale rock is salt, on which no moss grows; mortar keeps its own grey between bricks of any colour
    if (m == 5) { vec2 q = vec2(1.8, 1.4); c *= 1. - .5 * max(line(u.x, q.x, .008), line(u.y, q.y, .008)); vec2 w = abs(fract(u / q) - .5) * q; c *= 1. - .6 * smoothstep(.035, .02, length(w - vec2(.55, .4))) * near; deep = 1.4; }
    if (m == 5 || m == 25) { if (!flatUp) { c *= 1. - .30 * smoothstep(.55, .85, n2(vec2(u.x * 3.1, u.y * .22))); c *= mix(.55, 1., smoothstep(0., .6, foot + s * .4)); } }
    if (m == 27 && !flatUp) c *= mix(.66, 1., smoothstep(0., .7, foot + s * .4 - .1));
    if (m == 29) { float wet = smoothstep(.47, .60, fbm(u * .42 + 5.)), oil = smoothstep(.62, .74, fbm(u * .9 + 40.)); c *= .92 + .16 * h1(floor(u / 3.) + 3.); c *= 1. - .55 * max(line(u.x, 3., .009), line(u.y, 3., .009)); c = mix(c, c * vec3(.42, .39, .36), oil * .7); c *= 1. - wet * .38; deep = 1. - wet; rough = mix(mix(rough, .34, oil * .6), .07, wet); }
    if (m == 11) metal = .25; if (m == 16) metal = .3; if (m == 30) deep = 1.3;
    n = normalize(n + (T * lean.x + B * lean.y) * deep);
  }
`;
const picture = async file => { const r = await fetch(file); if (!r.ok) throw new Error(r.status); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); };
/* an array of pictures on the card: layer 2k the colour of sheet k, 2k + 1 how it leans. Fills one picture a step; `ready` when all are there */
export class Stuffs {
  /* back: the picture on the horizon, if the place has one */
  constructor(gl, back) {
    this.gl = gl; if (back) picture(`stuffs/${back}.webp`).then(p => { this.far = p; }, e => { this.lost = true; console.warn(`${back}: ${e.message}`); }); else this.lost = true; this.ready = false; this.came = []; this.n = 0; const names = SHEETS.flatMap(s => [`${s.name}.c`, `${s.name}.n`]); this.want = names.length;
    for (const [i, name] of names.entries()) picture(`stuffs/${name}.webp`).then(p => this.came.push([i, p]), e => { this.failed = true; console.warn(`${name}: ${e.message}`); });
  }
  /* everything on the card, or known not to come */
  get whole() { return (this.ready || !!this.failed) && (!!this.back || !!this.lost); }
  step() {
    if (this.far) { const { gl, far: p } = this, T = gl.TEXTURE_2D; this.far = null; const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(T, t); gl.texStorage2D(T, 5, gl.SRGB8_ALPHA8, p.width, p.height); gl.texSubImage2D(T, 0, 0, 0, p.width, p.height, gl.RGBA, gl.UNSIGNED_BYTE, p); gl.generateMipmap(T); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindTexture(T, null); p.close(); this.back = t; return; }
    if (this.ready || this.failed || !this.came.length) return; const { gl } = this, T = gl.TEXTURE_2D_ARRAY; gl.activeTexture(gl.TEXTURE0 + 9);
    if (!this.tex) { this.tex = gl.createTexture(); gl.bindTexture(T, this.tex); gl.texStorage3D(T, Math.log2(SIZE) + 1, gl.RGBA8, SIZE, SIZE, this.want); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T, k, gl.REPEAT); const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(T, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    const [i, p] = this.came.pop(); gl.bindTexture(T, this.tex); gl.texSubImage3D(T, 0, 0, 0, i, SIZE, SIZE, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); p.close(); if (++this.n === this.want) { gl.generateMipmap(T); this.ready = true; } gl.bindTexture(T, null);
  }
}
