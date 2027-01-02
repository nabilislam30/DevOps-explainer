"""Score for the opening story. Office hum, a tightening pulse, silence, then the fall. D minor, like the other clips.

  python3 scripts/tf_series/opening_score.py

Frames match the constants in opening/Opening.tsx. Writes public/audio/tf_opening_score.wav.
"""

import json
import wave

import numpy as np
from synth import SR, braam, filt, kick, pad, pluck, reverb, riser, sub_boom

FPS, FRAMES = 30, 948  # 36 frames past the join, fading out under clip 1
W = json.load(open("src/episodes/terraform-series/opening/words.json"))
cue = lambda l, w="", n=0: [x["s"] for x in W if x["l"] == l and x["w"].lower().startswith(w.lower())][n]
ZERO, GETS_IT, CREAK = 270, 176, cue(5) - 2
WIND = CREAK + 16
SLAM = WIND + 24 + 40
TUNNEL, WORLDS, LAND, TITLE = 488, cue(6, "and"), 690, 796
KNOCKS = [cue(7) + 2, cue(7) + 9, cue(7) + 16]
N = int(FRAMES / FPS * SR) + SR
L, R = np.zeros(N), np.zeros(N)
sec = lambda f: f / FPS


def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    n = min(len(sig), N - i)
    th = (pan + 1) * np.pi / 4
    L[i : i + n] += sig[:n] * gain * np.cos(th)
    R[i : i + n] += sig[:n] * gain * np.sin(th)


def wind(dur, lo=180, hi=2600):
    """A rising rush of air: noise whose bright part grows towards the end."""
    t = np.arange(int(dur * SR)) / SR
    x = np.random.default_rng(5).standard_normal(len(t))
    u = t / dur
    low, high = filt(x, lo=lo, hi=600), filt(x, lo=600, hi=hi)
    wob = 0.75 + 0.25 * np.sin(2 * np.pi * (1.5 + 3 * u) * t)
    return (low * u**0.8 + 0.8 * high * u**2.4) * wob


def glass(gain=1.0):
    """A knuckle on a phone screen: a short low thump with a glassy ring."""
    t = np.arange(int(0.22 * SR)) / SR
    return gain * (np.sin(2 * np.pi * 190 * t) * np.exp(-t * 42) + 0.28 * np.sin(2 * np.pi * 2350 * t) * np.exp(-t * 60) + 0.16 * np.sin(2 * np.pi * 3710 * t) * np.exp(-t * 80))


D2 = 73.42
# the office: a low hum, and one pulse a second that doubles for the last three
add(pad([D2, D2 * 1.5], sec(ZERO) + 0.1, gain=0.15, cutoff=420, attack=0.6, release=0.1), 0)
beats = list(range(0, 180, 30)) + list(range(180, 240, 15)) + [f for f in np.arange(240, ZERO - 4, 7.5)]
for i, f in enumerate(beats):
    add(pluck(D2 * (1 if i % 2 == 0 else 1.5), gain=0.24 + 0.16 * f / ZERO, cutoff=420 + 900 * f / ZERO), sec(f))
    if f >= 150:
        add(kick(0.2 + 0.25 * (f - 150) / 120), sec(f))
add(braam(D2, 1.4, bright=1500), sec(GETS_IT), gain=0.34)
add(riser(sec(64)), sec(ZERO - 64), gain=0.34)
# zero, then nothing at all
add(sub_boom(2.0), sec(ZERO), gain=0.9)
add(braam(D2, 1.5, bright=1900), sec(ZERO), gain=0.6)
# the manual wakes up
add(pad([D2 * 2, 174.6, 220.0], sec(SLAM - CREAK), gain=0.16, cutoff=1100, attack=0.5, release=0.05), sec(CREAK))
add(wind(sec(SLAM - WIND + 4)), sec(WIND - 4), gain=0.34)
add(sub_boom(1.6), sec(SLAM), gain=0.8)
# falling
add(wind(sec(20)), sec(TUNNEL - 20), gain=0.3)
for f in range(TUNNEL, LAND - 14, 10):
    k = (f - TUNNEL) // 10
    add(pluck([146.8, 220.0, 174.6, 293.7][k % 4], gain=0.22, cutoff=1500), sec(f), pan=0.35 * (-1) ** k)
    if k % 2 == 0:
        add(kick(0.34), sec(f))
add(pad([D2, 146.8, 220.0], sec(WORLDS - TUNNEL) + 0.5, gain=0.2, cutoff=1000, attack=0.2, release=0.5), sec(TUNNEL))
add(braam(87.31, 2.8, bright=2000), sec(WORLDS), gain=0.5)
add(pad([87.31, 174.6, 220.0, 261.6, 349.2], sec(LAND - WORLDS) - 0.3, gain=0.26, cutoff=1700, attack=0.3, release=0.3), sec(WORLDS))
add(sub_boom(1.2), sec(LAND), gain=0.6)
for a in KNOCKS:
    add(glass(0.95), sec(a))
# title
add(sub_boom(2.0), sec(TITLE), gain=0.6)
add(braam(D2, 3.0, bright=1800), sec(TITLE), gain=0.5)
add(pad([D2, D2 * 2, 174.6, 220.0, 293.7], sec(FRAMES - TITLE) + 0.3, gain=0.24, cutoff=1300, attack=0.3, release=1.2), sec(TITLE))

mix = np.stack([filt(L + 0.24 * reverb(L, seed=1), lo=28), filt(R + 0.24 * reverb(R, seed=2), lo=28)], axis=1)[: int(FRAMES / FPS * SR)]
fade = int(0.04 * SR)
for a, b in [(ZERO + 24, CREAK), (SLAM + 20, TUNNEL - 20)]:  # silence after the crash and after the slam
    i, j = int(sec(a) * SR), int(sec(b) * SR)
    mix[i : i + 5 * fade] *= np.linspace(1, 0, 5 * fade)[:, None]
    mix[i + 5 * fade : j] = 0
tail = int(1.2 * SR)
mix[-tail:] *= np.linspace(1, 0, tail)[:, None]
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.15) * 0.89
with wave.open("public/audio/tf_opening_score.wav", "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
print(FRAMES, "frames", round(len(mix) / SR, 2), "s")
