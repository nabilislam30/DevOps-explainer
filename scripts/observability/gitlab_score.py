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
FRAMES = END_START + 120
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

# 2. Whooshes on every whip transition between shots.
def whoosh(start, gain=0.07):
    d = tt(0.6)
    env = np.sin(np.pi * np.minimum(1, d / 0.6)) ** 3
    sweep = filt(rng.standard_normal(len(d)), lo=300, hi=5000) * env
    add(sweep, start - 0.3, -0.4, gain * 0.6)
    add(sweep[::-1], start - 0.3, 0.4, gain * 0.4)


for k in ["replica", "bucket", "why", "restore", "fix", "quote"]:
    whoosh(S[k])
whoosh(E, 0.05)


def tick(start, gain=0.06, pan=0.0):
    d = tt(0.04)
    add(filt(rng.standard_normal(len(d)), lo=2500, hi=7000) * np.exp(-d * 160), start, pan, gain)


def thud(start, gain=0.3, f0=58):
    d = tt(1.6)
    add(np.sin(2 * np.pi * f0 * d * (1 - 0.18 * d / 1.6)) * np.exp(-d * 2.6) + filt(rng.standard_normal(len(d)), hi=200) * np.exp(-d * 9) * 0.6, start, 0, gain)


# 3. Hook: the backup slots pop in, then the stamp.
for i in range(6):
    tick(sec(100 + i * 9 + 12), 0.05, -0.3 + i * 0.12)
thud(at("hook", "nobody"), 0.28)

# 4. Replica: a data hum while replication flows, cut when it breaks; typing; the wrong-host hit; the drain.
br = at("replica", "broken")
d = tt(br - S["replica"] + 0.4)
hum = (np.sin(2 * np.pi * 220 * d) * 0.3 + filt(rng.standard_normal(len(d)), lo=1500, hi=4000) * (0.5 + 0.5 * np.sin(2 * np.pi * 8 * d))) * np.minimum(1, d * 4) * np.minimum(1, (len(d) / SR - d) * 6)
add(hum, S["replica"], 0.1, 0.03)
thud(br, 0.12, 80)
w = at("replica", "wipe")
for i in range(60):
    if rng.random() < 0.8:
        tick(w + sec(26) + i * 0.055, 0.03, 0.2)
thud(at("replica", "primary,"), 0.34, 50)
a0, b0 = at("replica", "300"), at("replica", "stop")
d = tt(b0 - a0 + 0.3)
add(filt(rng.standard_normal(len(d)), lo=200, hi=3000) * np.linspace(0.2, 1, len(d)) * np.minimum(1, (len(d) / SR - d) * 8), a0, 0, 0.05)
k = a0
while k < b0:
    tick(k, 0.025, -0.2)
    k += 0.07
thud(b0, 0.22, 46)

# 5. Bucket: a falling dive, then the hit on "empty."
e = at("bucket", "empty.")
d = tt(e - S["bucket"])
add(filt(rng.standard_normal(len(d)), lo=100, hi=900) * np.linspace(0, 1, len(d)) ** 2, S["bucket"], 0, 0.06)
thud(e, 0.32, 44)

# 6. Why: a crunch per failed run, a whoosh per email, a thump on "rejected".
for kk in range(10):
    tick(S["why"] + sec(30 + kk * 26), 0.07, -0.3)
    thud(S["why"] + sec(30 + kk * 26), 0.05, 90)
m = at("why", "each")
for i in range(7):
    d = tt(0.5)
    add(filt(rng.standard_normal(len(d)), lo=600, hi=4000) * np.sin(np.pi * d / 0.5) ** 2, m + sec(i * 5), 0.4 - i * 0.12, 0.03)
thud(at("why", "rejected"), 0.26, 52)

# 7. Restore: shutter click on the snapshot, counter ticks, hits on the numbers.
sn = at("restore", "snapshot") + sec(4)
tick(sn, 0.12, 0)
tick(sn + 0.06, 0.08, 0)
dn, pr = at("restore", "18"), at("restore", "5000")
k = dn - sec(6)
while k < pr - sec(10):
    tick(k, 0.02, 0.3)
    k += 0.12
thud(dn, 0.22, 62)
for i in range(3):
    thud(pr + sec(i * 8), 0.16, 55 + i * 4)


# 8. Fix: a soft blip as each check-in lands, silence after the miss, a phone buzz and chime on the page.
def blip(start, fr=880, gain=0.05):
    d = tt(0.25)
    add(np.sin(2 * np.pi * fr * d) * np.exp(-d * 26) * np.minimum(1, d * 600), start, 0.2, gain)


miss = at("fix", "doesn't")
k = 0
while S["fix"] + sec(10 + k * 22) < miss - sec(8):
    blip(S["fix"] + sec(10 + k * 22 + 18), 880, 0.035)
    k += 1
p = at("fix", "paged.")
d = tt(1.4)
buzz = np.sign(np.sin(2 * np.pi * 150 * d)) * (np.sin(2 * np.pi * 3.5 * d) > 0) * np.exp(-d * 0.8)
add(filt(buzz, hi=900), p, 0, 0.05)


def bell(fr, dur=2.0):
    d = tt(dur)
    return (np.sin(2 * np.pi * fr * d) + 0.35 * np.sin(2 * np.pi * fr * 2.76 * d) * np.exp(-d * 6)) * np.exp(-d * 2.2) * np.minimum(1, d * 400)


for s0, g in [(p, 0.14), (p + 1.0, 0.06)]:
    add(bell(659.25), s0, -0.15, g)
    add(bell(987.77), s0 + 0.16, 0.15, g * 0.85)
# 9. End card: a low, open chord swell.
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
