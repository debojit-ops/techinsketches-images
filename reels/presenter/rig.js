// The presenter: our logo's light bulb, with a body. Everything is a plain function of time, so any frame can be drawn on its own.
// draw(c, pose): pose = { x, y, size, lit, mouth, look: [x, y], lids, brow, browTilt, tilt, squash, left: hand, right: hand, tie, t }
// A hand is { x, y, kind: 'open' | 'point' | 'fist' | 'thumb', turn }, measured from the middle of the head.
const INK = '#23283a', PAPER = '#fffefa';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => k * k * (3 - 2 * k);
const ease = (t, from, len) => smooth(clamp((t - from) / len));
const back = (t, from, len) => { const k = clamp((t - from) / len) - 1; return 1 + 2.7 * k ** 3 + 1.7 * k ** 2; }; // goes a little too far, then settles
const spring = (t, from, size = 1, speed = 13, calm = 6) => (t < from ? 0 : size * Math.exp(-(t - from) * calm) * Math.sin((t - from) * speed));
const rand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, k) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], k))).join()})`; };

// A pen line that breathes: the same points, moved a hair, six times a second
let boil = 0; const wob = (i, s = 2.2) => (rand(i * 3.7 + boil * 17.3) - 0.5) * s;
function pen(c, pts, { w = 11, colour = INK, fill, close } = {}) {
  c.beginPath(); pts.forEach((p, i) => { const q = p.map((v, k) => v + wob(i * 7 + k)); if (!i) c.moveTo(q[0], q[1]); else if (q.length === 2) c.lineTo(q[0], q[1]); else if (q.length === 4) c.quadraticCurveTo(...q); else c.bezierCurveTo(...q); });
  if (close) c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (w) { c.lineWidth = w; c.strokeStyle = colour; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
}
const oval = (c, x, y, rx, ry, o) => pen(c, [[x - rx, y], [x - rx, y - ry * 1.33, x + rx, y - ry * 1.33, x + rx, y], [x + rx, y + ry * 1.33, x - rx, y + ry * 1.33, x - rx, y]], { ...o, close: true });

// ---- the mouth ----
// w, h: size of the opening. smile: corners up. teeth, tongue: 0 to 1. round: lips pushed forward.
const MOUTHS = {
  rest: { w: 92, h: 0, smile: 1, teeth: 0, tongue: 0, round: 0 }, M: { w: 74, h: 1, smile: 0.25, teeth: 0, tongue: 0, round: 0 }, A: { w: 98, h: 82, smile: 0.35, teeth: 0.7, tongue: 1, round: 0 }, a: { w: 86, h: 48, smile: 0.35, teeth: 0.8, tongue: 0.7, round: 0 },
  E: { w: 116, h: 40, smile: 0.6, teeth: 1, tongue: 0.5, round: 0 }, I: { w: 118, h: 27, smile: 0.75, teeth: 1, tongue: 0.2, round: 0 }, O: { w: 62, h: 66, smile: 0, teeth: 0.2, tongue: 0.4, round: 1 }, U: { w: 42, h: 38, smile: 0, teeth: 0, tongue: 0.1, round: 1 },
  F: { w: 82, h: 17, smile: 0.3, teeth: 1, tongue: 0, round: 0 }, L: { w: 88, h: 34, smile: 0.4, teeth: 0.8, tongue: 1, round: 0 }, S: { w: 100, h: 19, smile: 0.5, teeth: 1, tongue: 0, round: 0 }, K: { w: 88, h: 30, smile: 0.35, teeth: 0.6, tongue: 0.4, round: 0 }, R: { w: 70, h: 30, smile: 0.1, teeth: 0.5, tongue: 0.4, round: 0.5 },
};
// Hindi letters are written the way they sound, so the mouth can be read straight from the script
const HINDI = { 'प': 'M', 'फ': 'F', 'ब': 'M', 'भ': 'M', 'म': 'M', 'व': 'F', 'क': 'K', 'ख': 'K', 'ग': 'K', 'घ': 'K', 'ह': 'K', 'च': 'S', 'छ': 'S', 'ज': 'S', 'झ': 'S', 'श': 'S', 'ष': 'S', 'स': 'S', 'ट': 'L', 'ठ': 'L', 'ड': 'L', 'ढ': 'L', 'ण': 'L', 'त': 'L', 'थ': 'L', 'द': 'L', 'ध': 'L', 'न': 'L', 'ल': 'L', 'र': 'R', 'य': 'I' };
const VOWEL = { 'ा': 'A', 'ि': 'I', 'ी': 'I', 'ु': 'U', 'ू': 'U', 'े': 'E', 'ै': 'E', 'ो': 'O', 'ौ': 'O', 'ॉ': 'O', 'ृ': 'I' }, ALONE = { 'अ': 'a', 'आ': 'A', 'इ': 'I', 'ई': 'I', 'उ': 'U', 'ऊ': 'U', 'ए': 'E', 'ऐ': 'E', 'ओ': 'O', 'औ': 'O', 'ऑ': 'O' };
const SPELT = { DNS: 'L I E L E S', URL: 'I U A R E L', App: 'a M', '500': 'A' }, LATIN = [[/^(oo|ou|ew)/, 'U'], [/^(ee|ea|ie|y$)/, 'I'], [/^(ai|ay|ei)/, 'E'], [/^(sh|ch|th)/, 'S'], [/^ph/, 'F'], [/^(ow|oa)/, 'O'], [/^a/, 'a'], [/^e$/, ''], [/^e/, 'E'], [/^[iy]/, 'I'], [/^o/, 'O'], [/^u/, 'a'], [/^[mbp]/, 'M'], [/^[fv]/, 'F'], [/^w/, 'U'], [/^[szcjx]/, 'S'], [/^r/, 'R'], [/^[kgqh]/, 'K'], [/^[ldnt]/, 'L']];
function shapesOf(word) {
  const w = word.replace(/[^\p{L}\p{M}\d]/gu, ''); if (SPELT[w]) return SPELT[w].split(' ');
  if (/[\u0900-\u097f]/.test(w)) {
    const l = [...w.normalize('NFC').replace(/[\u093c\u0901\u0902]/g, '')], out = [];
    l.forEach((x, i) => { if (ALONE[x]) out.push(ALONE[x]); else if (VOWEL[x]) out.push(VOWEL[x]); else if (HINDI[x]) { out.push(HINDI[x]); const n = l[i + 1]; if (n && !VOWEL[n] && n !== '\u094d') out.push('a'); } }); return out;
  }
  const out = []; let s = w.toLowerCase(); while (s) { const r = LATIN.find(([x]) => x.test(s)), n = r ? r[0].exec(s)[0].length : 1; if (r?.[1] && r[1] !== out.at(-1)) out.push(r[1]); s = s.slice(n); } return out;
}
/** words: [{ t, e, speak }] -> what the mouth does and when: [{ t, m }] */
export function mouthTrack(words) {
  const keys = [{ t: 0, m: 'rest' }];
  words.forEach((w, i) => {
    const found = shapesOf(w.speak), s = found.length ? found : ['a', 'E'], weight = s.map(x => ('AaEIOU'.includes(x) ? 1.7 : 0.8)), all = weight.reduce((a, b) => a + b, 0) || 1; let t = w.t;
    s.forEach((m, k) => { keys.push({ t, m }); t += ((w.e - w.t) * weight[k]) / all; });
    if (!words[i + 1] || words[i + 1].t - w.e > 0.16) keys.push({ t: w.e, m: 'rest' });
  });
  return keys;
}
/** The mouth at a moment: a mix of the shapes around it, opened as far as the voice is loud. It leads the sound a little, as real mouths do. */
export function mouthAt(track, loud, time) {
  const t = time + 0.045, out = { w: 0, h: 0, smile: 0, teeth: 0, tongue: 0, round: 0 }, half = 0.055; let sum = 0;
  for (let i = 0; i < track.length; i++) { const a = track[i].t, b = track[i + 1]?.t ?? 1e9; if (b < t - half) continue; if (a > t + half) break; const k = Math.min(b, t + half) - Math.max(a, t - half); if (k <= 0) continue; sum += k; for (const p in out) out[p] += MOUTHS[track[i].m][p] * k; }
  for (const p in out) out[p] /= sum || 1; out.h *= clamp(0.22 + loud ** 0.7 * 1.1, 0, 1.2); return out;
}
function mouth(c, m, x, y) {
  c.save(); c.translate(x, y); c.scale(1.22, 1.22); const w = m.w / 2, h = m.h, up = m.smile * 16;
  if (h < 5) { pen(c, [[-w, -up], [-w * 0.5, 10 + up * 0.5, w * 0.5, 10 + up * 0.5, w, -up]], { w: 12 }); c.restore(); return; }
  const shape = () => { c.beginPath(); c.moveTo(-w, -up * 0.8); c.bezierCurveTo(-w * 0.6, -up * 0.3 - h * 0.28 * (0.5 + m.round), w * 0.6, -up * 0.3 - h * 0.28 * (0.5 + m.round), w, -up * 0.8); c.bezierCurveTo(w * (0.95 + m.round * 0.15), h * 0.95, -w * (0.95 + m.round * 0.15), h * 0.95, -w, -up * 0.8); c.closePath(); };
  shape(); c.fillStyle = '#571d30'; c.fill(); c.save(); c.clip();
  if (m.tongue > 0.05) { c.fillStyle = '#f0788c'; c.beginPath(); c.ellipse(0, h * 0.82, w * 0.68, h * 0.36 * m.tongue, 0, 0, 7); c.fill(); }
  if (m.teeth > 0.05) { c.fillStyle = PAPER; c.beginPath(); c.roundRect(-w * 0.86, -up - h * 0.5, w * 1.72, up * 0.62 + h * 0.5 + Math.min(17, 5 + h * 0.2) * m.teeth, 7); c.fill(); }
  c.restore(); shape(); c.lineWidth = 10; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.restore();
}

// ---- hands ----
function hand(c, h, side) {
  c.save(); c.translate(h.x, h.y); c.rotate(h.turn ?? 0); c.scale(side, 1); const o = { w: 9, fill: PAPER }, kind = h.kind ?? 'open';
  const finger = (a, len, w = 25) => { c.save(); c.rotate(a); c.beginPath(); c.roundRect(-w / 2, -len, w, len, w / 2); c.fillStyle = PAPER; c.fill(); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.restore(); };
  if (kind === 'open') { finger(-0.52, 73); finger(-0.12, 82); finger(0.28, 76); finger(1.25, 62); }
  if (kind === 'point') { finger(0, 98); finger(1.15, 50); }
  if (kind === 'thumb') { finger(0.15, 80, 30); }
  oval(c, 0, 0, 36, 34, o);
  if (kind === 'open') { c.fillStyle = PAPER; c.beginPath(); c.arc(0, -9, 27, 0, 7); c.fill(); } // the fingers grow out of the palm
  if (kind !== 'open') for (const k of [-12, 3, 17]) pen(c, [[-20, k], [-4, k + 2]], { w: 6 });
  c.restore();
}
function arm(c, from, h, side) {
  const dx = h.x - from[0], dy = h.y - from[1], far = Math.hypot(dx, dy), slack = Math.max(24, 300 - far) * 0.62, nx = -dy / (far || 1), ny = dx / (far || 1), s = side * (nx * side > 0 ? 1 : -1), mid = [from[0] + dx / 2 + nx * slack * s * side, from[1] + dy / 2 + ny * slack * s * side + 14];
  for (const [w, colour] of [[45, INK], [27, '#2f6fe0']]) { c.beginPath(); c.moveTo(...from); c.quadraticCurveTo(...mid, h.x, h.y); c.lineWidth = w; c.strokeStyle = colour; c.lineCap = 'round'; c.stroke(); }
}

export function draw(c, p) {
  boil = Math.floor(p.t * 6); const lit = p.lit ?? 1, glass = blend('#59617d', '#ffdf6b', lit), q = p.squash ?? 0;
  c.save(); c.translate(p.x, p.y); c.scale(p.size, p.size);
  // the light it gives
  if (lit > 0.05) { const g = c.createRadialGradient(0, 0, 120, 0, 0, 470); g.addColorStop(0, `rgba(255,214,80,${0.5 * lit})`); g.addColorStop(1, 'rgba(255,214,80,0)'); c.fillStyle = g; c.fillRect(-480, -480, 960, 960); }
  // body
  c.save(); c.scale(1 + q * 0.5, 1 - q * 0.3);
  pen(c, [[-98, 318], [-150, 330, -168, 420, -176, 900], [176, 900], [168, 420, 150, 330, 98, 318]], { fill: '#2f6fe0', close: true });
  pen(c, [[-60, 316], [-40, 362, 40, 362, 60, 316]], { fill: '#1f4fae', w: 9 }); pen(c, [[-34, 352], [-38, 410]], { w: 7, colour: PAPER }); pen(c, [[34, 352], [38, 410]], { w: 7, colour: PAPER });
  c.font = "800 62px 'Shantell Sans Variable'"; c.textAlign = 'center'; c.fillStyle = PAPER; c.fillText('</>', 0, 500);
  if (p.tie > 0) { c.save(); c.translate(0, 336); c.scale(p.tie, p.tie); pen(c, [[-20, 0], [20, 0], [13, 32], [30, 132], [0, 164], [-30, 132], [-13, 32]], { fill: '#e4443f', close: true, w: 9 }); pen(c, [[-13, 32], [13, 32]], { w: 8 }); c.restore(); }
  c.restore();
  const under = [], over = []; for (const [h, side] of [[p.left, -1], [p.right, 1]]) (h.front ? over : under).push([h, side]);
  const limbs = l => { for (const [h, side] of l) { arm(c, [side * 138, 388], h, side); hand(c, h, side); } }; limbs(under);
  // head: the screw, then the glass
  c.save(); c.translate(0, 300); c.rotate(p.tilt ?? 0); c.translate(0, -300); c.scale(1 + q, 1 - q); c.translate(0, q * 200);
  pen(c, [[-88, 214], [-84, 316], [-40, 340, 40, 340, 84, 316], [88, 214]], { fill: '#c9cfdd', close: true }); pen(c, [[-90, 246], [0, 262, 88, 242]], { w: 11 }); pen(c, [[-86, 284], [0, 302, 86, 280]], { w: 11 });
  pen(c, [[-92, 216], [-92, 146, -202, 100, -202, -8], [-202, -122, -112, -196, 0, -196], [112, -196, 202, -122, 202, -8], [202, 100, 92, 146, 92, 216]], { fill: glass, close: true, w: 15 });
  c.save(); c.globalAlpha = 0.55 + 0.35 * lit; pen(c, [[-152, -44], [-146, -104, -108, -138, -66, -148]], { w: 15, colour: '#fffbe6' }); c.restore();
  // eyes
  const [lx, ly] = p.look ?? [0, 0], lids = p.lids ?? 1;
  for (const s of [-1, 1]) {
    const x = s * 72 + lx * 9, y = -34 + ly * 5, open = clamp(Array.isArray(lids) ? lids[s < 0 ? 0 : 1] : lids, 0, 1.25);
    if (open < 0.14) pen(c, [[x - 36, y + 4], [x, y + 20, x + 36, y + 4]], { w: 12 });
    else { c.save(); c.beginPath(); c.ellipse(x, y, 40, 48 * open, 0, 0, 7); c.fillStyle = PAPER; c.fill(); c.save(); c.clip(); c.fillStyle = INK; c.beginPath(); c.ellipse(x + lx * 17, y + ly * 17, 23, 25, 0, 0, 7); c.fill(); c.fillStyle = PAPER; c.beginPath(); c.arc(x + lx * 17 - 8, y + ly * 17 - 10, 7.5, 0, 7); c.fill(); c.restore(); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.restore(); }
    const b = Array.isArray(p.brow) ? p.brow[s < 0 ? 0 : 1] : p.brow ?? 0, tilt = -(p.browTilt ?? 0) * s, by = -102 - b * 24; pen(c, [[x - 36, by + tilt * -15 + 5], [x, by - 11, x + 36, by + tilt * 15 + 5]], { w: 13 });
  }
  if (lit > 0.5) { c.fillStyle = 'rgba(240,120,100,.34)'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 124 + lx * 5, 36, 25, 15, 0, 0, 7); c.fill(); } }
  mouth(c, p.mouth, lx * 9, 62 + ly * 5); c.restore();
  limbs(over); c.restore();
}
export { INK, PAPER, back, blend, clamp, ease, mix, oval, pen, rand, spring, wob };
