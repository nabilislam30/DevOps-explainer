# Kubernetes Deep Dive trailers

Source for the two trailers in [`videos/kubernetes-deep-dive`](../../videos/kubernetes-deep-dive):

| Trailer | Length | Covers |
|---|---|---|
| Part 1 · Ship it | 1:08 | Episodes 1–12, from one pod to a live app |
| Part 2 · Keep it alive | 1:08 | Episodes 13–24: data, security and production |

Each trailer has a LinkedIn cut (@nabilislam) and an Instagram and TikTok cut (@devwithnabil). The two cuts differ only in the handle on the follow card.

These are not Remotion compositions. Each trailer is one HTML page animated with GSAP. Headless Chromium steps through it frame by frame, and a Python script synthesises the original score from the same timing sheet.

## Look

The trailers use the same retro look as the *Kubernetes Explained* shorts:

- **Type:** a pixel mono font (Workbench) for terminal text and captions, and chunky italic 3D titles (Saira Condensed) with scanline stripes and a blue extrusion. Space Grotesk is used for small print.
- **Backdrop:** a synthwave grid floor with a horizon glow.
- **CRT effects:** scanlines, film grain, a vignette, and a red/cyan chromatic fringe on text.
- **Transitions:** VHS tracking glitches: slices shift sideways, the RGB channels split, and teal bands appear.
- **Pods:** a pod is a cube of glowing pixel squares that can shatter, scatter, re-form and split in two. It shatters at the 3:07 AM crash.
- **Cinematic framing:** letterbox bars, a camera that shakes on every impact (the bars stay still), light beams and shock rings on the big title slams, and a 3D city of server boxes for the openings.
- **Episode cards:** each title is a big chunky 3D title that slams in word by word, with key words in cyan or red. Cards hold 2 s, featured cards 3 s (Ep 5's heart monitor 3.5 s) and the finale 2.5 s.

The score adds a retro synth layer on top of the sound design: a pulse-wave arpeggio, a saw bass, an 80s gated snare and a saw pad. A cinematic layer puts an impact under every title slam and a metal clang on every season card, and drops the music to near-silence just before each part title.

All randomness is seeded, so every render is identical.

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
