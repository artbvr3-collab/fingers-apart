/* The fire of every gun and the smoke of the big ones: a few flat pictures that face the camera, soft where they meet the scene, drawn over the
   finished picture before the glow. All sizes and times are measured in ARC Raiders: notes/anvil.md. Picture only: the smoke hides nobody
   from anybody, and it never gets thicker than the measured one. Reads the game, never changes it. */
import { HEAD, DEPTH } from './glsl.js';
import { cast } from './core/world.js';
import { smooth } from './core/util.js';

export const POWDER = {
  fire: .048, wide: .52, ahead: .26,             // seconds the ball of fire stands, half its width with the halo, metres; how far before the muzzle its middle is
  small: { size: .46, aimed: .24, light: 2.3, reach: 8, foe: .50, fades: .5 },   // the fire of a fast gun: its size against the big one, and when aiming, so that a burst does not hide the target; how much light it throws around and how many metres far, its size at an enemy's or the other player's gun; the share of its time in which it goes out, before that it stands at full strength
  veil: [.30, .16, 1.35],                        // the thin grey that the first moment throws over everything: seconds, how thick, metres
  cloud: { life: 3.9, thick: .72, from: .30, to: .66, grow: .55, rise: .15, start: .9 },   // the cloud that stays: seconds, share it hides at its thickest, half its width at first and later, seconds of growing, metres a second upwards, seconds until it is at its thickest
  dust: { life: 1.0, thick: .42, from: .10, to: .38 },   // where the bullet struck
  most: 3,                                       // clouds at the same time; an older one goes
};
const GAIN = 3.2, MANY = 12, SIZE = 128, FIRE = 1, SMOKE = 0, DUST = 2;
const VERT = `${HEAD}
uniform mat4 uVP; uniform vec3 uX, uY; uniform vec4 uS[${MANY}], uK[${MANY}]; uniform sampler3D uG0, uG1, uG2; uniform vec4 uGrid[2]; uniform vec3 uTP, uTD, uTC; uniform bool uIn;   // uT: the flashlight
out vec2 q; out float w; flat out vec4 k; flat out vec3 E;
void main(){ vec2 c = vec2[6](vec2(-1), vec2(1, -1), vec2(1), vec2(-1), vec2(1), vec2(-1, 1))[gl_VertexID]; vec4 s = uS[gl_InstanceID]; k = uK[gl_InstanceID]; q = c;
  E = vec3(.80, .86, .92); if (uIn) { vec3 N = vec3(textureSize(uG0, 0)), g = ((s.xyz - uGrid[0].xyz) / uGrid[1].xyz * (N - 1.) + .5) / N; E = max(vec3(textureLod(uG0, g, 0.).r, textureLod(uG1, g, 0.).r, textureLod(uG2, g, 0.).r) * ${GAIN}, vec3(.22, .23, .26)); vec3 b = s.xyz - uTP; E += uTC * .05 * smoothstep(.80, .97, dot(normalize(b + 1e-4), uTD)); }
  gl_Position = uVP * vec4(s.xyz + (uX * c.x + uY * c.y) * s.w, 1); w = gl_Position.w; }`;
/* k: how thick, what it is, a number of its own, its age in seconds */
const FRAG = `${HEAD}
in vec2 q; in float w; flat in vec4 k; flat in vec3 E; out vec4 o; ${DEPTH} uniform sampler2D uN; uniform vec2 uPix;
void main(){
  float r = length(q); if (r > 1.) discard; float z = far(gl_FragCoord.xy * uPix), soft = clamp((z - w) / .30, 0., 1.) * smoothstep(.35, .9, w); if (soft <= 0.) discard;
  if (k.y == 1.) {   // white in the middle, torn yellow and orange tongues around it, and a halo
    vec2 d = q / max(r, 1e-3); float n = texture(uN, d * .16 + k.z).r * .6 + texture(uN, d * .42 + k.z * 1.7).g * .4, e = r / mix(.40, .92, n), core = smoothstep(1., .45, e), rim = smoothstep(1.25, .75, e), halo = pow(max(0., 1. - r), 2.2);
    o = vec4((vec3(9., 7.6, 4.6) * core + vec3(3.4, 1.55, .28) * rim + vec3(.95, .55, .16) * halo) * k.x, max(core, rim * .75) * k.x) * soft; return; }
  float t = k.w; vec2 p = q * .23 + k.z; vec4 a = texture(uN, p + vec2(.010, -.030) * t), b = texture(uN, p * 2.3 + (a.rg - .5) * .22 + vec2(-.020, -.050) * t);
  float n = a.b * .62 + b.a * .38, body = 1. - length(q + (a.rg - .5) * .75), d = smoothstep(.0, .85, body + (n - .5) * .9), lit = .72 + .75 * (n - texture(uN, p + vec2(.02, .045) + vec2(.010, -.030) * t).b * .62 - b.r * .38 + .12) + .16 * q.y;
  vec3 tone = k.y == 2. ? vec3(.92, .90, .88) : vec3(.93, .93, 1.02); float c = d * k.x * soft * smoothstep(1., .72, r); o = vec4(E * tone * lit * c, c);
}`;

/* one tile of soft noise, four different ones */
function noise() {
  const out = new Uint8Array(SIZE * SIZE * 4), fade = t => t * t * (3 - 2 * t);
  for (let c = 0; c < 4; c++) { let seed = 7 + c * 131; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sum = new Float32Array(SIZE * SIZE);
    for (const [cells, weight] of [[4, .5], [8, .27], [16, .15], [32, .08]]) { const v = Array.from({ length: cells * cells }, rand), at = (x, y) => v[(y % cells) * cells + x % cells], s = cells / SIZE; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const i = Math.floor(x * s), j = Math.floor(y * s), a = fade(x * s - i), b = fade(y * s - j); sum[y * SIZE + x] += weight * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b); } }
    let lo = 1, hi = 0; for (const x of sum) { lo = Math.min(lo, x); hi = Math.max(hi, x); } sum.forEach((x, i) => { out[i * 4 + c] = (x - lo) / (hi - lo) * 255; }); }
  return out;
}
const along = (a, d, k, up = 0) => [a[0] + d[0] * k, a[1] + d[1] * k + up, a[2] + d[2] * k];

export class Powder {
  constructor(r) { this.r = r; this.reset(); }
  /* the first pictures of a run draw one that nobody can see: a program that is used for the first time stops the game for a moment */
  reset() { this.shots = []; this.warm = 3; this.list = []; }
  /* a shot of the player: from the muzzle `at` along `dir`, into `to` */
  shot(at, dir, to) { const room = cast(...at, ...dir, 1.2); this.shots.push({ t: 0, at, dir, room, seed: Math.random() * 9, to: [to.x, to.y, to.z] }); this.shots = this.shots.slice(-POWDER.most); }
  /* what is to be drawn now. fires: [{ from, dir, size, seed, k }], where a muzzle was when the bullet left, against the size of the big one, k: how much of it is left; bright: how bright all of them are */
  step(dt, fires, bright = 1) {
    const P = POWDER, C = P.cloud, D = P.dust, list = []; this.shots = this.shots.filter(s => {
      const { t } = s; s.t += dt; if (t > C.life) return false;
      /* what is farthest first: they lie over each other */
      if (t < D.life) list.push([along(s.to, s.dir, -.12, t * .12), D.from + (D.to - D.from) * (1 - Math.exp(-t / .16)), D.thick * smooth(0, .03, t) * (1 - smooth(.35, D.life, t)), DUST, s.seed + 3, t]);
      const thick = C.thick * smooth(.03, C.start, t) * (1 - smooth(C.life * .6, C.life, t)); if (thick > .004) list.push([along(s.at, s.dir, Math.max(.05, Math.min(.55, s.room - .15)), .06 + C.rise * t), C.from + (C.to - C.from) * (1 - Math.exp(-t / C.grow)), thick, SMOKE, s.seed, t]);
      if (t < P.veil[0]) list.push([along(s.at, s.dir, Math.min(.3, s.room - .1), .35), P.veil[2], P.veil[1] * smooth(0, .05, t) * (1 - smooth(.06, P.veil[0], t)), SMOKE, s.seed + 5, t]); return true; });
    for (const q of fires) list.push([along(q.from, q.dir, P.ahead * Math.min(1, q.size / .9)), P.wide * q.size, bright * (q.k ?? 1), FIRE, q.seed, 0]); if (this.warm > 0 && !list.length) { this.warm--; list.push([[0, 0, 0], .01, .001, SMOKE, 0, 0]); } this.list = list.slice(-MANY); return this.list.length ? this : null;
  }
  /* gl.js calls this over the finished picture. deep, lights: what a program needs about the depth and the light */
  draw({ to, VP, f, deep, lights, inside }) {
    const { r, list } = this, { gl } = r; this.prog ??= r.program(VERT, FRAG); if (!this.tex) { this.tex = gl.createTexture(); r.bind(7, gl.TEXTURE_2D, this.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SIZE, SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    const { p, u } = this.prog, l = Math.hypot(f[0], f[2]) || 1, x = [-f[2] / l, 0, f[0] / l], y = [x[1] * f[2] - x[2] * f[1], x[2] * f[0] - x[0] * f[2], x[0] * f[1] - x[1] * f[0]];
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb); gl.viewport(0, 0, to.w, to.h); gl.useProgram(p); lights(u); deep(u); r.bind(7, gl.TEXTURE_2D, this.tex, u.uN); gl.uniform1i(u.uIn, +inside); gl.uniform2fv(u.uPix, [1 / to.w, 1 / to.h]); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uX, x); gl.uniform3fv(u.uY, y);
    gl.uniform4fv(u.uS, list.flatMap(([at, size]) => [...at, size])); gl.uniform4fv(u.uK, list.flatMap(([, , thick, kind, seed, t]) => [thick, kind, seed, t])); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(r.empty); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, list.length); gl.disable(gl.BLEND);
  }
}
