# Kubernetes series look: neon glitch-retro (draft direction, 23 Dec 2026)

Status: chosen direction, not final. The series isn't out yet and Terraform comes first, so the look and its design will be refined before launch. Nothing here is locked.

Reference: `videos/kubernetes-explained/style-tests/K8sRetro-StyleTest-InstagramTikTok.mp4`
(`src/episodes/k8s/retro/K8sRetroTest.tsx`). Shared kit: `src/episodes/k8s/retro/kit.tsx`.
Terraform keeps the 1980s computer-manual look; this look is for Kubernetes only.

## Palette (`K` in the kit)
| Role | Colour |
|---|---|
| Background | `#03050B`, with a `#0C1E48` radial glow |
| Kubernetes blue (main) | `#326CE5` |
| Cyan (glow, outlines, healthy) | `#46E3FF` |
| Ice white (text) | `#E8F6FF` |
| Deep blue (extrusion, shadows) | `#0B1F4D` |
| Red, failures only (Error, CrashLoopBackOff, OOMKilled) | `#FF3B3B` |
| Dim (labels, prompt) | `#6F8FC4` |

No pink, magenta, yellow or gold. Never hue-rotate the glitch (blue turns magenta).

## Type
- **Titles:** `Chunky`. Anton, extruded 16 layers deep, cyan outline glow, chrome-split fill, skewed -7°.
- **Subtitle band:** `Band`. Space Grotesk 700, wide tracking, cyan rules either side, red/cyan fringe.
- **Terminal, labels, kubectl output:** `PixelText`. JetBrains Mono drawn at 12 px, hard-thresholded and scaled up with nearest-neighbour sampling, so it reads as a bitmap font.
- **Sentences and captions:** Space Grotesk 600, ice white, a light red/cyan fringe, word-by-word reveal.

## Motion and finish
- **Glitch on every hit:** `glitchFrom(bursts)` drives three effects together: `Glitch` (band slices pushed sideways), `Blocks` (datamosh rectangles) and `splitFilter` (RGB split).
- **Base finish:** `CRT` adds scanlines, a vignette and grain, with grain rising on glitches.
- **Backdrop:** `Backdrop` and `Grid` give a blue radial glow plus a scrolling perspective grid on title and end cards.
- **Objects:** pods are glowing isometric cubes that blow apart into pixels and reassemble. Healthy is cyan, failing is red.

## Logo and disclaimer
- Official icon from the CNCF artwork repo: `public/brand/kubernetes-icon-color.svg` (`Logo`).
- The logo is only distorted while glitching in. It sits clean otherwise and is never recoloured.
- Disclaimer on every end card (`DISCLAIMER`): "Kubernetes and the Kubernetes logo are registered trademarks of The Linux Foundation. Not affiliated with or endorsed by The Linux Foundation or the CNCF."

## Sound
- Synth score made in numpy (`scripts/k8s_retro_test_score.py` is the template): A minor, 120 BPM, square/saw arps, four-on-the-floor drums from the first scene.
- Bit-crushed noise and a sub boom on every glitch hit, silence before the big slam.
- Master to -16 LUFS / -1.5 dBTP, as for every video.

## Facts
- Check against the Kubernetes docs. kubernetes.io is blocked from the cloud sessions, so use the docs source at `github.com/kubernetes/website` (`content/en/docs/...`) and note the file in the episode.
- When terminal output is shortened or reflowed for the portrait frame, say so in the post caption.
