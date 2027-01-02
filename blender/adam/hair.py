"""Side-part hair: a short tapered cap for the sides and back, and overlapping sections traced from the reference."""
import numpy as np
from lib import *
import head as H

HAIR, HAIR_LIT = hexcol("#0C0E14"), hexcol("#343A4E")
VOX = .010
LO, HI = np.array([-.74, -.66, .02]), np.array([.72, .80, 1.56])

# lower edge of the short hair: angle from the nose (degrees), height
EDGE = np.array([[0, 1.14], [40, 1.14], [51, 1.105], [60, 1.035], [67, .965], [73, .805], [79, .675], [83.5, .455], [87.5, .525], [93, .655],
                 [103, .655], [113, .43], [127, .300], [145, .185], [162, .135], [180, .125]])

# ---------- the overall volume ----------
# outline of the hair in the front view, measured from the reference (x, z), right to left
OUTLINE = np.array([[.567, .981], [.557, 1.053], [.530, 1.129], [.489, 1.189], [.436, 1.231], [.390, 1.248], [.352, 1.258], [.322, 1.325],
                    [.269, 1.390], [.201, 1.433], [.141, 1.447], [.012, 1.454], [-.094, 1.433], [-.200, 1.405], [-.306, 1.351], [-.389, 1.314],
                    [-.449, 1.272], [-.487, 1.227], [-.508, 1.175], [-.555, 1.113], [-.589, 1.053], [-.595, 1.000]])
MID, NP, DF, DB, INSET = np.array([0, .05, .85]), 2.7, .545, .62, .020
_a = np.arctan2(OUTLINE[:, 1] - MID[2], OUTLINE[:, 0])
RHO = curve(_a, np.hypot(OUTLINE[:, 0], OUTLINE[:, 1] - MID[2]) - INSET)


def rho(x, z):
    a = np.arctan2(z, x)
    return RHO(np.where(a < -np.pi / 2, a + 2 * np.pi, a))


def level(p):
    """1 on the volume's surface, less inside."""
    q = p - MID
    return ((np.hypot(q[..., 0], q[..., 2]) / rho(q[..., 0], q[..., 2])) ** NP
            + (np.abs(q[..., 1]) / np.where(q[..., 1] < 0, DF, DB)) ** NP) ** (1 / NP)


def onto(p):
    return MID + (p - MID) / level(p)[..., None]


def normal(p, e=.012):
    g = np.stack([level(p + e * d) - level(p - e * d) for d in np.eye(3)], -1)
    return g / np.linalg.norm(g, axis=-1, keepdims=True)


def seen(px, py):
    """A point read off the gridded reference picture, placed on the front of the volume."""
    x, z = (px - 884) / 1322, 1 + (690 - py) / 1322
    r = min(np.hypot(x, z - MID[2]) / float(rho(x, z - MID[2])), .999)
    return [x, MID[1] - DF * (1 - r ** NP) ** (1 / NP), z]


def edge(points):
    return np.array([seen(*p) if len(p) == 2 else p for p in points], float)


# ---------- the sections ----------
# (name, upper edge, lower edge, fullness, layer). Two numbers = traced in the front view, three = placed by hand behind the outline.
SECTIONS = [
    ("lobe", [(800, 590), (640, 565), (430, 565), (330, 585), (235, 600), (170, 636), (118, 670), (-.580, .12, .985), (-.545, .25, .940)],
     [(800, 630), (700, 628), (630, 630), (560, 650), (480, 690), (375, 735), (300, 762), (230, 770), (160, 757), (-.575, .12, .930), (-.545, .25, .930)], .034, .000),
    ("front", [(1003, 548), (930, 490), (840, 455), (740, 435), (600, 430), (440, 432), (340, 450), (262, 490), (208, 545), (-.560, .08, 1.060), (-.545, .20, 1.000)],
     [(1003, 553), (965, 595), (885, 628), (760, 629), (640, 624), (520, 625), (420, 628), (320, 622), (255, 606), (200, 590), (-.566, .08, 1.030), (-.545, .20, .990)], .040, .010),
    ("crown_side", [(800, 243), (620, 226), (480, 230), (-.335, .20, 1.320), (-.305, .38, 1.210), (-.215, .54, 1.060), (-.100, .64, .920)],
     [(800, 250), (650, 285), (520, 350), (400, 415), (300, 446), (213, 470), (-.530, .20, 1.110), (-.450, .38, 1.020), (-.310, .53, .950), (-.100, .64, .915)], .050, .040),
    ("swoop", [(1130, 568), (1158, 530), (1146, 455), (1092, 360), (1000, 293), (880, 251), (780, 246), (650, 285), (520, 346), (400, 398), (300, 420), (215, 440),
               (-.545, .16, 1.135), (-.510, .31, 1.045), (-.400, .48, .965), (-.300, .57, .900)],
     [(1030, 566), (1004, 550), (962, 512), (890, 466), (760, 435), (600, 434), (440, 446), (340, 476), (262, 520), (222, 562), (180, 618),
      (-.578, .00, .985), (-.578, .16, .945), (-.520, .30, .910), (-.400, .48, .890), (-.300, .57, .890)], .042, .018),
    ("top", [(1225, 570), (1262, 515), (1300, 430), (1266, 320), (1190, 235), (1090, 180), (980, 145), (860, 125), (760, 121), (-.125, .20, 1.410), (-.105, .38, 1.310),
             (-.040, .54, 1.150), (.030, .63, .990), (.050, .66, .905)],
     [(1160, 568), (1152, 468), (1094, 360), (1000, 291), (880, 249), (750, 231), (620, 223), (480, 229), (-.330, .20, 1.315), (-.290, .38, 1.200),
      (-.190, .54, 1.055), (-.050, .64, .940), (.050, .66, .900)], .044, .028),
    ("crest", [(1306, 424), (1287, 320), (1222, 235), (1150, 160), (1040, 106), (.060, .20, 1.430), (.060, .38, 1.330), (.110, .54, 1.160), (.150, .62, 1.000), (.160, .64, .900)],
     [(1298, 436), (1264, 322), (1188, 237), (1090, 182), (980, 147), (860, 127), (760, 122), (-.125, .20, 1.408), (-.105, .38, 1.308), (-.035, .54, 1.148),
      (.060, .63, .985), (.160, .64, .895)], .036, .022),
    ("ridge", [(1342, 420), (.338, .060, 1.262), (.318, .22, 1.265), (.290, .40, 1.185), (.275, .50, 1.070), (.262, .58, .950), (.255, .60, .880)],
     [(1302, 434), (1286, 322), (1221, 237), (1150, 162), (1040, 107), (.060, .20, 1.428), (.060, .38, 1.328), (.110, .54, 1.158), (.170, .62, 1.000), (.255, .60, .875)], .036, .026),
    # the short side of the parting
    ("side_low", [(1266, 566), (1340, 578), (1420, 598), (1490, 638), (1542, 700), (1572, 780), (1584, 870), (1580, 960)],
     [(1262, 574), (1330, 626), (1385, 687), (1422, 750), (1440, 830), (1450, 900), (1456, 970)], .030, .000),
    ("side_mid", [(1302, 462), (1380, 457), (1450, 477), (1520, 522), (1580, 592), (1618, 680), (.562, .06, .900), (.560, .16, .800), (.550, .22, .740)],
     [(1268, 560), (1340, 578), (1420, 598), (1490, 638), (1542, 702), (1574, 784), (1586, 872), (1582, 960)], .036, .010),
    ("side_top", [(1340, 400), (.368, .15, 1.240), (.360, .32, 1.165), (.345, .45, 1.045), (.325, .54, .930), (.315, .56, .870)],
     [(1304, 460), (1380, 455), (1450, 475), (1520, 520), (1580, 590), (1614, 658), (.560, .12, .982), (.505, .32, .910), (.410, .46, .870), (.315, .56, .865)], .036, .018),
]
# deeper cuts that split a section: (section, across 0-1, from, to along, depth)
CUTS = [("swoop", .66, .10, .62, .012), ("swoop", .30, .18, .55, .006), ("top", .62, .08, .55, .010), ("top", .30, .30, .80, .007), ("front", .52, .35, .95, .009),
        ("crown_side", .50, .22, .85, .012), ("crest", .5, .30, .85, .007), ("side_mid", .35, .05, .6, .006), ("side_top", .45, .15, .8, .010),
        ("ridge", .40, .15, .8, .008), ("lobe", .5, .25, .9, .006), ("side_low", .5, .15, .8, .006)]


def section(name, up, low, full, layer, m=76, n=92, seed=0):
    """A ribbon between two traced edges: thin where it tucks under its neighbour, full and rounded where it overlaps the one below."""
    U, L = path(edge(up), m), path(edge(low), m)
    t, s = np.linspace(0, 1, n), np.linspace(0, 1, m)
    P = onto(U[:, None] * (1 - t[None, :, None]) + L[:, None] * t[None, :, None])
    nor = normal(P)
    wide = np.linalg.norm(U - L, axis=1)
    wide = np.array([np.max(wide[max(i - 7, 0):i + 8] * (1 - np.abs(np.arange(max(i - 7, 0), min(i + 8, m)) - i) / 12)) for i in range(m)])      # no sudden pinches
    wide *= smooth(-.02, .14, 1 - s)
    full, layer = full * .62, layer * .55
    tall = np.minimum(full, .36 * wide)
    tall = tall * (.55 + .45 * smooth(0, .12, s))
    across = curve([0, .10, .35, .68, .88, .96, 1], [-.30, .18, .70, 1.0, .84, .42, -.55])(t)
    lie = layer * smooth(0, .12, s) * smooth(1.0, .80, s)
    cut, shade = np.zeros((m, n)), np.zeros((m, n))
    rng = np.random.default_rng(seed)
    lines = [(a + .2 * rng.uniform(-.1, .1), *sorted(rng.uniform(0, 1, 2)), rng.uniform(.0016, .0042), rng.uniform(.009, .018)) for a in np.linspace(.08, .92, 15)]
    lines = [(a, max(x - .2, 0), min(y + .2, 1), d, w) for a, x, y, d, w in lines] + [(a, x, y, d, .030) for k, a, x, y, d in CUTS if k == name]
    for a, x, y, d, w in lines:
        along = np.sin(np.pi * np.clip((s - x) / (y - x), 0, 1)) ** .6 * (1 - .9 * smooth(-.15, .25, P[:, n // 2, 1]) * (w < .03))     # fine strands fade out over the crown, where they would only ridge the outline
        g = np.exp(-((t[None] - a - .05 * np.sin(3 * s + a * 9)[:, None]) / w) ** 2) * along[:, None]
        cut += d * g
        shade += g * min(d / .010, 1)
    h = tall[:, None] * across[None] + lie[:, None] - cut * np.minimum(tall / full, 1)[:, None] ** 2
    v = P + nor * h[..., None]
    tuck = -nor * .075
    tuck[..., 2] = np.maximum(tuck[..., 2], .004)            # edges fold straight back, never down over the forehead
    deep = P + tuck
    grid = np.concatenate([deep[:, :1], v, deep[:, -1:]], 1)
    grid = np.concatenate([grid[:1] + tuck[:1, :1], grid, grid[-1:] + tuck[-1:, -1:]])        # closed at the root and the tip
    lit = np.interp(t, [0, .06, .24, .52, .80, 1], [.12, .62, 1, .58, .20, .05])[None] * (1 - .55 * np.minimum(shade, 1))
    lit = np.concatenate([0 * lit[:, :1], lit, 0 * lit[:, :1]], 1) * (.35 + .65 * smooth(.0, .16, s))[:, None]
    lit = np.concatenate([0 * lit[:1], lit, 0 * lit[-1:]])
    w, m = n + 2, m + 2
    f = [(i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j) for i in range(m - 1) for j in range(w - 1)]
    a, b_, c_ = (grid[m // 2, n // 2], grid[m // 2, n // 2 + 1], grid[m // 2 + 1, n // 2])
    if np.cross(b_ - a, c_ - a) @ nor[m // 2 - 1, n // 2] < 0:
        f = [q[::-1] for q in f]
    return grid.reshape(-1, 3), f, lit.ravel(), np.repeat(np.r_[0, s, 1], w)


def probe(F, p):
    """Distance field and its slope at any points."""
    def at(q):
        u = np.clip((q - LO) / VOX, 0, np.array(F.shape) - 1.001)
        i, t = u.astype(int), u % 1
        out = 0
        for c in np.ndindex(2, 2, 2):
            out = out + F[i[:, 0] + c[0], i[:, 1] + c[1], i[:, 2] + c[2]] * np.prod(np.where(c, t, 1 - t), 1)
        return out
    g = np.stack([at(p + VOX * e) - at(p - VOX * e) for e in np.eye(3)], 1)
    return at(p), g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)


def build():
    G = grid_points(LO, HI, VOX)
    th, t = np.meshgrid(np.linspace(0, 2 * np.pi, 97)[:-1], np.linspace(.004, H.LEN - .004, 70), indexing="ij")
    V = H.skull(np.where(th > np.pi, th - 2 * np.pi, th), t)
    n, m = V.shape[:2]
    f = [(i * m + j, ((i + 1) % n) * m + j, ((i + 1) % n) * m + j + 1, i * m + j + 1) for i in range(n) for j in range(m - 1)]
    V = np.vstack([V.reshape(-1, 3), V[:, 0].mean(0), V[:, -1].mean(0)])
    tri = [(q[0], q[1], q[2]) for q in f] + [(q[0], q[2], q[3]) for q in f]
    tri += [(n * m, ((i + 1) % n) * m, i * m) for i in range(n)] + [(n * m + 1, i * m + m - 1, ((i + 1) % n) * m + m - 1) for i in range(n)]
    skull = mesh_field(V, tri, LO, HI, VOX, 24)

    x, y, z = (G[..., i].astype(float) for i in range(3))
    zc = np.clip(z, .02, 1.28)
    w, fr, bk = H.W_of_z(zc), H.F_of_z(zc), H.Bt(H.T_of_z(zc))
    s, c = x / w, np.where(y < 0, -y / fr, -y / bk)
    rad = np.hypot(s, c) + 1e-6
    # same angle as the face map, so the hairline lands where it was drawn
    ang = np.where(y < 0, np.arcsin(np.clip(np.abs(s) / np.maximum(rad, 1e-6) * 1.0, 0, 1)), np.pi - np.arcsin(np.clip(np.abs(s) / rad, 0, 1)))
    deg = np.degrees(ang)
    line = np.interp(deg, EDGE[:, 0], EDGE[:, 1])
    slope = np.gradient(line, VOX, axis=1) ** 2 + np.gradient(line, VOX, axis=0) ** 2
    edge = (line - z) / np.sqrt(1 + np.minimum(slope, 60))
    thick = curve([.40, .50, .54, .60, .675, .765, .86, .95, 1.05, 1.14], [.020, .014, .022, .050, .084, .106, .124, .148, .148, .060])(z)
    thick = thick * (1 - .25 * smooth(100, 140, deg))
    cap = smax(skull - thick, edge, .060)
    cap = smax(cap, -(skull + .03), .01)
    # the mass under the sections, kept behind their edges
    low = np.interp(G[..., 0], [-.57, -.39, -.30, -.19, 0, .09, .28, .33, .39, .50], [.99, .98, 1.02, 1.06, 1.06, 1.12, 1.12, 1.07, 1.00, .95]) + .045
    low = np.where(y < .0, low, low + (.95 - low) * smooth(0, .25, y))
    core = (level(G.astype(float)) - 1) * .5 + .030
    back = smooth(.00, .13, y)                          # behind the ears the mass slopes in under the sections instead of stopping like a ledge
    core = smax(core, low - z, .03) * (1 - back) + (core - .014 + .27 * smooth(.95, .80, z) * np.maximum(.90 - z, 0) + 2 * np.maximum(.58 - z, 0)) * back
    mass = smin(cap, core, .03)
    v, q = polygonise(mass, LO, VOX, 3)
    V, F, K = [v], [tuple(i) for i in q], [np.full(len(v), .16)]
    o = len(v)
    for i, (name, up, lw, full, layer) in enumerate(SECTIONS):
        a, f, lit, s = section(name, up, lw, full, layer, seed=i + 3)
        if name in ("side_low", "side_mid"):            # these run down the side of the head and melt into the short hair
            k = smooth(.18, .80, s)
            for _ in range(4):
                d, g = probe(mass, a)
                want = d * (1 - k) + np.minimum(d, .012 - .045 * smooth(.72, 1, s)) * k
                a = a - g * (d - want)[:, None]
            lit = lit * (1 - .8 * k) + .16 * .8 * k
        V.append(a)
        K.append(lit)
        F += [tuple(k + o for k in g) for g in f]
        o += len(a)
    V, K = np.vstack(V), np.concatenate(K)[:, None]
    z = V[:, 2].copy()                                 # taller and a touch fuller on his right, as measured on the neutral portrait
    V[:, 2] += np.interp(z, [.80, 1.0, 1.1, 1.25, 1.454], [0, .030, .034, .045, .052])
    V[:, 0] *= 1 + .03 * (V[:, 0] < 0) * smooth(.9, 1.05, z)
    return [Part("hair", V, F, "hair", HAIR * (1 - K) + HAIR_LIT * K, {"head": np.ones(len(V))})]
