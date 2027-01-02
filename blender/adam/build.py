"""Builds the whole character: `make()` returns the rig, the meshes, and the meshes that carry expressions."""
import bpy, numpy as np
import head, hair, body, look, rig as R
from lib import *

GROUPS = {"Adam_head": ("skin_face", "lash_", "mouth_lining", "tongue", "teeth", "brow_", "eyeball_", "catchlight_", "skin_ear", "skin_neck", "skin_lid", "blush", "tired", "tear"),
          "Adam_hair": ("hair",), "Adam_arms": ("skin_arm",), "Adam_tee": ("tee",),
          "Adam_overshirt": ("overshirt", "sleeve", "button"), "Adam_chinos": ("chinos",), "Adam_trainers": ("trainer", "skin_ankle")}


def combine(name, parts):
    """Joins parts into one mesh so each garment, and the whole face, is a single object."""
    V = np.vstack([p.v for p in parts])
    C = np.vstack([p.col for p in parts])
    F, M, W, o = [], [], {}, 0
    keys = sorted({k for p in parts for k in p.shapes})
    S = {k: V.copy() for k in keys}
    for p in parts:
        n = len(p.v)
        F += [tuple(i + o for i in f) for f in p.f]
        M += [p.mat] * len(p.f)
        for b, w in p.w.items():
            W.setdefault(b, np.zeros(len(V)))[o:o + n] = np.broadcast_to(w, n)
        for k, s in p.shapes.items():
            S[k][o:o + n] = s
        o += n
    q = Part(name, V, F, M, C, W, S)
    q.alpha = np.concatenate([p.alpha for p in parts])
    return q


def make():
    parts = head.build() + hair.build() + body.build()
    rig = R.build_rig()
    obs = []
    for g, names in GROUPS.items():
        mine = [p for p in parts if p.name.startswith(names) and not (g == "Adam_tee" and p.name.startswith("teeth"))]
        ob = look.to_object(combine(g, mine))
        R.attach(ob, rig)
        obs.append(ob)
    faces = [o for o in obs if o.data.shape_keys]
    return rig, obs, faces


def cached():
    """Like make(), but reuses the last build while the modelling scripts have not changed. For test renders only."""
    import os, hashlib, tempfile
    here = os.path.dirname(os.path.abspath(__file__))
    h = hashlib.sha1(b"".join(open(os.path.join(here, f), "rb").read() for f in ("lib.py", "head.py", "hair.py", "body.py", "build.py", "look.py"))).hexdigest()[:12]
    path = os.path.join(tempfile.gettempdir(), f"adam-{h}.blend")
    if not os.path.exists(path):
        rig, obs, faces = make()
        bpy.data.libraries.write(path, {rig, *obs}, fake_user=True)
        return rig, obs, faces
    with bpy.data.libraries.load(path) as (a, b):
        b.objects = a.objects
    for o in b.objects:
        bpy.context.scene.collection.objects.link(o)
    obs = [bpy.data.objects[g] for g in GROUPS]
    return bpy.data.objects["Adam_rig"], obs, [o for o in obs if o.data.shape_keys]
