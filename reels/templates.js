// Runs inside the page: turns a story's data into moving drawings, so a new Reel needs no new code.
// Every scene names a template in `show.kind`. Each thing appears on its `cue`, a word the voice says in that scene.
const TOP = 400, BOTTOM = 1180, LEFT = 60, WIDE = 960, COLOURS = ['#86c0ff', '#ffd445', '#bda3ff', '#76dba4', '#ffb066', '#ff98aa'];
const safe = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const wordsIn = s => WORDS.filter(w => w.scene === s), starts = s => wordsIn(s)[0].t, ends = s => wordsIn(s).at(-1).e;
// When scene s may start drawing. The first one waits about a second, while the hook question pops in: people decide in one or two.
const ZOOM = [1.04, 1.08]; // every scene: drawn in 60-1020 x 400-1180, shown bigger. Over 1.08 the sides touch the edge
const HOOK = 1.0, opens = s => (s ? starts(s) : Math.min(Math.max(HOOK, cueTime(0, STORY.scenes[0].show.items?.[0] ?? STORY.scenes[0].show.a ?? STORY.scenes[0].show.center) ?? HOOK), 2));
function cueTime(s, item) { const word = bare(String(item?.cue ?? '').split(/\s+/)[0]), hit = word && wordsIn(s).find(w => bare(w.w) === word); return hit ? hit.t - 0.1 : null; }
// The moment of item i of n: the first at once, so no scene starts empty; the others on their cue word, or at an even share of the scene
function moment(s, item, i, n) {
  const a = opens(s), z = ends(s); if (!i) return a + 0.1;
  return Math.min(Math.max(cueTime(s, item) ?? a + ((z - a) * 0.8 * i) / Math.max(1, n), a + 0.35), z - 0.35);
}
// Text in a box of a fixed size. fitAll() makes it smaller until it fits.
const text = (t, x, y, w, h, size, cls = '', parent = world) => { const el = make(`<span>${safe(t)}</span>`, x, y, w, h, `fit ${cls}`, parent); el.style.fontSize = `${size}px`; return el; };
const FIT = [];
window.fitAll = () => {
  for (const el of $$('.fit, #title, #cover h1')) {
    const h1 = el.tagName === 'H1', inner = h1 ? el : el.firstElementChild, cs = getComputedStyle(el), wide = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), high = el.id === 'title' ? 90 : h1 ? 560 : el.clientHeight; let size = parseFloat(getComputedStyle(inner).fontSize);
    const tooBig = () => inner.scrollWidth > wide + 1 || inner.offsetWidth > wide + 1 || inner.offsetHeight > high;
    while (tooBig() && size > 26) { size -= 2; inner.style.fontSize = `${size}px`; }
    if (tooBig()) FIT.push(`"${el.textContent.trim().slice(0, 40)}" does not fit its box`);
  }
  return FIT;
};
window.FIT_PROBLEMS = () => FIT;
const art = (name, x, y, size, parent) => make(`<div class="artbox">${ART[name] ?? ART.bulb}</div>`, x, y, size, size, '', parent);
const grow = (el, t) => { tl.fromTo(el, { scale: 0 }, { scale: 1, duration: 0.4, ease: 'back.out(1.8)' }, t); cue(t, 'pop'); return el; };

const TEMPLATES = {
  // A person with choices around them
  chips(p, s, d) {
    const me = art('person', 415, 600, 250, p), spots = [[60, 420], [700, 420], [60, 660], [700, 660], [60, 900], [700, 900]], n = d.items.length;
    grow(me, opens(s)); d.items.forEach((it, i) => { const [x, y] = spots[i], t = moment(s, it, i, n), el = text(it.text, x, y, 320, 120, 52, 'chip2', p); el.style.background = COLOURS[i % 6]; pop(el, t); tl.to(el, { y: i % 2 ? 12 : -12, duration: 0.7, yoyo: true, repeat: 5, ease: 'sine.inOut' }, t + 0.5); });
    nod(me, opens(s) + 1, 4, 4);
  },
  // What a short name stands for, letter by letter
  letters(p, s, d) {
    const n = d.items.length, h = Math.min(230, (BOTTOM - TOP) / n), b = h - 34;
    d.items.forEach((it, i) => {
      const y = TOP + 20 + i * h, t = moment(s, it, i, n), box = text(it.text[0].toUpperCase(), 120, y, b, b, b * 0.7, 'letter2', p), rest = text(it.text.slice(1), 120 + b + 24, y, 800 - b, b, b * 0.62, 'lft', p);
      box.style.background = COLOURS[i % 6]; pop(box, t); tl.fromTo(rest, { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: 0.3 }, t + 0.15);
    });
  },
  // Two things side by side
  versus(p, s, d) {
    [d.a, d.b].forEach((c, k) => {
      const x = k ? 555 : LEFT, t = moment(s, c, k, 2), card = make('', x, TOP + 20, 465, STORY.wide && Math.max(d.a.points.length, d.b.points.length) < 3 ? 640 : 760, 'panel', p), head = text(c.title, x + 20, TOP + 40, 425, 110, 58, 'head2', p), pic = art(c.icon, x + 142, TOP + 170, 180, p);
      head.style.background = COLOURS[k ? 1 : 0]; pop(card, t, 'thud'); fade(head, t + 0.2); grow(pic, t + 0.3);
      c.points.forEach((q, i) => { const el = text(q.text, x + 25, TOP + 375 + i * 130, 415, 112, 42, 'point2', p); tl.fromTo(el, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3 }, Math.max(t + 0.5, moment(s, q, k * c.points.length + i, 2 * c.points.length))); cue(t + 0.6 + i * 0.2, 'pop', { n: i }); });
    });
    const vs = text('VS', 480, TOP + 200, 120, 120, 52, 'round2', p); pop(vs, moment(s, d.b, 1, 2) - 0.15, 'ding');
  },
  // A path built part by part, such as phone, API, server, database. A flow in the next scene goes on with the same picture.
  flow(p, s, d) {
    const flows = STORY.scenes.filter(x => x.show?.kind === 'flow').map(x => x.show.items.length), rows = Math.ceil(Math.max(...flows) / 2), top = TOP + (BOTTOM - TOP - rows * 270 + 60) / 2, seen = d.seen ?? 0, n = d.items.length;
    const spot = i => { const r = Math.floor(i / 2), right = (i % 2 === 1) !== (r % 2 === 1); return [right ? 610 : LEFT, top + r * 270]; }; // left, right, down, left, down, right
    let last = opens(s);
    d.items.forEach((it, i) => {
      const [x, y] = spot(i), old = i < seen, t = old ? 0 : i === seen && seen ? Math.max(opens(s) + 0.2, moment(s, it, 1, 2)) : moment(s, it, i - seen, n - seen), box = make('', x, y, 410, 210, 'panel', p), pic = art(it.icon, x + 135, y + 18, 118, p), name = text(it.text, x + 14, y + 138, 382, 58, 46, '', p);
      box.style.background = COLOURS[i % 6]; if (!old) { pop(box, t, 'thud'); grow(pic, t + 0.12); fade(name, t + 0.2); last = t; }
      if (i) { const [a, b] = spot(i - 1), down = b !== y, line = down ? ['M20 4 V48 M4 32 L20 50 L36 32', x + 185, b + 212, 40, 54] : x > a ? ['M4 20 H126 M108 4 L128 20 L108 36', a + 415, y + 85, 130, 40] : ['M126 20 H4 M22 4 L2 20 L22 36', x + 415, y + 85, 130, 40]; pen(...line, old ? 0 : Math.max(0, t - 0.15), old ? 0.01 : 0.25, '#23283a', 9, p); }
    });
    // Then a message travels the whole path, so the parts become one thing
    const dot = make('', 0, 0, 44, 44, 'round2', p), go = last + 0.6, each = Math.min(0.35, (ends(s) + 0.2 - go) / Math.max(1, n - 1)); gsap.set(dot, { opacity: 0, zIndex: 9, background: '#d22f4d' });
    if (n > 1 && each > 0.12) { const mid = i => { const [x, y] = spot(i); return { x: x + 183, y: y + 83 }; }; tl.set(dot, { opacity: 1, ...mid(0) }, go); for (let i = 1; i < n; i++) tl.to(dot, { ...mid(i), duration: each, ease: 'power1.inOut' }, go + (i - 1) * each); tl.to(dot, { opacity: 0, duration: 0.2 }, go + (n - 1) * each); cue(go, 'whoosh'); }
  },
  // A journey in order, with arrows
  steps(p, s, d) {
    const n = d.items.length, h = (BOTTOM - TOP) / n;
    d.items.forEach((it, i) => {
      const y = TOP + i * h + 8, high = h - 50, t = moment(s, it, i, n), row = make('', LEFT, y, WIDE, high, 'panel', p), num = text(String(i + 1), LEFT + 24, y + high / 2 - 46, 92, 92, 54, 'round2', p), pic = art(it.icon, LEFT + 140, y + high / 2 - Math.min(70, high / 2 - 12), Math.min(140, high - 24), p), label = text(it.text, LEFT + 310, y + 10, 620, high - 20, 56, 'lft', p);
      num.style.background = COLOURS[i % 6]; num.style.color = '#23283a'; tl.fromTo([row, num, pic, label], { x: 1050 }, { x: 0, duration: 0.45, ease: 'back.out(1.1)' }, t); cue(t, 'pop', { n: i });
      if (i) pen('M20 2 V34 M4 20 L20 38 L36 20', 520, y - 44, 40, 40, t + 0.1, 0.25, '#23283a', 9, p);
    });
  },
  // Cards with a heading and a few examples
  list(p, s, d) {
    const n = d.items.length, h = Math.min(262, (BOTTOM - TOP) / n);
    d.items.forEach((it, i) => {
      const y = TOP + i * h, high = h - 28, t = moment(s, it, i, n), row = make('', LEFT, y, WIDE, high, 'panel', p), pic = art(it.icon, LEFT + 28, y + high / 2 - Math.min(75, high / 2 - 14), Math.min(150, high - 28), p), tags = (it.tags ?? []).slice(0, 3), title = text(it.text, LEFT + 210, y + 12, 720, tags.length ? high * 0.5 : high - 24, 60, 'lft', p), all = [row, pic, title];
      tl.fromTo(all, { x: 1050 }, { x: 0, duration: 0.45, ease: 'back.out(1.1)' }, t); cue(t, 'whoosh');
      tags.forEach((g, k) => { const el = text(g, LEFT + 210 + k * 240, y + 14 + high * 0.5, 226, high * 0.38, 38, 'tag2', p); el.style.background = COLOURS[(i + 1) % 6]; pop(el, t + 0.45 + k * 0.2); });
    });
  },
  // One or two numbers
  stat(p, s, d) {
    const n = d.items.length;
    d.items.forEach((it, i) => {
      const y = n === 1 ? 520 : TOP + 20 + i * 390, t = moment(s, it, i, n), num = text(it.value, LEFT, y, 520, 220, 210, 'lft num2', p), lab = text(it.text, LEFT, y + 225, 600, 120, 46, 'lft', p);
      num.style.color = ['#1f5cc7', '#178a55'][i % 2]; pop(num, t, 'ding'); fade(lab, t + 0.25);
const times = /^(\d+(?:\.\d+)?)x\+?$/i.exec(it.value)?.[1]; // "19x" gets two bars drawn to scale: before and now
      if (times >= 1) [1 / times, 1].forEach((k, j) => { const high = Math.max(10, 290 * k), bar = make('', 730 + j * 130, y + 320 - high, 100, high, 'barr', p); bar.style.background = COLOURS[j ? i + 2 : 0]; tl.fromTo(bar, { scaleY: 0 }, { scaleY: 1, duration: 0.45, ease: 'power2.out' }, t + 0.2 + j * 0.3); });
    });
  },
  // Code, line by line
  code(p, s, d) {
    const lines = d.lines, wide = Math.max(...lines.map(l => l.length)), size = Math.min(54, Math.floor(860 / (wide * 0.602))), h = lines.length * size * 1.6 + 80, y = Math.max(TOP + 20, (TOP + BOTTOM) / 2 - h / 2 - (d.label ? 60 : 0));
    const card = make(lines.map(l => `<i>${safe(l) || ' '}</i>`).join(''), LEFT, y, WIDE, h, 'code2', p); card.style.fontSize = `${size}px`; pop(card, opens(s), 'thud');
    $$('i', card).forEach((l, i) => { const t = opens(s) + 0.4 + (Math.min(4, ends(s) - opens(s) - 1) * i) / lines.length; tl.fromTo(l, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.35, ease: 'none' }, t); });
    if (d.label) pop(text(d.label, 160, y + h + 34, 760, 100, 48, 'tag2 key2', p), ends(s) - Math.min(2, (ends(s) - starts(s)) / 2));
  },
  // Stairs: where to start and where it leads
  ladder(p, s, d) {
    const n = d.items.length, w = WIDE / n;
    d.items.forEach((it, i) => { const h = 190 + (570 * (i + 1)) / n - 190 / n, x = LEFT + i * w, t = moment(s, it, i, n), stair = make('', x, BOTTOM - h, w, h, 'stair', p); stair.style.background = COLOURS[(i + 3) % 6]; pop(stair, t, 'thud'); fade(text(it.text, x + 14, BOTTOM - h + 14, w - 28, Math.min(h - 28, 170), 46, '', p), t + 0.2); });
    const h0 = 190 + 570 / n - 190 / n, me = art('person', LEFT + w / 2 - 85, BOTTOM - h0 - 178, 170, p); tl.fromTo(me, { opacity: 0, x: -200 }, { opacity: 1, x: 0, duration: 0.5 }, opens(s) + 0.1); nod(me, ends(s) - 1.2, 3, 5);
  },
  // One thing in the middle, and what it is connected to
  map(p, s, d) {
    const spots = [[LEFT, TOP + 10], [680, TOP + 10], [LEFT, 950], [680, 950]], n = d.items.length, c = text(d.center.text, 360, 660, 360, 220, 60, 'hub2', p); pop(c, moment(s, d.center, 0, n + 1), 'thud');
    d.items.forEach((it, i) => { const [x, y] = spots[i], t = Math.max(opens(s) + 0.4, moment(s, it, i + 1, n + 1)), up = y < 700, left = x < 400; pen(`M${left ? 4 : 116} ${up ? 4 : 66} L${left ? 116 : 4} ${up ? 66 : 4}`, left ? 350 : 620, up ? 605 : 885, 120, 70, t, 0.25, '#23283a', 9, p); grow(art(it.icon, x + 100, y, 140, p), t + 0.1); const el = text(it.text, x, y + 146, 340, 80, 44, 'point2', p); el.style.background = COLOURS[i % 6]; pop(el, t + 0.2); });
  },
  // Words to copy, such as a line of a better answer: a big card, typed word by word as the voice reaches it
  quote(p, s, d) {
    const card = make('', LEFT, TOP + 40, WIDE, 560, 'panel y', p), el = text(d.text, LEFT + 50, TOP + 100, WIDE - 100, 440, 84, 'lft', p), me = art('person', LEFT + 30, TOP + 620, 160, p), t = moment(s, d, 1, 2);
    el.firstElementChild.innerHTML = safe(d.text).split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    const words = $$('.w', el), gap = Math.min(0.2, Math.max(0.06, ((ends(s) - t) * 0.6) / words.length));
    pop(card, opens(s), 'thud'); grow(me, opens(s) + 0.15); nod(me, opens(s) + 1, 4, 4);
    tl.fromTo(words, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.18, stagger: gap }, t);
  },
  // One drawing and one short line
  big(p, s, d) {
    const pic = art(d.icon, 365, TOP + 50, 350, p); grow(pic, opens(s)); nod(pic, opens(s) + 1.2, 3, 5);
    pop(text(d.label, 110, 870, 860, 220, 78, 'tag2 key2', p), moment(s, d, 1, 3));
  },
  // A number that runs from where it was to where it ends, and a bar that keeps to scale.
  // It is there before the last word is over, so the real number is what people see. The empty sign after each value stops GSAP from reading "4.0" as 4.
  count(p, s, d) {
    const parts = d.items.map(it => /^([₹$]?)([\d,]+(?:\.\d+)?)(.*)$/.exec(it.value.trim())), [a, b] = parts.map(m => parseFloat(m[2].replace(/,/g, ''))), commas = parts.some(m => m[2].includes(',')), dots = Math.max(...parts.map(m => (m[2].split('.')[1] ?? '').length));
    const written = v => `${parts[0][1]}${commas ? v.toLocaleString('en-IN', { minimumFractionDigits: dots, maximumFractionDigits: dots }) : v.toFixed(dots)}${parts[0][3]}\u200b`, wide = v => Math.max(16, (WIDE - 18) * v / Math.max(a, b));
    const t0 = opens(s) + 0.1, done = ends(s) - 0.4, t = Math.max(t0 + 0.4, Math.min(moment(s, d.items[1], 1, 2), done - 0.7)), run = Math.max(0.4, Math.min(0.9, done - t)), longest = [a, b].map(written).sort((x, y) => y.length - x.length)[0];
    pop(text(d.label, 140, TOP + 10, 800, 100, 52, 'tag2 key2', p), t0);
    // Sized for the longest value, so the number never changes size while it runs
    const num = text(longest, 125, TOP + 140, 830, 280, 220, 'num2', p), inner = num.firstElementChild; num.style.color = '#1f5cc7'; pop(num, t0 + 0.1, 'thud');
    tl.set(inner, { textContent: written(a) }, 0); for (let k = 1; k <= 24; k++) tl.set(inner, { textContent: written(k === 24 ? b : a + (b - a) * (1 - (1 - k / 24) ** 2)) }, t + (run * k) / 24);
    fade(make('', LEFT, TOP + 470, WIDE, 120, 'panel', p), t0); const bar = make('', LEFT + 9, TOP + 479, wide(a), 102, '', p); bar.style.background = COLOURS[0]; bar.style.borderRadius = '16px';
    tl.fromTo(bar, { scaleX: 0, transformOrigin: '0 50%' }, { scaleX: 1, duration: 0.4, ease: 'power2.out' }, t0 + 0.1); tl.to(bar, { width: wide(b), backgroundColor: COLOURS[1], duration: run, ease: 'power2.out' }, t); cue(t, 'whoosh');
    const [was, now] = d.items.map(it => text(it.text, LEFT, TOP + 620, WIDE, 120, 60, '', p)); fade(was, t0 + 0.25); tl.to(was, { opacity: 0, duration: 0.15 }, t); fade(now, t + 0.3); tl.to(num, { scale: 1.12, duration: 0.14, yoyo: true, repeat: 1 }, t + run); cue(t + run, 'ding');
  },
  // One thing that opens into the parts inside it. Closed first; each part rises to its place when it is named
  layers(p, s, d) {
    const n = d.items.length, gap = Math.min(200, 620 / n), top = TOP + 150 + (620 - gap * n) / 2;
    pop(text(d.label, 140, TOP + 10, 800, 100, 56, 'tag2 key2', p), opens(s) + 0.1);
    d.items.map((it, i) => {
      const y = top + i * gap, shut = top + (gap * (n - 1)) / 2 + (i - (n - 1) / 2) * 26, t = Math.max(opens(s) + 0.5, moment(s, it, i + 1, n + 1)), slab = make('', LEFT + 60, y, 400, 120, 'panel', p), pic = art(it.icon, LEFT + 210, y + 10, 100, p), name = text(it.text, 640, y + 5, 380, 110, 50, 'lft', p);
      slab.style.background = COLOURS[i % 6]; for (const el of [slab, pic]) gsap.set(el, { zIndex: n - i }); gsap.set(slab, { skewX: -24 });
      tl.fromTo([slab, pic], { y: shut - y, opacity: 0 }, { opacity: 1, duration: 0.25 }, opens(s) + 0.1); tl.to([slab, pic], { y: 0, duration: 0.45, ease: 'back.out(1.5)' }, t); cue(t, 'pop', { n: i });
      pen('M4 20 H84', 545, y + 40, 90, 40, t + 0.25, 0.15, '#23283a', 8, p); fade(name, t + 0.3);
    });
  },
};

// The first seconds: the question from the cover, big, with its drawings. It is there from the very first frame.
function hook() {
  const t = opens(0), p = make('', 0, 0, 1080, 1920, 'part'), a = STORY.cover.art, size = 230, gap = (1080 - size * a.length) / (a.length + 1), line = text('', LEFT, TOP + 10, WIDE, 440, 118, 'hook2', p);
  line.firstElementChild.innerHTML = safe(STORY.cover.title).replace(/==(.+?)==/, '<mark>$1</mark>'); tl.fromTo(line, { scale: 1.12, y: 40 }, { scale: 1, y: 0, duration: 0.35, ease: 'power3.out' }, 0);
  a.forEach((n, i) => { const el = art(n, gap + i * (size + gap), 900, size, p); tl.fromTo(el, { scale: 0, rotation: i % 2 ? 12 : -12 }, { scale: 1, rotation: 0, duration: 0.4, ease: 'back.out(2)' }, 0.05 + i * 0.1); nod(el, 1.2 + i * 0.25, 2, i % 2 ? 5 : -5); cue(0.05 + i * 0.1, 'pop', { n: i }); });
  if (STORY.series && STORY.series !== 'none') { const el = text(STORY.series, 150, 330, 780, 74, 42, 'round2', p); el.style.borderRadius = '40px'; el.style.padding = '0 30px'; }
  tl.to(p, { y: -60, opacity: 0, scale: 0.94, duration: 0.3, ease: 'power2.in' }, t - 0.3);
}

// How one picture becomes the next. Each scene is { w, p }: p holds the drawing and grows slowly all scene long, w around it is what these moves use.
// The new picture waits unseen until its moment. Every move is over in 0.6 seconds, before the first word of the scene is drawn.
const hidden = o => gsap.set(o.w, { opacity: 0 }), swap = (a, b, t) => { tl.set(a.w, { opacity: 0 }, t); tl.set(b.w, { opacity: 1 }, t); };
const TURNS = {
  slide(a, b, t) { tl.to(a.p, { x: -1150, duration: 0.55, ease: 'power3.inOut' }, t); tl.fromTo(b.p, { x: 1150 }, { x: 0, duration: 0.55, ease: 'power3.inOut' }, t); cue(t, 'whoosh'); },
  // A little late, so that the first thing of the new picture is already there and the screen is never empty
  cut(a, b, t) { t += 0.4; hidden(b); swap(a, b, t); tl.fromTo(b.w, { scale: 1.07, transformOrigin: '540px 800px' }, { scale: 1, duration: 0.2, ease: 'power3.out', immediateRender: false }, t); cue(t, 'key'); },
  'push-up'(a, b, t) { tl.to(a.w, { y: -520, opacity: 0, duration: 0.35, ease: 'power2.in' }, t); tl.fromTo(b.w, { y: 620, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, t + 0.15); cue(t, 'whoosh'); },
  'zoom-through'(a, b, t) {
    hidden(b); tl.to(a.w, { scale: 3, opacity: 0, transformOrigin: '540px 800px', duration: 0.32, ease: 'power2.in' }, t);
    tl.fromTo(b.w, { scale: 0.4, opacity: 0, transformOrigin: '540px 800px' }, { scale: 1, opacity: 1, duration: 0.32, ease: 'power2.out', immediateRender: false }, t + 0.22); cue(t, 'whoosh');
  },
  // The old picture gets a sheet of paper behind it, which turns away around the left edge like a page in a notebook
  'page-turn'(a, b, t) {
    hidden(b); const sheet = make('', 0, 250, 1080, 1040, 'sheet', a.w); a.w.prepend(sheet); gsap.set(sheet, { opacity: 0 }); tl.set(a.w, { zIndex: 7, transformPerspective: 3200, transformOrigin: '0px 770px' }, t); // set here, as the move that brought this picture may have used another middle
    tl.set(sheet, { opacity: 1 }, t); tl.set(b.w, { opacity: 1 }, t); tl.to(a.w, { rotationY: -92, duration: 0.55, ease: 'power1.in' }, t); tl.set(a.w, { opacity: 0 }, t + 0.55); cue(t, 'paper');
  },
  // A thick marker crosses the page: left of it is the new picture, right of it still the old one
  wipe(a, b, t) {
    // The clip and the marker move in step. Below 0 or over 1080 means nothing is cut off yet, or any more.
    const move = { duration: 0.5, ease: 'power1.inOut' }, bar = make('', -190, 300, 150, 900, 'marker'), old = x => `inset(-60px -60px -60px ${x}px)`, fresh = x => `inset(-60px ${1080 - x}px -60px -60px)`;
    hidden(b); tl.set(b.w, { opacity: 1 }, t); tl.fromTo(bar, { x: 0 }, { x: 1470, ...move }, t); cue(t, 'pencil', { d: 0.5 });
    tl.fromTo(a.w, { clipPath: old(-115) }, { clipPath: old(1355), ...move, immediateRender: false }, t); tl.fromTo(b.w, { clipPath: fresh(-115) }, { clipPath: fresh(1355), ...move, immediateRender: false }, t);
    tl.set(a.w, { opacity: 0 }, t + 0.5); tl.set(b.w, { clipPath: 'none' }, t + 0.5);
  },
};

function story() {
  hook(); let last = null;
  STORY.scenes.slice(0, -1).forEach((sc, s) => {
    const w = make('', 0, 0, 1080, 1920, 'part'), p = make('', 0, 0, 1080, 1920, 'part', w), now = { w, p };
    const goesOn = sc.show.kind === 'flow' && sc.show.seen > 0;
    if (last && goesOn) { const t = turn(s); tl.set(last.p, { x: -1150 }, t); tl.fromTo(p, { x: 1150 }, { x: 0, duration: 0.001 }, t); } // the same picture stays and grows
    else if (last) (TURNS[sc.turn] ?? TURNS.slide)(last, now, turn(s));
    TEMPLATES[sc.show.kind](p, s, sc.show); last = now;
    // Bigger than drawn, and a slow push-in all scene long, so the screen is full and never stands still
    const from = goesOn ? ZOOM[1] : ZOOM[0], to = goesOn ? ZOOM[0] : ZOOM[1]; // a picture that goes on starts at the size it had
    tl.fromTo(p, { scale: from, transformOrigin: '540px 800px' }, { scale: to, duration: Math.max(0.5, ends(s) - opens(s) + 0.6), ease: 'none' }, opens(s));
  });
  return nextUp();
}
const coverArt = () => { const a = STORY.cover.art, size = [420, 330, 290][a.length - 1], gap = (1080 - size * a.length) / (a.length + 1); return a.map((n, i) => `<div style="position:absolute;left:${gap + i * (size + gap)}px;top:${130 + (i % 2) * 40}px;width:${size}px;height:${size}px;rotate:${[-5, 4, -3][i]}deg"><div class="artbox">${ART[n]}</div></div>`).join(''); };
