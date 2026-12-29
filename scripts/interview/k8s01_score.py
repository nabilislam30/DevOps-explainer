"""Sound bed for Kubernetes Interview Questions Ep 1 ("Five phases"). Cues follow src/episodes/interview/k8s01/vo.ts.

  python3 scripts/interview/k8s01_score.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from score_lib import Bed

b = Bed("src/episodes/interview/k8s01/vo.ts")
S, g, at = b.START, b.g, b.at
POD = "api-7d9f8c6b5-x2kqp"

b.pad(lift_at=b.S["takeaway"], pulse_from=b.S["five"], pulse_to=b.S["takeaway"])
b.room_clock(S["five"], close_until=40)

# question words landing, the testing strike
qAt = at("hook", "asks") + 8
for i in range(7):
    b.tick(g(qAt + i * 3 + 4), 0.03, -0.2 + i * 0.06)
b.thud(g(qAt + 1 * 3 + 6), 0.12, 70)  # "phases"
b.tick(g(S["testing"] + 20 + 26), 0.06)
b.ping(g(S["testing"] + 20 + 36), 660, 0.06)

# "5": five cards pop in, one rising note each
tFive = at("five", "5.")
for i, fr in enumerate([392.0, 440.0, 493.88, 523.25, 587.33]):
    b.tick(g(tFive + i * 4), 0.05, -0.4 + i * 0.2)
    b.ping(g(tFive + i * 4), fr, 0.035, -0.4 + i * 0.2)

# Pending: image pull hiss; Running: move and restart spin; Succeeded / Failed; Unknown: signal lost
tPull = at("pending", "pulling")
d = b.tt(26 / 30)
b.add(b.filt(b.rng.standard_normal(len(d)), lo=1500, hi=5000) * (d / d[-1]) * 0.5, g(tPull - 4), 0.2, 0.03)
b.ping(g(at("pending", "Pending")), 523.25, 0.07)
b.whoosh(g(at("running", "Running,") - 4), 0.04)
b.ping(g(at("running", "Running,")), 659.25, 0.07)
for k in range(5):
    b.tick(g(at("running", "restarting.") + k * 4), 0.04, 0.3)
b.ping(g(at("done", "Succeeded") + 8), 783.99, 0.07, -0.3)
b.thud(g(at("done", "Failed") + 8), 0.16, 62)
tU = at("unknown", "Unknown")
for k in range(6):
    b.tick(g(tU + k * 4), 0.05, 0.2, lo=600, hi=2500, dec=80)

# wrong answer: strike thud, typing, the two highlights
b.thud(g(at("wrong", "won't") + 8), 0.24, 50)
b.typing(S["wrong"] + 8, len(f"kubectl get pod {POD}"))
cmd2 = f"kubectl get pod {POD} -o jsonpath='{{.status.phase}}'"
tRun = at("wrong", "Running.")
b.typing(tRun - (len(cmd2) / 1.3 + 0.99) // 1 - 14, len(cmd2))
b.ping(g(at("wrong", "STATUS,")), 990, 0.07)
b.ping(g(tRun), 740, 0.09)

# takeaway chime
b.chime(g(at("takeaway", "Phase")))

for key in ["testing", "five", "wrong", "takeaway"]:
    b.whoosh(b.S[key])
b.whoosh(g(0), 0.06)
b.whoosh(b.END, 0.06)
b.write("public/audio/iq_k8s01_bed.wav")
