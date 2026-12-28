// How the presenter acts in any Reel, read from the words alone: he shows the board when a scene starts, shrugs at a question, cheers at a "!", counts at a number.
import { back, clamp, mix, mouthAt, mouthTrack, rand, spring } from './rig.js';

const H = (x, y, kind, turn, front = false) => ({ x, y, kind, turn, front });
const DOWN = { left: H(-240, 400, 'open', -2.1), right: H(240, 400, 'open', 2.1) };
const POSES = {
  talk: { ...DOWN, look: [0, 0], brow: 0.5, tilt: 0 },
  boardR: { left: DOWN.left, right: H(292, -100, 'point', -0.2), look: [0.35, -0.9], brow: 0.9, tilt: 0.06 }, boardL: { left: H(-292, -100, 'point', 0.2), right: DOWN.right, look: [-0.35, -0.9], brow: 0.9, tilt: -0.06 },
  openR: { left: DOWN.left, right: H(290, 170, 'open', 0.8), look: [0.1, 0], brow: 0.6, tilt: 0.05 }, openL: { left: H(-290, 170, 'open', -0.8), right: DOWN.right, look: [-0.1, 0], brow: 0.6, tilt: -0.05 },
  both: { left: H(-300, 230, 'open', -1.1), right: H(300, 230, 'open', 1.1), look: [0, 0], brow: 0.8, tilt: 0.02 },
  shrug: { left: H(-318, 190, 'open', -1.35), right: H(318, 190, 'open', 1.35), look: [0, 0.05], brow: [0.4, 1.5], tilt: 0.1 },
  cheer: { left: H(-310, -50, 'open', -0.4), right: H(310, -50, 'open', 0.4), look: [0, 0], brow: 1.4, tilt: 0 },
  count: { left: DOWN.left, right: H(276, 40, 'point', 0), look: [0, 0], brow: 0.8, tilt: -0.05 },
  follow: { left: DOWN.left, right: H(165, 215, 'point', -0.9, true), look: [0, 0], brow: [0.3, 1.3], tilt: 0.07 }, bye: { left: DOWN.left, right: H(200, 250, 'thumb', 0, true), look: [0, 0], brow: 1, tilt: -0.05 },
};
const line = (a, b, k) => (Array.isArray(a) || Array.isArray(b) ? [0, 1].map(i => mix(Array.isArray(a) ? a[i] : a, Array.isArray(b) ? b[i] : b, k)) : mix(a, b, k));
const mixHand = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), turn: mix(a.turn, b.turn, k), kind: k > 0.45 ? b.kind : a.kind, front: k > 0.5 ? b.front : a.front });

/** The key poses of a Reel: [when, name]. A new one comes at most every 0.9 seconds, so he never fidgets. */
export function gestures(words) {
  const last = words.at(-1).scene, out = [[-1, 'both']], turns = ['openR', 'openL', 'both', 'talk']; let n = 0, start = 0, side = 0;
  const add = (t, name, must) => { if (out.at(-1)[1] === name) return; if (t - out.at(-1)[0] < 0.9) { if (!must) return; if (out.length > 1 && t - out.at(-1)[0] < 0.45) out.pop(); } out.push([t, name]); };
  words.forEach((w, i) => {
    const opens = !i || w.scene !== words[i - 1].scene; if (opens || /[.?!:]$/.test(words[i - 1].w)) start = i;
    if (i === start) {
      const z = words.findIndex((x, k) => k >= i && (/[.?!:]$/.test(x.w) || words[k + 1]?.scene !== w.scene)), end = words[z].w.at(-1);
      if (opens && i) add(w.t - 0.1, side++ % 2 ? 'boardL' : 'boardR', true);
      else if (end === '?') add(w.t - 0.1, 'shrug'); else if (end === '!') add(w.t - 0.1, 'cheer'); else if (i) add(w.t - 0.1, turns[n++ % turns.length]);
    } else if (/^[₹$]?\d/.test(w.w)) add(w.t - 0.1, 'count');
    if (w.scene === last && /^follow/i.test(w.w)) add(w.t - 0.1, 'follow', true);
  });
  add(words.at(-1).e + 0.1, 'bye', true); return out;
}

/** pose(t) for rig.draw. loud(t) is the voice, 0 to 1. */
export function acting(words, loud) {
  const keys = gestures(words), track = mouthTrack(words), scenes = words.filter((w, i) => i && w.scene !== words[i - 1].scene).map(w => w.t);
  const blinks = []; for (let t = 1.7, i = 0; t < words.at(-1).e + 9; i++) { blinks.push(t); t += 2.3 + rand(i + 3) * 1.6; }
  return t => {
    const i = keys.findLastIndex(k => t >= k[0]), b = POSES[keys[Math.max(0, i)][1]], a = i > 0 ? POSES[keys[i - 1][1]] : b, k = i > 0 ? back(t, keys[i][0], 0.36) : 1, v = loud(t), late = loud(t - 0.09), sway = Math.sin(t * 5.1) * 7;
    const left = mixHand(a.left, b.left, k), right = mixHand(a.right, b.right, k); left.y += sway - late * 10; right.y -= sway + late * 10;
    const hop = scenes.reduce((s, x) => { const q = (t - x + 0.05) / 0.36; return s + (q > 0 && q < 1 ? Math.sin(q * Math.PI) * 34 : 0); }, 0), land = scenes.reduce((s, x) => s + spring(t, x + 0.31, 0.05, 20, 9), 0);
    return { t, lit: 1, mouth: mouthAt(track, v, t), look: line(a.look, b.look, clamp(k * 1.3)), lids: blinks.some(x => t > x && t < x + 0.11) ? 0.05 : 1, brow: line(a.brow, b.brow, k), browTilt: 0, tilt: mix(a.tilt, b.tilt, k) + Math.sin(t * 2.3) * 0.012 + (late - 0.4) * 0.02, squash: land - late * 0.012 + Math.sin(t * 3.4) * 0.001, left, right, tie: 0, hop: hop + late * 9 };
  };
}
