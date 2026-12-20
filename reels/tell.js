// Runs inside the page: helpers for a narrated story. Everything happens on the word that names it.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CUES = [], tl = gsap.timeline({ paused: true }), world = $('#world'), cue = (t, kind, x = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), kind, ...x });
const bare = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');
// When a word is said: at('list', 1) is the first "list" in scene 1, at('list', 1, 2) the second
function at(word, scene, nth = 1) { const w = WORDS.filter(x => x.scene === scene && bare(x.w) === word)[nth - 1]; if (!w) throw new Error(`"${word}" is not said in scene ${scene}`); return w.t; }
// When to change the picture: after the scene's last word has landed, and before the next one starts
const turn = scene => WORDS.findLast(x => x.scene === scene - 1).e + 0.3;
function make(html, x, y, w, h, cls = '', parent = world) { const el = document.createElement('div'); el.className = `it ${cls}`; el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;${h ? `height:${h}px;` : ''}`; el.innerHTML = html; parent.append(el); return el; }
const pop = (el, t, sound = 'pop') => { tl.fromTo(el, { scale: 0, rotation: -8 }, { scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(1.9)' }, t); if (sound) cue(t, sound); return el; };
const fade = (el, t, d = 0.35) => tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: d }, t);
const gone = (el, t, d = 0.3) => tl.to(el, { opacity: 0, scale: 0.8, duration: d, ease: 'power2.in' }, t);
const nod = (el, t, n = 3, a = 4) => tl.to(el, { rotation: a, duration: 0.12, yoyo: true, repeat: n * 2 - 1, ease: 'sine.inOut' }, t);
function pen(d, x, y, w, h, t, dur, colour = '#d22f4d', width = 12, parent = world) { // a pen line; d uses pixels inside the box
  const el = make(`<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%;overflow:visible">${[d].flat().map(p => `<path d="${p}" pathLength="1" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 2" stroke-dashoffset="1.02"/>`).join('')}</svg>`, x, y, w, h, 'line', parent), p = $$('path', el);
  gsap.set(el, { opacity: 0 }); tl.set(el, { opacity: 1 }, t); p.forEach((q, i) => tl.to(q, { strokeDashoffset: 0, duration: dur / p.length, ease: 'power1.inOut' }, t + (i * dur) / p.length)); cue(t, 'pencil', { d: dur }); return el;
}
const tap = (x, y, t) => { const d = make('', x - 45, y - 45, 90, 90, 'tap'); tl.fromTo(d, { opacity: 0, scale: 1.6 }, { opacity: 0.55, scale: 0.8, duration: 0.25, ease: 'power2.in' }, t - 0.25); tl.to(d, { opacity: 0, scale: 1.5, duration: 0.3 }, t); cue(t, 'key'); };
const photoArt = (sky, hill) => `<svg viewBox="0 0 100 100" style="width:100%;height:100%;display:block"><rect width="100" height="100" fill="${sky}"/><circle cx="72" cy="28" r="12" fill="#fff6c9" stroke="#23283a" stroke-width="4"/><path d="M-5 92 L30 45 L52 72 L70 52 L105 96 V105 H-5 Z" fill="${hill}" stroke="#23283a" stroke-width="5" stroke-linejoin="round"/></svg>`;

// Every story ends the same way: the next topic, a reason to follow, and the website. The last scene's words set the timing.
function nextUp() {
  const n = WORDS.at(-1).scene, t = turn(n), end = make('', 0, 0, 1080, 1920, 'part nextup'), say = w => WORDS.find(x => x.scene === n && bare(x.w) === w)?.t;
  end.style.zIndex = 10; tl.fromTo(end, { y: 1990 }, { y: 0, duration: 0.5, ease: 'expo.out' }, t); cue(t, 'whoosh'); tl.to('#title', { opacity: 0, duration: 0.15 }, t);
  const card = make(`<em>${NEXT.label ?? 'Next video'}</em><div class="arts">${NEXT.art.map(a => `<span>${ART[a]}</span>`).join('')}</div><p>${NEXT.title}</p>`, 90, 270, 900, 0, 'card', end); tl.fromTo(card, { scale: 0.7, rotation: -5 }, { scale: 1, rotation: -1.2, duration: 0.5, ease: 'back.out(1.8)' }, t + 0.25); cue(t + 0.3, 'pop');
  $$('.arts span', card).forEach((a, i) => { tl.fromTo(a, { scale: 0 }, { scale: 1, duration: 0.4, ease: 'back.out(2)' }, t + 0.6 + i * 0.18); cue(t + 0.6 + i * 0.18, 'pop', { n: i }); });
  const f = say('follow') ?? t + 4, w = say('website') ?? f + 4, b = make('<b>Follow</b> @techinsketches', 130, 930, 820, 0, 'follow', end); pop(b, f - 0.15, 'ding'); tap(330, 990, f + 0.75); tl.to(b, { scale: 0.94, duration: 0.1, yoyo: true, repeat: 1 }, f + 0.75); tl.set($('b', b), { textContent: 'Following', backgroundColor: '#76dba4', color: '#23283a' }, f + 0.85);
  const s = make('techinsketches.pages.dev', 130, 1075, 820, 0, 'site', end); pop(s, w - 0.35); nod(s, w + 0.2, 3, 2);
  return WORDS.at(-1).e + 1.1;
}

// Subtitles: short phrases, with the word being said marked
function subtitles() {
  const box = $('#subs'), phrases = []; let now = [];
  WORDS.forEach((w, i) => { now.push(w); const last = WORDS[i + 1], end = /[.,?!]$/.test(w.w); if (!last || last.scene !== w.scene || (end && now.length > 1) || now.length >= 6 || (now.length >= 4 && last && /[.,?!]$/.test(last.w) === false && WORDS[i + 2] && now.length + 3 > 6 && !end)) { phrases.push(now); now = []; } });
  phrases.forEach((p, i) => {
    const el = document.createElement('p'); el.innerHTML = p.map(w => `<span>${w.w}</span>`).join(' '); box.append(el);
    const from = Math.max(0, p[0].t - 0.08), to = phrases[i + 1] ? Math.min(phrases[i + 1][0].t - 0.08, p.at(-1).e + 0.9) : p.at(-1).e + 0.4; gsap.set(el, { opacity: 0 }); tl.set(el, { opacity: 1 }, from); tl.set(el, { opacity: 0 }, to);
    $$('span', el).forEach((s, k) => { tl.set(s, { className: 'on' }, p[k].t); tl.set(s, { className: 'said' }, p[k + 1] ? p[k + 1].t : to); });
  });
}
