/* The shaders of people: a sculpted figure (models.js) carried by the bones of its pose, with cloth, leather and worn metal
   instead of the walls and floors of glsl.js. The light is the same as everywhere: glsl.js and glsl-site.js put BODY into
   their own light and hand over their programs here. */
import { HEAD } from './glsl.js';
import { BONE, BONES } from './bones.js';
import { NET } from './cloth.js';
import { FOES } from './models.js';
import { BOXES, SOFT } from './clear.js';

export const ROW = BONES * 3 + 2 + BOXES * 2 + 1;   // numbers of one person on the sheet of bones: three rows per bone | light on the edges, share of the own colour that is always there or, above 0, how much the glow covers | see-through, glow of the visor, left and right lamp | the boxes she climbs, two for each (packed() in clear.js) | how much of a long coat is cloth
export const VERT = `${HEAD}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec4 aQ; layout(location=4) in vec4 aW;   // packed by people.js
 layout(location=5) in vec3 aO;
uniform mat4 uVP; uniform highp sampler2D uBones; uniform int uRow, uOn;   // uOn: bones further on, for the second gun
out vec3 vP, vN, vC, vU, vR, vQ, vO; out vec2 vW; flat out float vM; flat out vec4 vG, vS; flat out float vA; flat out float vL; invariant gl_Position;
vec4 row(int b, int r){ return texelFetch(uBones, ivec2(b * 3 + r, uRow), 0); }
/* the three points of the net a corner of the coat hangs on: hung() in cloth.js */
const float TOP[${NET.rows.length + 1}] = float[](${[NET.top, ...NET.rows].map(v => v.toFixed(4)).join()}), WIDE[${NET.wide.length}] = float[](${NET.wide.map(v => v.toFixed(4)).join()});
int node(int r, int c){ return r == 0 ? ${BONE.pelvis} : ${BONE.net} + (r - 1) * ${NET.across} + c; }
void hung(vec3 p, inout vec4 x, inout vec4 y, inout vec4 z, float k){
  int r = 0; while (r < ${NET.down - 1} && p.y < TOP[r + 1]) r++; float fy = clamp((TOP[r] - p.y) / (TOP[r] - TOP[r + 1]), 0., 1.), u = clamp((atan(p.x, -p.z * (p.z > 0. ? 1. / .62 : 1.)) / mix(WIDE[r], WIDE[r + 1], fy) + 1.) * .5 * ${(NET.across - 1).toFixed(1)}, 0., ${(NET.across - 1.001).toFixed(3)}), fx = fract(u); int c = int(u), a = node(r, c), b = node(r, c + 1), d = node(r + 1, c); vec3 w = vec3(1. - fx - fy, fx, fy); if (fx + fy > 1.) { a = node(r + 1, c + 1); b = node(r + 1, c); d = node(r, c + 1); w = vec3(fx + fy - 1., 1. - fx, 1. - fy); }
  x = mix(x, row(a, 0) * w.x + row(b, 0) * w.y + row(d, 0) * w.z, k); y = mix(y, row(a, 1) * w.x + row(b, 1) * w.y + row(d, 1) * w.z, k); z = mix(z, row(a, 2) * w.x + row(b, 2) * w.y + row(d, 2) * w.z, k);
}
/* nothing of her is drawn inside what she climbs: pressed() in clear.js */
vec3 pressed(vec3 p){
  for (int n = 0; n < ${BOXES * 2}; n++) { int i = ${BONES * 3 + 2} + n % ${BOXES} * 2; vec4 a = texelFetch(uBones, ivec2(i, uRow), 0); if (a.x >= a.z) continue; vec4 b = texelFetch(uBones, ivec2(i + 1, uRow), 0); vec2 l = p.xz - a.xy, h = a.zw - p.xz; float t = b.y + dot(b.zw, p.xz) - p.y, m = min(t, min(min(l.x, h.x), min(l.y, h.y))); if (m < -.1 || p.y < b.x) continue; float go = (m + sqrt(m * m + ${(4 * SOFT * SOFT).toFixed(6)})) * .5;
    if (m == t) p.y += go; else if (m == l.x) p.x -= go; else if (m == h.x) p.x += go; else if (m == l.y) p.z -= go; else p.z += go; } return p;
}
void main(){
  int a = int(aW.x + .5) + uOn, b = int(aW.y + .5); float share = aQ.w / 255.; vec4 x = row(a, 0), y = row(a, 1), z = row(a, 2); if (share > .001) { x = mix(x, row(b, 0), share); y = mix(y, row(b, 1), share); z = mix(z, row(b, 2), share); }
  if (aW.w > .5) { int c = int(aW.z + .5); share = aW.w / 255.; x = mix(x, row(c, 0), share); y = mix(y, row(c, 1), share); z = mix(z, row(c, 2), share); }   // a third bone, for cloth (tools/coat.mjs)
  vL = 0.; if (aW.x == ${BONE.coat[2]}. || aW.y == ${BONE.coat[2]}.) { vL = texelFetch(uBones, ivec2(${ROW - 1}, uRow), 0).x; if (vL > 0.) hung(aP, x, y, z, vL); }
  vec4 p = vec4(aP, 1); vP = pressed(vec3(dot(x, p), dot(y, p), dot(z, p))); vN = vec3(dot(x.xyz, aN), dot(y.xyz, aN), dot(z.xyz, aN)); vO = vec3(dot(x.xyz, aO), dot(y.xyz, aO), dot(z.xyz, aO)); vC = aC * aC; vU = vec3(0); vW = aO.xy; if (aQ.x > 8.5) vO = vN; vR = aP;   // a painted figure has its place in the picture there instead
  vQ = vec3(aQ.x, aQ.y / 255., aQ.z / 127. - 1.); vM = 20.; vG = texelFetch(uBones, ivec2(${BONES * 3}, uRow), 0); vS = texelFetch(uBones, ivec2(${BONES * 3 + 1}, uRow), 0); vA = vS.x;
  gl_Position = uVP * vec4(vP, 1);
}`;
/* what stands in the place of SURFACE: the same names come out of it. `open`: how much light reaches into the folds */
export const BODY = `  if (vL > 0. && !gl_FrontFacing) discard;   // a long coat is two cloths, one in the other: the lining is seen only from inside, a fold does not bring it through
  const int m = 20; vec3 n = normalize(vN), c = vC, V = uEye - vP; float dist = length(V); vec3 v = V / dist; float rim = 1. - max(dot(normalize(vO), v), 0.), rough = .85, f0 = .04, metal = 0., open = clamp(vQ.y, 0., 1.); vec3 self = vec3(0); int stuff = int(vQ.x + .5);
  { float near = smoothstep(5.5, 1.5, dist), a = n3(vR * 26.), b = n3(vR * 7. + 3.), edge = vQ.z;
    if (stuff == 0) { float t = n3(vR * vec3(150., 230., 150.)) - .5; c *= .74 + .42 * b + (a - .5) * .26 + t * .28 * near; c *= 1. + .35 * clamp(edge, -1., 1.); rough = .92; }                                   // cloth, paler where it rubs
    else if (stuff == 1) { c *= .72 + .5 * b + (a - .5) * .3; c = mix(c, c * 1.7 + .012, clamp(edge * 1.2 - .1 + (a - .5) * .5, 0., 1.)); rough = .55 + .2 * a; }                                                              // leather
    else if (stuff == 2) { float s = n3(vR * vec3(60., 34., 60.)), wear = smoothstep(.42, .62, edge * .55 + s * .55 - .02) * .85, dirt = smoothstep(.35, .75, b); c *= .72 + .34 * b; c = mix(c, c * .55, dirt * .55 * (1. - wear)); c = mix(c, vec3(.115, .11, .10), wear); rough = mix(.40 + .2 * a, .34, wear); metal = wear * .8; }   // paint, worn to the metal at the edges
    else if (stuff == 3) { c *= .75 + .4 * b; rough = .30 + .22 * a; metal = .85; f0 = .3; }
    else if (stuff == 4) { c *= .8; self = c * (.045 + .16 * pow(max(dot(n, v), 0.), 2.)) * step(0., vS.y); rough = .4; }                                                                                                                      // stripes that throw the light back
    else if (stuff == 5) { float f = max(dot(n, v), 0.); self = vec3(${FOES.visor}) * (.62 + .5 * f) * max(vS.y, 0.); c = vec3(.05, .03, .02); rough = .15; }                                                                              // the glass of an enemy, always the same
    else if (stuff == 6) { self = vec3(3.0, 3.1, 3.2) * (vR.x > 0. ? vS.w : vS.z) * vA * vA; c *= .4; rough = .2; }                                                                                                                       // the lamp on the shoulder
    else if (stuff == 7) { c *= .8 + .4 * b; c += .012 * clamp(edge, 0., 1.); rough = .62; }
    else if (stuff == 9) { c = texture(uSkin, vW).rgb * 1.25; metal = 1. - clamp(vC.r, 0., 1.); rough = mix(.7, .12, clamp(edge, 0., 1.)); f0 = mix(mix(.04, .3, metal), .3, smoothstep(.85, .92, edge)); self = c * smoothstep(.10, .30, min(c.g, c.b) - c.r) * .55; }                                                                                              // painted: the colour comes from a picture, its cyan lines give light; how it shines comes from the corners (tools/fit.mjs)
    if (stuff < 4 || stuff == 7) c = mix(c, vec3(.075, .062, .048), smoothstep(.42, .0, vR.y - .03 + (b - .5) * .3) * .55);                                                                                                               // dust of the floor on the legs
  }
`;
export const NOISE = `uniform sampler2D uSkin; in vec2 vW; in vec3 vR, vQ, vO; flat in vec4 vS; flat in float vL;
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec2 z = vec2(37., 17.); vec2 a = i.xy + z * i.z, b = a + z; vec4 e = vec4(h1(a), h1(a+vec2(1,0)), h1(a+vec2(0,1)), h1(a+vec2(1,1))), g = vec4(h1(b), h1(b+vec2(1,0)), h1(b+vec2(0,1)), h1(b+vec2(1,1))); e = mix(e, g, f.z); vec2 q = mix(e.xz, e.yw, f.x); return mix(q.x, q.y, f.y); }
/* bright light bends before it burns out, so the shape stays in it */
vec3 tame(vec3 e){ return e / (1. + max(e.x, max(e.y, e.z)) * .38); }`;
