/* The shaders that trace the light of the factory once (bake.js). They draw on the sheet of site-trace.js: every square of it
   is a small place on a wall, a floor or a machine. A ray walks the tree of boxes; what it hits is found on the same sheet. */
import { HEAD } from './glsl.js';
import { LAMP } from './glsl-site.js';
import { DENSE, NONE } from './core/site-trace.js';

export const ROW = 1536;   // numbers per row of the table of sides
export const RAYS = `
uniform highp sampler2D uTree, uSides, uStraight, uB; uniform int uNodes; uniform vec3 uSky, uFill;
const float PI = 3.14159265;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
bool filled(vec3 p){ int i = 0; while (i < uNodes) { vec4 a = texelFetch(uTree, ivec2(i * 2, 0), 0), b = texelFetch(uTree, ivec2(i * 2 + 1, 0), 0); if (any(lessThan(p, a.xyz)) || any(greaterThan(p, b.xyz))) { i = int(a.w); continue; } if (b.w >= 0.) return true; i++; } return false; }
/* the nearest box: distance, which box, which of its sides (as in site-trace.js) */
float shoot(vec3 o, vec3 d, float far, out int box, out int side){
  vec3 v = 1. / (d + vec3(equal(d, vec3(0))) * 1e-9); int i = 0, row = (d.x > 0. ? 1 : 0) + (d.y > 0. ? 2 : 0) + (d.z > 0. ? 4 : 0); box = -1; side = 0; float t = far;
  while (i < uNodes) { vec4 a = texelFetch(uTree, ivec2(i * 2, row), 0), b = texelFetch(uTree, ivec2(i * 2 + 1, row), 0); vec3 p = (a.xyz - o) * v, q = (b.xyz - o) * v, lo = min(p, q), hi = max(p, q); float near = max(lo.x, max(lo.y, lo.z)), end = min(hi.x, min(hi.y, hi.z));
    if (near > end || end < 0. || near >= t) { i = int(a.w); continue; } if (b.w >= 0. && near >= 0.) { t = near; box = int(b.w); side = near == lo.x ? d.x > 0. ? 0 : 1 : near == lo.y ? d.y > 0. ? 2 : 3 : d.z > 0. ? 4 : 5; } i++; }
  return t; }
vec4 sideOf(int box, int side, int k){ int i = (box * 6 + side) * 3 + k; return texelFetch(uSides, ivec2(i % ${ROW}, i / ${ROW}), 0); }
/* the light that comes back along a ray; the last number is the part of the worn lamps, without colour. What glows by itself is left out, see fire() */
vec4 seen(vec3 o, vec3 d){
  int box, side; float t = shoot(o, d, 80., box, side); if (box < 0) return vec4(d.y > 0. ? uSky : vec3(0), 0);
  vec4 col = sideOf(box, side, 1); if (col.w < .5) return vec4(0);
  vec4 at = sideOf(box, side, 0); vec3 p = o + d * t; vec2 q = side < 2 ? p.zy : side < 4 ? p.xz : p.xy, uv = (at.xy + q * at.zw) / vec2(textureSize(uStraight, 0)); vec4 e = max(textureLod(uStraight, uv, 0.), 0.) + max(textureLod(uB, uv, 0.), 0.); return vec4(col.rgb * (e.rgb + uFill), dot(col.rgb, vec3(.3, .59, .11)) * e.a);
}
/* The fires and screens are small and bright: rays seldom find them, so each is asked by itself. A place on the g-th of them, and
   how much light comes from there: with the angles, before the shadow */
uniform sampler2D uFires; uniform int uFireN;
vec4 fire(int g, vec3 p, vec2 u, out vec3 col){ vec4 c = texelFetch(uFires, ivec2(0, g), 0), x = texelFetch(uFires, ivec2(1, g), 0), e = texelFetch(uFires, ivec2(2, g), 0); int s = int(c.w); vec3 n = vec3(0), h = x.xyz; n[s >> 1] = (s & 1) == 1 ? 1. : -1.; col = e.rgb; u = u * 2. - 1.; vec3 q = c.xyz + n * .02 + (s < 2 ? vec3(0, u) : s < 4 ? vec3(u.x, 0, u.y) : vec3(u, 0)) * h, L = q - p; float d2 = dot(L, L), d = sqrt(d2); L /= d; return vec4(L, max(-dot(n, L), 0.) * x.w / (d2 + x.w * .05)); }
float far(int g, vec3 p){ return distance(p, texelFetch(uFires, ivec2(0, g), 0).xyz); }
vec2 pair(int i, vec2 r){ return fract(vec2(.7548777, .5698403) * float(i) + r); }`;
/* where the square being drawn lies in the building */
const PLACE = `
flat in vec4 vAt, vUV, vEnd; uniform float uScale;
vec3 lift(vec2 q, float o){ int s = int(vUV.w); float c = vUV.z + ((s & 1) == 1 ? o : -o); return s < 2 ? vec3(c, q.y, q.x) : s < 4 ? vec3(q.x, c, q.y) : vec3(q, c); }
vec3 facing(){ int s = int(vUV.w); float k = (s & 1) == 1 ? 1. : -1.; return s < 2 ? vec3(k, 0, 0) : s < 4 ? vec3(0, k, 0) : vec3(0, 0, k); }
vec2 onSide(){ vec2 lo = min(vUV.xy, vEnd.xy), hi = max(vUV.xy, vEnd.xy); return clamp(vUV.xy + (gl_FragCoord.xy / uScale - vAt.xy) * vAt.zw, lo + .004, hi - .004); }
/* A square may lie under another box, at the foot of a wall. Then the nearest open place stands in for it, less than a square away;
   \`b\` is the open place on the other side, if there is one */
bool open(inout vec2 a, out vec2 b){
  b = a; if (!filled(lift(a, .03))) return true; vec2 lo = min(vUV.xy, vEnd.xy) + .004, hi = max(vUV.xy, vEnd.xy) - .004, was = a; float w = 1.05 / (${DENSE}. * uScale);
  for (int r = 1; r < 5; r++) for (int k = 0; k < 8; k++) { float t = float(k) * PI / 4. * 3.; vec2 d = vec2(cos(t), sin(t)); if (r < 3 && (k & 1) == 1) continue; d = sign(d) * step(.1, abs(d)); vec2 q = was + d * w * float(r) / 4.; if (any(lessThan(q, lo)) || any(greaterThan(q, hi))) continue; if (!filled(lift(q, .03))) { a = b = q; for (int j = r; j < 5; j++) { vec2 e = was - d * w * float(j) / 4.; if (any(lessThan(e, lo)) || any(greaterThan(e, hi))) break; if (!filled(lift(e, .03))) { b = e; break; } } return true; } }
  return false; }`;
export const TILES = `${HEAD}
uniform sampler2D uTiles; uniform vec2 uSize; uniform float uScale; uniform int uFrom; flat out vec4 vAt, vUV, vEnd;
void main(){ int i = uFrom + gl_InstanceID; vec4 r = texelFetch(uTiles, ivec2(0, i), 0); vAt = texelFetch(uTiles, ivec2(1, i), 0); vUV = texelFetch(uTiles, ivec2(2, i), 0); vEnd = texelFetch(uTiles, ivec2(3, i), 0); vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(mix(r.xy, r.zw, c) / uSize * 2. - 1., 0, 1); }`;
/* how much of a lamp is seen: four shadow maps, each drawn from another point of it */
export const MASK = `${HEAD}
out vec4 o; ${LAMP}${RAYS}${PLACE}
uniform highp sampler2DArrayShadow uMaps; uniform int uId, uCh; uniform vec3 uOff[4]; uniform float uPart;
void main(){ vec2 a = onSide(), b; open(a, b); vec3 n = facing(), p = lift(a, 0.); if (lampOf(lampsAt(p + n * .05), uCh) != uId) discard; vec4 q = uL[uId * 3]; vec3 L = q.xyz - p; float d = length(L), nl = dot(n, L) / d; if (nl <= 0. || d > q.w || L.y < 0.) discard; float s = 0.;
  for (int i = 0; i < 4; i++) { vec3 z = lens(n * (.025 + .045 * (1. - nl)) - L - uOff[i]); s += texture(uMaps, vec4(z.xy, float(i), z.z - .0002)); } o = vec4(s * .25 * uPart); }`;
/* the light that arrives straight from lamps and moon */
export const DIRECT = `${HEAD}
out vec4 o; ${LAMP}${RAYS}${PLACE}
uniform sampler2D uMask0, uMask1; uniform highp sampler2DShadow uMoon; uniform mat4 uMoonM; uniform vec3 uSun, uSunC; uniform vec2 uMoonK;
void main(){ vec2 a = onSide(), b; bool ok = open(a, b); vec3 n = facing(), p = lift(a, 0.); vec2 uv = gl_FragCoord.xy / vec2(textureSize(uMask0, 0)) * 2.; vec4 m0 = texture(uMask0, uv), m1 = texture(uMask1, uv); uvec2 q = lampsAt(p + n * .05); o = vec4(0);
  for (int c = 0; c < 7; c++) { int id = lampOf(q, c); if (id == ${NONE}) continue; vec4 s = uL[id * 3], g = uL[id * 3 + 1], e = uL[id * 3 + 2]; vec3 L = s.xyz - p; float d = length(L); if (d > s.w) continue; float k = cone(L.y / d) * reach(d, s.w) * max(dot(n, L) / d, 0.) * (c < 4 ? m0[c] : m1[c - 4]); if (g.w > .5) o.a += dot(e.rgb, vec3(.3, .59, .11)) * k; else o.rgb += e.rgb * k; }
  float sl = dot(n, uSun); if (sl > 0.) { float s = 0.; for (int i = 0; i < 9; i++) { vec2 j = (vec2(i % 3, i / 3) - 1.) * .066; vec3 z = (uMoonM * vec4(lift(a + j, .05), 1)).xyz * .5 + .5; s += texture(uMoon, z - vec3(0, 0, uMoonK.y)); } o.rgb += uSunC * sl * s / 9.; }
  if (!ok) o = vec4(0, 0, 0, -1); }`;
/* one more bounce: the light on everything that is seen from here. Where a square lies under a wall, half of the rays start on either side of it, and the darker side counts: light must not creep under walls */
export const GATHER = `${HEAD}
out vec4 o; ${RAYS}${PLACE} uniform int uFirst, uRays;
void main(){ vec2 a = onSide(), b; if (!open(a, b)) { o = vec4(0, 0, 0, -1); return; } vec3 n = facing(), x = abs(n.y) > .5 ? vec3(1, 0, 0) : vec3(0, 1, 0), y = cross(n, x), p = lift(a, .01), q = lift(b, .01); vec2 r = vec2(hash(gl_FragCoord.xy), hash(gl_FragCoord.yx + 71.7)); vec4 s0 = vec4(0), s1 = vec4(0);
  for (int i = 0; i < uRays; i++) { vec2 u = pair((uFirst + i) / 2 * 2 + (a == b ? i & 1 : 0), r); float f = u.x * 2. * PI, m = sqrt(u.y); vec4 e = min(seen((i & 1) == 0 ? p : q, x * (cos(f) * m) + y * (sin(f) * m) + n * sqrt(1. - u.y)), vec4(14)); if ((i & 1) == 0) s0 += e; else s1 += e; }
  vec3 f0 = vec3(0), f1 = vec3(0); int m = max(1, uRays / 16); for (int g = 0; g < uFireN; g++) for (int i = 0; i < m; i++) { vec3 c; vec4 l = fire(g, p, pair(uFirst / 16 + i, r + float(g) * .31), c); float k = max(dot(n, l.xyz), 0.) * l.w / PI; if (k * c.r < .0008 && k * c.b < .0008) { if (i == 0 && l.w < .0002) break; continue; } float d = far(g, p) + 1.5; int b1, s2; vec3 w = l.xyz; shoot(p, w, d, b1, s2); if (b1 >= 0 && sideOf(b1, s2, 2).r > 0.) f0 += c * k; if (a != b) { shoot(q, w, d, b1, s2); if (b1 >= 0 && sideOf(b1, s2, 2).r > 0.) f1 += c * k; } }
  f0 /= float(m); f1 = a == b ? f0 : f1 / float(m); s0.rgb += f0 * float(uRays) * .5; s1.rgb += f1 * float(uRays) * .5;
  if (a == b) o = (s0 + s1) / float(uRays); else o = (dot(s0.rgb, vec3(1)) < dot(s1.rgb, vec3(1)) ? s0 : s1) * 2. / float(uRays); }`;
/* The noise is smoothed inside a side, and the part of the worn lamps is written as a share of the one that is nearest */
export const SMOOTH = `${HEAD}
out vec4 o; uniform sampler2D uRaw; uniform bool uWhole; ${LAMP}${RAYS}${PLACE}
void main(){ ivec2 at = ivec2(gl_FragCoord.xy), lo = ivec2(vAt.xy), hi = lo + ivec2(abs((vEnd.xy - vUV.xy) / vAt.zw) + .5) - 1; vec4 s = vec4(0); float w = 0.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { ivec2 q = clamp(at + ivec2(i, j), lo, hi); vec4 e = texelFetch(uRaw, q, 0); if (e.a < 0.) continue; float k = exp(-float(i * i + j * j) * .32); s += e * k; w += k; } s /= max(w, 1e-4);
  if (uWhole) s += max(texelFetch(uStraight, at, 0), 0.);   // all the light together, for the mirrors on the floor
  vec2 a = onSide(), b; open(a, b); int id = lampOf(lampsAt(lift(a, .05)), 7); if (id == ${NONE}) { s.rgb += s.a * vec3(1., .8, .55); s.a = 0.; } else s.a /= max(dot(uL[id * 3 + 2].rgb, vec3(.3, .59, .11)), .01); o = vec4(s.rgb + uFill, s.a); }`;
/* the points in the air, one layer of them at a time: light from all around, and which way it leans */
export const POINTS = `${HEAD}
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; ${LAMP}${RAYS} uniform vec3 uZero, uStep; uniform float uLayer; uniform int uRays; uniform bool uOpen;
bool out1(inout vec3 p){ if (!filled(p)) return true; for (int r = 1; r < 5; r++) for (int k = 0; k < 6; k++) { vec3 d = vec3(0); d[k >> 1] = (k & 1) == 1 ? 1. : -1.; vec3 q = p + d * float(r) * .14; if (!filled(q)) { p = q; return true; } } return false; }
void main(){ vec3 p = uZero + vec3(gl_FragCoord.xy - .5, uLayer) * uStep; bool ok = out1(p); if (!uOpen) { int b, k; shoot(p, vec3(.02, 1, .01), 40., b, k); if (b < 0) { o0 = o1 = o2 = vec4(0); return; } } vec2 r = vec2(hash(gl_FragCoord.xy + uLayer * 17.3), hash(gl_FragCoord.yx + uLayer * 31.1 + 9.)); mat4x3 s = mat4x3(0); int id = lampOf(lampsAt(p), 7); vec3 worn = id == ${NONE} ? vec3(1., .8, .55) : uL[id * 3 + 2].rgb / max(dot(uL[id * 3 + 2].rgb, vec3(.3, .59, .11)), .01);
  for (int i = 0; i < uRays; i++) { vec2 u = pair(i, r); float y = 1. - 2. * u.y, f = u.x * 2. * PI, m = sqrt(max(1. - y * y, 0.)); vec3 d = vec3(cos(f) * m, y, sin(f) * m); vec4 e = min(seen(p, d), vec4(6)); vec3 c = e.rgb + worn * e.a * .9; s[0] += c; s[1] += c * d.x; s[2] += c * d.y; s[3] += c * d.z; }
  for (int g = 0; g < uFireN; g++) for (int i = 0; i < 6; i++) { vec3 c; vec4 l = fire(g, p, pair(i, r + float(g) * .31), c); float k = l.w / (4. * PI) * float(uRays) / 6.; if (l.w * c.r < .003 && l.w * c.b < .003) continue; int b1, s2; shoot(p, l.xyz, far(g, p) + 1.5, b1, s2); if (b1 < 0 || sideOf(b1, s2, 2).r <= 0.) continue; c *= k; s[0] += c; s[1] += c * l.x; s[2] += c * l.y; s[3] += c * l.z; }
  float k = 1. / float(uRays); vec4 q[3]; for (int c = 0; c < 3; c++) { q[c] = vec4(s[0][c], vec3(s[1][c], s[2][c], s[3][c]) * 2.) * k; float l = length(q[c].yzw), most = .8 * q[c].x; if (l > most) q[c].yzw *= most / l; q[c].x += uFill[c]; } o0 = q[0]; o1 = q[1]; o2 = q[2]; }`;
/* copies a layer of the first, rough points into the finer ones, or lays the traced ones over them */
export const LAYER = `${HEAD}
in vec2 uv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; uniform sampler3D uA, uBB, uC; uniform vec4 uBox[2]; uniform vec3 uZero, uStep; uniform float uLayer; uniform bool uSame;
void main(){ vec3 q; if (uSame) q = vec3(uv, (uLayer + .5) / float(textureSize(uA, 0).z)); else { vec3 N = vec3(textureSize(uA, 0)), p = uZero + vec3(gl_FragCoord.xy - .5, uLayer) * uStep; q = ((p - uBox[0].xyz) / uBox[1].xyz * (N - 1.) + .5) / N; } o0 = textureLod(uA, q, 0.); o1 = textureLod(uBB, q, 0.); o2 = textureLod(uC, q, 0.); }`;
