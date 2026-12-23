"""Trailer score for the Terraform Deep Dive trailer (1980s manual cut).

Synthesised with numpy only, locked to the picture's frame numbers (30 fps), so every hit lands
on its cue. D minor, 90 BPM (one beat = 20 frames). Writes public/audio/tf_trailer_score.wav.

  python3 scripts/tf_trailer_score.py

Cue sheet (frames) mirrors S/EV in src/episodes/terraform-blend/ManualTrailer.tsx.
"""

import wave

import numpy as np

SR = 48000
FPS = 30
FRAMES = 1090
N = int(FRAMES / FPS * SR) + SR  # one second of tail room
rng = np.random.default_rng(7)

L = np.zeros(N)
R = np.zeros(N)


def sec(frame):
    return frame / FPS


def tt(dur):
    return np.arange(int(dur * SR)) / SR


def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= N:
        return
    n = min(len(sig), N - i)
    th = (pan + 1) * np.pi / 4
    L[i : i + n] += sig[:n] * gain * np.cos(th)
    R[i : i + n] += sig[:n] * gain * np.sin(th)


def filt(x, lo=None, hi=None, order=2):
    n = len(x)
    if n == 0:
        return x
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    H = np.ones_like(f)
    if hi:
        H /= np.sqrt(1 + (f / hi) ** (2 * order))
    if lo:
        H /= np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
    return np.fft.irfft(X * H, n=n)


def saw(freq, dur, detune=0.0):
    t = tt(dur)
    return 2 * ((t * freq * (1 + detune)) % 1.0) - 1


def env_ad(dur, a, d):
    t = tt(dur)
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)


# ---------------- instruments ----------------


def sub_boom(dur=2.4, f0=70, f1=30):
    t = tt(dur)
    f = f1 + (f0 - f1) * np.exp(-t * 5)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t * 1.6)
    click = filt(rng.standard_normal(len(t)), lo=800, hi=5000) * np.exp(-t * 60) * 0.5
    return np.tanh(1.4 * (s + click))


def braam(root, dur=3.0, bright=1600, gain=1.0):
    t = tt(dur)
    voices = []
    for mul in (1, 1.5, 2, 3):
        for dt in (-0.006, 0.0, 0.007):
            voices.append(saw(root * mul, dur, dt) * (1.0 if mul < 3 else 0.5))
    x = np.sum(voices, axis=0) / len(voices)
    x = np.tanh(2.2 * x)
    dark = filt(x, hi=260, order=3)
    lit = filt(x, hi=bright, order=2)
    open_ = np.exp(-t * 2.2)  # filter closes after the attack
    y = dark * (1 - open_) + lit * open_
    amp = np.minimum(1, t / 0.035) * np.exp(-np.maximum(0, t - 0.25) / 1.1)
    return y * amp * gain


def kick(gain=1.0):
    t = tt(0.5)
    f = 45 + 95 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t * 7)
    click = filt(rng.standard_normal(len(t)), lo=1500, hi=7000) * np.exp(-t * 150) * 0.35
    return np.tanh(1.6 * (s + click)) * gain


def clap(gain=1.0):
    t = tt(0.35)
    n = filt(rng.standard_normal(len(t)), lo=1200, hi=7000)
    e = np.exp(-t * 16)
    for k in (0.0, 0.011, 0.022):  # three quick bursts make a clap
        e = np.maximum(e, np.exp(-np.maximum(0, t - k) * 90) * (t >= k))
    body = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.5
    return (n * e * 0.6 + body) * gain


def hat(gain=1.0, length=0.05):
    t = tt(0.12)
    return filt(rng.standard_normal(len(t)), lo=7000) * np.exp(-t / length * 3) * gain


def pluck(freq, dur=0.32, gain=1.0, cutoff=520):
    t = tt(dur)
    x = 0.6 * saw(freq, dur) + 0.4 * saw(freq, dur, 0.004)
    x = filt(x, hi=cutoff, order=2)
    sub = np.sin(2 * np.pi * freq / 2 * t) * 0.6
    return (x + sub) * np.exp(-t * 8.5) * np.minimum(1, t / 0.004) * gain


def pad(freqs, dur, gain=1.0, cutoff=900, attack=0.9, release=1.2):
    t = tt(dur)
    x = np.zeros(len(t))
    for fq in freqs:
        for dt in (-0.004, 0.0035):
            x += saw(fq, dur, dt)
    x = filt(x / (2 * len(freqs)), hi=cutoff, order=2)
    amp = np.minimum(1, t / attack) * np.minimum(1, np.maximum(0, dur - t) / release)
    return x * amp * gain


def riser(dur, gain=1.0):
    t = tt(dur)
    p = t / dur
    noise = rng.standard_normal(len(t))
    lo = filt(noise, lo=300, hi=2500)
    hi_ = filt(noise, lo=2500, hi=11000)
    n = lo * (1 - p) + hi_ * p
    f = 160 * (8 ** p)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35
    return (n * 0.5 + tone) * (p**2.2) * gain


def tape_rewind(dur=0.6, gain=1.0):
    t = tt(dur)
    p = t / dur
    f = 900 * np.exp(-p * 2.7) * (1 + 0.06 * np.sin(2 * np.pi * 9 * t))
    s = 2 * ((np.cumsum(f) / SR) % 1.0) - 1
    s = filt(s, hi=2400)
    n = filt(rng.standard_normal(len(t)), lo=500, hi=6000) * (p**1.5) * 0.4
    return (s * 0.5 + n) * np.minimum(1, t / 0.03) * np.minimum(1, (dur - t) / 0.05) * gain


def gate(x0, x1, fade=0.04):
    """Multiplier that is 0 between seconds x0 and x1, 1 elsewhere, with short fades."""
    t = np.arange(N) / SR
    g = np.ones(N)
    g = np.minimum(g, np.clip((x0 - t) / fade, 0, 1) + np.clip((t - x1) / fade, 0, 1))
    return g


# ---------------- cue sheet (frames) ----------------
S = dict(hook=0, apply=48, field=96, destroy=174, lock=260, drift=336, secret=412, graph=488, policy=564, montage=640, build=800, reveal=910, end=1030)
SHATTER, LOCKSHUT, SCAN, STAMP = 196, 304, 456, 610
LOGO_DONE, SOON = S["reveal"] + 36, S["reveal"] + 82
BEAT = 20  # frames per beat at 90 BPM

D1, D2 = 36.71, 73.42
ROOTS = [73.42, 58.27, 87.31, 65.41]  # Dm  Bb  F  C
CHORDS = [[146.8, 174.6, 220.0], [116.5, 146.8, 174.6], [174.6, 220.0, 261.6], [130.8, 164.8, 196.0]]

# layers kept apart so the pulse can drop out for the big moments
pulse_L = np.zeros(N)
pulse_R = np.zeros(N)

# 1. cold open: hit on the shatter, a low drone, then the tape rewind
add(sub_boom(), sec(2), gain=0.95)
add(braam(D2, 2.6, bright=1800), sec(2), gain=0.75)
add(braam(D2 * 1.5, 2.2, bright=1200), sec(2), pan=0.3, gain=0.25)
add(pad([D2, D2 * 1.5], 1.2, gain=0.25, cutoff=500, attack=0.05, release=0.3), sec(2))
add(tape_rewind(0.62), sec(30), gain=0.55)

# 2. the pulse: 8th-note bass, pad per bar, hats from the plan, kicks from the lock
L0, R0 = L.copy(), R.copy()
L[:] = 0
R[:] = 0
start, stop = S["apply"], S["montage"]
bar = 4 * BEAT
for k, f in enumerate(range(start, stop, BEAT // 2)):
    b = (f - start) // bar % 4
    accent = 1.0 if (f - start) % BEAT == 0 else 0.62
    prog = (f - start) / (stop - start)
    add(pluck(ROOTS[b], gain=0.42 * accent * (0.75 + 0.45 * prog), cutoff=420 + 500 * prog), sec(f))
for bi, f in enumerate(range(start, stop, bar)):
    prog = (f - start) / (stop - start)
    add(pad(CHORDS[(f - start) // bar % 4], sec(bar) + 0.6, gain=0.16 + 0.12 * prog, cutoff=700 + 900 * prog), sec(f), pan=-0.15)
for f in range(S["field"], stop, BEAT // 4):
    prog = (f - S["field"]) / (stop - S["field"])
    add(hat(gain=0.05 + 0.08 * prog, length=0.04 if (f % (BEAT // 2)) else 0.07), sec(f), pan=0.35)
for f in range(start, stop, BEAT):
    if f < S["lock"] and (f - start) % bar:
        continue
    add(kick(gain=0.42 if f >= S["lock"] else 0.3), sec(f))
for f in range(S["drift"] + BEAT, stop, 2 * BEAT):
    add(clap(gain=0.22), sec(f), pan=-0.1)
# the pulse drops out for the shatter and comes back when the new database rises
g = gate(sec(SHATTER - 3), sec(224))
pulse_L, pulse_R = L * g, R * g
L[:] = L0
R[:] = R0
L += pulse_L
R += pulse_R

# hits
add(sub_boom(2.6), sec(SHATTER), gain=1.0)
add(braam(D2, 3.0, bright=2000), sec(SHATTER), gain=0.85)
add(braam(D2 * 2, 2.4, bright=1400), sec(SHATTER), pan=-0.3, gain=0.25)
add(sub_boom(1.2, 90, 40), sec(LOCKSHUT), gain=0.45)
add(sub_boom(1.0, 100, 45), sec(SCAN), gain=0.3)
add(braam(ROOTS[1], 1.6, bright=1500), sec(STAMP), gain=0.5)
add(sub_boom(1.4, 80, 35), sec(STAMP), gain=0.55)

# 3. montage: full drums, one kick per card
for i, f in enumerate(range(S["montage"], S["build"], BEAT)):
    add(kick(gain=0.62), sec(f))
    if i % 2 == 1:
        add(clap(gain=0.34), sec(f), pan=-0.1)
    for q in range(4):
        add(hat(gain=0.1 if q % 2 else 0.06), sec(f + q * BEAT / 4), pan=0.35)
    for e in range(2):
        b = (f - S["montage"]) // (4 * BEAT) % 4
        add(pluck(ROOTS[b], gain=0.5 if e == 0 else 0.32, cutoff=900), sec(f + e * BEAT / 2))
for f in range(S["montage"], S["build"], 4 * BEAT):
    b = (f - S["montage"]) // (4 * BEAT) % 4
    add(pad(CHORDS[b], sec(4 * BEAT) + 0.5, gain=0.3, cutoff=1700), sec(f), pan=0.15)

# 4. build: drums carry on, a riser climbs into a breath of silence before the reveal
for f in range(S["build"], S["build"] + 80, BEAT):
    add(kick(gain=0.55), sec(f))
    add(pluck(D2, gain=0.45, cutoff=800), sec(f))
    add(pluck(D2, gain=0.3, cutoff=800), sec(f + BEAT / 2))
add(pad([D2 * 2, D2 * 2.4, D2 * 3], sec(S["reveal"] - S["build"]) - 0.1, gain=0.22, cutoff=1400, attack=2.0, release=0.15), sec(S["build"]))
add(riser(sec(S["reveal"] - 4 - (S["build"] + 16))), sec(S["build"] + 16), gain=0.55)

# 5. reveal: the logo lands on the big hit, then a long D minor chord
# a reversed swell sucks into the hit while the logo blocks fly in
sw = braam(D2, sec(LOGO_DONE - S["reveal"] - 6), bright=2400)[::-1]
sw *= np.linspace(0, 1, len(sw)) ** 1.6
add(sw, sec(S["reveal"] + 6), gain=0.7)
add(sub_boom(3.2, 75, 28), sec(LOGO_DONE), gain=1.0)
add(braam(D2, 4.0, bright=2200), sec(LOGO_DONE), gain=0.95)
add(braam(D2 * 1.5, 3.4, bright=1600), sec(LOGO_DONE), pan=0.35, gain=0.3)
add(pad([D2, D2 * 2, 174.6, 220.0], sec(FRAMES - LOGO_DONE) + 0.5, gain=0.3, cutoff=1100, attack=0.6, release=1.6), sec(LOGO_DONE))
add(braam(87.31, 2.4, bright=1500), sec(SOON), gain=0.45)
add(sub_boom(1.8, 70, 32), sec(SOON), gain=0.5)
add(pad([293.7, 349.2, 440.0], sec(FRAMES - S["end"]) + 0.4, gain=0.12, cutoff=2200, attack=0.8, release=1.6), sec(S["end"]))

# ---------------- reverb, master ----------------


def reverb(x, seconds=2.2, seed=1):
    r = np.random.default_rng(seed)
    t = tt(seconds)
    ir = r.standard_normal(len(t)) * np.exp(-t * 3.2)
    ir = filt(ir, hi=6000)
    ir /= np.sqrt(np.sum(ir**2))
    n = len(x) + len(ir) - 1
    nfft = 1 << (n - 1).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)[: len(x)]
    return y


wl, wr = reverb(L, seed=1), reverb(R, seed=2)
mixL = L + 0.28 * wl
mixR = R + 0.28 * wr
mix = np.stack([mixL, mixR], axis=1)
mix = filt(mix[:, 0], lo=28, order=2), filt(mix[:, 1], lo=28, order=2)
mix = np.stack(mix, axis=1)
end = int(FRAMES / FPS * SR)
fade = np.ones(len(mix))
fade[end - int(1.5 * SR) : end] = np.linspace(1, 0, int(1.5 * SR))
fade[end:] = 0
mix *= fade[:, None]
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.15) * 0.89
mix = mix[:end]

out = "public/audio/tf_trailer_score.wav"
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
print(out, f"{len(mix) / SR:.2f}s")
