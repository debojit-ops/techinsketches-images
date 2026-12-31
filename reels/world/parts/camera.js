// Camera moves with a name, joined into one flowing take without a cut. Each move starts where the one before it ended, also when they overlap.
import { THREE, ease, mix } from '../kit.js';
const rad = d => (d * Math.PI) / 180, deg = r => (r * 180) / Math.PI, KEYS = ['az', 'el', 'D', 'x', 'y', 'z', 'fov'];
const place = ({ at, ...o }) => ({ ...o, ...(at && { x: at[0], y: at[1], z: at[2] ?? 0 }) }), wide = (D, fov) => D * Math.tan(rad(fov) / 2);
const move = (at, take, to) => ({ at, take, to });
/** Glide to any framing: { az, el: degrees round and up, D: distance, at: [x, y, z] looked at, fov }. What you leave out stays as it is. */
export const frame = (at, take, o) => move(at, take, () => place(o));
/** Closer: attention, a detail, a feeling. to: new distance (or by: share of the old one, 0.6), at: what to look at */
export const pushIn = (at, take = 2, { to, by = 0.6, ...o } = {}) => move(at, take, s => ({ D: to ?? s.D * by, ...place(o) }));
/** Away: shows where the thing sits in the whole */
export const pullBack = (at, take = 2.5, { to, by = 1.7, ...o } = {}) => move(at, take, s => ({ D: to ?? s.D * by, ...place(o) }));
/** Round the thing: its shape, its other side. by: degrees, minus goes the other way */
export const orbit = (at, take = 3, { by = 70, ...o } = {}) => move(at, take, s => ({ az: s.az + by, ...place(o) }));
/** The camera itself rises (by: units; minus sinks) and keeps looking at the thing */
export const craneUp = (at, take = 2.5, { by = 2.5, ...o } = {}) => move(at, take, s => { const flat = s.D * Math.cos(rad(s.el)), up = s.D * Math.sin(rad(s.el)) + by; return { D: Math.hypot(flat, up), el: Math.min(88, deg(Math.atan2(up, flat))), ...place(o) }; });
/** From straight above: a layout, a path, who is on which side */
export const topDown = (at, take = 2, o = {}) => move(at, take, () => ({ el: 88, ...place(o) }));
/** Goes along with something that moves. until: the second at which it stops following; where: t => Vector3; off: [x, y, z] beside it */
export const track = (at, until, where, { off = [0, 0, 0], join = 0.8, ...o } = {}) => move(at, join, (s, t) => { const p = where(t < until ? t : until + 0.3 * (1 - Math.exp((until - t) / 0.3))); return { x: p.x + off[0], y: p.y + off[1], z: p.z + off[2], ...place(o) }; });
/** The lens jumps at the thing: shock, a joke, "yeh dekho!". to: fov (small is close); goes back after hold seconds, hold: Infinity stays */
export const crashZoom = (at, { to = 17, take = 0.28, hold = 0.9, back = 0.7, ...o } = {}) => [move(at, take, () => ({ fov: to, ...place(o) })), ...(Number.isFinite(hold) ? [frame(at + take + hold, back, { fov: 36 })] : [])];
/** The thing keeps its size while the world behind it stretches: the moment something is understood, or goes wrong. fov: 60 to 75 stretches, back with dollyZoom(..., { fov: 36 }) */
export const dollyZoom = (at, take = 1.8, { fov = 68, ...o } = {}) => ({ ...move(at, take, () => ({ fov, ...place(o) })), size: true });
/** Held in the hand from..until: a real place, speed, danger. strong: 0.5 calm, 1 walking, 2 running */
export const handheld = (from, until, { strong = 1 } = {}) => ({ from, until, strong });
/** Time nearly stands still while the camera goes round. Give the same [at, take] to bulletClock, and move the frozen things with that clock */
export const bulletTime = (at, take = 2.4, { by = 100, ...o } = {}) => orbit(at, take, { by, ...o });
/** The clock of the frozen things: bulletClock([[at, take], ...], length of the film) gives t => their own time. slow: speed while frozen. Afterwards they stay behind by that much, so use it for drops, sparks and spinning parts, not for what must happen on a word */
export function bulletClock(times, length, { slow = 0.04 } = {}) { const R = 120, n = Math.ceil(length * R) + 2, sum = new Float64Array(n); for (let i = 1; i < n; i++) { const t = (i - 0.5) / R, k = Math.max(0, ...times.map(([a, d]) => ease(t, a - 0.15, 0.3) * (1 - ease(t, a + d - 0.3, 0.45)))); sum[i] = sum[i - 1] + mix(1, slow, k) / R; } return t => { const u = Math.min(n - 1.001, Math.max(0, t * R)), i = Math.floor(u); return mix(sum[i], sum[i + 1], u - i); }; }

/** The camera of the whole film. start: { az, el, D, at: [x, y, z] }; moves: the ones above, in order of time. Returns t => camera, like oneCamera. */
export function director(start, list) {
  const all = list.flat(), hands = all.filter(m => m.strong), moves = all.filter(m => m.to), cam = new THREE.PerspectiveCamera(36, 1080 / 1920, 0.1, 60), first = { az: 0, el: 8, D: 6, x: 0, y: 1, z: 0, fov: 36, ...place(start) };
  moves.forEach((m, i) => { if (!Number.isFinite(m.at) || !(m.take > 0)) throw new Error(`Camera move ${i} has no time`); if (i && m.at < moves[i - 1].at) throw new Error(`Camera moves ${i - 1} and ${i} are in the wrong order: ${moves[i - 1].at.toFixed(2)}, ${m.at.toFixed(2)}`); });
  const state = t => { let s = first; for (const m of moves) { const k = ease(t, m.at, m.take); if (k <= 0) continue; const to = { ...s, ...m.to(s, t) }, was = wide(s.D, s.fov); s = Object.fromEntries(KEYS.map(n => [n, mix(s[n], to[n], k)])); if (m.size) s.D = was / wide(1, s.fov); } return s; };
  const at = t => {
    const { az, el, D, x, y, z, fov } = state(t), e = rad(el), a = rad(az), h = hands.reduce((v, m) => Math.max(v, m.strong * ease(t, m.from, 0.5) * (1 - ease(t, m.until, 0.5))), 0), w = (f, p) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.3 + p * 1.7) * 0.3 + Math.sin(t * f * 4.1 + p * 2.9) * 0.1;
    cam.position.set(x + D * Math.cos(e) * Math.sin(a) + Math.sin(t * 0.7) * 0.025 + h * D * 0.008 * w(2.1, 0), y + D * Math.sin(e) + Math.sin(t * 0.9 + 1) * 0.018 + h * D * 0.008 * w(2.7, 2), z + D * Math.cos(e) * Math.cos(a)); cam.lookAt(x + h * D * 0.006 * w(1.7, 4), y + h * D * 0.006 * w(2.3, 5), z); cam.rotateZ(h * 0.012 * w(1.5, 1));
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } return cam;
  };
  at.state = state; return at;
}
