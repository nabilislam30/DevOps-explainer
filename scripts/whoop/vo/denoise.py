# 1) gentle spectral noise reduction profiled on the recording's quietest frames, 2) high-pass, de-click (ffmpeg).
import soundfile as sf, numpy as np, noisereduce as nr, subprocess
x, sr = sf.read("raw.wav")
H = int(0.02 * sr); n = len(x) // H
db = 20 * np.log10(np.sqrt((x[:n * H].reshape(n, H) ** 2).mean(1)) + 1e-9)
quiet = np.concatenate([x[i * H:(i + 1) * H] for i in np.where(db < np.percentile(db, 12))[0]])
y = nr.reduce_noise(y=x, sr=sr, y_noise=quiet, stationary=True, prop_decrease=0.92, n_fft=2048)
sf.write("nr.wav", y, sr, subtype="FLOAT")
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", "nr.wav", "-af", "highpass=f=75,adeclick=w=20:o=50:a=2:t=2,deesser=i=0.35:f=0.5", "-c:a", "pcm_f32le", "dn.wav"], check=True)
print("noise frames", len(quiet) / sr, "s")
