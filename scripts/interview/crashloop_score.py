"""Sound bed for Interview Questions #01 (CrashLoopBackOff). Numpy only, no samples.

Cues come from src/episodes/interview/crashloop/vo.ts (estimated word timings, local to the body, which starts after
the 3 s face-cam intro), so the bed follows the captions. Re-run after the real voice-over replaces vo.ts, and remix the
bed about 14 dB under the voice. Writes public/audio/iq_crashloop_bed.wav (mastered later with loudnorm).

  python3 scripts/interview/crashloop_score.py
"""
import json, re, wave
import numpy as np

SR, FPS = 48000, 30
INTRO, OUTRO = 90, 90
src = open("src/episodes/interview/crashloop/vo.ts").read()
START = json.loads(re.search(r"VO_START = (\{.*?\}) as const", src).group(1))
WORDS = json.loads(re.search(r"VO_WORDS: [^=]+= (\{.*\});", src).group(1))
VO_END = int(re.search(r"VO_END = (\d+)", src).group(1))
BODY = VO_END + 16
FRAMES = INTRO + BODY + OUTRO
N = int(FRAMES / FPS * SR)
rng = np.random.default_rng(11)
L, R = np.zeros(N), np.zeros(N)


def clean(w):
    return re.sub(r"[^a-z0-9'-]", "", w.lower())


def at(sec, word, n=0):
    return [t for w, t in WORDS[sec] if clean(w) == clean(word)][n]


def g(local):  # local body frame -> seconds on the full timeline
    return (INTRO + local) / FPS


def tt(d):
    return np.arange(int(d * SR)) / SR


def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i < 0 or i >= N:
        return
    n = min(len(sig), N - i)
    th = (pan + 1) * np.pi / 4
    L[i:i + n] += sig[:n] * gain * np.cos(th)
    R[i:i + n] += sig[:n] * gain * np.sin(th)


def filt(x, lo=None, hi=None, order=2):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    H = np.ones_like(f)
    if hi:
        H /= np.sqrt(1 + (f / hi) ** (2 * order))
    if lo:
        H /= np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
    return np.fft.irfft(X * H, n=len(x))


def tick(s, gain=0.06, pan=0.0, lo=2500, hi=7000, dec=160):
    d = tt(0.05)
    add(filt(rng.standard_normal(len(d)), lo=lo, hi=hi) * np.exp(-d * dec), s, pan, gain)


def thud(s, gain=0.3, f0=55):
    d = tt(1.4)
    add(np.sin(2 * np.pi * f0 * d * (1 - 0.2 * d / 1.4)) * np.exp(-d * 3) + filt(rng.standard_normal(len(d)), hi=220) * np.exp(-d * 10) * 0.5, s, 0, gain)


def ping(s, f0=880, gain=0.08, pan=0.0):
    d = tt(1.2)
    add((np.sin(2 * np.pi * f0 * d) + 0.4 * np.sin(2 * np.pi * f0 * 2.01 * d)) * np.exp(-d * 4), s, pan, gain)


def whoosh(s, gain=0.08):
    d = tt(0.6)
    env = np.sin(np.pi * d / 0.6) ** 3
    w = filt(rng.standard_normal(len(d)), lo=300, hi=5000) * env
    add(w, s - 0.3, -0.4, gain * 0.6)
    add(w[::-1], s - 0.3, 0.4, gain * 0.4)


t = tt(FRAMES / FPS)
S = {k: g(v) for k, v in START.items()}
END = g(BODY)

# 1. Pad: A minor colour, low and cool; a pulse joins in the answer and lifts on the takeaway.
lvl = np.interp(t, [0, 1, S["hook"], S["status"], S["takeaway"], END, FRAMES / FPS], [0.0, 0.5, 0.7, 0.85, 0.75, 0.9, 0.6])
pad = sum(a * np.sin(2 * np.pi * fr * t + p) for fr, a, p in [(55.0, 1, 0), (110.0, 0.5, 1), (164.81, 0.25, 2), (130.81, 0.18, 3)])
lift = np.interp(t, [S["takeaway"], S["takeaway"] + 1.5], [0, 1]) * sum(a * np.sin(2 * np.pi * fr * t) for fr, a in [(220.0, 0.2), (261.63, 0.14), (329.63, 0.12)])
add(filt((pad + lift) * (1 + 0.08 * np.sin(2 * np.pi * 0.25 * t)), hi=1000) * lvl, 0, gain=0.09)
k = S["status"]
while k < S["takeaway"]:
    d = tt(0.25)
    add(np.sin(2 * np.pi * 48 * d) * np.exp(-d * 18), k, 0, 0.16)
    k += 60 / 104

# 2. Room: the wall clock ticks once a second (in step with the second hand), louder in the close-up.
for s in range(0, int(START["status"] / FPS) + 1):
    fr = s * 30 + 3
    if fr < START["status"]:
        tick(g(fr), 0.13 if fr < 60 else 0.07, 0.3, lo=1800, hi=6000, dec=120)
# question words landing
qAt = at("hook", "asks") + 26
for i in range(11):
    tick(g(qAt + i * 5 + 4), 0.03, -0.2 + i * 0.04)
thud(g(qAt + 6 * 5 + 6), 0.14, 70)  # "CrashLoopBackOff." lands
tick(g(START["testing"] + 26), 0.06)  # strike
ping(g(START["testing"] + 36), 660, 0.06)

# 3. Status: crash, then a rising back-off whine that gets longer each time.
RUNF, WAITF = 9, [10, 14, 20, 27, 36, 48]
c0 = at("status", "keeps") - 4
for w in WAITF:
    crash = c0 + RUNF
    thud(g(crash), 0.2, 62)
    tick(g(crash), 0.08, 0, lo=800, hi=5000, dec=60)
    d = tt(w / FPS)
    add(np.sin(2 * np.pi * (500 + 400 * d / (w / FPS)) * d) * np.minimum(1, d * 20) * 0.5, g(crash + 6), 0.2, 0.025)
    c0 = crash + 6 + w

# 4. Terminal: keys for each command, a ping per highlighted clue.
def typing(start_local, chars):
    for i in range(chars):
        if rng.random() < 0.85:
            tick(g(start_local) + i / (1.3 * FPS), 0.035, 0.15, lo=2000, hi=8000, dec=220)


POD = "api-7d9f8c6b5-x2kqp"
typing(START["describe"] + 4, len(f"kubectl describe pod {POD}"))
ping(g(at("describe", "137")), 990, 0.09)
thud(g(at("describe", "OOMKilled")), 0.18, 60)
ping(g(at("describe", "memory")), 740, 0.06)
typing(at("logs", "kubectl"), len(f"kubectl logs {POD} --previous"))
ping(g(at("logs", "last")), 880, 0.08)

# 5. Causes: a slide-in per card.
for cue in [START["causes"] + 8, at("causes", "dies"), at("causes", "Secret"), at("causes", "liveness")]:
    whoosh(g(cue), 0.04)
    tick(g(cue + 8), 0.05)

# 6. Wrong answer: strike, delete, respawn, crash again.
thud(g(at("wrong", "won't") + 8), 0.26, 50)
typing(START["wrong"] + 4, len(f"kubectl delete pod {POD}"))
ping(g(at("wrong", "new") - 2), 520, 0.06)
thud(g(at("wrong", "same") + 2), 0.24, 58)

# 7. Takeaway chime.
for i, fr in enumerate([440.0, 554.37, 659.25]):
    ping(g(at("takeaway", "fix") + i * 3), fr, 0.07, -0.2 + i * 0.2)

for key in ["testing", "status", "describe", "causes", "wrong", "takeaway"]:
    whoosh(S[key])
whoosh(g(0), 0.06)
whoosh(END, 0.06)

fade = np.minimum(1, t / 0.3) * np.minimum(1, (FRAMES / FPS - t) / 0.8)
L *= fade
R *= fade
peak = max(np.abs(L).max(), np.abs(R).max())
out = np.stack([L, R], 1) / peak * 0.8
with wave.open("public/audio/iq_crashloop_bed.wav", "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((out * 32767).astype(np.int16).tobytes())
print("frames", FRAMES, "seconds", round(FRAMES / FPS, 2))
