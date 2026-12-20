"""Estimated word timings for the WhatsApp ticks episode, at the pace of the China voice-over (about 2.8 words a
second with silences cut). Writes src/episodes/whatsapp/vo.ts in the same shape the voice-over pass produces
(VO_START, VO_END, VO_CHUNKS, VO_WORDS), so the real recording can replace it without touching the episode."""
import json, re

FPS = 30
SECTIONS = [
    ("hook", "If you've ever stared at a single grey tick and wondered whether your message arrived, here's what's happening behind it."),
    ("send", "At 11:59, Adam sends his sister \"Happy birthday\" so it lands right on midnight. It sits on 1 grey tick."),
    ("server", "That tick comes from WhatsApp's server, telling his phone the message got there safely."),
    ("queue", "His sister's phone is off for the night, so the server keeps the message, still encrypted, in a queue that's only for her. WhatsApp says it'll keep trying for up to 30 days before it gives up."),
    ("wake", "At 7am the next morning, she switches her phone on."),
    ("receipt", "A notification wakes the app, the server hands over everything that's been waiting, and her phone fires a tiny receipt straight back."),
    ("tick2", "That receipt becomes tick number 2. Once it arrives, the server deletes its copy."),
    ("blue", "She opens the chat, her app sends one last receipt, and both ticks turn blue."),
    ("dup", "Here's the bit Adam never saw. His Wi-Fi dropped right as he pressed send, so his phone sent the message twice, yet his sister still got just one \"Happy birthday\", because every message carries its own ID and a repeat with the same ID gets thrown away."),
    ("crypto", "And the server carrying all of this never read a word. WhatsApp has encrypted chats end to end by default since 2016, using the Signal Protocol, so the server only knows who a message is for."),
    ("recap", "Next time you see those ticks, you'll know each one is a receipt, and together they tell you exactly how far your message has got."),
]
SPOKEN = {"11:59,": 20, "7am": 14, "2016,": 16, "30": 9, "1": 7, "2.": 8, "ID": 10, "Wi-Fi": 12}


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
        if w[-1] in ".!?" or w.endswith('."'):
            t += 11
        elif w[-1] in ",;" or w.endswith('",'):
            t += 6
    # caption pages: about 24 characters, break after sentence ends, never inside a quote, no lone words
    pages, cur, quote = [], [], False
    glue = {('signal', 'protocol'), ('grey', 'tick'), ('thrown', 'away'), ('tick', 'number'), ('number', '2'), ('30', 'days'), ('end', 'to'), ('to', 'end'), ('the', 'message'), ('a', 'word'), ('read', 'a'), ('a', 'receipt'), ('a', 'queue')}
    nz = lambda x: re.sub(r'[^a-z0-9]', '', x.lower())
    for w, at in out:
        if cur and not quote:
            prev = cur[-1][0]
            n = sum(len(x[0]) + 1 for x in cur) + len(w)
            if (nz(prev), nz(w)) not in glue and (prev[-1] in ".!?" or prev.endswith('."') or n > 24 or (prev[-1] == "," and len(cur) >= 3)):
                pages.append(cur)
                cur = []
        cur.append([w, at])
        quote = (quote or w.startswith('"')) and not (w.rstrip(",.").endswith('"') and len(w) > 1 and not (w.startswith('"') and w.count('"') == 1))
    if cur:
        pages.append(cur)
    merged = []
    for pg in pages:
        if merged and len(pg) == 1 and merged[-1][-1][0][-1] not in ".!?" and sum(len(x[0]) + 1 for x in merged[-1] + pg) <= 34:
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
