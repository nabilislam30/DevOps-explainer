"""Shared synth for Interview Questions sound beds (numpy only, no samples).

  from score_lib import Bed
  b = Bed("src/episodes/interview/k8s01/vo.ts")   # reads VO_START / VO_WORDS / VO_END
  b.pad(); b.room_clock(); ...; b.write("public/audio/iq_k8s01_bed.wav")

Times: b.g(local_frame) converts a body-local frame to seconds on the full timeline (after the 3 s intro slot).
The bed is written peak-normalised; the episode is mastered later with loudnorm (-16 LUFS / -1.5 dBTP).
With a voice-over, remix the bed about 14 dB under it.
"""
import json, re, wave
import numpy as np

SR, FPS = 48000, 30


class Bed:
    def __init__(self, vo_path, intro=90, outro=90, tail=16, seed=11):
        src = open(vo_path).read()
        self.START = json.loads(re.search(r"VO_START = (\{.*?\}) as const", src).group(1))
        self.WORDS = json.loads(re.search(r"VO_WORDS: [^=]+= (\{.*\});", src).group(1))
        self.VO_END = int(re.search(r"VO_END = (\d+)", src).group(1))
        self.INTRO, self.OUTRO = intro, outro
        self.BODY = self.VO_END + tail
        self.FRAMES = intro + self.BODY + outro
        self.N = int(self.FRAMES / FPS * SR)
        self.L, self.R = np.zeros(self.N), np.zeros(self.N)
        self.rng = np.random.default_rng(seed)
        self.t = np.arange(self.N) / SR
        self.S = {k: self.g(v) for k, v in self.START.items()}
        self.END = self.g(self.BODY)

    # --- timing
    def g(self, local):
        return (self.INTRO + local) / FPS

    def at(self, sec, word, n=0):
        c = lambda w: re.sub(r"[^a-z0-9'-]", "", w.lower())
        return [t for w, t in self.WORDS[sec] if c(w) == c(word)][n]

    # --- primitives
    @staticmethod
    def tt(d):
        return np.arange(int(d * SR)) / SR

    def add(self, sig, start, pan=0.0, gain=1.0):
        i = int(start * SR)
        if i < 0 or i >= self.N:
            return
        n = min(len(sig), self.N - i)
        th = (pan + 1) * np.pi / 4
        self.L[i:i + n] += sig[:n] * gain * np.cos(th)
        self.R[i:i + n] += sig[:n] * gain * np.sin(th)

    @staticmethod
    def filt(x, lo=None, hi=None, order=2):
        X = np.fft.rfft(x)
        f = np.fft.rfftfreq(len(x), 1 / SR)
        H = np.ones_like(f)
        if hi:
            H /= np.sqrt(1 + (f / hi) ** (2 * order))
        if lo:
            H /= np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
        return np.fft.irfft(X * H, n=len(x))

    def tick(self, s, gain=0.06, pan=0.0, lo=2500, hi=7000, dec=160):
        d = self.tt(0.05)
        self.add(self.filt(self.rng.standard_normal(len(d)), lo=lo, hi=hi) * np.exp(-d * dec), s, pan, gain)

    def thud(self, s, gain=0.3, f0=55):
        d = self.tt(1.4)
        self.add(np.sin(2 * np.pi * f0 * d * (1 - 0.2 * d / 1.4)) * np.exp(-d * 3) + self.filt(self.rng.standard_normal(len(d)), hi=220) * np.exp(-d * 10) * 0.5, s, 0, gain)

    def ping(self, s, f0=880, gain=0.08, pan=0.0):
        d = self.tt(1.2)
        self.add((np.sin(2 * np.pi * f0 * d) + 0.4 * np.sin(2 * np.pi * f0 * 2.01 * d)) * np.exp(-d * 4), s, pan, gain)

    def whoosh(self, s, gain=0.08):
        d = self.tt(0.6)
        env = np.sin(np.pi * d / 0.6) ** 3
        w = self.filt(self.rng.standard_normal(len(d)), lo=300, hi=5000) * env
        self.add(w, s - 0.3, -0.4, gain * 0.6)
        self.add(w[::-1], s - 0.3, 0.4, gain * 0.4)

    def typing(self, start_local, chars, cps=1.3):
        for i in range(chars):
            if self.rng.random() < 0.85:
                self.tick(self.g(start_local) + i / (cps * FPS), 0.035, 0.15, lo=2000, hi=8000, dec=220)

    # --- beds
    def pad(self, lift_at, pulse_from=None, pulse_to=None, bpm=104):
        t = self.t
        lvl = np.interp(t, [0, 1, self.g(self.START["hook"]), self.g(self.START["hook"]) + 4, lift_at, self.END, self.FRAMES / FPS], [0.0, 0.5, 0.7, 0.85, 0.75, 0.9, 0.6])
        pad = sum(a * np.sin(2 * np.pi * fr * t + p) for fr, a, p in [(55.0, 1, 0), (110.0, 0.5, 1), (164.81, 0.25, 2), (130.81, 0.18, 3)])
        lift = np.interp(t, [lift_at, lift_at + 1.5], [0, 1]) * sum(a * np.sin(2 * np.pi * fr * t) for fr, a in [(220.0, 0.2), (261.63, 0.14), (329.63, 0.12)])
        self.add(self.filt((pad + lift) * (1 + 0.08 * np.sin(2 * np.pi * 0.25 * t)), hi=1000) * lvl, 0, gain=0.09)
        if pulse_from is not None:
            k = pulse_from
            while k < pulse_to:
                d = self.tt(0.25)
                self.add(np.sin(2 * np.pi * 48 * d) * np.exp(-d * 18), k, 0, 0.16)
                k += 60 / bpm

    def room_clock(self, until_local, close_until=60):
        for s in range(0, int(until_local / FPS) + 1):
            fr = s * 30 + 3
            if fr < until_local:
                self.tick(self.g(fr), 0.13 if fr < close_until else 0.07, 0.3, lo=1800, hi=6000, dec=120)

    def chime(self, s, notes=(440.0, 554.37, 659.25), step=0.1):
        for i, fr in enumerate(notes):
            self.ping(s + i * step, fr, 0.07, -0.2 + i * 0.2)

    def write(self, path):
        t = self.t
        fade = np.minimum(1, t / 0.3) * np.minimum(1, (self.FRAMES / FPS - t) / 0.8)
        L, R = self.L * fade, self.R * fade
        peak = max(np.abs(L).max(), np.abs(R).max())
        out = np.stack([L, R], 1) / peak * 0.8
        with wave.open(path, "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((out * 32767).astype(np.int16).tobytes())
        print("frames", self.FRAMES, "seconds", round(self.FRAMES / FPS, 2), "->", path)
