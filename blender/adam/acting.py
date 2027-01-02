"""Adam's pose library and reusable actions.

A pose is a plain dict of numbers, so poses blend smoothly and the same library drives Blender and Remotion
(`export.py` writes it to adam-rig.json). Arms and hands are written for his left side and mirrored for the right.
"""
import math, numpy as np
import rig as R
from expressions import DRAW, EXPRESSIONS, NECK

# direction of the upper arm, direction of the forearm: (out to the side, back, up)
ARMS = {
    "rest": (.235, .03, -.97, .03, -.13, -.99), "soft": (.26, .02, -.96, -.05, -.42, -.90), "hip": (.74, .30, -.60, -.66, -.36, -.66),
    "think": (.10, -.58, -.80, -.42, -.40, .80), "point": (.16, -.80, -.56, .03, -.98, .12), "side": (.80, -.42, -.42, .88, -.38, .22),
    "up": (.62, -.34, .40, .10, -.20, .97), "raised": (.95, -.10, -.36, .03, -.22, .97), "wave": (.78, -.18, -.52, .36, -.26, .90),
    "type": (.13, -.36, -.92, -.18, -.97, -.06), "open": (.48, -.16, -.86, .62, -.72, .22), "cheer": (.62, -.14, .76, .16, -.16, .97),
    "head": (.90, -.22, .46, -.50, -.06, .86), "face": (.16, -.86, -.20, -.30, -.16, .94), "knock": (.24, -.66, -.66, -.10, -.66, .74),
    "hold": (.20, -.30, -.93, -.30, -.90, .22), "fall": (.90, .10, .42, .72, -.10, .68), "push": (.20, -.86, -.36, .02, -.98, .20)}
# curl of the four fingers, spread, thumb out, thumb curl, wrist bend, wrist tilt, wrist turn
HANDS = {
    "rest": (18, 24, 28, 32, 2, 6, 16, 4, 0, -38), "open": (3, 2, 2, 4, 9, 0, -10, -6, 0, 0), "flat": (4, 4, 5, 7, 2, 0, 2, 0, 0, 0),
    "point": (0, 76, 82, 84, 0, 20, 42, 0, 0, 0), "fist": (78, 82, 84, 84, 0, 26, 46, 0, 0, 0), "thumb": (80, 84, 86, 86, 0, -26, -22, 0, 0, 0),
    "type": (26, 24, 24, 28, 5, 4, 10, -14, 0, 78), "palm": (10, 12, 14, 18, 7, -6, 0, -8, 0, -82), "chin": (14, 62, 70, 74, 0, -8, 8, 10, 0, -24),
    "claw": (34, 32, 32, 36, 9, 2, 14, -12, 0, 0), "grip": (52, 56, 60, 62, 2, 18, 30, 0, 0, -10), "press": (0, 70, 78, 80, 0, 16, 38, 6, 0, 70)}

DEFAULT = dict(pos=(0, 0, 0), hips=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), head=(0, 0, 0), gaze=(0, 0), shrug=(0, 0),
               armL="rest", armR="rest", handL="rest", handR="rest", footL=(0, 0, 0, 0, 0), footR=(0, 0, 0, 0, 0), toes=(0, 0), look=1.,
               lift=(0,), sink=(0,), sway=(0,), cross=(7,))             # shoulders raised, head lowered, head moved to his left, eyes turned in
WALK = dict(frames=32, stride=2.30)                     # one full cycle, and how far it carries him in model units


def value(k, v):
    if isinstance(v, str):
        v = (ARMS if k.startswith("arm") else HANDS)[v]
    return np.asarray(v, float)


def ease(a, b, x):
    t = min(max((x - a) / max(b - a, 1e-6), 0), 1)
    return t * t * (3 - 2 * t)


def track(keys, t, k=""):
    """Value at frame t; keys are (frame, value) and the move between two keys is eased."""
    i = max([0] + [j for j, q in enumerate(keys) if q[0] <= t])
    a = value(k, keys[i][1])
    if i + 1 >= len(keys):
        return a
    return a + (value(k, keys[i + 1][1]) - a) * ease(keys[i][0], keys[i + 1][0], t)


def pose(s, face=None):
    """dict -> rig.Pose"""
    d = {k: value(k, s.get(k, v)) for k, v in DEFAULT.items()}
    p = R.Pose()
    p.move = d["pos"]
    for b in ("hips", "spine", "chest"):
        p.rot(b, *d[b])
    for i, side in enumerate("LR"):
        p.arm(side, d["arm" + side][:3], d["arm" + side][3:])
        h = d["hand" + side]
        p.hand(side, curl=tuple(h[:4]), spread=h[4], thumb=tuple(h[5:7]), bend=h[7], tilt=h[8], twist=h[9])
        p.rot("clavicle." + side, y=-d["shrug"][i] * (1 if side == "L" else -1))
        f = d["foot" + side]
        p.foot(side, R.REST["foot." + side] + f[:3], f[3], f[4])
        p.rot("toe." + side, x=-d["toes"][i])
    x, y, z = d["head"]
    p.rot("neck", x * NECK, y * NECK, z * NECK).rot("head", x * (1 - NECK), y * (1 - NECK), z * (1 - NECK))
    for side in "LR":
        p.slide("clavicle." + side, x=-DRAW * d["lift"][0] * (1 if side == "L" else -1), z=d["lift"][0])
    p.slide("head", x=d["sway"][0], z=-d["sink"][0])
    p.gaze(*d["gaze"], d["cross"][0])
    return p.face(**(face or {}))


def feel(mix):
    """Blend of expressions, e.g. {"Shock": .7, "Neutral": .3} -> face values, gaze, head, shoulders, chest, and the small slides."""
    face, gaze, head, shrug, chest = {}, np.zeros(2), np.zeros(3), 0., 0.
    more = dict(lift=0., sink=0., sway=0., cross=0.)
    for n, w in mix.items():
        e = EXPRESSIONS[n]
        for k, v in e["face"].items():
            for q in ((k + "Left", k + "Right") if k in R.PAIRS else (k,)):
                face[q] = face.get(q, 0) + v * w
        gaze, head = gaze + np.multiply(e["gaze"][:2], w), head + np.multiply(e["head"], w)
        shrug, chest = shrug + e["shrug"] * w, chest + e["chest"] * w
        for k in ("lift", "sink", "sway"):
            more[k] += e[k] * w
        more["cross"] += (e["gaze"][2] - 7 if len(e["gaze"]) > 2 else 0) * w
    return face, gaze, head, shrug, chest, more


def moods(keys, t):
    """keys: (frame, expression name); returns the blend at frame t, eased over the 8 frames after each change."""
    i = max([0] + [j for j, q in enumerate(keys) if q[0] <= t])
    k = 1. if i == 0 else ease(0, 8, t - keys[i][0])
    m = {keys[i][1]: k}
    if k < 1:
        m[keys[i - 1][1]] = m.get(keys[i - 1][1], 0) + 1 - k
    return m


def blink(t, at):
    return max([0.] + [max(0., 1 - abs(t - b - 2.5) / 3.2) for b in at]) ** .7


def act(t, moves=None, mood=((0, "Friendly smile"),), blinks=(), breath=0, loop=None, face=None, **still):
    """One frame of an action."""
    s = dict(still)
    for k, v in (moves or {}).items():
        s[k] = track(v, t, k)
    f, gaze, head, shrug, chest, more = feel(moods(mood, t))
    add = lambda k, v: s.__setitem__(k, value(k, s.get(k, DEFAULT[k])) + v)
    add("gaze", gaze)
    add("head", head)
    for k, v in more.items():
        add(k, np.array([v]))
    w = math.sin(2 * math.pi * t / (loop or 90)) if not breath else math.sin(2 * math.pi * t * breath / loop)
    add("shrug", np.array([1, 1]) * (shrug + .7 * w))
    add("chest", (chest - .55 * w, 0, 0))
    b = blink(t, blinks)
    for q in ("Left", "Right"):                         # eyes that are already shut do not blink
        shut = sum(f.get(k + q, 0) for k in ("eyeBlink", "eyeLaugh", "eyeSqueeze"))
        f["eyeBlink" + q] = f.get("eyeBlink" + q, 0) + max(0., 1 - shut) * b
    for k, v in (face(t) if face else {}).items():
        f[k] = f.get(k, 0) + v
    return pose(s, f)


def idle(t, n=240):
    """Breathing, blinking, a slow shift of weight and small looks around; loops."""
    a = 2 * math.pi * t / n
    sway = math.sin(a)
    return act(t, mood=((0, "Friendly smile"),), blinks=(38, 104, 112, 196), breath=3, loop=n,
               pos=(.055 * sway, 0, -.012 - .010 * sway ** 2), hips=(0, 1.6 * sway, 1.5 * sway), spine=(0, -1.3 * sway, 0), chest=(0, -.9 * sway, -1.2 * sway),
               moves=dict(head=[(0, (0, 0, 0)), (56, (0, 0, 0)), (76, (1, 1, 8)), (128, (1, 1, 8)), (150, (0, -1, -5)), (196, (0, -1, -5)), (222, (0, 0, 0))],
                          gaze=[(0, (0, 0)), (54, (0, 0)), (60, (8, 1)), (124, (6, 1)), (130, (-7, 0)), (192, (-5, 0)), (200, (0, 0))],
                          armL=[(0, "rest"), (120, (.25, .02, -.968, .02, -.20, -.98)), (240, "rest")],
                          armR=[(0, (.245, .02, -.97, .02, -.18, -.98)), (120, "rest"), (240, (.245, .02, -.97, .02, -.18, -.98))]))


def walk_state(ph):
    """Walking at phase ph (0..1)."""
    st, s = WALK["stride"] / 4 * 1.0, {}
    for side, o in (("L", 0.), ("R", .5)):
        q = (ph + o) % 1
        if q < .5:                                      # foot on the floor, moving back at walking speed
            u = q / .5
            roll = 30 * ease(.68, 1, u) - 16 * (1 - ease(0, .16, u))
            y = -st + 2 * st * u
            z = .30 * ease(.68, 1, u) * .5
        else:
            u = (q - .5) / .5
            y = st - 2 * st * ease(0, 1, u)
            roll = 30 * (1 - ease(0, .45, u)) - 16 * ease(.55, 1, u)
            z = .15 * (1 - u) + .30 * math.sin(math.pi * u)
        s["foot" + side] = (-.10 if side == "L" else .10, y, z, roll, 0)
        w = math.cos(2 * math.pi * (ph + o))            # the arm swings against the leg
        s["arm" + side] = (.22, .05 + .36 * w * -1, -.95, .02, -.30 - .28 * w, -.92)
        s["hand" + side] = (28, 32, 36, 40, 2, 8, 20, 2, 0, -24)
    c = math.cos(2 * math.pi * ph)
    s["pos"] = (-.035 * math.sin(2 * math.pi * ph), -.02, -.075 + .030 * -math.cos(4 * math.pi * ph))
    s["hips"], s["chest"], s["spine"] = (2, 0, 6 * -c), (1, 0, 7 * c), (2, 0, 0)
    return s


VIS = ("viseme_aa", "viseme_E", "viseme_O", "viseme_PP", "viseme_I", "viseme_DD", "viseme_U", "viseme_kk", "viseme_aa", "viseme_SS")


def chatter(t, n):
    """Speech-like mouth movement that loops; the clips use real word timings instead."""
    x = t / 4 % (n / 4)
    i, k = int(x), x % 1
    k = k * k * (3 - 2 * k)
    m = {}
    for v, w in ((VIS[i % 10], 1 - k), (VIS[(i + 1) % 10 if (i + 1) * 4 < n else 0], k)):
        m[v] = m.get(v, 0) + .72 * w
    return m


shake = lambda t, a, b, f, g: g * math.sin((t - a) * f) * ease(a, a + 4, t) * (1 - ease(b - 6, b, t))
ACTIONS = {
    "Idle": (240, idle),
    "Walk": (WALK["frames"], lambda t: act(t, loop=32, breath=1, **walk_state(t / 32))),
    "Talk": (120, lambda t: act(t, loop=120, breath=2, blinks=(30, 92), face=lambda q: chatter(q, 120), moves=dict(
        armR=[(0, "soft"), (18, "open"), (46, "open"), (64, "soft"), (120, "soft")], handR=[(0, "rest"), (18, "palm"), (46, "palm"), (64, "rest"), (120, "rest")],
        armL=[(0, "soft"), (58, "soft"), (76, "open"), (98, "open"), (116, "soft")], handL=[(0, "rest"), (58, "rest"), (76, "palm"), (98, "palm"), (116, "rest")],
        head=[(0, (0, 0, 0)), (20, (3, 2, 4)), (50, (-1, 0, 2)), (78, (3, -2, -4)), (120, (0, 0, 0))]))),
    "Wave": (72, lambda t: act(t, mood=((0, "Friendly smile"), (10, "Genuine happiness"), (60, "Friendly smile")), blinks=(50,), moves=dict(
        armR=[(0, "rest"), (14, "wave"), (56, "wave"), (72, "rest")], handR=[(0, "rest"), (14, "open"), (56, "open"), (72, "rest")], head=[(0, (0, 0, 0)), (14, (0, -4, 0)), (58, (0, -4, 0)), (72, (0, 0, 0))]),
        ) if not 14 < t < 56 else act(t, mood=((0, "Friendly smile"), (10, "Genuine happiness")), blinks=(50,), head=(0, -4, 0),
        armR=np.array(ARMS["wave"]) + [0, 0, 0, shake(t, 14, 56, .52, .30), 0, 0], handR="open")),
    "Surprised": (60, lambda t: act(t, mood=((0, "Friendly smile"), (6, "Shock")), moves=dict(
        armL=[(4, "rest"), (13, "raised")], armR=[(5, "rest"), (14, "raised")], handL=[(4, "rest"), (13, "open")], handR=[(5, "rest"), (14, "open")],
        pos=[(0, (0, 0, 0)), (5, (0, 0, -.10)), (11, (0, .06, .02)), (18, (0, .04, -.02))]))),
    "Think": (120, lambda t: act(t, mood=((0, "Friendly smile"), (8, "Curiosity"), (64, "Deep concentration"), (100, "Realisation")), blinks=(34, 80), moves=dict(
        armR=[(4, "rest"), (20, "think"), (98, "think"), (108, "up")], handR=[(4, "rest"), (20, "chin"), (98, "chin"), (106, "point")],
        armL=[(4, "rest"), (20, (.30, -.30, -.90, -.82, -.55, .10))], handL=[(4, "rest"), (20, "flat")]))),
    "Point": (60, lambda t: act(t, mood=((0, "Friendly smile"), (8, "Confidence")), moves=dict(
        armL=[(2, "rest"), (14, "side")], handL=[(2, "rest"), (13, "point")], head=[(2, (0, 0, 0)), (12, (0, 3, 22))], gaze=[(0, (0, 0)), (5, (14, 2))], chest=[(2, (0, 0, 0)), (14, (0, 0, 8))]))),
    "Shrug": (60, lambda t: act(t, mood=((0, "Neutral"), (6, "Confusion"), (48, "Neutral")), moves=dict(
        armL=[(3, "rest"), (14, "open"), (44, "open"), (58, "rest")], armR=[(3, "rest"), (14, "open"), (44, "open"), (58, "rest")],
        handL=[(3, "rest"), (14, "palm"), (44, "palm"), (58, "rest")], handR=[(3, "rest"), (14, "palm"), (44, "palm"), (58, "rest")],
        shrug=[(3, (0, 0)), (14, (13, 13)), (44, (11, 11)), (56, (0, 0))]))),
    "ThumbsUp": (60, lambda t: act(t, mood=((0, "Friendly smile"), (8, "Genuine happiness")), blinks=(40,), moves=dict(
        armR=[(2, "rest"), (13, (.20, -.42, -.88, .10, -.80, .58))], handR=[(2, "rest"), (12, "thumb")]))),
    "Laugh": (90, lambda t: act(t, mood=((0, "Friendly smile"), (6, "Genuine happiness"), (16, "Uncontrollable laughter"), (78, "Genuine happiness")), moves=dict(
        armR=[(8, "rest"), (20, (.34, -.26, -.90, -.72, -.66, -.20))], handR=[(8, "rest"), (20, "flat")]), pos=(0, 0, shake(t, 14, 80, 1.1, .03)), spine=(shake(t, 14, 80, 1.1, 1.6) - 2, 0, 0))),
    "Type": (48, lambda t: act(t, loop=48, breath=1, mood=((0, "Deep concentration"),), armL="type", armR="type", head=(4, 0, 0),
        handL=np.array(HANDS["type"]) + [10 * math.sin(t * math.pi / 3 + i * 1.9) if i < 4 else 0 for i in range(10)],
        handR=np.array(HANDS["type"]) + [10 * math.sin(t * math.pi / 4 + i * 2.3 + 1) if i < 4 else 0 for i in range(10)])),
    "Knock": (60, lambda t: act(t, mood=((0, "Curiosity"), (10, "Nervousness")), handR="fist", moves=dict(
        armR=[(0, "rest"), (12, "knock"), (16, "push"), (20, "knock"), (24, "push"), (28, "knock"), (32, "push"), (36, "knock"), (54, "rest")], spine=[(0, (0, 0, 0)), (12, (5, 0, 0)), (40, (5, 0, 0)), (54, (0, 0, 0))]))),
}

# ---------- the 29 expressions as clips of their own: play one at weight w for w x 100% intensity, or fade between two ----------
CLIPS = {n: f"{i + 1:02d}_" + "".join(w[0].upper() + w[1:] for w in n.split()) for i, n in enumerate(EXPRESSIONS)}
TOUR = 30                                               # frames per expression in the tour of all of them
ACTIONS["Blinking"] = (120, lambda t: act(t, loop=120, breath=1, mood=((0, "Neutral"),), blinks=(20, 70, 79)))
ACTIONS["ExpressionTransitions"] = (TOUR * 30, lambda t: act(t, loop=TOUR * 30, breath=10, mood=tuple((i * TOUR, n) for i, n in enumerate([*EXPRESSIONS, "Neutral"]))))
ACTIONS.update({c: (1, lambda t, n=n: act(0, mood=((0, n),))) for n, c in CLIPS.items()})
