"""Instruments for the Terraform clip scores, taken from scripts/tf_trailer_score.py so every clip sounds like the trailer."""

import numpy as np

SR = 48000
rng = np.random.default_rng(7)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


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
