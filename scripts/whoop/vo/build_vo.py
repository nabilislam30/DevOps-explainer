# Captions: the user's script word for word, timed to the recording (Whisper words on the cleaned timeline).
# Writes src/episodes/whoop/vo.ts in the shape the episode reads (VO_START, VO_END, VO_CHUNKS, VO_WORDS).
import json, re, difflib, sys
FPS = 30
OFFSET = 0.55          # seconds of picture before the voice file starts (cold open on the artery)
SECTIONS = [
    ("hook", "Adam's WHOOP is telling him his stress levels are high."),
    ("why", "He's moving house tomorrow, he was up at 2am in the morning packing everything, and his manager's just brought his deadline forward."),
    ("why2", "I mean, I can understand why."),
    ("how", "But how does a strap around his wrist know? See those little green lights underneath?"),
    ("light", "Every time his heart beats, more blood flows through his wrist, absorbing some of that light. By measuring how much bounces back, WHOOP picks up his heartbeat."),
    ("sixty", "Now, sixty beats a minute means one beat every second, right?"),
    ("hrv", "Well… not quite. The gap between beats changes slightly. That's called heart rate variability, or HRV."),
    ("night", "Every night, WHOOP tracks Adam's HRV and resting heart rate while he sleeps, gradually learning what's normal for him."),
    ("day", "Throughout the day, it compares his readings with his fourteen-day baseline, taking movement into account."),
    ("boxes", "After all, you'd expect his heart rate to go up if he was carrying boxes upstairs."),
    ("desk", "Except Adam's been sitting at his desk for the past hour. His heart rate's up, his HRV's down, and his stress score's approaching three, the highest it can go."),
    ("red", "The next morning, his Recovery goes red, and WHOOP flags his resting heart rate because it's higher than usual."),
    ("close", "WHOOP doesn't know Adam's moving house. It just knows what's normal for him… And this isn't it."),
]
W = json.load(open("words_new.json"))
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower().replace("whoops", "whoop").replace("woop", "whoop").replace("walk", "whoop"))
SYN = {"sixty": "60", "three": "3", "fourteenday": "14"}
script = [(k, w) for k, t in SECTIONS for w in t.split()]
a = [SYN.get(norm(w), norm(w)) for _, w in script]
b = [norm(w["w"]) for w in W]
sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
t = [None] * len(script)
for blk in sm.get_matching_blocks():
    for k in range(blk.size):
        t[blk.a + k] = W[blk.b + k]["s"]
# fill unmatched script words by spreading them between their matched neighbours
i = 0
while i < len(t):
    if t[i] is None:
        j = i
        while j < len(t) and t[j] is None: j += 1
        lo = t[i - 1] if i else W[0]["s"]
        hi = t[j] if j < len(t) else W[-1]["e"]
        for k in range(i, j):
            t[k] = lo + (hi - lo) * (k - i + 1) / (j - i + 1)
        i = j
    else: i += 1
matched = sum(1 for blk in sm.get_matching_blocks() for _ in range(blk.size))
print(f"aligned {matched}/{len(script)} script words directly")
fr = lambda s: int(round((s + OFFSET) * FPS))
words, start = {}, {}
for (k, w), s in zip(script, t):
    words.setdefault(k, []).append([w, fr(s)])
for k, _ in SECTIONS:
    start[k] = words[k][0][1]
end_t = W[-1]["e"] + 0.25
start["end"] = fr(end_t)
# caption pages: about 24 characters, break after sentence ends and commas, no lone words
chunks = []
for k, _ in SECTIONS:
    out = words[k]
    pages, cur = [], []
    for w, at in out:
        if cur:
            prev = cur[-1][0]
            n = sum(len(x[0]) + 1 for x in cur) + len(w)
            if prev[-1:] in ".?!…" or n > 24 or (prev[-1:] == "," and len(cur) >= 3):
                pages.append(cur); cur = []
        cur.append([w, at])
    if cur: pages.append(cur)
    merged = []
    for pg in pages:
        if merged and len(pg) == 1 and merged[-1][-1][0][-1:] not in ".?!…" and sum(len(x[0]) + 1 for x in merged[-1] + pg) <= 34:
            merged[-1] += pg
        else:
            merged.append(pg)
    chunks += [{"words": [x[0] for x in pg], "from": pg[0][1]} for pg in merged]
for c, nx in zip(chunks, chunks[1:] + [{"from": fr(end_t)}]):
    c["to"] = nx["from"]
chunks = [{"from": c["from"], "to": c["to"], "words": c["words"]} for c in chunks]
VO_END = fr(end_t)
with open(sys.argv[1], "w") as f:
    f.write("// Voice-over timings from the user's recording (scripts/whoop/build_vo.py): Whisper words on the cleaned track,\n")
    f.write("// captions are the user's script word for word. The voice file starts at VO_OFFSET seconds.\n")
    f.write(f"export const VO_OFFSET = {OFFSET};\n")
    f.write(f"export const VO_START = {json.dumps(start)} as const;\n")
    f.write(f"export const VO_END = {VO_END};\n")
    f.write(f"export const VO_CHUNKS: {{ from: number; to: number; words: string[] }}[] = {json.dumps(chunks)};\n")
    f.write(f"export const VO_WORDS: Record<string, [string, number][]> = {json.dumps(words)};\n")
print("VO_END", VO_END, "frames =", round(VO_END / FPS, 1), "s")
