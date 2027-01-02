"""Head, face, eyes, brows, mouth, teeth, and the facial controls that move them.

One head. Every expression is a mix of the controls below (named after the FACS / ARKit set), stored as morph targets.
"""
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from lib import *

SKIN = hexcol("#C37D55")
tone = lambda h: hexcol(h) * SKIN / hexcol("#BC7850")            # a shade picked against the first skin colour, carried over to this one
SKIN_DARK = tone("#8A4F31")
BLACK = hexcol("#0E1218")
N = 2.6                                   # how flat the front of the face is

# height, half width, depth in front of centre, depth behind (widths measured on the neutral reference portrait)
PROFILE = np.array([
    [0.000, .000, .000, .000], [.012, .100, .130, .060], [.045, .188, .245, .110], [.105, .271, .340, .170], [.155, .324, .375, .215],
    [.205, .364, .402, .265], [.345, .431, .427, .385], [.500, .455, .430, .490], [.650, .459, .432, .555],
    [.800, .452, .440, .585], [.950, .430, .432, .575], [1.08, .384, .395, .520], [1.19, .300, .310, .410],
    [1.27, .175, .185, .250], [1.30, .000, .000, .000]])
_s = np.r_[0, np.cumsum(np.hypot(np.diff(PROFILE[:, 0]), np.diff(PROFILE[:, 1])))]
LEN = _s[-1]
Zt, Wt, Ft, Bt = (curve(_s, PROFILE[:, i]) for i in range(4))
_tt = np.linspace(0, LEN, 4000)
T_of_z = lambda z: np.interp(z, Zt(_tt), _tt)
W_of_z, F_of_z = (lambda z: Wt(T_of_z(z))), (lambda z: Ft(T_of_z(z)))


def skull(th, t):
    s, c = np.sin(th), np.cos(th)
    y = np.where(c > 0, -Ft(t) * np.maximum(1 - np.abs(s) ** N, 0) ** (1 / N), -Bt(t) * c)
    return np.stack([Wt(t) * s, y, Zt(t)], -1)


def face_y(x, z):
    w = np.maximum(W_of_z(z), 1e-4)
    return -F_of_z(z) * np.maximum(1 - np.clip(np.abs(x) / w, 0, .9999) ** N, 0) ** (1 / N)


# ---------- eyes ----------
EYE = np.array([.2410, -.244, .632])        # centre of the left eyeball (his left, +x)
R_EYE = .172
# opening, measured from the eye centre: + is towards the ear
ALMOND = np.array([[.113, .004], [.096, .036], [.056, .062], [.005, .074], [-.045, .068], [-.083, .040], [-.105, .000],
                   [-.113, -.045], [-.098, -.073], [-.045, -.082], [.015, -.080], [.065, -.062], [.098, -.030]]) * 1.04
OW = .1175                                  # half width of the opening
NE = 84
MARGIN = path(ALMOND, NE, closed=True)
_cut = int(np.argmin(np.linalg.norm(MARGIN - ALMOND[7], axis=1)))
UP, LOW = MARGIN[:_cut + 1], np.vstack([MARGIN[_cut:], MARGIN[:1]])
_ord = lambda c: c[np.argsort(c[:, 0])]
up_z = lambda o: np.interp(o, _ord(UP)[:, 0], _ord(UP)[:, 1])
low_z = lambda o: np.interp(o, _ord(LOW)[:, 0], _ord(LOW)[:, 1])
_o, _isup = MARGIN[:, 0], np.arange(NE) <= _cut
_gap = np.maximum(up_z(_o) - low_z(_o), 0)
_tap = np.sqrt(_gap / _gap.max())                                        # nothing moves at the two corners
_q = _o / OW
_to = lambda target: (target - MARGIN[:, 1]) * np.minimum(_tap * 3, 1)
# how each control moves the edge of the lids (up or down)
LIDS = {
    "eyeBlink": _to(-.0215 + .0257 * _q - .040 * (1 - _q ** 2) + np.where(_isup, .002, -.002)),       # one shallow curve between the corners; the upper lid does nearly all of it
    "eyeSquint": np.where(_isup, -.014, .046) * _tap,
    "eyeWide": np.where(_isup, .015, -.034) * _tap,
    "eyeLookUp": np.where(_isup, .014, .010) * _tap,
    "eyeLookDown": np.where(_isup, -.034, -.010) * _tap,
    "eyeLookIn": np.where(_isup, .008, -.004) * _tap * np.exp(-((_q + .5) / .45) ** 2), "eyeLookOut": np.where(_isup, .008, -.004) * _tap * np.exp(-((_q - .5) / .45) ** 2),
    "eyeLaugh": _to(-.026 + .062 * (1 - _q ** 2) + np.where(_isup, .002, -.002)),             # shut by the cheeks: an arch
    "eyeSqueeze": _to(-.020 + .016 * (1 - _q ** 2) + .012 * _q + np.where(_isup, .002, -.002)),   # shut tight: a straight line
    "cheekLid": np.where(_isup, 0, .014) * _tap,
    "browLid": np.where(_isup, -.030 * smooth(.9, -.7, _q), 0) * _tap,       # a low brow presses on the inner lid
    "lidFlat": np.where(_isup, _to(.008 + 0 * _q) + .45 * _gap, 0) * .85,     # only inside the half-blink correction: a half-closed lid lies level across the eye
}


def ring_normals(c):
    d = np.roll(c, -1, 0) - np.roll(c, 1, 0)
    n = np.stack([d[:, 1], -d[:, 0]], 1)
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    return n if (n * (c - c.mean(0))).sum() > 0 else -n


def inside(poly, p):
    x, y = p[:, 0], p[:, 1]
    r = np.zeros(len(p), bool)
    for a, b in zip(poly, np.roll(poly, -1, 0)):
        hit = (a[1] > y) != (b[1] > y)
        with np.errstate(divide="ignore", invalid="ignore"):
            r ^= hit & (x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0])
    return r


def dist_to(c, p):
    return np.min(np.linalg.norm(p[:, None] - c[None], axis=2), 1)


# ---------- mouth ----------
NM = 88
PHI = np.linspace(0, 2 * np.pi, NM, endpoint=False)
MW = .131                                   # half width of the relaxed mouth
mouth_line = lambda x: .2290 - .0085 * (np.abs(x) / MW) ** 2


def mouth_ring(d, gap=.0014):
    x = np.cos(PHI) * (MW + d)
    return np.stack([x, mouth_line(np.clip(x, -MW, MW)) + np.sin(PHI) * (gap + d)], 1)


LIPS = mouth_ring(0)
_u, _sg, _top = np.abs(np.cos(PHI)), np.sign(np.cos(PHI)), np.sin(PHI) >= -1e-9
_bot = np.sin(PHI) <= 1e-9
_tl = smooth(-.06, .06, LIPS[:, 0])         # how much a lip point belongs to his left side
_arc = np.maximum(1 - _u ** 2, 0)
_zero = np.zeros(NM)


def _mv(dx=0., dz=0., out=0.):
    return np.stack([_zero + dx, _zero + dz, _zero + out], 1)


DROP = .155 * _arc ** .55                   # how far the lower lip falls with the jaw, on top of the corners
# what each control does to the 88 lip points: sideways, up, forwards
MOUTH = {
    "mouthSmile": _mv(.095 * _sg * _u ** 1.6, .095 * _u ** 2.2 + .004 * _arc),
    "lipCornerPull": _mv(.050 * _sg * _u ** 2, .028 * _u ** 4),
    "mouthFrown": _mv(.004 * _sg * _u, -.050 * _u ** 2 + .012 * _arc),
    "lipCornerDepress": _mv(.004 * _sg * _u, -.045 * _u ** 6),
    "mouthDimple": _mv(.022 * _sg * _u ** 4, .008 * _u ** 4, -.014 * _u ** 8),
    "mouthStretch": _mv(.095 * _sg * _u ** 1.5, -.010 * _u ** 2),
    "mouthPress": _mv(0, np.where(_top, -.0026, .0026) * (1 - _u ** 8), -.010 * _arc),
    "mouthPucker": _mv(-.072 * _sg * _u, np.where(_top, .001, -.001) * _arc, .040 * _arc),
    "mouthFunnel": _mv(-.050 * _sg * _u, np.where(_top, .016, -.034) * _arc ** .5, .030),
    "mouthRollUpper": _mv(0, np.where(_top, -.008, 0) * _arc, np.where(_top, -.018, 0) * _arc),
    "mouthRollLower": _mv(0, np.where(_bot, .008, 0) * _arc, np.where(_bot, -.018, 0) * _arc),
    "mouthUpperUp": _mv(0, np.where(_top, .065, 0) * (1 - _u ** 5)),
    "mouthLowerDown": _mv(0, np.where(_bot, -.075, 0) * (1 - _u ** 5)),
    "mouthCornerOpen": _mv(.010 * _sg * _u ** 3, np.where(_top, .040 + .020 * _u ** 5, -.040 - .110 * _u ** 5) * (1 - _u ** 16)),     # squares off the corners when teeth are clenched
    "chinRaise": _mv(0, np.where(_top, .012, .016) * (1 - _u ** 4), .006 * _arc),
}
WHOLE = {"mouthLeft": _mv(.060), "mouthRight": _mv(-.060), "jawLeft": _mv(np.where(_bot, .050, .014)), "jawRight": _mv(-np.where(_bot, .050, .014))}

NOSE_TOP, NOSE_TIP, NOSE_W = .640, .392, .1000
nose_wid = lambda z: .008 + (NOSE_W - .008) * np.clip((NOSE_TOP - z) / (NOSE_TOP - NOSE_TIP + .012), 0, 1)
nose_low = lambda x: .342 + .030 * np.clip(np.abs(x) / NOSE_W, 0, 1.2) ** 1.6


def nose(x, z):
    """A soft wedge, widest at the wings, with a rounded tip and an underside that runs back to the lip."""
    q = np.abs(x) / nose_wid(z)
    down = np.clip((NOSE_TOP - z) / (NOSE_TOP - NOSE_TIP), 0, 1) ** 1.05
    under = np.clip((z - nose_low(x)) / np.maximum(NOSE_TIP - nose_low(x), .012), 0, 1) ** .40
    down = down * (1 - .06 * np.exp(-((z - NOSE_TIP) / .030) ** 2))
    return .112 * down * under * np.maximum(1 - q ** 2.2, 0) ** .68


# ---------- brows ----------
BROW = path([[.124, .834], [.190, .842], [.280, .843], [.346, .825], [.412, .771]], 200)
BT = np.r_[0, .008, .020, .036, np.linspace(.06, 1, 26)]            # closer together where the end rounds off
BROW = np.stack([np.interp(BT, np.linspace(0, 1, 200), BROW[:, i]) for i in (0, 1)], 1)
BROW_HALF = np.interp(BT, [0, .008, .020, .036, .06, .35, .62, .82, .94, 1], [.020, .028, .033, .035, .0362, .0370, .0345, .0235, .0110, .002])
_in = lambda t, e: 1 - smooth(0, e, t)
# how each control bends the centre line of a brow, t = 0 at the nose end: (sideways, up)
BROWS = {
    "browUp": lambda t: (0 * t, .085 + 0 * t),
    "browInnerUp": lambda t: (-.012 * _in(t, .6), .078 * np.exp(-(t / .42) ** 2) + .036 * np.exp(-(t / .17) ** 2) - .012 * smooth(.3, .8, t)),     # the nose end hooks up
    "browOuterUp": lambda t: (.0 * t, .080 * np.exp(-((t - .52) / .40) ** 2) - .012 * _in(t, .3)),
    "browDown": lambda t: (-.022 * (1 - t), -.085 * _in(t, .75) - .020),
    "browOuterDown": lambda t: (.0 * t, -.062 * smooth(.02, .74, t)),
    "browPinch": lambda t: (-.034 * (1 - .6 * t), .0 * t),
}

SIDED = ["browUp", "browInnerUp", "browOuterUp", "browDown", "browOuterDown", "browPinch",
         "eyeBlink", "eyeSquint", "eyeWide", "eyeLookUp", "eyeLookDown", "eyeLookIn", "eyeLookOut", "eyeLaugh", "eyeSqueeze",
         "cheekSquint", "cheekPuff", "noseSneer"] + list(MOUTH)
LID_PUSH = ["cheekLid", "browLid"]                                   # how far the cheek and the brow push the lids; set by the rig, off while the eye is shut
SINGLE = ["jawOpen", "jawForward", "jawLeft", "jawRight", "mouthClose", "mouthLeft", "mouthRight"]
EXTRA = ["blush", "tear", "tired", "irisSmall"]                                  # a flush on the cheeks, a tear, shade under the eyes
# mouth shapes for speech, mixed from the same controls
VISEMES = {
    "PP": dict(mouthPress=1, mouthRollUpper=.5, mouthRollLower=.5, mouthPucker=.12), "FF": dict(mouthUpperUp=.28, mouthRollLower=1, chinRaise=.5, mouthStretch=.1),
    "TH": dict(jawOpen=.16, mouthUpperUp=.25, mouthLowerDown=.12), "DD": dict(jawOpen=.17, mouthUpperUp=.22, mouthLowerDown=.20),
    "kk": dict(jawOpen=.24, mouthUpperUp=.20, mouthLowerDown=.10), "CH": dict(jawOpen=.10, mouthFunnel=.75, mouthUpperUp=.15, mouthLowerDown=.15),
    "SS": dict(jawOpen=.05, mouthStretch=.35, mouthUpperUp=.25, mouthLowerDown=.28), "nn": dict(jawOpen=.13, mouthUpperUp=.18, mouthLowerDown=.14),
    "RR": dict(jawOpen=.14, mouthFunnel=.50, mouthPucker=.15), "aa": dict(jawOpen=.58, mouthUpperUp=.28, mouthStretch=.12),
    "E": dict(jawOpen=.28, mouthStretch=.35, mouthUpperUp=.25, mouthLowerDown=.15), "I": dict(jawOpen=.14, mouthStretch=.55, mouthUpperUp=.25, mouthLowerDown=.20),
    "O": dict(jawOpen=.40, mouthFunnel=.95, mouthPucker=.15), "U": dict(jawOpen=.10, mouthPucker=.95, mouthFunnel=.25)}


def both(d):
    """Spreads a name without a side over left and right."""
    out = {}
    for k, v in d.items():
        for n in ([k + "Left", k + "Right"] if k in SIDED else [k]):
            out[n] = out.get(n, 0) + v
    return out


def controls():
    """Every morph target: name -> the controls it sets."""
    C = {k + s: {k + s: 1.} for k in SIDED + LID_PUSH for s in ("Left", "Right")}
    C.update({k: {k: 1.} for k in SINGLE + EXTRA})
    C.update({"viseme_" + k: both(v) for k, v in VISEMES.items()})
    return C


JAW_DROP, JAW_BACK, TEETH_DROP = .138, .26, .198          # the chin falls less than the lower lip, as in the drawings


class Face:
    """Every face vertex starts as a point (x, z) on the front view; controls move that point, then it is put back on the face."""

    def __init__(self, xz, active, depth=None):
        self.xz, self.active = np.asarray(xz, float), active
        self.depth = np.full(len(self.xz), -1.) if depth is None else depth
        p = self.xz
        self.eye = []
        for side in (1, -1):
            o = np.stack([(p[:, 0] * side) - EYE[0], p[:, 1] - EYE[2]], 1)
            near = np.abs(o).max(1) < .34
            d = np.full(len(p), 9.)
            if near.any():
                d[near] = dist_to(MARGIN, o[near])
            # how far the skin has to move to meet the eyeball, spread smoothly outwards from the lid edge
            lift, m, w = np.zeros(len(p)), near & active, None
            if m.any():
                mx, mz = MARGIN[:, 0] + EYE[0], MARGIN[:, 1] + EYE[2]
                gap = EYE[1] - np.sqrt((R_EYE + .007) ** 2 - (MARGIN ** 2).sum(1)) - face_y(mx, mz)
                w = 1 / (((o[m][:, None] - MARGIN[None]) ** 2).sum(2) + 1e-7) ** 1.3
                w /= w.sum(1, keepdims=True)
                lift[m] = (w @ gap) * (1 - smooth(0, .17, d[m]))
            self.eye.append((o, d, m, lift, w))
        d = np.full(len(p), 9.)
        near = (np.abs(p[:, 0]) < .47) & (p[:, 1] < .56) & active
        if near.any():
            d[near] = dist_to(LIPS, p[near])
        self.dm, self.nearm = d, near
        ax, dz = np.abs(p[:, 0]), p[:, 1] - mouth_line(np.clip(p[:, 0], -MW, MW))
        ang = np.arctan2(dz, np.maximum(ax - MW, 1e-5))
        self.h = np.where(ax <= MW, (dz >= 0).astype(float), .5 + .5 * np.sin(ang))
        if near.any():
            w = 1 / (((p[near][:, None] - LIPS[None]) ** 2).sum(2) + 1e-6) ** 1.6
            self.wu, self.wl = w * _top, w * _bot
            self.wu /= self.wu.sum(1, keepdims=True)
            self.wl /= self.wl.sum(1, keepdims=True)

    def __call__(self, c={}):
        g = lambda k: (c.get(k + "Left", 0.), c.get(k + "Right", 0.))
        act, xr, zr = self.active, self.xz[:, 0], self.xz[:, 1]
        x, z = xr.copy(), zr.copy()
        # forehead skin is carried by the brows
        furrow = np.zeros(len(x))
        for i, side in enumerate((1, -1)):
            t = np.clip((xr * side - .124) / .288, 0, 1)
            over = np.exp(-(((zr - .860) / np.where(zr > .860, .13, .075)) ** 2)) * smooth(-.14, .05, xr * side) * (1 - smooth(.40, .47, xr * side)) * act
            for k, f in BROWS.items():
                a = g(k)[i]
                if a:
                    dx, dz = f(t)
                    x += side * a * dx * over * .6
                    z += a * dz * over * .72
            s = xr * side
            deep = lambda x0, zc, hz, w: np.exp(-((s - x0) / w) ** 2) * np.exp(-((zr - zc) / hz) ** 4)
            furrow += g("browPinch")[i] * (.012 * deep(.040, .860, .062, .0085) - .009 * deep(.068, .850, .07, .016) - .005 * deep(.0, .850, .07, .020))
            furrow += g("browInnerUp")[i] * (.0065 * deep(.042, .945, .05, .009) - .0055 * deep(.064, .94, .05, .014))
            # skin folding under the eye when the cheek pushes up, and at the bridge when the nose wrinkles
            o = self.eye[i][0]
            lowd = o[:, 1] - low_z(np.clip(o[:, 0], -OW, OW))
            span = np.exp(-((o[:, 0] - .030) / .085) ** 4)
            furrow += g("cheekSquint")[i] * span * (.0115 * np.exp(-((lowd + .040) / .0085) ** 2) - .012 * np.exp(-((lowd + .064) / .018) ** 2)) * act
            furrow += g("eyeSqueeze")[i] * span * (.005 * np.exp(-((lowd + .012) / .009) ** 2) - .005 * np.exp(-((lowd + .036) / .016) ** 2)) * act
            furrow += g("noseSneer")[i] * (.007 * np.exp(-((zr - .655 + .25 * s) / .008) ** 2) + .005 * np.exp(-((zr - .625 + .2 * s) / .008) ** 2)) * np.exp(-((s - .035) / .035) ** 2) * act
        # lids
        for i, side in enumerate((1, -1)):
            o, d, m, _, w = self.eye[i]
            if w is None:
                continue
            ring = sum(LIDS[k] * g(k)[i] for k in LIDS)
            if np.ndim(ring) and np.any(ring):
                z[m] += (w @ ring) * (1 - smooth(0, .115, d[m]))
        y = face_y(x, z)
        xn, zn = x.copy(), z.copy()
        sn = g("noseSneer")
        for i, side in enumerate((1, -1)):
            zn -= sn[i] * .020 * np.exp(-(((xr * side - .065) / .05) ** 2 + ((zr - .385) / .07) ** 2))
        y -= nose(xn, zn) * act
        y += .016 * act * np.exp(-(((np.abs(xn) - .050) / .017) ** 2 + ((zn - nose_low(xn) - .010) / .0095) ** 2))      # nostrils
        ax = np.abs(x)
        y -= .012 * np.exp(-(((ax - .23) / .16) ** 2 + ((z - .84) / .055) ** 2))         # brow bone
        y += furrow
        # lids wrap the eyeball
        for i, side in enumerate((1, -1)):
            o, d, near, lift, _ = self.eye[i]
            dx, dz = x * side - EYE[0], z - EYE[2]
            r2, Ro = dx ** 2 + dz ** 2, R_EYE + .007
            ball = EYE[1] - np.where(r2 < .8 * Ro ** 2, np.sqrt(np.maximum(Ro ** 2 - r2, 1e-6)), Ro * (.4472 - (r2 / Ro ** 2 - .8) / (2 * .4472)))
            shut = min(g("eyeBlink")[i] + g("eyeLaugh")[i] + g("eyeSqueeze")[i], 1)
            crease = .005 * (1 - smooth(.05, .10, np.abs(o[:, 0] - .01))) * np.exp(-((d - .046) / .011) ** 2) * smooth(-.01, .04, o[:, 1] - up_z(np.clip(o[:, 0], -OW, OW))) * (1 - shut)
            yy = y + lift - .002 * np.exp(-(d / .010) ** 2) + crease
            over = (r2 < (R_EYE * .99) ** 2) & (d < .125)
            y = np.where(near, np.where(over, np.minimum(yy, ball + .001), yy), y)
        # lip volume
        dz = zr - mouth_line(np.clip(xr, -MW, MW))
        across = np.exp(-(xr / .080) ** 2)
        y -= across * act * (.012 * np.exp(-((dz + .030) / .020) ** 2) + .010 * np.exp(-((dz - .020) / .016) ** 2) - .013 * np.exp(-((dz + .082) / .024) ** 2))
        v = np.stack([x, y, z], 1)
        # mouth and jaw
        D = np.zeros((NM, 3))
        for k, m in MOUTH.items():
            a = g(k)
            if a[0] or a[1]:
                D += m * (a[0] * _tl + a[1] * (1 - _tl))[:, None]
        for k, m in WHOLE.items():
            D += m * c.get(k, 0.)
        jaw, close = c.get("jawOpen", 0.), c.get("mouthClose", 0.)
        fall = np.zeros((NM,)) + jaw * (.052 * np.where(_bot, 1, _u ** 4) + np.where(_bot, DROP, 0)) - close * np.where(_bot, DROP + .052 * (1 - _u ** 4), 0) * .98
        n, f = self.nearm, None
        if n.any():
            if D.any():
                f = (1 - smooth(0, .20, self.dm[n])) * (1 - .75 * smooth(.318, .350, zr[n]) * smooth(.135, .095, np.abs(xr[n])))
                h = self.h[n][:, None]
                d3 = ((self.wu @ D) * h + (self.wl @ D) * (1 - h)) * f[:, None]
                x2, z2 = x[n] + d3[:, 0], z[n] + d3[:, 1]
                extra = v[n, 1] - face_y(x[n], z[n])
                v[n] = np.stack([x2, face_y(x2, np.maximum(z2, .006)) + extra - d3[:, 2], z2], 1)
            if jaw or close:
                f = 1 - smooth(0, .15, self.dm[n])
                h = self.h[n]
                lip = (self.wu @ fall) * h + (self.wl @ fall) * (1 - h)
                field = np.zeros(len(x))
                field[n] = lip * f
                rest = np.zeros(len(x))
                rest[n] = f
            else:
                field = rest = None
        if jaw:
            if not n.any():
                field, rest = np.zeros(len(x)), np.zeros(len(x))
            low = smooth(.46, .09, zr) * smooth(.35, .0, face_y(xr, zr) * 0 + self.depth)
            drop = field + (1 - rest) * JAW_DROP * jaw * low
            v[:, 2] -= drop
            v[:, 1] += drop * JAW_BACK
            v[:, 0] -= .17 * jaw * xr * low * smooth(.12, .30, np.abs(xr))
        elif close and n.any():
            v[:, 2] -= field
        chin = np.exp(-((xr / .11) ** 2 + ((zr - .085) / .060) ** 2)) * act
        a = sum(g("chinRaise")) / 2
        v[:, 1] -= a * .020 * chin
        v[:, 2] += a * .018 * chin
        low = smooth(.38, .12, zr) * smooth(.35, .0, self.depth) * smooth(.40, .24, np.abs(xr))
        v[:, 1] -= c.get("jawForward", 0.) * .045 * low
        v[:, 0] += (c.get("jawLeft", 0.) - c.get("jawRight", 0.)) * .045 * low * smooth(0, .15, self.dm)
        # cheeks
        for i, side in enumerate((1, -1)):
            cs, pf, sm = g("cheekSquint")[i], g("cheekPuff")[i], g("mouthSmile")[i]
            s = xr * side
            if cs or pf or sm:
                b = np.exp(-(((s - .265) / .095) ** 2 + ((zr - .415) / .075) ** 2)) * act
                v[:, 1] -= (cs * .026 + sm * .022) * b
                v[:, 2] += (cs * .020 + sm * .016) * b
                q = np.exp(-(((s - .245) / .11) ** 2 + ((zr - .285) / .10) ** 2)) * act
                v[:, 1] -= pf * .055 * q
                v[:, 0] += side * pf * .035 * q
                # the little fold beside the corner of a smile
                v[:, 1] += sm * act * (.003 * np.exp(-(((s - .163) / .013) ** 2 + ((zr - .245) / .030) ** 2)))
            if sn[i]:
                q = np.exp(-(((s - .075) / .045) ** 2 + ((zr - .385) / .055) ** 2)) * act
                v[:, 2] += sn[i] * .020 * q
        return v


def triangulate(pts, loops):
    edges = [(l[i], l[(i + 1) % len(l)]) for l in loops for i in range(len(l))]
    out = delaunay_2d_cdt([Vector(p) for p in pts], edges, [], 0, 1e-7)
    return np.array([tuple(v) for v in out[0]]), np.array([f for f in out[2] if len(f) == 3], int)


def build_face():
    A = .45                                  # flat map of the head: (angle * A, arc length up the profile)
    to_dom = lambda q: np.stack([np.arcsin(np.clip(q[:, 0] / W_of_z(q[:, 1]), -.999, .999)) * A, T_of_z(q[:, 1])], 1)
    keep, loops, blocked, count = [], [], [], 0
    nrm = ring_normals(MARGIN)
    for side in (1, -1):
        for k, d in enumerate((0, .005, .012, .020, .029, .039, .051, .066)):
            keep.append(to_dom((MARGIN + nrm * d) * [side, 1] + [side * EYE[0], EYE[2]]))
            if k == 0:
                loops.append(list(range(count, count + NE)))
            count += NE
        blocked.append(to_dom((MARGIN + nrm * .073) * [side, 1] + [side * EYE[0], EYE[2]]))
    for k, d in enumerate((0, .004, .010, .018, .028, .040, .054)):
        keep.append(to_dom(mouth_ring(d)))
        if k == 0:
            loops.append(list(range(count, count + NM)))
        count += NM
    blocked.append(to_dom(mouth_ring(.061)))
    ring = np.vstack(keep)

    def lattice(h, test):
        a = np.arange(-np.pi * A, np.pi * A + h, h)
        b = np.arange(0, LEN, h * .866)
        g = np.stack(np.meshgrid(a, b, indexing="ij"), -1)
        g[:, 1::2, 0] += h / 2
        g = g.reshape(-1, 2)
        return g[test(g)]
    zz = lambda g: Zt(g[:, 1])
    xx = lambda g: np.where(np.abs(g[:, 0]) < A * np.pi / 2, Wt(g[:, 1]) * np.sin(g[:, 0] / A), 9)
    fine = lambda g: ((np.abs(xx(g)) < .128) & (zz(g) > .315) & (zz(g) < .72)) | ((np.abs(xx(g)) < .10) & (zz(g) >= .72) & (zz(g) < 1.0)) \
        | ((np.abs(xx(g)) < .38) & (np.abs(xx(g)) > .10) & (zz(g) > .44) & (zz(g) < .57))
    mid = lambda g: (np.abs(xx(g)) < .40) & (zz(g) > .02) & (zz(g) < .98)
    is_front = lambda g: (np.abs(g[:, 0]) < A * 1.45) & (zz(g) > .03) & (zz(g) < 1.16)
    free = np.vstack([lattice(.0062, fine), lattice(.0130, lambda g: mid(g) & ~fine(g)), lattice(.022, lambda g: is_front(g) & ~mid(g) & ~fine(g)),
                      lattice(.050, lambda g: ~is_front(g) & ~mid(g) & (np.abs(g[:, 0]) < np.pi * A - .03) & (g[:, 1] > .03) & (g[:, 1] < LEN - .03))])
    bad = np.zeros(len(free), bool)
    for b in blocked:
        bad |= inside(b, free)
    free = free[~bad]
    d = np.concatenate([np.min(np.linalg.norm(free[i:i + 2000, None] - ring[None], axis=2), 1) for i in range(0, len(free), 2000)])
    free = free[d > .007]
    bs = np.linspace(0, LEN, 44)
    rim = np.vstack([np.stack([np.full(44, s * np.pi * A), bs], 1) for s in (-1, 1)] +
                    [np.stack([np.linspace(-np.pi * A, np.pi * A, 60)[1:-1], np.full(58, e)], 1) for e in (0, LEN)])
    pts, tri = triangulate(np.vstack([ring, free, rim]), loops)
    c = pts[tri].mean(1)
    hole = np.zeros(len(tri), bool)
    for l in loops:
        hole |= inside(ring[l], c)
    tri = tri[~hole]
    a = pts[tri]
    e1, e2 = a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]
    flip = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0] < 0
    tri[flip] = tri[flip][:, ::-1]
    th, t = pts[:, 0] / A, pts[:, 1]
    P = skull(th, t)
    return P, tri, (np.abs(th) < 1.40) & (P[:, 2] > .02) & (P[:, 2] < 1.15)


def skin_colour(v):
    x, y, z = v.T
    c = np.tile(SKIN, (len(v), 1))
    front = smooth(-.05, -.3, y)
    glow = np.exp(-((x / .30) ** 2 + ((z - 1.02) / .17) ** 2)) * front             # the forehead catches more light than the cheeks
    c = c * (1 + glow[:, None] * [.16, .24, .32])

    def tint(c, w, to):
        return c * (1 - w[:, None]) + to * w[:, None]
    c = tint(c, .40 * np.exp(-((x / .035) ** 2)) * smooth(.62, .50, z) * smooth(.385, .41, z) * front, tone("#CB8760"))     # light along the nose
    for s in (1, -1):
        c = tint(c, .30 * np.exp(-(((x * s - .27) / .11) ** 2 + ((z - .39) / .095) ** 2)) * front, tone("#C27049"))           # warm cheeks
        c = tint(c, .34 * np.exp(-(((x * s - .170) / .125) ** 2 + ((z - .760) / .050) ** 2)) * front, SKIN_DARK)                # the hollow under the brow
        o = np.stack([x * s - EYE[0], z - EYE[2]], 1)
        d = np.full(len(v), 9.)
        near = np.abs(o).max(1) < .2
        d[near] = dist_to(MARGIN, o[near])
        above = smooth(.0, .03, o[:, 1] - up_z(np.clip(o[:, 0], -OW, OW)))
        c = tint(c, .34 * (1 - smooth(.055, .105, np.abs(o[:, 0] - .01))) * np.exp(-((d - .045) / .010) ** 2) * above * front, SKIN_DARK)      # the eyelid crease
        c = tint(c, np.exp(-(d / .0055) ** 4) * smooth(-.012, .004, o[:, 1] - up_z(np.clip(o[:, 0], -OW, OW))) * smooth(.088, .074, np.abs(o[:, 0])) * front, hexcol("#08090C"))    # the rim the lashes grow from
    ax = np.abs(x)
    q, low = ax / nose_wid(z), nose_low(x)
    on = smooth(NOSE_TOP, NOSE_TOP - .10, z) * smooth(.355, .375, z) * front
    c = tint(c, .42 * np.exp(-(((q - 1.03) / .075)) ** 2) * on, SKIN_DARK)                                            # where its sides meet the cheek
    c = tint(c, .30 * smooth(low + .020, low + .004, z) * smooth(low - .012, low, z) * (1 - smooth(.090, .106, ax)) * front, tone("#9A5437"))   # underside
    c = tint(c, .85 * np.exp(-(((ax - .050) / .021) ** 2 + ((z - low - .008 + .16 * (ax - .05)) / .0068) ** 2) ** 1.5) * front, tone("#5E2A1A"))   # nostrils
    c = tint(c, .26 * np.exp(-(((z - .322) / .022) ** 2 + (x / .070) ** 2)) * front, SKIN_DARK)                        # shadow on the lip
    dz = z - mouth_line(np.clip(x, -MW, MW))
    lipw = .034 * np.maximum(1 - (ax / MW) ** 2, 0) + 1e-5
    c = tint(c, .62 * smooth(-.002, .001, dz) * (1 - smooth(.55, 1.08, dz / lipw)) * (ax < MW) * front, tone("#934E34"))   # upper lip
    c = tint(c, .20 * np.exp(-(((dz + .030) / .016) ** 2 + (x / .060) ** 2)) * front, tone("#CC7F5E"))                # lower lip
    c = tint(c, .22 * np.exp(-(((dz + .070) / .018) ** 2 + (x / .060) ** 2)) * front, SKIN_DARK)                       # under the lower lip
    edge = np.exp(-np.minimum(dist_to(LIPS, np.stack([x, z], 1)) / .0056, 9) ** 2) * front if len(v) < 60000 else 0 * x
    c = tint(c, .92 * edge, tone("#4A1D12"))
    return tint(c, .10 * smooth(.10, .0, z), SKIN_DARK)


def dental(upper):
    """One row of teeth: a curved band with a soft groove between each tooth. Upper teeth stay with the skull, lower teeth with the jaw."""
    wide = .198 if upper else .192
    cuts = np.array([-1, -.80, -.59, -.385, -.195, 0, .195, .385, .59, .80, 1]) * wide if upper else np.linspace(-1, 1, 11) * wide
    xs = np.unique(np.concatenate([a + (b - a) * np.array([0, .05, .12, .25, .5, .75, .88, .95]) for a, b in zip(cuts[:-1], cuts[1:])] + [[wide]]))
    k = np.clip(np.searchsorted(cuts, xs, side="right") - 1, 0, 9)
    f = (xs - cuts[k]) / (cuts[k + 1] - cuts[k])
    gap = np.minimum(f, 1 - f)                                     # 0 in the groove between two teeth
    groove = np.exp(-(gap / .055) ** 2)
    yf = -.366 + 1.05 * xs ** 2 + 9 * xs ** 4 + (0 if upper else .020)
    if upper:
        tip, root = .2130 + .55 * xs ** 2 + .004 * np.exp(-(gap / .09) ** 2), .345 + 0 * xs
    else:
        tip, root = .2160 + .62 * xs ** 2 - .004 * np.exp(-(gap / .09) ** 2), .085 + 0 * xs
    rows, shade = [], []
    for q, back in ((1, 0), (.6, 0), (.3, 0), (.10, 0), (.03, .003), (0, .010), (.02, .030)):
        rows.append(np.stack([xs * (1 if upper else 1 - .42 * q ** 2), yf + back + .0040 * groove + (0 if upper else .100 * q ** 2), tip + (root - tip) * q], 1))
        shade.append(1 - .13 * groove * (q > .02) - .12 * smooth(.3, 1, np.abs(xs) / wide))
    v, n = np.vstack(rows), len(xs)
    fc = [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(6) for j in range(n - 1)]
    if not upper:
        fc = [q[::-1] for q in fc]
    return v, fc, hexcol("#EEE9E3") * np.concatenate(shade)[:, None]


def build():
    parts = []
    P, tri, active = build_face()
    face = Face(P[:, [0, 2]], active)
    reach = smooth(.35, .0, P[:, 1])
    C = controls()

    def place(c):
        v = np.where(active[:, None], face(c), P)
        j, k = c.get("jawOpen", 0.), ~active
        if j:                                      # the underside and the corners of the jaw follow
            low = smooth(.46, .09, P[:, 2]) * reach
            d = (JAW_DROP * j * low)[k]
            v[k, 2] -= d
            v[k, 1] += d * JAW_BACK
            v[k, 0] -= (.17 * j * P[:, 0] * low * smooth(.12, .30, np.abs(P[:, 0])))[k]
        low = (.045 * smooth(.38, .12, P[:, 2]) * reach * smooth(.40, .24, np.abs(P[:, 0])))[k]
        v[k, 0] += (c.get("jawLeft", 0.) - c.get("jawRight", 0.)) * low
        v[k, 1] -= c.get("jawForward", 0.) * low
        return v

    def half(fn, c):
        """What is missing half way through a blink, when straight-line blending would cut through the eyeball."""
        return fn({}) + fn({**{k: .5 for k in c}, **{k.replace("eyeBlink", "lidFlat"): 1. for k in c}}) - .5 * (fn({}) + fn(c))
    mids = {"eyeBlinkMidLeft": {"eyeBlinkLeft": 1.}, "eyeBlinkMidRight": {"eyeBlinkRight": 1.}}

    def shapes(fn, keys=None):
        s = {k: fn(c) for k, c in C.items() if (keys is None or any(q.startswith(keys) for q in c)) and k not in EXTRA}
        if keys is None or "eye" in keys:
            s.update({k: half(fn, c) for k, c in mids.items()})
        return s
    base = place({})
    parts.append(Part("skin_face", base, tri, "skin", skin_colour(base), {"head": np.ones(len(base))}, shapes(place)))

    # lash line: thick over the iris, thin at the nose side, small flick at the ear side; and the inner wall of the lids
    u = np.linspace(0, 1, len(UP))
    thick = curve([0, .05, .14, .50, .84, 1], [.0012, .0170, .0255, .0285, .0130, .0008])(u)        # tapers to a point at both ends
    for side, nm in ((1, "L"), (-1, "R")):
        S = "Left" if side > 0 else "Right"
        prof = [(-.22, .002), (.0, .011), (.35, .016), (.75, .013), (1.0, .003)]
        fat = np.sin(np.pi * np.clip(u * .99 + .005, 0, 1)) ** .5
        seat = lambda q, r: np.stack([side * (EYE[0] + q[:, 0]), EYE[1] - np.sqrt(np.maximum(r ** 2 - (q ** 2).sum(1), 1e-5)), EYE[2] + q[:, 1]], 1)

        def lash(c):
            a = lambda k: c.get(k + S, 0.)
            m = UP + np.stack([0 * u, sum(LIDS[k][:len(u)] * a(k) for k in LIDS) + 0 * u], 1)
            tn = np.gradient(m, axis=0)
            nn = np.stack([-tn[:, 1], tn[:, 0]], 1) / np.linalg.norm(tn, axis=1, keepdims=True)
            nn *= np.sign(nn[len(u) // 2, 1])
            k = 1 - .16 * a("eyeBlink") - .05 * a("eyeLaugh") - .26 * a("eyeSqueeze")
            rows = []
            for p, h in prof:
                q = m + nn * (thick * k * p)[:, None]
                r = R_EYE + .008 + .005 * max(a("eyeWide"), 0) * fat + h * fat * (.55 + .45 * k)
                rows.append(seat(q, r))
            return np.vstack(rows)
        m, n = len(prof), len(u)
        quads = [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(m - 1) for j in range(n - 1)]
        if side > 0:
            quads = [q[::-1] for q in quads]
        parts.append(Part("lash_" + nm, lash({}), quads, "hair", hexcol("#08090C"), {"head": np.ones(m * n)}, shapes(lash, ("eye", "cheekLid", "browLid"))))

        wf = Face(MARGIN * [side, 1] + [side * EYE[0], EYE[2]], np.ones(NE, bool))

        def wall(c):
            v = wf(c)
            o = v - EYE * [side, 1, 1]
            r = np.linalg.norm(o, axis=1, keepdims=True)
            return np.vstack([EYE * [side, 1, 1] + o * (q / r) if q else v for q in (0, R_EYE + .003, R_EYE - .012)])
        quads = [(i * NE + j, i * NE + (j + 1) % NE, (i + 1) * NE + (j + 1) % NE, (i + 1) * NE + j) for i in range(2) for j in range(NE)]
        if side < 0:
            quads = [q[::-1] for q in quads]
        parts.append(Part("skin_lid_" + nm, wall({}), quads, "skin", np.tile(np.where((_isup & (_tap > .55))[:, None], hexcol("#08090C"), tone("#BE7650")), (3, 1)), {"head": np.ones(NE * 3)}, shapes(wall, ("eye", "cheekLid", "browLid"))))

    # mouth lining follows the lips; teeth and tongue are solid and only move with the jaw
    lip = Face(LIPS * 1.0, np.ones(NM, bool))
    depth = np.linspace(0, 1, 10)

    def lining(c):
        m = lip(c)
        mid = m.mean(0)
        rows = []
        for q in depth:
            k = np.sin(np.pi * min(q * 1.4, 1))
            r = mid + (m - mid) * [1 + .16 * k - .70 * q ** 3, 0, 1 - .02 * k - .70 * q ** 3]        # wide enough for the back teeth, never below the lip
            r[:, 1] = m[:, 1] * (1 - q) + mid[1] * q + .002 + .26 * q
            rows.append(r)
        return np.vstack(rows + [(mid + [0, .262, 0])[None]])
    k, n = len(depth), NM
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(k - 1) for j in range(n)]
    f += [((k - 1) * n + j, (k - 1) * n + (j + 1) % n, k * n) for j in range(n)]
    shade = np.concatenate([np.repeat(depth, n), [1]])[:, None]
    col = hexcol("#6A3226") * (1 - shade) ** 6 + hexcol("#33120F") * (1 - (1 - shade) ** 6)
    mk = ("mouth", "jaw", "lip", "chin")
    L = lining({})
    parts.append(Part("mouth_lining", L, f, "mouth", col, {"head": np.ones(len(L))}, shapes(lining, mk)))

    def with_jaw(v, share=1., raised=0., roots=None):
        """Solid things hanging on the jaw."""
        def fn(c):
            j = c.get("jawOpen", 0.)
            d = TEETH_DROP * share * j
            if roots is not None:
                d = d * (1 - .42 * roots)                       # the roots stay inside the chin
                return v + np.stack([0 * d + (c.get("jawLeft", 0.) - c.get("jawRight", 0.)) * .045, d * JAW_BACK - c.get("jawForward", 0.) * .045, raised - d], 1)
            return v + [(c.get("jawLeft", 0.) - c.get("jawRight", 0.)) * .045, d * JAW_BACK - c.get("jawForward", 0.) * .045, raised - d]
        return fn
    a, b = np.meshgrid(np.linspace(0, 2 * np.pi, 32, endpoint=False), np.linspace(0, np.pi, 18), indexing="ij")
    ball = np.stack([np.cos(a) * np.sin(b), -np.cos(b), np.sin(a) * np.sin(b)], -1).reshape(-1, 3)
    bq = [(i * 18 + j, i * 18 + j + 1, ((i + 1) % 32) * 18 + j + 1, ((i + 1) % 32) * 18 + j) for i in range(32) for j in range(17)]
    tong = ball * [.130, .158, .090]
    tong[:, 2] += -.012 * np.exp(-(tong[:, 0] / .030) ** 2) * smooth(0, .5, ball[:, 2])          # the line down the middle
    tong += [0, -.150, .150]
    hang = with_jaw(tong, .46)
    rounded = lambda c: (c.get("mouthFunnelLeft", 0.) + c.get("mouthFunnelRight", 0.)) / 2
    fn = lambda c: hang(c) + [0, -.045 * c.get("jawOpen", 0.) + .05 * rounded(c), -.055 * rounded(c)]        # it comes forward as the mouth opens and drops back for an O
    lit = (.30 + .70 * smooth(.35, -.75, ball[:, 1]) * smooth(1.15, .35, ball[:, 2]))[:, None]                     # darker towards the throat
    parts.append(Part("tongue", tong, bq, "mouth", hexcol("#C9604F") * lit, {"head": np.ones(len(ball))}, shapes(fn, ("jaw", "mouthFunnel"))))

    def curved(v, fn, share):
        """The rows of teeth bow with the lips: up at the ends in a smile, down in a frown."""
        x = v[:, 0]
        ends = np.minimum(np.abs(x) / .17, 1.1) ** 2
        def out(c):
            p = np.array(fn(c), float)
            a = sum((c.get("mouthSmile" + s, 0.) * .034 - c.get("mouthFrown" + s, 0.) * .030) * smooth(-.06, .06, x * m) for s, m in (("Left", 1), ("Right", -1)))
            p[:, 2] += share * ends * a
            if v is not v_up:                           # in an "oh" the lower row drops, narrows and draws back, so its ends stay inside the jaw
                p[:, 2] -= .050 * rounded(c)
                p[:, 0] -= .45 * rounded(c) * x
                p[:, 1] += .9 * rounded(c) * x ** 2
            return p
        return out
    v, fc, col = dental(True)
    v_up = v
    parts.append(Part("teeth_upper", v, fc, "white", col, {"head": np.ones(len(v))}, shapes(curved(v, lambda c: v_up, 1.), ("mouthSmile", "mouthFrown"))))
    v, fc, col = dental(False)
    parts.append(Part("teeth_lower", v, fc, "white", col, {"head": np.ones(len(v))}, shapes(curved(v, with_jaw(v, roots=smooth(.195, .085, v[:, 2])), 1.), ("jaw", "mouthSmile", "mouthFrown", "mouthFunnel"))))

    for side, nm in ((1, "L"), (-1, "R")):
        S = "Left" if side > 0 else "Right"
        # eyeballs: rings drawn around the line of sight, so iris and pupil have crisp edges
        ri, rp = .0785, .0425
        rad = np.r_[0, rp * .6, rp - .0025, rp + .0025, np.linspace(rp + .009, ri - .012, 5), ri - .007, ri - .0018, ri + .0018,
                    .094, .106, .12, .135, .147, .158, .166, .1705, R_EYE, .1705, .164, .150]
        front = np.r_[np.full(len(rad) - 3, -1.), 1, 1, 1]                        # the last rings run round the back, so no edge shows when he looks far aside
        na = 64
        ang = np.linspace(0, 2 * np.pi, na, endpoint=False)
        vs, cs = [], []
        for r, fb in zip(rad, front):
            vs.append(np.stack([np.cos(ang) * r, np.full(na, fb * np.sqrt(max(R_EYE ** 2 - r * r, 0))), np.sin(ang) * r], 1))
            if r < rp:
                c = np.tile(hexcol("#08070A"), (na, 1))
            elif r < ri:
                g = (.5 - .5 * np.sin(ang))[:, None] ** 1.1                   # lighter at the bottom, like light falling through
                g = np.clip(g + .05 * np.sin(ang * 23)[:, None] + .04 * np.sin(ang * 37 + 1)[:, None], 0, 1)        # faint fibres
                q = (r - rp) / (ri - rp)
                c = (hexcol("#170D0A") * (1 - g) + hexcol("#55301D") * g) * (1 - smooth(.70, .98, q) * .90)
            else:
                c = np.tile(hexcol("#E8E2DE"), (na, 1)) * (1 - .22 * smooth(.02, .09, np.sin(ang) * r)[:, None]) * (1 - .10 * smooth(.09, .15, r))
            cs.append(c)
        v, c, k = np.vstack(vs), np.vstack(cs), len(rad)
        f = [((i + 1) * na + j, (i + 1) * na + (j + 1) % na, i * na + (j + 1) % na, i * na + j) for i in range(k - 1) for j in range(na)]
        centre = EYE * [side, 1, 1]
        rr = np.repeat(rad, na)
        kk = 1 - .17 * (1 - smooth(ri + .002, .135, rr))                      # a frightened eye: the iris looks smaller in the white
        sm = v * np.stack([kk, 0 * kk + 1, kk], 1)
        sm[:, 1] = np.repeat(front, na) * np.sqrt(np.maximum(R_EYE ** 2 - sm[:, 0] ** 2 - sm[:, 2] ** 2, 0))
        parts.append(Part("eyeball_" + nm, v + centre, f, "eye", c, {"eye." + nm: np.ones(len(v))}, {"irisSmall": sm + centre}))
        # the catchlight only half follows the gaze, like a real reflection
        r = R_EYE + .004
        dx, dz = (-.030 if side > 0 else -.020), .034
        disc = [(0, 0)] + [(np.cos(q) * .0135, np.sin(q) * .0145) for q in np.linspace(0, 2 * np.pi, 24, endpoint=False)]
        g = np.array([[dx + a, -np.sqrt(r * r - (dx + a) ** 2 - (dz + b) ** 2), dz + b] for a, b in disc])
        hide = g * .80 + centre
        parts.append(Part("catchlight_" + nm, g + centre, [(0, i, i % 24 + 1) for i in range(1, 25)], "glint", hexcol("#5E5C5A"),
                          {"eye." + nm: np.full(25, .7), "head": np.full(25, .3)},
                          {k + S: hide for k in ("eyeBlink", "eyeLaugh", "eyeSqueeze")}))        # slips behind the lid as it closes

        # brows: a rounded bar that bends along the forehead
        sec = [(-1, -.004), (-.97, .008), (-.82, .0165), (-.45, .0225), (0, .0245), (.45, .0225), (.82, .0165), (.97, .008), (1, -.004)]

        def brow(c):
            m = BROW.copy()
            for k, fn in BROWS.items():
                a = c.get(k + S, 0.)
                if a:
                    dx, dz = fn(BT)
                    m = m + a * np.stack([dx, dz], 1)
            tn = np.gradient(m, BT, axis=0)
            tn /= np.linalg.norm(tn, axis=1, keepdims=True)
            nn = np.stack([-tn[:, 1], tn[:, 0]], 1)
            rows = []
            for a, d in sec:
                q = m + nn * (BROW_HALF * a)[:, None]
                yy = face_y(q[:, 0], q[:, 1]) - .012 * np.exp(-(((q[:, 0] - .23) / .16) ** 2 + ((q[:, 1] - .84) / .055) ** 2))
                rows.append(np.stack([q[:, 0] * side, yy - d * np.interp(BT, [0, .03, .9, 1], [.55, 1, .8, .2]), q[:, 1]], 1))
            return np.vstack(rows)
        ns = len(sec)
        bf = [(i * 30 + j, i * 30 + j + 1, (i + 1) * 30 + j + 1, (i + 1) * 30 + j) for i in range(ns - 1) for j in range(29)]
        bf += [tuple(i * 30 for i in range(ns))[::-1]]
        bf = bf if side > 0 else [q[::-1] for q in bf]
        V = brow({})
        grain = (.5 + .5 * np.sin(np.tile(BT, ns) * 40 + np.repeat(np.arange(ns), 30) * 1.1))[:, None]
        col = hexcol("#12151C") * (1 - .22 * grain) + hexcol("#1E232F") * .22 * grain
        parts.append(Part("brow_" + nm, V, bf, "hair", col, {"head": np.ones(len(V))}, shapes(brow, ("brow",))))

        # washes of colour that lie just under the skin and surface when asked for: a blush, and tired shade under the eye
        def wash(name, centre, size, colour, strength, test=None):
            nr, nt = 12, 40
            rr, tt = np.meshgrid(np.linspace(0, 1, nr), np.linspace(0, 2 * np.pi, nt, endpoint=False), indexing="ij")
            q = np.stack([centre[0] + rr * np.cos(tt) * size[0], centre[1] + rr * np.sin(tt) * size[1]], -1).reshape(-1, 2)
            fc = Face(q * [side, 1], np.ones(len(q), bool))
            fn = lambda c: fc(c) + [0, .020, 0]
            b = fn({})
            sh = shapes(fn, ("mouth", "lip", "jaw", "chin", "cheek", "eye", "brow", "nose"))
            sh[name] = b - [0, .0245, 0]
            alpha = strength * (1 - smooth(.0, 1, rr)) ** 1.0
            fs = [(i * nt + j, i * nt + (j + 1) % nt, (i + 1) * nt + (j + 1) % nt, (i + 1) * nt + j) for i in range(nr - 1) for j in range(nt)]
            p = Part(f"{name}_{nm}", b, fs if side < 0 else [q[::-1] for q in fs], "wash", hexcol(colour), {"head": np.ones(len(b))}, sh)
            p.alpha = alpha.ravel()
            return p
        parts.append(wash("blush", (.275, .440), (.165, .105), "#CF5A40", .36))
        parts.append(wash("tired", (.236, .520), (.135, .052), "#7C4429", .36))

    parts.append(tear())
    parts += ears()
    an = np.linspace(0, 2 * np.pi, 56, endpoint=False)
    # the neck runs down into the chest, so bare skin fills the neckline
    rings = [np.stack([np.cos(an) * r, cy - np.cos(an - np.pi / 2) * 0 + np.sin(an) * ry, np.full(56, z)], 1)
             for z, r, ry, cy in ((-.46, .400, .250, .05), (-.38, .360, .235, .05), (-.31, .305, .228, .05), (-.25, .262, .220, .05), (-.20, .236, .213, .052), (-.14, .219, .206, .055),
                                  (-.07, .209, .200, .058), (0, .206, .198, .060), (.07, .204, .176, .080), (.16, .185, .120, .120), (.28, .150, .090, .150))]
    v, f = loft(rings)
    z = v[:, 2]
    k = smooth(-.20, .12, z)
    b = smooth(-.18, -.34, z)
    fr = smooth(.1, -.12, v[:, 1])
    parts.append(Part("skin_neck", v, f, "skin", SKIN * (1 - (.34 + .24 * smooth(-.16, .04, z) * fr)[:, None] * [.92, 1.06, 1.12]), {"head": k * .85, "neck": (1 - b) * (1 - k * .85), "chest": b * (1 - k * .85)}))
    return parts


def tear():
    """Moisture along his left lower lid and one tear on the cheek. Hidden inside the head until `tear` is raised."""
    V, F, o = [], [], 0
    fx = Face(np.zeros((1, 2)) + .3, np.ones(1, bool))

    def on(q, lift):
        f = Face(np.asarray(q, float), np.ones(len(q), bool))({})
        f[:, 1] -= lift
        return f

    def tube(line, rad, flat=.55):
        nonlocal o
        n, k = len(line), 10
        an = np.linspace(0, 2 * np.pi, k, endpoint=False)
        t = np.gradient(line, axis=0)
        t /= np.linalg.norm(t, axis=1, keepdims=True)
        side = np.cross(t, [0, -1., 0])
        side /= np.linalg.norm(side, axis=1, keepdims=True)
        v = np.stack([line + side * (np.cos(a) * rad)[:, None] + np.array([0, -1., 0]) * (np.sin(a) * rad * flat)[:, None] for a in an], 1).reshape(-1, 3)
        V.append(v)
        F.extend([(i * k + j + o, i * k + (j + 1) % k + o, (i + 1) * k + (j + 1) % k + o, (i + 1) * k + j + o) for i in range(n - 1) for j in range(k)])
        o += len(v)
    for side in (1, -1):
        q = LOW[4:-4]
        rim = np.stack([side * (EYE[0] + q[:, 0]), EYE[1] - np.sqrt((R_EYE + .004) ** 2 - (q ** 2).sum(1)), EYE[2] + q[:, 1] + .003], 1)
        tube(rim, .0090 * np.sin(np.linspace(.05, np.pi - .05, len(q))) ** .5)
    zs = np.linspace(.585, .386, 40)
    xs = .318 + .022 * np.sin((.540 - np.minimum(zs, .54)) * 11)
    rad = curve([.386, .391, .400, .415, .440, .500, .545, .585], [.0010, .0145, .0200, .0175, .0090, .0068, .0095, .0190])(zs)
    tube(on(np.stack([xs, zs], 1), .003), rad, .8)
    v = np.vstack(V)
    away = v + [0, .10, 0]
    p = Part("tear", away, F, "tear", hexcol("#FFFFFF"), {"head": np.ones(len(v))}, {"tear": v})
    return p


def ears():
    c = np.array([.454, .050, .522])
    u = np.array([.90, .436, 0.])                  # from the head out to the rim
    w = np.array([0, 0, 1.])
    n = np.array([.436, -.90, 0.])                 # faces forwards and out
    lo, vox = np.array([.34, -.12, .28]), .0055
    G = grid_points(lo, [.70, .30, .78], vox)
    q = G - c
    a, b, d = q @ u, q @ w - .015, q @ n
    wid = .124 + .028 * np.clip(b / .17, -1, 1)
    edge = (np.sqrt(((a - .035) / wid) ** 2 + (b / .182) ** 2) - 1) * .15
    f = smax(edge, np.abs(d - .10 * (a / .2) ** 2 + .01) - .030, .035)
    tilt = (a - .056 - .50 * b) / 1.12              # one hollow, leaning with the rim
    f = smax(f, -ellipsoid(np.stack([tilt, b - .002, d - .10 * (a / .2) ** 2 + .01 - .042], -1), [0, 0, 0], [.046, .108, .062]), .010)
    f = smin(f, ellipsoid(np.stack([a - .012, b + .122, d + .004], -1), [0, 0, 0], [.060, .052, .030]), .04)
    f = smin(f, ellipsoid(np.stack([a + .034, b + .035, d - .018], -1), [0, 0, 0], [.036, .050, .028]), .03)
    v, quads = polygonise(f, lo, vox, 4)
    p = v - c
    inner = np.exp(-(((((p @ u) - .050 - .50 * (p @ w)) / .050) ** 2 + ((p @ w - .004) / .098) ** 2) ** 2.5)) * smooth(-.03, .02, p @ n + .01)
    L = Part("skin_ear_L", v, quads, "skin", SKIN * (.93 - .72 * inner[:, None]) + tone("#8A4A30") * .72 * inner[:, None], {"head": np.ones(len(v))})
    return [L, L.mirrored("skin_ear_R")]
