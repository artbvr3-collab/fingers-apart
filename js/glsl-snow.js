/* The weather of a place that lies under the open sky at night (`out: { snow }` of its dress; so far the Freight Yard); its sky is in
   glsl-overcast.js. This is a pass over the finished picture: flakes that hang in the world and not on the screen, each seen only as well as it is lit (by the floodlights, by the flashlight),
   drawn out by their fall as in a photograph; and the curtain that all the snow farther away makes, which takes colour and contrast from what is far. */
import { HEAD, DEPTH } from './glsl.js';
import { LAMP, LIVE } from './glsl-site.js';

export const ROOFS = 8;
export const SNOW = `${HEAD}
in vec2 uv; out vec4 o; ${DEPTH}${LAMP}${LIVE}
uniform mat4 uInv; uniform vec3 uEye, uSun; uniform float uTime, uSteps, uPixel; uniform vec4 uRoof[${ROOFS}]; uniform float uTop[${ROOFS}]; uniform int uRoofs;
vec3 h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
bool roofed(vec3 p){ if (p.y < -.05) return true; for (int i = 0; i < ${ROOFS}; i++) { if (i >= uRoofs) break; vec4 r = uRoof[i]; if (p.x > r.x && p.x < r.z && p.z > r.y && p.z < r.w && p.y < uTop[i]) return true; } return false; }
void main(){
  vec4 a = uInv * vec4(uv * 2. - 1., 1, 1); vec3 d = normalize(a.xyz / a.w - uEye); float far0 = length(view(uv)); vec3 sum = vec3(0); const float S = .86; const vec3 V = vec3(-.85, -1.35, .4); vec3 fall = normalize(V), last = vec3(1e5);
  for (float i = 0.; i < uSteps; i++) {
    float t = .5 + i * S * .62; if (t > far0 + S) break; vec3 cell = floor((uEye + d * t - V * uTime) / S); if (cell == last) continue; last = cell; vec3 r = h3(cell + 71.);
    vec3 c = (cell + .12 + .76 * r) * S + V * uTime + vec3(sin(uTime * 1.3 + r.x * 40.), 0, cos(uTime * 1.1 + r.y * 40.)) * .09, m = c - uEye; float k = dot(m, d); if (k < .45 || k > far0) continue;
    vec3 off = m - d * k; off -= fall * clamp(dot(off, fall), -.017, .017); float size = .0035 + .0042 * r.z, wide = max(size * (1. + .9 * smoothstep(1.6, .5, k)), k * uPixel * .8), h = smoothstep(wide, wide * .25, length(off)); if (h <= 0. || roofed(c)) continue;
    vec3 w = (uMoonM * vec4(c, 1)).xyz * .5 + .5; vec3 L = uTP - c; float l = length(L); vec3 e = uSunC * texture(uMoon, vec3(w.xy, w.z - .001)) * (.30 + .5 * pow(max(dot(d, uSun), 0.), 4.)) + uTC * torch(L, l) * .30 + vec3(.022, .023, .026);
    sum += e * h * min(1., size * size / (wide * wide) * 1.6) * smoothstep(.45, .9, k) * (1. - i / uSteps * .5);
  }
  /* all the snow that is too far away to be told apart */
  float D = min(far0, 80.), open = 0.; for (float i = 0.; i < 4.; i++) open += roofed(uEye + d * D * (i + .6) / 4.) ? 0. : .25; float veil = textureLod(uD, uv, 0.).r > .999999 ? 0. : (1. - exp(-max(D - 8., 0.) * .0046)) * open; vec2 b = normalize(d.xz); float town = pow(max(dot(b, vec2(.77, -.64)) * .5 + .5, 0.), 5.);
  o = vec4(sum + (vec3(.022, .0218, .0235) + vec3(.026, .017, .010) * town + uSunC * .006) * veil, veil); }`;
