"""Score for clip 1 (Why IaC?). Quiet bed that leaves room for the voice, D minor at 90 BPM like the trailer.

  python3 scripts/tf_series/clip01_score.py

Cues come from the clip's words.json, so it follows the voice-over. Writes public/audio/tf_clip01_score.wav.
"""

import json
import wave

import numpy as np
from synth import SR, braam, filt, kick, pad, pluck, reverb, riser, sub_boom

FPS, BEAT = 30, 20
W = json.load(open("src/episodes/terraform-series/clip01/words.json"))
cue = lambda l, w="", n=0: [x["s"] for x in W if x["l"] == l and x["w"].lower().startswith(w.lower())][n]
st = lambda n: 0 if n == 0 else cue(n) - 9
FRAMES = W[-1]["e"] + 78
N = int(FRAMES / FPS * SR) + SR
L, R = np.zeros(N), np.zeros(N)
sec = lambda f: f / FPS


def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    n = min(len(sig), N - i)
    th = (pan + 1) * np.pi / 4
    L[i : i + n] += sig[:n] * gain * np.cos(th)
    R[i : i + n] += sig[:n] * gain * np.sin(th)


D2 = 73.42
ROOTS = [73.42, 58.27, 87.31, 65.41]  # Dm  Bb  F  C
CHORDS = [[146.8, 174.6, 220.0], [116.5, 146.8, 174.6], [174.6, 220.0, 261.6], [130.8, 164.8, 196.0]]
bar = 4 * BEAT
press, gone = cue(11, "deletes") + 2, cue(11, "lot") + 7  # as PRESS and GONE in WhyIac.tsx
quiet = [(st(4) - 4, st(5)), (press - 4, cue(11, "rebuild"))]  # the pulse stops when things break
still = lambda f: any(a <= f < b for a, b in quiet)

add(sub_boom(2.0), 0.05, gain=0.5)
for f in range(20, st(13), BEAT):
    if not still(f):
        add(pluck(ROOTS[f // bar % 4], gain=0.24, cutoff=430 + 260 * f / FRAMES), sec(f))
for f in range(20, st(13), bar):
    add(pad(CHORDS[f // bar % 4], sec(bar) + 0.6, gain=0.09, cutoff=700 + 400 * f / FRAMES), sec(f), pan=-0.15)
for f in range(st(6), st(13), bar):
    if not still(f):
        add(kick(0.28), sec(f))
for a, b in quiet:
    add(pad([D2, D2 * 1.5], sec(b - a) + 0.4, gain=0.16, cutoff=420, attack=0.2, release=0.5), sec(a))

scale = [146.8, 164.8, 174.6, 196.0, 220.0, 233.1, 261.6]  # D minor; a note climbs with every window, as POPS in WhyIac.tsx
for i in range(20):
    f = round(8 + (cue(0, "problem") - 20) * (i / 19) ** 0.62)
    add(pluck(scale[i % 7] * 2 ** (i // 7), gain=0.2, cutoff=1300 + 90 * i), sec(f), pan=0.3 * (-1) ** i)
add(sub_boom(1.4, 90, 40), sec(cue(0, "problem")), gain=0.5)
add(braam(D2, 2.0, bright=1500), sec(cue(0, "problem")), gain=0.35)
add(braam(D2, 2.4, bright=1500), sec(cue(4, "can't")), gain=0.45)
add(sub_boom(1.8), sec(cue(4, "can't")), gain=0.6)
add(sub_boom(2.4), sec(gone), gain=0.9)
add(braam(D2, 2.6, bright=1900), sec(gone), gain=0.6)
land = -(-(cue(11, "rebuild") + 6) // 20) * 20
for i, f in enumerate(range(land, land + 40, 10)):  # each piece lands with a note
    add(kick(0.45), sec(f))
    add(pluck([146.8, 174.6, 220.0, 293.7][i], gain=0.34, cutoff=1500), sec(f), pan=0.1)
up = cue(12, "Code")
add(riser(sec(up - st(12))), sec(st(12)), gain=0.16)
add(braam(ROOTS[2], 2.6, bright=1800), sec(up + 10), gain=0.4)
add(sub_boom(2.0), sec(up + 10), gain=0.6)
add(pad([D2, D2 * 2, 174.6, 220.0, 293.7], sec(FRAMES - st(13)) + 0.4, gain=0.24, cutoff=1200, attack=0.5, release=1.4), sec(st(13)))
add(braam(D2, 3.0, bright=1700), sec(st(13) + 8), gain=0.35)

mix = np.stack([filt(L + 0.26 * reverb(L, seed=1), lo=28), filt(R + 0.26 * reverb(R, seed=2), lo=28)], axis=1)[: int(FRAMES / FPS * SR)]
a, b = int(sec(press) * SR), int(sec(gone) * SR)  # dead silence between the button and the crash
fade = int(0.05 * SR)
mix[a : a + fade] *= np.linspace(1, 0, fade)[:, None]
mix[a + fade : b] = 0
tail = int(1.4 * SR)
mix[-tail:] *= np.linspace(1, 0, tail)[:, None]
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.15) * 0.89
with wave.open("public/audio/tf_clip01_score.wav", "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
print(FRAMES, "frames", round(len(mix) / SR, 2), "s")
