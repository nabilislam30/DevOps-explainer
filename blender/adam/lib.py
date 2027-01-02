"""Small sculpting toolkit: smooth curves, distance-field shapes, mesh and material helpers."""
import bpy, numpy as np, openvdb as vdb

SCALE, FLOOR = 0.3, 4.42          # model units -> metres; the chin sits at z = 0, the floor at z = -FLOOR


def world(p):
    p = np.asarray(p, float)
    return (p + np.array([0, 0, FLOOR])) * SCALE


def smooth(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def curve(xs, ys):
    """Monotone cubic through (xs, ys): no overshoot, clamps outside the range."""
    xs, ys = np.asarray(xs, float), np.asarray(ys, float)
    h, d = np.diff(xs), np.diff(ys) / np.diff(xs)
    m = np.zeros(len(xs))
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(xs) - 1):
        if d[i - 1] * d[i] > 0:
            w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])

    def f(x):
        x = np.clip(np.asarray(x, float), xs[0], xs[-1])
        i = np.clip(np.searchsorted(xs, x, side="right") - 1, 0, len(xs) - 2)
        t = (x - xs[i]) / h[i]
        return ((1 + 2 * t) * (1 - t) ** 2 * ys[i] + t * (1 - t) ** 2 * h[i] * m[i]
                + t * t * (3 - 2 * t) * ys[i + 1] + t * t * (t - 1) * h[i] * m[i + 1])
    return f


def path(pts, n, closed=False):
    """Catmull-Rom through points, n samples, evenly spaced along its length."""
    p = np.asarray(pts, float)
    q = np.vstack([p[-1], p, p[0], p[1]]) if closed else np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out, segs = [], len(p) if closed else len(p) - 1
    for i in range(segs):
        a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
        t = np.linspace(0, 1, 40, endpoint=False)[:, None]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    out = np.vstack(out + [p[:1] if closed else p[-1:]])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(out, axis=0), axis=1))]
    u = np.linspace(0, s[-1], n, endpoint=not closed)
    return np.stack([np.interp(u, s, out[:, k]) for k in range(out.shape[1])], 1)


# ---------- distance fields ----------
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def capsule(P, a, b, ra, rb):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)


def ellipsoid(P, c, r):
    q = (P - np.asarray(c, float)) / np.asarray(r, float)
    k0 = np.linalg.norm(q, axis=-1)
    k1 = np.linalg.norm(q / np.asarray(r, float), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def rbox(P, c, half, r):
    q = np.abs(P - np.asarray(c, float)) - (np.asarray(half, float) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


def grid_points(lo, hi, vox):
    n = np.ceil((np.asarray(hi, float) - lo) / vox).astype(int) + 1
    ax = [lo[i] + vox * np.arange(n[i]) for i in range(3)]
    return np.stack(np.meshgrid(*ax, indexing="ij"), -1).astype(np.float32)


def relax(v, f, n=2, lam=.5):
    """Taubin smoothing: takes out voxel steps without shrinking the shape."""
    e = np.vstack([f[:, [i, (i + 1) % f.shape[1]]] for i in range(f.shape[1])])
    e = np.vstack([e, e[:, ::-1]])
    cnt = np.bincount(e[:, 0], minlength=len(v)).clip(1)[:, None]
    for i in range(n * 2):
        s = np.stack([np.bincount(e[:, 0], v[e[:, 1], k], len(v)) for k in range(3)], 1) / cnt
        v = v + (lam if i % 2 == 0 else -lam * 1.03) * (s - v)
    return v


def polygonise(field, lo, vox, passes=3):
    g = vdb.FloatGrid(background=float(field.max()))
    g.copyFromArray(field.astype(np.float32))
    v, q = g.convertToQuads(0.0)
    v, q = np.asarray(v, float) * vox + lo, np.asarray(q, int)
    # make sure faces look outwards (signed volume)
    a, b, c, d = (v[q[:, i]] for i in range(4))
    vol = (np.einsum("ij,ij->i", a, np.cross(b, c)) + np.einsum("ij,ij->i", a, np.cross(c, d))).sum()
    if vol < 0:
        q = q[:, ::-1]
    return relax(v, q, passes), q


def mesh_field(v, f, lo, hi, vox, width=14):
    """Signed distance to a closed mesh, sampled on a grid."""
    tr = vdb.createLinearTransform(vox)
    f = np.asarray(f, np.uint32)
    kw = {"triangles": f} if f.shape[1] == 3 else {"quads": f}
    g = vdb.FloatGrid.createLevelSetFromPolygons((np.asarray(v, float) - lo).astype(np.float32), transform=tr, halfWidth=float(width), **kw)
    n = np.ceil((np.asarray(hi, float) - lo) / vox).astype(int) + 1
    a = np.zeros(tuple(n), np.float32)
    g.copyToArray(a)
    return a


# ---------- parts ----------
class Part:
    """Vertices, faces, a colour per vertex, a material name, and optional bone weights and shapes."""

    def __init__(self, name, v, f, mat, col, weights=None, shapes=None):
        self.name, self.v, self.mat = name, np.asarray(v, float), mat
        self.f = [tuple(int(i) for i in q) for q in f]
        col = np.asarray(col, float)
        self.col = np.tile(col, (len(self.v), 1)) if col.ndim == 1 else col
        self.w, self.shapes = weights or {}, shapes or {}
        self.alpha = np.ones(len(self.v))

    def mirrored(self, name):
        m = np.array([-1, 1, 1])
        swap = lambda b: b[:-2] + {".L": ".R", ".R": ".L"}[b[-2:]] if b[-2:] in (".L", ".R") else b
        return Part(name, self.v * m, [q[::-1] for q in self.f], self.mat, self.col,
                    {swap(k): w for k, w in self.w.items()}, {k: s * m for k, s in self.shapes.items()})


def hexcol(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def loft(rings, closed=True):
    """Quads between rings of equal length."""
    R = np.asarray(rings, float)
    m, n = R.shape[:2]
    f = []
    for i in range(m - 1):
        for j in range(n if closed else n - 1):
            k = (j + 1) % n
            f.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
    return R.reshape(-1, 3), f


def sheet(front, back):
    """A closed slab from two matching grids (rows x cols x 3)."""
    F, B = np.asarray(front, float), np.asarray(back, float)
    m, n = F.shape[:2]
    v = np.vstack([F.reshape(-1, 3), B.reshape(-1, 3)])
    o, f = m * n, []
    for i in range(m - 1):
        for j in range(n - 1):
            a, b, c, d = i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j
            f += [(a, b, c, d), (o + d, o + c, o + b, o + a)]
    rim = [i * n for i in range(m)] + [(m - 1) * n + j for j in range(1, n)] + \
          [i * n + n - 1 for i in range(m - 2, -1, -1)] + [j for j in range(n - 2, 0, -1)]
    for i, a in enumerate(rim):
        b = rim[(i + 1) % len(rim)]
        f.append((a, b, o + b, o + a))
    return v, f
