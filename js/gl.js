/* Plain WebGL2 renderer: a static mesh, solids placed by a matrix, capsules between two points,
   see-through rings, one sun with a shadow map, a sky. It knows nothing about the game. */
const LIGHT = `
const vec3 SUN = normalize(vec3(.46, .74, .38));
vec3 skyc(vec3 d){ float h = max(d.y, 0.); vec3 c = mix(vec3(.78,.98,1.06), vec3(.16,.46,.78), pow(h, .5)); float s = max(dot(d, SUN), 0.); return c + vec3(1., .85, .6) * (pow(s, 6.) * .12 + pow(s, 90.) * .35); }
vec3 film(vec3 c){ c *= .74; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }`;
const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aM;
uniform mat4 uVP, uM; uniform vec3 uA, uB, uSize; uniform vec2 uR; uniform int uKind;
out vec3 vP, vN, vC; flat out float vM;
void main(){
  vec3 p = aP, n = aN;
  if (uKind == 1) { p = (uM * vec4(aP, 1)).xyz; n = mat3(uM) * (aN / (uSize * uSize)); }
  if (uKind == 2) {
    vec3 y = uB - uA; float L = length(y); y = L > 1e-5 ? y / L : vec3(0, 1, 0); vec3 x = normalize(cross(y, abs(y.y) > .9 ? vec3(1, 0, 0) : vec3(0, 1, 0))), z = cross(x, y);
    n = x * aN.x + y * aN.y + z * aN.z; p = aM > .5 ? uB + n * uR.y : uA + n * uR.x;
  }
  vP = p; vN = n; vC = aC; vM = uKind == 2 ? 0. : aM; gl_Position = uVP * vec4(p, 1);
}`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP, vN, vC; flat in float vM; out vec4 o;
uniform vec3 uEye, uTint; uniform vec4 uGlow; uniform mat4 uSM; uniform sampler2DShadow uSh; uniform sampler2D uText; uniform float uAlpha;
${LIGHT}
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float line(float x, float every, float w){ float d = abs(fract(x / every + .5) - .5) * every, a = fwidth(x) * .75 + 1e-5; return (1. - smoothstep(w - a, w + a, d)) * min(1., w / a); }
float band(float x, float at, float w){ float a = fwidth(x) + 1e-5; return 1. - smoothstep(w - a, w + a, abs(x - at)); }
float sun(vec3 n){ vec3 q = (uSM * vec4(vP + n * .035, 1)).xyz * .5 + .5; if (any(lessThan(q, vec3(0))) || any(greaterThan(q, vec3(1)))) return 1.; float s = 0., r = 1.1 / float(textureSize(uSh, 0).x); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture(uSh, vec3(q.xy + vec2(x, y) * r, q.z - .0007)); return s / 9.; }
void main(){
  int m = int(vM + .5); vec3 n = normalize(vN), c = vC * uTint, v = normalize(uEye - vP), an = abs(n); float gloss = .15;
  if (m == 1 || m == 3 || m == 4) {                        // glazed tiles, 4: a floor without lanes
    if (m == 3) c = vec3(.653, .820, .790);
    vec2 u = an.y > .6 ? vP.xz : an.x > an.z ? vP.zy : vP.xy; float id = h1(floor(u * 4. + .001)), far = smoothstep(38., 8., length(uEye - vP));
    c *= 1. + (id - .5) * .13 * far; c = mix(c, vec3(.52, .70, .71), max(line(u.x, .25, .006), line(u.y, .25, .006)) * .75 * far); c = mix(c, vec3(.40, .60, .63), max(line(u.x, 2.5, .016), line(u.y, 2.5, .016)) * .7); gloss = .5;
    if (m == 3) { float t = texture(uText, vC.xy).r; c = mix(c, vec3(.012, .05, .12), t); }
    if (m == 1 && an.y > .6 && vC.r > .5) {                          // swimming lanes on the floor
      float lane = line(vP.x + 1.25, 2.5, .13) * step(abs(vP.x), 11.6) * (1. - step(22., abs(vP.z))); float t = band(abs(vP.z), 22., .13) * step(abs(fract((vP.x + 1.25) / 2.5 + .5) - .5) * 2.5, .5) * step(abs(vP.x), 12.);
      c = mix(c, vec3(.018, .085, .20), max(lane, t) * .93);
    }
  }
  float l = max(dot(n, SUN), 0.) * sun(n), up = n.y * .5 + .5;
  vec3 lit = c * (vec3(1.75, 1.55, 1.22) * l + mix(vec3(.26, .40, .42), vec3(.36, .54, .70), up) * .8);
  float f = pow(1. - max(dot(n, v), 0.), 4.); lit += skyc(reflect(-v, n)) * (f * .5 + .03) * gloss; lit += vec3(1.4, 1.2, .9) * pow(max(dot(n, normalize(SUN + v)), 0.), 60.) * gloss * l;
  lit = mix(lit, uGlow.rgb, uGlow.a); if (m == 2) lit = c;
  float d = length(uEye - vP); lit = mix(lit, skyc(normalize(vP - uEye) * vec3(1, .2, 1)), (1. - exp(-max(d - 24., 0.) * .0045)) * (1. - uGlow.a * .6));
  o = vec4(film(lit), uAlpha);
}`;
const SHADOW = `#version 300 es
precision mediump float; void main(){}`;
const SKYV = `#version 300 es
out vec2 uv; void main(){ uv = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(uv, 1, 1); }`;
const SKYF = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform mat4 uInv; uniform vec3 uEye; ${LIGHT}
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
void main(){ vec4 a = uInv * vec4(uv, 1, 1); vec3 d = normalize(a.xyz / a.w - uEye), c = skyc(d); if (d.y > .02) { vec2 p = d.xz / (d.y + .16) * vec2(1.1, 2.6); float n = n2(p) * .55 + n2(p * 2.3 + 4.) * .3 + n2(p * 5.1) * .15; c = mix(c, vec3(1.35, 1.36, 1.36), smoothstep(.52, .85, n) * smoothstep(.02, .2, d.y) * .7); } o = vec4(film(c), 1); }`;

export const STRIDE = 10;
const id4 = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export function mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
function invert(m) { const o = new Float64Array(16), a = Array.from({ length: 4 }, (_, r) => [m[r], m[4 + r], m[8 + r], m[12 + r], +(r === 0), +(r === 1), +(r === 2), +(r === 3)]); for (let i = 0; i < 4; i++) { let p = i; for (let r = i; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; for (let c = 0; c < 8; c++) a[i][c] /= d; for (let r = 0; r < 4; r++) if (r !== i) { const f = a[r][i]; for (let c = 0; c < 8; c++) a[r][c] -= f * a[i][c]; } } for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][4 + c]; return new Float32Array(o); }
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(k => k / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function lookAlong(e, f, up = [0, 1, 0]) { const z = norm(f.map(k => -k)), x = norm(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); }
export function perspective(fovY, aspect, n, f) { const t = 1 / Math.tan(fovY / 2); return new Float32Array([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); }
const SUN = norm([.46, .74, .38]), MAP = 2048, HALF = 21;

export class Renderer {
  constructor(canvas, text) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', desynchronized: false }); if (!gl) throw new Error('no webgl2');
    this.canvas = canvas; this.main = this.program(VERT, FRAG); this.dark = this.program(VERT, SHADOW); this.sky = this.program(SKYV, SKYF); this.empty = gl.createVertexArray();
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAP, MAP); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.text = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.text); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, text); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.I = id4();
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); } return { p, u };
  }
  mesh(data, live = false) {
    const gl = this.gl, vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), live ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    [[3, 0], [3, 3], [3, 6], [1, 9]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, at * 4); }); gl.bindVertexArray(null); return { vao, buf, n: data.length / STRIDE };
  }
  update(mesh, data) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); mesh.n = data.length / STRIDE; }
  size(w, h) { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }

  /* items: {mesh, m, size} solid | {mesh, a, b, r} capsule | {mesh} static; plus tint, glow [r,g,b,k], alpha, noShadow */
  frame({ eye, f, up, fovY, focus, items }) {
    const gl = this.gl, { width, height } = this.canvas, VP = mul(perspective(fovY, width / height, .06, 260), lookAlong(eye, f, up));
    /* the shadow map follows the player in whole texels, or the edges would crawl */
    const L = lookAlong([0, 0, 0], SUN.map(k => -k)), tx = 2 * HALF / MAP, c = [0, 1, 2].map(r => L[r] * focus[0] + L[4 + r] * focus[1] + L[8 + r] * focus[2]); const lx = Math.round(c[0] / tx) * tx, ly = Math.round(c[1] / tx) * tx;
    const O = new Float32Array([1 / HALF, 0, 0, 0, 0, 1 / HALF, 0, 0, 0, 0, -1 / 40, 0, -lx / HALF, -ly / HALF, c[2] / 40, 1]), SM = mul(O, L);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, MAP, MAP); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    this.draw(this.dark, SM, items.filter(i => !i.noShadow && (i.alpha ?? 1) === 1), false); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, width, height); gl.clear(gl.DEPTH_BUFFER_BIT);
    const { p, u } = this.main; gl.useProgram(p); gl.uniform3fv(u.uEye, eye); gl.uniformMatrix4fv(u.uSM, false, SM); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.text); gl.uniform1i(u.uText, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(u.uSh, 0);
    this.draw(this.main, VP, items.filter(i => (i.alpha ?? 1) === 1), true);
    gl.useProgram(this.sky.p); gl.uniformMatrix4fv(this.sky.u.uInv, false, invert(VP)); gl.uniform3fv(this.sky.u.uEye, eye); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const thin = items.filter(i => (i.alpha ?? 1) < 1); if (thin.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); this.draw(this.main, VP, thin, true); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null);
  }
  draw({ p, u }, VP, items, colour) {
    const gl = this.gl; gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, VP);
    for (const i of items) {
      gl.uniform1i(u.uKind, i.m ? 1 : i.a ? 2 : 0);
      if (i.m) { gl.uniformMatrix4fv(u.uM, false, i.m); if (u.uSize) gl.uniform3fv(u.uSize, i.size || [1, 1, 1]); } else if (i.a) { gl.uniform3fv(u.uA, i.a); gl.uniform3fv(u.uB, i.b); gl.uniform2f(u.uR, i.r[0], i.r[1]); }
      if (colour) { gl.uniform3fv(u.uTint, i.tint || [1, 1, 1]); gl.uniform4fv(u.uGlow, i.glow || [0, 0, 0, 0]); gl.uniform1f(u.uAlpha, i.alpha ?? 1); }
      gl.bindVertexArray(i.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, i.mesh.n);
    }
  }
}
