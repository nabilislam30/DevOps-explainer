# Replace "However, in 2003," in the main take's fet section with the pickup's "However, in 2023,",
# tone-matched (EQ from long-term spectra) and level-matched to the main take around it.
import json, numpy as np, soundfile as sf
from scipy.signal import firwin2, fftconvolve, welch
exec(open("chvo.py").read().split("xm, sr = sf.read")[0])   # vad_regions, make_refine, build, words_on
xm, sr = sf.read("main_dc.wav"); xp, _ = sf.read("pick_dc.wav")
Wm = json.load(open("main_words.json")); Wp = json.load(open("pick_words.json"))
S = json.load(open("sections.json"))
def bnd(W, i): return (W[i-1]["e"] + W[i]["s"]) / 2
iF = next(i for i, w in enumerate(Wm) if w["w"].strip().lower().startswith("finally") and w["s"] > 89)
iR = next(i for i, w in enumerate(Wm) if w["w"].strip().lower().startswith("so") and w["s"] > 110)
iH = next(i for i, w in enumerate(Wm) if w["w"].strip().lower().startswith("however") and w["s"] > 95)
iX = next(i for i, w in enumerate(Wm) if w["w"].strip().lower().startswith("research") and w["s"] > 99)
jX = next(i for i, w in enumerate(Wp) if w["w"].strip().lower().startswith("research"))
lo, hi = bnd(Wm, iF), bnd(Wm, iR); sA, sC = bnd(Wm, iH), bnd(Wm, iX); pEnd = bnd(Wp, jX)
R = vad_regions("main16.wav"); refm, _ = make_refine(xm, sr)
Rp = vad_regions("pick16.wav"); refp, _ = make_refine(xp, sr)
def clip(R, a0, b0):
    out = []
    for a, b in R:
        a2, b2 = max(a, a0), min(b, b0)
        if b2 - a2 >= 0.12: out.append([a2, b2])
    return out
A, mA = build(xm, sr, clip(R, lo, sA), refm)
C, mC = build(xm, sr, clip(R, sC, hi), refm)
P, mP = build(xp, sr, clip(Rp, 0, pEnd), refp)
# tone: the same phrase in both takes ("However, in 2003," vs "However, in 2023,"), so the sounds compare like for like
mref = xm[int((Wm[iH]["s"] - 0.05)*sr):int((Wm[iX-1]["e"] + 0.05)*sr)]
pref = xp[int(max(0, Wp[0]["s"] - 0.05)*sr):int((Wp[jX-1]["e"] + 0.05)*sr)]
f1, pr = welch(mref, sr, nperseg=2048); _, pn = welch(pref, sr, nperseg=2048)
g = 10*np.log10((pr + 1e-14)/(pn + 1e-14)); fc = np.geomspace(70, 15000, 22)
gs = np.array([np.median(g[(f1 >= c/1.25) & (f1 <= c*1.25)]) for c in fc]); gs -= np.interp(1000, fc, gs); gs = np.clip(gs, -6, 6)
gs = np.convolve(np.pad(gs, 1, mode="edge"), [0.25, 0.5, 0.25], mode="valid")
fir = firwin2(2047, np.concatenate([[0], fc, [sr/2]])/(sr/2), 10**(np.concatenate([[gs[0]], gs, [gs[-1]]])/20))
# second pass on what is left over, so the match converges
_, pn2 = welch(fftconvolve(pref, fir, mode="same"), sr, nperseg=2048)
g2 = 10*np.log10((pr + 1e-14)/(pn2 + 1e-14))
r = np.array([np.median(g2[(f1 >= c/1.25) & (f1 <= c*1.25)]) for c in fc]); r -= np.interp(1000, fc, r)
gs = np.clip(gs + np.convolve(np.pad(r, 1, mode="edge"), [0.25, 0.5, 0.25], mode="valid"), -8, 8)
fir = firwin2(2047, np.concatenate([[0], fc, [sr/2]])/(sr/2), 10**(np.concatenate([[gs[0]], gs, [gs[-1]]])/20))
P = fftconvolve(P, fir, mode="same")
def lvl(v):
    fl = int(0.02*sr); n = len(v)//fl; d = np.sqrt((v[:n*fl].reshape(n, fl)**2).mean(1)); return np.percentile(d[d > 1e-4], 80)
near = np.concatenate([A[-int(6*sr):], C[:int(6*sr)]])
P *= lvl(near)/lvl(P)
gap = lambda s: np.zeros(int(s*sr))
g1 = 0.34 if Wm[iH]["s"] - Wm[iH-1]["e"] > 0.9 else 0.22
g2 = 0.22
y = np.concatenate([A, gap(g1), P, gap(g2), C])
sf.write("sec_fet.wav", y, sr, subtype="FLOAT")
dA = len(A)/sr; dP = len(P)/sr
words = words_on(mA, Wm, lo, sA)
words += [dict(w, s=round(w["s"] + dA + g1, 3), e=round(w["e"] + dA + g1, 3)) for w in words_on(mP, Wp, 0, pEnd)]
words += [dict(w, s=round(w["s"] + dA + g1 + dP + g2, 3), e=round(w["e"] + dA + g1 + dP + g2, 3)) for w in words_on(mC, Wm, sC, hi)]
S["fet"] = {"dur": round(len(y)/sr, 3), "words": words}
json.dump(S, open("sections.json", "w"), indent=1)
print("fet", S["fet"]["dur"], "| splice words:", [w["w"] for w in words[10:20]])
print("EQ dB 100/250/1k/3k/8k:", [round(float(np.interp(f, fc, gs)), 1) for f in (100, 250, 1000, 3000, 8000)])
print("speech level dB  before:", round(20*np.log10(lvl(A[-int(6*sr):])), 1), " pickup:", round(20*np.log10(lvl(P)), 1), " after:", round(20*np.log10(lvl(C[:int(6*sr)])), 1))
def cent(v):
    f, p = welch(v, sr, nperseg=2048); return round(float((f*p).sum()/p.sum()))
Pm = fftconvolve(pref, fir, mode="same")
print("brightness, same phrase (centroid Hz)  main:", cent(mref), " pickup raw:", cent(pref), " pickup matched:", cent(Pm))
