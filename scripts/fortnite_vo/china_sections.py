# Fortnite VO: VAD, edge-trim (smacks/inhales), tidy gaps, sections, pickup ending tone-matched, word times.
import json, wave, numpy as np, soundfile as sf, webrtcvad
from scipy.signal import firwin2, fftconvolve, welch
def vad_regions(path16):
    w = wave.open(path16); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16)
    v = webrtcvad.Vad(3); fl = int(0.03 * sr); n = len(x) // fl
    sp = np.zeros(n, bool); db = np.zeros(n)
    for i in range(n):
        fr = x[i*fl:(i+1)*fl]; sp[i] = v.is_speech(fr.tobytes(), sr)
        db[i] = 20*np.log10(np.sqrt(np.mean((fr/32768.0)**2)) + 1e-9)
    ref = np.percentile(db[sp], 70); s = sp & (db > ref - 24)
    regs, i = [], 0
    while i < n:
        if s[i]:
            j = i
            while j < n and s[j]: j += 1
            regs.append([i*0.03, j*0.03]); i = j
        else: i += 1
    m = []
    for a, b in regs:
        if m and a - m[-1][1] < 0.15: m[-1][1] = b
        else: m.append([a, b])
    return [r for r in m if r[1] - r[0] >= 0.12]
def make_refine(x, sr):
    H = int(0.005 * sr)
    def frames(a, b):
        seg = x[max(0, int(a*sr)):int(b*sr)]; n = len(seg)//H; f = seg[:n*H].reshape(n, H)
        db = 20*np.log10(np.sqrt((f**2).mean(1)) + 1e-9)
        p = np.abs(np.fft.rfft(f*np.hanning(H), axis=1))**2 + 1e-14
        return db, np.exp(np.log(p[:, 2:]).mean(1)) / p[:, 2:].mean(1)
    log = []
    def refine(a0, b0):
        a, b = max(0, a0 - 0.06), b0 + 0.10
        db, flat = frames(a, b); peak = np.percentile(db, 95)
        on = np.where(db > peak - 26)[0]; s, e = on[0], on[-1]
        for _ in range(2):
            burst = s
            while burst < len(db) and db[burst] > peak - 26: burst += 1
            if burst - s <= 8:
                k = burst
                while k < len(db) and db[k] < db[s:burst].max() - 12: k += 1
                if k - burst >= 7 and k < len(db): log.append("smack-in"); s = k
                else: break
            else: break
        q = s
        while q < len(db) and db[q] < peak - 20 and flat[q] > 0.2: q += 1
        if q - s >= 30: log.append("inhale"); s = q
        burst = e
        while burst > s and db[burst] > peak - 26: burst -= 1
        if e - burst <= 8:
            k = burst
            while k > s and db[k] < db[burst:e+1].max() - 12: k -= 1
            if burst - k >= 7: log.append("smack-out"); e = k
        return a + max(0, s - 6)*0.005, a + min(len(db), e + 14)*0.005
    return refine, log
def build(x, sr, regs, refine):
    F = int(0.012 * sr); parts, t, maps = [], 0.0, []
    for n, (ra, rb) in enumerate(regs):
        a, b = refine(ra, rb); seg = x[int(a*sr):int(b*sr)].copy()
        r = np.linspace(0, 1, F); seg[:F] *= r; seg[-F:] *= r[::-1]
        maps.append((a, b, t)); parts.append(seg); t += len(seg)/sr
        if n < len(regs) - 1:
            gap = regs[n+1][0] - rb
            g = 0.34 if gap > 0.9 else 0.22 if gap > 0.45 else 0.12
            parts.append(np.zeros(int(g*sr))); t += g
    return np.concatenate(parts), maps
def words_on(maps, W, lo, hi):
    out = []
    for w in W:
        if not (lo <= w["s"] < hi): continue
        for a, b, d in maps:
            if w["e"] > a + 0.03 and w["s"] < b:
                out.append({"w": w["w"].strip(), "s": round(d + max(0, w["s"] - a), 3), "e": round(d + min(b, w["e"]) - a, 3)}); break
        else: print("  CUT SPEECH:", w)
    return out

xm, sr = sf.read("main_dc.wav"); Wm = json.load(open("main_words.json"))
def first(word, t):
    return next(i for i, w in enumerate(Wm) if w["s"] >= t - 0.4 and w["w"].strip().lower().startswith(word))
def bnd(i): return (Wm[i-1]["e"] + Wm[i]["s"]) / 2
idx = {"spin": first("but", 8.0), "wall": first("well", 15.0), "dns": first("the", 27.0), "sni": first("the", 48.3),
       "rst": first("the", 72.0), "fet": first("finally", 90.0), "recap": first("so", 111.0), "end": first("instagram", 131.5)}
names = ["hook", "spin", "wall", "dns", "sni", "rst", "fet", "recap", "end"]
cuts = [0.0] + [bnd(idx[n]) for n in names[1:]] + [Wm[-1]["e"] + 1.0]
B = {n: (cuts[i], cuts[i + 1]) for i, n in enumerate(names)}
print({n: (round(a, 2), round(b, 2)) for n, (a, b) in B.items()})
R = vad_regions("main16.wav"); refm, logm = make_refine(xm, sr)
out = {}
for name, (lo, hi) in B.items():
    regs = []
    for a, b in R:
        a2, b2 = max(a, lo), min(b, hi)
        if b2 - a2 >= 0.12: regs.append([a2, b2])
    y, maps = build(xm, sr, regs, refm)
    sf.write(f"sec_{name}.wav", y, sr, subtype="FLOAT")
    out[name] = {"dur": round(len(y)/sr, 3), "words": words_on(maps, Wm, lo, hi)}
json.dump(out, open("sections.json", "w"), indent=1)
for k, v in out.items(): print(k, v["dur"], len(v["words"]))
print("total", round(sum(v["dur"] for v in out.values()), 2), "| trims", {k: logm.count(k) for k in set(logm)})
