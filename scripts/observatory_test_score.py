"""Sound bed for the Observability "Observatory" style test (10 s, 30 fps).

Synthesised with numpy, locked to the frames in src/episodes/observability/ObservatoryTest.tsx:
a low drone, the drum clock ticking, the pen scratching (louder where the trace moves fast),
a sub rumble as the quake passes under the pen (frame 168), and a soft two-note alert chime on the
card (frame 182). Writes public/audio/observatory_test_raw.wav; then loudnorm plus a -1.1 dB trim (single-pass loudnorm reads hot on
a 10 s clip; measured -16.0 LUFS, -2.6 dBTP)
gives public/audio/observatory_test.wav.

  python3 scripts/observatory_test_score.py
"""

import subprocess
import wave

import numpy as np

SR = 48000
FPS = 30
FRAMES = 300
N = int(FRAMES / FPS * SR)
rng = np.random.default_rng(7)
L = np.zeros(N)
R = np.zeros(N)

# Must match ObservatoryTest.tsx
PEN_START, PEN_END, X_START, X_END = 20, 200, 100, 720
QUAKE_X, QUAKE_W = 610, 36
CARD = 182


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
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    H = np.ones_like(f)
    if hi:
        H /= np.sqrt(1 + (f / hi) ** (2 * order))
    if lo:
        H /= np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
    return np.fft.irfft(X * H, n=len(x))


t = tt(FRAMES / FPS)

# 1. Drone: D2 + A2 + D3, slow swell, darker before the quake and opening up after the alert.
swell = np.interp(t, [0, 1.5, 5.0, 6.2, 10], [0, 0.7, 0.8, 1.0, 0.85])
drone = sum(a * np.sin(2 * np.pi * fr * t + p) for fr, a, p in [(73.42, 1, 0), (110.0, 0.6, 1), (146.83, 0.35, 2), (220.0, 0.12, 3)])
drone *= 1 + 0.08 * np.sin(2 * np.pi * 0.25 * t)
add(filt(drone, hi=900) * swell, 0, gain=0.10)

# 2. Drum clock: a soft woody tick every half second.
for k in range(int(FRAMES / FPS * 2)):
    d = tt(0.05)
    tick = filt(rng.standard_normal(len(d)), lo=900, hi=3500) * np.exp(-d * 120)
    add(tick, k * 0.5 + 0.12, pan=0.35, gain=0.05)

# 3. Pen scratch: band-passed noise, gain follows how fast the trace moves under the pen.
pen_t = t
pen_f = pen_t * FPS
x = X_START + (pen_f - PEN_START) * (X_END - X_START) / (PEN_END - PEN_START)
on = (pen_f >= PEN_START).astype(float)  # the paper keeps moving to the end
q = np.exp(-((x - QUAKE_X) ** 2) / (2 * QUAKE_W**2))
dxdt = (X_END - X_START) / ((PEN_END - PEN_START) / FPS)  # px per second
slope = np.abs(120 * q * np.cos(x / 4.2) / 4.2) * dxdt / 600
env = on * (0.25 + np.clip(slope, 0, 3))
env = np.convolve(env, np.ones(480) / 480, mode="same")
scratch = filt(rng.standard_normal(N), lo=1800, hi=6000) * env
add(scratch, 0, pan=0.25, gain=0.05)

# 4. Quake: a sub rumble centred on the moment the pen crosses the quake.
qf = PEN_START + (QUAKE_X - X_START) / (X_END - X_START) * (PEN_END - PEN_START)
qenv = np.exp(-((t - sec(qf)) ** 2) / (2 * 0.45**2))
rumble = filt(rng.standard_normal(N), hi=90) * 6 + np.sin(2 * np.pi * 43 * t) * 0.8
add(rumble * qenv, 0, gain=0.35)
d = tt(2.5)
add(np.sin(2 * np.pi * 52 * d * (1 - 0.15 * d / 2.5)) * np.exp(-d * 1.6), sec(qf) - 0.1, gain=0.3)


# 5. Alert chime: two soft bell partials, then a quieter repeat.
def bell(fr, dur=1.8):
    d = tt(dur)
    return (np.sin(2 * np.pi * fr * d) + 0.35 * np.sin(2 * np.pi * fr * 2.76 * d) * np.exp(-d * 6)) * np.exp(-d * 2.4) * np.minimum(1, d * 400)


for start, g in [(CARD, 0.16), (CARD + 30, 0.08)]:
    add(bell(659.25), sec(start), pan=-0.15, gain=g)
    add(bell(987.77), sec(start + 5), pan=0.15, gain=g * 0.85)


def reverb(x, seconds=2.2, seed=1):
    r = np.random.default_rng(seed)
    d = tt(seconds)
    ir = filt(r.standard_normal(len(d)) * np.exp(-d * 3.0), hi=6000)
    ir /= np.sqrt(np.sum(ir**2))
    n = len(x) + len(ir) - 1
    nfft = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)[: len(x)]


mix = np.stack([L + 0.3 * reverb(L, seed=1), R + 0.3 * reverb(R, seed=2)], axis=1)
mix = np.stack([filt(mix[:, 0], lo=30), filt(mix[:, 1], lo=30)], axis=1)
fade = np.ones(N)
fade[: int(0.3 * SR)] = np.linspace(0, 1, int(0.3 * SR))
fade[N - int(1.0 * SR) :] = np.linspace(1, 0, int(1.0 * SR))
mix *= fade[:, None]
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.1) * 0.8
raw = "public/audio/observatory_test_raw.wav"
with wave.open(raw, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())

out = "public/audio/observatory_test.wav"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11,volume=-1.1dB", "-ar", "48000", out], check=True)
print(out)
