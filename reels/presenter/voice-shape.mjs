// What the presenter's mouth needs from a recording: how loud it is, and how each word is spoken.
/** How loud a 16 bit mono WAV is, a hundred times a second, 0 to 1. In a silent test voice every word counts as said. */
export function loudness(wav, words) {
  const from = wav.indexOf('data') + 8, pcm = new Int16Array(wav.buffer.slice(wav.byteOffset + from, wav.byteOffset + wav.length - ((wav.length - from) & 1))), step = wav.readUInt32LE(24) / 100;
  const raw = Array.from({ length: Math.floor(pcm.length / step) }, (_, k) => { let n = 0; for (let i = Math.floor(k * step); i < (k + 1) * step; i++) n += (pcm[i] ?? 0) ** 2; return Math.sqrt(n / step); }), top = [...raw].sort((a, b) => a - b)[Math.floor(raw.length * 0.93)];
  return top > 20 ? raw.map((_, i) => +Math.min(1, ((raw[i - 1] ?? 0) + raw[i] * 2 + (raw[i + 1] ?? 0)) / 4 / top).toFixed(3)) : raw.map((_, i) => (words.some(w => i / 100 >= w.t && i / 100 < w.e) ? 0.75 : 0));
}
/** The words with their spoken spelling, which has as many words as the shown one. If not, the shown word is used. */
export function spoken(story, words) { const s = story.scenes.flatMap(x => (x.speak ?? x.say).trim().split(/\s+/)); return words.map((w, i) => ({ ...w, speak: s.length === words.length ? s[i] : w.w })); }
