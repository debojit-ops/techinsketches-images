// Pieces that almost every 3D Reel needs: labels, glass, flowing pipes, arrows, a running light, sky and light, and the acting bulb.
// Everything is a plain function of time: the same call always gives the same picture. Colours are yours to choose.
import { INK, THREE, back, clamp, ease, mix, painted, solid, strokes, toon } from '../kit.js';
import { makeBulb } from '../bulb.js';
import { V, during, face, plate, write } from '../take.js';
export const PI = Math.PI, rad = d => (d * PI) / 180, basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
export const hslOf = col => { const q = new THREE.Color(col).getHSL({}); return [q.h * 360, q.s * 100, q.l * 100]; };
/** A colour with brush strokes, as a texture for toon({ map }) */
export const brushed = (col, n = 150) => painted(512, 512, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); strokes(c, w, h, hslOf(col), { n, size: 60, vary: 4, a: 0.2 }); });
/** A side view drawn as [x, y] points, w wide across (z) */
export const profile = (pts, w, q, z = 0, bevel = 0.015) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 12 }); g.translate(0, 0, z - w / 2 + bevel); return solid(g, q); };
/** A round bar that lies across, along z; along x with way 'x' */
export const across = (r, w, q, at = [0, 0, 0], way = 'z') => { const c = solid(new THREE.CylinderGeometry(r, r, w, 28), q, at); if (way === 'x') c.rotation.z = PI / 2; else c.rotation.x = PI / 2; return c; };
let soft; /** A soft round glow, dust or fire: a sprite without ink */
export const puff = (color, opacity = 1, depthTest = true) => { soft ??= painted(256, 256, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color, transparent: true, depthWrite: false, depthTest, opacity })); s.userData.noInk = true; return s; };

/** Materials of one part that light up together, or step back. skin(colour or options) makes one; light(k, calm): k 0..1 glows, calm 0..1 greys it. */
export function skins(glow = '#ff9d10', dull = '#8d8068') {
  const all = [], G = new THREE.Color(glow), D = new THREE.Color(dull);
  return { skin(o) { const q = toon(typeof o === 'string' ? { color: o } : o); q.userData = { c: q.color.clone(), e: q.emissive.clone(), i: q.emissiveIntensity }; all.push(q); return q; },
    light(k = 0, calm = 0) { for (const q of all) { q.color.copy(q.userData.c).lerp(D, calm * 0.55); q.emissive.copy(q.userData.e).lerp(G, clamp(k * 2)); q.emissiveIntensity = mix(q.userData.i * (1 - calm * 0.6), 0.75, k); } } };
}

/** Turns covers to glass, so that we look inside. const g = glass(machine); g.hide(mesh, ...); then every frame g.set(0 solid .. 1 glass). */
export function glass(parent) {
  const seen = new Map(), list = [];
  return { hide(...l) { for (const x of l) { parent.add(x); let mid = V(0, 0, 0); if (x.isMesh) { x.geometry.computeBoundingSphere(); mid = x.geometry.boundingSphere.center.clone(); } const ghost = x.clone(); ghost.traverse(y => { if (!y.isMesh) return; if (!seen.has(y.material)) { const q = y.material.clone(); q.depthWrite = false; q.transparent = true; seen.set(y.material, q); } y.material = seen.get(y.material); y.castShadow = y.receiveShadow = false; y.userData = { noInk: true }; }); parent.add(ghost); list.push({ x, ghost, mid, home: x.position.clone() }); } },
    set(g) { for (const q of seen.values()) q.opacity = 0.09 * Math.min(1, g * 3); for (const { x, ghost, mid, home } of list) { const k = 1 - g; x.visible = k > 0.004; x.scale.setScalar(Math.max(0.001, k)); x.position.copy(home).addScaledVector(mid, 1 - k); ghost.visible = g > 0.001; } } };
}

/** A pipe, wire or glass fibre in which something is seen travelling. Every frame: { pts: [Vector3], show 0..1 (how much of it is there), fill 0..1 (how far it is filled), bright 0..1, run 0..1 (beads move), phase (grows with time) } */
export function pipe(parent, { r = 0.05, drops = 6, tone = '#ffa414', pale = '#d9b377', skin = '#8b93a6', bead = '#fff3b8' } = {}) {
  const T = new THREE.Color(tone), P = new THREE.Color(pale), oil = toon({ kind: 'glass' }), a = solid(new THREE.BufferGeometry(), toon(skin)), b = solid(new THREE.BufferGeometry(), oil), beads = Array.from({ length: drops }, () => { const q = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), basic(bead)); q.userData.noInk = true; parent.add(q); return q; }); parent.add(a, b); let key = '', sub = null;
  return ({ pts, show = 1, fill = 1, bright = 1, run = 0, phase = 0 }) => {
    a.visible = b.visible = show > 0.01; if (!a.visible) { beads.forEach(q => { q.visible = false; }); return; } const now = pts.map(p => p.toArray().map(v => v.toFixed(3))).join() + show.toFixed(3) + fill.toFixed(3);
    if (now !== key) { key = now; const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), cut = to => new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => c.getPointAt(clamp((to * i) / 23)))); sub = cut(show); a.geometry.dispose(); a.geometry = new THREE.TubeGeometry(sub, 48, r * 0.97, 10); b.geometry.dispose(); b.geometry = new THREE.TubeGeometry(cut(show * Math.max(0.01, fill)), 48, r, 10); }
    b.visible = fill > 0.01; oil.color.copy(P).lerp(T, bright); oil.emissive.copy(oil.color); oil.emissiveIntensity = 0.12 + 0.3 * bright;
    beads.forEach((q, i) => { const k = (((phase + i / drops) % 1) + 1) % 1; q.visible = run > 0.03 && k < fill; if (!q.visible) return; q.position.copy(sub.getPointAt(k)); q.scale.setScalar(Math.max(0.001, r * 1.28 * run * Math.min(1, Math.sin(k * PI) * 5 + 0.05))); });
  };
}

/** An arrow that points up, without ink. Turn it with .rotation, grow it with .scale */
export const arrow = (parent, r = 0.1, l = 0.35, colour = '#fff27a') => { const g = new THREE.Group(), q = basic(colour, { depthTest: false, transparent: true }), s = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.36, r * 0.36, l * 0.6, 12), q), h = new THREE.Mesh(new THREE.ConeGeometry(r, l * 0.45, 18), q); s.position.y = l * 0.3; h.position.y = l * 0.8; g.add(s, h); g.traverse(x => { x.userData.noInk = true; x.renderOrder = 5; }); parent.add(g); return g; };

/** One bright spot (force, signal, money) that runs through a chain of points. set(points, u, k): u 0 is the first point, 1 the second ...; k 0..1 is how visible */
export function runner(parent, colour = '#ffe27a', size = 0.9) { const a = puff(colour, 0, false), b = puff('#fffbe0', 0, false); parent.add(a, b); return (pts, u, k, t = 0) => { a.visible = b.visible = k > 0.01; const i = Math.min(pts.length - 2, Math.max(0, Math.floor(u))), p = pts[i].clone().lerp(pts[i + 1], clamp(u - i)); a.position.copy(p); b.position.copy(p); a.scale.setScalar(size * (1 + 0.08 * Math.sin(t * 11))); b.scale.setScalar(size * 0.42); a.material.opacity = k * 0.8; b.material.opacity = k; }; }

/** The familiar thing and the machine part that works the same way. set(side, merge): side 0..1 lets both grow next to each other, merge 0..1 lets the familiar one glide into the machine part. a and b are groups. */
export function twins(a, b, { left, right }) { const L = V(...left), R = V(...right); return (side, merge = 0) => { const s = Math.max(0.001, side); b.visible = side > 0.004; b.position.copy(R); b.scale.setScalar(s); const k = s * (1 - ease(merge, 0.55, 0.45)); a.visible = k > 0.004; a.position.copy(L).lerp(R, ease(merge, 0, 1)); a.position.y += Math.sin(clamp(merge) * PI) * 0.4; a.scale.setScalar(Math.max(0.001, k)); }; }

/** Sky: [[0 top .. 1 bottom, colour], ...] and haze as [r, g, b]. Choose new ones for every film. */
export function sky(scene, stops, haze) { const m = painted(64, 1024, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach(x => g.addColorStop(...x)); c.fillStyle = g; c.fillRect(0, 0, w, h); }), d = new THREE.Mesh(new THREE.SphereGeometry(42, 40, 24), basic('#ffffff', { map: m, side: THREE.BackSide })); d.userData.noInk = true; scene.add(d); scene.userData.haze = haze; scene.userData.dome = m; return d; }
/** One soft light from everywhere and one with shadows. size: half the width that gets shadows */
export function lights(scene, { above, below, soft: s = 1.6, sun, strong = 2.2, from = [-3.5, 11, 10], at = [0, 0, 0], size = 6.5 }) { scene.add(new THREE.HemisphereLight(above, below, scene.userData.cinema ? s * 0.45 : s)); const l = new THREE.DirectionalLight(sun, strong); l.position.set(...from); l.target.position.set(...at); l.castShadow = true; l.shadow.mapSize.set(4096, 4096); Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 30 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; if (scene.userData.cinema) { l.shadow.mapSize.set(2048, 2048); l.shadow.radius = 3.5; l.shadow.normalBias = 0.035; } scene.add(l, l.target); return l; }
/** A camera key for oneCamera: at second t, turned az and raised el degrees, D away, looking at x, y, z */
export const view = (t, az, el, D, x, y, z = 0) => [t, [x + D * Math.cos(rad(el)) * Math.sin(rad(az)), y + D * Math.sin(rad(el)), z + D * Math.cos(rad(el)) * Math.cos(rad(az))], [x, y, z]];

/** Labels that face the camera, keep their size in the picture and never leave it.
 *  tag(text or [two lines], colour, share of the picture's width, from, to, where, { dx, dy, near, ink }): where is a Vector3 or t => Vector3. show(t, camera) once a frame, after the camera is placed. hide() for the cover. */
export function labels(scene) {
  const tags = [];
  return { tag(text, col, share, from, to, where, o = {}) {
    const H = 0.3, c0 = document.createElement('canvas').getContext('2d'); c0.font = "800 100px 'Shantell Sans Variable'"; const lines = [text].flat(), W = (Math.max(...lines.map(x => c0.measureText(x).width)) / 100) * H * 0.66 + 0.2, h = H * (lines.length > 1 ? 1.72 : 1);
    const p = plate(W, h, 0.03, face(W, h, (c, w, b) => { c.fillStyle = col; c.fillRect(0, 0, w, b); strokes(c, w, b, hslOf(col), { n: 40, size: 50, vary: 3, a: 0.2 }); c.lineWidth = 12; c.strokeStyle = INK; c.strokeRect(5, 5, w - 10, b - 10); lines.forEach((x, i) => write(c, x, w / 2, (b * (i + 0.5)) / lines.length + (lines.length > 1 ? (i ? -10 : 10) : 4), H * 0.66 * 700, o.ink ?? '#fffef4', w * 0.9)); }), toon(col)); p.castShadow = false; p.visible = false; scene.add(p); tags.push({ p, W, share, from, to, where: typeof where === 'function' ? where : () => where, o }); },
  show(t, camera) {
    camera.updateMatrixWorld(); const eye = camera.position, right = V(1, 0, 0).applyQuaternion(camera.quaternion), up = V(0, 1, 0).applyQuaternion(camera.quaternion), fwd = V(0, 0, -1).applyQuaternion(camera.quaternion), half = Math.tan(rad(camera.fov / 2)) * camera.aspect;
    for (const { p, W, share, from, to, where, o } of tags) { const k = Math.max(0, back(t, from, 0.3, 1.7)) * (1 - ease(t, to, 0.2)); p.visible = t > from && k > 0.01; if (!p.visible) continue; const a = where(t).clone(), D = eye.distanceTo(a); a.addScaledVector(right, (o.dx ?? 0) * D).addScaledVector(up, (o.dy ?? 0) * D).add(eye.clone().sub(a).multiplyScalar(o.near ?? 0.1)); const deep = () => a.clone().sub(eye).dot(fwd), x = a.clone().project(camera).x, lim = 0.94 - share; a.addScaledVector(right, (clamp(x, -lim, lim) - x) * deep() * half); p.position.copy(a); p.quaternion.copy(camera.quaternion); p.rotateZ(Math.sin(t * 2.3 + from) * 0.018); p.scale.setScalar((k * share * 2 * half * deep()) / W); }
  }, hide() { for (const { p } of tags) p.visible = false; } };
}

/** The bulb's way through the film. home and every place: [x, y, z, size, turn, stands 0 or 1] (or t => that). hops: [[leaves, takes, place, height, towards us], ...] */
export function hopper(home, hops) { const at = (p, t) => (typeof p === 'function' ? p(t) : p); return t => { let p = at(home, t), hop = 0; for (const [a, len, to, h = 0.5, z = 0.8] of hops) { const k = ease(t, a, len); if (k <= 0) break; const q = at(to, t), u = Math.sin(k * PI); p = p.map((v, i) => mix(v, q[i], k)); p[1] += u * h; p[2] += u * z; hop += u; } return { p, hop }; }; }
/** The bulb as an actor. Every frame update(t, { place: hopper(t), say: loud(t), look: [x -1..1, y -1..1], wow, worry, happy, strain: 0..1, do: { wave, shrug, refuse, cheer, show, pointRight, pointLeft: 0..1, grabRight: [Vector3, k], grabLeft: [Vector3, k] } }) */
export function actor(scene) {
  const bulb = makeBulb(); scene.add(bulb.group); const limbs = bulb.group.children.slice(1, 5).map((x, i) => ({ x, home: x.position.clone(), hip: V((i < 2 ? -1 : 1) * 0.11, 0.07, 0.12) }));
  const legs = k => limbs.forEach(l => { l.x.rotation.x = k * 0.95; l.x.position.copy(l.home.clone().sub(l.hip).applyAxisAngle(V(1, 0, 0), k * 0.95).add(l.hip)); });
  return { bulb, group: bulb.group, update(t, { place: { p: [x, y0, z, size, turn, stands], hop = 0 }, say = 0, look = [0, 0], wow = 0, worry = 0, happy = 0, strain = 0, do: d = {} }) {
    const y = y0 + stands * 0.32 * size, g = bulb.group; g.position.set(x + strain * Math.sin(t * 40) * 0.006, y - strain * 0.04 * Math.abs(Math.sin(t * 5)), z); g.rotation.set(strain * 0.1, turn, 0); g.scale.set(size * (1 - hop * 0.05), size * (1 + hop * 0.07), size * (1 - hop * 0.05)); legs(stands);
    const local = q => q.clone().sub(V(x, y, z)).applyAxisAngle(V(0, 1, 0), -turn).divideScalar(size).toArray(), L = { at: [-0.3, 0.2, 0.17], turn: [0.1, 0, 0.5], drop: 0.05, elbow: 0.12 }, R = { at: [0.3, 0.2, 0.17], turn: [0.1, 0, -0.5], drop: 0.05, elbow: 0.12 };
    const to = (h, k, q, r) => { if (!(k > 0)) return; k = Math.min(1, k); h.at = h.at.map((v, i) => mix(v, q[i], k)); h.turn = h.turn.map((v, i) => mix(v, r[i], k)); };
    to(L, d.show, [-0.34, 0.05, 0.36], [2.4, 0, 0.3]); to(R, d.show, [0.34, 0.05, 0.36], [2.4, 0, -0.3]); to(R, d.pointRight, [0.56, 0.5, 0.22], [0, 0, -1.3]); to(L, d.pointLeft, [-0.56, 0.5, 0.22], [0, 0, 1.3]); to(L, d.shrug, [-0.46, 0.46, 0.22], [0, 0, 1.1]); to(R, d.shrug, [0.46, 0.46, 0.22], [0, 0, -1.1]); to(L, d.cheer, [-0.4, 0.9, 0.12], [0, 0, 0.2]); to(R, d.cheer, [0.4, 0.9, 0.12], [0, 0, -0.2]);
    to(L, d.refuse, [-0.36, 0.62, 0.3], [0, 0, 0.2 + Math.sin(t * 13) * 0.4]); to(L, d.wave, [-0.46, 0.72, 0.2], [0, 0, 0.25 + Math.sin(t * 13) * 0.4]); if (d.grabRight) to(R, d.grabRight[1], local(d.grabRight[0]), [0.5, 0, 0.2]); if (d.grabLeft) to(L, d.grabLeft[1], local(d.grabLeft[0]), [0.5, 0, -0.2]);
    const shrug = d.shrug ?? 0, sad = Math.max(worry, shrug), glad = Math.max(happy, d.cheer ?? 0, d.wave ?? 0), blink = (t + 0.4) % 3.7 < 0.1 && Math.max(wow, sad) < 0.5 ? 0.1 : 1;
    bulb.pose({ look, lids: (1 + 0.2 * Math.max(wow, sad * 0.5) - strain * 0.45) * blink, brow: [0.4 + wow * 0.9 + sad * 0.5, 0.4 + wow * 0.9 + sad * 1.1], browTilt: -0.24 * sad * (1 - strain) + 0.3 * strain, tilt: Math.sin(t * 2.1) * 0.03 + shrug * 0.12, nod: say * 0.055, turn: Math.sin(t * 1.3) * 0.05 + look[0] * 0.3, left: L, right: R, mouth: { w: mix(0.07, 0.052, Math.max(sad, wow * 0.6)) * (1 - say * 0.1), h: 0.008 + say * 0.078 + wow * 0.02, smile: mix(0.024 + glad * 0.012, -0.012, clamp(sad)) } });
  } };
}
export { during };
