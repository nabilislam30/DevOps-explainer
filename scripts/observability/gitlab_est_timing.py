"""Estimated word timings for the Observability pilot (GitLab, Jan 2017), at the pace of the China voice-over (about 2.8 words a
second with silences cut). Writes src/episodes/observability/gitlab/vo.ts in the same shape the voice-over pass produces
(VO_START, VO_END, VO_CHUNKS, VO_WORDS), so the real recording can replace it without touching the episode."""
import json, re

FPS = 30
SECTIONS = [
    ("hook", "In January 2017, GitLab lost hours of user data because its backups had been failing, and nobody knew."),
    ("replica", "Around 11:30 pm UTC on January 31st, an engineer was repairing a broken database replica. They meant to wipe the copy on the secondary server, but the command ran on the primary, and about 300 gigabytes were gone before they could stop it."),
    ("bucket", "So the team reached for the latest backup in S3. It was empty."),
    ("why", "The backup job had been using an older version of pg_dump than the database it was meant to save, so every run failed. Each failure sent a warning email. The mail server rejected them all."),
    ("restore", "GitLab's best copy was a snapshot an engineer had taken 6 hours earlier, and the site stayed down for about 18 hours while it was restored. Changes to roughly 5,000 projects were lost for good."),
    ("fix", "The fix is a dead man's switch. You don't wait for an error you might never hear. Your backup job checks in after every run, and if that check-in doesn't arrive on time, someone gets paged. You'll know before you need it."),
    ("quote", "Prometheus puts it plainly: the key metric of a batch job is the last time it succeeded."),
]
SPOKEN = {"2017,": 18, "11:30": 16, "pm": 9, "UTC": 15, "31st,": 14, "300": 16, "S3.": 11, "pg_dump": 17, "6": 8, "18": 11, "5,000": 18}

def dur(w):
    if w in SPOKEN:
        return SPOKEN[w]
    n = len(re.sub(r"[^A-Za-z0-9]", "", w))
    return max(6, min(19, round(4 + 1.05 * n)))


t = 24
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
    glue = {('dead', "man's"), ("man's", 'switch.'), ('pg_dump', 'than'), ('11:30', 'pm'), ('pm', 'utc'), ('6', 'hours'), ('18', 'hours'), ('5000', 'projects'), ('batch', 'job'), ('january', '31st'), ('300', 'gigabytes'), ('bmw', 'm4'), ('first', 'car'), ('flight', 'mode'), ('2nd', 'grey'), ('april', '2016'), ('its', 'copy'), ('grey', 'ticks'), ('signal', 'protocol'), ('grey', 'tick'), ('thrown', 'away'), ('tick', 'number'), ('number', '2'), ('30', 'days'), ('end', 'to'), ('to', 'end'), ('the', 'message'), ('a', 'word'), ('read', 'a'), ('a', 'receipt'), ('a', 'queue')}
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
with open("src/episodes/observability/gitlab/vo.ts", "w") as f:
    f.write("// ESTIMATED timings (no voice-over yet): scripts/observability/gitlab_est_timing.py, at the China voice-over's pace.\n")
    f.write("// Replace with the real recording's Whisper word timings when it arrives (same shape).\n")
    f.write(f"export const VO_START = {json.dumps(start)} as const;\n")
    f.write(f"export const VO_END = {VO_END};\n")
    f.write(f"export const VO_CHUNKS: {{ from: number; to: number; words: string[] }}[] = {json.dumps(chunks)};\n")
    f.write(f"export const VO_WORDS: Record<string, [string, number][]> = {json.dumps(words)};\n")
