# Scene windows fitted to the voice, word-timed captions (what Nabil actually said), the voice track,
# and per-scene time maps so each scene's key beat lands on its word.
import json, re, difflib, subprocess, numpy as np, soundfile as sf
FPS, sr = 30, 48000
sec = json.load(open("sections.json"))
W = json.load(open("words.json"))
TEXT = {
 "hook": "Adam just landed at Heathrow after a week in Istanbul. While he was away, rent money was taken out from his bank account, only leaving him with 37p until next Friday when his paycheck will arrive.",
 "tap": "He heads down to the station at Terminal 2 & 3 so that he can catch the Elizabeth line home. He tapped his phone at the barrier… and it just opened",
 "explode": "which is weird, because Adam doesn't have enough funds to cover his journey, but the barrier doesn't know that. There's only a split second to decide, and checking with a bank would take too long.",
 "check": "Instead, it runs two quick checks on its own: One, that the card on his phone is genuine, not a copy. Two, that it isn't on TfL's deny list of cards with unpaid fares. Adam passes both.",
 "bank": "It has to work this way. Imagine during rush hour where thousands of people pour through these gates. It's bad enough trying to squeeze inside a train to go home or work but if each of them had to wait for their bank to answer, it will be a total nightmare. So you get in first, and the money gets sorted later.",
 "platform": "Adam goes to Ealing Broadway, changes onto the Central line",
 "journey": "and taps out at Shepherd's Bush. TfL now knows exactly where he went, but it hasn't taken a penny yet.",
 "night": "This happens overnight. Taps from all over London are sent back to TfL, and at 4:30am in the morning the travel day closes. Every time you tap in and tap out, they are paired together and the total amount is added up and your bank will get a single charge for the whole day which is called batch processing because it handles the cost in one go rather than doing it separately.",
 "declined": "When TfL tries to collect, Adam's bank will say no. Why? Because he still has 37p in his bank account.",
 "broadcast": "His card will go straight onto the deny list, which is then sent out to every station in London.",
 "refused": "Next morning, he tries to tap in at Shepherd's Bush, and the barrier stays shut.",
 "end": "The gate never knew how much money Adam had. All it knew was that he didn't pay for yesterday's journey.",
}
# old scene lengths (the animation's own timeline) and the beats to land on words: (word, occurrence, src frame)
OLD = {"hook": 240, "tap": 202, "explode": 198, "check": 423, "bank": 568, "platform": 190, "journey": 372, "night": 868,
       "declined": 138, "broadcast": 208, "refused": 168, "end": 178}
EXTEND = {"hook", "explode", "end"}   # these just run longer; the rest are time-mapped to the voice
ANCH = {"tap": [("tapped", 1, 57)], "check": [("genuine", 1, 126), ("two", 1, 160), ("both", 1, 362)],
        "bank": [("so", 1, 450)], "night": [("closes", 1, 226), ("paired", 1, 330), ("added", 1, 470), ("single", 1, 640), ("batch", 1, 744)],
        "broadcast": [("sent", 1, 92)], "refused": [("tries", 1, 62), ("shut", 1, 113)]}
order = list(TEXT)
norm = lambda t: re.sub(r"[^a-z0-9]", "", t.lower().replace("’", "'"))
def sec_words(k):
    """Whisper words that fall inside this scene's kept audio, with times on the scene's own clock."""
    if sec[k].get("words"): return sec[k]["words"]
    out = []
    for it in sec[k]["regions"]:
        for w in W:
            if it["a"] - 0.08 <= w["s"] <= it["b"]:
                out.append({"t": norm(w["w"]), "s": it["from"] + max(0.0, w["s"] - it["a"]), "e": it["from"] + min(it["b"], w["e"]) - it["a"]})
    return out
S, t, chunks, maps, lens = {}, 0, [], {}, {}
LEAD, TAIL = 8, 14
for k in order:
    V = round(sec[k]["dur"] * FPS)
    L = max({"platform": 130}.get(k, 0), V + LEAD + TAIL + (24 if k == "end" else 0))
    S[k] = [t, t + L]
    toks = TEXT[k].split()
    ww = sec_words(k)
    sm = difflib.SequenceMatcher(a=[norm(x) for x in toks], b=[w["t"] for w in ww], autojunk=False)
    tm = [None] * len(toks)
    for blk in sm.get_matching_blocks():
        for j in range(blk.size): tm[blk.a + j] = ww[blk.b + j]["s"]
    # fill unmatched words by interpolation
    known = [i for i, v in enumerate(tm) if v is not None]
    for i in range(len(toks)):
        if tm[i] is None:
            lo = max([j for j in known if j < i], default=None); hi = min([j for j in known if j > i], default=None)
            a = tm[lo] if lo is not None else 0.0; b = tm[hi] if hi is not None else sec[k]["dur"]
            ia = lo if lo is not None else -1; ib = hi if hi is not None else len(toks)
            tm[i] = a + (b - a) * (i - ia) / (ib - ia)
    # caption chunks of up to 4 words, breaking after punctuation
    cur = []
    for i, w in enumerate(toks):
        cur.append(i)
        if len(cur) >= 4 or re.search(r"[.,?!:]$", w) or i == len(toks) - 1:
            chunks.append({"from": t + LEAD + round(tm[cur[0]] * FPS), "words": [toks[j] for j in cur]})
            cur = []
    # time map for the scene
    if k in EXTEND:
        maps[k] = [[0, 0], [L, L]]; lens[k] = L
    else:
        pts = [[0, 0]]
        for word, occ, src in ANCH.get(k, []):
            hits = [i for i, x in enumerate(toks) if norm(x) == word]
            if len(hits) >= occ:
                d = LEAD + round(tm[hits[occ - 1]] * FPS)
                if d > pts[-1][0] and src > pts[-1][1]: pts.append([d, src])
        pts.append([L, OLD[k]])
        # never play slower than 1x (repeated frames judder): hold the frame, then play at normal speed
        # holds sit just inside the scene's own fade-in / fade-out, never on a black frame
        FADE = 12
        out = [[0, 0], [FADE, FADE]]
        for n, (d, src) in enumerate(pts[1:], 1):
            pd, ps = out[-1]
            last = n == len(pts) - 1
            if (d - pd) > 1.15 * (src - ps):
                if last:
                    hold = src - FADE
                    out += [[pd + max(0, hold - ps), hold], [d - FADE, hold], [d, src]]
                else: out += [[d - (src - ps), ps], [d, src]]
            else: out.append([d, src])
        out = [p for i, p in enumerate(out) if i == 0 or (p[0] > out[i - 1][0] and p[1] >= out[i - 1][1])]
        maps[k] = out; lens[k] = OLD[k]
    t = t + L - 8
    if k == "check":
        S["open"] = [t, t + 73]; lens["open"] = 73; t = t + 73 - 8
# chunk end = next chunk start (or a short hold)
for i, c in enumerate(chunks):
    nxt = chunks[i + 1]["from"] if i + 1 < len(chunks) else c["from"] + 60
    c["to"] = min(nxt, c["from"] + 75) if nxt - c["from"] > 0 else c["from"] + 20
S["outro"] = [t, t + 128]; lens["outro"] = 128; t += 120
S["follow"] = [t, t + 105]
# the voice track
chain = None
total = S["follow"][1] / FPS
track = np.zeros(int(total * sr) + sr)
for k in order:
    y, _ = sf.read(f"sec_{k}.wav")
    i0 = int((S[k][0] + LEAD) / FPS * sr)
    track[i0:i0 + len(y)] += y
sf.write("vo_track.wav", track, sr, subtype="FLOAT")
m = subprocess.run(["ffmpeg", "-hide_banner", "-i", "vo_track.wav", "-af", "loudnorm=I=-16:TP=-1.5:LRA=7:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
js = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
ln = f"loudnorm=I=-16:TP=-1.5:LRA=7:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "vo_track.wav", "-af", ln, "-ar", "48000", "-c:a", "pcm_s16le", "/home/user/case-files/public/audio/tube_vo.wav"], check=True)
json.dump({"S": S, "maps": maps, "lens": lens, "chunks": chunks}, open("/home/user/case-files/src/episodes/tube/vo_timing.json", "w"), indent=0)
print(json.dumps(S)); print("frames", S["follow"][1], "chunks", len(chunks))
for k in maps: print(k, maps[k])
