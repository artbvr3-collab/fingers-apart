/* The sky over a place in the snow at night, in place of the one with stars and mountains in glsl-site.js (which has n2, h1 and ridge): low cloud, lit from below by a town far away. */
export const OVERCAST = `
float puffs(vec2 p){ float v = 0., a = .5; mat2 R = mat2(.8, .6, -.6, .8); for (int i = 0; i < 5; i++) { v += a * n2(p); p = R * p * 2.07 + 3.1; a *= .5; } return v; }
vec3 overcast(vec3 d, float s){
  vec2 b = normalize(d.xz); float e = d.y / max(length(d.xz), .001), up = max(d.y, 0.); vec2 w = d.xz / (up + .16) * .8 + uTime * vec2(.006, .003), q = vec2(puffs(w * .7 + 4.), puffs(w * .7 - 9.)); float n = puffs(w * 1.1 + q * 1.5), thick = smoothstep(.34, .64, n);
  float town = pow(max(dot(b, vec2(.77, -.64)) * .5 + .5, 0.), 5.), low = exp(-max(e, 0.) * 3.2);
  vec3 c = mix(vec3(.0052, .0061, .0078), vec3(.0330, .0335, .0350), thick); c += vec3(.060, .040, .024) * low * (.22 + town) * (.55 + .7 * thick) + vec3(.040, .042, .046) * pow(s, 9.) * (.35 + thick);
  vec3 mist = vec3(.021, .0205, .0215) + vec3(.050, .033, .019) * town; c = mix(mist, c, smoothstep(-.02, .42, e));
  float hill = -.01 + .15 * ridge(b, 1.9, 3.), front = -.03 + .10 * ridge(b, 3.1, 21.); if (e < hill) c = mix(vec3(.0060, .0066, .0078), mist, .55 + .4 * smoothstep(hill, -.02, e)); if (e < front) c = mix(vec3(.0045, .0050, .0058), mist, .30 + .55 * smoothstep(front, -.03, e));
  { vec2 k = vec2(atan(b.x, -b.y) * 210., e * 260.), i = floor(k); float on = step(.955, h1(i)) * step(-.012, e) * step(e, .020) * smoothstep(.25, .8, town); c += vec3(.95, .55, .24) * on * smoothstep(.34, .08, length(fract(k) - .5)) * .8; }
  c += vec3(1.5, 1.1, .6) * smoothstep(.0021, .0009, length(vec2(b.x * .866 - b.y * -.5, e - .052)) + step(0., b.y) * 9.);   // one small light by itself, high on a hill
  return c; }
`;
