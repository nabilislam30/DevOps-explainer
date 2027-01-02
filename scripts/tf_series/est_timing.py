"""Estimate word timings for a Terraform clip before the voice-over exists.

  python3 scripts/tf_series/est_timing.py src/episodes/terraform-series/clip01

Reads script.txt (one paragraph per line of narration), writes words.json: [{l, w, s, e}] in frames at 30 fps.
Pace: 2.9 words a second overall, measured on the WHOOP voice-over. Once the real recording is cut, write the same
file from its Whisper word timings and every scene, caption and sound effect follows it.
"""

import json
import sys

FPS, WPS, LEAD = 30, 2.9, 10
folder = sys.argv[1]
paras = [p.split() for p in open(f"{folder}/script.txt").read().strip().split("\n\n")]
gap = lambda w, last: 0.55 if last else 0.36 if w[-1] in ".?!" else 0.18 if w[-1] in ",;:" else 0
items = [(i, w, len(w.strip(".,")) + 2.2, gap(w, k == len(p) - 1)) for i, p in enumerate(paras) for k, w in enumerate(p)]
total = len(items) / WPS
rate = (total - sum(x[3] for x in items)) / sum(x[2] for x in items)
t, out = LEAD / FPS, []
for l, w, size, g in items:
    out.append({"l": l, "w": w, "s": round(t * FPS), "e": round((t + size * rate) * FPS)})
    t += size * rate + g
json.dump(out, open(f"{folder}/words.json", "w"), indent=0)
print(len(items), "words", round(t, 1), "s")
for i, p in enumerate(paras):
    ws = [x for x in out if x["l"] == i]
    print(i, ws[0]["s"], ws[-1]["e"], " ".join(p)[:60])
