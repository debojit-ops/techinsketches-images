// What every 3D film shares: the spoken words as a clock, one flowing camera, signs, and captions.
// A film is ONE take. The camera is a single path from the first second to the last, and things grow, slide or fly in: nothing jumps.
import { INK, THREE, back, clamp, ease, painted, toon } from './kit.js';
export const FONT = "'Shantell Sans Variable'", V = (...a) => new THREE.Vector3(...a), LEAD = 0.25;
const bare = w => w.replace(/[^\p{L}\d]/gu, '');

/** The voice as a clock. at(scene, word, n): when the word is said for the nth time in that scene. */
export function clock(data) {
  const words = data.words.map(w => ({ ...w, t: w.t + LEAD, e: w.e + LEAD })), start = []; words.forEach(w => { start[w.scene] ??= w.t; });
  return { words, start, length: data.length + LEAD + 0.35, loud: t => data.loud[Math.max(0, Math.floor((t - LEAD) * 100))] ?? 0,
    at(k, word, n = 0) { const w = words.filter(x => x.scene === k && bare(x.w).toLowerCase() === word.toLowerCase())[n]; if (!w) throw new Error(`No word "${word}" in scene ${k}`); return w.t; } };
}

/** A smooth line through [time, ...numbers]: it passes every key without stopping there, and never swings past one. */
export function flow(keys) {
  keys.forEach((k, i) => { if (i && k[0] <= keys[i - 1][0]) throw new Error(`Camera keys ${i - 1} and ${i} are in the wrong order: ${keys[i - 1][0].toFixed(2)}, ${k[0].toFixed(2)}`); });
  const n = keys.length, dims = keys[0].length - 1, slope = keys.map((_, i) => Array.from({ length: dims }, (_, d) => { if (!i || i === n - 1) return 0; const h0 = keys[i][0] - keys[i - 1][0], h1 = keys[i + 1][0] - keys[i][0], a = (keys[i][d + 1] - keys[i - 1][d + 1]) / h0, b = (keys[i + 1][d + 1] - keys[i][d + 1]) / h1; if (a * b <= 0) return 0; const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); }));
  return t => { if (t <= keys[0][0]) return keys[0].slice(1); if (t >= keys[n - 1][0]) return keys[n - 1].slice(1); let i = 0; while (t >= keys[i + 1][0]) i++; const h = keys[i + 1][0] - keys[i][0], k = (t - keys[i][0]) / h, k2 = k * k, k3 = k2 * k; return Array.from({ length: dims }, (_, d) => (2 * k3 - 3 * k2 + 1) * keys[i][d + 1] + (k3 - 2 * k2 + k) * h * slope[i][d] + (3 * k2 - 2 * k3) * keys[i + 1][d + 1] + (k3 - k2) * h * slope[i + 1][d]); };
}
/** The camera of the whole film: keys are [time, [position], [looks at]]. */
export function oneCamera(keys, fov = 36) {
  const cam = new THREE.PerspectiveCamera(fov, 1080 / 1920, 0.1, 60), way = flow(keys.map(([t, p, l]) => [t, ...p, ...l]));
  return t => { const [x, y, z, a, b, c] = way(t); cam.position.set(x + Math.sin(t * 0.7) * 0.025, y + Math.sin(t * 0.9 + 1) * 0.018, z); cam.lookAt(a, b, c); return cam; };
}
/** 0 to 1 while something is there: in from a, out from b */
export const during = (t, a, b, inn = 0.3, out = 0.25) => ease(t, a, inn) * (1 - ease(t, b, out));
/** Grows out of nothing at a and shrinks away at b, so it is never suddenly there */
export function grow(x, t, a, b = 1e9, size = 1, over = 1.6) { const k = Math.max(0, back(t, a, 0.32, over)) * (1 - ease(t, b, 0.22)); x.visible = t > a && k > 0.004; x.scale.setScalar(Math.max(0.001, k * size)); return k; }

export const write = (c, text, x, y, size, col = INK, wide = 1e9) => { c.font = `800 ${size}px ${FONT}`; const w = c.measureText(text).width; if (w > wide) c.font = `800 ${(size * wide) / w}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(text, x, y); };
/** A painted face of w by h units */
export const face = (w, h, paint, px = 700) => toon({ map: painted(Math.round(px * w), Math.round(px * h), paint) });
/** A flat thing with a painted front */
export const plate = (w, h, d, front, edge) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [edge, edge, edge, edge, front, edge]); m.castShadow = m.receiveShadow = true; return m; };

/** Captions: a few words at a time, broken where the speaker breathes. strong: the words in yellow. */
export function captioner(words, strong) {
  const groups = []; words.forEach((w, i) => { const g = groups.at(-1), last = words[i - 1]; if (!g || last.scene !== w.scene || /[.?!,:]$/.test(last.w) || g.length >= 3 || g.concat(w).map(x => x.w).join(' ').length > 17) groups.push([w]); else g.push(w); });
  return (c, t) => {
    const g = groups.findLast(x => x[0].t <= t + 0.03);
    if (g) { const size = g.length === 1 && bare(g[0].w).length < 7 ? 118 : 92; c.font = `800 ${size}px ${FONT}`; c.textBaseline = 'alphabetic'; c.textAlign = 'center'; c.lineJoin = 'round'; const gap = size * 0.42 /* the dark outline takes 20 of it */, wide = g.map(w => c.measureText(w.w).width), all = wide.reduce((a, b) => a + b, 0) + gap * (g.length - 1), fit = Math.min(1, 900 / all); let x = 540 - (all * fit) / 2;
      g.forEach((w, i) => { const on = clamp((t - w.t + 0.03) / 0.09); if (on > 0) { const s = back(t, w.t - 0.03, 0.18, 1.2) * fit; c.save(); c.globalAlpha = on; c.translate(x + (wide[i] * fit) / 2, 372); c.scale(s, s); c.lineWidth = 20; c.strokeStyle = INK; c.strokeText(w.w, 0, 0); c.fillStyle = strong.has(bare(w.w)) ? '#ffd445' : '#fffefa'; c.fillText(w.w, 0, 0); c.restore(); } x += (wide[i] + gap) * fit; }); }
    c.globalAlpha = 0.6; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `700 30px ${FONT}`; c.fillStyle = '#fffefa'; c.fillText('© @techinsketches', 540, 250); c.globalAlpha = 1;
  };
}
