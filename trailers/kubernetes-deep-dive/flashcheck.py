"""Photosensitivity check (WCAG 2.3.1 / Harding-style approximation).
Frames are downscaled to 108x192; sRGB -> relative luminance. Every 40x40 window
(400x400 px in the 1080x1920 frame, ~8% of the screen, ≈ the 'quarter of a 10° field' area on a phone)
is tracked over time. A transition = a swing between local extrema of >= 0.10 relative luminance
where the darker side is < 0.80. Two opposing transitions = one flash. Also checks saturated-red
transitions ((R-G-B)*320 swings >= 20 where R/(R+G+B) >= 0.8).
python3 flashcheck.py video.mp4"""
import subprocess, sys
import numpy as np
W, H, FPS = 108, 192, 30
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-vf', f'scale={W}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32) / 255
lin = np.where(fr <= .04045, fr / 12.92, ((fr + .055) / 1.055) ** 2.4)
Y = lin[..., 0] * .2126 + lin[..., 1] * .7152 + lin[..., 2] * .0722
s = lin.sum(-1) + 1e-6
redv = np.where(lin[..., 0] / s >= .8, np.maximum(0, lin[..., 0] - lin[..., 1] - lin[..., 2]) * 320, 0)
# integral images for window means
def win_means(A, k=40, st=10):
    c = A.cumsum(1).cumsum(2); c = np.pad(c, ((0, 0), (1, 0), (1, 0)))
    ys = range(0, H - k + 1, st); xs = range(0, W - k + 1, st)
    return np.stack([(c[:, y + k, x + k] - c[:, y, x + k] - c[:, y + k, x] + c[:, y, x]) / (k * k) for y in ys for x in xs], 1)
def transitions(series, thr, dark=None, hyst=.02):
    ev = []
    for w in range(series.shape[1]):
        v = series[:, w]; ext = [0]; direction = 0
        for i in range(1, len(v)):
            d = v[i] - v[ext[-1]]
            if direction >= 0 and v[i] >= v[ext[-1]]: ext[-1] = i if direction == 1 else ext[-1]
            if direction == 0 and abs(d) > hyst: direction = 1 if d > 0 else -1; ext.append(i); continue
            if direction == 1:
                if v[i] > v[ext[-1]]: ext[-1] = i
                elif v[ext[-1]] - v[i] > hyst: ext.append(i); direction = -1
            elif direction == -1:
                if v[i] < v[ext[-1]]: ext[-1] = i
                elif v[i] - v[ext[-1]] > hyst: ext.append(i); direction = 1
        for a, b in zip(ext, ext[1:]):
            amp = abs(v[b] - v[a]); lo = min(v[a], v[b])
            if amp >= thr and (dark is None or lo < dark): ev.append((a, b, amp, w))
    return ev
ML = win_means(Y); MR = win_means(redv)
full = Y.mean((1, 2))
def report(name, ev, fast=6):
    ab = sorted(e for e in ev if e[1] - e[0] <= fast)
    merged = []
    for a, b, amp, w in ab:
        if merged and a <= merged[-1][0] + 3: m = merged[-1]; merged[-1] = (m[0], max(m[1], b), max(m[2], amp), m[3] | {w})
        else: merged.append((a, b, amp, {w}))
    print(f'{name}: {len(merged)} abrupt swings (>= threshold within {fast / FPS:.1f}s)')
    for a, b, amp, ws in merged:
        print(f'   {a / FPS:6.2f}s  swing {amp:.2f} over {(b - a) / FPS:.2f}s  in {len(ws)} of {ML.shape[1]} areas')
    worst = 0; wt = 0
    for w in set(e[3] for e in ev):
        ts = sorted(e[1] for e in ev if e[3] == w)
        for i, t0 in enumerate(ts):
            n = sum(1 for t in ts[i:] if t - t0 < FPS) / 2
            if n > worst: worst, wt = n, t0
    print(f'   max flashes in any 1 s in one area: {worst:g} at {wt / FPS:.2f}s (WCAG limit: 3)')
report('luminance', transitions(ML, .10, .80))
report('saturated red', transitions(MR, 20))
d = np.abs(np.diff(full)); big = np.where(d >= .03)[0]
print(f'full-screen: mean luminance range {full.min():.3f}-{full.max():.3f}; frame-to-frame jumps >= 0.03: ' + (', '.join(f'{(i + 1) / FPS:.2f}s ({d[i]:+.2f})' for i in big) or 'none'))
