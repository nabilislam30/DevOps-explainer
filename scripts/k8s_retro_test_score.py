"""Score for the Kubernetes neon-retro style test (13 s, 30 fps).

Synthesised with numpy, locked to the frames in src/episodes/k8s/retro/K8sRetroTest.tsx.
A minor, 120 BPM (one beat = 15 frames). Writes public/audio/k8s_retro_test.wav.

  python3 scripts/k8s_retro_test_score.py
"""

import wave

import numpy as np

SR = 48000
FPS = 30
FRAMES = 390
N = int(FRAMES / FPS * SR) + SR
rng = np.random.default_rng(11)
L = np.zeros(N)
R = np.zeros(N)


def sec(f):
    return f / FPS


def tt(d):
    return np.arange(int(d * SR)) / SR


def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= N:
        return
    n = min(len(sig), N - i)
    th = (pan + 1) * np.pi / 4
    L[i : i + n] += sig[:n] * gain * np.cos(th)
    R[i : i + n] += sig[:n] * gain * np.sin(th)


def filt(x, lo=None, hi=None, order=2):
    if len(x) == 0:
        return x
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    H = np.ones_like(f)
    if hi:
        H /= np.sqrt(1 + (f / hi) ** (2 * order))
    if lo:
        H /= np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
    return np.fft.irfft(X * H, n=len(x))


def saw(freq, d, detune=0.0):
    return 2 * ((tt(d) * freq * (1 + detune)) % 1.0) - 1


def square(freq, d, duty=0.5):
    return np.where((tt(d) * freq) % 1.0 < duty, 1.0, -1.0)


def kick(gain=1.0):
    t = tt(0.45)
    f = 45 + 110 * np.exp(-t * 30)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5)
    return np.tanh(1.8 * s) * gain


def snare(gain=1.0):
    t = tt(0.3)
    n = filt(rng.standard_normal(len(t)), lo=1500, hi=9000) * np.exp(-t * 18)
    body = np.sin(2 * np.pi * 200 * t) * np.exp(-t * 28) * 0.6
    return (n * 0.7 + body) * gain


def hat(gain=1.0):
    t = tt(0.08)
    return filt(rng.standard_normal(len(t)), lo=8000) * np.exp(-t * 60) * gain


def arp_note(freq, d=0.11, gain=1.0):
    t = tt(d)
    x = 0.5 * square(freq, d, 0.25) + 0.5 * saw(freq * 2, d, 0.003)
    x = filt(x, hi=2600)
    return x * np.exp(-t * 18) * np.minimum(1, t / 0.003) * gain


def bass(freq, d, gain=1.0):
    t = tt(d)
    x = saw(freq, d) + saw(freq, d, 0.006)
    x = filt(x, hi=420, order=3)
    return np.tanh(1.5 * x) * np.exp(-t * 3.0) * np.minimum(1, t / 0.005) * gain


def boom(d=2.0, gain=1.0):
    t = tt(d)
    f = 30 + 60 * np.exp(-t * 4)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.7)
    return np.tanh(1.5 * s) * gain


def braam(root, d=2.2, gain=1.0):
    t = tt(d)
    x = sum(saw(root * m, d, dt) for m in (1, 1.5, 2) for dt in (-0.006, 0, 0.007)) / 9
    x = np.tanh(2.0 * x)
    y = filt(x, hi=240, order=3) * (1 - np.exp(-t * 2.5)) + filt(x, hi=1700) * np.exp(-t * 2.5)
    return y * np.minimum(1, t / 0.03) * np.exp(-np.maximum(0, t - 0.2) / 0.9) * gain


def bitcrush_noise(d=0.25, gain=1.0):
    t = tt(d)
    n = rng.standard_normal(len(t))
    n = np.repeat(n[::24], 24)[: len(t)]  # sample-and-hold: crunchy digital noise
    return filt(n, lo=300, hi=7000) * np.exp(-t * 10) * gain


def pad(freqs, d, gain=1.0, cutoff=1400):
    t = tt(d)
    x = sum(saw(f, d, dt) for f in freqs for dt in (-0.004, 0.0035)) / (2 * len(freqs))
    return filt(x, hi=cutoff) * np.minimum(1, t / 0.6) * np.minimum(1, np.maximum(0, d - t) / 0.9) * gain


BEAT = 15
A1, F1, C2, G1 = 55.0, 43.65, 65.41, 49.0
PROG = [A1, F1, C2, G1]
CRASH = [150, 198, 240]
POD, END = 96, 300

# title: hit, braam, arp starts
add(boom(2.4), sec(4), gain=0.9)
add(braam(110, 2.6), sec(4), gain=0.5)
add(bitcrush_noise(0.3), sec(0), gain=0.5)
ARP = [1, 1.5, 2, 2.38, 2, 1.5]  # A minor shape
for i in range(int((END - 10) / (BEAT / 4))):
    f = 10 + i * BEAT / 4
    if any(c <= f < c + 8 for c in CRASH) or 240 <= f < 262:
        continue
    root = PROG[int((f // (BEAT * 4)) % 4)] * 4
    add(arp_note(root * ARP[i % len(ARP)], gain=0.16), sec(f), pan=0.35 if i % 2 else -0.35)
add(pad([220, 261.6, 329.6], sec(POD - 4), gain=0.1), sec(4))
add(bitcrush_noise(0.35, 1.0), sec(88), gain=0.6)

# pod scene: drums in, a crunchy hit and a drop on every crash
for b in range(int((240 - POD) / BEAT)):
    f = POD + b * BEAT
    add(kick(), sec(f), gain=0.75)
    add(hat(), sec(f + BEAT / 2), gain=0.22)
    if b % 2 == 1:
        add(snare(), sec(f), gain=0.35)
for b in range(int((240 - POD) / (BEAT / 2))):
    f = POD + b * BEAT / 2
    add(bass(PROG[int((f // (BEAT * 4)) % 4)], 0.22), sec(f), gain=0.45)
for c in CRASH:
    add(bitcrush_noise(0.4, 1.0), sec(c), gain=0.8)
    add(boom(1.2), sec(c), gain=0.55)
# the slam: silence, then the big one
add(braam(55, 3.0, 1.0), sec(246), gain=0.75)
add(boom(2.6), sec(246), gain=1.0)
add(pad([110, 130.8, 164.8], sec(END - 250), gain=0.12, cutoff=900), sec(250))
# end card
add(bitcrush_noise(0.35), sec(END - 4), gain=0.6)
add(boom(2.0), sec(END), gain=0.7)
add(pad([220, 261.6, 329.6, 440], sec(FRAMES - END) + 0.5, gain=0.13, cutoff=2400), sec(END))
for i in range(int((FRAMES - END - 20) / (BEAT / 4))):
    f = END + 6 + i * BEAT / 4
    add(arp_note(220 * ARP[i % len(ARP)], gain=0.1 * (1 - i / 40)), sec(f), pan=0.3 if i % 2 else -0.3)


def reverb(x, seconds=1.8, seed=1):
    r = np.random.default_rng(seed)
    t = tt(seconds)
    ir = filt(r.standard_normal(len(t)) * np.exp(-t * 3.5), hi=6500)
    ir /= np.sqrt(np.sum(ir**2))
    n = len(x) + len(ir) - 1
    nfft = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)[: len(x)]


mix = np.stack([L + 0.25 * reverb(L, seed=1), R + 0.25 * reverb(R, seed=2)], axis=1)
mix = np.stack([filt(mix[:, 0], lo=28), filt(mix[:, 1], lo=28)], axis=1)
end = int(FRAMES / FPS * SR)
fade = np.ones(len(mix))
fade[end - int(1.2 * SR) : end] = np.linspace(1, 0, int(1.2 * SR))
fade[end:] = 0
mix *= fade[:, None]
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.15) * 0.89
mix = mix[:end]
out = "public/audio/k8s_retro_test.wav"
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
print(out, f"{len(mix) / SR:.2f}s")
