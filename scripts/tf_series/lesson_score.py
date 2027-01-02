"""Scores for the clips from 2 on. Same quiet D minor bed as clip 1, with accents on each clip's big moments.

  python3 scripts/tf_series/lesson_score.py 2 3      (needs numpy)

Cues come from the clip's words.json, so the music follows the voice-over. Writes public/audio/tf_clipNN_score.wav.
"""

import json
import sys
import wave

import numpy as np
from synth import SR, braam, filt, kick, pad, pluck, reverb, riser, sub_boom

FPS, BEAT = 30, 20
D2 = 73.42
DM = [(73.42, [146.8, 174.6, 220.0]), (58.27, [116.5, 146.8, 174.6]), (87.31, [174.6, 220.0, 261.6]), (65.41, [130.8, 164.8, 196.0])]  # Dm Bb F C
SCALE = [146.8, 164.8, 174.6, 196.0, 220.0, 233.1, 261.6]
sec = lambda f: f / FPS


def clip2(c, st):
    """quiet stretches, drums from, hits [frame, size], rising notes, last lift"""
    run2 = c(2, "runs") + 4
    return dict(chords=DM, quiet=[(c(2, "drops") - 2, run2), (c(8, "deletes") + 2, c(8, "next"))], drums=st(4),
                hits=[(c(0, "about") + 4, 1.0), (run2 + 26, 0.9), (c(7, "still"), 0.5), (c(8, "deletes") + 10, 0.7)],
                notes=[c(7, "100") - 6 + i * 7 for i in range(7)] + [c(5, "builds") + 6, c(5, "builds") + 13, c(8, "puts") + 4, c(10, "adds") + 8, c(10, "adds") + 17], lift=(st(12), c(12, "Terraform") + 20))


def clip3(c, st):
    return dict(chords=DM[2:] + DM[:2], quiet=[(c(11, "quote"), c(11, "points") - 10)], drums=st(2),
                hits=[(c(0, "you", 1) + 10, 0.6), (c(1, "Every") + 32, 0.6), (c(6, "quotes."), 0.35), (c(10, "one.") - 2, 0.5)],
                notes=[c(2, "first"), c(3, "aws_instance") - 3, c(4, "web,") - 4, c(7, "provider"), c(8, "data"), c(8, "variable"), c(8, "output"), c(12, "pick"), c(12, "name"), c(12, "fill")], lift=(st(12), c(12, "That's") + 6))


def build(num, plan):
    words = json.load(open(f"src/episodes/terraform-series/clip{num:02d}/words.json"))
    cue = lambda l, w="", n=0: [x["s"] for x in words if x["l"] == l and x["w"].lower().startswith(w.lower())][n]
    st = lambda n: 0 if n == 0 else cue(n) - 9
    frames = words[-1]["e"] + 78
    n = int(frames / FPS * SR) + SR
    lr = np.zeros((2, n))

    def add(sig, start, pan=0.0, gain=1.0):
        i = int(start * SR)
        k = min(len(sig), n - i)
        th = (pan + 1) * np.pi / 4
        lr[0, i : i + k] += sig[:k] * gain * np.cos(th)
        lr[1, i : i + k] += sig[:k] * gain * np.sin(th)

    p = plan(cue, st)
    bar, end = 4 * BEAT, st(13)
    still = lambda f: any(a <= f < b for a, b in p["quiet"])
    chord = lambda f: p["chords"][f // bar % 4]
    add(sub_boom(2.0), 0.05, gain=0.5)
    for f in range(20, end, BEAT):
        if not still(f):
            add(pluck(chord(f)[0], gain=0.24, cutoff=430 + 260 * f / frames), sec(f))
    for f in range(20, end, bar):
        add(pad(chord(f)[1], sec(bar) + 0.6, gain=0.09, cutoff=700 + 400 * f / frames), sec(f), pan=-0.15)
        if f >= p["drums"] and not still(f):
            add(kick(0.28), sec(f))
    for a, b in p["quiet"]:
        add(pad([D2, D2 * 1.5], sec(b - a) + 0.4, gain=0.16, cutoff=420, attack=0.2, release=0.5), sec(a))
    for f, size in p["hits"]:
        add(braam(D2, 2.2, bright=1500), sec(f), gain=0.45 * size)
        add(sub_boom(1.8), sec(f), gain=0.7 * size)
    for i, f in enumerate(sorted(p["notes"])):
        add(pluck(SCALE[i % 7] * 2 ** (i // 7), gain=0.26, cutoff=1400), sec(f), pan=0.25 * (-1) ** i)
    a, b = p["lift"]
    add(riser(sec(b - a)), sec(a), gain=0.16)
    add(braam(87.31, 2.6, bright=1800), sec(b), gain=0.4)
    add(sub_boom(2.0), sec(b), gain=0.6)
    add(pad([D2, D2 * 2, 174.6, 220.0, 293.7], sec(frames - end) + 0.4, gain=0.24, cutoff=1200, attack=0.5, release=1.4), sec(end))
    add(braam(D2, 3.0, bright=1700), sec(end + 8), gain=0.35)
    mix = np.stack([filt(ch + 0.26 * reverb(ch, seed=s + 1), lo=28) for s, ch in enumerate(lr)], axis=1)[: int(frames / FPS * SR)]
    tail = int(1.4 * SR)
    mix[-tail:] *= np.linspace(1, 0, tail)[:, None]
    mix = np.tanh(mix / np.max(np.abs(mix)) * 1.15) * 0.89
    with wave.open(f"public/audio/tf_clip{num:02d}_score.wav", "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype("<i2").tobytes())
    print(num, frames, "frames", round(len(mix) / SR, 2), "s")


for num in map(int, sys.argv[1:] or ["2", "3"]):
    build(num, {2: clip2, 3: clip3}[num])
