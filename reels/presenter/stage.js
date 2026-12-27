// Runs inside the page of a Reel (tell.mjs), after rig.js and act.js: the light behind the presenter, the presenter, and his place on the cover.
const BULB_AT = { x: 540, y: 1475, size: 0.7 };
function bulbCanvas(parent) { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; c.className = 'bulb'; parent.prepend(c); return c.getContext('2d'); }
function rays(c, t) {
  const { x, y } = BULB_AT, g = c.createRadialGradient(x, y, 80, x, y, 900); g.addColorStop(0, '#ffe98f'); g.addColorStop(1, 'rgba(255,233,143,0)'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920);
  c.save(); c.translate(x, y); c.rotate(t * 0.05); c.fillStyle = 'rgba(255,212,69,.2)'; for (let i = 0; i < 14; i++) { c.rotate(Math.PI / 7); c.beginPath(); c.moveTo(-26, -200); c.lineTo(26, -200); c.lineTo(160, -1800); c.lineTo(-160, -1800); c.fill(); } c.restore();
}
function presenter(words, loud) {
  const c = bulbCanvas(document.body), at = t => { const x = Math.max(0, t * 100), i = Math.floor(x), a = loud[i] ?? 0; return a + ((loud[i + 1] ?? 0) - a) * (x - i); }, pose = acting(words, at);
  return t => { const p = pose(t); c.clearRect(0, 0, 1080, 1920); rays(c, t); draw(c, { ...p, ...BULB_AT, y: BULB_AT.y - p.hop }); };
}
// On the cover he looks at the title and points at it
const coverBulb = parent => draw(bulbCanvas(parent), { x: 250, y: 1560, size: 0.8, t: 1, lit: 1, mouth: { w: 124, h: 84, smile: 1, teeth: 1, tongue: 1, round: 0 }, look: [0.35, -0.8], lids: 1.1, brow: 1.2, tilt: 0.06, left: { x: -240, y: 400, kind: 'open', turn: -2.1 }, right: { x: 292, y: 20, kind: 'point', turn: 0.1 }, squash: 0 });
