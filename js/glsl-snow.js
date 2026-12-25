/* The weather of a place that lies under the open sky at night (`out: { snow }` of its dress; so far the Freight Yard); its sky is in
   glsl-overcast.js. Laid over the finished picture: SNOW, the curtain that all the snow farther away makes, which takes colour and contrast from what is far; and FLAKES,
   small strokes that hang in the world and not on the screen, each seen only as well as it is lit (by the floodlights, by the flashlight), drawn out by their fall as in a photograph.
   They are drawn as MANY strokes in a box around the eye: to look for them in every pixel cost 2 ms a frame. */
import { HEAD, DEPTH } from './glsl.js';
import { LAMP, LIVE } from './glsl-site.js';

export const ROOFS = 8;
const ROOF = `uniform vec4 uRoof[${ROOFS}]; uniform float uTop[${ROOFS}]; uniform int uRoofs;
bool roofed(vec3 p){ if (p.y < -.05) return true; for (int i = 0; i < ${ROOFS}; i++) { if (i >= uRoofs) break; vec4 r = uRoof[i]; if (p.x > r.x && p.x < r.z && p.z > r.y && p.z < r.w && p.y < uTop[i]) return true; } return false; }`;
export const FLAKES = { count: [4000, 7000, 14000, 20000], VERT: `${HEAD}
${LAMP}${LIVE}${ROOF}
uniform mat4 uVP; uniform vec3 uEye, uSun; uniform float uTime, uPixel; out vec2 vAt; out vec3 vLight; flat out vec3 vMoonC, vMoonAt; flat out float vLong;   // vMoonC: the light of the moon if nothing stands before it. FRAG looks that up at vMoonAt: Direct3D reads no shadow map in a vertex shader, and Chrome on Windows then loses the whole picture
vec3 h3(float n){ vec3 p = fract(n * vec3(.1031, .1130, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
void main(){
  const float BOX = 23.; const vec3 V = vec3(-.85, -1.35, .4); float id = float(gl_InstanceID); vec3 r = h3(id + 1.), r2 = h3(id + 20011.); gl_Position = vec4(2, 2, 2, 1); vAt = vec2(0); vLight = vMoonC = vMoonAt = vec3(0); vLong = 1.;
  vec3 c = mod(r * BOX + V * uTime * (.8 + .4 * r2.x) - uEye, BOX) - BOX * .5 + uEye; c += vec3(sin(uTime * 1.3 + r2.x * 40.), 0, cos(uTime * 1.1 + r2.y * 40.)) * .09;
  vec3 m = c - uEye; float k = length(m); if (k < .45 || k > BOX * .5 || roofed(c)) return; vec3 d = m / k; vec4 q = uVP * vec4(c, 1); if (q.w < .2 || abs(q.x) > q.w * 1.1 || abs(q.y) > q.w * 1.1) return;
  float size = .0035 + .0042 * r2.z, wide = max(size * (1. + .9 * smoothstep(1.6, .5, k)), k * uPixel * .8), len = .017 + wide; vec3 fall = normalize(V), side = normalize(cross(fall, d) + 1e-5);
  vec3 w = (uMoonM * vec4(c, 1)).xyz * .5 + .5, L = uTP - c; float fade = min(1., size * size / (wide * wide) * 1.6) * smoothstep(.8, 1.9, k) * smoothstep(BOX * .5, BOX * .36, k);
  vMoonAt = vec3(w.xy, w.z - .001); vMoonC = uSunC * (.30 + .5 * pow(max(dot(d, uSun), 0.), 4.)) * fade;
  vLight = (uTC * torch(L, length(L)) * .30 + vec3(.022, .023, .026)) * fade; vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vLong = len / wide; vAt = vec2(p.x, p.y * vLong); gl_Position = uVP * vec4(c + side * p.x * wide + fall * p.y * len, 1);
}`, FRAG: `${HEAD}
in vec2 vAt; in vec3 vLight; flat in vec3 vMoonC, vMoonAt; flat in float vLong; out vec4 o; uniform sampler2D uD; uniform highp sampler2DShadow uMoon;
void main(){ if (gl_FragCoord.z > texelFetch(uD, ivec2(gl_FragCoord.xy), 0).r) discard; vec2 p = vAt; p.y -= clamp(p.y, 1. - vLong, vLong - 1.); o = vec4((vLight + vMoonC * textureLod(uMoon, vMoonAt, 0.)) * smoothstep(1., .25, length(p)), 0); }` };
export const SNOW = `${HEAD}
in vec2 uv; out vec4 o; ${DEPTH}${ROOF}
uniform mat4 uInv; uniform vec3 uEye, uSunC;
/* a roof is a box: a look that begins and ends under the same one never leaves it */
bool within(vec3 a, vec3 b){ if (max(a.y, b.y) < -.05) return true; for (int i = 0; i < ${ROOFS}; i++) { if (i >= uRoofs) break; vec4 r = uRoof[i]; vec3 lo = min(a, b), hi = max(a, b); if (lo.x > r.x && hi.x < r.z && lo.z > r.y && hi.z < r.w && hi.y < uTop[i]) return true; } return false; }
void main(){
  o = vec4(0); if (texelFetch(uD, ivec2(gl_FragCoord.xy), 0).r > .999999) return; float far0 = length(view(uv)); if (far0 < 8.) return; vec4 a = uInv * vec4(uv * 2. - 1., 1, 1); vec3 d = normalize(a.xyz / a.w - uEye); if (within(uEye, uEye + d * far0)) return;
  float D = min(far0, 80.), open = 0.; for (float i = 0.; i < 4.; i++) open += roofed(uEye + d * D * (i + .6) / 4.) ? 0. : .25; float veil = (1. - exp(-(D - 8.) * .0046)) * open; vec2 b = normalize(d.xz); float town = pow(max(dot(b, vec2(.77, -.64)) * .5 + .5, 0.), 5.);
  o = vec4((vec3(.022, .0218, .0235) + vec3(.026, .017, .010) * town + uSunC * .006) * veil, veil); }`;
