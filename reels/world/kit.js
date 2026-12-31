// The comic 3D world of our "andar se" Reels: painted textures, toon light and ink lines. Everything is a plain function of time.
import * as THREE from 'three';
export { THREE };
export const INK = '#23283a';
let seed = 7; export const reseed = n => { seed = n; }; export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
export const ease = (t, from, len) => { const k = clamp((t - from) / len); return k * k * (3 - 2 * k); };
export const back = (t, from, len, over = 1.7) => { const k = clamp((t - from) / len) - 1; return 1 + (over + 1) * k ** 3 + over * k ** 2; };
export const spring = (t, from, size = 1, speed = 16, calm = 5) => (t < from ? 0 : size * Math.exp(-(t - from) * calm) * Math.sin((t - from) * speed));

const steps = (() => { const d = new Uint8Array([105, 105, 175, 255, 255]), t = new THREE.DataTexture(d, d.length, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
let rich = null; /** Set by cinema() in parts/cinema.js: from then on toon() makes real (PBR) materials, with bumps, roughness and reflections */
export const richly = make => { rich = make; };
export const toon = (o = {}) => { const { kind, ...q } = typeof o === 'string' ? { color: o } : o; return rich ? rich(q, kind) : new THREE.MeshToonMaterial({ gradientMap: steps, ...q }); };

/** A painted texture. paint(c, w, h) draws it. */
export function painted(w, h, paint, repeat) {
  const e = document.createElement('canvas'); e.width = w; e.height = h; paint(e.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
/** Loose brush strokes over a flat colour, so no surface is ever plain. */
export function strokes(c, w, h, [hue, s, l], { n = 300, size = 60, vary = 6, a = 0.25, flat = 0.35 } = {}) {
  for (let i = 0; i < n; i++) { c.save(); c.translate(rnd() * w, rnd() * h); c.rotate((rnd() - 0.5) * 0.7); c.fillStyle = hsl(hue + (rnd() - 0.5) * vary * 2, s, l + (rnd() - 0.5) * vary * 2, a); c.beginPath(); c.ellipse(0, 0, size * (0.4 + rnd()), size * flat * (0.4 + rnd()), 0, 0, 7); c.fill(); c.restore(); }
}
export function line(c, pts, width = 3, colour = INK, a = 1) { c.globalAlpha = a; c.strokeStyle = colour; c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); c.globalAlpha = 1; }
export const wood = (planks = 4, tone = [29, 48, 52], upright = false) => painted(1024, 1024, (c, w, h) => {
  if (upright) { c.translate(w, 0); c.rotate(Math.PI / 2); }
  const p = h / planks; for (let i = 0; i < planks; i++) {
    const l = tone[2] + (rnd() - 0.5) * 9; c.fillStyle = hsl(tone[0] + (rnd() - 0.5) * 5, tone[1], l); c.fillRect(0, i * p, w, p); c.save(); c.beginPath(); c.rect(0, i * p, w, p); c.clip();
    for (let k = 0; k < 22; k++) { const y = i * p + rnd() * p, bend = (rnd() - 0.5) * 24, from = rnd() * w * 0.6, len = w * (0.2 + rnd() * 0.6); line(c, Array.from({ length: 12 }, (_, q) => [from + (len * q) / 11, y + Math.sin(q / 3 + k) * 4 + (bend * q) / 11]), 1.5 + rnd() * 3, hsl(tone[0] - 5, tone[1], l - 14), 0.5); }
    if (rnd() > 0.35) { const x = 150 + rnd() * 700, y = i * p + p / 2; for (let r = 5; r < 30; r += 8) { c.beginPath(); c.ellipse(x, y, r * 1.7, r, 0.1, 0, 7); c.lineWidth = 3; c.strokeStyle = hsl(tone[0] - 6, tone[1], l - 20, 0.7); c.stroke(); } }
    c.fillStyle = hsl(tone[0] + 8, tone[1], l + 13, 0.5); c.fillRect(0, i * p + 7, w, 8); c.restore();
    line(c, [[0, i * p + 1], [w, i * p + (rnd() - 0.5) * 5]], 7); for (const x of [34, w - 34]) for (const y of [0.27, 0.73]) { c.fillStyle = '#8f98ab'; c.beginPath(); c.arc(x, (i + y) * p, 11, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); }
  }
});

export const box = (w, h, d, m, at = [0, 0, 0]) => { const x = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); x.position.set(...at); x.castShadow = x.receiveShadow = true; return x; };
export const solid = (g, m, at = [0, 0, 0]) => { const x = new THREE.Mesh(g, m); x.position.set(...at); x.castShadow = x.receiveShadow = true; return x; };
export const tube = (pts, r, m, n = 24) => solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 10), m);

/** Draws the scene with ink lines round every shape, at twice the size, then brings it down to the canvas. */
export function inker(canvas, W, H, scale = 2) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const w = W * scale, h = H * scale, colour = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }), shape = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) }), inked = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter });
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), stage = new THREE.Scene(); stage.add(quad);
  const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const ink = new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { C: { value: colour.texture }, N: { value: shape.texture }, D: { value: shape.depthTexture }, px: { value: new THREE.Vector2(1 / w, 1 / h) }, near: { value: 0.1 }, far: { value: 60 }, time: { value: 0 }, haze: { value: new THREE.Vector3(0.8, 0.87, 0.9) }, B1: { value: null }, B2: { value: null }, rich: { value: 0 }, view: { value: new THREE.Vector2(1, 1) }, look: { value: new THREE.Vector4(1, 0.5, 0.8, 1) }, tone: { value: new THREE.Vector3(1.05, 1.08, 1) }, cool: { value: new THREE.Vector3() }, warm: { value: new THREE.Vector3() } }, fragmentShader: `
    varying vec2 u; uniform sampler2D C, N, D, B1, B2; uniform vec2 px, view; uniform vec3 haze, tone, cool, warm; uniform vec4 look; uniform float near, far, time, rich;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    float z(vec2 p){ float d = texture2D(D, p).x * 2. - 1.; return 2. * near * far / (far + near - d * (far - near)); }
    vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1./2.4)) - .055, step(.0031308, c)); }
    // dark corners: how much stands close around this point (ambient occlusion)
    float corners(vec2 p, vec3 n){ float d = z(p), R = .32, sum = 0.; vec3 at = vec3((p * 2. - 1.) * view * d, -d) + n * (.012 + d * .002); float turn = hash(gl_FragCoord.xy) * 6.283;
      for (int i = 0; i < 16; i++) { float k = (float(i) + .5) / 16., a = turn + float(i) * 2.4, up = 1. - 2. * k; vec3 s = vec3(cos(a) * sqrt(1. - up * up), sin(a) * sqrt(1. - up * up), up); if (dot(s, n) < 0.) s = -s; vec3 q = at + s * R * (.15 + .85 * fract(k * 7.3)); vec2 w = q.xy / (-q.z * view) * .5 + .5; float gap = -q.z - z(w); sum += step(.015, gap) * smoothstep(R * 2., R * .5, gap); }
      return sum / 16.; }
    void main(){
      vec2 p = u + (vec2(noise(u * 95.), noise(u * 95. + 40.)) - .5) * px * 3.;      // a hand never draws a perfectly straight line
      float d = z(p), wide = mix(3.4, 1.5, clamp((d - 2.) / 14., 0., 1.)) * (.75 + .5 * noise(u * 60. + 9.)); vec2 o = px * wide;
      float a = z(p + vec2(o.x, 0)), b = z(p - vec2(o.x, 0)), c = z(p + vec2(0, o.y)), e = z(p - vec2(0, o.y));
      float bend = abs(a + b - 2. * d) + abs(c + e - 2. * d), edge = smoothstep(.012, .035, bend / d);
      vec3 n = texture2D(N, p).xyz, n1 = texture2D(N, p + vec2(o.x, 0)).xyz, n2 = texture2D(N, p - vec2(o.x, 0)).xyz, n3 = texture2D(N, p + vec2(0, o.y)).xyz, n4 = texture2D(N, p - vec2(0, o.y)).xyz;
      edge = max(edge, .9 * smoothstep(.35, .7, length(n1 - n2) + length(n3 - n4)));
      vec3 raw = texture2D(C, u).rgb;
      if (rich > .5) { vec3 nn = normalize(texture2D(N, u).xyz * 2. - 1.); if (z(u) < far * .6) raw *= mix(vec3(1.), vec3(.30, .32, .42), look.z * corners(u, nn)); raw = raw * look.x + (texture2D(B1, u).rgb * .55 + texture2D(B2, u).rgb * .8) * look.y; float m = max(raw.r, max(raw.g, raw.b)), s = m > .72 ? .72 + .28 * (1. - exp(-(m - .72) / .6)) : m; raw = mix(raw * s / max(m, 1e-4), vec3(s), .75 * smoothstep(1.2, 5., m)); }
      vec3 col = srgb(raw); float far_ = clamp((d - 9.) / 26., 0., 1.);
      col = mix(col, haze, far_ * .42); edge *= 1. - far_ * .75;
      float grain = noise(u * vec2(540., 960.)) * .5 + noise(u * vec2(150., 260.)) * .5; col *= .955 + .09 * grain;
      if (rich > .5) { float l = dot(col, vec3(.299, .587, .114)); col += cool * (1. - smoothstep(0., .55, l)) + warm * smoothstep(.45, 1., l); col = mix(vec3(l), col, tone.y); col = clamp((col - .5) * tone.x + .5, 0., 1.); edge *= look.w; }
      col = mix(col, vec3(.137, .157, .227), edge);
      float v = length((u - .5) * vec2(.85, 1.)); col *= 1. - .38 * smoothstep(.36, .78, v);
      gl_FragColor = vec4(col, 1.);
    }` });
  const copy = new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { C: { value: inked.texture } }, fragmentShader: 'varying vec2 u; uniform sampler2D C; void main(){ gl_FragColor = vec4(texture2D(C, u).rgb, 1.); }' });
  // Glow: what is brighter than white is taken out, blurred in two sizes and added again
  const small = s => new THREE.WebGLRenderTarget(Math.round(W / s), Math.round(H / s), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), glow = [[small(2), small(2)], [small(8), small(8)]];
  const bright = new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { C: { value: null } }, fragmentShader: 'varying vec2 u; uniform sampler2D C; void main(){ vec3 c = min(texture2D(C, u).rgb, vec3(6.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.6, 2.6, l), 1.); }' }), blur = new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { C: { value: null }, d: { value: new THREE.Vector2() } }, fragmentShader: 'varying vec2 u; uniform sampler2D C; uniform vec2 d; void main(){ vec3 s = vec3(0.); float k = 0.; for (int i = -10; i <= 10; i++) { float g = exp(-float(i * i) / 36.); s += texture2D(C, u + d * float(i)).rgb * g; k += g; } gl_FragColor = vec4(s / k, 1.); }' });
  const pass = (m, from, to, d) => { m.uniforms.C.value = from; if (d) m.uniforms.d.value.set(...d); quad.material = m; r.setRenderTarget(to); r.render(stage, flat); };
  const normals = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  return (scene, camera, t) => {
    ink.uniforms.near.value = camera.near; ink.uniforms.far.value = camera.far; ink.uniforms.time.value = t; if (scene.userData.haze) ink.uniforms.haze.value.set(...scene.userData.haze);
    const film = scene.userData.cinema; ink.uniforms.rich.value = film ? 1 : 0;
    if (film?.env && !scene.environment) { const g = new THREE.PMREMGenerator(r); scene.environment = g.fromScene(film.env, 0.03).texture; scene.environmentIntensity = film.reflect; g.dispose(); }
    r.setRenderTarget(colour); r.render(scene, camera);
    if (film) { const high = Math.tan((camera.fov * Math.PI) / 360); ink.uniforms.view.value.set(high * camera.aspect, high); ink.uniforms.look.value.set(film.exposure, film.bloom, film.corners, film.ink); ink.uniforms.tone.value.set(film.contrast, film.saturation, 1); ink.uniforms.cool.value.set(...film.shadows); ink.uniforms.warm.value.set(...film.highlights); let from = colour.texture; pass(bright, from, glow[0][0]); glow.forEach(([a, b], i) => { if (i) pass(blur, glow[0][0].texture, a, [0, 0]); const s = [1 / a.width, 1 / a.height]; pass(blur, a.texture, b, [s[0], 0]); pass(blur, b.texture, a, [0, s[1]]); ink.uniforms[`B${i + 1}`].value = a.texture; }); }
    const bg = scene.background, hidden = []; scene.background = null; scene.traverse(x => { if (x.userData.noInk && x.visible) { x.visible = false; hidden.push(x); } }); scene.overrideMaterial = normals; r.setRenderTarget(shape); r.setClearColor(0x8080ff, 1); r.clear(); r.render(scene, camera); scene.overrideMaterial = null; scene.background = bg; for (const x of hidden) x.visible = true;
    quad.material = ink; r.setRenderTarget(inked); r.render(stage, flat); quad.material = copy; r.setRenderTarget(null); r.render(stage, flat);
  };
}
