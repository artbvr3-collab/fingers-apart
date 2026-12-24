/* Smoke and the fire of a blast: a march through the grid of core/smoke.js, at a quarter of the size, only while one of them is in view.
   A look goes in big steps until it meets smoke and in small ones through it, and stops when nothing shines through any more, after about a
   metre: so a big cloud costs as much as a small one. HAZE writes light and what still shines through, OVER lays that on the picture. */
import { HEAD, SKY, DEPTH } from './glsl.js';
import { LAMP, LIVE, SPOTS, AIRY } from './glsl-site.js';
import { SIZE, W, H, CLOUD } from './core/smoke.js';

export const PUFFS = 2, GRAIN = 32;   // blasts at the same time; the size of the block of noise
const f = v => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; }, box = `vec3(${SIZE.map(f)})`;
export const HAZE = `${HEAD}
in vec2 uv; out vec4 o; ${DEPTH}${SKY}${LAMP}${LIVE}
uniform mat4 uInv; uniform vec3 uEye, uMe; uniform float uTime; uniform int uNear[${AIRY}], uNN; uniform vec4 uFP[${SPOTS - 1}], uFC[${SPOTS - 1}]; uniform int uFN;
uniform sampler3D uFull, uGrain; uniform vec4 uS[${CLOUD.most}]; uniform float uSlot[${CLOUD.most}]; uniform int uSN; uniform vec4 uB[${PUFFS}], uBK[${PUFFS}]; uniform int uBN;   // clouds: a corner of the box, how thick it is; where in the texture. Blasts: middle, radius; how thick, how hot
/* beside a wall the free cells count alone, or the smoke would keep away from it */
float cloud(vec3 p){ float n = 0.; for (int i = 0; i < ${CLOUD.most}; i++) { if (i >= uSN) break; vec3 q = (p - uS[i].xyz) / ${box}; if (any(lessThan(q, vec3(0))) || any(greaterThan(q, vec3(1)))) continue; vec2 t = texture(uFull, vec3(q.x, q.z, (clamp(q.y * ${f(H)}, .5, ${f(H - .5)}) + uSlot[i] * ${f(H)}) / ${f(H * CLOUD.most)})).rg; n = max(n, t.r / max(t.g, .12) * uS[i].w); } return min(n, 1.); }
vec4 grain(vec3 p){ return texture(uGrain, p * .19 + uTime * vec3(.010, -.022, .007)); }
float fine(vec3 p){ return texture(uGrain, p * .55 - uTime * vec3(.016, .045, -.012)).a; }
vec2 span(vec3 a, vec3 b){ vec3 lo = min(a, b), hi = max(a, b); return vec2(max(max(lo.x, lo.y), lo.z), min(min(hi.x, hi.y), hi.z)); }
void main(){
  vec4 a = uInv * vec4(uv * 2. - 1., 1, 1); vec3 d = normalize(a.xyz / a.w - uEye); float end = length(view(uv)), t0 = 1e9, t1 = 0.; o = vec4(0, 0, 0, 1);
  for (int i = 0; i < ${CLOUD.most}; i++) { if (i >= uSN) break; vec2 s = span((uS[i].xyz - uEye) / d, (uS[i].xyz + ${box} - uEye) / d); if (s.y > max(s.x, 0.)) { t0 = min(t0, max(s.x, 0.)); t1 = max(t1, s.y); } }
  for (int i = 0; i < ${PUFFS}; i++) { if (i >= uBN) break; vec3 w = uB[i].xyz - uEye; float m = dot(w, d), h = uB[i].w * uB[i].w - dot(w, w) + m * m; if (h > 0. && m + sqrt(h) > 0.) { h = sqrt(h); t0 = min(t0, max(m - h, 0.)); t1 = max(t1, m + h); } }
  t1 = min(t1, end); if (t0 >= t1) return;
  vec3 me = uMe - uEye, light = vec3(0), E = vec3(0); float ml = dot(me, me), T = 1., t = t0 + .28 * noise(gl_FragCoord.xy); int seen = 0;
  for (int i = 0; i < 56; i++) {
    if (t >= t1 || T < .02) break; vec3 p = uEye + d * t; float n = 0., fire = 0., soot = 0.; vec4 big = grain(p); vec3 q0 = p + (big.rgb - .5) * vec3(1.5, 1.1, 1.5); float raw = uSN > 0 ? cloud(q0) : 0., g = big.a * .55; if (raw > .02 || uBN > 0) g += fine(p) * .45;   // the billows: the place is moved by the noise before it is looked up
    if (raw > .02) { float low = g * .80; n = smoothstep(low, low + .20, raw); vec3 w = p - uEye; n *= mix(.05, 1., smoothstep(.45, 1.5, length(w - me * clamp(dot(w, me) / ml, 0., 1.)))); }   // it leaves the player and the way there free enough to see the own figure
    for (int k = 0; k < ${PUFFS}; k++) { if (k >= uBN) break; float r = length(p - uB[k].xyz) / uB[k].w; if (r > 1.) continue; float b = smoothstep(.0, .26, 1. - r - (g - .28) * 1.5); soot += b * uBK[k].x; fire += b * uBK[k].y * smoothstep(1.05, .15, r + g * .75); }
    float all = n + soot; if (all < .012) { t += .26 + t * .006; continue; }
    float st = .12 + t * .007, cut = 1. - exp(-(n * 3.7 + soot * 3.4) * st); st = min(st, t1 - t + .01);
    if (seen % 4 == 0) { vec4 r, g2, b; grid(p, r, g2, b); vec4 q = vec4(1, 0, .5, 0); E = max(vec3(dot(r, q), dot(g2, q), dot(b, q)), vec3(0)); } seen++;
    float up = exp(-1.5 * (uSN > 0 ? cloud(q0 + vec3(0, .55, 0)) : 0.)), fold = clamp(.5 + (g - grain(p + vec3(.06, .34, .04)).a * .55 - fine(p + vec3(.03, .13, .02)) * .45) * 2.6, 0., 1.); vec3 e = E * (.42 + .45 * up);
    for (int k = 0; k < 3; k++) { if (k >= uNN) break; int id = uNear[k]; vec4 a0 = uL[id * 3], a2 = uL[id * 3 + 2]; vec3 L = a0.xyz - p; float r = length(L); if (r > a0.w) continue; float c = cone(L.y / r); if (c <= 0.) continue; vec3 w = lens(-L); e += a2.rgb * c * reach(r, a0.w) * (.08 + .34 * up) * texture(uStill, vec4(w.xy, float(id), w.z - .0003)); }
    { vec3 w = (uMoonM * vec4(p, 1)).xyz * .5 + .5; e += uSunC * .22 * up * texture(uMoon, vec3(w.xy, w.z - .001)); }
    { vec3 L = uTP - p; float r = length(L), k = torch(L, r); if (k > .001) { vec3 z = spotUV(0, p); e += uTC * k * .16 * smoothstep(.2, 2.2, r) * texture(uLive, vec4(z.xy, 0., z.z - .0004)) * exp(-1.3 * (uSN > 0 ? cloud(q0 + L / r * .5) : 0.)); } }   // close to the lamp it would only dazzle
    for (int k = 0; k < ${SPOTS - 1}; k++) { if (k >= uFN) break; vec3 L = uFP[k].xyz - p; float r2 = dot(L, L), r = sqrt(r2); if (r < uFP[k].w) e += uFC[k].rgb * .22 * pow(1. - r / uFP[k].w, 2.) / (r2 + .8 + uFC[k].a); }
    e = e / (1. + max(e.r, max(e.g, e.b)) * .35); vec3 tone = mix(vec3(.80, .85, .88), vec3(.20, .175, .16), soot / all); light += T * cut * (e * tone * mix(.42, 1.35, fold) * (.75 + .5 * g) + vec3(9., 3.4, .7) * fire * fire + vec3(3.4, .55, .05) * fire); T *= 1. - cut; t += st;
  }
  T = max(0., (T - .02) / .98); o = vec4(min(light, vec3(20.)), T);
}`;
/* over the picture: light + picture · T. Near an edge only those of the small picture count that lie as far away. uCut 1: over the light of
   the air instead, which the last pass adds: what hangs behind the front of a cloud goes, and so do the dark corners behind it */
export const OVER = `${HEAD}
in vec2 uv; out vec4 o; uniform sampler2D uT; ${DEPTH} uniform float uCut; uniform mat4 uInv; uniform vec3 uEye; uniform vec4 uS[${CLOUD.most}]; uniform int uSN;
void main(){ vec2 n = vec2(textureSize(uT, 0)), c = floor(uv * n) + .5, e = uv * n - c; float z = far(uv), w = 0.; vec4 s = vec4(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 q = vec2(x, y), u = (c + q) / n, g = q - e; float k = exp(-dot(g, g) * .6) / (.03 + abs(far(u) - z) / z); s += textureLod(uT, u, 0.) * k; w += k; } s /= w;
  if (uCut < .5) { o = s; return; } if (s.a > .999) { o = vec4(1, 1, 1, 0); return; }
  vec4 a = uInv * vec4(uv * 2. - 1., 1, 1); vec3 d = normalize(a.xyz / a.w - uEye); float t = 1e9; for (int i = 0; i < ${CLOUD.most}; i++) { if (i >= uSN) break; vec3 p = (uS[i].xyz - uEye) / d, q = (uS[i].xyz + ${box} - uEye) / d, l = min(p, q), h = max(p, q); float t0 = max(max(l.x, l.y), l.z); if (min(min(h.x, h.y), h.z) > max(t0, 0.)) t = min(t, max(t0, 0.)); }
  float D = min(length(view(uv)), 26.); o = vec4(vec3(mix(clamp(t / D, 0., 1.), 1., s.a)), 1. - s.a); }`;
/* a block of noise that repeats, four different ones */
export function grain(n = GRAIN) { const four = [7, 77, 777, 7777].map(s => one(n, s)), out = new Uint8Array(4 * n ** 3); for (let i = 0; i < out.length; i++) out[i] = four[i & 3][i >> 2]; return out; }
function one(n, seed) {
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, out = new Float32Array(n ** 3), fade = t => t * t * (3 - 2 * t);
  for (const [cells, weight] of [[4, .55], [8, .3], [16, .15]]) { const v = Array.from({ length: cells ** 3 }, rand), at = (x, y, z) => v[(z % cells) * cells * cells + (y % cells) * cells + x % cells], s = cells / n; for (let z = 0, c = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, c++) { const X = x * s, Y = y * s, Z = z * s, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z), a = fade(X - i), b = fade(Y - j), g = fade(Z - k), mix = (p, q, t) => p + (q - p) * t; out[c] += weight * mix(mix(mix(at(i, j, k), at(i + 1, j, k), a), mix(at(i, j + 1, k), at(i + 1, j + 1, k), a), b), mix(mix(at(i, j, k + 1), at(i + 1, j, k + 1), a), mix(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), a), b), g); } }
  let lo = 1, hi = 0; for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return Uint8Array.from(out, v => (v - lo) / (hi - lo) * 255);
}
