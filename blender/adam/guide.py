"""Writes Adam/Documentation/ExpressionControls.md from the presets. Plain Python: python3 guide.py"""
import json, os
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "Adam"))
out = ["# Adam: the 29 expressions", "",
       "Each one is a preset of the same model: face controls (0 to 1), gaze, head and shoulders. The same numbers are in",
       "`Expressions/<name>/<name>.json`, and each is a clip with that name in `Adam.glb` and `Adam.blend`.", "",
       "- **Intensity:** 0% is 01 Neutral, 100% is the values below. Play the clip at the weight you want and 01 Neutral at the rest.",
       "- **Changing expression:** fade one clip out while the next fades in. 8 to 12 frames at 30 fps looks natural.",
       "- **Mixing:** give two clips weights that add up to 1, such as 0.5 Friendly smile and 0.5 Concern.",
       "- **Talking:** add the viseme shapes on top. Keep wide-open faces (04, 15, 16, 29) at 50% or less while he speaks.",
       "- Left and right are his own. Head is nod down / tip to his left / turn to his left, gaze is to his left / up, in degrees.", "",
       "| No. | Expression | Head | Gaze | Face controls |", "|---|---|---|---|---|"]
n = lambda v: f"{v:g}"
for c in sorted(os.listdir(os.path.join(ROOT, "Expressions"))):
    d = json.load(open(os.path.join(ROOT, "Expressions", c, c + ".json")))
    f, seen = d["controls"], []
    for k, v in f.items():
        if k.endswith("Right") and k[:-5] + "Left" in f:
            continue
        b = k[:-4] if k.endswith("Left") else None
        seen.append(f"{b} L {n(v)} R {n(f.get(b + 'Right', 0))}" if b and b + "Right" in f else f"{k} {n(v)}")
    extra = [t for t, v in ((f"shoulders up {n(d['shoulders_up_degrees'])}°", d["shoulders_up_degrees"]), (f"shoulders raised {n(d['shoulders_raised'])}", d["shoulders_raised"])) if v]
    out.append(f"| {d['number']:02d} | {d['name']} | {' / '.join(n(v) for v in d['head_degrees'].values())} | {n(d['gaze_degrees']['to_his_left'])} / {n(d['gaze_degrees']['up'])} | {', '.join(seen + extra) or 'all at 0'} |")
open(os.path.join(ROOT, "Documentation", "ExpressionControls.md"), "w").write("\n".join(out) + "\n")
