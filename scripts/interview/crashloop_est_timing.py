"""Estimated word timings for Interview Questions #1 (CrashLoopBackOff), at the house pace (about 2.8 words a second
with silences cut, as scripts/whatsapp/est_timing.py). Writes src/episodes/interview/crashloop/vo.ts in the shape the
voice-over pass produces (VO_START, VO_END, VO_CHUNKS, VO_WORDS), so the real recording can replace it as is.
Timings start at 0 = the first frame after the face-cam intro slot.

  python3 scripts/interview/crashloop_est_timing.py
"""
import json, re

FPS = 30
SECTIONS = [
    ("hook", "The interviewer asks what you'd do with a pod stuck in CrashLoopBackOff."),
    ("testing", "They're checking how you debug, not what you've memorised."),
    ("status", "That status means the container keeps exiting, and Kubernetes waits longer before each restart, from 10 seconds up to 5 minutes."),
    ("describe", "Start with kubectl describe pod. Exit code 137 and OOMKilled mean it hit its memory limit."),
    ("logs", "Then kubectl logs --previous shows you the last crash."),
    ("causes", "You might also find an app that dies on start, a missing Secret or env var, or a failing liveness probe."),
    ("wrong", "Deleting the pod won't help. The new one comes from the same spec."),
    ("takeaway", "Read the evidence, then fix one thing."),
]
SPOKEN = {"CrashLoopBackOff.": 28, "kubectl": 15, "--previous": 20, "137": 20, "OOMKilled": 18, "10": 9, "5": 8, "env": 9}
GLUE = {("kubectl", "describe"), ("describe", "pod"), ("kubectl", "logs"), ("logs", "previous"), ("exit", "code"), ("code", "137"),
        ("10", "seconds"), ("5", "minutes"), ("env", "var"), ("liveness", "probe"), ("memory", "limit"), ("its", "memory"), ("a", "pod"),
        ("the", "pod"), ("last", "crash"), ("the", "same"), ("same", "spec"), ("fix", "one"), ("one", "thing")}


def dur(w):
    if w in SPOKEN:
        return SPOKEN[w]
    n = len(re.sub(r"[^A-Za-z0-9]", "", w))
    return max(6, min(19, round(4 + 1.05 * n)))


nz = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())
t = 6
start, words, chunks = {}, {}, []
for key, text in SECTIONS:
    start[key] = t
    out = []
    for w in text.split():
        out.append([w, t])
        t += dur(w)
        if w[-1] in ".!?":
            t += 8
        elif w[-1] in ",;":
            t += 4
    pages, cur = [], []
    for w, at in out:
        if cur:
            prev = cur[-1][0]
            n = sum(len(x[0]) + 1 for x in cur) + len(w)
            if (nz(prev), nz(w)) not in GLUE and (prev[-1] in ".!?" or n > 26 or (prev[-1] == "," and len(cur) >= 3)):
                pages.append(cur)
                cur = []
        cur.append([w, at])
    if cur:
        pages.append(cur)
    merged = []
    for pg in pages:
        if merged and len(pg) == 1 and merged[-1][-1][0][-1] not in ".!?" and sum(len(x[0]) + 1 for x in merged[-1] + pg) <= 34:
            merged[-1] += pg
        else:
            merged.append(pg)
    for k, pg in enumerate(merged):
        nxt = merged[k + 1][0][1] if k + 1 < len(merged) else t
        chunks.append({"from": pg[0][1], "to": nxt, "words": [x[0] for x in pg]})
    words[key] = out
    t += 8
start["end"] = t
n = sum(len(v) for v in words.values())
print("words", n, "seconds", round(t / FPS, 1), "w/s", round(n / (t / FPS), 2))
print(json.dumps(start))
with open("src/episodes/interview/crashloop/vo.ts", "w") as f:
    f.write("// ESTIMATED timings (no voice-over yet): scripts/interview/crashloop_est_timing.py, about 2.8 words a second.\n")
    f.write("// Frame 0 = first frame after the face-cam intro slot. Replace with the recording's Whisper word timings (same shape).\n")
    f.write(f"export const VO_START = {json.dumps(start)} as const;\n")
    f.write(f"export const VO_END = {t};\n")
    f.write(f"export const VO_CHUNKS: {{ from: number; to: number; words: string[] }}[] = {json.dumps(chunks)};\n")
    f.write(f"export const VO_WORDS: Record<string, [string, number][]> = {json.dumps(words)};\n")
