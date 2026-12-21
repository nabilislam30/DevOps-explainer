"""Estimated word timings for the WhatsApp ticks episode, at the pace of the China voice-over (about 2.8 words a
second with silences cut). Writes src/episodes/whatsapp/vo.ts in the same shape the voice-over pass produces
(VO_START, VO_END, VO_CHUNKS, VO_WORDS), so the real recording can replace it without touching the episode."""
import json, re

FPS = 30
SECTIONS = [
    ("hook", "Adam's just bought his first car, a BMW 1 Series, and his message to the family is stuck on one grey tick. Here's what that tick means."),
    ("send", "He's still at the dealership when he sends the family group 3 photos and \"Just got my first car!!\" Mum and Dad reply in seconds, but his message stays on 1 grey tick."),
    ("server", "That first tick comes from WhatsApp's server. It's the server telling his phone, \"Got it.\""),
    ("info", "Message info shows why. Mum and Dad have read it, but his sister hasn't, because she's on a plane with flight mode on."),
    ("queue", "So the server holds her copy, still encrypted, in a queue that's just for her. WhatsApp says it'll keep trying for up to 30 days."),
    ("wake", "4 hours later, she lands. She switches flight mode off and her phone reconnects."),
    ("receipt", "The server hands over everything that's been waiting, and her app sends a tiny receipt straight back."),
    ("tick2", "Now everyone in the group has it, so the 2nd grey tick appears. Then the server deletes its copy."),
    ("blue", "She opens the photos. Her app sends one last receipt, and both ticks turn blue."),
    ("dup", "Here's the bit Adam never saw. The showroom Wi-Fi dropped just as he pressed send, so his phone sent the message twice. His family still only got it once. Every message carries its own ID, and a repeat with an ID the server's already seen gets thrown away."),
    ("crypto", "And the server carrying all of this never saw the car. WhatsApp has encrypted chats end to end by default since April 2016, using the Signal Protocol, so the server only knows who each message is for."),
    ("recap", "So next time you're stuck on one grey tick, you'll know what you're looking at. Each tick is a receipt, and together they tell you how far your message has got."),
]
SPOKEN = {"2016,": 16, "30": 9, "1": 7, "3": 7, "4": 7, "2nd": 10, "ID": 10, "ID,": 10, "Wi-Fi": 12}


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
    glue = {('bmw', '1'), ('1', 'series'), ('first', 'car'), ('flight', 'mode'), ('2nd', 'grey'), ('april', '2016'), ('its', 'copy'), ('grey', 'ticks'), ('signal', 'protocol'), ('grey', 'tick'), ('thrown', 'away'), ('tick', 'number'), ('number', '2'), ('30', 'days'), ('end', 'to'), ('to', 'end'), ('the', 'message'), ('a', 'word'), ('read', 'a'), ('a', 'receipt'), ('a', 'queue')}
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
