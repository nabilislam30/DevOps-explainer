# Build the clean voice: keep only the spoken phrases, trim lip smacks / inhales at their edges,
# put tidy silences between them, and group them into the video's scenes.
import json, numpy as np, soundfile as sf
x, sr = sf.read("dc.wav")            # de-clicked 48 kHz
regs = json.load(open("regions.json"))
SEC = [("hook", 0, 7), ("tap", 7, 11), ("explode", 11, 16), ("check", 16, 23), ("bank", 23, 31), ("platform", 31, 33),
       ("journey", 33, 37), ("night", 37, 49), ("declined", 49, 52), ("broadcast", 52, 55), ("refused", 55, 58), ("end", 58, 63)]
DROP = {35}
H = int(0.005 * sr)
def frames(a, b):
    seg = x[int(a * sr):int(b * sr)]
    n = len(seg) // H
    f = seg[:n * H].reshape(n, H)
    db = 20 * np.log10(np.sqrt((f ** 2).mean(1)) + 1e-9)
    sp = np.abs(np.fft.rfft(f * np.hanning(H), axis=1)) ** 2 + 1e-14
    flat = np.exp(np.log(sp[:, 2:]).mean(1)) / sp[:, 2:].mean(1)
    return db, flat
log = []
def refine(r):
    a, b = r["start"] - 0.06, r["end"] + 0.10
    db, flat = frames(a, b)
    peak = np.percentile(db, 95)
    on = np.where(db > peak - 26)[0]
    s, e = on[0], on[-1]
    # a short burst (<=40 ms) then a dip (>=35 ms, 12 dB down) before the words = lip smack: start after it
    for _ in range(2):
        burst = s
        while burst < len(db) and db[burst] > peak - 26: burst += 1
        if burst - s <= 8:
            k = burst
            while k < len(db) and db[k] < db[s:burst].max() - 12: k += 1
            if k - burst >= 7 and k < len(db): log.append(("smack-in", round(a + s * 0.005, 2))); s = k
            else: break
        else: break
    # an inhale: >=150 ms of breathy, quiet sound before the voice comes in
    q = s
    while q < len(db) and db[q] < peak - 20 and flat[q] > 0.2: q += 1
    if q - s >= 30: log.append(("inhale", round(a + s * 0.005, 2), round((q - s) * 0.005, 2))); s = q
    # the same at the end: a lone click after the last word
    burst = e
    while burst > s and db[burst] > peak - 26: burst -= 1
    if e - burst <= 8:
        k = burst
        while k > s and db[k] < db[burst:e + 1].max() - 12: k -= 1
        if burst - k >= 7: log.append(("smack-out", round(a + e * 0.005, 2))); e = k
    return a + max(0, s - 6) * 0.005, a + min(len(db), e + 14) * 0.005   # 30 ms lead-in, 70 ms tail
F = int(0.012 * sr)
out = {}
for name, i0, i1 in SEC:
    parts, t, items = [], 0.0, []
    idx = [i for i in range(i0, i1) if i not in DROP]
    for n, i in enumerate(idx):
        a, b = refine(regs[i])
        seg = x[int(a * sr):int(b * sr)].copy()
        r = np.linspace(0, 1, F); seg[:F] *= r; seg[-F:] *= r[::-1]
        items.append({"i": i, "a": round(a, 4), "b": round(b, 4), "from": round(t, 3), "to": round(t + len(seg) / sr, 3)})
        parts.append(seg); t += len(seg) / sr
        if n < len(idx) - 1:
            gap = regs[idx[n + 1]]["start"] - regs[i]["end"]
            g = 0.34 if gap > 0.9 else 0.22 if gap > 0.45 else 0.12   # sentence / clause / breath-less join
            parts.append(np.zeros(int(g * sr))); t += g
    y = np.concatenate(parts)
    sf.write(f"sec_{name}_raw.wav", y, sr, subtype="FLOAT")
    out[name] = {"dur": round(len(y) / sr, 3), "regions": items}
json.dump(out, open("sections.json", "w"), indent=1)
for k, v in out.items(): print(k, v["dur"])
print("total", round(sum(v["dur"] for v in out.values()), 2), "| trims:", len(log))
for l in log: print(" ", l)
