# Kubernetes Deep Dive trailers

Source for the two trailers in [`videos/kubernetes-deep-dive`](../../videos/kubernetes-deep-dive):

| Trailer | Length | Covers |
|---|---|---|
| Part 1 · Ship it | 1:02 | Episodes 1–12, from one pod to a live app |
| Part 2 · Keep it alive | 1:03 | Episodes 13–24: data, security and production |

Each trailer has a LinkedIn cut (@nabilislam) and an Instagram and TikTok cut (@devwithnabil). The two cuts differ only in the handle on the follow card.

These are not Remotion compositions. Each trailer is one HTML page animated with GSAP. Headless Chromium steps through it frame by frame, and a Python script synthesises the original score from the same timing sheet.

## Build

```bash
npm install
```

```bash
./build.sh
```

This writes the four MP4s to `out/`. It needs Node, Python 3 with numpy, and ffmpeg. If Playwright has no Chromium yet, run `npx playwright install chromium` first.

## Files

| File | What it does |
|---|---|
| `part.html` | The trailer page. `?part=1` or `?part=2` picks the trailer; `&handle=` sets the follow-card handle. |
| `mkcues.py` | Writes the timing sheets `cues1.js` and `cues2.js`: when each scene and episode card starts. Run it after changing any timing. |
| `audio2.py` | Synthesises one part's score from its timing sheet: `python3 audio2.py <part> out.wav <handle length>`. |
| `render.js` | Renders stills or a video segment of the page. Usage is at the top of the file. |
| `build.sh` | Runs everything: timing, scores, video segments, exports. |
| `finish.sh` | Joins the segments, adds the score and writes the exports. |
| `flashcheck.py` | Photosensitivity check: `python3 flashcheck.py <video.mp4>`. |
| `assets/` | The Kubernetes logo (SVG and path data) and the portrait for the follow card. |

## Before publishing a new cut

Run `flashcheck.py` on every export. It should report 0 abrupt swings and no full-screen jumps. The trailers have no white flashes, strobes or flicker, so people with photosensitive epilepsy can watch them safely (WCAG 2.3.1).

Kubernetes and the Kubernetes logo are registered trademarks of The Linux Foundation. These videos are not affiliated with or endorsed by The Linux Foundation or the CNCF.
