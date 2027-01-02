"""Hands, navy overshirt, white tee, charcoal chinos, white trainers, and the weights that make them bend."""
import numpy as np
from lib import *
from head import SKIN, SKIN_DARK

NAVY, NAVY_IN, STITCH = hexcol("#1A2748"), hexcol("#1E2C50"), hexcol("#465786")
WHITE, RIB = hexcol("#E8E5E4"), hexcol("#E4E1E0")
CHARCOAL, CHAR_ST = hexcol("#303236"), hexcol("#4A4C52")
SHOE, SOLE, PANEL = hexcol("#EFEDE9"), hexcol("#E6E3DD"), hexcol("#DAD7D1")

# ---------- skeleton (left side; the right is mirrored) ----------
SH, EL, WR = np.array([.696, .050, -.532]), np.array([.815, .075, -1.220]), np.array([.845, .020, -1.895])
HIP, KNEE, ANK, TOE = np.array([.270, .045, -2.120]), np.array([.285, .020, -3.100]), np.array([.290, .075, -4.090]), np.array([.330, -.330, -4.330])
_d = (WR - EL) / np.linalg.norm(WR - EL)
HAND_L = _d
HAND_W = np.array([0, -1., 0]) - np.dot([0, -1., 0], _d) * _d
HAND_W /= np.linalg.norm(HAND_W)
HAND_N = np.cross(HAND_L, HAND_W)
HAND_N *= np.sign(-HAND_N[0])                      # the palm faces the body
hand_pt = lambda w, l, p: WR + HAND_W * w + HAND_L * l + HAND_N * p
FINGERS = {  # base (across, along), direction across, lengths of the three bones, radius
    "index": ((.128, .335), .16, (.125, .085, .070), .0425), "middle": ((.044, .350), .035, (.140, .095, .072), .0435),
    "ring": ((-.042, .340), -.085, (.128, .088, .070), .0415), "pinky": ((-.122, .310), -.22, (.100, .066, .060), .0365)}


def finger_joints(name):
    if name == "thumb":
        return [hand_pt(*q) for q in ((.070, .070, .020), (.165, .180, .040), (.238, .275, .045), (.290, .358, .040))]
    (w, l), slant, seg, _ = FINGERS[name]
    d = np.array([slant, 1.]) / np.hypot(slant, 1)
    p, out = np.array([w, l]), []
    for s in (0,) + seg:
        p = p + d * s
        out.append(hand_pt(p[0], p[1], 0))
    return out


BONES = {  # name: (head, tail, parent)
    "root": ((0, 0, -FLOOR), (0, 0, -FLOOR + .5), None), "hips": ((0, .05, -2.08), (0, .05, -1.72), "root"),
    "spine": ((0, .05, -1.72), (0, .05, -1.18), "hips"), "chest": ((0, .05, -1.18), (0, .05, -.36), "spine"),
    "neck": ((0, .06, -.30), (0, .05, .10), "chest"), "head": ((0, .05, .10), (0, .05, 1.25), "neck")}
for _s, _n in ((1, ".L"), (-1, ".R")):
    m = np.array([_s, 1, 1])
    toe2 = TOE + [.018, -.17, .0]
    for k, a, b, par in (("clavicle", [.07, .03, -.33], SH, "chest"), ("upper_arm", SH, EL, "clavicle"), ("forearm", EL, WR, "upper_arm"),
                         ("hand", WR, hand_pt(0, .33, 0), "forearm"), ("thigh", HIP, KNEE, "hips"), ("shin", KNEE, ANK, "thigh"),
                         ("foot", ANK, TOE, "shin"), ("toe", TOE, toe2, "foot")):
        BONES[k + _n] = (np.array(a) * m, np.array(b) * m, par if par in BONES else par + _n)
    for fn in ("thumb", "index", "middle", "ring", "pinky"):
        j = finger_joints(fn)
        for i in range(3):
            BONES[f"{fn}{i + 1}{_n}"] = (j[i] * m, j[i + 1] * m, "hand" + _n if i == 0 else f"{fn}{i}{_n}")
    from head import EYE
    BONES["eye" + _n] = (EYE * m, EYE * m + [0, -.3, 0], "head")


def along(P, a, b):
    d = np.asarray(b) - a
    return (P - a) @ d / (d @ d)


def torso_weights(P, arm=.0, neckline=False):
    """Raised shoulders lift the shirt behind the collar; the collar itself and the front of the neckline stay put."""
    x, y, z = P.T
    b = 0 * y if neckline else smooth(-.20, -.02, y)
    up, mid = smooth(-1.34, -1.00, z), smooth(-1.92, -1.55, z)
    w = {"hips": 1 - mid, "spine": mid * (1 - up), "chest": up}
    for s, n in ((1, ".L"), (-1, ".R")):
        k = .82 * smooth(.36 - .28 * b, .62 - .20 * b, x * s) * smooth(-.85, -.35, z)
        a = arm * smooth(.44, .62, x * s) * smooth(-.95, -.55, z) * smooth(-.18, -.40, z)
        w["clavicle" + n], w["upper_arm" + n] = k * (1 - a), a
        w["chest"] = w["chest"] - k * (1 - a) * up - a * up
        w["spine"] = w["spine"] - (k * (1 - a) + a) * mid * (1 - up)
    t = sum(np.maximum(v, 0) for v in w.values())
    return {k: np.maximum(v, 0) / t for k, v in w.items()}


def arm_weights(P):
    q = along(P, EL, WR)
    k = smooth(-.24, .05, q)                      # the cuff turns with the forearm, the bend sits just above it
    c = .45 * smooth(.10, -.16, along(P, SH, EL))
    return {"clavicle.L": c, "upper_arm.L": (1 - k) * (1 - c), "forearm.L": k * (1 - c)}


# ---------- torso ----------
TOR = np.array([[-.140, .250, .235, .225], [-.200, .362, .262, .265], [-.262, .487, .288, .298], [-.320, .608, .312, .325], [-.368, .688, .330, .340],
                [-.470, .718, .340, .342], [-.600, .690, .348, .342], [-.760, .600, .350, .335], [-1.05, .520, .328, .300], [-1.40, .508, .322, .312], [-1.75, .528, .328, .335], [-2.08, .540, .330, .345]])
_ts = np.r_[0, np.cumsum(np.hypot(np.diff(TOR[:, 0]), np.diff(TOR[:, 1])))]
TLEN = _ts[-1]
tz, ta, tf, tb = (curve(_ts, TOR[:, i]) for i in range(4))
_q = np.linspace(0, TLEN, 3000)
t_of_z = lambda z: np.interp(-np.asarray(z, float), -tz(_q), _q)
CY, NT = .05, 2.35


def _tor(th, t):
    s, c = np.sin(th), np.cos(th)
    n = np.where(c > 0, NT, 2.2)
    d = np.where(c > 0, -tf(t), tb(t)) * np.maximum(1 - np.minimum(np.abs(s), 1) ** n, 0) ** (1 / n)
    z = tz(t)
    return np.stack([ta(t) * s, CY + d, z - (.095 * c + .040 * c * c) * smooth(-.62, -.13, z)], -1)


def torso(th, t, off=0.):
    e = 2e-3
    du, dv = _tor(th + e, t) - _tor(th - e, t), _tor(th, np.minimum(t + e, TLEN)) - _tor(th, np.maximum(t - e, 0))
    n = np.cross(dv, du)
    n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12
    out = np.stack([np.sin(th), -np.cos(th), 0 * th + .2], -1)
    n *= np.sign((n * out).sum(-1, keepdims=True) + 1e-9)
    return _tor(th, t) + n * np.asarray(off)[..., None]


def fold(u, v, a, b, width, height):
    """A soft ridge in the cloth from a to b (in flat cloth coordinates)."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    k = np.clip(((u - a[0]) * d[0] + (v - a[1]) * d[1]) / (d @ d), 0, 1)
    r = np.hypot(u - a[0] - k * d[0], v - a[1] - k * d[1])
    return height * np.exp(-(r / width) ** 2) * (1 - .55 * np.abs(2 * k - 1) ** 2)


def x_to_th(x, t):
    return np.arcsin(np.clip(x / ta(t), -.999, .999))


def stitches(points, normals, length=.019, gap=.009, r=.0023, lift=.0015):
    """A line of small thread dashes lying on the cloth."""
    p, n = np.asarray(points, float), np.asarray(normals, float)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    V, F, c = [], [], 0
    at = lambda q, a: np.array([np.interp(q, s, a[:, k]) for k in range(3)])
    for st in np.arange(gap, s[-1] - length, length + gap):
        a, b = at(st, p), at(st + length, p)
        nn = at(st, n)
        nn /= np.linalg.norm(nn)
        d = (b - a) / np.linalg.norm(b - a)
        w = np.cross(d, nn) * r
        h = nn * r * .9
        a, b = a + nn * lift, b + nn * lift
        m = d * r
        V += [a + m - w, a + m + w, b - m + w, b - m - w, a + m * 2 + h, b - m * 2 + h]
        F += [(c, c + 1, c + 4), (c + 1, c + 2, c + 5, c + 4), (c + 2, c + 3, c + 5), (c + 3, c, c + 4, c + 5)]
        c += 6
    return np.array(V), F


def ribbon(points, normals, width=.0038, lift=.0022):
    """A thin dark line where two panels of cloth are sewn together."""
    p, n = np.asarray(points, float), np.asarray(normals, float)
    d = np.gradient(p, axis=0)
    w = np.cross(d / np.linalg.norm(d, axis=1, keepdims=True), n) * width
    v, f = loft([p - w + n * lift, p + w + n * lift], closed=False)
    return v, [q[::-1] for q in f]


def merge(name, items, mat, col, wfun):
    V, F, o = [], [], 0
    for v, f in items:
        V.append(v)
        F += [tuple(i + o for i in q) for q in f]
        o += len(v)
    V = np.vstack(V)
    return Part(name, V, F, mat, col, wfun(V))


def tee():
    n, m = 120, 90
    th = np.linspace(-np.pi, np.pi, n, endpoint=False)
    t = np.linspace(0, t_of_z(-1.985), m)
    T, TH = np.meshgrid(t, th, indexing="ij")
    z = tz(T)
    u = TH * .5
    off = sum(fold(u, z, *a) for a in [
        ((.05, -1.42), (.26, -1.30), .030, .016), ((-.24, -1.36), (.02, -1.52), .030, .016), ((-.02, -1.62), (.24, -1.52), .030, .014),
        ((-.24, -1.72), (.03, -1.66), .028, .014), ((.10, -.62), (.30, -.46), .035, .010), ((-.10, -.62), (-.30, -.46), .035, .010),
        ((.02, -1.18), (.22, -1.06), .030, .009), ((-.22, -1.10), (-.04, -1.22), .030, .010), ((.0, -1.82), (.2, -1.86), .03, .012)])
    v, f = loft(torso(TH, T, off))
    parts = [Part("tee", v, f, "tee", WHITE, torso_weights(v, neckline=True))]
    # ribbed crew neckline, a band that follows the chest
    k = 480
    th = np.linspace(-np.pi, np.pi, k, endpoint=False)
    deep = .075 + .080 * np.maximum(np.cos(th), 0) ** 2
    rib = .0016 * np.cos(np.arange(k) * np.pi / 2)
    rings = [torso(th, q * deep, h + (rib if h > .012 else 0)) for q, h in
             ((.04, -.006), (0, .004), (.0, .011), (.05, .0165), (.15, .018), (.4, .018), (.7, .017), (.90, .0155), (.97, .010), (1., -.004))]
    v, f = loft(rings)
    parts.append(Part("tee_rib", v, f, "tee", RIB, torso_weights(v, neckline=True)))
    return parts


# ---------- overshirt ----------
OFF = .050
EDGE_X = curve([-2.2, -1.6, -1.2, -.85, -.53, -.36, -.22, -.15, -.125], [.270, .235, .190, .140, .112, .135, .195, .240, .260])
SHIRT_T0, SHIRT_Z1 = t_of_z(-.150), -2.075


def shirt_off(th, z):
    """Height of the overshirt above the tee: folds, seams and the way the fronts hang open."""
    a = np.abs(((th + np.pi) % (2 * np.pi)) - np.pi)            # 0 at the front, pi at the back
    s = np.sign(np.sin(th))
    u = a * .55
    o = OFF + .018 * smooth(-1.45, -2.05, z)
    for q in [((.42, -.62), (.66, -1.02), .038, .017), ((.50, -.70), (.92, -1.16), .034, .014), ((.70, -1.32), (1.05, -1.20), .060, .010),
              ((.60, -1.56), (1.00, -1.44), .060, .010), ((.36, -1.18), (.50, -1.80), .045, .012),
              ((1.25, -.62), (.98, -.98), .042, .016), ((1.45, -.72), (1.10, -1.22), .040, .012), ((1.05, -1.44), (1.50, -1.54), .055, .009),
              ((1.30, -1.20), (1.68, -1.28), .055, .009), ((1.36, -1.45), (1.42, -2.0), .060, .012), ((.80, -1.75), (.84, -2.1), .05, .012),
              ((.32, -.34), (.50, -.52), .035, .009)]:
        k = 1.0 if q[0][0] + q[1][0] > 1.5 else np.where(s > 0, 1, .8)
        o = o + k * fold(u, z + np.where(s > 0, 0, .05), *q)
    edge = np.arcsin(np.clip(EDGE_X(z) / ta(t_of_z(z)), 0, .999))
    near = np.exp(-((a - edge) / .10) ** 2)
    o = o + .014 * near * smooth(-.4, -.9, z) * smooth(-2.06, -1.6, z)
    o = o + .006 * smooth(-.455, -.435, z) * smooth(1.55, 1.75, a)     # the back yoke sits over the back panel
    o = o + .005 * smooth(.155, .135, a - edge)                         # button band, a doubled strip
    return o


def shirt_pt(th, z, lift=0.):
    th, z = np.broadcast_arrays(np.asarray(th, float), np.asarray(z, float))
    return torso(th, t_of_z(z), shirt_off(th, z) + lift)


def shirt_normal(p):
    n = p - np.stack([p[:, 0] * .25, 0 * p[:, 1] + CY, p[:, 2]], 1)
    return n / np.linalg.norm(n, axis=1, keepdims=True)


def overshirt():
    m, n = 130, 210
    s = np.linspace(0, 1, n)
    ts = np.linspace(SHIRT_T0, t_of_z(SHIRT_Z1), m)
    rows_o, rows_i = [], []
    for i, t in enumerate(ts):
        z = float(tz(t))
        e = float(np.arcsin(np.clip(EDGE_X(z) / ta(t), 0, .999)))
        th = e + (2 * np.pi - 2 * e) * s
        zz = z + .050 * smooth(-1.3, -2.05, z) * np.abs(np.sin(th)) ** 3          # hem rises a little at the sides
        o = shirt_off(th, zz)
        k = min(i, m - 1 - i)
        rim = np.minimum(np.minimum(np.arange(n), np.arange(n)[::-1]), k) / 3.
        thick = .026 * np.sqrt(np.clip(.35 + rim, 0, 1))
        tt = t_of_z(zz)
        mid = o - .013
        rows_o.append(torso(th, tt, mid + thick / 2))
        rows_i.append(torso(th, tt, mid - thick / 2))
    v, f = sheet(rows_o, rows_i)
    f = [q[::-1] for q in f]
    col = np.vstack([np.tile(NAVY, (m * n, 1)), np.tile(NAVY_IN, (m * n, 1))])
    P = [Part("overshirt", v, f, "overshirt", col, torso_weights(v, .10))]

    sew, lines, seams, cord = [], [], [], []
    zz = np.linspace(-.42, -2.03, 160)
    for sg in (1, -1):
        e = np.arcsin(EDGE_X(zz) / ta(t_of_z(zz)))
        for d in (.014, .125):
            lines.append((sg * (e + d), zz))
    hem = np.linspace(.60, 2 * np.pi - .60, 260)
    lines.append((hem, -2.035 + .050 * np.abs(np.sin(hem)) ** 3))
    yoke = np.linspace(1.72, 2 * np.pi - 1.72, 160)
    lines += [(yoke, 0 * yoke - .428), (yoke, 0 * yoke - .408)]
    for sg in (1, -1):
        q = np.linspace(0, 1, 60)
        for d in (0, .020):                                              # front yoke, just under the shoulder line
            zt = -.248 - .125 * q - d
            xt = .395 + .300 * q
            lines.append((sg * (np.pi / 2 - (np.pi / 2 - np.arcsin(np.clip(xt / (ta(t_of_z(zt)) + .02), 0, .985)))), zt))
        zt = np.linspace(-.375, -.70, 60)                                 # armhole
        arm = lambda x: sg * np.arcsin(np.clip((x - .03 * smooth(-.35, -.65, zt)) / ta(t_of_z(zt)), 0, .985))
        lines.append((arm(.650), zt))
        seams.append((arm(.680), zt))
        q = np.linspace(0, 1, 60)
        zt, xt = -.276 - .125 * q, .395 + .300 * q
        seams.append((sg * np.arcsin(np.clip(xt / (ta(t_of_z(zt)) + .02), 0, .985)), zt))
    for th, z in seams:
        p = shirt_pt(th, z)
        cord.append(ribbon(p, shirt_normal(p)))
    P.append(merge("overshirt_seams", cord, "overshirt", NAVY * .30, lambda v: torso_weights(v, .10)))
    for th, z in lines:
        p = shirt_pt(th, z)
        sew.append(stitches(p, shirt_normal(p)))

    # chest pocket on his left, with a pointed bottom
    gx, gz = np.meshgrid(np.linspace(0, 1, 26), np.linspace(0, 1, 30))
    top, bot, xa, xb = -.665, -.950, .330, .535
    drop = bot + .035 * np.abs(2 * gx - 1)
    Z = top + (drop - top) * gz
    X = xa + (xb - xa) * gx
    TH = x_to_th(X, t_of_z(Z))
    k = np.minimum(np.minimum(np.minimum(gx, 1 - gx) * 25, np.minimum(gz, 1 - gz) * 29), 2) / 2
    front = shirt_pt(TH.ravel(), Z.ravel(), (.004 + .009 * np.sqrt(k)).ravel()).reshape(30, 26, 3)
    back = shirt_pt(TH.ravel(), Z.ravel(), -.006).reshape(30, 26, 3)
    v, f = sheet(front, back)
    P.append(Part("overshirt_pocket", v, [q[::-1] for q in f], "overshirt", NAVY * 1.06, torso_weights(v, .10)))
    for a, b in (((.06, .08), (.06, .90)), ((.06, .90), (.5, .94)), ((.5, .94), (.94, .90)), ((.94, .90), (.94, .08)), ((.03, .13), (.97, .13))):
        q = np.linspace(a, b, 40)
        zq = top + (bot + .035 * np.abs(2 * q[:, 0] - 1) - top) * q[:, 1]
        thq = x_to_th(xa + (xb - xa) * q[:, 0], t_of_z(zq))
        p = shirt_pt(thq, zq, .013)
        sew.append(stitches(p, shirt_normal(p)))

    P += collar(sew)
    P.append(merge("overshirt_stitching", sew, "overshirt", STITCH, lambda v: torso_weights(v, .10)))

    # buttons down his right front edge, buttonholes down the left
    btn, holes = [], []
    for z in (-.240, -.555, -.90, -1.24, -1.58, -1.90):
        e = float(np.arcsin(EDGE_X(z) / ta(t_of_z(z)))) + .070
        p = shirt_pt(np.array([-e]), np.array([z]), .002)[0]
        nn = shirt_normal(p[None])[0]
        u = np.cross([0, 0, 1.], nn)
        u /= np.linalg.norm(u)
        w = np.cross(nn, u)
        an = np.linspace(0, 2 * np.pi, 22, endpoint=False)
        ring = lambda r, h: p + np.cos(an)[:, None] * u * r + np.sin(an)[:, None] * w * r + nn * h
        v, f = loft([ring(.0225, -.004), ring(.0235, .005), ring(.0215, .0105), ring(.017, .0105), ring(.0155, .0075), ring(.0005, .0075)])
        btn.append((v, f))
        zz = np.linspace(z - .024, z + .024, 12)
        q = shirt_pt(0 * zz + e, zz, .0005)
        holes.append(stitches(q, shirt_normal(q), .010, .0015, .0034))
    P.append(merge("buttons", btn, "button", hexcol("#26282D"), lambda v: torso_weights(v, .10)))
    P.append(merge("buttonholes", holes, "overshirt", hexcol("#101A30"), lambda v: torso_weights(v, .10)))

    L = sleeve()
    P += L + [p.mirrored(p.name[:-2] + "_R") for p in L]
    return P


def drape(p, clear):
    """Lifts points that would sink into the overshirt so they rest on top of it."""
    zs, hs = np.meshgrid(np.linspace(-.142, -.75, 70), np.linspace(.0, np.pi, 150), indexing="ij")
    S = shirt_pt(hs.ravel(), zs.ravel(), .0)
    e = 2e-3
    u, v = shirt_pt(hs.ravel() + e, zs.ravel()) - S, shirt_pt(hs.ravel(), zs.ravel() - e) - S
    n = np.cross(u, v)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    n *= np.sign((n * (S - [0, CY, -.6])).sum(1, keepdims=True))
    q = p.reshape(-1, 3).copy()
    c = np.broadcast_to(clear, p.shape[:-1]).ravel()
    for _ in range(3):
        for i in range(0, len(q), 800):
            k = np.argmin(((q[i:i + 800, None] - S[None]) ** 2).sum(2), 1)
            d = ((q[i:i + 800] - S[k]) * n[k]).sum(1)
            q[i:i + 800] += n[k] * np.maximum(c[i:i + 800] - d, 0)[:, None]
    return q.reshape(p.shape)


def collar(sew):
    """Pointed fold-down collar, traced from the reference: it stands at the neck, folds over and lies on the shoulders."""
    half = 76
    # from the middle of the back round to the front; each line is (x, y, z)
    stand = path([[0, .300, -.085], [.150, .262, -.090], [.238, .120, -.115], [.244, -.020, -.180], [.236, -.120, -.255], [.212, -.196, -.345]], half)
    roll = path([[0, .318, .062], [.140, .276, .060], [.210, .150, .046], [.220, .030, .020], [.234, -.085, -.090], [.250, -.190, -.246]], half)
    outer = path([[0, .470, -.170], [.220, .405, -.170], [.335, .200, -.180], [.362, .010, -.190], [.410, -.160, -.275], [.448, -.262, -.402]], half)
    k = np.linspace(0, 1, half) ** 1.0
    inner = roll * .72 + stand * .28 + np.stack([-.012 + 0 * k, 0 * k, 0 * k], 1)
    rows = [stand * (1 - t) + inner * t for t in np.linspace(0, 1, 6)]
    for t in (.34, .67):
        rows.append(inner * (1 - t) ** 2 + 2 * t * (1 - t) * (roll * 1.0 + np.array([-.004, 0, .010])) + roll * t ** 2)
    nr = len(rows)
    leaf = []
    for t in np.linspace(0, 1, 20):
        bow = np.sin(np.pi * t) ** .8 * np.array([.008, -.014, .014]) * np.stack([1 + 0 * k, smooth(.4, 1, k) * 1.4 - .6, 1 + 0 * k], 1)
        sweep = np.zeros((half, 3))
        sweep[:, 2] = .016 * np.sin(np.pi * t) * smooth(.90, 1, k)            # the short front edge curves slightly
        leaf.append(roll * (1 - t) + outer * t + bow + sweep)
    leaf = np.array(leaf)
    lift = np.interp(np.linspace(0, 1, 20), [0, .3, .85, 1], [.0, .016, .011, .003])[:, None] + 0 * k
    lift[-3:] -= np.array([.3, .7, 1.])[:, None] * .016 * smooth(.30, .42, k) * smooth(.80, .66, k)      # the edge sinks into the shoulder line instead of standing proud
    L = drape(leaf, lift)
    for _ in range(3):                                                      # ease out any kinks, then seat it again
        L[1:-1, 1:-1] = L[1:-1, 1:-1] * .5 + .125 * (L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:])
    L[1:] = drape(L[1:], lift[1:])
    R = np.concatenate([np.array(rows), L], 0)
    R = np.concatenate([R[:, ::-1], (R * [-1, 1, 1])[:, 1:]], 1)              # his left front, round the back, to his right front
    n = R.shape[1]
    du, dv = np.gradient(R, axis=1), np.gradient(R, axis=0)
    nor = np.cross(du, dv)
    nor /= np.linalg.norm(nor, axis=-1, keepdims=True) + 1e-9
    c = (nr + 9, n // 2)
    if nor[c][1] + nor[c][2] < 0:
        nor = -nor
    i, j = np.meshgrid(np.arange(len(R)), np.arange(n), indexing="ij")
    k = np.minimum(np.minimum(j, n - 1 - j), np.minimum(i, len(R) - 1 - i)) / 2.
    tk = (.0115 * np.sqrt(np.clip(.3 + k, 0, 1)))[..., None]
    v, f = sheet(R + nor * tk, R - nor * tk)
    c0 = np.ravel_multi_index(c, R.shape[:2])
    q = np.array([v[c0], v[c0 + 1], v[c0 + 1 + n]])
    if np.cross(q[1] - q[0], q[2] - q[0]) @ nor[c] < 0:
        f = [g[::-1] for g in f]
    last = len(R) - 3
    edge = np.vstack([R[nr + 2:last, 2], R[last, 2:-2], R[last:nr + 1:-1, -3]])
    en = np.vstack([nor[nr + 2:last, 2], nor[last, 2:-2], nor[last:nr + 1:-1, -3]])
    thread = [stitches(edge + en * .0115, en, .016, .008, .0026)]

    def w(v):
        t = torso_weights(v, 0, True)
        k = .25 * smooth(-.20, .02, v[:, 2])
        return {**{b: x * (1 - k) for b, x in t.items()}, "neck": k}
    return [Part("overshirt_collar", v, f, "overshirt", NAVY * 1.04, w(v)), merge("overshirt_collar_stitching", thread, "overshirt", STITCH, w)]


def tube_frames(pts):
    p = np.asarray(pts, float)
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    u = np.array([0, -1., 0]) - t * (t @ np.array([0, -1., 0]))[:, None]       # points to the front
    u /= np.linalg.norm(u, axis=1, keepdims=True)
    return p, t, u, np.cross(t, u)


def sleeve():
    ua = np.linalg.norm(EL - SH)
    ax = path([SH - (EL - SH) * .28, SH, SH + (EL - SH) * .5, EL, EL + (WR - EL) * .5, WR], 300)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ax, axis=0), axis=1))]
    s0 = .28 * ua                                       # length at the shoulder joint
    at = lambda q: np.stack([np.interp(q, s, ax[:, k]) for k in range(3)], 1)
    end = s0 + ua + .175                                # the roll ends just below the elbow
    # distance down the arm, radius: shoulder cap, sleeve, then two turns of the cuff and back inside
    cap = [(s0 + .205 * (1 - np.cos(a)) - .205, .214 * np.sin(a)) for a in np.linspace(.03, np.pi / 2, 14)]
    body = [(q, float(np.interp(q - s0, [0, .12, .32, ua - .05, ua + .06, ua + .2], [.214, .236, .212, .166, .162, .158]))) for q in np.linspace(s0 + .02, end - .175, 54)]
    r0 = .158
    c1, c2 = end - .165, end - .085
    cuff = [(c1 + .004, r0 + .004), (c1 - .004, r0 + .016), (c1 + .004, r0 + .028), (c1 + .020, r0 + .033), (c1 + .045, r0 + .035), (c1 + .070, r0 + .033), (c2 - .006, r0 + .026),
            (c2 + .000, r0 + .022), (c2 + .004, r0 + .026), (c2 + .014, r0 + .036), (c2 + .035, r0 + .040), (c2 + .060, r0 + .038), (end - .006, r0 + .030), (end, r0 + .018),
            (end - .004, r0 + .004), (end - .020, r0 - .006), (end - .07, r0 - .010), (end - .16, r0 - .012)]
    prof = np.array(cap + body + cuff)
    n = 72
    an = np.linspace(0, 2 * np.pi, n, endpoint=False)
    c, t, u, w = tube_frames(at(np.linspace(0, s[-1], 300)))
    si = np.linspace(0, s[-1], 300)
    gi = lambda q, A: np.stack([np.interp(q, si, A[:, k]) for k in range(3)], 1)
    C, U, W = gi(prof[:, 0], c), gi(prof[:, 0], u), gi(prof[:, 0], w)
    rings = []
    nb = len(cap) + len(body)
    for i, (q, r) in enumerate(prof):
        l = q - s0
        d = np.zeros(n)
        a = (an + np.pi) % (2 * np.pi) - np.pi                       # 0 = front, +/- pi = back
        if i < nb:
            for f0 in [((.3, .18), (1.5, .30), .05, .012), ((-.9, .30), (.5, .40), .05, .012), ((-.7, ua - .13), (.7, ua - .07), .034, .016),
                       ((-1.0, ua - .01), (.9, ua + .0), .032, .017), ((-.5, ua - .24), (1.1, ua - .18), .036, .013), ((1.6, ua - .20), (2.9, ua - .10), .045, .011),
                       ((-2.6, ua - .30), (-1.4, ua - .22), .045, .011), ((-.4, .52), (1.0, .47), .045, .010)]:
                A = (f0[0][0] * .17, f0[0][1]), (f0[1][0] * .17, f0[1][1])
                d += fold(a * .17, np.full(n, l), *A, f0[2], f0[3])
        else:
            d += .005 * np.sin(an * 2 + .6) + .003 * np.sin(an * 5 + i * .25)
        rr = r + d * min(1, r / .1)
        flat = 1 - .24 * smooth(.50, .05, l)
        rings.append(C[i] + np.cos(an)[:, None] * U[i] * rr[:, None] * flat + np.sin(an)[:, None] * W[i] * rr[:, None] * .97)
    v, f = loft(rings)
    a = v[f[40 * n][1]] - v[f[40 * n][0]]
    b = v[f[40 * n][3]] - v[f[40 * n][0]]
    if np.cross(a, b) @ (v[f[40 * n][0]] - C[40]) < 0:
        f = [q[::-1] for q in f]
    col = np.tile(NAVY, (len(v), 1))
    col[nb * n:] = NAVY_IN * 1.05
    wt = arm_weights(v)
    L = [Part("sleeve_L", v, f, "overshirt", col, wt)]
    sew = []
    for i0 in (nb + 4, nb + 10):
        p = np.vstack([rings[i0], rings[i0][:1]])
        nn = p - C[i0]
        sew.append(stitches(p, nn / np.linalg.norm(nn, axis=1, keepdims=True)))
    L.append(merge("sleeve_stitching_L", sew, "overshirt", STITCH, arm_weights))
    return L


# ---------- forearms and hands ----------
def hands():
    J = {k: finger_joints(k) for k in ("thumb", "index", "middle", "ring", "pinky")}
    vox = .0068
    allp = np.vstack([np.vstack(list(J.values())), EL, WR])
    lo, hi = allp.min(0) - .17, allp.max(0) + .17
    G = grid_points(lo, hi, vox).astype(float)
    q = G - WR
    w, l, p = q @ HAND_W, q @ HAND_L, q @ HAND_N
    Q = np.stack([w, l, p], -1)
    el = (EL - WR) @ HAND_L
    arm = capsule(np.stack([w * .96, l, p * 1.10], -1), [0, el - .1, 0], [0, el * .45, 0], .128, .112)
    arm = smin(arm, capsule(np.stack([w * .90, l, p * 1.16], -1), [0, el * .5, 0], [0, .04, 0], .112, .080), .05)
    palm = rbox(Q, [.004, .205, 0], [.158, .165, .060], .056)
    palm = smin(palm, ellipsoid(Q, [.085, .135, .035], [.085, .130, .050]), .035)
    palm = smin(palm, ellipsoid(Q, [-.085, .170, .022], [.065, .130, .052]), .035)
    d = smin(arm, palm, .075)
    fin = {}
    for k, j in J.items():
        r = .050 if k == "thumb" else FINGERS[k][3]
        rs = [r * 1.16, r * 1.04, r * 1.0, r * .90] if k == "thumb" else [r * 1.02, r, r * .97, r * .88]
        j = [np.array(a) for a in j]
        tipd = (j[3] - j[2]) / np.linalg.norm(j[3] - j[2])
        j[3] = j[3] - tipd * rs[3] * .6
        f = capsule(G, j[0], j[1], rs[0], rs[1])
        f = smin(f, capsule(G, j[1], j[2], rs[1], rs[2]), .006)
        fin[k] = smin(f, capsule(G, j[2], j[3], rs[2], rs[3]), .006)
    fing = np.min([fin[k] for k in ("index", "middle", "ring", "pinky")], 0)
    d = smin(d, fing, .030)
    d = smin(d, fin["thumb"], .045)
    v, f = polygonise(d, lo, vox, 3)
    q = v - WR
    w, l, p = q @ HAND_W, q @ HAND_L, q @ HAND_N
    near = {}
    for k, j in J.items():
        near[k] = np.minimum.reduce([capsule(v, j[i], j[i + 1], .0, .0) for i in range(3)])
    W = {"forearm.L": 0 * l, "hand.L": 0 * l}
    four = ("index", "middle", "ring", "pinky")
    inv = {k: 1 / (near[k] + .004) ** 5 for k in four}
    tot = sum(inv.values())
    used = 0 * l
    th = smooth(.095, .052, near["thumb"]) * smooth(.050, .120, along(v, J["thumb"][0], J["thumb"][3]) * .36 + .03)
    for k in four + ("thumb",):
        j = J[k]
        base = along(v, j[0], j[1]) * np.linalg.norm(np.subtract(j[1], j[0]))
        g = th if k == "thumb" else inv[k] / tot * smooth(-.030, .030, base) * (1 - th)
        a1 = along(v, j[1], j[2]) * np.linalg.norm(np.subtract(j[2], j[1]))
        a2 = along(v, j[2], j[3]) * np.linalg.norm(np.subtract(j[3], j[2]))
        k1, k2 = smooth(-.022, .022, a1), smooth(-.020, .020, a2)
        W[k + "1.L"], W[k + "2.L"], W[k + "3.L"] = g * (1 - k1), g * k1 * (1 - k2), g * k2
        used = used + g
    k = smooth(-.075, .055, l)
    up = 1 - smooth(-.14, .14, along(v, EL, WR))
    W["hand.L"] = (1 - used) * k
    W["forearm.L"] = (1 - used) * (1 - k) * (1 - up)
    W["upper_arm.L"] = (1 - used) * (1 - k) * up
    warm = np.clip(.45 * smooth(.02, .07, p) * smooth(.02, .2, l) + .35 * smooth(.5, .68, l), 0, 1)[:, None]
    col = SKIN * (1 - warm) + hexcol("#BD7D5D") * warm
    L = Part("skin_arm_L", v, f, "skin", col, W)
    return [L, L.mirrored("skin_arm_R")]


# ---------- chinos ----------
def chinos():
    vox = .0115
    lo, hi = np.array([-.62, -.42, -4.06]), np.array([.62, .50, -1.72])
    G = grid_points(lo, hi, vox).astype(float)
    x, y, z = G[..., 0], G[..., 1], G[..., 2]
    ax = np.abs(x)
    zs = [-4.02, -3.90, -3.55, -3.10, -2.70, -2.30, -2.05]
    cx, cy = curve(zs, [.290, .290, .289, .285, .280, .268, .255])(z), curve(zs, [.070, .068, .045, .020, .028, .040, .045])(z)
    rx, ry = curve(zs, [.158, .158, .164, .180, .212, .245, .255])(z), curve(zs, [.172, .172, .180, .194, .226, .268, .285])(z)
    a = np.arctan2(ax - cx, -(y - cy))                                    # 0 = front, + = outside
    F = 0 * z
    for q in [((-.9, -3.02), (.8, -2.98), .038, .013), ((-.7, -3.16), (1.0, -3.12), .036, .014), ((-1.1, -3.30), (.3, -3.24), .040, .010),
              ((1.6, -3.06), (2.9, -3.12), .05, .012), ((-2.9, -3.14), (-1.5, -3.04), .05, .012), ((-1.0, -3.86), (.9, -3.90), .032, .013),
              ((-.5, -3.76), (1.5, -3.80), .036, .011), ((1.4, -3.88), (3.0, -3.84), .036, .011), ((-1.5, -2.30), (.6, -2.52), .05, .014),
              ((-1.4, -2.44), (.2, -2.70), .05, .010), ((.0, -2.75), (.05, -3.7), .030, .006)]:
        A = (q[0][0] * .19, q[0][1]), (q[1][0] * .19, q[1][1])
        F = F + fold(a * .19, z + .02 * np.sign(x), *A, q[2], q[3])
    leg = (np.sqrt(((ax - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) - 1) * np.minimum(rx, ry) - F
    leg = np.maximum(leg, z + 2.03)                                        # stays under the tee
    hem = np.maximum(leg, -(z + 3.965))
    hem = np.maximum(hem, -np.maximum((np.sqrt(((ax - cx) / (rx - .024)) ** 2 + ((y - cy) / (ry - .024)) ** 2) - 1) * .15, z + 3.80))   # open bottom
    band = np.maximum(np.abs(z + 3.925) - .036, leg - .006)                # turned hem
    hem = np.minimum(hem, np.maximum(band, -(np.sqrt(((ax - cx) / (rx - .024)) ** 2 + ((y - cy) / (ry - .024)) ** 2) - 1) * .15))
    pel = np.sqrt((x / .500) ** 2 + ((y - .05) / .312) ** 2) - 1
    pel = np.maximum(pel * .31, np.maximum(z + 1.80, -(z + 2.22)))
    d = smin(hem, pel, .004 + .066 * (1 - smooth(.28, .42, ax)))           # no bulge where hip and leg already meet
    v, f = polygonise(d, lo, vox, 2)
    x, y, z = v.T
    hip = smooth(-2.42, -2.06, z)
    kn = smooth(-3.10 + .16, -3.10 - .16, z)
    lft = smooth(-.05, .05, x)
    W = {"hips": hip}
    for g, n in ((lft, ".L"), (1 - lft, ".R")):
        W["thigh" + n], W["shin" + n] = (1 - hip) * g * (1 - kn), (1 - hip) * g * kn
    dark = smooth(-2.05, -2.35, z) * np.exp(-(x / .07) ** 2)
    return [Part("chinos", v, f, "chino", CHARCOAL * (1 - .25 * dark)[:, None], W)]


# ---------- trainers ----------
def trainers():
    vox = .0075
    lo, hi = np.array([-.24, -.64, -.02]), np.array([.24, .38, .46])
    G = grid_points(lo, hi, vox).astype(float)
    x, y, z = G[..., 0], G[..., 1], G[..., 2]
    P2 = np.stack([x, y, 0 * z], -1)
    foot = smin(capsule(P2, [-.004, .200, 0], [.014, -.250, 0], .118, .150), capsule(P2, [.014, -.250, 0], [-.008, -.400, 0], .150, .118), .03)
    # sole with a softly rounded edge
    sole = smax(foot - .012, np.abs(z - .052) - .052, .022)
    groove = .006 * np.exp(-((z - .070) / .006) ** 2)
    sole = sole + groove
    P3 = np.stack([x, y, z], -1)
    up = capsule(P3 * [1, 1, .92], [-.004, .185, .165], [.004, -.02, .185], .124, .134)
    up = smin(up, capsule(P3 * [1, 1, 1.12], [.004, -.02, .165], [.010, -.300, .110], .135, .146), .06)
    up = smin(up, ellipsoid(P3, [.000, -.395, .105], [.126, .140, .098]), .05)
    up = smin(up, capsule(P3, [-.004, .150, .18], [-.004, .135, .285], .118, .106), .05)
    top = z - (.285 + .060 * smooth(.02, -.10, y) + .035 * smooth(.16, .27, y))
    up = smax(up, top, .022)
    up = smax(up, foot + .004, .02)
    up = np.maximum(up, .060 - z)
    hole = np.maximum(ellipsoid(P3, [-.004, .125, .33], [.088, .125, .21]), .16 - z)
    up = smax(up, -hole, .018)
    # panel seams: toe cap, eyelet stay, heel tab
    ax = np.abs(x - .004)
    seam = np.minimum(np.abs(y + .315 - 1.6 * ax ** 2 * 3) + .9 * np.maximum(0, .0 * z), 9)
    stay = np.abs(ax - (.074 + .10 * smooth(.30, .14, z))) + 9 * (y > .02) + 9 * (y < -.27)
    heel = np.abs(y - .205 - .35 * (.28 - z)) + 9 * (z < .1)
    up = up + .0055 * np.exp(-(np.minimum(np.minimum(seam, stay), heel) / .0065) ** 2)
    d = np.minimum(sole, up)
    v, f = polygonise(d, lo, vox, 1)
    col = np.where((v[:, 2] < .100)[:, None], SOLE, SHOE)
    vx, vy, vz = v.T
    inside_ = ((vx / .08) ** 2 + ((vy - .125) / .115) ** 2 < 1) & (vz > .13) & (vz < .30)
    col = np.where(inside_[:, None], PANEL * .8, col)
    col = np.where(((vy > .205 + .35 * (.28 - vz)) & (vz > .11))[:, None], PANEL, col)
    vax = np.abs(vx - .004)
    line = np.minimum.reduce([np.abs(vy + .315 - 4.8 * vax ** 2), np.abs(vax - (.074 + .10 * smooth(.30, .14, vz))) + 9 * (vy > .02) + 9 * (vy < -.27),
                              np.abs(vy - .205 - .35 * (.28 - vz)) + 9 * (vz < .1)]) + 9 * (vz < .112) + 9 * inside_
    line = np.minimum(line, np.abs(vz - .108) * 1.3)                      # where the upper meets the sole
    col = col * (1 - .42 * np.exp(-(line / .0075) ** 2))[:, None]
    items = [(v, f, col)]
    # laces: five crossings and a small bow
    def tube(pts, r, n=8):
        c, t, u, w = tube_frames(path(pts, 22))
        an = np.linspace(0, 2 * np.pi, n, endpoint=False)
        k = np.r_[.4, np.ones(20), .4]
        vv, ff = loft([c[i] + (np.cos(an)[:, None] * u[i] * .75 + np.sin(an)[:, None] * w[i]) * r * k[i] for i in range(22)])
        return vv, [q[::-1] for q in ff]

    def surf(px, py):
        zz = np.linspace(.44, .10, 200)
        i = np.clip(((np.array([px, py]) - lo[:2]) / vox).round().astype(int), 0, np.array(up.shape[:2]) - 1)
        col_ = up[i[0], i[1]]
        zi = lo[2] + vox * np.arange(len(col_))
        ok = np.nonzero(col_ < 0)[0]
        return zi[ok[-1]] if len(ok) else .2
    white = hexcol("#F6F4F0")
    for i, py in enumerate(np.linspace(-.245, -.045, 5)):
        pts = []
        for px in np.linspace(-.080, .084, 7):
            pts.append([px, py + .012 * px / .08, surf(px, py) + .010])
        vv, ff = tube(pts, .0135)
        items.append((vv, ff, np.tile(white, (len(vv), 1))))
    zt = surf(0, -.03) + .014
    for sg in (1, -1):
        vv, ff = tube([[0, -.030, zt], [sg * .050, -.060, zt + .022], [sg * .092, -.068, zt - .004], [sg * .070, -.030, zt + .004], [0, -.026, zt + .004]], .0095)
        items.append((vv, ff, np.tile(white, (len(vv), 1))))
        vv, ff = tube([[0, -.032, zt + .004], [sg * .030, -.085, zt - .004], [sg * .050, -.130, surf(sg * .05, -.13) + .008]], .0090)
        items.append((vv, ff, np.tile(white, (len(vv), 1))))
    V, F, C, o = [], [], [], 0
    for vv, ff, cc in items:
        V.append(vv)
        F += [tuple(int(i) + o for i in q) for q in ff]
        C.append(cc)
        o += len(vv)
    V, C = np.vstack(V), np.vstack(C)
    g = np.radians(9)
    R = np.array([[np.cos(g), np.sin(g), 0], [-np.sin(g), np.cos(g), 0], [0, 0, 1]]).T       # toes turn out a little
    k = smooth(-.20, -.32, V[:, 1])
    V = V @ np.array([[np.cos(g), -np.sin(g), 0], [np.sin(g), np.cos(g), 0], [0, 0, 1]]).T * [1, 1, 1]
    V = V + [ANK[0] - .004 + .0, ANK[1] - .115, -FLOOR]
    L = Part("trainer_L", V, F, "trainer", C, {"foot.L": 1 - k, "toe.L": k})
    an = np.linspace(0, 2 * np.pi, 32, endpoint=False)
    rings = [np.stack([ANK[0] + np.cos(an) * r, ANK[1] + .005 + np.sin(an) * r * 1.12, np.full(32, zz)], 1)
             for zz, r in ((-4.27, .088), (-4.15, .086), (-4.05, .083), (-3.95, .086), (-3.80, .092), (-3.66, .10))]
    av, af = loft(rings)
    q = smooth(-4.18, -3.98, av[:, 2])
    A = Part("skin_ankle_L", av, af, "skin", SKIN, {"foot.L": 1 - q, "shin.L": q})
    return [L, A, L.mirrored("trainer_R"), A.mirrored("skin_ankle_R")]


def build():
    return tee() + overshirt() + hands() + chinos() + trainers()
