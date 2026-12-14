# The re-recorded ending: clean it like the rest, match its tone to the main mic, and make it the "end" scene.
import json, re, numpy as np, soundfile as sf
from scipy.signal import firwin2, fftconvolve, welch
import importlib.util
src = open("clean.py").read()
# reuse refine() from clean.py on the new clip
ns = {}
code = src.split("F = int(0.012 * sr)")[0].replace('"dc.wav"', '"dc_last.wav"').replace('"regions.json"', '"regions_last.json"')
exec(code, ns)
x, sr, regs, refine = ns["x"], ns["sr"], ns["regs"], ns["refine"]
F = int(0.012 * sr)
parts, t, maps = [], 0.0, []
for n, r in enumerate(regs):
    if r["dur"] < 0.12: continue
    a, b = refine(r)
    seg = x[int(a * sr):int(b * sr)].copy()
    ramp = np.linspace(0, 1, F); seg[:F] *= ramp; seg[-F:] *= ramp[::-1]
    maps.append((a, b, t)); parts.append(seg); t += len(seg) / sr
    if n < len(regs) - 1:
        gap = regs[n + 1]["start"] - r["end"]
        g = 0.34 if gap > 0.9 else 0.22 if gap > 0.45 else 0.12
        parts.append(np.zeros(int(g * sr))); t += g
y = np.concatenate(parts)
# tone match: long-term spectrum of the main recording's speech vs this clip, smoothed, as a linear-phase EQ
ref = np.concatenate([sf.read(f"sec_{k}_raw.wav")[0] for k in ("hook", "check", "night", "refused")])
f1, p_ref = welch(ref, sr, nperseg=4096); _, p_new = welch(y, sr, nperseg=4096)
g = 10 * np.log10((p_ref + 1e-14) / (p_new + 1e-14))
# third-octave smoothing, only where speech lives; clamp
fc = np.geomspace(60, 16000, 40)
gs = np.array([np.median(g[(f1 >= c / 1.12) & (f1 <= c * 1.12)]) for c in fc])
gs -= np.interp(1000, fc, gs)            # level is set later; match shape only
gs = np.clip(gs, -10, 10)
freq = np.concatenate([[0], fc, [sr / 2]]); gain = 10 ** (np.concatenate([[gs[0]], gs, [gs[-1]]]) / 20)
fir = firwin2(2047, freq / (sr / 2), gain)
y = fftconvolve(y, fir, mode="same")
# level match to the main recording's speech
def lvl(v): 
    fl = int(0.02 * sr); n = len(v) // fl
    d = np.array([np.sqrt(np.mean(v[i*fl:(i+1)*fl]**2)) for i in range(n)]); return np.percentile(d[d > 1e-4], 80)
y *= lvl(ref) / lvl(y)
sf.write("sec_end_raw.wav", y, sr, subtype="FLOAT")
# words on the scene's own clock
W = json.load(open("last_words.json"))
words = []
for w in W:
    for a, b, d in maps:
        if a - 0.08 <= w["s"] <= b:
            words.append({"t": re.sub(r"[^a-z0-9]", "", w["w"].lower()), "s": round(d + max(0, w["s"] - a), 3), "e": round(d + min(b, w["e"]) - a, 3)}); break
sec = json.load(open("sections.json"))
sec["end"] = {"dur": round(len(y) / sr, 3), "regions": [], "words": words}
json.dump(sec, open("sections.json", "w"), indent=1)
print("end", round(len(y) / sr, 2), "s, words", len(words), "| EQ dB at 100/250/1k/3k/8k:", [round(float(np.interp(f, fc, gs)), 1) for f in (100, 250, 1000, 3000, 8000)])
