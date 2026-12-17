#!/usr/bin/env python3
"""First draft of the user's flat cartoon avatar. Writes avatar.svg (the figure, viewBox 0 0 600 1460)
and avatar.html (full body + head close-up, for a screenshot)."""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = sys.argv[1]

OL = "#241913"
SKIN, SKIN_SH = "#9C6B4A", "#83563A"
BEARD, BEARD_HI = "#1A1411", "#33281F"
HAIR = "#16110E"
CAP, CAP_SH, BRIM, LETTER = "#A9ADB3", "#8E9298", "#9A9EA4", "#3B4048"
GLASS = "#4E535A"
HOOD, HOOD_SH, HOOD_DK, STRING = "#7B5435", "#634229", "#4C3220", "#D8CCB8"
JEANS, JEANS_SH, CUFF, SEAM = "#7096C9", "#5B7FB2", "#93B1DA", "#4F6E9C"
SHOE, SOLE = "#2B2E34", "#E9E7E2"


def p(d, fill="none", stroke=OL, w=4, extra=""):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'


def mirror(d):
    """Mirror an absolute path (M/L/C/Z with x y pairs) around x = 300."""
    out, toks, i = [], d.replace(",", " ").split(), 0
    while i < len(toks):
        t = toks[i]
        if t.isalpha():
            out.append(t); i += 1
        else:
            out.append(f"{600 - float(t):g} {toks[i + 1]}"); i += 2
    return " ".join(out)


def both(d, **k):
    return p(d, **k) + p(mirror(d), **k)


parts = []
a = parts.append
a('<ellipse cx="300" cy="1438" rx="200" ry="14" fill="rgba(0,0,0,0.13)"/>')

# hood bunched behind the neck
a(p("M 200 410 C 196 356 222 322 246 318 L 354 318 C 378 322 404 356 400 410 Z", HOOD_SH))

# shoes (toes turned slightly out)
shoe = "M 196 1462 L 292 1462 C 298 1480 298 1500 290 1512 L 160 1512 C 146 1512 142 1498 152 1488 C 164 1476 180 1470 196 1462 Z"
sole = "M 146 1504 L 296 1504 L 294 1526 L 150 1526 C 142 1524 141 1508 146 1504 Z"
a('<g transform="translate(0,-94)">')
a(both(sole, fill=SOLE, w=3.5))
a(both(shoe, fill=SHOE, w=3.5))
a(both("M 200 1478 L 238 1478 M 206 1490 L 246 1490", stroke="#5A5F67", w=2.5))
a('</g>')

# loose jeans (shortened to 85% so the figure isn't lanky)
a('<g transform="translate(0,842) scale(1,0.85) translate(0,-842)">')
leg = "M 186 842 L 299 842 L 300 962 L 294 1470 L 194 1470 C 188 1300 182 1050 186 842 Z"
a(both(leg, fill=JEANS))
a(p("M 286 960 L 292 1466 L 262 1466 C 270 1300 276 1100 282 960 Z", JEANS_SH, stroke="none"))
a(p("M 412 900 C 414 1100 410 1300 406 1466 L 380 1466 C 388 1300 392 1100 396 900 Z", JEANS_SH, stroke="none"))
a(p("M 300 862 L 300 962", stroke=SEAM, w=3))
a(both("M 214 1130 C 230 1140 250 1140 264 1132 M 222 1172 C 236 1178 250 1178 260 1172", stroke=SEAM, w=2.5))
a(both("M 193 1436 L 295 1436 L 294 1474 L 193 1474 Z", fill=CUFF, w=3.5))
a('</g>')

# hoodie body
a(p("M 190 405 C 230 388 370 388 410 405 C 430 412 440 430 442 460 L 446 820 C 446 840 436 850 420 852 "
    "L 180 852 C 164 850 154 840 154 820 L 158 460 C 160 430 170 412 190 405 Z", HOOD))
a(p("M 404 430 C 424 470 432 600 434 812 L 410 812 C 410 640 404 520 392 440 Z", HOOD_SH, stroke="none", extra='opacity="0.75"'))
a(p("M 156 812 L 444 812 L 446 846 C 440 858 160 858 154 846 Z", HOOD_SH, w=3.5))
a(p("M 222 664 L 378 664 L 398 792 L 202 792 Z", "rgba(76,50,32,0.28)", stroke=HOOD_DK, w=3))
a(p("M 222 664 L 206 760 M 378 664 L 394 760", stroke=HOOD_DK, w=2.5))

# sleeves, cuffs, hands
sleeve = "M 196 404 C 160 408 140 432 134 478 L 122 786 L 184 790 L 188 520 C 188 490 190 462 196 440 Z"
a(both(sleeve, fill=HOOD))
a(p("M 150 470 C 144 560 140 680 136 780 L 160 782 C 162 680 164 560 166 470 Z", HOOD_SH, stroke="none", extra='opacity="0.6"'))
a(both("M 140 590 C 152 598 168 598 182 592 M 138 640 C 150 646 164 646 178 642", stroke=HOOD_DK, w=2.5))
a(both("M 122 786 L 184 790 L 182 822 L 124 820 Z", fill=HOOD_SH, w=3.5))
hand = "M 130 820 C 124 846 126 874 136 890 C 144 900 160 902 168 894 C 176 884 180 866 180 846 L 178 820 Z"
a(both(hand, fill=SKIN, w=3.5))
a(both("M 174 832 C 184 842 184 858 174 864", stroke=OL, w=2.5))
a(both("M 142 862 L 144 892 M 154 864 L 156 898 M 166 862 L 166 892", stroke=SKIN_SH, w=2.2))

# drawstrings
for x0, x1 in ((284, 276), (316, 324)):
    a(p(f"M {x0} 372 C {x0 - (x0 - x1) * 0.3} 420 {x1} 460 {x1} 500", stroke=STRING, w=6))
    a(f'<rect x="{x1 - 4}" y="498" width="8" height="18" rx="3" fill="#BFB29C" stroke="{OL}" stroke-width="2"/>')

# ---- head ----
ear = "M 226 198 C 206 190 200 222 206 238 C 210 250 220 255 230 250 Z"
a(both(ear, fill=SKIN, w=3.5))
a(both("M 214 214 C 210 224 212 234 220 240", stroke=SKIN_SH, w=3))
a(p("M 222 150 C 218 200 220 250 236 292 C 252 330 280 345 300 345 C 320 345 348 330 364 292 "
    "C 380 250 382 200 378 150 Z", SKIN))
# short hair at the temples, under the cap
a(both("M 221 160 L 238 160 C 236 178 234 194 232 206 L 222 212 C 220 196 220 176 221 160 Z", fill=HAIR, w=2))

# beard (full, rounded at the chin) with the moustache, then lips on top
a(p("M 224 204 C 221 248 226 288 240 310 C 255 334 278 346 300 346 C 322 346 345 334 360 310 "
    "C 374 288 379 248 376 204 L 371 206 C 369 236 362 252 350 260 C 338 267 326 266 318 268 "
    "C 310 265 290 265 282 268 C 274 266 262 267 250 260 C 238 252 231 236 229 206 Z", BEARD, w=3.5))
a(p("M 234 250 C 238 280 250 304 268 320 L 262 326 C 244 310 232 284 230 254 Z", BEARD_HI, stroke="none", extra='opacity="0.7"'))
a(p("M 366 250 C 362 280 350 304 332 320 L 338 326 C 356 310 368 284 370 254 Z", BEARD_HI, stroke="none", extra='opacity="0.7"'))
for d in ("M 244 270 l 4 10 M 256 290 l 5 9 M 276 314 l 6 7 M 356 270 l -4 10 M 344 290 l -5 9 M 324 314 l -6 7",
          "M 292 330 l 2 8 M 308 330 l -2 8 M 300 318 l 0 9"):
    a(p(d, stroke="#3E3129", w=2.4))
a(p("M 281 284 C 292 280 308 280 319 284 C 313 296 287 296 281 284 Z", "#5E3A2E", w=2.5))
a(p("M 268 273 C 280 264 320 264 332 273 C 326 283 312 282 300 279 C 288 282 274 283 268 273 Z", BEARD, stroke=BEARD, w=2))

# nose
a(p("M 300 226 C 304 240 308 248 312 252 C 306 256 302 256 300 254 Z", SKIN_SH, stroke="none", extra='opacity="0.7"'))
a(p("M 283 251 C 284 260 293 263 300 261 C 307 263 316 260 317 251", w=3))
a(p("M 290 255 C 292 257 294 258 296 257 M 310 255 C 308 257 306 258 304 257", w=2.2))

# eyes
eye = "M 250 217 C 256 209 272 209 279 217 C 272 222 256 222 250 217 Z"
a(both(eye, fill="#F2ECE4", w=2))
for cx in (265, 335):
    a(f'<circle cx="{cx}" cy="216" r="5.6" fill="#2A1C14"/><circle cx="{cx + 1.8}" cy="214" r="1.6" fill="#FFFFFF"/>')
a(both("M 248 217 C 256 206 273 206 281 215", stroke=OL, w=3.5))
a(both("M 254 224 C 262 227 270 227 277 224", stroke=SKIN_SH, w=2.2))
# eyebrows (thick)
a(both("M 243 200 C 254 190 270 189 285 195 L 284 201 C 270 197 256 198 245 205 Z", fill=HAIR, w=2))

# glasses: thin metal, double bridge, navigator lenses
lens = "M 240 202 L 288 202 C 291 202 292 205 292 208 L 290 224 C 288 236 278 241 266 241 C 252 241 242 234 240 222 Z"
a(both(lens, fill="rgba(225,235,245,0.16)", stroke=GLASS, w=3))
a(p("M 239 201 L 361 201", stroke=GLASS, w=3))
a(p("M 292 211 C 296 207 304 207 308 211", stroke=GLASS, w=2.5))
a(both("M 240 205 L 223 208", stroke=GLASS, w=3))
a(both("M 270 208 C 278 207 284 209 287 213", stroke="#FFFFFF", w=2.5, extra='opacity="0.35"'))

# cap: grey dad cap, low crown, front peak, و on the front
a(p("M 226 190 C 262 186 338 186 374 190 L 374 204 C 338 198 262 198 226 204 Z", SKIN_SH, stroke="none", extra='opacity="0.55"'))
a(p("M 217 178 C 213 118 250 80 300 78 C 350 80 387 118 383 178 C 376 172 368 168 360 166 L 240 166 C 232 168 224 172 217 178 Z", CAP))
a(p("M 350 92 C 374 110 384 136 383 176 C 376 171 368 168 362 166 C 364 134 358 110 342 94 Z", CAP_SH, stroke="none", extra='opacity="0.8"'))
a(both("M 262 86 C 250 110 248 136 252 162", stroke=CAP_SH, w=2.5))
a(f'<ellipse cx="300" cy="80" rx="10" ry="4.5" fill="{CAP_SH}" stroke="{OL}" stroke-width="2"/>')
a(f'<text x="300" y="138" text-anchor="middle" font-family="Naskh" font-weight="700" font-size="62" fill="{LETTER}">و</text>')
a(p("M 230 160 C 262 152 338 152 370 160 C 372 172 350 192 300 194 C 250 192 228 172 230 160 Z", BRIM))
a(p("M 238 176 C 264 186 336 186 362 176 C 348 188 328 194 300 194 C 272 194 252 188 238 176 Z", "#6F737A", stroke="none"))
a(p("M 238 164 C 266 158 334 158 362 164", stroke=CAP_SH, w=2, extra='stroke-dasharray="5 5"'))

figure = "\n".join(parts)
open(os.path.join(HERE, "avatar.svg"), "w").write(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 1460">{figure}</svg>')

html = f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face {{ font-family: Naskh; src: url('file://{FONT}') format('woff2'); font-weight: 700; }}
body {{ margin:0; width:1240px; height:1400px; background:#EEEDE8; display:flex; align-items:center; justify-content:center; gap:60px; font-family:sans-serif; }}
.lab {{ position:absolute; top:24px; left:32px; font-size:22px; letter-spacing:3px; color:#6B6A66; }}
</style></head><body><div class="lab">AVATAR · DRAFT</div>
<svg viewBox="0 0 600 1460" height="1300">{figure}</svg>
<svg viewBox="196 56 208 330" height="900" style="border-radius:24px;background:#E4E2DC">{figure}</svg>
</body></html>"""
open(os.path.join(HERE, "avatar.html"), "w").write(html)
print("ok")
