"""Lays the rendered portraits out as the five reference sheets, 3072 x 2048, and the three-way comparisons. Plain Python with numpy, no Blender.

python3 sheets.py sheets  <folder with e01.png..e29.png at 800x860> <output folder>
python3 sheets.py compare <targets r01.png..> <previous e01.png..> <corrected e01.png..> <output folder>
"""
import os, struct, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

FF = os.environ.get("FFMPEG", "ffmpeg")
NAMES = ["Neutral", "Friendly smile", "Genuine happiness", "Excitement", "Curiosity", "Confusion", "Deep concentration", "Suspicion", "Disbelief",
         "Mild annoyance", "Frustration", "Embarrassment", "Nervousness", "Concern", "Shock", "Panic", "Fear", "Exhaustion", "Disappointment", "Sadness",
         "Relief", "Confidence", "Smug satisfaction", "Realisation", "Deadpan", "Sarcastic expression", "Raised eyebrow", "Awkward smile",
         "Uncontrollable laughter"]
BG, INK = "0xFDF4E7", "0x1B2450"
K = 2                                                   # twice the size of the reference sheets
X3, X2, ROWS, CUT, MID = (65, 568, 1072), (272, 862), (5, 512), 422, 201
LABEL, SIZE = 456, 38                                   # middle of the label below the top of the portrait, and its size


def face(want, src="/System/Library/Fonts/Avenir Next.ttc"):
    """One weight of a Mac font collection as its own temporary font file."""
    d = open(src, "rb").read()
    for i in range(struct.unpack(">I", d[8:12])[0]):
        o = struct.unpack(">I", d[12 + 4 * i:16 + 4 * i])[0]
        n = struct.unpack(">H", d[o + 4:o + 6])[0]
        tab = [struct.unpack(">4sIII", d[o + 12 + 16 * j:o + 28 + 16 * j]) for j in range(n)]
        t = next(x for x in tab if x[0] == b"name")
        nm = d[t[2]:t[2] + t[3]]
        cnt, so = struct.unpack(">HH", nm[2:6])
        full = set()
        for j in range(cnt):
            p, e, l, idn, ln, of = struct.unpack(">6H", nm[6 + 12 * j:18 + 12 * j])
            if idn == 4:
                full.add(nm[so + of:so + of + ln].decode("utf-16-be" if p != 1 else "latin-1", "ignore"))
        if want in full:
            head, body, at = d[o:o + 12], b"", 12 + 16 * n
            for tag, cs, off, ln in tab:
                head += struct.pack(">4sIII", tag, cs, at + len(body), ln)
                body += d[off:off + ln] + b"\0" * (-ln % 4)
            f = os.path.join(tempfile.gettempdir(), want.replace(" ", "") + ".ttf")
            open(f, "wb").write(head + body)
            return f
    raise SystemExit(f"{want} is not in {src}")


def run(inputs, graph, out):
    os.makedirs(os.path.dirname(out), exist_ok=True)
    a = [FF, "-v", "error", "-y"]
    for i in inputs:
        a += ["-i", i]
    subprocess.run(a + ["-filter_complex", graph, "-map", "[o]", "-frames:v", "1", "-update", "1", out], check=True)
    return out


def text(s, font, size, x, y, ink=INK):
    return f"drawtext=fontfile='{font}':text='{s}':fontsize={size}:fontcolor={ink}:x={x}-text_w/2:y={y}:y_align=baseline"


def sheets(src, out):
    font = face("Avenir Next Bold")

    def one(k):
        ids = range(k * 6, min(k * 6 + 6, 29))
        g, last = f"color={BG}:s={1536 * K}x{1024 * K}:r=1[b0];", "b0"
        labels = []
        for j, i in enumerate(ids):
            r, q = divmod(j, 3)
            x = (X2 if k == 4 and r == 1 else X3)[q]
            g += f"[{j}]crop={400 * K}:{CUT * K}:0:0[p{j}];[{last}][p{j}]overlay={x * K}:{ROWS[r] * K}:format=gbrp[b{j + 1}];"
            last = f"b{j + 1}"
            labels.append(text(f"{i + 1:02d} {NAMES[i]}", font, SIZE * K, (x + MID) * K, (ROWS[r] + LABEL + 14) * K))
        g += f"[{last}]" + ",".join(labels) + ",format=rgb24[o]"
        return run([f"{src}/e{i + 1:02d}.png" for i in ids], g, f"{out}/Adam-Expressions-{k + 1}of5_{ids[0] + 1:02d}-{ids[-1] + 1:02d}.png")
    with ThreadPoolExecutor(3) as p:
        print(*p.map(one, range(5)), sep="\n")


def compare(ref, old, new, out):
    font = face("Avenir Next Bold")

    def one(i):
        g = "".join(f"[{j}]scale=800:860:flags=lanczos,crop=800:844:0:0,pad=840:960:20:20:{BG}[p{j}];" for j in range(3))
        g += "[p0][p1][p2]hstack=3," + ",".join(text(s, font, 44, 420 + 840 * j, 925) for j, s in enumerate(("Target", "Previous", "Corrected"))) + ",format=rgb24[o]"
        return run([f"{ref}/r{i:02d}.png", f"{old}/e{i:02d}.png", f"{new}/e{i:02d}.png"], g, f"{out}/{i:02d}_{NAMES[i - 1].title().replace(' ', '')}.png")
    with ThreadPoolExecutor(4) as p:
        print(len(list(p.map(one, range(1, 30)))), "comparisons")


if __name__ == "__main__":
    {"sheets": sheets, "compare": compare}[sys.argv[1]](*sys.argv[2:])
