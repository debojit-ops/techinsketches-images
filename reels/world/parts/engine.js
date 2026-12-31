// A petrol or diesel engine, cut open: pistons, rods, crankshaft, flywheel, fire. 1 to 4 cylinders in a row.
import { THREE, box, solid, toon } from '../kit.js'; import { PI, across, puff, skins } from './scene.js';
/** Crank angles of the cylinders, and the turn at which each one fires (a full round of work is two turns, 4 x PI) */
export const LAYOUT = { 1: { cranks: [0], fires: [0] }, 2: { cranks: [0, 0], fires: [0, 2 * PI] }, 3: { cranks: [0, (2 * PI) / 3, (4 * PI) / 3], fires: [0, (4 * PI) / 3, (8 * PI) / 3] }, 4: { cranks: [0, PI, PI, 0], fires: [0, 3 * PI, PI, 2 * PI] } };
/** Heights at crank angle a (0 is the top): crank pin and piston pin above the shaft, for crank r and rod l */
export const crankAt = (a, r = 0.09, l = 0.32) => ({ pin: r * Math.cos(a), side: r * Math.sin(a), piston: r * Math.cos(a) + Math.sqrt(l * l - (r * Math.sin(a)) ** 2) });
/** 0 at the moment cylinder i fires, up to 1 just before it fires again */
export const strokeOf = (turn, fires) => ((((turn - fires) / (4 * PI)) % 1) + 1) % 1;
/** Origin: the middle of the crankshaft, which lies along x. About 0.27 wide a cylinder and 1.1 high. update({ turn: radians, fire: 0..1, glow, calm }) */
export function engine({ cylinders = 4, block = '#8a94ab', head = '#cf5646', metal = '#5b6580' } = {}) {
  const group = new THREE.Group(), { skin, light } = skins(), n = cylinders, { cranks, fires } = LAYOUT[n], W = n * 0.25 + 0.08, q = skin(block), r = skin(head), iron = toon(metal), chrome = toon({ color: '#e9eff7', emissive: '#aebccc', emissiveIntensity: 0.25 });
  group.add(box(W, 0.78, 0.06, q, [0, 0.32, -0.18]), box(W + 0.04, 0.1, 0.5, r, [0, 0.76, 0]), box(W + 0.04, 0.1, 0.46, q, [0, -0.24, 0])); for (let i = 0; i <= n; i++) group.add(box(0.035, 0.46, 0.36, q, [(i - n / 2) * 0.25, 0.48, 0]));
  const spin = new THREE.Group(); group.add(spin); spin.add(across(0.045, W + 0.5, chrome, [0.14, 0, 0], 'x'), across(0.26, 0.08, skin('#6d7892'), [W / 2 + 0.12, 0, 0], 'x')); for (let i = 0; i < 12; i++) spin.add(box(0.09, 0.05, 0.05, skin('#ffd98c'), [W / 2 + 0.12, Math.cos(i * 0.5236) * 0.26, Math.sin(i * 0.5236) * 0.26]));
  const sets = cranks.map((a, i) => { const x = (i - (n - 1) / 2) * 0.25, piston = solid(new THREE.CylinderGeometry(0.098, 0.098, 0.13, 24), skin({ color: '#eef3f9', emissive: '#aebccc', emissiveIntensity: 0.25 })), rod = box(0.045, 0.32, 0.045, iron), web = across(0.06, 0.08, iron, [0, 0, 0], 'x'), fire = puff('#ff8a26', 0); fire.scale.setScalar(0.3); group.add(piston, rod, web, fire); return { x, a, f: fires[i], piston, rod, web, fire }; });
  return { group, sets, update({ turn = 0, fire = 1, glow = 0, calm = 0 } = {}) { light(glow, calm); spin.rotation.x = turn; for (const s of sets) { const c = crankAt(turn + s.a); s.piston.position.set(s.x, c.piston + 0.04, 0); s.web.position.set(s.x, c.pin, c.side); s.rod.position.set(s.x, (c.pin + c.piston) / 2, c.side / 2); s.rod.rotation.x = Math.atan2(-c.side, c.piston - c.pin); s.fire.position.set(s.x, 0.6, 0.14); s.fire.material.opacity = Math.max(0, 1 - strokeOf(turn, s.f) * 6) * 0.95 * fire; } } };
}
