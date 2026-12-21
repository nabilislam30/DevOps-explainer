"""Estimated word timings for the WhatsApp ticks episode, at the pace of the China voice-over (about 2.8 words a
second with silences cut). Writes src/episodes/whatsapp/vo.ts in the same shape the voice-over pass produces
(VO_START, VO_END, VO_CHUNKS, VO_WORDS), so the real recording can replace it without touching the episode."""
import json, re

FPS = 30
SECTIONS = [
    ("hook", "Adam just bought his first car, and the photos he sent his family sat on one grey tick for 4 hours."),
    ("dealer", "It started at the BMW dealership. He picked the M4. He shook on the deal, then took 3 photos for the family group."),
    ("send", "He sent them with \"Just got my first car!!\" Mum and Dad replied in seconds, but the ticks didn't budge."),
    ("server", "That first tick means WhatsApp's server has it."),
    ("info", "Message info showed why there wasn't a second one. His sister was on a plane with flight mode on."),
    ("queue", "So the server held her copy, still encrypted, in a queue that's just for her, and WhatsApp says it'll keep trying for up to 30 days."),
    ("wake", "She landed."),
    ("receipt", "Flight mode went off, her phone collected everything that was waiting, and it sent a receipt back."),
    ("tick2", "Now the whole group had it, so the 2nd grey tick appeared."),
    ("blue", "She opened the pictures. One last receipt went back, and the ticks turned blue."),
    ("crypto", "The server never saw the car. WhatsApp has encrypted chats end to end by default since April 2016, so all it knows is who each message is for."),
    ("recap", "So next time you're stuck on one grey tick, you'll know exactly where your message is."),
]
SPOKEN = {"2016,": 16, "30": 9, "1": 7, "3": 7, "4": 7, "2nd": 10, "M4.": 16, "BMW": 14}


def dur(w):
    if w in SPOKEN:
        return SPOKEN[w]
    n = len(re.sub(r"[^A-Za-z0-9]", "", w))
    return max(6, min(19, round(4 + 1.05 * n)))


t = 14
start, words, chunks = {}, {}, []
for key, text in SECTIONS:
    start[key] = t
    ws = text.split()
    out = []
    for i, w in enumerate(ws):
        out.append([w, t])
        t += dur(w)
        if w.rstrip('"')[-1:] in (".", "!", "?"):
            t += 11
        elif w[-1] in ",;" or w.endswith('",'):
            t += 6
    # caption pages: about 24 characters, break after sentence ends, never inside a quote, no lone words
    pages, cur, quote = [], [], False
    glue = {('bmw', 'm4'), ('first', 'car'), ('flight', 'mode'), ('2nd', 'grey'), ('april', '2016'), ('its', 'copy'), ('grey', 'ticks'), ('signal', 'protocol'), ('grey', 'tick'), ('thrown', 'away'), ('tick', 'number'), ('number', '2'), ('30', 'days'), ('end', 'to'), ('to', 'end'), ('the', 'message'), ('a', 'word'), ('read', 'a'), ('a', 'receipt'), ('a', 'queue')}
    nz = lambda x: re.sub(r'[^a-z0-9]', '', x.lower())
    for w, at in out:
        if cur and not quote:
            prev = cur[-1][0]
            n = sum(len(x[0]) + 1 for x in cur) + len(w)
            if (nz(prev), nz(w)) not in glue and (prev.rstrip('"')[-1:] in (".", "!", "?") or n > 24 or (prev[-1] == "," and len(cur) >= 3)):
                pages.append(cur)
                cur = []
        cur.append([w, at])
        if w.startswith('"'):
            quote = True
        if w.endswith('"') and (len(w) > 1 and not (w.startswith('"') and w.count('"') == 1)):
            quote = False
    if cur:
        pages.append(cur)
    merged = []
    for pg in pages:
        if merged and len(pg) == 1 and merged[-1][-1][0].rstrip('"')[-1:] not in ".!?" and sum(len(x[0]) + 1 for x in merged[-1] + pg) <= 34:
            merged[-1] += pg
        elif merged and len(merged[-1]) == 1 and merged[-1][0][0][-1] not in ".!?" and sum(len(x[0]) + 1 for x in merged[-1] + pg) <= 34:
            merged[-1] += pg
        else:
            merged.append(pg)
    for k, pg in enumerate(merged):
        nxt = merged[k + 1][0][1] if k + 1 < len(merged) else t
        chunks.append({"from": pg[0][1], "to": nxt, "words": [x[0] for x in pg]})
    words[key] = out
    t += 16
start["end"] = t
VO_END = t
n = sum(len(v) for v in words.values())
print("words", n, "seconds", round(t / FPS, 1), "w/s", round(n / (t / FPS), 2))
with open("src/episodes/whatsapp/vo.ts", "w") as f:
    f.write("// ESTIMATED timings (no voice-over yet): scripts/whatsapp/est_timing.py, at the China voice-over's pace.\n")
    f.write("// Replace with the real recording's Whisper word timings when it arrives (same shape).\n")
    f.write(f"export const VO_START = {json.dumps(start)} as const;\n")
    f.write(f"export const VO_END = {VO_END};\n")
    f.write(f"export const VO_CHUNKS: {{ from: number; to: number; words: string[] }}[] = {json.dumps(chunks)};\n")
    f.write(f"export const VO_WORDS: Record<string, [string, number][]> = {json.dumps(words)};\n")
