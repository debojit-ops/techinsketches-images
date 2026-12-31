# The soundtrack of one Reel: an original beat plus a sound for everything that moves. python sound.py <folder with cues.json and, for a story, voice.wav>
import json, sys, wave
import numpy as np
d = sys.argv[1]; spec = json.load(open(f'{d}/cues.json')); SR = 44100; L = spec['length']; n = int(SR * L); rng = np.random.default_rng(7)
music = np.zeros((n + SR * 3, 2)); fx = np.zeros((n + SR * 3, 2))
def add(bus, t, s, g=1.0, pan=0.0):
    i = int(max(0, t) * SR)
    if i >= n: return
    bus[i:i+len(s), 0] += s * g * np.cos((pan + 1) * np.pi / 4) * 1.41; bus[i:i+len(s), 1] += s * g * np.sin((pan + 1) * np.pi / 4) * 1.41
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda s: np.arange(int(s * SR)) / SR
def smooth(x, k):
    if k < 1000: return np.convolve(x, np.ones(k) / k, 'same')
    c = np.concatenate([[0.], np.cumsum(x)]); i = np.arange(len(x)) + (k - 1) // 2 + 1  # the same result, but quick for a long video
    return (c[np.minimum(i, len(x))] - c[np.maximum(i - k, 0)]) / k
noise = lambda s: rng.normal(0, 1, int(s * SR))
def pluck(m, s=.7):
    p = int(SR / hz(m)); buf = smooth(rng.uniform(-1, 1, p), 3); out = np.zeros(int(s * SR))
    for b in range(int(np.ceil(len(out) / p))): seg = out[b*p:(b+1)*p]; seg[:] = buf[:len(seg)]; buf = .994 * (.5 * buf + .5 * np.roll(buf, 1))
    out *= np.minimum(1, np.arange(len(out))[::-1] / (.04 * SR)); return out / np.abs(out).max()
def bell(m, s=.9): t = T(s); f = hz(m); return (np.sin(2*np.pi*f*t) + .35*np.sin(2*np.pi*f*3.98*t)*np.exp(-t*9)) * np.exp(-t*5) * np.minimum(1, t*400)
def keys(m, s=.5): t = T(s); f = hz(m); return (np.sin(2*np.pi*f*t) + .4*np.sin(4*np.pi*f*t)*np.exp(-t*6) + .12*np.sin(6*np.pi*f*t)) * np.exp(-t*3.5) * np.minimum(1, t*200) * np.minimum(1, (s-t)*30)
def soft(m, s=1.2): s = 1.2; t = T(s); f = hz(m); return (np.sin(2*np.pi*f*t) + .18*np.sin(4*np.pi*f*t)*np.exp(-t*5)) * np.exp(-t*3) * np.minimum(1, t*60) * np.minimum(1, (s-t)*20)  # no noise in it, so nothing scratches under a voice
def bass(m, s=.45): t = T(s); f = hz(m); return np.tanh(1.8*np.sin(2*np.pi*(f*t + .02*f*np.exp(-t*30)))) * np.exp(-t*3.2) * np.minimum(1, t*200) * np.minimum(1, (s-t)*40)
def kick(): t = T(.3); return np.tanh(1.5*np.sin(2*np.pi*(46*t + 10*(1-np.exp(-t*34))))) * np.exp(-t*11)
def hat(s=.05, k=70): x = noise(s); return (x - smooth(x, 6)) * np.exp(-T(s)[:len(x)]*k) * .4
def clap(): x = noise(.2); x = smooth(x - smooth(x, 30), 3); t = T(.2); return x * (np.exp(-t*26) + sum(np.exp(-np.abs(t-k)*500) for k in (0, .011, .022))) * .5
pop = lambda f: (lambda t: np.sin(2*np.pi*(f*t + f*8.8*t*t)) * np.exp(-t*42) * np.minimum(1, t*900))(T(.09))
thud = lambda: (lambda t: np.sin(2*np.pi*90*t)*np.exp(-t*26) + smooth(noise(.16), 8)*np.exp(-t*45)*1.3)(T(.16))
key = lambda: (lambda t: (smooth(noise(.03), 3)*.7 + np.sin(2*np.pi*1900*t)*.35) * np.exp(-t*190))(T(.03))
boom = lambda: (lambda t: np.tanh(2*np.sin(2*np.pi*(38*t + 7*(1-np.exp(-t*18))))) * np.exp(-t*4.5) + smooth(noise(.8), 10)*np.exp(-t*16)*.9)(T(.8))
tick = lambda: (lambda t: np.sin(2*np.pi*1250*t)*np.exp(-t*60) + .6*np.sin(2*np.pi*620*t)*np.exp(-t*40))(T(.12))
def whoosh(s=.28): x = noise(s); k = T(s)[:len(x)] / s; return (smooth(x, 10) - smooth(x, 60)) * np.sin(np.pi*k)**2 * 2
def paper(s=.42): x = noise(s); k = T(s)[:len(x)] / s; c = .6 + .4*np.repeat(rng.uniform(0, 1, len(x)//300 + 1), 300)[:len(x)]; return (smooth(x, 14)*1.6*(1-k) + (x - smooth(x, 5))*.5*k) * np.sin(np.pi*k**.6)**1.5 * c
def pencil(s): s = max(s, .15); x = noise(s); x = smooth(x, 3) - smooth(x, 12); t = T(s)[:len(x)]; return x * (.4 + .6*np.abs(np.sin(2*np.pi*5*t))) * np.minimum(1, t*30) * np.minimum(1, (s-t)*30)

# bpm, bass notes per bar, chord per bar, melody instrument, pattern
STYLES = {
  'calm':   dict(bpm=84, roots=[48, 45, 41, 43], chords=[[60, 64, 67, 72], [57, 60, 64, 69], [57, 60, 65, 69], [59, 62, 67, 71]], lead=soft, hop=[0, 4, 6, 10, 12], kicks=[], soft=True),  # sits under a voice
  'quiz':   dict(bpm=120, roots=[45, 45, 41, 43], chords=[[57, 60, 64, 69], [57, 60, 64, 67], [53, 57, 60, 65], [55, 59, 62, 67]], lead=keys, hop=[0, 3, 6, 10, 12], kicks=[0, 6, 8, 14]),
  'bright': dict(bpm=120, roots=[48, 43, 45, 41], chords=[[60, 64, 67, 72], [59, 62, 67, 71], [60, 64, 69, 72], [60, 65, 69, 72]], lead=pluck, hop=[0, 2, 4, 6, 7, 10, 12, 14], kicks=[0, 4, 8, 12]),
  'sneaky': dict(bpm=110, roots=[40, 40, 43, 42], chords=[[64, 67, 71, 76], [64, 67, 71, 74], [62, 67, 71, 74], [66, 69, 71, 75]], lead=bell, hop=[0, 3, 6, 8, 11, 14], kicks=[0, 7, 8, 15]),
}
S = STYLES[spec['style']]; step = 60 / S['bpm'] / 4; bar = step * 16; quiet = [c['t'] for c in spec['cues'] if c['kind'] == 'tick']
hush = (quiet[0] - .05, quiet[-1] + 1.0) if quiet else (9e9, 9e9)  # the beat drops out for a countdown
for b in range(int(L / bar) + 1):
    t0 = b * bar; k = b % 4
    for i in range(16):
        t = t0 + i * step + (step * .12 if i % 2 else 0)
        if t >= L: break
        calm = hush[0] <= t < hush[1]
        if i in S['hop']: add(music, t, S['lead'](S['chords'][k][(i + b) % 4], .6), .12 if calm else .2, -.3 if i % 4 else .3)
        if calm: continue
        if S.get('soft'):
            if i in (0, 8): add(music, t, keys(S['roots'][k], 1.4), .3)
            continue
        if i in S['kicks']: add(music, t, kick(), .75); add(music, t, bass(S['roots'][k] - (0 if S['roots'][k] < 44 else 12)), .5)
        if i in (4, 12): add(music, t, clap(), .34, .1)
        add(music, t, hat(.09, 35) if i % 8 == 6 else hat(), .3 if i % 2 == 0 else .17, .35)
scale = [0, 2, 4, 7, 9, 12, 14, 16]
SOUND = dict(pop=lambda c: (pop(420 * 2 ** (scale[c.get('n', 0) % 8] / 12)), .2), thud=lambda c: (thud(), .7), key=lambda c: (key(), .32), boom=lambda c: (boom(), .75), tick=lambda c: (tick(), .6), whoosh=lambda c: (whoosh(), .5), paper=lambda c: (paper(), .5), pencil=lambda c: (pencil(c.get('d', .3)), .4), ding=lambda c: (bell(88, 1.3) + bell(95, 1.3) * .6, .3))
for i, c in enumerate(spec['cues']): s, g = SOUND[c['kind']](c); add(fx, c['t'], s, g, ((i * 37) % 11 - 5) / 14)
e = smooth(np.abs(fx).max(1), 2205); mix = music * (1 - np.clip(e * 1.8, 0, .35))[:, None] + fx
fade = np.linspace(1, 0, int(.05*SR))[:, None]
if spec.get('voice'):
    # The voice is never squashed or coloured: only quiet music and a few soft notes are added under it. Rustles and scratches are left out, because under speech they sound like hiss.
    with wave.open(f"{d}/{spec['voice']}") as w: v = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float) / 32768
    v = v[:n]; v = v * (.1 / np.sqrt((v[np.abs(v) > .01]**2).mean())); level = lambda x: np.sqrt((x[:n]**2).mean()) + 1e-9
    fx[:] = 0
    for c in spec['cues']:
        if c['kind'] in ('pop', 'ding', *spec.get('also', [])): s, g = SOUND[c['kind']](c); add(fx, c['t'], s, g * .16)
    if spec.get('music_from'): music[:int(spec['music_from'] * SR)] = 0  # silence first, so the start of the music is felt
    talk = np.zeros(n); talk[:len(v)] = np.clip(smooth(np.abs(v), 13230) * 20, 0, 1)
    mix = music[:n] * (.1 * 10**(-19/20) / level(music)) * (1 - .45 * talk)[:, None] + fx[:n]; mix[:len(v)] += v[:, None]; mix[-len(fade):] *= fade
    mix *= min(1, .89 / np.abs(mix).max())
else:
    mix = mix[:n]; mix[-len(fade):] *= fade; mix = np.tanh(mix / np.abs(mix).max() * 1.7) * .86
with wave.open(f'{d}/sound.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes())
