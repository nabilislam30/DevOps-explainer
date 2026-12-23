# Keep only spoken phrases; drop breaths, mouth noises and long silences between them; put back tidy gaps.
import json, numpy as np, soundfile as sf
x, sr = sf.read("dn.wav")
W = json.load(open("words_raw.json"))
H = int(0.01 * sr); n = len(x) // H
fr = x[:n * H].reshape(n, H)
db = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9)
sp = np.abs(np.fft.rfft(fr * np.hanning(H), axis=1)) ** 2 + 1e-14
flat = np.exp(np.log(sp[:, 1:]).mean(1)) / sp[:, 1:].mean(1)      # breaths/hiss: high flatness
peak = np.percentile(db, 97)
voiced = (db > peak - 32) & (flat < 0.30)
# close tiny holes inside words, drop specks shorter than 60 ms
def runs(m):
    out, i = [], 0
    while i < len(m):
        if m[i]:
            j = i
            while j < len(m) and m[j]: j += 1
            out.append([i, j]); i = j
        else: i += 1
    return out
r = runs(voiced)
merged = []
for a, b in r:
    if merged and a - merged[-1][1] <= 16:   # gaps up to 160 ms stay inside a phrase
        merged[-1][1] = b
    else:
        merged.append([a, b])
merged = [m for m in merged if m[1] - m[0] >= 6]
# a region must overlap a Whisper word (else it's a noise, smack or breath)
def has_word(a, b):
    return any(w["e"] * 100 > a and w["s"] * 100 < b for w in W)
segs = [m for m in merged if has_word(*m)]
# grow each phrase over soft consonants at its edges ("h", "s", "th"): back up to 150 ms and forward up to 220 ms
# while the sound stays continuous and above the floor, never into the neighbour
for k, (a, b) in enumerate(segs):
    lo = segs[k - 1][1] + 4 if k else 0
    hi = segs[k + 1][0] - 4 if k + 1 < len(segs) else n
    while a > lo and segs[k][0] - a < 8 and db[a - 1] > peak - 35: a -= 1
    while b < hi and b - segs[k][1] < 15 and db[b] > peak - 37: b += 1
    segs[k] = [a, b]
# gap after each region: sentence end -> 0.34 s, comma -> 0.2 s, else keep short natural gap (max 0.14 s)
def last_word(b):
    ws = [w for w in W if w["s"] * 100 < b]
    return ws[-1]["w"] if ws else ""
PRE, POST = 0.03, 0.06
out, mapping, t_new = [], [], 0.0
fade = int(0.012 * sr)
for i, (a, b) in enumerate(segs):
    s0, s1 = max(0, a / 100 - PRE), min(len(x) / sr, b / 100 + POST)
    if i + 1 < len(segs):
        s1 = min(s1, segs[i + 1][0] / 100 - PRE)
    chunk = x[int(s0 * sr):int(s1 * sr)].copy()
    chunk[:fade] *= np.linspace(0, 1, fade); chunk[-fade:] *= np.linspace(1, 0, fade)
    out.append(chunk); mapping.append([s0, s1, t_new]); t_new += len(chunk) / sr
    if i + 1 < len(segs):
        orig_gap = segs[i + 1][0] / 100 - b / 100
        lw = last_word(b + 2).rstrip('"')
        if lw.endswith((".", "?", "!")) or lw.endswith("..."): g = 0.36
        elif lw.endswith((",", ";", ":")): g = 0.2
        else: g = min(orig_gap - PRE - POST, 0.12)
        g = max(0.04, g)
        out.append(np.zeros(int(g * sr))); t_new += g
y = np.concatenate([np.zeros(int(0.25 * sr))] + out + [np.zeros(int(0.4 * sr))])
for m in mapping: m[2] += 0.25
sf.write("cut.wav", y, sr, subtype="FLOAT")
json.dump(mapping, open("map.json", "w"))
# words onto the new timeline
def remap(t):
    for s0, s1, tn in mapping:
        if s0 - 0.05 <= t <= s1 + 0.05:
            return tn + min(max(t - s0, 0), s1 - s0)
    prev = [m for m in mapping if m[1] < t]
    return prev[-1][2] + (prev[-1][1] - prev[-1][0]) if prev else 0.25
Wn = [{"w": w["w"], "s": round(remap(w["s"]), 3), "e": round(remap(w["e"]), 3)} for w in W]
json.dump(Wn, open("words_new.json", "w"))
print("segments", len(segs), "orig", round(len(x) / sr, 1), "new", round(len(y) / sr, 1))
