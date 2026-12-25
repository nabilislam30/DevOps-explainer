"""Sound bed for the Observability pilot (GitLab, 31 Jan 2017). Numpy only.

Cues are read from src/episodes/observability/gitlab/vo.ts (estimated word timings), so the bed moves with the
captions; re-run after the real voice-over replaces vo.ts. Writes public/audio/obs_gitlab_bed.wav at -16 LUFS for
the no-voice draft. When the voice-over goes in, the bed should be remixed about 14 dB under it.

  python3 scripts/observability/gitlab_score.py
"""

import json
import re
import subprocess
import wave

import numpy as np

SR = 48000
FPS = 30
src = open("src/episodes/observability/gitlab/vo.ts").read()
START = json.loads(re.search(r"VO_START = (\{.*?\}) as const", src).group(1))
WORDS = json.loads(re.search(r"VO_WORDS: [^=]+= (\{.*\});", src).group(1))
VO_END = int(re.search(r"VO_END = (\d+)", src).group(1))
END_START = VO_END + 10
FRAMES = END_START + 110
N = int(FRAMES / FPS * SR)
rng = np.random.default_rng(3)
L = np.zeros(N)
R = np.zeros(N)


def clean(w):
    return re.sub(r"[^a-z0-9:']", "", w.lower())


def at(sec, word, n=0):
    hits = [t for w, t in WORDS[sec] if clean(w) == clean(word)]
    return hits[n] / FPS


def tt(d):
    return np.arange(int(d * SR)) / SR


def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= N or i < 0:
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


def sec(f):
    return f / FPS


t = tt(FRAMES / FPS)
S = {k: sec(v) for k, v in START.items()}
E = sec(END_START)

# 1. Drone: D minor colour, darker through the incident, opening up for the fix and the end card.
lvl = np.interp(t, [0, 1.5, S["fix"] - 0.5, S["fix"] + 1.0, E, E + 2, FRAMES / FPS], [0, 0.75, 0.85, 0.65, 0.7, 0.95, 0.9])
low = sum(a * np.sin(2 * np.pi * fr * t + p) for fr, a, p in [(73.42, 1, 0), (110.0, 0.55, 1), (146.83, 0.3, 2)])
lift = np.interp(t, [S["fix"], S["fix"] + 3], [0, 1]) * sum(a * np.sin(2 * np.pi * fr * t) for fr, a in [(220.0, 0.18), (293.66, 0.12), (349.23, 0.08)])
add(filt((low + lift) * (1 + 0.07 * np.sin(2 * np.pi * 0.2 * t)), hi=1100) * lvl, 0, gain=0.10)

# 2. Drum clock ticks while a drum is on screen.
for a, b in [(0, S["replica"]), (S["why"], S["restore"]), (S["fix"], E)]:
    k = a + 0.12
    while k < b:
        d = tt(0.05)
        add(filt(rng.standard_normal(len(d)), lo=900, hi=3500) * np.exp(-d * 120), k, pan=0.35, gain=0.045)
        k += 0.5


# 3. Pen scratch bursts as rows ink in.
def scratch(start, dur, gain=0.03, pan=0.2):
    d = tt(dur)
    env = np.minimum(1, d * 30) * np.minimum(1, (dur - d) * 30)
    add(filt(rng.standard_normal(len(d)), lo=1800, hi=6000) * env, start, pan, gain)


scratch(sec(10), 25 * 5 / FPS)
scratch(S["why"] + sec(4), 25 * 4 / FPS)
scratch(S["fix"] + sec(4), 12 * 4 / FPS)
scratch(S["restore"], 70 / FPS, gain=0.022)


# 4. Hits.
def thud(start, gain=0.3, f0=58):
    d = tt(1.6)
    add(np.sin(2 * np.pi * f0 * d * (1 - 0.18 * d / 1.6)) * np.exp(-d * 2.6) + filt(rng.standard_normal(len(d)), hi=200) * np.exp(-d * 9) * 0.6, start, 0, gain)


def tick(start, gain=0.06, pan=0.0):
    d = tt(0.04)
    add(filt(rng.standard_normal(len(d)), lo=2500, hi=7000) * np.exp(-d * 160), start, pan, gain)


thud(at("hook", "nobody"), 0.28)  # NO RECENT BACKUP stamp
thud(at("replica", "primary,"), 0.32, 50)  # command lands on db1
# wipe: a falling noise sweep from "300" to "stop"
a, b = at("replica", "300"), at("replica", "stop")
d = tt(b - a + 0.3)
sweep = filt(rng.standard_normal(len(d)), lo=200, hi=3000) * np.linspace(0.2, 1, len(d)) * np.minimum(1, (len(d) / SR - d) * 8)
add(sweep, a, 0, 0.05)
thud(b, 0.22, 46)
# drawer: slide then clunk, then a dull hit on "empty."
o = at("bucket", "latest") - sec(4)
d = tt(0.9)
add(filt(rng.standard_normal(len(d)), lo=150, hi=1200) * np.sin(np.pi * d / 0.9) ** 2, o, -0.2, 0.08)
thud(o + 0.85, 0.18, 70)
thud(at("bucket", "empty."), 0.3, 44)
# why: an error tick per row, a whoosh per email, a thump on "rejected"
for k in range(25):
    tick(S["why"] + sec(12 + k * 4), 0.035, pan=-0.3)
m = at("why", "each")
for i in range(6):
    d = tt(0.5)
    add(filt(rng.standard_normal(len(d)), lo=600, hi=4000) * np.sin(np.pi * d / 0.5) ** 2, m + sec(i * 4), 0.4 - i * 0.15, 0.03)
thud(at("why", "rejected"), 0.26, 52)
# restore: two weight hits on the numbers
thud(at("restore", "18"), 0.22, 62)
thud(at("restore", "5000"), 0.22, 55)


# 5. Fix: a soft blip per check-in row, silence for the missed ones, a chime when the page fires.
def blip(start, fr=880, gain=0.05):
    d = tt(0.25)
    add(np.sin(2 * np.pi * fr * d) * np.exp(-d * 26) * np.minimum(1, d * 600), start, 0.2, gain)


for k in range(12):
    blip(S["fix"] + sec(4 + k * 4 + 6), 880, 0.03)


def bell(fr, dur=2.0):
    d = tt(dur)
    return (np.sin(2 * np.pi * fr * d) + 0.35 * np.sin(2 * np.pi * fr * 2.76 * d) * np.exp(-d * 6)) * np.exp(-d * 2.2) * np.minimum(1, d * 400)


p = at("fix", "paged.")
for s0, g in [(p, 0.15), (p + 1.0, 0.07)]:
    add(bell(659.25), s0, -0.15, g)
    add(bell(987.77), s0 + 0.16, 0.15, g * 0.85)
# end card: a low, open chord swell
d = tt(FRAMES / FPS - E)
chord = sum(np.sin(2 * np.pi * fr * d) for fr in (146.83, 220.0, 293.66, 440.0)) * np.minimum(1, d / 1.2)
add(filt(chord, hi=1800), E - 0.2, 0, 0.05)


def reverb(x, seconds=2.4, seed=1):
    r = np.random.default_rng(seed)
    d = tt(seconds)
    ir = filt(r.standard_normal(len(d)) * np.exp(-d * 2.8), hi=6000)
    ir /= np.sqrt(np.sum(ir**2))
    n = len(x) + len(ir) - 1
    nfft = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)[: len(x)]


mix = np.stack([L + 0.3 * reverb(L, seed=1), R + 0.3 * reverb(R, seed=2)], axis=1)
mix = np.stack([filt(mix[:, 0], lo=30), filt(mix[:, 1], lo=30)], axis=1)
fade = np.ones(N)
fade[: int(0.3 * SR)] = np.linspace(0, 1, int(0.3 * SR))
fade[N - int(1.5 * SR) :] = np.linspace(1, 0, int(1.5 * SR))
mix *= fade[:, None]
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.1) * 0.8
raw = "public/audio/obs_gitlab_bed_raw.wav"
with wave.open(raw, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())


def measure(path):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    summ = out[out.rfind("Summary:") :]
    return float(re.search(r"I:\s+(-?[\d.]+) LUFS", summ).group(1)), float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", summ).group(1))


# Two passes: measure, then a plain gain to -16 LUFS (checked against the -1.5 dBTP ceiling).
i0, _ = measure(raw)
out = "public/audio/obs_gitlab_bed.wav"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", f"volume={-16 - i0:.2f}dB,alimiter=limit=0.84:level=false", "-ar", "48000", out], check=True)
i1, tp = measure(out)
print(out, f"{FRAMES / FPS:.1f}s", f"{i1} LUFS", f"{tp} dBTP")
