"""Original score for the per-part trailers, numpy only, locked to cues<part>.js.
python3 audio2.py <part> out.wav [handle_chars]"""
import json, math, re, sys, wave
import numpy as np

PART = int(sys.argv[1])
SR = 48000
here = __file__.rsplit('/', 1)[0]
T = json.loads(re.search(r'window\.T\s*=\s*(\{.*?\});', open(f'{here}/cues{PART}.js').read(), re.S).group(1))
DUR = T['end']
N = int(DUR * SR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7 + PART)


def t_axis(d):
    return np.arange(int(d * SR)) / SR


def put(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N or i + len(sig) <= 0:
        return
    if i < 0:
        sig = sig[-i:]; i = 0
    s = sig[: max(0, N - i)] * gain
    l = math.sqrt((1 - pan) / 2) * 1.414; r = math.sqrt((1 + pan) / 2) * 1.414
    L[i:i + len(s)] += s * l; R[i:i + len(s)] += s * r


def env(n, a=0.005, d=1.0, curve=4.0):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-curve * t / d)


def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x))


def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x))


def bp_fast(x, lo, hi):
    return lp_fast(hp_fast(x, lo), hi)


def boom(d=3.0, f0=55, f1=32):
    t = t_axis(d)
    f = f1 + (f0 - f1) * np.exp(-t * 6)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), .004, d * .55, 3)
    click = bp_fast(rng.standard_normal(len(t)), 80, 1800) * env(len(t), .001, .05, 5) * .5
    return np.tanh((s + click) * 1.6)


def braam(d=3.2, root=43.65):
    t = t_axis(d)
    s = np.zeros(len(t))
    for mult, g in [(1, 1), (1.005, .8), (0.995, .8), (2, .55), (2.003, .45), (3, .25), (1.5, .35)]:
        ph = (t * root * mult) % 1
        s += g * (2 * ph - 1)
    e = np.minimum(1, t / .03) * np.exp(-t * 1.1)
    cut = 180 + 2200 * np.exp(-t * 2.2)
    out = np.zeros_like(s); blk = 2048
    for i in range(0, len(s), blk):
        seg = s[max(0, i - blk): i + blk]
        y = lp_fast(seg, cut[min(i, len(cut) - 1)])
        off = i - max(0, i - blk)
        out[i:i + blk] = y[off: off + blk][: len(out[i:i + blk])]
    return np.tanh(out * e * .5) + boom(d, 60, 30) * .9


def taiko(d=1.2):
    t = t_axis(d)
    f = 70 + 90 * np.exp(-t * 30)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), .002, .45, 3)
    sk = bp_fast(rng.standard_normal(len(t)), 150, 2500) * env(len(t), .001, .06, 4) * .6
    return np.tanh((s + sk) * 1.8)


def tick(freq=2600, d=.04):
    t = t_axis(d)
    return np.sin(2 * np.pi * freq * t) * env(len(t), .0005, .02, 4)


def hat():
    d = .06; t = t_axis(d)
    return hp_fast(rng.standard_normal(len(t)), 7000) * env(len(t), .0005, .025, 3)


def key_click():
    d = .03; t = t_axis(d)
    n = hp_fast(rng.standard_normal(len(t)), 1500) * env(len(t), .0005, .012, 3)
    return n * .6 + np.sin(2 * np.pi * 180 * t) * env(len(t), .0005, .01, 3) * .3


def whoosh(d=.9, rev=False, lo=300, hi=5000):
    t = t_axis(d)
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    if rev:
        e = (t / d) ** 2.5
    s = bp_fast(rng.standard_normal(len(t)), lo, hi) * e
    return s / (np.abs(s).max() + 1e-9)


def riser(d=3.0):
    t = t_axis(d)
    f = 80 * (2 ** (t / d * 3.2))
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * .5 + np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * .25
    noise = hp_fast(rng.standard_normal(len(t)), 1200) * .35
    return (tone + noise) * (t / d) ** 2


def heartbeat():
    d = .5; t = t_axis(d)
    return np.tanh(np.sin(2 * np.pi * (48 + 30 * np.exp(-t * 25)) * t) * env(len(t), .003, .18, 3) * 2)


def glitch(d=.5):
    t = t_axis(d)
    gate = (np.floor(t * 40) % 3 != 0).astype(float)
    sq = np.sign(np.sin(2 * np.pi * (220 + 900 * rng.random()) * t))
    crush = np.round(rng.standard_normal(len(t)) * 4) / 4
    return (crush * .5 + sq * .3) * gate * env(len(t), .001, d, 1.5)


def pop(f0=900):
    d = .12; t = t_axis(d)
    f = f0 * np.exp(-t * 18) + f0 / 3
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), .001, .05, 3)


def chime(freq, d=2.5):
    t = t_axis(d)
    s = sum(g * np.sin(2 * np.pi * freq * m * t) for m, g in [(1, 1), (2.01, .35), (3.02, .15)])
    return s * env(len(t), .004, d * .6, 3)


def buzz(d=.35, f=110):
    t = t_axis(d)
    return np.sign(np.sin(2 * np.pi * f * t)) * env(len(t), .002, d, 2) * .4


def sweep(d, f0, f1):
    t = t_axis(d)
    f = f0 * (f1 / f0) ** (t / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** .5


def scratch(d=.25):
    t = t_axis(d)
    n = bp_fast(rng.standard_normal(len(t)), 1800, 6000)
    am = .6 + .4 * np.sin(2 * np.pi * 38 * t)
    return n * am * np.sin(np.pi * t / d)


def thunk():
    d = .25; t = t_axis(d)
    return np.tanh(np.sin(2 * np.pi * (140 * np.exp(-t * 20) + 60) * t) * env(len(t), .001, .08, 3) * 2)


def pad(at, d, freqs, gain=.08, fade=1.5):
    t = t_axis(d)
    s = np.zeros(len(t))
    for i, fr in enumerate(freqs):
        for det, ph in ((-.11, 0.0), (0.0, 2.1), (.13, 4.2)):
            s += np.sin(2 * np.pi * (fr + det) * t + ph + i) * (1 + .15 * np.sin(2 * np.pi * .07 * t + i))
    s = lp_fast(s, 900)
    e = np.minimum(1, t / fade) * np.minimum(1, (d - t) / fade)
    put(s * e / len(freqs), at, gain)


def typing(at, n, cps, gain=.2):
    for k in range(n):
        put(key_click(), at + k / cps + rng.random() * .01, gain, rng.uniform(-.3, .3))


DM = [36.71, 55.0, 73.42, 87.31]

# ---------- cinematic layer: impacts, metal hits, monitor beeps (own random stream) ----------
r2 = np.random.default_rng(300 + PART)
POST = []     # sounds added after the ducks, so they ring out of the silence
DUCK = []     # (start, end, level): the whole mix dips here


def post(sig, at, gain=1.0, pan=0.0):
    POST.append((sig, at, gain, pan))


def impact(d=1.8):
    t = t_axis(d)
    f = 34 + 75 * np.exp(-t * 14)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), .002, .9, 3)
    crack = bp_fast(r2.standard_normal(len(t)), 180, 4200) * env(len(t), .001, .045, 4) * .8
    tail = lp_fast(r2.standard_normal(len(t)), 800) * env(len(t), .01, d * .6, 4) * .3
    return np.tanh((sub * 1.25 + crack + tail) * 1.5)


def clang(d=2.6):
    t = t_axis(d)
    s = sum(g * np.sin(2 * np.pi * f * t + g) * np.exp(-t * k) for f, g, k in [(196, 1, 1.6), (293.5, .7, 2.2), (431, .5, 2.9), (612, .35, 3.6), (1047, .2, 5.5)])
    n = hp_fast(r2.standard_normal(len(t)), 1800) * env(len(t), .001, .07, 4) * .35
    return np.tanh((s * .55 + n) * 1.3)


def beep(d=.13, f=1000, sustain=False):
    t = t_axis(d)
    s = np.sign(np.sin(2 * np.pi * f * t)) * .35 + np.sin(2 * np.pi * f * t) * .65
    e = np.minimum(1, t / .004) * np.clip((d - t) / (.25 if sustain else .02), 0, 1)
    return lp_fast(s * e, 5000)

# ---------- per-episode sound design (offsets from the card's start) ----------
def ecg_times(t0):
    """Ep 5 heart monitor: the same points as ECG in part.html. Returns the four spike times and the flatline start."""
    def beat(x0, up, dn):
        return [(x0 + 30, 300), (x0 + 45, 282), (x0 + 60, 300), (x0 + 76, 300), (x0 + 88, 330), (x0 + 100, up), (x0 + 114, dn), (x0 + 128, 300), (x0 + 150, 300), (x0 + 170, 264), (x0 + 190, 300)]
    A = [(-70, 300), (40, 300)]
    for b in range(3):
        A += beat(40 + b * 200, 60, 480)
    A += beat(640, 210, 370)
    cum = [0.0]
    for (a, b), (c, d) in zip(A, A[1:]):
        cum.append(cum[-1] + math.hypot(c - a, d - b))
    LA, LB = cum[-1], 1050 - A[-1][0]
    v = (LA + LB) / 2.3; a0 = t0 + .15
    return [a0 + cum[2 + b * 11 + 5] / v for b in range(4)], a0 + LA / v


def ep_sfx(i, t, d):
    if i == 1:
        for k in range(5): put(pop(700 + k * 120), t + .3 + k * .07, .16, (k - 2) / 3)
        for k in range(5): put(chime(880 * 2 ** (k / 12 * 2), .4), t + .75 + k * .08, .06)
    elif i == 2:
        for k in range(3): put(pop(800), t + .15 + k * .08, .15, (k - 1) / 2)
        put(glitch(.25), t + .8, .25); put(thunk(), t + .8, .35)
        put(whoosh(.3, lo=900, hi=6000), t + 1.15, .15)
        put(pop(1300), t + 1.6, .3); put(chime(1046.5, 1.0), t + 1.65, .1)
    elif i == 3:
        put(whoosh(.4, lo=600), t + .15, .15); put(tick(2400), t + .55, .25); put(chime(1318.5, .5), t + .55, .06)
        put(whoosh(.35, lo=500), t + .6, .14, -.4); put(whoosh(.35, lo=500), t + .7, .14, .4)
    elif i == 4:
        put(pop(600), t + .05, .2)
        for k in range(3): put(pop(900 + k * 150), t + .4 + k * .1, .18, (k - 1) / 2)
    elif i == 5:
        spikes, ef = ecg_times(t)
        for k, s in enumerate(spikes):
            put(beep(.13), s, .16 if k < 3 else .1)
            put(heartbeat(), s - .02, .7 if k < 3 else .4)
        # the music drops away under the flatline, which holds to the end of the card
        DUCK.append((ef + .05, t + d - .1, .22))
        fl = t + d - .1 - ef
        post(beep(fl, sustain=True), ef, .14)
        post(boom(2.2, 50, 28), ef, .75); post(impact(2.0), ef, .5)
    elif i == 6:
        put(pop(700), t + .05, .18); put(pop(760), t + .13, .18)
        put(pop(1100), t + .5, .2, .5)
        for k in range(4): put(tick(1500 + k * 250, .05), t + .68 + k * .1, .22, (k - 1.5) / 2)
        put(chime(1174.7, .6), t + 1.05, .07)
    elif i == 7:
        put(scratch(.25), t + .5, .25); put(thunk(), t + .6, .2)
        put(sweep(.45, 900, 1800) * .5, t + .72, .07)
    elif i == 8:
        put(chime(660, .8), t + .05, .06)
        for k in range(3): put(pop(800 + k * 100), t + .3 + k * .06, .15, (k - 1) / 2)
        put(whoosh(.35, lo=1500, hi=8000), t + .45, .12)
        put(buzz(.25, 60), t + .85, .12)
    elif i == 9:
        put(sweep(.75, 400, 2400) * .6, t + .45, .1)
        put(chime(1567.98, .7), t + 1.2, .1)
    elif i == 10:
        for k in range(10): put(pop(700 + k * 40), t + .15 + k * .05, .1, (k - 4.5) / 6)
        for k in range(3): put(braam(.8, 55.0), t + .75 + k * .3, .16)
    elif i == 11:
        for k in range(3): put(thunk(), t + .25 + k * .12 + .42, .3, -.2)
        put(buzz(.35, 90), t + .85, .14)
    elif i == 12:
        put(whoosh(.4, lo=200, hi=2500), t + .4, .2)
        for k in range(2): put(tick(2000 + k * 400), t + .8 + k * .1, .22)
    elif i == 13:
        put(whoosh(.4, rev=True, lo=300, hi=4000), t + .3, .2)
        put(glitch(.3), t + .72, .3); put(boom(1.2, 50, 30), t + .75, .35)
    elif i == 14:
        put(pop(700), t + .05, .18); put(pop(900), t + .35, .18)
        put(sweep(.3, 300, 900) * .6, t + .62, .12); put(chime(1567.98, .9), t + .8, .08); put(chime(2093, .7), t + .86, .05)
    elif i == 15:
        for k in range(3): put(pop(800), t + .05 + k * .05, .14, (k - 1) / 2)
        put(thunk(), t + .5, .35); put(glitch(.15), t + .5, .15)
        put(pop(1200), t + .82, .28, -.4); put(chime(987.77, .8), t + 1.0, .09)
    elif i == 16:
        put(tick(2200), t + .55, .25); put(chime(1318.5, .4), t + .58, .06)
        put(buzz(.3, 100), t + .85, .16)
    elif i == 17:
        typing(t + .2, 54, 60, .16); typing(t + 1.25, 33, 44, .16)
        put(chime(880, 1.4), t + 2.05, .13); put(boom(1.4, 55, 32), t + 2.05, .35)
    elif i == 18:
        typing(t + .2, 17, 30, .18); put(buzz(.35, 110), t + .85, .2)
        typing(t + 1.3, 19, 34, .16); put(tick(2600), t + 1.95, .2)
    elif i == 19:
        put(whoosh(.45, lo=400), t + .3, .18); put(thunk(), t + .52, .3); put(chime(1174.7, .7), t + .95, .08)
    elif i == 20:
        put(whoosh(.55, lo=300, hi=3000), t + .32, .2); put(sweep(.12, 2000, 600) * .6, t + .55, .14)
        put(chime(1318.5, .7), t + .85, .09)
    elif i == 21:
        put(riser(.55), t + .3, .3); put(boom(1.4, 56, 30), t + .85, .55); put(glitch(.25), t + .85, .25)
    elif i == 22:
        for k, a in enumerate((.28, .42, .56, .72)): put(tick(1800 + k * 200, .05), t + a, .2, (k - 1.5) / 2)
        put(chime(1567.98, .6), t + .82, .09); typing(t + .85, 6, 18, .18)
    elif i == 23:
        put(tick(1200, .06), t + .7, .25); put(thunk(), t + 1.0, .3)
        put(whoosh(.6, lo=800, hi=8000), t + 1.4, .2, -.4); put(pop(1100), t + 1.65, .28, .4)
    elif i == 24:
        put(whoosh(.45, lo=200, hi=3000), t + .35, .2, -.5); put(whoosh(.45, lo=200, hi=3000), t + .5, .2, .5)
        put(thunk(), t + .75, .25); put(thunk(), t + .85, .22)


# ---------- opening ----------
if PART == 1:
    pad(0.0, T['p1'] + .2, DM[:3], .10, 1.5)
    put(boom(2.5, 50, 30), .05, .28)
    for i in range(30): put(tick(1200 + (i % 6) * 180, .05), T['scale'] + .1 + i * .035, .07, (i % 6 - 2.5) / 3)
    for i in range(30): put(tick(2400, .03), T['scale'] + .7 + i * .018, .03, rng.uniform(-.6, .6))
    # the city powers up: a rising hum and a spray of relay ticks as the lights run to the horizon
    put(sweep(3.2, 45, 180) * .7, T['scale'] + .5, .12)
    for i in range(70): put(tick(1800 + r2.random() * 2400, .025), T['scale'] + .6 + (i / 70) ** 1.4 * 3.2, .035, r2.uniform(-.8, .8))
    put(impact(2.0), T['scale'] + 1.1, .55)
    put(impact(2.0), T['massive'] + .3, .6)
    for k in range(7): put(whoosh(.5, lo=300, hi=5000), T['massive'] + .5 + k * .45, .1, (-1) ** k * .6)
    put(impact(1.8), T['two'] + .1, .55)
    put(whoosh(.9), T['massive'] - .45, .25)
    for k, s in enumerate(np.arange(T['massive'], T['split'], .5)): put(taiko(.8), s, .25 + k * .04)
    put(riser(T['split'] - T['massive']), T['massive'], .28)
    put(braam(2.4, 43.65), T['split'], .5)
    put(braam(1.6, 38.89), T['two'], .5)
    put(riser(T['p1'] - T['two'] - .1), T['two'] + .1, .3)
    put(whoosh(.6, rev=True), T['p1'] - .6, .3)
    put(braam(4.0, 36.71), T['p1'], 1.25)
    root = 36.71
else:
    pad(0.0, T['recap'] + .3, DM[:3], .10, 2.0)
    put(boom(2.5, 50, 30), 1.5, .38)
    put(impact(2.0), 1.32, .6); put(impact(1.8), 1.65, .5); put(impact(1.6), 3.47, .45); put(impact(1.4), 6.08, .35)
    typing(.35, 16, 26, .22)
    typing(T['nobody'] + .15, 36, 34, .16)
    for s in np.arange(2.0, T['recap'], 1.0): put(tick(1900, .05), s, .18)
    put(boom(2.0, 46, 30), T['nobody'] + 1.45, .45)
    put(whoosh(.8), T['recap'] - .4, .22)
    put(chime(587.33, 1.6), T['recap'] + .2, .1); put(chime(739.99, 1.6), T['recap'] + .26, .08)
    put(boom(1.6, 48, 30), T['recap'] + 1.75, .45); put(impact(1.8), T['recap'] + 1.8, .55)
    put(riser(T['p2'] - T['recap'] - 1.5), T['recap'] + 1.5, .3)
    put(whoosh(.6, rev=True), T['p2'] - .6, .3)
    put(braam(4.0, 32.70), T['p2'], 1.1)
    root = 32.70

# ---------- montage ----------
M0, M1 = T['M0'], T['M1']
pad(M0 - .5, M1 - M0 + 1.0, [root, root * 1.5, root * 2, root * 2.378], .12, 1.0)
for s in np.arange(M0, M1, .5):
    put(taiko(.5) * .5, s, .15)
    put(hat(), s + .25, .1, .3)
for k, i, at, d in T['cards']:
    put(whoosh(.36, lo=400, hi=7000), at - .2, .16)
    if k == 's':
        put(riser(.8), at - .8, .16)
        put(braam(1.6, root * (1, 1.122, 1.189)[i % 3]), at, .42)
        put(chime(587.33 * (1, 1.122, 1.335)[i % 3], 1.2), at + .1, .06)
    elif k == 'e':
        put(taiko(.8), at, .3)
    elif k == 'f':
        put(taiko(1.2), at, .4); put(boom(1.4, 58, 34), at, .3)
    else:
        put(braam(2.0, root), at, .6)
    if k == 's':
        put(clang(2.4), at + .08, .2); put(impact(1.8), at + .08, .5)
    else:
        put(impact(1.6), at + .12, .42 if k == 'e' else .5)
    if k != 's':
        ep_sfx(i, at, d)

# ---------- assemble ----------
a, lock = T['asm'], T['lock']
put(whoosh(.8), a - .4, .25)
for kk in range(12): put(tick(1600 + kk * 90, .05), a + .35 + kk * .055, .16, rng.uniform(-.6, .6))
for kk in range(12): put(thunk(), a + .24 + kk * .07, .2, (kk % 4 - 1.5) / 2.5)
put(impact(2.0), lock, .55)
put(riser(lock - a), a, .32)
put(braam(4.0, root), lock, .95)
put(chime(587.33, 3.0), lock + .2, .08); put(chime(880, 3.0), lock + .3, .06)

# ---------- ending ----------
if PART == 1:
    c, g = T['cliff'], T['glitch']
    put(chime(587.33, 2.5), c + .1, .12)
    for k, s in enumerate((c + .3, c + .9, c + 1.5)): put(heartbeat(), s, .55 + k * .1)
    put(glitch(.5), g, .55); put(boom(2.4, 50, 28), g + .5, .7)
    put(heartbeat(), g + 1.0, .8)
    put(whoosh(.9, rev=True, lo=200, hi=3000), T['black1'] - .9, .4)
else:
    s = T['sus']
    put(whoosh(.8), s - .4, .25)
    for i in range(5): put(taiko(1.0), s + T['susLead'] + i * T['susStep'], .45, (i - 2) / 3)
    put(braam(2.0, 36.71), T['killer'], .7); put(impact(2.0), T['killer'] + .05, .65)
    put(riser(T['black'] - T['killer'] - .2), T['killer'] + .2, .4)

lg = T['logo']
put(braam(6.0, 36.71), lg, 1.0); put(impact(2.4), lg + .05, .6)
put(impact(1.6), lg + .76, .35); put(impact(1.4), T['soon'] + .26, .3); put(impact(1.6), T['soon'] + .56, .38)
put(chime(293.66, 5.0), lg + .15, .12); put(chime(440.0, 5.0), lg + .25, .08)
pad(lg + 1.0, DUR - lg - 1.0, [36.71, 55.0, 73.42, 110.0], .13, 2.0)
put(whoosh(.9), T['soon'] - .45, .22); put(chime(587.33, 3.0), T['soon'] + .4, .08)
put(whoosh(.8), T['follow'] - .4, .22)
put(tick(3000, .03), T['click'], .5); put(pop(), T['click'] + .04, .4); put(chime(1174.66, 1.2), T['click'] + .12, .08)


# logo: chip
put(pop(1000), lg + 2.3, .2)
# coming soon: letter flips, rail fill
so = T['soon']
for k in range(6): put(tick(1700 + k * 110, .04), so + .2 + k * .05 + .12, .12, (k - 2.5) / 4)
for k in range(5): put(tick(2300 + k * 130, .04), so + .5 + k * .05 + .12, .12, (k - 2) / 4)
put(pop(900), so + 2.15, .14)
for k in range(12): put(tick(880 * 2 ** (k / 12), .05), so + 2.45 + k * .07, .14, (k - 5.5) / 8)
put(chime(1318.51 if PART == 1 else 1244.51, 1.2), so + 3.75, .08)
# follow: card swing, ring, button, underline, click ripple and sparks, chip
fl, ck = T['follow'], T['click']
put(whoosh(.7, lo=200, hi=2500), fl + .05, .2)
put(pop(700), fl + .3, .15); put(pop(820), fl + 1.0, .15)
put(whoosh(.35, lo=2000, hi=8000), fl + 1.45, .08)
put(whoosh(.6, lo=500, hi=4000), ck + .03, .14)
for k in range(10): put(tick(3200 + rng.random() * 3000, .03), ck + .06 + k * .055 + rng.random() * .02, .05, rng.uniform(-.7, .7))
put(pop(1100), ck + .45, .18); put(chime(1760, .7), ck + .5, .05)
# handle typing last, so its length doesn't shift the random stream above
typing(fl + .6, int(sys.argv[3]) if len(sys.argv) > 3 else 12, 18, .16)


# ---------- retro synthwave layer: pulse-wave arpeggio, saw bass, gated snare, saw pad ----------
# Own random stream, so the sound design above stays exactly as it was.
rr = np.random.default_rng(100 + PART)
AR = np.zeros(N)                      # arpeggio bus (gets a ping-pong echo)


def pulse(f, d, duty=.25, dec=7.0):
    t = t_axis(d)
    s = np.where((f * t) % 1.0 < duty, 1.0, -1.0) + (1 - 2 * duty)
    s = np.repeat(s[::4], 4)[:len(t)]            # sample-and-hold: lo-fi chip edge
    return s * env(len(t), .002, d, dec)


def saw(f, d):
    t = t_axis(d)
    return 2 * ((f * t) % 1.0) - 1


def bassnote(f, d):
    s = (saw(f, d) + saw(f * 1.006, d)) * env(int(d * SR), .004, d, 2.5)
    return lp_fast(s, 420)


def gsnare():
    d = .3; t = t_axis(d)
    body = np.sin(2 * np.pi * 185 * t) * env(len(t), .001, .07, 4)
    nz = bp_fast(rr.standard_normal(len(t)), 900, 7000) * env(len(t), .001, .1, 3)
    tail = bp_fast(rr.standard_normal(len(t)), 500, 6000) * .4 * np.clip((.22 - t) / .02, 0, 1)   # gated reverb: holds, then cuts
    return np.tanh((body + nz + tail) * 1.3)


def sawpad(at, d, freqs, gain=.06, att=1.2, rel=1.5, cut=1400):
    t = t_axis(d); s = np.zeros(len(t))
    for fr in freqs:
        for det in (-.25, 0.0, .3):
            s += 2 * (((fr + det) * t + rr.random()) % 1.0) - 1
    s = lp_fast(s / len(freqs) / 3, cut)
    put(s * np.minimum(1, t / att) * np.clip((d - t) / rel, 0, 1), at, gain)


def chord(r, minor=True):
    return [r, r * (1.189 if minor else 1.26), r * 1.498, r * 2]


def arp(a, b, step, base, prog, bar=2.0, gain=.06, pat=(0, 1, 2, 3, 1, 2, 3, 2), dur=.11, ramp=None):
    k = 0
    for s in np.arange(a, b - 1e-6, step):
        semi, minor = prog[int((s - a) // bar) % len(prog)]
        notes = chord(base * 2 ** (semi / 12), minor)
        g = gain if ramp is None else gain * (ramp[0] + (ramp[1] - ramp[0]) * (s - a) / max(b - a, 1e-6))
        sig = pulse(notes[pat[k % len(pat)]], dur)
        i = int(s * SR); n = min(len(sig), N - i)
        if n > 0: AR[i:i + n] += sig[:n] * g
        k += 1


PROG = [(0, True), (-4, False), (-2, False), (0, True)]      # i - VI - VII - i
base = root * 8                                              # D4 (part 1) / C4 (part 2)
if PART == 1:
    arp(T['scale'] + .5, T['two'], .25, base, [(0, True)], gain=.05, ramp=(.3, 1.0))
    arp(T['two'], T['p1'] - .1, .125, base, [(-2, False)], gain=.06)
else:
    for s in np.arange(T['nobody'], T['p2'] - .1, .25): put(bassnote(root * 2, .2), s, .10)
    arp(T['recap'] + 1.5, T['p2'] - .1, .125, base, [(0, True)], gain=.05, ramp=(.4, 1.0))
sawpad(T['p1' if PART == 1 else 'p2'], 3.0, chord(base / 2, True)[:3], .07, .05, 1.2)
# montage + assemble: 16th arp, 8th bass, gated snare on 2 and 4 (120 bpm, locked to the taiko grid)
arp(M0, lock, .125, base, PROG, gain=.055)
for j, s in enumerate(np.arange(M0, lock - 1e-6, .25)):
    semi, _ = PROG[int((s - M0) // 2.0) % 4]
    put(bassnote(root * 2 * 2 ** (semi / 12), .22), s, .11)
for s in np.arange(M0 + .5, lock - 1e-6, 1.0): put(gsnare(), s, .13)
sawpad(lock, 3.0, chord(base / 2, True)[:3], .08, .05, 1.5)
# end cards: warm saw pad and a slow, soft arp
sawpad(lg + .4, DUR - lg - .4, chord(base / 2, True)[:3], .06, 1.5, 2.0, 1100)
arp(T['soon'], DUR - .8, .25, base, [(0, True), (-4, False)], gain=.035, pat=(0, 2, 1, 3, 2, 1))
# ping-pong echo on the arp bus
dL, dR = int(.1875 * SR), int(.375 * SR)
L += AR * .9; R += AR * .9
L[dL:] += AR[:-dL] * .30; R[dR:] += AR[:-dR] * .22


def gate(a, b, floor=0.0, ramp=.05):
    ia, ib = int(a * SR), int(b * SR); rr = int(ramp * SR)
    g = np.ones(N); g[ia:ib] = floor
    g[max(0, ia - rr):ia] = np.linspace(1, floor, min(rr, ia))
    g[ib:ib + rr] = np.linspace(floor, 1, len(g[ib:ib + rr]))
    return g


if PART == 1:
    g = gate(T['black1'], lg - .005, 0.0, .03)
else:
    g = gate(T['black'], lg - .005, 0.0, .03)
pt = T['p1' if PART == 1 else 'p2']
DUCK.append((pt - .32, pt - .035, .06))      # the riser sucks out to near-silence, then the title hits
for a0, b0, lev in DUCK:
    g = g * gate(a0, b0, lev, .04)
L *= g; R *= g
for sig, at, gain, pan in POST:
    put(sig, at, gain, pan)
fo = int(1.2 * SR); L[-fo:] *= np.linspace(1, 0, fo); R[-fo:] *= np.linspace(1, 0, fo)
mix = np.stack([L, R], 1)
mix = np.tanh(mix / (np.abs(mix).max() + 1e-9) * 1.4) * .9
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('wrote', sys.argv[2], f'{DUR:.1f}s')
