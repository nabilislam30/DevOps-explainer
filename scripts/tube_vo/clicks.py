# counts mouth clicks: very short bursts in the 2-8 kHz band that jump well above their surroundings
import sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
x, sr = sf.read(sys.argv[1]); x = x if x.ndim == 1 else x[:, 0]
hp = sosfilt(butter(4, [2000, 8000], btype="band", fs=sr, output="sos"), x)
env = np.abs(hp); w = int(0.002 * sr)
e = np.convolve(env, np.ones(w) / w, "same")
bg = np.convolve(e, np.ones(int(0.06 * sr)) / int(0.06 * sr), "same") + 1e-6
spk = (e / bg > 4.0) & (e > 10 ** (-60 / 20))
idx = np.where(np.diff(spk.astype(int)) == 1)[0]
print(sys.argv[1], "clicks:", len(idx))
