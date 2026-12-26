/* The shaders of the sites. A building never changes, so its shadows are kept: every lamp has a shadow map drawn once
   (uStill), and only what moves is drawn anew (uMove). A place asks its cell (site-trace.js) which lamps reach it at all.
   On walls, floors and machines the traced light of bake.js takes over (`uReady`): uTrace, the light that arrives after one or more
   bounces, and uMask0/1, how much of each lamp is seen from there. The flashlight and the shots are always live (uLive). */
import { HEAD, SKY, DEPTH, TOOLS, GGX, SURFACE } from './glsl.js';
import { NONE, MOON } from './core/site-trace.js';
import { FOES } from './models.js';
import { OVERCAST } from './glsl-overcast.js';
import { UPLAND } from './glsl-upland.js';
import { STUFFS, LAID } from './stuffs.js';

export const SHINES = 12, MANY = 128, SPOTS = 5, AIRY = 6, PEOPLE = 8, LIMBS = 1024, SOLIDS = 6;   // floors that are mirrors; lamps; the flashlight, up to three shots, blasts or signal rockets, and the moon; lamps whose light hangs in the air; people in a reflection, the capsules of everybody on the map (17 each) and loose boxes in a reflection
const f = v => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; }, vec = a => `vec3(${a.map(f)})`;
/* per lamp: place, reach | size, half of the tube, brightness now (1 is full), layer of the moving shadows or −1 | light now, strength of those shadows */
export const LAMP = `
layout(std140) uniform Lamps { vec4 uL[${MANY * 3}]; };
uniform highp usampler3D uCells; uniform vec4 uCell[2];   // where the cells begin, how big one is
float cone(float c){ return smoothstep(.3420, .8829, c); }
float reach(float d, float far){ float k = d / far; k *= k; k = clamp(1. - k * k, 0., 1.); return k * k / (d * d + .3); }
/* what a lamp sees that looks down with 148°: the matrix of gl.js written out, d from the lamp */
vec3 lens(vec3 d){ float h = max(-d.y, .01); return vec3(.5 - .143373 * d.x / h, .5 + .143373 * d.z / h, 1.004637 - .1205565 / h); }
uvec2 lampsAt(vec3 p){ ivec3 c = ivec3(floor((p - uCell[0].xyz) / uCell[1].xyz)); return any(lessThan(c, ivec3(0))) || any(greaterThanEqual(c, textureSize(uCells, 0))) ? uvec2(0xffffffffu) : texelFetch(uCells, c, 0).rg; }
int lampOf(uvec2 q, int c){ return int((c < 4 ? q.x : q.y) >> uint((c & 3) * 8) & 255u); }`;
/* how wet a floor is (the formula of material 6 in glsl.js) or how polished, and how much of a mirror it is at that distance.
   uShine: x0, z0, x1, z1 of a floor; uShineY: its height, and how polished it is, less than 0: it has puddles */
export const WET = `
uniform vec4 uShine[${SHINES}]; uniform vec2 uShineY[${SHINES}]; uniform int uShines; const float FAR0 = 11., FAR1 = 17.; float mirrorAt(float dist){ return 1. - smoothstep(FAR0, FAR1, dist); }
float shineAt(vec3 p, float e){ for (int i = 0; i < uShines; i++) { vec4 r = uShine[i]; if (abs(p.y - uShineY[i].x) < e && p.x > r.x && p.z > r.y && p.x < r.z && p.z < r.w) return uShineY[i].y; } return 0.; }
vec2 wetAt(vec3 p, float dist){ float w = shineAt(p, .02 + dist * .0015); if (w < 0.) { vec2 q = p.xz * .42 + 5.; w = smoothstep(.47, .60, n2(q) * .5 + n2(q * 2.1 + 7.) * .3 + n2(q * 4.7 + 3.) * .2); } return vec2(w, mirrorAt(dist)); }`;
export const LIVE = `
uniform highp sampler2DArrayShadow uStill, uMove, uLive; uniform highp sampler2DShadow uMoon; uniform mat4 uMoonM; uniform vec3 uSunC; uniform vec2 uMoonK;   // how wide the edge of its shadow is on the map, and how far a place lies before itself
uniform vec4 uGrid[2]; uniform sampler3D uG0, uG1, uG2;
uniform vec3 uTP, uTD, uTC; uniform mat4 uSpotM[${SPOTS}];
void grid(vec3 p, out vec4 r, out vec4 g, out vec4 b){ vec3 N = vec3(textureSize(uG0, 0)), q = ((p - uGrid[0].xyz) / uGrid[1].xyz * (N - 1.) + .5) / N; r = texture(uG0, q); g = texture(uG1, q); b = texture(uG2, q); }
/* the flashlight: a hot middle, a soft edge, a little spill around it; without shadow */
float torch(vec3 L, float d){ float c = dot(-L, uTD) / d; if (c < .72) return 0.; float r = sqrt(max(1. - c * c, 0.)) / c / .42; return (smoothstep(1., .72, r) * (.30 + .70 * exp(-r * r * 6.)) + .05 * smoothstep(2.1, .6, r)) * smoothstep(34., 12., d) / (1. + d * d * .055); }
vec3 spotUV(int i, vec3 p){ vec4 q = uSpotM[i] * vec4(p, 1); return q.w <= 0. ? vec3(-1) : q.xyz / q.w * .5 + .5; }`;

const CLOUDS = `
/* shadows of clouds that pass over a place in the open: how deep, and how far they have come */
uniform vec3 uCloud; float passing(vec2 p){ if (uCloud.x <= 0.) return 1.; vec2 q = p * .021 + uCloud.yz; return 1. - uCloud.x * smoothstep(.46, .70, n2(q) * .7 + n2(q * 2.7) * .3); }`;   // needs n2

export const VERT = `${HEAD}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aM;
layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; layout(location=6) in vec4 iT; layout(location=7) in vec4 iG; layout(location=8) in vec3 aU;
uniform mat4 uVP, uM; uniform vec3 uSize, uTint; uniform vec4 uGlow; uniform float uAlpha; uniform int uKind;
out vec3 vP, vN, vC, vU; flat out float vM; flat out vec4 vG; flat out float vA; invariant gl_Position;
void main(){
  vec3 p = aP, n = aN; vG = uGlow; vA = uAlpha; vC = aC * uTint; vU = aU;
  if (uKind == 1) { p = (uM * vec4(aP, 1)).xyz; n = mat3(uM) * (aN / (uSize * uSize)); }
  if (uKind == 2) {   // a capsule between two points
    vec3 y = iB.xyz - iA.xyz; float L = length(y); y = L > 1e-5 ? y / L : vec3(0, 1, 0); vec3 x = normalize(cross(y, abs(y.y) > .9 ? vec3(1, 0, 0) : vec3(0, 1, 0))), z = cross(x, y);
    n = x * aN.x + y * aN.y + z * aN.z; p = aM > .5 ? iB.xyz + n * iB.w : iA.xyz + n * iA.w; vC = iT.rgb; vA = iT.a; vG = iG;
  }
  vP = p; vN = n; vM = uKind == 2 ? 20. : aM; gl_Position = uVP * vec4(p, 1);
}`;

/* `body`, `more`: for people, as in glsl.js */
export const frag = (body = '', more = '') => `${HEAD}
in vec3 vP, vN, vC, vU; flat in float vM; flat in vec4 vG; flat in float vA; out vec4 o;
uniform vec3 uEye; uniform sampler2D uText; uniform float uTime, uTaps, uReady; uniform vec4 uFP[${SPOTS - 1}], uFC[${SPOTS - 1}]; uniform int uFN; uniform vec4 uBounce, uBounceC;
uniform sampler2D uTrace, uMask0, uMask1; const bool uIn = true;
${SKY}${LAMP}${LIVE}
${TOOLS}${GGX}${WET}
uniform float uMirror;${CLOUDS}
/* four places on the rim first: where they agree there is no edge of a shadow, and that is nearly everywhere */
float soft(highp sampler2DArrayShadow m, vec3 q, float layer, float r){ if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return 0.; float s = 0.; for (int k = 5; k < 9; k++) s += texture(m, vec4(q.xy + DISC[k] * r, layer, q.z)); if (s < .001 || s > 3.999 || uTaps < 6.) return s * .25; for (int k = 0; k < 5; k++) s += texture(m, vec4(q.xy + DISC[k] * r, layer, q.z)); return s / 9.; }
float moon(vec3 p){ vec3 q = (uMoonM * vec4(p, 1)).xyz * .5 + .5; float s = 0.; for (int k = 5; k < 9; k++) s += texture(uMoon, vec3(q.xy + DISC[k] * uMoonK.x, q.z - uMoonK.y)); return s * .25; }
${more}${body ? '' : STUFFS}
void main(){
${body || SURFACE.replace('int m = int(vM + .5);', 'int sheet = stuffed(vM), m = sheet < 0 ? int(vM + .5) : -1;') + LAID}
${body ? '' : `  if (m == 17) { o = vec4(c * uL[int(vU.x) * 3 + 1].z, 1); return; }             // the glass of a lamp
  /* a pane, vC: where on it and how high it is. Clear in the middle, frost along the edges, more of a mirror the flatter one looks */
  if (m == 18) {
    if (dot(n, v) < 0.) n = -n; float nv = dot(n, v), fr = pow(1. - nv, 4.), hi = vC.z, y = vC.y * hi, w = min(vC.x, 1. - vC.x) / max(fwidth(vC.x), 1e-5) * length(fwidth(u)), f = n2(u * 5.) * .5 + n2(u * 13.) * .3 + n2(u * 31.) * .2;
    float frost = smoothstep(.30, .0, min(w, y * 1.2) - f * .34) * .42 + smoothstep(.62, .9, fbm(u * vec2(1.7, .5) + 3.)) * .035, a = .045 + frost + fr * .5; vec4 r, g, b; grid(vP + n * .4, r, g, b); vec3 E = max(vec3(r.x, g.x, b.x), vec3(0)); vec4 q = vec4(1, reflect(-v, n) * 1.3); vec3 M = max(vec3(dot(r, q), dot(g, q), dot(b, q)), vec3(0));
    vec3 L = uTP - vP; float d = length(L), t = torch(L, d); vec3 k = E * vec3(.62, .74, .80) * 1.3 + uTC * t * .22; vec3 s = M * 1.1 + uTC * t * ggx(n, v, L / d, .2, 1.) * .05; o = vec4((k * (frost + .045) + s * (fr * .5 + .02)) / a, a); return;
  }
`}  vec3 lit; float ink = self.x, nv = max(dot(n, v), 0.); vec3 gn = normalize(vN), R = reflect(-v, n); uvec2 near4 = lampsAt(vP + gn * .05);
  bool map = vU.z > .5 && uReady > 0., mask = vU.z > 1.5 && uReady > 0.; vec4 m0 = vec4(0), m1 = vec4(0); if (mask) { m0 = texture(uMask0, vU.xy); m1 = texture(uMask1, vU.xy); }
  /* light that has bounced: from the points in the air, and on the building itself from the traced sheet */
  vec4 r, g, b; grid(vP + gn * .3, r, g, b); vec4 q = vec4(1, n); vec3 E = max(vec3(dot(r, q), dot(g, q), dot(b, q)), vec3(0));
  if (map) { vec4 t = texture(uTrace, vU.xy); int w = lampOf(near4, 7); vec3 e = t.rgb; if (w != ${NONE}) e += t.a * uL[w * 3 + 2].rgb; E = mix(E, max(e, vec3(0)), uReady); }
  vec3 diff = E, spec = vec3(0); vec4 qr = vec4(1, R * mix(1.25, .8, rough)); float F = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - rough * .7); { float wet = gn.y < .9 || uMirror <= 0. ? 0. : m == 6 || m == 24 || m == 29 ? clamp((.5 - rough) / .43, 0., 1.) : m == 9 || m == 22 ? max(shineAt(vP, .02), 0.) : 0.; spec += max(vec3(dot(r, qr), dot(g, qr), dot(b, qr)), vec3(0)) * F * (1. - rough * .5) * (1. - wet * mirrorAt(dist) * uMirror); }   // what glsl-mirror.js draws there is not counted twice
  for (int i = 0; i < ${MOON}; i++) {
    int id = lampOf(near4, i); if (id == ${NONE}) continue; vec4 a0 = uL[id * 3], a1 = uL[id * 3 + 1], a2 = uL[id * 3 + 2]; vec3 L = a0.xyz - vP; float d = length(L); if (d > a0.w) continue; vec3 l = L / d; float k = cone(l.y) * reach(d, a0.w), nl = dot(gn, l); if (k * max(a2.x, a2.y) < .0015 || nl <= 0.) continue;
    vec3 off = gn * (.025 + .045 * (1. - nl)) - L; float s = 1., wide0 = (2.2 + 9. / (d + .5)) / 1024.; vec3 z = lens(off) - vec3(0, 0, .0002);
    if (mask) s = i < 4 ? m0[i] : m1[i - 4]; if (!mask || uReady < 1.) { float t = soft(uStill, z, float(id), wide0); s = mask ? mix(t, s, uReady) : t; }
    if (a1.w >= 0. && s > 0.) s *= mix(1., soft(uMove, z, a1.w, wide0), a2.w); if (s <= 0.) continue; vec3 e = a2.rgb * k * s; diff += e * max(dot(n, l), 0.);
    /* the reflection of a long lamp: the place on it nearest to the mirrored look */
    vec3 h = vec3(a1.x, 0, a1.y), A = L - h, D = h * 2.; float rd = dot(R, D), t = clamp((dot(R, A) * rd - dot(A, D)) / max(dot(D, D) - rd * rd, 1e-4), 0., 1.); vec3 p = A + D * t, w = dot(p, R) * R - p; p += w * clamp(.09 / max(length(w), 1e-4), 0., 1.); float wide = rough * rough / min(1., rough * rough + (length(D) + .1) / (2. * d) * .5); spec += e * ggx(n, v, normalize(p), rough, wide * wide) * (f0 + (1. - f0) * pow(1. - max(dot(v, normalize(p + v)), 0.), 5.));
  }
  float sl = dot(gn, uSun); if (sl > 0.) { float s = moon(vP + gn * (.03 + .115 * sqrt(1. - sl * sl))); if (s > 0.) { s *= passing(vP.xz); vec3 mv = spotUV(${SPOTS - 1}, vP + gn * .04); if (mv.x > 0. && mv.y > 0. && mv.x < 1. && mv.y < 1.) s *= soft(uLive, mv - vec3(0, 0, .0012), ${f(SPOTS - 1)}, .0022); diff += uSunC * max(dot(n, uSun), 0.) * s; spec += uSunC * s * ggx(n, v, uSun, max(rough, .16), 1.) * (f0 + (1. - f0) * pow(1. - max(dot(v, normalize(v + uSun)), 0.), 5.)); } }
  { vec3 L = uTP - vP; float d = length(L), nl = dot(gn, L) / d; if (nl > 0.) { float k = torch(L, d); if (k > .0005) { vec3 z = spotUV(0, vP + gn * (.012 + .012 * d * (1. - nl))); k *= soft(uLive, z - vec3(0, 0, .00006), 0., .0016); if (k > 0.) { vec3 l = L / d; diff += uTC * k * max(dot(n, l), 0.); spec += uTC * k * ggx(n, v, l, max(rough, .12), 1.) * (f0 + (1. - f0) * pow(1. - max(dot(v, normalize(v + l)), 0.), 5.)); } } } }
  { vec3 L = uBounce.xyz - vP; float d2 = dot(L, L), d = sqrt(d2); diff += uBounceC.rgb * (max(dot(n, L / d), 0.) * .7 + .3) * exp(-d * uBounce.w) / (d2 + 1.2); }   // what the spot of the flashlight gives back
  for (int i = 0; i < ${SPOTS - 1}; i++) { if (i >= uFN) break; vec3 L = uFP[i].xyz - vP; float d2 = dot(L, L), d = sqrt(d2); if (d >= uFP[i].w) continue; float s = 1.; vec3 z = spotUV(i + 1, vP + gn * .03); if (i < ${SPOTS - 2}) { vec2 e = min(z.xy, 1. - z.xy); float k = smoothstep(0., .32, min(e.x, e.y)), dim = uFC[i].a > 0. ? .12 : .25; s = k > 0. ? mix(dim, soft(uLive, z - vec3(0, 0, .0006), float(i + 1), .003), k) : dim; } diff += uFC[i].rgb * s * (max(dot(n, L / d), 0.) * .85 + .15) * pow(1. - d / uFP[i].w, 2.) / (d2 + .25 + uFC[i].a); }   // a: how wide the fire is
${body ? '  float full = max(diff.x, max(diff.y, diff.z)); diff = tame(diff * mix(.35, 1., open)); spec *= open; spec /= 1. + max(spec.x, max(spec.y, spec.z)) * .7;\n' : ''}  spec = min(spec, vec3(10.)); lit = c * diff * (1. - metal * .5) + spec * mix(vec3(1), c * 6., metal);
  if (m == 20) lit += c * E * pow(1. - nv, 3.) * 1.6 + E * pow(1. - nv, 4.) * .25;
  if (m == 12) { o = vec4(lit, ink * .85); return; } lit += self;
${body ? `  /* a negative share: a thin edge of cold light and a little of its own colour, always the same, in the dark too; in bright light
     nobody needs the edge, and it would wash the shape out */
  if (vG.a < 0.) lit += (vG.rgb * pow(rim, 3.) * mix(.30, 1., smoothstep(3., 11., dist)) + vec3(${FOES.ember}) * smoothstep(1.5, 7., dist) * (.35 + .65 * nv) * mix(.25, 1., open) * (.5 + min(.85, c.r * 2.6)) + c * -vG.a) * mix(1., .25, smoothstep(.3, 2.5, full)); else lit = mix(lit, vG.rgb, vG.a);
` : '  lit = mix(lit, vG.rgb, vG.a);\n'}  o = vec4(lit, vA);
}`;
export const FRAG = frag();
/* The night outside. uOut 0: clouds over the holes in the roof. 1: mountains under a torn sky, and snow driving past: `far` and `close`
   ridges, a slope of snow below, flakes in three depths that move with the wind and not with the player */
export const NIGHT = `${HEAD}
in vec2 uv; out vec4 o; uniform mat4 uInv; uniform vec3 uEye; uniform float uOut, uTime; uniform sampler2D uBack; uniform vec3 uBackK; ${SKY}
/* how high the ridge stands in a direction (east, south); noise in the plane, so that it closes behind one's back */
float ridge(vec2 a, float k, float s){ float h = 0., w = .5; for (int i = 0; i < 5; i++) { h += w * (1. - abs(n2(a * k + s) * 2. - 1.)); k *= 2.1; w *= .48; s += 7.3; } return h; }
/* snow and rock on a slope, by which way it falls */
vec3 slopes(vec2 a, float e, float h, float k, float s, vec3 mist, float fog){ float d = (ridge(a + vec2(-a.y, a.x) * .012, k, s) - ridge(a - vec2(-a.y, a.x) * .012, k, s)) * 9., z = atan(a.x, a.y), r = n2(vec2(z * k * 9. + e * 8., e * 21. + s)) * .5 + n2(vec2(z * k * 21. - e * 14., e * 52.)) * .3 + n2(vec2(z * k * 50., e * 110.)) * .2; float lit = clamp(.42 - d * .8 + (r - .5) * .5, .05, 1.), rock = smoothstep(.52, .70, r + (e / max(h, .01) - .5) * .25); return mix(mix(vec3(.085, .125, .20) * lit * 1.5, vec3(.007, .010, .018), rock * .85), mist, fog); }
/* uOut 2: a cold morning. The sun stands low over the sea in haze; hills and a town behind, in blue; a breakwater with a light out in the bay */
vec3 dawn(vec3 d, float s){
  vec2 b = normalize(d.xz), sb = normalize(uSun.xz); float e = d.y / max(length(d.xz), .001), to = dot(b, sb), side = b.x * sb.y - b.y * sb.x, warm = pow(max(to * .5 + .5, 0.), 3.), up = clamp(e * 1.5, 0., 1.);
  vec3 haze = mix(vec3(.20, .27, .38), vec3(.86, .49, .26), warm), c = mix(haze, mix(vec3(.07, .15, .32), vec3(.17, .25, .40), warm), pow(up, .55));
  vec2 w = d.xz / (max(d.y, 0.) + .16); float cl = n2(vec2(dot(w, sb), side * length(w)) * vec2(.9, 3.2) + uTime * .01) * .6 + n2(w * 3.1 + uTime * .02) * .4; c = mix(c, mix(vec3(.28, .32, .42), vec3(1.5, .72, .38), warm), smoothstep(.52, .78, cl) * .55 * smoothstep(.02, .25, e)); c += vec3(1.7, .85, .34) * (pow(s, 10.) * .3 + pow(s, 120.) * 1.6); c += vec3(16., 11., 6.) * smoothstep(.99935, .99965, s);
  if (to < .55 && e < .2) { float h = -.02 + .13 * smoothstep(.55, -.2, to) * (.55 + .9 * n2(b * 3.1 + 4.) + .25 * n2(b * 17.)); if (e < h) { float f = smoothstep(h, -.02, e); c = mix(vec3(.10, .135, .19) * (.8 + .4 * n2(vec2(side * 40., e * 90.))), haze, .42 + .4 * f); vec2 q = vec2(atan(b.x, b.y) * 150., e * 170.); vec2 i = floor(q); if (e < h * .45 && h1(i) > .93 && abs(fract(q.y) - .5) < .3) c += vec3(.9, .55, .22) * .5; } }   // hills, a window here and there still lit
  if (e < .012) { float z = 1. / max(-e, .004), g = n2(vec2(side * z * 5. + uTime * .3, z * 7. - uTime * .5)) * .55 + n2(vec2(side * z * 17. - uTime * .5, z * 19.)) * .45; vec3 sea = mix(vec3(.030, .065, .105), haze * .62, .25 + .75 * exp(e * 7.)); sea *= .78 + .44 * g; sea += vec3(3.4, 2.0, 1.0) * smoothstep(.985 - .10 * clamp(-e * 2.5, 0., 1.), 1., to) * smoothstep(.50, .78, g) * exp(e * 2.); c = mix(c, sea, smoothstep(.004, -.004, e)); }
  if (to > .2 && side > .05 && side < .62 && e < .055) { float top = .008 + .003 * n2(vec2(side * 90., 1.)); float light = step(abs(side - .60), .0035) * step(e, .044) + step(abs(side - .60), .0055) * step(abs(e - .036), .002); if ((e > -.012 && e < top) || light > 0. && e > -.01) c = mix(vec3(.09, .10, .13), haze, .35); c += vec3(3., 1.6, .7) * smoothstep(.0045, .001, length(vec2(side - .60, e - .040))) * step(.5, fract(uTime * .22)); }
  return c; }
${OVERCAST}
${UPLAND}
void main(){ vec4 q = uInv * vec4(uv * 2. - 1., 1, 1); vec3 d = normalize(q.xyz / q.w - uEye); float s = max(dot(d, uSun), 0.);
  if (uOut < .5) { float cloud = n2(d.xz / (d.y + .2) * 2.) * .6 + n2(d.xz / (d.y + .2) * 5.) * .4; vec3 c = mix(vec3(.035,.055,.10), vec3(.10,.15,.25), cloud) + vec3(.35,.5,.8) * (pow(s, 12.) * .5 + pow(s, 200.) * 1.5) + vec3(5., 6., 7.5) * smoothstep(.9990, .9994, s); o = vec4(c, 1); return; }
  if (uOut > 3.5) { o = vec4(upland(d, s), 1); return; }
  if (uOut > 2.5) { o = vec4(overcast(d, s), 1); return; }
  if (uOut > 1.5) { o = vec4(dawn(d, s), 1); return; }
  float a = atan(d.x, -d.z), e = d.y / max(length(d.xz), .001); vec2 b = normalize(d.xz), w = d.xz / (max(d.y, 0.) + .22) + uTime * vec2(.012, .006); float cloud = n2(w * 1.6) * .5 + n2(w * 3.7) * .3 + n2(w * 8.) * .2, gap = smoothstep(.60, .42, cloud);
  vec3 mist = vec3(.020, .034, .062), c = mix(vec3(.010, .017, .034), vec3(.034, .054, .096), cloud) * (1. - gap * .5) + vec3(.35, .5, .8) * (pow(s, 8.) * .16 + pow(s, 90.) * .5) * (.4 + .6 * gap); c += vec3(5., 6., 7.5) * smoothstep(.9988, .9993, s) * (.35 + .65 * gap); c += vec3(.5, .62, .8) * step(.9965, h1(floor(d.xz / (d.y + .6) * 90.))) * gap * .3 * smoothstep(.15, .5, d.y); c = mix(mist * 1.6, c, smoothstep(.0, .5, e));
  float far1 = .05 + .36 * ridge(b, 1.7, 3.) - .1, near1 = -.03 + .24 * ridge(b, 2.6, 21.) - .08; if (e < far1) c = slopes(b, e, far1, 1.7, 3., mist, .40 + .6 * smoothstep(.13, -.03, e)); if (e < near1) c = slopes(b, e, near1, 2.6, 21., mist, .08 + .92 * smoothstep(.09, -.03, e)); if (e < -.03) { vec2 p = d.xz / -d.y * 9. + uEye.xz; float g = n2(p * .13) * .6 + n2(p * .5) * .4; c = mix(vec3(.045, .068, .112) * (.5 + .7 * g), mist, smoothstep(-.7, -.03, e)); }
  for (float k = 0.; k < 3.; k++) { float n = 34. + k * 26.; vec2 p = vec2(a * n * .5, e * n * .5) + uTime * vec2(-2.6 - k * .7, 3.2 + k * .5) + k * 17.; vec2 i = floor(p), f = fract(p) - .5; float r = h1(i + k * 9.); vec2 m = f - (vec2(r, h1(i + 5.)) - .5) * .7; float l = length(vec2(m.x + m.y * .4, m.y * .5)); c += vec3(.17, .23, .33) * smoothstep(.10 - k * .015, .02, l) * step(.5, r) * (.8 - k * .2); }
  o = vec4(c, 1); }`;
/* light hanging in the dust, along the look: lamps, the moon, the beam of the flashlight, a shot */
export const AIR = `${HEAD}
in vec2 uv; out vec4 o; ${DEPTH}${SKY.replace('uniform vec3 uSun;', 'uniform vec3 uSun; ')}${LAMP}${LIVE}
uniform mat4 uInv; uniform vec3 uEye; uniform float uFog, uSteps, uTime, uOut; uniform int uNear[${AIRY}], uNN; uniform vec4 uFP[${SPOTS - 1}], uFC[${SPOTS - 1}]; uniform int uFN;
${CLOUDS}
float dust(vec3 q){ vec2 a = q.xz * .55 + q.y * vec2(.31, -.47) + uTime * vec2(.05, .03); return .45 + 1.1 * (n2(a) * .65 + n2(a * 2.7 + q.y) * .35); }
void main(){ vec4 a = uInv * vec4(uv * 2. - 1., 1, 1); vec3 d = a.xyz / a.w - uEye; float l = length(d); d /= l; float far0 = length(view(uv)), D = min(far0, 26.), st = D / uSteps, dith = noise(gl_FragCoord.xy), t = st * dith; vec3 s = vec3(0); float mu = dot(d, uSun), ph = .35 + .9 * pow(max(mu * .5 + .5, 0.), 5.);
  for (float i = 0.; i < uSteps; i++) { vec3 q = uEye + d * t; t += st; vec3 e = vec3(0); { float m = 0.; for (float j = -1.; j < 2.; j++) { vec3 w = (uMoonM * vec4(q + d * st * j / 3., 1)).xyz * .5 + .5; m += texture(uMoon, vec3(w.xy, w.z - .001)); } e += uSunC * ph * .8 * m * passing(q.xz); }   // its edges are sharp: three places per step
    for (int k = 0; k < ${AIRY}; k++) { if (k >= uNN) break; int id = uNear[k]; vec4 a0 = uL[id * 3], a2 = uL[id * 3 + 2]; vec3 L = a0.xyz - q; float r = length(L); if (r > a0.w) continue; float c = cone(L.y / r); if (c <= 0.) continue; vec3 w = lens(-L); e += a2.rgb * c * reach(r, a0.w) * .5 * texture(uStill, vec4(w.xy, float(id), w.z - .0003)); }
    s += min(e, vec3(5.)) * dust(q) * exp(-t * uFog * .7); }
  s *= st; float open = uOut > .5 && far0 > 60. ? .12 : 1.; s *= open;   // in front of a window hangs the storm that NIGHT paints, and no dust
  /* the beam is narrow: its own steps, only between the places where the look enters and leaves the cone */
  { const float C = .9216, C2 = C * C; vec3 w = uEye - uTP; float dv = dot(d, uTD), wv = dot(w, uTD), A = dv * dv - C2, B = 2. * (dv * wv - dot(d, w) * C2), K = wv * wv - dot(w, w) * C2, det = B * B - 4. * A * K, t0 = 0., t1 = 0.;
    if (det > 0.) { float h = sqrt(det), u0 = (-B - h) / (2. * A), u1 = (-B + h) / (2. * A); if (u0 > u1) { float x = u0; u0 = u1; u1 = x; } bool in0 = wv > 0. && K > 0.; if (A < 0.) { t0 = max(u0, 0.); t1 = u1; if (wv + dv * .5 * (max(u0, 0.) + u1) < 0.) t1 = t0; } else { if (in0) { t0 = 0.; t1 = u0 > 0. ? u0 : 1e3; } else { t0 = u1 > 0. && wv + dv * u1 > 0. ? u1 : u0 > 0. && wv + dv * u0 > 0. ? u0 : 1e3; t1 = 1e3; } } }
    else if (A > 0. && wv > 0.) t1 = 1e3; t1 = min(t1, min(far0, 24.)); if (t1 > t0) { float n = uSteps, h = (t1 - t0) / n; vec3 e = vec3(0); for (float i = 0.; i < n; i++) { float x = t0 + h * (i + dith); vec3 q = uEye + d * x, L = uTP - q; float r = length(L), k = torch(L, r) * smoothstep(.25, 1.6, r); if (abs(uOut - 3.) < .5) k *= pow(smoothstep(.9216, .992, dot(-L, uTD) / r), 1.5) * .8; vec3 z = spotUV(0, q); e += uTC * k * dust(q * 1.7) * texture(uLive, vec4(z.xy, 0., z.z - .0004)); } s += e * h * .34; } }
  for (int i = 0; i < ${SPOTS - 1}; i++) { if (i >= uFN) break; vec3 w = uFP[i].xyz - uEye; float x = clamp(dot(w, d), 0., far0), r = length(w - d * x); s += uFC[i].rgb * .35 / (1. + uFC[i].a * 1.6) * exp(-r * 1.6 / (1. + uFC[i].a * .25)) * step(length(w) - .6, far0 + r); }
  vec4 r, g, b; grid(uEye + d * D * .5, r, g, b); o = vec4((s + vec3(r.x, g.x, b.x) * .10 * D * open) * uFog, 1); }`;
/* uRoll: how soon bright places give way, as on film */
/* the last pass: deep blacks, shadows and lights in the tones of the place, never quite black where something can be */
export const LAST = `${HEAD}
in vec2 uv; out vec4 o; uniform sampler2D uT, uSoft, uBloom; ${DEPTH} uniform float uFx, uGlowK, uBright, uGrain, uMuch, uRoll, uSharp; uniform vec3 uCold, uWarm;
vec3 film(vec3 c){ c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
/* The picture inside is smaller than the canvas; enlarging it washes it out. What a place has over its four neighbours is given back, less where the contrast is strong already, and never
   beyond what lies around it, so that no edge gets a halo. The light is squeezed first, or a lamp would outweigh everything */
vec3 crisp(vec2 at){ vec3 c = texture(uT, at).rgb; if (uSharp <= 0.) return c; vec2 e = 1. / vec2(textureSize(uT, 0)); vec3 a = texture(uT, at + vec2(e.x, 0)).rgb, b = texture(uT, at - vec2(e.x, 0)).rgb, d = texture(uT, at + vec2(0, e.y)).rgb, f = texture(uT, at - vec2(0, e.y)).rgb;
  c /= 1. + max(c.r, max(c.g, c.b)); a /= 1. + max(a.r, max(a.g, a.b)); b /= 1. + max(b.r, max(b.g, b.b)); d /= 1. + max(d.r, max(d.g, d.b)); f /= 1. + max(f.r, max(f.g, f.b)); vec3 lo = min(c, min(min(a, b), min(d, f))), hi = max(c, max(max(a, b), max(d, f))); float g = max(hi.r, max(hi.g, hi.b)), k = 1. - smoothstep(.10, .60, (g - min(lo.r, min(lo.g, lo.b))) / (g + .02));
  c = clamp(c + (c - (a + b + d + f) * .25) * uSharp * mix(.35, 1., k), lo, hi); return c / max(1. - max(c.r, max(c.g, c.b)), .002); }
void main(){ vec3 c = crisp(uv); float ao = 1.; vec3 air = vec3(0);
  if (uFx > 0.) { float z = far(uv), w = 0.; vec4 s = vec4(0); vec2 e = .5 / vec2(textureSize(uSoft, 0)); for (int y = -1; y <= 1; y += 2) for (int x = -1; x <= 1; x += 2) { vec2 q = uv + vec2(x, y) * e; float k = 1. / (.02 + abs(far(q) - z) / z); s += textureLod(uSoft, q, 0.) * k; w += k; } s /= w; ao = s.a; air = s.rgb; }
  float lum = max(c.r, max(c.g, c.b)); c *= mix(ao, 1., clamp(lum * .35 - .1, 0., .8)); c += air; c += texture(uBloom, uv).rgb * uGlowK; vec2 q = uv - .5; c *= 1. - dot(q, q) * .75;
  c /= 1. + uRoll * max(dot(c, vec3(.3, .59, .11)) - .18, 0.); c = film(c * .95 * uBright); float g = dot(c, vec3(.3, .59, .11)); c = mix(vec3(g), c, uMuch); c = mix(c, c * c * (3. - 2. * c), .25); c *= mix(uCold, uWarm, smoothstep(.05, .55, g));
  o = vec4(c + (noise(gl_FragCoord.xy + uGrain) - .5) * .018, 1); }`;
