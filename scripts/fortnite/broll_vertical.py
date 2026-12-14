"""Turn 16:9 trailer footage into full-frame vertical (9:16) B-roll.

For each sub-shot, a 9:16 window follows the action (its centre moves from cx0 to cx1 across the sub-shot,
as a fraction of the picture width). The window is cut from the source at its native resolution, enlarged
4x with Real-ESRGAN's animation-video model (realesr-animevideov3, SRVGGNetCompact), then brought down to
1080x1920 with Lanczos. No blurred bars, no letterboxing.

    python3 broll_vertical.py <spec.json> <weights.pth> <out_dir> [only_name]

spec.json: {"clips": [{"name", "src", "region": [x, y, w, h], "t0", "t1", "shots": [[t0, t1, cx0, cx1], ...]}]}
(shot times are relative to the clip's t0)
"""
import json, os, subprocess, sys, time
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image


class SRVGGNetCompact(nn.Module):
    """Real-ESRGAN's compact VGG-style network (same layout as the released weights)."""

    def __init__(self, num_in_ch=3, num_out_ch=3, num_feat=64, num_conv=16, upscale=4):
        super().__init__()
        self.upscale = upscale
        self.body = nn.ModuleList([nn.Conv2d(num_in_ch, num_feat, 3, 1, 1), nn.PReLU(num_parameters=num_feat)])
        for _ in range(num_conv):
            self.body.append(nn.Conv2d(num_feat, num_feat, 3, 1, 1))
            self.body.append(nn.PReLU(num_parameters=num_feat))
        self.body.append(nn.Conv2d(num_feat, num_out_ch * upscale * upscale, 3, 1, 1))
        self.upsampler = nn.PixelShuffle(upscale)

    def forward(self, x):
        out = x
        for layer in self.body:
            out = layer(out)
        out = self.upsampler(out)
        return out + F.interpolate(x, scale_factor=self.upscale, mode="nearest")


def load_model(path):
    net = SRVGGNetCompact()
    sd = torch.load(path, map_location="cpu", weights_only=True)
    sd = sd.get("params", sd.get("params_ema", sd))
    net.load_state_dict(sd, strict=True)
    return net.eval()


def window_x(shots, t, w_src, w_win):
    for a, b, c0, c1 in shots:
        if a <= t < b or (t >= b and (a, b, c0, c1) == tuple(shots[-1])):
            k = 0.0 if b <= a else min(1.0, max(0.0, (t - a) / (b - a)))
            k = k * k * (3 - 2 * k)  # ease in and out
            cx = c0 + (c1 - c0) * k
            break
    else:
        cx = shots[-1][3]
    x = int(round(cx * w_src - w_win / 2))
    return max(0, min(w_src - w_win, x))


def run(clip, net, out_dir):
    x0, y0, w, h = clip["region"]
    w_win = int(round(h * 9 / 16)) // 2 * 2
    dur = clip["t1"] - clip["t0"]
    reader = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-ss", str(clip["t0"]), "-t", str(dur), "-i", clip["src"], "-vf", f"crop={w}:{h}:{x0}:{y0}",
         "-r", "30", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    out = os.path.join(out_dir, clip["name"] + ".mp4")
    writer = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920", "-r", "30", "-i", "-",
         "-c:v", "libx264", "-preset", "slow", "-crf", "15", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    n, t_start = 0, time.time()
    with torch.inference_mode():
        while True:
            buf = reader.stdout.read(w * h * 3)
            if len(buf) < w * h * 3:
                break
            frame = np.frombuffer(buf, np.uint8).reshape(h, w, 3)
            x = window_x(clip["shots"], n / 30.0, w, w_win)
            win = frame[:, x:x + w_win]
            t = torch.from_numpy(np.ascontiguousarray(win)).permute(2, 0, 1).float().div(255).unsqueeze(0)
            up = net(t).clamp(0, 1).squeeze(0).permute(1, 2, 0).mul(255).round().byte().numpy()
            img = Image.fromarray(up).resize((1080, 1920), Image.LANCZOS)
            writer.stdin.write(img.tobytes())
            n += 1
            if n % 30 == 0:
                print(f"{clip['name']}: {n} frames, {(time.time() - t_start) / n:.2f} s/frame", flush=True)
    writer.stdin.close()
    writer.wait()
    reader.wait()
    print(f"DONE {clip['name']} {n} frames -> {out}", flush=True)


if __name__ == "__main__":
    spec = json.load(open(sys.argv[1]))
    net = load_model(sys.argv[2])
    torch.set_num_threads(os.cpu_count() or 4)
    only = sys.argv[4] if len(sys.argv) > 4 else None
    os.makedirs(sys.argv[3], exist_ok=True)
    for c in spec["clips"]:
        if only and c["name"] != only:
            continue
        run(c, net, sys.argv[3])
