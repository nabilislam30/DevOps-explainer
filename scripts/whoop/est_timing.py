"""Estimated word timings for the WHOOP episode at about 2.8 words a second (the China voice-over pace), in the shape the
voice-over pass writes (VO_START, VO_END, VO_CHUNKS, VO_WORDS), so the real recording can replace src/episodes/whoop/vo.ts."""
import json, re

FPS = 30
SECTIONS = [
    ("hook", "Adam's WHOOP says his stress is high today. It can tell because it spent his first nights with the strap learning what normal looks like for him."),
    ("calib", "WHOOP says Recovery calibrates to your body after your first 4 Recoveries."),
    ("night", "Each night while he sleeps, the strap reads his heart rate variability and resting heart rate, because his body is quiet then and the signal is cleaner."),
    ("light", "It does that with light. 3 green LEDs shine into his wrist, and every heartbeat pushes a wave of blood under them. Blood soaks up some of that light, so the sensors catch each beat in what's bouncing back. The gaps between those beats are his heart rate variability."),
    ("base", "Those nights become his baseline. Every morning the app compares the new readings with it and gives him a Recovery score from 0 to 100%."),
    ("move", "Then he moves house. Late nights, a deadline and an inbox that won't stop."),
    ("stress", "Stress Monitor watches through the day, checking his heart rate and HRV against his HRV baseline from the last 14 days and his usual resting heart rate. It reads his movement too, so a run doesn't count."),
    ("climb", "His heart rate creeps up and his HRV drops, so the score climbs towards 3, the top of the scale."),
    ("red", "Next morning his Recovery is red. Health Monitor marks his resting heart rate with an exclamation mark, because it's outside his typical range."),
    ("close", "He isn't ill. Today just doesn't look like Adam, and the strap only knows that because it learned him first."),
]
SPOKEN = {"3": 8, "LEDs": 16, "4": 8, "0": 9, "100%.": 26, "14": 14, "3,": 9, "HRV": 18, "HRV.": 18, "WHOOP": 10}



def dur(w):
    if w in SPOKEN:
        return SPOKEN[w]
    n = len(re.sub(r"[^A-Za-z0-9]", "", w))
    return max(6, min(19, round(4 + 1.05 * n)))


t = 44  # 1 s cold open on the artery before the first word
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
    glue = {('heart', 'rate'), ('resting', 'heart'), ('4', 'recoveries'), ('14', 'days'), ('100%', 'x'), ('stress', 'monitor'), ('health', 'monitor'), ('exclamation', 'mark'), ('recovery', 'score'), ('bmw', 'm4'), ('first', 'car'), ('flight', 'mode'), ('2nd', 'grey'), ('april', '2016'), ('its', 'copy'), ('grey', 'ticks'), ('signal', 'protocol'), ('grey', 'tick'), ('thrown', 'away'), ('tick', 'number'), ('number', '2'), ('30', 'days'), ('end', 'to'), ('to', 'end'), ('the', 'message'), ('a', 'word'), ('read', 'a'), ('a', 'receipt'), ('a', 'queue')}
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
with open("src/episodes/whoop/vo.ts", "w") as f:
    f.write("// ESTIMATED timings (no voice-over yet): scripts/whoop/est_timing.py, at the China voice-over's pace.\n")
    f.write("// Replace with the real recording's Whisper word timings when it arrives (same shape).\n")
    f.write(f"export const VO_START = {json.dumps(start)} as const;\n")
    f.write(f"export const VO_END = {VO_END};\n")
    f.write(f"export const VO_CHUNKS: {{ from: number; to: number; words: string[] }}[] = {json.dumps(chunks)};\n")
    f.write(f"export const VO_WORDS: Record<string, [string, number][]> = {json.dumps(words)};\n")
