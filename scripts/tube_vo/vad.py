import wave, numpy as np, webrtcvad, json, sys
w = wave.open("raw16.wav"); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16)
vad = webrtcvad.Vad(3)
fl = int(0.03 * sr)
n = len(x) // fl
speech = np.zeros(n, bool); db = np.zeros(n); flat = np.zeros(n)
for i in range(n):
    fr = x[i*fl:(i+1)*fl]
    speech[i] = vad.is_speech(fr.tobytes(), sr)
    rms = np.sqrt(np.mean((fr.astype(np.float64)/32768)**2)) + 1e-9
    db[i] = 20*np.log10(rms)
    sp = np.abs(np.fft.rfft(fr * np.hanning(len(fr)))) + 1e-9
    flat[i] = np.exp(np.mean(np.log(sp))) / np.mean(sp)
ref = np.percentile(db[speech], 70)
# frames: speech if VAD says so and loud enough
s = speech & (db > ref - 24)
# regions
regs = []
i = 0
while i < n:
    if s[i]:
        j = i
        while j < n and s[j]: j += 1
        regs.append([i, j]); i = j
    else: i += 1
# merge gaps < 150 ms
m = []
for a, b in regs:
    if m and (a - m[-1][1]) * 0.03 < 0.15: m[-1][1] = b
    else: m.append([a, b])
out = []
for a, b in m:
    dur = (b - a) * 0.03
    e = db[a:b].mean(); fl_ = flat[a:b].mean()
    out.append({"start": round(a*0.03, 3), "end": round(b*0.03, 3), "dur": round(dur, 3), "db": round(e - ref, 1), "flat": round(fl_, 3)})
json.dump(out, open("regions.json", "w"), indent=0)
print("ref", round(ref, 1), "regions", len(out))
for r in out: print(r)
