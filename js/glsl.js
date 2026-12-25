/* The shaders. One forward pass lights everything (sun and lamps with shadow maps, bounced light from a grid),
   then a few passes over the finished picture: corners get darker, light hangs in the air, bright things glow. */
export const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow; precision highp sampler2DArrayShadow; precision highp sampler3D; precision highp sampler2D;`;
export const LAMPS = 10, FLASHES = 4;
export const SKY = `
uniform vec3 uSun;
vec3 skyc(vec3 d){ float h = max(d.y, 0.); vec3 c = mix(vec3(.78,.98,1.06), vec3(.16,.46,.78), pow(h, .5)); float s = max(dot(d, uSun), 0.); return c + vec3(1., .85, .6) * (pow(s, 6.) * .12 + pow(s, 90.) * .35); }
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }`;
/* lamps: uLP place and reach, uLA half of the tube, uLC light; shadows of the sun and the lamps */
const LAMP = `
#define LAMPS ${LAMPS}
uniform int uLN; uniform vec4 uLP[LAMPS]; uniform vec3 uLA[LAMPS], uLC[LAMPS]; uniform mat4 uLM[LAMPS]; uniform sampler2DArrayShadow uLS; uniform mat4 uSM; uniform sampler2DShadow uSh; uniform vec3 uSunC; uniform bool uIn; uniform vec4 uGrid[2]; uniform sampler3D uG0, uG1, uG2;
float cone(float c){ return smoothstep(.3420, .8829, c); }
float reach(float d, float far){ float k = d / far; k *= k; k = clamp(1. - k * k, 0., 1.); return k * k / (d * d + .3); }
vec3 lampUV(int i, vec3 p){ vec4 q = uLM[i] * vec4(p, 1); return q.xyz / q.w * .5 + .5; }
void grid(vec3 p, out vec4 r, out vec4 g, out vec4 b){ vec3 q = ((p - uGrid[0].xyz) / uGrid[1].xyz * (vec3(textureSize(uG0, 0)) - 1.) + .5) / vec3(textureSize(uG0, 0)); r = texture(uG0, q); g = texture(uG1, q); b = texture(uG2, q); }`;

export const VERT = `${HEAD}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aM;
layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; layout(location=6) in vec4 iT; layout(location=7) in vec4 iG;
uniform mat4 uVP, uM; uniform vec3 uSize, uTint; uniform vec4 uGlow; uniform float uAlpha; uniform int uKind;
out vec3 vP, vN, vC; flat out float vM; flat out vec4 vG; flat out float vA; invariant gl_Position;
void main(){
  vec3 p = aP, n = aN; vG = uGlow; vA = uAlpha; vC = aC * uTint;
  if (uKind == 1) { p = (uM * vec4(aP, 1)).xyz; n = mat3(uM) * (aN / (uSize * uSize)); }
  if (uKind == 2) {   // a capsule between two points
    vec3 y = iB.xyz - iA.xyz; float L = length(y); y = L > 1e-5 ? y / L : vec3(0, 1, 0); vec3 x = normalize(cross(y, abs(y.y) > .9 ? vec3(1, 0, 0) : vec3(0, 1, 0))), z = cross(x, y);
    n = x * aN.x + y * aN.y + z * aN.z; p = aM > .5 ? iB.xyz + n * iB.w : iA.xyz + n * iA.w; vC = iT.rgb; vA = iT.a; vG = iG;
  }
  vP = p; vN = n; vM = uKind == 2 ? 20. : aM; gl_Position = uVP * vec4(p, 1);
}`;

/* drawing on a surface, a gleam, and what every material looks like: shared with the shaders of the factory */
export const TOOLS = `float line(float x, float every, float w){ float d = abs(fract(x / every + .5) - .5) * every, a = fwidth(x) * .75 + 1e-5; return (1. - smoothstep(w - a, w + a, d)) * min(1., w / a); }
float band(float x, float at, float w){ float a = fwidth(x) + 1e-5; return 1. - smoothstep(w - a, w + a, abs(x - at)); }
float fbm(vec2 p){ return n2(p) * .5 + n2(p * 2.1 + 7.) * .3 + n2(p * 4.7 + 3.) * .2; }
/* the normal of a surface with a relief of height h (metres), from how h changes on the screen */
vec3 bump(vec3 n, vec3 p, float h){ vec3 a = dFdx(p), b = dFdy(p), r = cross(b, n), q = cross(n, a); float d = dot(a, r); return normalize(abs(d) * n - sign(d) * (dFdx(h) * r + dFdy(h) * q) + n * 1e-9); }
const vec2 DISC[9] = vec2[9](vec2(0), vec2(.53,.14), vec2(-.41,.38), vec2(.07,-.58), vec2(-.62,-.34), vec2(.34,.79), vec2(.86,-.33), vec2(-.89,.29), vec2(-.21,-.93));
`, GGX = `float ggx(vec3 n, vec3 v, vec3 l, float rough, float wide){ vec3 h = normalize(l + v); float a = rough * rough, a2 = a * a, nh = max(dot(n, h), 0.), q = nh * nh * (a2 - 1.) + 1., k = a / 2. + .001, nv = max(dot(n, v), .02), nl = max(dot(n, l), .02); return a2 / (q * q) / (4. * (nv * (1. - k) + k) * (nl * (1. - k) + k)) * nl * wide; }
`, SURFACE = `  int m = int(vM + .5); vec3 n = normalize(vN), c = vC, V = uEye - vP; float dist = length(V); vec3 v = V / dist, an = abs(n); float rough = .55, f0 = .04, metal = 0., near = smoothstep(26., 6., dist); vec3 self = vec3(0); float foot = vP.y < 0. && uIn ? vP.y + 3.4 : vP.y;   // height over the floor; the factory has tunnels
  vec2 u = an.y > .6 ? vP.xz : an.x > an.z ? vP.zy : vP.xy; bool flatUp = an.y > .6;
  if (m == 2) { o = vec4(c, vA); return; }                                       // a light source
  if (m == 12) { float t = texture(uText, vC.xy).r; o = vec4(vec3(0), 0); c = mix(vec3(.02,.03,.04), vec3(.75,.2,.04), vC.z); if (t < .03) discard; self = vec3(t); }   // letters on a wall
  if (m == 1 || m == 3 || m == 4) {                                              // glazed tiles, 3: with a mark of the depth, 4: a floor without lanes
    if (m == 3) c = vec3(.653, .820, .790);
    float id = h1(floor(u * 4. + .001)), far = smoothstep(38., 8., dist); c *= 1. + (id - .5) * .16 * far; float seam = max(line(u.x, .25, .006), line(u.y, .25, .006)); c = mix(c, vec3(.52, .70, .71), seam * .75 * far); c = mix(c, vec3(.40, .60, .63), max(line(u.x, 2.5, .016), line(u.y, 2.5, .016)) * .7);
    rough = .2 + seam * .5 + (id - .5) * .08; if (uIn) { vec2 e = vec2(h1(floor(u * 4. + .001) + 3.) - .5, h1(floor(u * 4. + .001) + 9.) - .5) * .022 * near; n = normalize(n + (flatUp ? vec3(e.x, 0, e.y) : an.x > an.z ? vec3(0, e.y, e.x) : vec3(e.x, e.y, 0))); float dirt = fbm(u * .9); c *= mix(1., .72, smoothstep(.45, .8, dirt)); if (m == 4) rough = mix(rough, .1, smoothstep(.5, .62, fbm(u * .55 + 11.))); if (!flatUp) c *= mix(.68, 1., smoothstep(0., .35, foot + dirt * .15)); }
    if (m == 3) { float t = texture(uText, vC.xy).r; c = mix(c, vec3(.012, .05, .12), t); }
    if (m == 1 && !uIn && flatUp && vC.r > .5) {                                  // swimming lanes on the floor
      float lane = line(vP.x + 1.25, 2.5, .13) * step(abs(vP.x), 11.6) * (1. - step(22., abs(vP.z))); float t = band(abs(vP.z), 22., .13) * step(abs(fract((vP.x + 1.25) / 2.5 + .5) - .5) * 2.5, .5) * step(abs(vP.x), 12.); c = mix(c, vec3(.018, .085, .20), max(lane, t) * .93);
    }
  }
  if (m == 5) {                                                                  // concrete: cast in panels, holes of the ties, runs of water
    float s = fbm(u * 1.3), g = n2(u * 38.); c *= .74 + s * .42 + (g - .5) * .12 * near; vec2 q = vec2(1.8, 1.4); float seam = max(line(u.x, q.x, .008), line(u.y, q.y, .008)); c *= 1. - seam * .55; vec2 w = abs(fract(u / q) - .5) * q; c *= 1. - .6 * smoothstep(.035, .02, length(w - vec2(.55, .4))) * near;
    if (!flatUp) { c *= 1. - .3 * smoothstep(.55, .85, n2(vec2(u.x * 3.1, u.y * .22))); c *= mix(.6, 1., smoothstep(0., .5, foot + s * .3)); } rough = .8;
  }
  if (m == 6) {                                                                  // a poured floor with wet places
    float s = fbm(u * .7), g = n2(u * 45.), wet = smoothstep(.47, .60, fbm(u * .42 + 5.)); c *= .72 + s * .5 + (g - .5) * .1 * near; c *= 1. - .6 * max(line(u.x, 3., .009), line(u.y, 3., .009)); c *= 1. - wet * .35; rough = mix(.5 + g * .1, .07, wet); vec2 e = (vec2(n2(u * 9.), n2(u * 9. + 40.)) - .5) * .02 * (1. - wet) * near; n = normalize(n + vec3(e.x, 0, e.y));
  }
  if (m == 7) {                                                                  // white panels with dark joints
    vec2 q = flatUp ? vec2(1.2) : vec2(1.2, 1.5); float seam = max(line(u.x, q.x, .007), line(u.y, q.y, .007)); c *= .93 + .1 * h1(floor(u / q)); c *= 1. - seam * .75; float s = fbm(u * 1.1); c *= 1. - .14 * smoothstep(.5, .8, s); if (!flatUp) c *= mix(.72, 1., smoothstep(0., .25, foot + s * .1)); rough = .3 + s * .15 + seam * .4;
  }
  if (m == 8) {                                                                  // painted metal, worn to the steel
    float s = fbm(u * 4.6 + vC.xy * 9.), wear = smoothstep(.72, .77, s + n2(u * 23.) * .09); c = mix(c * (.86 + .22 * n2(u * 1.7)), vec3(.20, .17, .15), wear * .8); rough = mix(.42, .65, wear); metal = wear * .4;
  }
  if (m == 9) { float s = fbm(u * .9), seam = max(line(u.x, 1.2, .004), line(u.y, 1.2, .004)); c *= .88 + s * .2; c *= 1. - seam * .4; rough = .14 + s * .16; }   // a polished floor
  if (m == 11) {                                                                 // corrugated steel
    if (!flatUp) { float w = u.x * 27., fine = smoothstep(1.6, .5, fwidth(w)), b = cos(w) * .55 * fine; vec3 t = an.x > an.z ? vec3(0, 0, 1) : vec3(1, 0, 0); n = normalize(n + t * b); c *= .82 + .18 * sin(w) * fine; } float s = fbm(u * vec2(1.9, .8)); c = mix(c, vec3(.16, .075, .035), smoothstep(.62, .74, s) * .75); rough = .5; metal = .25;
  }
  if (m == 13) { float b = fbm(vec2((vP.x + vP.z) * 3., vP.y * 2. - uTime * .35)), rim = pow(1. - abs(dot(n, v)), 2.); self = c * (.12 + b * b * 1.5 + rim * .7); c *= .15; rough = .06; }   // a tank of glowing water
  if (m == 14) { vec2 q = vec2(.09, .055), i = floor(u / q), w = abs(fract(u / q) - .5); float r = h1(i + floor(vP.xz * .5)), on = step(.72, r) * step(.35, h1(i + floor(uTime * (1. + r * 5.)))); float d = step(w.x, .16) * step(w.y, .2); self = d * on * (r > .95 ? vec3(2.6, .7, .1) : r > .84 ? vec3(.2, 2.2, 1.2) : vec3(.3, 1.1, 2.6)); c *= .7 + .5 * step(.44, w.y); rough = .4; }   // a rack of servers
  if (m == 10) {                                                                 // brick, a corner here and there gone
    vec2 q = vec2(.24, .08); if (flatUp) q = vec2(.24, .12); float row = floor(u.y / q.y); vec2 w = vec2(u.x + q.x * .5 * mod(row, 2.), u.y); float id = h1(floor(w / q + .001)), s = fbm(u * .8), far = smoothstep(22., 7., dist), seam = max(line(w.x, q.x, .006), line(w.y, q.y, .006)) * far; c *= .72 + s * .45 + (id - .5) * .34 * far; c = mix(c, vec3(.30, .28, .25), seam * .55); if (!flatUp) c *= mix(.6, 1., smoothstep(0., .5, foot + s * .3)); rough = .85;
  }
  if (m == 16) { vec2 w = u * 9., i = floor(w); w = fract(w) - .5; w = mod(i.x + i.y, 2.) > .5 ? w : w.yx; float d = smoothstep(.12, .04, abs(w.x)) * smoothstep(.45, .3, abs(w.y)) * smoothstep(12., 4., dist), s = fbm(u * 1.4); c *= .72 + s * .4 + d * .55; rough = .45 - d * .15 + s * .1; metal = .3; }   // a floor plate with ribs
  if (m == 15) { float g = n2(vec2(u.x * 2.2, u.y * 34.)); c *= .72 + g * .4; c *= 1. - .7 * line(u.y, .3, .008); rough = .75; }   // boards
  if (m == 22) {                                                                 // a floor of terracotta tiles, a cream one here and there and a cream line every 4 m
    vec2 q = u / .33, i = floor(q + .001), j = mod(i, 12.), k = mod(i, 4.); float far = smoothstep(34., 7., dist), id = h1(i + 3.), edge = min(j.x, j.y), pale = edge < .5 ? 1. : k.x == 2. && k.y == 2. ? 1. : 0., s = fbm(u * .8); vec3 cream = vec3(.56, .46, .33);
    c = mix(mix(c, cream, .12), mix(c * (.78 + id * .44), cream * (.86 + id * .2), pale), far); c *= 1. - .55 * max(line(u.x, .33, .005), line(u.y, .33, .005)) * far; c *= .80 + s * .34; rough = .20 + s * .22 + (id - .5) * .08; vec2 e = (vec2(h1(i + 5.), h1(i + 11.)) - .5) * .012 * near; n = normalize(n + vec3(e.x, 0, e.y));
  }
  if (m == 23) {                                                                 // glazed wall tiles, laid like bricks
    vec2 q = u / vec2(.24, .12); q.x += mod(floor(q.y), 2.) * .5; vec2 i = floor(q), w = abs(fract(q) - .5) * vec2(.24, .12); float far = smoothstep(26., 6., dist), id = h1(i + 7.), seam = max(smoothstep(.1155, .1175, w.x), smoothstep(.0555, .0575, w.y)), dirt = fbm(u * .9);
    c *= 1. + (id - .5) * .22 * far; c = mix(c, c * vec3(.42, .38, .34), seam * far); c *= mix(1., .74, smoothstep(.48, .8, dirt)); if (!flatUp) c *= mix(.7, 1., smoothstep(0., .3, foot + dirt * .15)); vec2 e = (vec2(h1(i + 3.), h1(i + 9.)) - .5) * .03 * near; n = normalize(n + (an.x > an.z ? vec3(0, e.y, e.x) : vec3(e.x, e.y, 0))); rough = .16 + seam * .5 + dirt * .1;
  }
  if (m == 21) { float s = fbm(u * 1.6), g = n2(vec2(u.x * 3., u.y * 40.)); c *= .9 + s * .16; c *= 1. - .10 * smoothstep(.72, .95, g) * near; if (!flatUp) c *= mix(.8, 1., smoothstep(0., .22, foot + s * .08)); rough = .26 + s * .2; }   // enamel: clean, a little scuffed
  if (m == 19) { float s = fbm(u * 2.3), g = n2(u * 60.); c *= .86 + s * .2; n = normalize(n + (vec3(n2(u * 7.), 0, n2(u * 7. + 30.)) - vec3(.5, 0, .5)) * .35 * near); self = vec3(.5, .7, 1.) * smoothstep(.93, .99, g * (.8 + .2 * n2(u * 60. + 9.))) * .05 * near; rough = .85; }   // snow
  if (m == 24) {                                                                 // asphalt out of doors: grit, cracks, the puddles of material 6, and snow blown over it, thin where wheels and boots went
    vec2 px = fwidth(u); float a = max(px.x, px.y), f1 = smoothstep(.012, .004, a), f2 = smoothstep(.034, .010, a), s = fbm(u * .7), g = mix(.5, n2(u * 62.), f1), g2 = mix(.5, n2(u * 23. + 9.), f2), wet = smoothstep(.47, .60, fbm(u * .42 + 5.)), k = abs(n2(u * .55 + n2(u * 2.3) * .9) - .5); c *= .62 + s * .5 + (g - .5) * .5 * near + (g2 - .5) * .22; c *= 1. - .55 * smoothstep(.013, .002, k) * near; c *= 1. - wet * .45;
    float lay = fbm(u * .30 + 20.) + (n2(u * 1.7 + 3.) - .5) * .20 + (g2 - .5) * .13 + (g - .5) * .08, snow = smoothstep(.52, .68, lay) * (1. - wet), dust = smoothstep(.42, .62, lay) * (1. - wet) * .28 * (.5 + g);
    c = mix(c, vec3(.265, .285, .310) * (.74 + .34 * s + .12 * g2), max(snow * .94, dust)); n = bump(n, vP, ((snow * .016 + g2 * .0022 + g * .0009) * (1. - wet) - smoothstep(.013, .002, k) * .003) * f2 * near); rough = mix(mix(.62, .07, wet), .88, snow);
  }
  if (m == 25) {                                                                 // old brick in the weather: joints one can feel, soot, runs of water from the eaves, bricks of many burnings
    vec2 q = vec2(.24, .08); if (flatUp) q = vec2(.24, .12); float row = floor(u.y / q.y); vec2 w = vec2(u.x + q.x * .5 * mod(row, 2.), u.y), f = (abs(fract(w / q) - .5) * -1. + .5) * q; vec2 px = fwidth(u); float a = max(px.x, px.y), id = h1(floor(w / q + .001)), s = fbm(u * .8), g = mix(.5, n2(u * 41.), smoothstep(.016, .005, a)), far = smoothstep(.040, .012, a), joint = smoothstep(.010 + a * .5, .004 - a * .1, min(f.x, f.y) + (g - .5) * .004) * far, chip = smoothstep(.80, .90, n2(u * 9.) * .7 + g * .3) * far;
    vec3 clay = c * (.62 + s * .5 + (id - .5) * .62 * far + (g - .5) * .24 * near); clay = mix(clay, clay * vec3(.52, .50, .54), step(.86, id) * far * .8); c = mix(clay, vec3(.175, .165, .150) * (.7 + .5 * g), joint * .8); c = mix(c, c * 1.35 + .02, chip * .5);
    if (!flatUp) { float run = smoothstep(.50, .82, n2(vec2(u.x * 1.9, u.y * .16)) * .7 + n2(vec2(u.x * 7., u.y * .4)) * .3); c *= 1. - .42 * run; c *= mix(.45, 1., smoothstep(0., .8, foot + s * .5)); c = mix(c, vec3(.25, .265, .285), smoothstep(.55, .75, fbm(u * vec2(1.1, 2.6) + 4.)) * .30 * smoothstep(1.7, .0, foot)); } n = bump(n, vP, (-joint * .0045 + (g - .5) * .0016 + (id - .5) * .0015 - chip * .002) * smoothstep(.012, .004, a)); rough = .86;
  }
  if (m == 26) {                                                                 // snow that has lain for days: crusts, hollows, trodden dirt
    float s = fbm(u * .55), d = fbm(u * 1.9 + 11.), a = max(fwidth(u.x), fwidth(u.y)), g = mix(.5, n2(u * 34.), smoothstep(.022, .007, a)), g2 = mix(.5, n2(u * 90.), smoothstep(.009, .003, a)), dirt = smoothstep(.56, .80, fbm(u * .37 + 30.)); c *= .80 + s * .26 + (g - .5) * .10 * near; c = mix(c, c * vec3(.66, .62, .57), dirt * .55); n = bump(n, vP, (d * .075 + s * .06 + g * .006 + g2 * .0016) * mix(.25, 1., near)); rough = .80 - .22 * smoothstep(.6, .9, g2) * near;
  }
  if (m == 27) {                                                                 // paint that has stood outside for thirty years: faded, scratched, rust that runs down from the chips, dirt towards the ground
    float a = max(fwidth(u.x), fwidth(u.y)), f1 = smoothstep(.016, .005, a), s = fbm(u * 1.7 + vC.xy * 9.), g = mix(.5, n2(u * 37.), f1), chip = smoothstep(.70, .75, fbm(u * 4.6 + vC.yz * 7.) + (g - .5) * .16), run = flatUp ? 0. : smoothstep(.60, .84, n2(vec2(u.x * 8., u.y * .55 + vC.x * 5.))) * smoothstep(.45, .65, s), scratch = smoothstep(.86, .93, n2(vec2(u.x * 3. + u.y * 2., u.y * 55. - u.x * 9.))) * f1;
    float l = dot(c, vec3(.3, .59, .11)); c = mix(c, vec3(l) * vec3(1.04, 1., .94), .16 + .22 * s) * (.70 + .46 * s + (g - .5) * .10); c = mix(c, vec3(.120, .058, .030) * (.6 + .8 * g), max(chip * .85, run * .34)); c = mix(c, c * 1.5 + .025, scratch * .35 * (1. - chip)); if (!flatUp) c *= mix(.62, 1., smoothstep(0., .7, foot + s * .4 - .1)); n = bump(n, vP, -chip * .0012 * f1); rough = mix(.44 + .16 * s, .78, max(chip, run * .6)); metal = chip * .15;
  }
  if (m == 29) {                                                                 // the floor of a workshop: slabs, oil, scuffs, cracks, the wet places of material 6
    float a = max(fwidth(u.x), fwidth(u.y)), f1 = smoothstep(.014, .004, a), s = fbm(u * .7), g = mix(.5, n2(u * 52.), f1), wet = smoothstep(.47, .60, fbm(u * .42 + 5.)), oil = smoothstep(.62, .74, fbm(u * .9 + 40.)), k = abs(n2(u * .42 + n2(u * 1.9) * 1.1 + 13.) - .5), crack = smoothstep(.009, .002, k) * step(.5, n2(u * .21 + 60.)) * f1; vec2 slab = floor(u / 3.);
    float scuff = smoothstep(.74, .88, n2(vec2(u.x * 1.3 + u.y * .4, u.y * 17. + u.x * 3.))) + smoothstep(.78, .90, n2(vec2(u.x * 19. - u.y * 2., u.y * 1.1))); c *= (.66 + s * .5 + (g - .5) * .22) * (.90 + .20 * h1(slab + 3.)); c *= 1. - .55 * max(line(u.x, 3., .009), line(u.y, 3., .009)); c = mix(c, c * vec3(.42, .39, .36), oil * .7); c *= 1. - .22 * min(scuff, 1.) * f1; c *= 1. - .5 * crack; c *= 1. - wet * .38;
    n = bump(n, vP, ((g * .0008 + n2(u * 9.) * .0012) * (1. - wet) - crack * .002) * f1); rough = mix(mix(.56 + g * .1, .34, oil * .6), .07, wet);
  }
  if (m == 28) {                                                                 // a printed label: rows of words, a frame, water stains
    float a = max(fwidth(u.x), fwidth(u.y)), row = floor(u.y / .042), word = step(.36, h1(vec2(floor(u.x / .031 + row * 3.7), row))) * step(.42, fract(u.y / .042)) * step(.22, h1(vec2(row, 5.))); c *= .72 + .34 * fbm(u * 5.); c = mix(c, c * .22, word * mix(.45, .85, smoothstep(.012, .004, a))); rough = .8;
  }
  if (m == 20) rough = .62;

`;
/* `body`: what stands in the place of SURFACE for people, `more`: what it needs besides (glsl-people.js) */
export const frag = (body = '', more = '') => `${HEAD}
in vec3 vP, vN, vC; flat in float vM; flat in vec4 vG; flat in float vA; out vec4 o;
uniform vec3 uEye; uniform sampler2D uText; uniform float uTime; uniform vec4 uFP[${FLASHES}]; uniform vec4 uFC[${FLASHES}]; uniform int uFN; uniform float uTaps;
${SKY}${LAMP}
${TOOLS}/* four places on the rim first: where they agree there is no edge of a shadow, and that is nearly everywhere */
float sun(vec3 n){ vec3 q = (uSM * vec4(vP + n * .04, 1)).xyz * .5 + .5; if (any(lessThan(q, vec3(0))) || any(greaterThan(q, vec3(1)))) return 1.; float s = 0., r = 2.1 / float(textureSize(uSh, 0).x); q.z -= .0007; for (int i = 5; i < 9; i++) s += textureLod(uSh, vec3(q.xy + DISC[i] * r, q.z), 0.); if (s < .001 || s > 3.999) return s * .25; for (int i = 0; i < 5; i++) s += textureLod(uSh, vec3(q.xy + DISC[i] * r, q.z), 0.); return s / 9.; }
/* the edge of a shadow is softer far from the lamp */
float shade(int i, vec3 p, float d){ vec3 q = lampUV(i, p); if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return 0.; float s = 0., r = (2.2 + 9. / (d + .5)) / 1024., z = q.z - .00016; for (int k = 5; k < 9; k++) s += texture(uLS, vec4(q.xy + DISC[k] * r, float(i), z)); if (s < .001 || s > 3.999 || uTaps < 6.) return s * .25; for (int k = 0; k < 5; k++) s += texture(uLS, vec4(q.xy + DISC[k] * r, float(i), z)); return s / 9.; }
${more}${GGX}void main(){
${body || SURFACE}  vec3 lit; float ink = self.x;
  if (!uIn) {                                                                    // the pool, in the open
    float l = max(dot(n, uSun), 0.) * sun(n), up = n.y * .5 + .5; lit = c * (uSunC * l + mix(vec3(.26, .40, .42), vec3(.36, .54, .70), up) * .66);
    float gloss = m == 1 || m == 3 || m == 4 ? .5 : .15, f = pow(1. - max(dot(n, v), 0.), 4.); lit += skyc(reflect(-v, n)) * (f * .5 + .03) * gloss; lit += vec3(1.4, 1.2, .9) * pow(max(dot(n, normalize(uSun + v)), 0.), 60.) * gloss * l;
  } else {
    vec4 r, g, b; vec3 gn = normalize(vN); grid(vP + gn * .32, r, g, b); vec4 q = vec4(1, n); vec3 E = max(vec3(dot(r, q), dot(g, q), dot(b, q)), vec3(.015)); vec3 diff = E, spec = vec3(0), R = reflect(-v, n);
    vec4 qr = vec4(1, R * mix(1.25, .8, rough)); float nv = max(dot(n, v), 0.), F = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - rough * .7); spec += max(vec3(dot(r, qr), dot(g, qr), dot(b, qr)), vec3(0)) * F * (1. - rough * .5);
    for (int i = 0; i < LAMPS; i++) {
      if (i >= uLN) break; vec3 L = uLP[i].xyz - vP; float d = length(L); if (d > uLP[i].w) continue; vec3 l = L / d; float k = cone(l.y) * reach(d, uLP[i].w), nl = dot(gn, l); if (k * max(uLC[i].x, uLC[i].y) < .002 || nl <= 0.) continue;
      float s = shade(i, vP + gn * (.025 + .045 * (1. - nl)) , d); if (s <= 0.) continue; vec3 e = uLC[i] * k * s; diff += e * max(dot(n, l), 0.);
      /* the reflection of a long lamp: the place on it nearest to the mirrored look */
      vec3 A = L - uLA[i], D = uLA[i] * 2.; float rd = dot(R, D), t = clamp((dot(R, A) * rd - dot(A, D)) / max(dot(D, D) - rd * rd, 1e-4), 0., 1.); vec3 p = A + D * t, w = dot(p, R) * R - p; p += w * clamp(.09 / max(length(w), 1e-4), 0., 1.); float wide = rough * rough / min(1., rough * rough + (length(D) + .1) / (2. * d) * .5); spec += e * ggx(n, v, normalize(p), rough, wide * wide) * (f0 + (1. - f0) * pow(1. - max(dot(v, normalize(p + v)), 0.), 5.));
    }
    float sl = dot(gn, uSun); if (uSunC.x > 0. && sl > 0.) { float s = sun(gn); if (s > 0.) { diff += uSunC * max(dot(n, uSun), 0.) * s; spec += uSunC * s * ggx(n, v, uSun, max(rough, .16), 1.) * (f0 + (1. - f0) * pow(1. - max(dot(v, normalize(v + uSun)), 0.), 5.)); } }
    for (int i = 0; i < ${FLASHES}; i++) { if (i >= uFN) break; vec3 L = uFP[i].xyz - vP; float d2 = dot(L, L), d = sqrt(d2); if (d < uFP[i].w) diff += uFC[i].rgb * (max(dot(n, L / d), 0.) * .85 + .15) * pow(1. - d / uFP[i].w, 2.) / (d2 + .25); }
${body ? '    diff = tame(diff * mix(.35, 1., open)); spec *= open; spec /= 1. + max(spec.x, max(spec.y, spec.z)) * .7;\n' : ''}    spec = min(spec, vec3(12.)); lit = c * diff * (1. - metal * .5) + spec * mix(vec3(1), c * 6., metal);
    if (m == 20) lit += c * E * pow(1. - nv, 3.) * 1.6 + E * pow(1. - nv, 4.) * .25;   // people stand out from the wall behind them
    if (m == 12) { o = vec4(lit, ink * .85); return; } lit += self;
  }
  lit = mix(lit, vG.rgb, vG.a);
  if (!uIn) lit = mix(lit, skyc(normalize(vP - uEye) * vec3(1, .2, 1)), (1. - exp(-max(dist - 24., 0.) * .0045)) * (1. - vG.a * .6));
  o = vec4(lit, vA);
}`;
export const FRAG = frag();
export const SHADOW = `${HEAD}
in vec3 vP; void main(){}`;
export const FULL = `${HEAD}
out vec2 uv; void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); uv = p * .5 + .5; gl_Position = vec4(p, 1, 1); }`;
export const SKYF = `${HEAD}
in vec2 uv; out vec4 o; uniform mat4 uInv; uniform vec3 uEye; ${SKY}
void main(){ vec4 a = uInv * vec4(uv * 2. - 1., 1, 1); vec3 d = normalize(a.xyz / a.w - uEye), c = skyc(d); if (d.y > .02) { vec2 p = d.xz / (d.y + .16) * vec2(1.1, 2.6); float n = n2(p) * .55 + n2(p * 2.3 + 4.) * .3 + n2(p * 5.1) * .15; c = mix(c, vec3(1.35, 1.36, 1.36), smoothstep(.52, .85, n) * smoothstep(.02, .2, d.y) * .7); } o = vec4(c, 1); }`;

export const DEPTH = `uniform sampler2D uD; uniform vec4 uProj;   // half width and height of the view at 1 m, then the two numbers of the depth
float far(vec2 q){ return uProj.w / (textureLod(uD, q, 0.).r * 2. - 1. + uProj.z); }
vec3 view(vec2 q){ float z = far(q); return vec3((q * 2. - 1.) * uProj.xy * z, -z); }
float noise(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;
/* the depth at half the size: the passes of that size look around a lot, and in the small picture that is much cheaper */
export const THIN = `${HEAD}
out float o; uniform sampler2D uD; void main(){ o = texelFetch(uD, min(ivec2(gl_FragCoord.xy) * 2, textureSize(uD, 0) - 1), 0).r; }`;
/* how open a place is: corners, the feet of people and crates get less of the light around */
export const OPEN = `${HEAD}
in vec2 uv; out vec4 o; ${DEPTH}
void main(){ vec3 p = view(uv); if (-p.z > 60.) { o = vec4(1); return; } vec2 e = 1. / vec2(textureSize(uD, 0)); vec3 a = view(uv + vec2(e.x, 0)) - p, b = p - view(uv - vec2(e.x, 0)), c = view(uv + vec2(0, e.y)) - p, d = p - view(uv - vec2(0, e.y)), n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
  float s = 0., t = noise(gl_FragCoord.xy) * 6.283, R = .7; vec2 k = R / -p.z / uProj.xy * .5; k = min(k, vec2(.18)); for (int i = 0; i < 8; i++) { float r = sqrt((float(i) + .5) / 8.), w = t + float(i) * 2.4; vec3 q = view(uv + vec2(cos(w), sin(w)) * k * r) - p; float l = length(q); s += max(0., dot(q, n) / (l + 1e-4) - .12) * smoothstep(R * 1.6, 0., l); } o = vec4(clamp(1. - s / 8. * 2.1, 0., 1.)); }`;
/* light hanging in the air: along the look, what the sun and every lamp give to the dust there */
export const AIR = `${HEAD}
in vec2 uv; out vec4 o; ${DEPTH}${LAMP} uniform mat4 uInv; uniform vec3 uEye, uSun; uniform float uFog, uSteps;
void main(){ vec4 a = uInv * vec4(uv * 2. - 1., 1, 1); vec3 d = a.xyz / a.w - uEye; float l = length(d); d /= l; vec3 p = view(uv); float D = min(length(p), 24.), st = D / uSteps, t = st * noise(gl_FragCoord.xy); vec3 s = vec3(0); float mu = dot(d, uSun), ph = .25 + 1.1 * pow(max(mu * .5 + .5, 0.), 6.);
  for (float i = 0.; i < uSteps; i++) { vec3 q = uEye + d * t; t += st; vec3 e = vec3(0); if (uSunC.x > 0.) { vec3 w = (uSM * vec4(q, 1)).xyz * .5 + .5; if (all(greaterThan(w, vec3(0))) && all(lessThan(w, vec3(1)))) e += uSunC * ph * texture(uSh, vec3(w.xy, w.z - .001)); }
    for (int k = 0; k < 6; k++) { if (k >= uLN) break; vec3 L = uLP[k].xyz - q; float r = length(L); if (r > uLP[k].w) continue; float c = cone(L.y / r); if (c <= 0.) continue; vec3 w = lampUV(k, q); e += uLC[k] * c * reach(r, uLP[k].w) * .55 * texture(uLS, vec4(w.xy, float(k), w.z - .0003)); }
    s += min(e, vec3(6.)) * exp(-t * uFog * .7); }
  vec4 r, g, b; grid(uEye + d * D * .5, r, g, b); o = vec4((s + vec3(r.x, g.x, b.x) * .12 * uSteps) * st * uFog, 1); }`;
/* both of them without their grain, at half the size: the light of the air and how open a place is */
export const SOFT = `${HEAD}
in vec2 uv; out vec4 o; uniform sampler2D uAO, uAir; ${DEPTH} uniform bool uIn;
void main(){ float z = far(uv), w = 0., v = 0.; vec4 s = vec4(0); vec2 a = 1. / vec2(textureSize(uAO, 0)), b = 1. / vec2(textureSize(uAir, 0)); for (int y = -1; y <= 1; y += 2) for (int x = -1; x <= 1; x += 2) { vec2 q = vec2(x, y), u = uv + q * a; float k = 1. / (.02 + abs(far(u) - z) / z); s.a += textureLod(uAO, u, 0.).r * k; w += k; if (uIn) { u = uv + q * b; k = 1. / (.06 + abs(far(u) - z) / z); s.rgb += textureLod(uAir, u, 0.).rgb * k; v += k; } } o = vec4(uIn ? s.rgb / v : vec3(0), s.a / w); }`;
export const DOWN = `${HEAD}
in vec2 uv; out vec4 o; uniform sampler2D uT; uniform float uCut;
void main(){ vec2 e = 1. / vec2(textureSize(uT, 0)); vec3 c = vec3(0); for (int y = -1; y <= 1; y += 2) for (int x = -1; x <= 1; x += 2) { vec3 q = min(texture(uT, uv + vec2(x, y) * e).rgb, vec3(24.)); if (uCut > 0.) { float l = max(q.r, max(q.g, q.b)); q *= smoothstep(uCut, uCut * 2.5, l) / (1. + l * .05); } c += q; } o = vec4(c * .25, 1); }`;
export const UP = `${HEAD}
in vec2 uv; out vec4 o; uniform sampler2D uT; void main(){ vec2 e = 1. / vec2(textureSize(uT, 0)); vec3 c = vec3(0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture(uT, uv + vec2(x, y) * e).rgb * float((2 - abs(x)) * (2 - abs(y))); o = vec4(c / 16., 1); }`;
export const LAST = `${HEAD}
in vec2 uv; out vec4 o; uniform sampler2D uT, uSoft, uBloom; ${DEPTH} uniform float uFx, uGlowK, uBright, uGrain; uniform bool uIn;
vec3 film(vec3 c){ c *= .74 * uBright; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
void main(){ vec3 c = texture(uT, uv).rgb; float ao = 1.; vec3 air = vec3(0);
  if (uFx > 0.) { float z = far(uv), w = 0.; vec4 s = vec4(0); vec2 e = .5 / vec2(textureSize(uSoft, 0)); for (int y = -1; y <= 1; y += 2) for (int x = -1; x <= 1; x += 2) { vec2 q = uv + vec2(x, y) * e; float k = 1. / (.02 + abs(far(q) - z) / z); s += textureLod(uSoft, q, 0.) * k; w += k; } s /= w; ao = s.a; air = s.rgb; }
  float lum = max(c.r, max(c.g, c.b)); c *= mix(ao, 1., clamp(lum * .35 - .1, 0., .8)); c += air; c += texture(uBloom, uv).rgb * uGlowK; vec2 q = uv - .5; if (uIn) c *= 1. - dot(q, q) * .55;
  c = film(c); if (uIn) { float g = dot(c, vec3(.3, .59, .11)); c = mix(vec3(g), c, 1.08); c = mix(c, c * c * (3. - 2. * c), .35); c = mix(c, c * vec3(.94, 1., 1.05), (1. - g) * .5); }
  o = vec4(c + (noise(gl_FragCoord.xy + uGrain) - .5) * (uIn ? .016 : .006), 1); }`;
