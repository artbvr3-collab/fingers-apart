/* The land around a place that stands on a high ridge, late in the day; in place of the other skies of NIGHT in glsl-site.js (which has n2, h1 and ridge). Only the pixels nothing solid covers get it.
   Hills are a height over the plane (land), walked along the ray in growing steps, so that they shift against each other when somebody walks; to the west a terrace with mirrors in rows. */
import { LOW, TOP } from './stuffs.js';
const rad = v => (v * Math.PI / 180).toFixed(6);
export const UPLAND = `
float terrace(vec2 p){ return smoothstep(-86., -100., p.x) * smoothstep(-470., -430., p.x) * smoothstep(196., 172., abs(p.y + 34.)); }
/* metres under the ground floor: the spine of the ridge runs north and south, both sides fall away, far ranges close the view */
float land(vec2 p){
  vec2 q = max(abs(p - vec2(0., -38.)) - vec2(49., 47.), 0.); float w = length(q * vec2(1., .42)), r = length(p), h = -2.5 - 46. * (1. - exp(-w * .0125)); h += (n2(p * .021) - .5) * min(w * .22, 15.) + (n2(p * .0052 + 7.) - .5) * min(w * .30, 74.);
  if (r > 420. && uBackK.x < .5) h += smoothstep(420., 1900., r) * (430. * ridge(p * .00062, 1., 3.) - 118.); return mix(h, -21., terrace(p)); }
/* the mountains: a photograph all round (stuffs/), what is sky in it is clear; a quarter higher than they are, to look over the walls. Without it the far ranges of land() stand there */
vec4 range(vec2 b, float e){ return textureLod(uBack, vec2(atan(b.x, -b.y) / 6.2831853 + uBackK.y, (${rad(TOP)} - atan(e * .8)) / ${rad(TOP - LOW)}), uBackK.z); }
vec3 upland(vec3 d, float s){
  vec2 b = normalize(d.xz), sb = normalize(uSun.xz); float flat1 = max(length(d.xz), .001), e = d.y / flat1, to = dot(b, sb), warm = pow(max(to * .5 + .5, 0.), 3.5);
  vec3 haze = mix(vec3(.235, .335, .475), vec3(.80, .52, .30), warm), c = mix(haze, mix(vec3(.036, .100, .280), vec3(.085, .170, .350), warm), pow(clamp(e * 1.35, 0., 1.), .52));
  if (e > .01) { vec2 w = d.xz / (d.y + .13); vec2 k = vec2(dot(w, vec2(.83, .55)), dot(w, vec2(-.55, .83))); float thin = n2(k * vec2(.55, 2.7) + uTime * .004) * .55 + n2(k * vec2(1.7, 7.) + 3.) * .30 + n2(k * vec2(4., 19.)) * .15; c = mix(c, mix(vec3(.50, .56, .66), vec3(1.35, .88, .54), warm), smoothstep(.50, .86, thin) * .62 * smoothstep(.02, .22, e));
    float heap = n2(w * .52 + vec2(4., uTime * .006)) * .5 + n2(w * 1.3) * .28 + n2(w * 3.1) * .15 + n2(w * 7.) * .07, body = smoothstep(.60, .70, heap); c = mix(c, mix(vec3(.30, .35, .45), mix(vec3(.74, .70, .69), vec3(1.4, .92, .57), warm), smoothstep(.60, .82, heap)), body * .85 * smoothstep(.05, .30, e)); }
  c += vec3(1.6, 1.02, .50) * (pow(s, 7.) * .17 + pow(s, 60.) * .55 + pow(s, 400.) * 1.5) + vec3(19., 14.5, 9.) * smoothstep(.99945, .99972, s);
  bool photo = uBackK.x > .5; vec3 soft1 = haze * mix(.72, .92, warm); if (photo && e < .72 && e > -.07) { vec4 q = range(b, e); vec3 k = q.rgb * mix(vec3(1.30, 1.16, .98), vec3(1.75, 1.32, .86), warm); c = mix(c, mix(k, soft1, .10 + .34 * warm), q.a);
    /* mist that lies in the valley and creeps along the foot of the mountains */
    float a = atan(b.x, -b.y) * 5., veil = n2(vec2(a + uTime * .012, e * 21.)) * .6 + n2(vec2(a * 2.7 + uTime * .021, e * 55. + 7.)) * .4; c = mix(c, soft1 * 1.12, smoothstep(.34, .72, veil) * smoothstep(-.06, .0, e) * smoothstep(.17, .035, e) * .72); }
  if (e > (photo ? .02 : .22)) return c; float most = photo ? 1300. : 3400.;
  /* the ground. Up to the edge of the works it is flat, so the walk begins there: where the look leaves that square, or meets the ground in it. Then up to 40 steps to three kilometres, and the place between the last two */
  vec2 o0 = uEye.xz - vec2(0., -38.), side = (vec2(49., 47.) - o0 * sign(d.xz)) / max(abs(d.xz), 1e-4); float t = max(min(side.x, side.y), 2.), floor1 = d.y < 0. ? (uEye.y + 2.5) / -d.y : 1e5, last = 0., gap = 0., was = 1.; bool hit = false; if (floor1 < t) { t = floor1; last = t; hit = true; gap = -1e-4; was = 0.; }
  else { t = max(t, min((420. - length(uEye.xz)) / flat1, d.y < 0. ? (uEye.y + 2.) / -d.y : 1e5));   // nearer than 420 m no hill reaches higher than 2 m under the floor: down to there the look is free
    for (int i = 0; i < 34; i++) { vec3 p = uEye + d * t; gap = p.y - land(p.xz); if (gap < 0.) { hit = true; break; } if (p.y > 330. && d.y > 0.) break; was = gap; last = t; t += max(1.1, max(t * .10, gap * .55)); if (t > most) break; } }
  if (!hit) return c;
  t = mix(last, t, was / (was - gap)); for (int i = 0; i < 2; i++) { vec3 p = uEye + d * t; float g = p.y - land(p.xz); t += g * .7; t = max(t, last); }
  vec2 p = uEye.xz + d.xz * t; float w = max(.8, t * .012), h = land(p); vec3 n = normalize(vec3(h - land(p + vec2(w, 0.)), w, h - land(p + vec2(0., w)))); float fine = clamp(90. / t, 0., 1.);
  float g = n2(p * .045) * .5 + n2(p * .19 + 5.) * .3 + n2(p * .83) * .2, grain = mix(.5, n2(p * 3.1) * .6 + n2(p * 9.) * .4, fine), stone = smoothstep(.90, .74, n.y + (g - .5) * .30), lit = max(dot(normalize(n + vec3((g - .5) * .5, 0., (grain - .5) * .35)), uSun), 0.);
  vec3 grass = mix(vec3(.205, .165, .078), vec3(.120, .128, .058), smoothstep(.42, .66, g)), rock = mix(vec3(.36, .315, .25), vec3(.25, .205, .155), grain), col = mix(grass, rock, max(stone, smoothstep(.62, .74, n2(p * .11 + 40.)) * .8)); col *= .82 + .36 * grain;
  float bush = smoothstep(.66, .74, n2(p * .27 + 11.)) * smoothstep(.45, .6, n2(p * .031)) * (1. - stone); col = mix(col, vec3(.040, .055, .026), bush * .85); vec3 on = vec3(2.6, 2.0, 1.32) * lit + vec3(.34, .46, .66) * (.6 + .4 * n.y);
  /* a road along the spine, down to the terrace and between its rows */
  float yard = terrace(p), road = max(smoothstep(4.2, 3.2, abs(p.y + 30. + 14. * sin(p.x * .021))) * step(p.x, -49.) * (1. - yard), smoothstep(3.4, 2.6, abs(p.x - 62. - 9. * sin(p.y * .017)))); col = mix(col, vec3(.40, .36, .30), road * .8); col = mix(col, vec3(.33, .28, .205) * (.8 + .4 * grain), yard * .9);
  vec3 o = col * on;
  /* the mirrors: tilted sheets on posts, seen from the wall as bright dashes with their shadow beside them; the nearest rows are real (dress-ridge.js) */
  if (yard > .5) { vec2 k = p / vec2(13., 9.), id = floor(k + vec2(0., mod(floor(k.x), 2.) * .5)), f = fract(k + vec2(0., mod(floor(k.x), 2.) * .5)) - .5; float some = h1(id + 3.), dead = step(some, .12), edge = .02 + t * .00016; vec2 a = abs(f - vec2(.14, -.06)), m = abs(f + vec2(.03, .0)); float shade = smoothstep(.0, -edge * 2., max(a.x - .25, a.y - .36)), sheet = smoothstep(edge, -edge, max(m.x - .17, m.y - .37));
    o *= mix(1., .32, shade); vec3 glass = mix(vec3(.16, .30, .56), vec3(.62, .74, .90), .25 + .75 * n2(id * .31 + f * .8)); glass += vec3(9., 7.2, 4.8) * step(.90, some) * (.55 + .45 * sin(uTime * .35 + some * 300.)) * smoothstep(.12, .0, length(f - vec2(-.05, some - .95) * .8)); o = mix(o, mix(glass, vec3(.11, .10, .09), dead), sheet); }
  float far1 = 1. - exp(-t * .00085 - max(t - 700., 0.) * .0004); if (photo) return mix(mix(o, soft1, .10 + .30 * warm + .25 * smoothstep(100., 1300., t)), c, smoothstep(620., 1250., t)); return mix(o, soft1, clamp(far1, 0., .93)); }
`;
