/* Wet and polished floors of a site show what stands over them: one ray per place, at half the size of the picture, drawn by
   itself and laid over it afterwards. It goes through the boxes of site-trace.js, whose light is on the traced sheet, and past
   the people, the loose cover and the shutters. Only at the highest "Light detail". */
import { HEAD, SKY, DEPTH } from './glsl.js';
import { LAMP, LIVE, WET, PEOPLE, SOLIDS } from './glsl-site.js';
import { RAYS } from './glsl-bake.js';
import { NONE } from './core/site-trace.js';

export const MIRROR = `${HEAD}
in vec2 uv; out vec4 o; ${DEPTH}${SKY}${LAMP}${LIVE}${RAYS}${WET}
uniform mat4 uInv; uniform vec3 uEye; uniform sampler2D uAll; uniform highp sampler2D uLimbs; uniform vec4 uGroup[${PEOPLE * 2}], uSolid[${SOLIDS * 3}]; uniform int uGroups, uSolids;
/* the nearest limb: a capsule, thick in the middle of its two ends */
float limb(vec3 o, vec3 d, vec3 a, vec3 b, float r, out vec3 n){ vec3 ba = b - a, oa = o - a; float bb = dot(ba, ba), bd = dot(ba, d), bo = dot(ba, oa), rd = dot(d, oa), oo = dot(oa, oa), A = bb - bd * bd, B = bb * rd - bo * bd, C = bb * oo - bo * bo - r * r * bb, h = B * B - A * C, t = -1.;
  if (h >= 0. && bb > 1e-6) { t = (-B - sqrt(h)) / A; float y = bo + t * bd; if (y > 0. && y < bb) { n = (oa + d * t - ba * y / bb) / r; return t; } } vec3 c = bb > 1e-6 && bo + max(t, 0.) * bd > bb * .5 ? o - b : oa; float e = dot(d, c); h = e * e - dot(c, c) + r * r; if (h < 0.) return -1.; t = -e - sqrt(h); n = (c + d * t) / r; return t; }
/* light on something that moves: from the points in the air, and straight from the lamps near by */
vec3 lightAt(vec3 p, vec3 n){ vec4 r, g, b, k = vec4(1, n); grid(p + n * .15, r, g, b); vec3 s = max(vec3(dot(r, k), dot(g, k), dot(b, k)), vec3(0)); uvec2 q = lampsAt(p); for (int i = 0; i < 7; i++) { int id = lampOf(q, i); if (id == ${NONE}) continue; vec4 a = uL[id * 3]; vec3 L = a.xyz - p; float d = length(L), nl = dot(n, L) / d; if (d > a.w || nl <= 0.) continue; float f = cone(L.y / d) * reach(d, a.w) * nl; if (f > .002) f *= texture(uStill, vec4(lens(n * .05 - L).xy, float(id), lens(n * .05 - L).z - .0004)); s += uL[id * 3 + 2].rgb * f; } return s; }
void main(){
  o = vec4(0); vec4 h = uInv * vec4(uv * 2. - 1., texelFetch(uD, ivec2(gl_FragCoord.xy), 0).r * 2. - 1., 1); vec3 p = h.xyz / h.w, V = uEye - p; float dist = length(V); if (dist > FAR1) return; vec3 v = V / dist; vec2 w = wetAt(p, dist); if (w.x * w.y < .02) return;
  vec2 e = (vec2(n2(p.xz * 2.3), n2(p.xz * 2.3 + 40.)) - .5) * .014; vec3 n = normalize(vec3(e.x, 1, e.y)), d = reflect(-v, n), col = vec3(0); d.y = max(d.y, .02); p.y += .015; float F = min(1., (.05 + .95 * pow(1. - max(dot(n, v), 0.), 5.)) * 1.35) * w.x * w.y;
  int box, side; float t = shoot(p, d, 24., box, side);
  vec3 N = vec3(0), tint = vec3(0), glow = vec3(0); bool moving = false;
  for (int g = 0; g < uGroups; g++) { vec4 s = uGroup[g * 2], k = uGroup[g * 2 + 1]; vec3 c = p - s.xyz; float b = dot(c, d), q = b * b - dot(c, c) + s.w * s.w; if (q < 0. || -b + sqrt(q) < 0.) continue;
    for (int i = int(k.x); i < int(k.y); i++) { vec4 A = texelFetch(uLimbs, ivec2(0, i), 0), B = texelFetch(uLimbs, ivec2(1, i), 0); vec3 m; float z = limb(p, d, A.xyz, B.xyz, (A.w + B.w) * .5, m); if (z > .02 && z < t) { t = z; N = m; tint = texelFetch(uLimbs, ivec2(2, i), 0).rgb; vec4 G = texelFetch(uLimbs, ivec2(3, i), 0); glow = G.a < 0. ? G.rgb * (pow(1. - max(dot(m, -d), 0.), 3.) * .9 + .02) + tint * -G.a : G.rgb * G.a; moving = true; } } }
  for (int i = 0; i < uSolids; i++) { vec3 lo = uSolid[i * 3].xyz, hi = uSolid[i * 3 + 1].xyz, iv = 1. / d, a = (lo - p) * iv, b = (hi - p) * iv, m = min(a, b), M = max(a, b); float z = max(m.x, max(m.y, m.z)), y = min(M.x, min(M.y, M.z)); if (z > y || z < 0. || z >= t) continue; t = z; N = -sign(d) * vec3(equal(m, vec3(z))); tint = uSolid[i * 3 + 2].rgb; glow = vec3(0); moving = true; }
  vec3 at = p + d * t; if (moving) col = tint * lightAt(at, N) + glow;
  else if (box < 0) { if (t >= 24. && !filled(p)) col = uSky * .5; }   // under the edge of a thing, whose foot is drawn a little smaller than its box, there is no sky
  else { vec4 c = sideOf(box, side, 1); vec3 fire = sideOf(box, side, 2).rgb; if (c.w > .5) { vec4 r = sideOf(box, side, 0); vec2 q = side < 2 ? at.zy : side < 4 ? at.xz : at.xy; vec4 l = textureLod(uAll, (r.xy + q * r.zw) / vec2(textureSize(uAll, 0)), 0.); N = vec3(0); N[side >> 1] = (side & 1) == 1 ? 1. : -1.; int id = lampOf(lampsAt(at + N * .05), 7); vec3 E = l.rgb; if (id != ${NONE}) E += l.a * uL[id * 3 + 2].rgb; tint = c.rgb; col = c.rgb * E; } else col = min(fire, vec3(5.)); }
  if (tint.x + tint.y > 0.) { vec3 L = uTP - at; float r = length(L), k = torch(L, r) * max(dot(N, L) / r, 0.); if (k > .001) { vec3 z = spotUV(0, at + N * .05); col += tint * uTC * k * texture(uLive, vec4(z.xy, 0., z.z - .0002)); } }
  o = vec4(min(col, vec3(6.)) * F, 1);
}`;
/* lays it over the picture: of the four places around, those as far away as this one count */
export const LAY = `${HEAD}
in vec2 uv; out vec4 o; uniform sampler2D uT; ${DEPTH}
void main(){ ivec2 at = ivec2(gl_FragCoord.xy), a = (at - 1) / 2, top = textureSize(uT, 0) - 1; vec2 f = fract((gl_FragCoord.xy - 1.) * .5); float z = far(uv), w = 0.; vec3 s = vec3(0); for (int i = 0; i < 4; i++) { ivec2 q = clamp(a + ivec2(i & 1, i >> 1), ivec2(0), top); vec4 c = texelFetch(uT, q, 0); vec2 m = mix(1. - f, f, vec2(i & 1, i >> 1)); float k = (m.x * m.y + .001) / (.01 + abs(uProj.w / (texelFetch(uThin, q, 0).r * 2. - 1. + uProj.z) - z) / z); s += c.rgb * k; w += k; } o = vec4(s / w, 0); }`.replace('uniform sampler2D uT;', 'uniform sampler2D uT, uThin;');
