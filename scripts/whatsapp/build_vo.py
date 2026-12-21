"""WhatsApp ticks voice-over pass (Case File #011, the user's recording of script v4 as written).
Run from a working folder holding main_dc.wav (48 kHz float, 40 Hz high-pass), main16.wav (16 kHz mono) and
main_words.json (Whisper small.en word timings, see asr.py). Reuses the VAD / edge-trim / gap rules from
scripts/fortnite_vo/china_sections.py, drops regions with no words in them (stand-alone breaths), polishes, loudnorms,
and writes public/audio/whatsapp_vo.wav and src/episodes/whatsapp/vo.ts. Captions are the script's words, timed to
where they were said (difflib alignment against Whisper's words; unmatched script words are interpolated)."""
import json, re, sys, subprocess, difflib, numpy as np, soundfile as sf
sys.path.insert(0, "/home/user/DevOps-explainer/scripts/fortnite_vo")
REPO = "/home/user/DevOps-explainer"
FPS, LEAD = 30, 12

SCRIPT = [
    ("hook", "Adam's just bought his first car, a BMW M4."),
    ("dealer", "Before he even leaves the dealership, he takes a few pictures and sends them to the family WhatsApp group."),
    ("send", "\"Just got my first car!\" His mum and dad reply straight away."),
    ("stuck", "But four hours later, he notices something strange. His photos are still showing one grey tick."),
    ("server", "So what's going on? Well, one grey tick means WhatsApp has received the message."),
    ("group", "But in a group chat, you won't see two grey ticks until everyone has received it."),
    ("plane", "And it turns out Adam's sister is on a plane, with flight mode switched on."),
    ("queue", "Since she's offline, WhatsApp keeps an encrypted copy of the message until she reconnects. It can hold undelivered messages for up to 30 days."),
    ("land", "A few hours later, she lands, turns off flight mode,"),
    ("flood", "and all the messages she's missed start coming through."),
    ("tick2", "Her phone lets WhatsApp know they've arrived, and Adam finally sees two grey ticks."),
    ("blue", "Once everyone has read the message, those ticks turn blue."),
    ("crypto", "But here's the interesting part. WhatsApp can deliver those pictures without actually seeing what's in them. That's because your messages and photos are protected by end-to-end encryption."),
    ("recap", "So next time you're wondering why a WhatsApp message is stuck on one grey tick, it might be something as simple as someone being offline. Your message hasn't disappeared. It's just waiting to be delivered."),
]

# ---- clean: VAD regions, edge trims, drop wordless regions, tidy gaps ----
import importlib.util
src = open(f"{REPO}/scripts/fortnite_vo/china_sections.py").read()
src = src[:src.index("xm, sr = sf.read")]          # only the helper functions
ns = {}; exec(src, ns)
x, sr = sf.read("main_dc.wav"); W = json.load(open("main_words.json"))
R = ns["vad_regions"]("main16.wav")
def has_words(a, b): return any(w["e"] > a + 0.05 and w["s"] < b - 0.05 for w in W)
# breaths inside the speech regions: quiet (16 dB under speech), hissy (energy centred above 1.8 kHz), at least 80 ms,
# and not inside a word -> cut out, so the gap rule puts a short clean silence there instead
H = int(0.01 * sr); nfr = len(x) // H; fr_ = x[:nfr * H].reshape(nfr, H)
fdb = 20 * np.log10(np.sqrt((fr_ ** 2).mean(1)) + 1e-9)
pw = np.abs(np.fft.rfft(fr_ * np.hanning(H), axis=1)) ** 2 + 1e-14; fq = np.fft.rfftfreq(H, 1 / sr)
cen = (pw * fq).sum(1) / pw.sum(1)
speech_db = np.percentile(fdb, 90); floor_db = np.percentile(fdb, 10)
inword = np.zeros(nfr, bool)
for w in W: inword[int((w["s"] + 0.04) / 0.01):int((w["e"] - 0.04) / 0.01)] = True
br = (fdb > floor_db + 8) & (fdb < speech_db - 16) & (cen > 1800) & ~inword
# close 30 ms holes, keep runs of 80 ms or more
spans, i = [], 0
while i < nfr:
    if br[i]:
        j = i
        while j < nfr and (br[j] or (j + 3 < nfr and br[j + 1:j + 4].any())): j += 1
        if j - i >= 8: spans.append((i * 0.01 - 0.02, j * 0.01 + 0.02))
        i = j
    else: i += 1
print("breaths cut:", [(round(a, 2), round(b - a, 2)) for a, b in spans])
def minus(r, cuts):
    out = [list(r)]
    for ca, cb in cuts:
        nxt = []
        for a, b in out:
            if cb <= a or ca >= b: nxt.append([a, b]); continue
            if ca - a >= 0.12: nxt.append([a, ca])
            if b - cb >= 0.12: nxt.append([cb, b])
        out = nxt
    return out
# "and provided read receipts are enabled" is cut (in group chats read receipts can't be turned off): from the first
# quiet 40 ms after "blue" to the end of "enabled."
i_blue = next(i for i, w in enumerate(W) if w["w"].strip().lower().startswith("blue") and w["s"] > 60)
i_en = next(i for i, w in enumerate(W) if w["w"].strip().lower().startswith("enabled"))
q0 = int((W[i_blue]["s"] + 0.15) / 0.01); cut_a = W[i_blue]["e"]
for i in range(q0, int((W[i_blue]["e"] + 0.6) / 0.01)):
    if (fdb[i:i + 4] < floor_db + 15).all(): cut_a = i * 0.01; break
cut_b = W[i_en]["e"] + 0.08
print(f"cut 'and provided read receipts are enabled': {cut_a:.2f}-{cut_b:.2f}")
spans.append((cut_a, cut_b))
W = W[:i_blue + 1] + W[i_en + 1:]
R = [s2 for r in R for s2 in minus(r, spans)]
dropped = [r for r in R if not has_words(*r)]
R = [r for r in R if has_words(*r)]
refine, log = ns["make_refine"](x, sr)
F = int(0.012 * sr); parts, t, maps = [], 0.0, []
for n, (ra, rb) in enumerate(R):
    a, b = refine(ra, rb); seg = x[int(a*sr):int(b*sr)].copy()
    r = np.linspace(0, 1, F); seg[:F] *= r; seg[-F:] *= r[::-1]
    maps.append((a, b, t)); parts.append(seg); t += len(seg)/sr
    if n < len(R) - 1:
        gap = R[n+1][0] - rb
        g = 0.30 if gap > 0.9 else 0.20 if gap > 0.45 else 0.10
        parts.append(np.zeros(int(g*sr))); t += g
y = np.concatenate(parts)
print(f"regions {len(R)} kept, {len(dropped)} wordless dropped {[(round(a,2), round(b,2)) for a, b in dropped]}")
print(f"length {len(x)/sr:.1f}s -> {len(y)/sr:.1f}s | edge trims", {k: log.count(k) for k in set(log)})
# where each Whisper word now sits
Wc = []
for w in W:
    for a, b, d in maps:
        if w["e"] > a + 0.03 and w["s"] < b:
            Wc.append({"w": w["w"].strip(), "s": d + max(0, w["s"] - a), "e": d + min(b, w["e"]) - a}); break
    else: print("  CUT SPEECH:", w)
# lay on the video clock and polish
pad = np.zeros(int(LEAD / FPS * sr)); tail = np.zeros(int(1.0 * sr))
sf.write("vo_raw.wav", np.concatenate([pad, y, tail]), sr, subtype="FLOAT")
chain = ("highpass=f=80,afftdn=nf=-62:nr=8,deesser=i=0.3:m=0.5:f=0.5,"
         "equalizer=f=4500:t=q:w=1.2:g=1.5,equalizer=f=220:t=q:w=1.0:g=-1.5,"
         "acompressor=threshold=-21dB:ratio=2.5:attack=6:release=90:makeup=2,adeclick=w=40:o=75:t=1.5:b=2,"
         "loudnorm=I=-16:TP=-1.5:LRA=7")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "vo_raw.wav", "-af", chain, "-ar", "48000", "-c:a", "pcm_s16le",
                f"{REPO}/public/audio/whatsapp_vo.wav"], check=True)

# ---- captions: script words timed against what was said ----
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
toks = [(k, w) for k, text in SCRIPT for w in text.split()]
A = [norm(w) for _, w in toks]; B = [norm(w["w"]) for w in Wc]
t_at = [None] * len(toks)
for blk in difflib.SequenceMatcher(None, A, B, autojunk=False).get_matching_blocks():
    for i in range(blk.size): t_at[blk.a + i] = Wc[blk.b + i]["s"]
known = [i for i, v in enumerate(t_at) if v is not None]
print(f"script words {len(toks)}, matched {len(known)}")
for i in range(len(toks)):
    if t_at[i] is None:
        lo = max([k for k in known if k < i], default=None); hi = min([k for k in known if k > i], default=None)
        if lo is None: t_at[i] = t_at[hi] - 0.3 * (hi - i)
        elif hi is None: t_at[i] = t_at[lo] + 0.3 * (i - lo)
        else: t_at[i] = t_at[lo] + (t_at[hi] - t_at[lo]) * (i - lo) / (hi - lo)
        print("  interpolated:", toks[i][1])
fr = [LEAD + round(t * FPS) for t in t_at]
words, start = {}, {}
for (k, w), f in zip(toks, fr):
    words.setdefault(k, []).append([w, f]); start.setdefault(k, max(0, f - 4))
VO_END = LEAD + round((Wc[-1]["e"]) * FPS) + 20
# caption pages: about 24 characters, break after sentence ends, keep quotes and key phrases together
glue = {("grey", "tick"), ("one", "grey"), ("two", "grey"), ("grey", "ticks"), ("30", "days"), ("bmw", "m4"), ("first", "car"), ("flight", "mode")}
chunks = []
for k, text in SCRIPT:
    out = words[k]; pages, cur, quote = [], [], False
    for w, at in out:
        if cur and not quote:
            prev = cur[-1][0]; n = sum(len(x[0]) + 1 for x in cur) + len(w)
            if (norm(prev), norm(w)) not in glue and (prev.rstrip('"')[-1:] in ".!?" or n > 24 or (prev[-1] == "," and len(cur) >= 3)):
                pages.append(cur); cur = []
        cur.append([w, at])
        if w.startswith('"'): quote = True
        if w.endswith('"'): quote = False
    if cur: pages.append(cur)
    merged = []
    for pg in pages:
        if merged and len(pg) == 1 and merged[-1][-1][0].rstrip('"')[-1:] not in ".!?" and sum(len(x[0]) + 1 for x in merged[-1] + pg) <= 32: merged[-1] += pg
        else: merged.append(pg)
    for pg in merged: chunks.append({"from": pg[0][1], "words": [x[0] for x in pg]})
for i, c in enumerate(chunks): c["to"] = chunks[i + 1]["from"] if i + 1 < len(chunks) else VO_END
with open(f"{REPO}/src/episodes/whatsapp/vo.ts", "w") as f:
    f.write("// Generated by scripts/whatsapp/build_vo.py from the voice-over recording: voice start frames and word-timed\n")
    f.write("// captions (the script's words, timed to where they were said).\n")
    f.write(f"export const VO_START = {json.dumps(start)} as const;\nexport const VO_END = {VO_END};\n")
    f.write(f"export const VO_CHUNKS: {{ from: number; to: number; words: string[] }}[] = {json.dumps(chunks)};\n")
    f.write(f"export const VO_WORDS: Record<string, [string, number][]> = {json.dumps(words)};\n")
print("sections", start, "VO_END", VO_END, f"({VO_END / FPS:.1f}s)")

# two soft breaths left at pauses (after "M4." and "a plane,"), found by the hiss check on the finished track: mute in place
MUTE = [(3.35, 0.17), (30.85, 0.18)]
y2, sr2 = sf.read(f"{REPO}/public/audio/whatsapp_vo.wav")
fd = int(0.01 * sr2)
for a, d in MUTE:
    i0, i1 = int(a * sr2), int((a + d) * sr2)
    env = np.ones(i1 - i0); env[:fd] = np.linspace(1, 0, fd); env[-fd:] = np.linspace(0, 1, fd); env[fd:-fd] = 0
    y2[i0:i1] *= env
sf.write(f"{REPO}/public/audio/whatsapp_vo.wav", y2, sr2, subtype="PCM_16")
print("muted", MUTE)
