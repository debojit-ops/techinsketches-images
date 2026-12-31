// Our presenter in 3D: the same light bulb, blue hoodie and white gloves as in the drawn Reels.
import { INK, THREE, line, painted, solid, strokes, toon, tube } from './kit.js';
const V = (...a) => new THREE.Vector3(...a);
const outlineGlow = pts => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p.x * 1.002, p.y)), 56); return g; };
export function makeBulb() {
  const g = new THREE.Group(), head = new THREE.Group(), glass = toon({ color: '#f2b32e', emissive: '#ff9d00', emissiveIntensity: 0.28 }), blue = toon({ color: '#2a62cc', kind: 'cloth' }), deep = toon({ color: '#1c479c', kind: 'cloth' }), white = toon({ color: '#f3efe4', emissive: '#fffefa', emissiveIntensity: 0.12 }), eyeWhite = new THREE.MeshBasicMaterial({ color: '#fffdf4' }), ink = new THREE.MeshBasicMaterial({ color: INK });
  // body: a soft hoodie, with hood, strings and pocket
  const cloth = painted(2048, 1024, (c, w, h) => { c.fillStyle = '#2a62cc'; c.fillRect(0, 0, w, h); strokes(c, w, h, [219, 66, 48], { n: 420, size: 80, vary: 4, a: 0.2 }); c.font = "800 170px 'Shantell Sans Variable'"; c.textAlign = 'center'; c.fillStyle = '#fffefa'; c.save(); c.translate(w / 2, h * 0.55); c.scale(0.92, 1); c.fillText('</>', 0, 0); c.restore(); line(c, [[w / 2 - 190, h * 0.64], [w / 2 - 150, h * 0.78], [w / 2 + 150, h * 0.78], [w / 2 + 190, h * 0.64]], 9, '#173a80'); });
  const torso = solid(new THREE.LatheGeometry([[0, 0], [0.25, 0.0], [0.275, 0.08], [0.26, 0.28], [0.215, 0.42], [0.13, 0.5], [0, 0.52]].map(p => new THREE.Vector2(...p)), 48), toon({ map: cloth, kind: 'cloth' })); torso.rotation.y = Math.PI; g.add(torso);
  // legs over the edge of his seat
  for (const s of [-1, 1]) { g.add(tube([[s * 0.11, 0.07, 0.12], [s * 0.13, 0.085, 0.3], [s * 0.135, -0.02, 0.36], [s * 0.135, -0.12, 0.35]], 0.055, toon({ color: '#39415c', kind: 'cloth' }))); const shoe = solid(new THREE.SphereGeometry(0.075, 22, 14), toon('#e8553a'), [s * 0.14, -0.145, 0.395]); shoe.scale.set(0.85, 0.6, 1.35); g.add(shoe); }
  const hood = solid(new THREE.TorusGeometry(0.145, 0.055, 14, 32), deep, [0, 0.5, 0]); hood.rotation.x = Math.PI / 2; g.add(hood);
  for (const s of [-1, 1]) g.add(tube([[s * 0.06, 0.47, 0.17], [s * 0.065, 0.4, 0.232], [s * 0.066, 0.365, 0.246]], 0.009, white));
  // head: screw and glass
  head.position.y = 0.52; g.add(head); const metal = toon('#97a0b5');
  for (let i = 0; i < 3; i++) head.add(solid(new THREE.CylinderGeometry(0.108 + i * 0.004, 0.108 + i * 0.004, 0.036, 32), metal, [0, 0.03 + i * 0.044, 0]));
  const outline = new THREE.SplineCurve([[0.105, 0.14], [0.125, 0.2], [0.2, 0.3], [0.262, 0.42], [0.262, 0.54], [0.2, 0.66], [0.1, 0.72], [0.0, 0.735]].map(p => new THREE.Vector2(...p))).getPoints(50).map(p => new THREE.Vector2(Math.max(0, p.x), p.y));
  head.add(solid(new THREE.LatheGeometry(outline, 56), glass));
  // face: pieces that lie on the glass
  const face = new THREE.Group(); face.position.set(0, 0.47, 0); head.add(face); const on = (x, y, lift = 0) => { const k = outline.reduce((a, b) => (Math.abs(b.y - 0.47 - y) < Math.abs(a.y - 0.47 - y) ? b : a)).x; return Math.sqrt(Math.max(0, k * k - x * x)) + lift; };
  const eyes = [-1, 1].map(s => { const e = new THREE.Group(), w = solid(new THREE.SphereGeometry(0.066, 28, 20), eyeWhite), p = solid(new THREE.SphereGeometry(0.034, 22, 16), ink), h = solid(new THREE.SphereGeometry(0.011, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff' })); w.scale.set(0.95, 1.2, 0.5); p.scale.z = 0.4; h.scale.z = 0.5; e.add(w, p, h); e.position.set(s * 0.09, 0.055, on(0.09, 0.055, -0.004)); e.rotation.y = s * 0.3; face.add(e); h.userData.face = true; return { e, w, p, h }; });
  const brows = [-1, 1].map(s => { const b = tube([[-0.05, -0.006, 0], [0, 0.014, 0.006], [0.05, -0.006, 0]], 0.0115, ink, 12); b.position.set(s * 0.092, 0.17, on(0.09, 0.16, 0.012)); b.rotation.y = s * 0.3; b.castShadow = false; face.add(b); return b; });
  const lips = new THREE.Group(); lips.position.set(0, -0.085, on(0, -0.085, 0.004)); lips.rotation.x = 0.28; face.add(lips);
  const shape = (w, h, smile) => { const s = new THREE.Shape(); s.moveTo(-w, smile); s.quadraticCurveTo(0, -smile * 0.3, w, smile); s.bezierCurveTo(w * 0.95, -h, -w * 0.95, -h, -w, smile); return s; };
  const mouth = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#571d30', side: THREE.DoubleSide })), rim = new THREE.Mesh(new THREE.BufferGeometry(), ink), tongue = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: '#f0788c' })), teeth = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), white); mouth.position.z = 0.002; tongue.position.z = 0.004; teeth.position.z = 0.005; lips.add(mouth, rim, tongue, teeth); for (const m of lips.children) m.userData.face = true;
  // the light inside: a soft round glow on the glass, and cheeks
  const glow = new THREE.Mesh(outlineGlow(outline), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 n, v; void main(){ float k = max(0., dot(n, v)); float a = floor(smoothstep(.45, 1., k) * 5. + .5) / 5.; gl_FragColor = vec4(1., .72, .16, a * .62); }' })); glow.userData.noInk = true; head.add(glow);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.03, 24), new THREE.MeshBasicMaterial({ color: '#ef7a4d', transparent: true, opacity: 0.55 })); c.scale.y = 0.6; c.position.set(s * 0.155, -0.045, on(0.155, -0.045, 0.004)); c.rotation.y = s * 0.68; c.userData.noInk = true; face.add(c); }
  const shine = tube([[-0.18, 0.5, 0.17], [-0.165, 0.585, 0.155], [-0.12, 0.645, 0.13]], 0.011, new THREE.MeshBasicMaterial({ color: '#fffbe6' })); shine.userData.noInk = true; shine.castShadow = false; head.add(shine);
  // arms and gloves, rebuilt every frame between shoulder and hand
  const arms = [-1, 1].map(s => { const sleeve = solid(new THREE.BufferGeometry(), blue), glove = new THREE.Group(); glove.add(solid(new THREE.SphereGeometry(0.052, 22, 16), white)); for (const a of [-0.5, 0, 0.5]) { const f = solid(new THREE.CapsuleGeometry(0.018, 0.055, 6, 12), white, [Math.sin(a) * 0.066, Math.cos(a) * 0.066, 0]); f.rotation.z = -a; glove.add(f); } const th = solid(new THREE.CapsuleGeometry(0.018, 0.035, 6, 12), white, [-s * 0.055, 0.0, 0.02]); th.rotation.z = s * 1.1; glove.add(th); g.add(sleeve, glove); return { s, sleeve, glove }; });
  /** p: { look: [x, y], lids, brow, browTilt, mouth: { w, h, smile }, tilt, turn, nod, left/right: { at: [x, y, z], turn } } */
  function pose(p) {
    head.rotation.set(p.nod ?? 0, p.turn ?? 0, p.tilt ?? 0);
    eyes.forEach(({ w, p: q, h }) => { const [x, y] = p.look ?? [0, 0], l = p.lids ?? 1; w.scale.y = 1.2 * Math.max(0.06, l); q.position.set(x * 0.022, y * 0.026, 0.024); q.scale.set(1, Math.min(1, Math.max(0.06, l * 1.05)), 0.4); h.position.set(x * 0.022 + 0.012, y * 0.026 + 0.014, 0.038); h.visible = l > 0.4; });
    brows.forEach((b, i) => { b.position.y = 0.155 + (Array.isArray(p.brow) ? p.brow[i] : p.brow ?? 0) * 0.035; b.rotation.z = (i ? 1 : -1) * (p.browTilt ?? 0); });
    const m = p.mouth ?? { w: 0.05, h: 0, smile: 0.015 }, open = Math.max(0.006, m.h); mouth.geometry.dispose(); mouth.geometry = new THREE.ShapeGeometry(shape(m.w, open * 1.35, m.smile), 20); rim.geometry.dispose();
    rim.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(shape(m.w, open * 1.35, m.smile).getPoints(16).map(q => V(q.x, q.y, 0.003))), 60, 0.007, 6);
    tongue.visible = open > 0.03; tongue.scale.set(m.w * 0.5, open * 0.28, 1); tongue.position.y = -open * 0.68; teeth.visible = open > 0.022; teeth.scale.set(m.w * 1.25, Math.min(0.02, open * 0.4), 1); teeth.position.y = -0.006;
    for (const { s, sleeve, glove } of arms) { const h = s < 0 ? p.left : p.right, a = V(s * 0.19, 0.38, 0.03), b = V(...h.at), mid = a.clone().add(b).multiplyScalar(0.5); mid.x += s * (h.elbow ?? 0.12); mid.y -= h.drop ?? 0.1; sleeve.geometry.dispose(); sleeve.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 22, 0.05, 14); glove.position.copy(b); glove.rotation.set(...(h.turn ?? [0, 0, 0])); }
  }
  return { group: g, head, arms, pose };
}
