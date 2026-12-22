# WHOOP episode: our own glossy "alert swarm" objects, rim-lit on charcoal, rendered in Cycles (Metal on the Mac mini).
# Style language only (dark glossy 3D icons with a thin coloured rim, motion blur, swarm toward camera); the models,
# moves and shots are our own. Rims are red, white, cool grey and teal (no yellow, gold or pink).
#
#   blender -b -P whoop_swarm.py -- <clip> <outdir> [still_frame]
#   clips: swarm (teal/white swarm that clears to an empty centre), whip (red rims whipping past),
#          calm (slow cool-grey drift for the baseline nights), heart (hero heart, pulsing), alert (hero "!", red)
import bpy, math, random, sys, os
from mathutils import Vector, Euler

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["swarm", "/tmp"]
CLIP, OUT = argv[0], argv[1]
STILL = int(argv[2]) if len(argv) > 2 else None
FPS = 30
LEN = {"swarm": 165, "whip": 120, "calm": 180, "heart": 165, "alert": 150,
       "burst": 100, "tunnel": 120, "orbit": 120, "rain": 100, "slam": 90, "strap": 120, "vessel": 150, "ppg": 150}[CLIP]

TEAL = (0.10, 0.85, 0.78)
WHITE = (1.0, 1.0, 1.0)
COOL = (0.55, 0.68, 0.85)
RED = (1.0, 0.10, 0.08)
RIMS = {"swarm": (TEAL, WHITE), "whip": (RED, RED), "calm": (COOL, TEAL), "heart": (TEAL, WHITE), "alert": (RED, WHITE),
        "burst": (TEAL, WHITE), "tunnel": (TEAL, COOL), "orbit": (TEAL, WHITE), "rain": (RED, WHITE), "slam": (RED, WHITE), "strap": (TEAL, COOL), "vessel": (RED, WHITE), "ppg": (TEAL, COOL)}[CLIP]

# ---------------- scene ----------------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, LEN
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("GPU setup failed, CPU", e)
sc.cycles.samples = 32 if CLIP in ("swarm", "whip", "calm", "heart", "alert") else 24
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
sc.render.use_motion_blur = True
sc.render.motion_blur_shutter = {"swarm": 0.9, "whip": 1.0, "calm": 0.5, "heart": 0.5, "alert": 0.8,
                                 "burst": 1.0, "tunnel": 0.9, "orbit": 0.8, "rain": 1.0, "slam": 0.9, "strap": 0.5, "vessel": 0.9, "ppg": 0.5}[CLIP]
sc.view_settings.view_transform = "AgX"
try:
    sc.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    pass

world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.010, 0.011, 0.013, 1)
bg.inputs[1].default_value = 1.0

# ---------------- materials ----------------
def glossy(name, base=0.022, rough=0.16):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (base, base, base * 1.06, 1)
    p.inputs["Metallic"].default_value = 0.35
    p.inputs["Roughness"].default_value = rough
    for k in ("Coat Weight", "Clearcoat"):
        if k in p.inputs:
            p.inputs[k].default_value = 1.0
            break
    if "Coat Roughness" in p.inputs:
        p.inputs["Coat Roughness"].default_value = 0.05
    return m

M_BODY = glossy("body")
M_INSET = glossy("inset", base=0.008, rough=0.32)

# ---------------- geometry ----------------
def poly_curve(name, pts, extrude=0.18, bevel=0.06, closed=True, fill="BOTH", tube=0.0):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "2D" if tube == 0 else "3D"
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for i, (x, y) in enumerate(pts):
        sp.points[i].co = (x, y, 0, 1)
    sp.use_cyclic_u = closed
    if tube:
        cu.bevel_depth = tube
        cu.bevel_resolution = 6
        cu.fill_mode = "FULL"
    else:
        cu.fill_mode = fill
        cu.extrude = extrude
        cu.bevel_depth = bevel
        cu.bevel_resolution = 6
    ob = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(ob)
    return ob

def rounded_poly(corners, r, seg=10):
    """Polygon with filleted corners (corners counter-clockwise)."""
    out = []
    n = len(corners)
    for i in range(n):
        p0, p1, p2 = Vector(corners[i - 1]), Vector(corners[i]), Vector(corners[(i + 1) % n])
        a, b = (p0 - p1).normalized(), (p2 - p1).normalized()
        ang = math.acos(max(-1, min(1, a.dot(b))))
        d = r / math.tan(ang / 2)
        c = p1 + (a + b).normalized() * (r / math.sin(ang / 2))
        s, e = p1 + a * d, p1 + b * d
        a0, a1 = math.atan2(s.y - c.y, s.x - c.x), math.atan2(e.y - c.y, e.x - c.x)
        da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
        for k in range(seg + 1):
            t = a0 + da * k / seg
            out.append((c.x + r * math.cos(t), c.y + r * math.sin(t)))
    return out

def to_mesh(ob):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.ops.object.convert(target="MESH")
    ob = bpy.context.view_layer.objects.active
    bpy.ops.object.shade_smooth()
    return ob

def join(obs, name):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    ob.location = (0, 0, 0)
    return ob

def sphere(r, loc, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=48, ring_count=24)
    o = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    return o

def proto_exclaim():
    bar = to_mesh(poly_curve("bar", rounded_poly([(-0.26, -0.25), (0.26, -0.25), (0.36, 1.55), (-0.36, 1.55)], 0.2), 0.16, 0.09))
    bar.data.materials.append(M_BODY)
    dot = sphere(0.27, (0, -0.75, 0.0), M_BODY)
    dot.scale = (1, 1, 0.75)
    return join([bar, dot], "exclaim")

def proto_triangle():
    tri = to_mesh(poly_curve("tri", rounded_poly([(-1.25, -0.95), (1.25, -0.95), (0, 1.25)], 0.32), 0.17, 0.1))
    tri.data.materials.append(M_BODY)
    bar = to_mesh(poly_curve("tbar", rounded_poly([(-0.09, -0.15), (0.09, -0.15), (0.13, 0.62), (-0.13, 0.62)], 0.07), 0.05, 0.03))
    bar.location.z = 0.27
    bar.data.materials.append(M_INSET)
    dot = sphere(0.11, (0, -0.42, 0.27), M_INSET)
    return join([tri, bar, dot], "triangle")

def proto_envelope():
    body = to_mesh(poly_curve("env", rounded_poly([(-1.3, -0.85), (1.3, -0.85), (1.3, 0.85), (-1.3, 0.85)], 0.24), 0.16, 0.09))
    body.data.materials.append(M_BODY)
    flap = to_mesh(poly_curve("flap", [(-1.05, 0.62), (0, -0.12), (1.05, 0.62)], closed=False, tube=0.055))
    flap.location.z = 0.27
    flap.data.materials.append(M_INSET)
    return join([body, flap], "envelope")

def proto_pin(icon):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=64, ring_count=32)
    p = bpy.context.active_object
    for v in p.data.vertices:
        # teardrop: the lower half becomes a rounded cone to a point
        if v.co.y < 0:
            t = min(0.999, -v.co.y)
            r = math.sqrt(max(1e-6, 1 - t * t))
            k = (1 - t) ** 0.85 / r
            v.co.x *= k
            v.co.z *= k * 0.62
            v.co.y = -t * 1.35
        else:
            v.co.z *= 0.62
    bpy.ops.object.shade_smooth()
    p.data.materials.append(M_BODY)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.5, depth=0.1, location=(0, 0.05, 0.6), vertices=64)
    d = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    d.data.materials.append(M_INSET)
    parts = [p, d]
    if icon == "calendar":
        c = to_mesh(poly_curve("cal", rounded_poly([(-0.26, -0.22), (0.26, -0.22), (0.26, 0.22), (-0.26, 0.22)], 0.06), 0.03, 0.02))
        c.location = (0, 0.03, 0.66)
        c.data.materials.append(M_BODY)
        parts.append(c)
    elif icon == "search":
        bpy.ops.mesh.primitive_torus_add(major_radius=0.17, minor_radius=0.045, location=(-0.04, 0.1, 0.67))
        t = bpy.context.active_object
        t.data.materials.append(M_BODY)
        h = to_mesh(poly_curve("handle", [(0.08, -0.03), (0.24, -0.2)], closed=False, tube=0.045))
        h.location.z = 0.67
        h.data.materials.append(M_BODY)
        parts += [t, h]
    else:  # thumbs-down, simplified to a rounded mitten shape pointing down
        th = to_mesh(poly_curve("thumb", rounded_poly([(-0.22, 0.25), (0.18, 0.25), (0.18, -0.08), (0.02, -0.3), (-0.22, -0.05)], 0.07), 0.03, 0.02))
        th.location = (0, 0.05, 0.66)
        th.data.materials.append(M_BODY)
        parts.append(th)
    return join(parts, "pin_" + icon)

def proto_heart():
    pts = []
    for i in range(160):
        t = 2 * math.pi * i / 160
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x / 13.0, y / 13.0))
    # extrude only (a curve bevel spikes at the cusp), then a mesh bevel rounds the edges
    h = to_mesh(poly_curve("heart", pts, 0.3, 0.0))
    bv = h.modifiers.new("bv", "BEVEL")
    bv.width = 0.12
    bv.segments = 6
    bv.limit_method = "ANGLE"
    bpy.ops.object.modifier_apply(modifier="bv")
    bpy.ops.object.shade_smooth()
    h.data.materials.append(M_BODY)
    return join([h], "heart")

PROTOS = [proto_exclaim(), proto_triangle(), proto_envelope(), proto_pin("calendar"), proto_pin("search"), proto_pin("thumb"), proto_heart()]
HEART = PROTOS[-1]
for p in PROTOS:
    p.hide_render = True
    p.hide_viewport = True
    p.location = (0, -500, 0)

# ---------------- camera + light ----------------
cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 40
cam = bpy.data.objects.new("cam", cam_data)
bpy.context.collection.objects.link(cam)
sc.camera = cam
cam.location = (0, 0, 0)
cam.rotation_euler = Euler((math.radians(90), 0, 0))  # looks along +Y

def area(name, loc, color, power, size, target=(0, 18, 0)):
    L = bpy.data.lights.new(name, "AREA")
    L.color = color
    L.energy = power
    L.size = size
    o = bpy.data.objects.new(name, L)
    bpy.context.collection.objects.link(o)
    o.location = loc
    d = Vector(target) - Vector(loc)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return o

# rims from behind the action on both sides, a faint cool key from the front-top
area("rimL", (-14, 42, 6), RIMS[0], 40000, 10, (0, 12, 0))
area("rimR", (14, 40, -5), RIMS[1], 42000, 10, (0, 12, 0))
area("rimT", (0, 34, 16), RIMS[0], 9000, 14, (0, 12, 0))
area("key", (3, -4, 9), (0.75, 0.82, 1.0), 2600, 8, (0, 14, 0))

# ---------------- animation helpers ----------------
rng = random.Random({"swarm": 11, "whip": 23, "calm": 5, "heart": 7, "alert": 3,
                     "burst": 31, "tunnel": 37, "orbit": 41, "rain": 43, "slam": 47, "strap": 53, "vessel": 59, "ppg": 61}[CLIP])

def inst(proto, name):
    o = bpy.data.objects.new(name, proto.data)
    bpy.context.collection.objects.link(o)
    return o

def bake(o, fn):
    """fn(frame) -> (loc, rot, scale); written as linear keys on every frame (sub-frames interpolate for blur)."""
    data = [fn(f) for f in range(0, LEN + 2)]
    o.location, o.rotation_euler, o.scale = data[0]
    for path in ("location", "rotation_euler", "scale"):
        o.keyframe_insert(path, frame=0)
    ad = o.animation_data
    try:
        fcs = ad.action.fcurves
        list(fcs)
    except Exception:
        from bpy_extras import anim_utils
        fcs = anim_utils.action_get_channelbag_for_slot(ad.action, ad.action_slot).fcurves
    for fc in fcs:
        path, idx = fc.data_path, fc.array_index
        fc.keyframe_points.add(len(data) - 1)
        co = []
        for f, (loc, rot, scl) in enumerate(data):
            v = {"location": loc, "rotation_euler": rot, "scale": scl}[path][idx]
            co += [f, v]
        fc.keyframe_points.foreach_set("co", co)
        for k in fc.keyframe_points:
            k.interpolation = "LINEAR"
        fc.update()

def face(f, ph, amp=0.55, roll=0.0, full=False):
    """Euler that keeps the icon's front towards the lens (+Z of the model turned to -Y), with a wobble and roll.
    full=True tumbles freely instead."""
    if full:
        return (ph + 0.09 * f, ph * 1.7 + 0.06 * f, ph * 0.4 + 0.07 * f)
    return (math.pi / 2 + amp * math.sin(0.05 * f + ph), ph * 2 + roll * f, amp * 1.1 * math.sin(0.043 * f + ph * 1.9))

def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)

objs = []
ALERTS = PROTOS[:6]

if CLIP == "swarm":
    # objects stream toward the lens and tumble; from frame 118 the centre clears outward to leave room for a line of text
    N = 150
    for i in range(N):
        pr = rng.choice(ALERTS + [HEART] * 0)
        o = inst(pr, f"s{i}")
        y0 = rng.uniform(25, 90)
        v = rng.uniform(0.22, 0.45)
        a = rng.uniform(0, 2 * math.pi)
        rad = rng.uniform(0.25, 1.0) ** 0.7
        x0, z0 = math.cos(a) * rad * 9, math.sin(a) * rad * 15
        ax = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))).normalized()
        spin = rng.uniform(0.02, 0.08)
        r0 = Euler((rng.uniform(0, 6.3), rng.uniform(0, 6.3), rng.uniform(0, 6.3)))
        s = rng.uniform(0.65, 1.25)

        def fn(f, y0=y0, v=v, x0=x0, z0=z0, ax=ax, spin=spin, r0=r0, s=s, a=a):
            y = y0 - v * f * (1 + 0.006 * f)
            push = ease((f - 112) / 40.0) ** 1.6 * 26
            x = x0 + math.cos(a) * push
            z = z0 + math.sin(a) * push * 1.25
            if y < 1.2:
                y = 1.2 - (1.2 - y) * 0.3
            rot = face(f, r0[0], 0.6, (spin - 0.05) * 0.6, full=spin > 0.068)
            return (x, y, z), rot, (s, s, s)
        bake(o, fn)

elif CLIP == "whip":
    N = 46
    for i in range(N):
        o = inst(rng.choice(ALERTS), f"w{i}")
        y = rng.uniform(5, 30)
        z = rng.uniform(-1, 1) * y * 0.75
        t0 = rng.uniform(-30, LEN - 10)
        dirn = rng.choice([-1, 1])
        sp = rng.uniform(0.5, 1.1) * (y * 0.06 + 0.4)
        ax = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))).normalized()
        s = rng.uniform(0.8, 1.3)

        def fn(f, y=y, z=z, t0=t0, dirn=dirn, sp=sp, ax=ax, s=s):
            x = dirn * (-y * 0.9 + sp * (f - t0))
            rot = face(f * 3, ax.x * 3, 0.7, dirn * -0.02)
            return (x, y, z + 0.02 * (f - t0)), rot, (s, s, s)
        bake(o, fn)

elif CLIP == "calm":
    N = 26
    for i in range(N):
        o = inst(rng.choice(PROTOS), f"c{i}")
        x0, y0, z0 = rng.uniform(-9, 9), rng.uniform(16, 50), rng.uniform(-15, 15)
        if abs(x0) < 3 and abs(z0) < 5:
            x0 += 6 * (1 if x0 >= 0 else -1)
        ax = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))).normalized()
        dr = Vector((rng.uniform(-1, 1), rng.uniform(-0.6, 0.2), rng.uniform(-1, 1))) * 0.02
        s = rng.uniform(0.7, 1.1)

        def fn(f, x0=x0, y0=y0, z0=z0, ax=ax, dr=dr, s=s):
            return (x0 + dr.x * f, y0 + dr.y * f, z0 + dr.z * f + 0.25 * math.sin(f * 0.03 + x0)), face(f * 0.5, x0, 0.5, 0.002), (s, s, s)
        bake(o, fn)
    cam_data.dof.use_dof = True
    cam_data.dof.focus_distance = 24
    cam_data.dof.aperture_fstop = 2.0

elif CLIP in ("heart", "alert"):
    hero = inst(HEART if CLIP == "heart" else PROTOS[0], "hero")
    hs = 2.3 if CLIP == "heart" else 2.0

    def hfn(f):
        if CLIP == "heart":
            beat = f % 26  # about 70 beats a minute, an illustration
            pulse = 1 + 0.07 * math.exp(-beat / 3.5) + 0.035 * math.exp(-max(0, beat - 7) / 3.0) * (beat >= 7)
            return (0, 16 - 0.012 * f, 0.4), (math.pi / 2 + math.radians(6 * math.sin(f * 0.02)), 0, math.radians(26 * math.sin(f * 0.018))), (hs * pulse,) * 3
        k = ease(f / 45.0)
        y = 60 - 44 * k
        wob = (1 - k) * 2.6
        return (0, y, 0.6), (math.pi / 2 + wob * 1.4, wob * 2.3, wob * 0.9 + math.radians(12 * math.sin(f * 0.03)) * k), (hs,) * 3
    bake(hero, hfn)
    for i in range(30):
        o = inst(rng.choice(ALERTS), f"b{i}")
        y = rng.uniform(26, 70)
        a = rng.uniform(0, 2 * math.pi)
        rr = rng.uniform(6, 16)
        ax = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))).normalized()
        sp = rng.uniform(0.04, 0.12) * (1.6 if CLIP == "alert" else 1)
        s = rng.uniform(0.7, 1.1)

        def fn(f, y=y, a=a, rr=rr, ax=ax, sp=sp, s=s):
            yy = y - sp * f * 4
            return (math.cos(a) * rr, yy, math.sin(a) * rr * 1.4), face(f, a, 0.6, sp * 0.2), (s,) * 3
        bake(o, fn)
    cam_data.dof.use_dof = True
    cam_data.dof.focus_distance = 16
    cam_data.dof.aperture_fstop = 2.4

elif CLIP == "burst":
    # a tight knot of alerts that blows apart towards the lens
    for i in range(110):
        o = inst(rng.choice(PROTOS), f"u{i}")
        d = Vector((rng.uniform(-1, 1), rng.uniform(-1.2, 0.2), rng.uniform(-1, 1))).normalized()
        p0 = Vector((0, 34, 0)) + d * rng.uniform(0.2, 2.5)
        v = rng.uniform(0.35, 1.3)
        ph = rng.uniform(0, 6.3)
        s0 = rng.uniform(0.6, 1.2)

        def fn(f, d=d, p0=p0, v=v, ph=ph, s0=s0):
            t = max(0.0, f - 10)
            k = t * v * (1.0 - 0.0035 * t)
            p = p0 + d * k * 1.15 + Vector((0, -0.18 * t, 0))
            sh = 0.03 * max(0, 10 - f) * math.sin(f * 2.1 + ph)
            return (p.x + sh, p.y, p.z + sh), face(f * 2.2, ph, 0.9, 0.0, full=ph > 4.4), (s0,) * 3
        bake(o, fn)

elif CLIP == "tunnel":
    # flying down a spiral corridor of alerts
    for i in range(170):
        o = inst(rng.choice(PROTOS), f"t{i}")
        y0 = rng.uniform(4, 230)
        a0 = rng.uniform(0, 2 * math.pi)
        rr = rng.uniform(4.2, 8.5)
        ph = rng.uniform(0, 6.3)
        s0 = rng.uniform(0.7, 1.2)

        def fn(f, y0=y0, a0=a0, rr=rr, ph=ph, s0=s0):
            y = y0 - 1.45 * f
            a = a0 + 0.012 * f + y * 0.03
            return (math.cos(a) * rr, y, math.sin(a) * rr * 1.5), face(f, ph, 0.5, 0.01), (s0,) * 3
        bake(o, fn)
    cam.animation_data_create()
    cam.rotation_euler = Euler((math.radians(90), 0, 0))
    cam.keyframe_insert("rotation_euler", frame=1)
    cam.rotation_euler = Euler((math.radians(90), math.radians(35), 0))
    cam.keyframe_insert("rotation_euler", frame=LEN)

elif CLIP == "orbit":
    hero = inst(HEART, "hero")

    def hfn(f):
        beat = f % 22
        pulse = 1 + 0.09 * math.exp(-beat / 3.0)
        return (0, 17, 0.3), (math.pi / 2, 0, math.radians(18 * math.sin(f * 0.03))), (2.0 * pulse,) * 3
    bake(hero, hfn)
    for i in range(34):
        o = inst(rng.choice(ALERTS), f"o{i}")
        a0 = 2 * math.pi * i / 34 + rng.uniform(-0.08, 0.08)
        rr = rng.uniform(5.6, 7.4)
        lift = rng.uniform(-0.6, 0.6)
        ph = rng.uniform(0, 6.3)

        def fn(f, a0=a0, rr=rr, lift=lift, ph=ph):
            a = a0 + 0.055 * f
            x, yy = math.cos(a) * rr, math.sin(a) * rr
            # ring tilted towards the lens so it sweeps in front of and behind the heart
            return (x, 17 + yy * 0.9, yy * 0.42 + lift + math.sin(a * 3 + ph) * 0.3), face(f * 2, ph, 0.7, 0.03), (0.62,) * 3
        bake(o, fn)
    cam_data.dof.use_dof = True
    cam_data.dof.focus_distance = 17
    cam_data.dof.aperture_fstop = 2.8
    area("heroKey", (-6, 4, 7), (0.8, 0.9, 1.0), 2600, 6, (0, 17, 0))

elif CLIP == "rain":
    # red alerts pouring down past the lens
    for i in range(120):
        o = inst(rng.choice(ALERTS), f"r{i}")
        y = rng.uniform(6, 45)
        x = rng.uniform(-1, 1) * y * 0.5
        z0 = rng.uniform(0.5, 2.6) * y * 0.9
        v = rng.uniform(0.25, 0.5) * (y * 0.04 + 0.5)
        ph = rng.uniform(0, 6.3)
        s0 = rng.uniform(0.7, 1.3)

        def fn(f, y=y, x=x, z0=z0, v=v, ph=ph, s0=s0):
            return (x + math.sin(f * 0.05 + ph) * 0.4, y, z0 - v * f * 3.2), face(f * 2.5, ph, 0.8, 0.02, full=ph > 4.8), (s0,) * 3
        bake(o, fn)

elif CLIP == "slam":
    hero = inst(PROTOS[0], "hero")

    def hfn(f):
        k = min(1.0, f / 14.0)
        y = 140 - 131 * (1 - (1 - k) ** 3)
        wob = math.exp(-max(0, f - 14) / 6.0) * math.sin(max(0, f - 14) * 1.3) * (f > 14)
        return (0, y, 0.4), (math.pi / 2 + wob * 0.25, 0, wob * 0.18), (1.9 + 0.25 * wob,) * 3
    bake(hero, hfn)
    for i in range(70):
        o = inst(rng.choice(ALERTS), f"k{i}")
        a = rng.uniform(0, 2 * math.pi)
        v = rng.uniform(0.4, 1.4)
        y0 = rng.uniform(12, 20)
        ph = rng.uniform(0, 6.3)
        s0 = rng.uniform(0.45, 0.85)

        def fn(f, a=a, v=v, y0=y0, ph=ph, s0=s0):
            t = max(0, f - 13)
            r = 0.3 + v * t * (1 - 0.006 * t)
            vis = s0 if f >= 13 else 0.001
            return (math.cos(a) * r, y0 - 0.15 * t, math.sin(a) * r * 1.4), face(f * 3, ph, 1.0, 0.04, full=True), (vis,) * 3
        bake(o, fn)
    # the camera takes the hit
    cam.animation_data_create()
    for f in range(0, LEN + 2):
        d = math.exp(-max(0, f - 14) / 5.0) * (f >= 14)
        cam.location = (0.25 * d * math.sin(f * 2.7), 0, 0.25 * d * math.cos(f * 3.3))
        cam.keyframe_insert("location", frame=f)

elif CLIP == "strap":
    # a generic fitness band (no branding): ring strap, sensor pod, teal sensor LEDs underneath
    bpy.ops.mesh.primitive_torus_add(major_radius=1.7, minor_radius=0.2, major_segments=96, minor_segments=24)
    band = bpy.context.active_object
    band.scale = (1, 1, 3.2)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth()
    band.data.materials.append(glossy("band", base=0.03, rough=0.42))
    pod = to_mesh(poly_curve("pod", rounded_poly([(-0.62, -0.95), (0.62, -0.95), (0.62, 0.95), (-0.62, 0.95)], 0.36), 0.42, 0.16))
    pod.data.materials.append(M_BODY)
    pod.rotation_euler = Euler((math.radians(-90), 0, 0))
    pod.location = (0, 1.62, 0)
    led = bpy.data.materials.new("led")
    led.use_nodes = True
    em = led.node_tree.nodes["Principled BSDF"]
    em.inputs["Base Color"].default_value = (0, 0, 0, 1)
    em.inputs["Emission Color"].default_value = (*TEAL, 1)
    em.inputs["Emission Strength"].default_value = 40
    leds = []
    for (lx, lz) in [(-0.22, -0.35), (0.22, -0.35), (-0.22, 0.35), (0.22, 0.35), (0, 0)]:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.085, location=(lx, 1.34, lz), segments=24, ring_count=12)
        l = bpy.context.active_object
        l.data.materials.append(led)
        leds.append(l)
    glow = bpy.data.lights.new("glow", "POINT")
    glow.color = TEAL
    glow.energy = 120
    glow.shadow_soft_size = 0.4
    gl = bpy.data.objects.new("glow", glow)
    bpy.context.collection.objects.link(gl)
    gl.location = (0, 0.9, 0)
    strap = join([band, pod] + leds, "strap")
    gl.parent = strap
    gl.location = (0, 0.9, 0)

    def sfn(f):
        return (0, 15.5 - 0.03 * f, 0.2), (math.radians(70) + math.radians(14 * math.sin(f * 0.03)), 0, math.radians(200) + 0.035 * f), (1.35,) * 3
    bake(strap, sfn)
    for i in range(20):
        o = inst(rng.choice(PROTOS), f"g{i}")
        x0, y0, z0 = rng.uniform(-12, 12), rng.uniform(26, 55), rng.uniform(-18, 18)
        ph = rng.uniform(0, 6.3)

        def fn(f, x0=x0, y0=y0, z0=z0, ph=ph):
            return (x0, y0 - 0.08 * f, z0 + 0.3 * math.sin(f * 0.04 + ph)), face(f, ph, 0.5, 0.003), (0.9,) * 3
        bake(o, fn)
    cam_data.dof.use_dof = True
    cam_data.dof.focus_distance = 15
    cam_data.dof.aperture_fstop = 2.2

elif CLIP in ("vessel", "ppg"):
    # red blood cells: biconcave discs (Evans-Fung profile), deep red, glossy with a little subsurface (no pink)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=48, ring_count=32)
    rbc = bpy.context.active_object
    for v in rbc.data.vertices:
        r = min(0.999, math.hypot(v.co.x, v.co.y))
        t = 0.5 * math.sqrt(1 - r * r) * (0.21 + 2.0 * r * r - 1.12 * r ** 4)
        v.co.z = t if v.co.z >= 0 else -t
    bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new("rbc")
    m.use_nodes = True
    pb = m.node_tree.nodes["Principled BSDF"]
    pb.inputs["Base Color"].default_value = (0.85, 0.015, 0.012, 1)
    pb.inputs["Roughness"].default_value = 0.28
    for k, val in (("Subsurface Weight", 0.25), ("Coat Weight", 0.6)):
        if k in pb.inputs:
            pb.inputs[k].default_value = val
    if "Subsurface Radius" in pb.inputs:
        pb.inputs["Subsurface Radius"].default_value = (0.6, 0.05, 0.05)
    rbc.data.materials.append(m)
    rbc.hide_render = True
    rbc.location = (0, -500, 0)

    def beat(f, period=26):
        b = f % period
        return math.exp(-b / 4.0) + 0.45 * math.exp(-max(0, b - 8) / 4.0) * (b >= 8)

    def wall_mat(name, base, alpha=1.0):
        w = bpy.data.materials.new(name)
        w.use_nodes = True
        nt = w.node_tree
        p = nt.nodes["Principled BSDF"]
        p.inputs["Base Color"].default_value = (*base, 1)
        p.inputs["Roughness"].default_value = 0.3
        if "Coat Weight" in p.inputs:
            p.inputs["Coat Weight"].default_value = 0.15 if name == "wall" else 0.8
        if name == "wall":
            p.inputs["Roughness"].default_value = 0.5
        tex = nt.nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = 6
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.35
        nt.links.new(tex.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], p.inputs["Normal"])
        if alpha < 1:
            p.inputs["Alpha"].default_value = alpha
            if "Transmission Weight" in p.inputs:
                p.inputs["Transmission Weight"].default_value = 0.6
        return w

if CLIP == "vessel":
    # flying down an artery: cells surge towards the lens on every heartbeat
    bpy.ops.mesh.primitive_cylinder_add(radius=7.5, depth=400, vertices=96, location=(0, 190, 0), rotation=(math.radians(90), 0, 0))
    tube = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    tube.data.materials.append(wall_mat("wall", (0.03, 0.0, 0.0)))
    for i in range(240):
        o = inst(rbc, f"c{i}")
        y0 = rng.uniform(2, 260)
        a = rng.uniform(0, 2 * math.pi)
        rr = rng.uniform(0.0, 1.0) ** 0.6 * 5.6
        ph = rng.uniform(0, 6.3)
        s0 = rng.uniform(0.85, 1.15)

        def fn(f, y0=y0, a=a, rr=rr, ph=ph, s0=s0):
            # distance travelled: steady flow plus a surge on each beat
            d = 0.9 * f + sum(2.2 * beat(k) for k in range(0, f + 1)) * 0.5
            y = (y0 - d) % 260 + 1.0
            return (math.cos(a + 0.004 * f) * rr, y, math.sin(a + 0.004 * f) * rr * 1.2), (ph + 0.05 * f, ph * 1.3 + 0.03 * f, ph * 0.7), (s0,) * 3
        bake(o, fn)
    for (y, c, e) in [(18, (1.0, 0.04, 0.02), 1400), (60, RED, 9000), (140, (1.0, 0.04, 0.02), 11000), (230, RED, 22000)]:
        L = bpy.data.lights.new(f"p{y}", "POINT")
        L.color = c
        L.energy = e
        L.shadow_soft_size = 3
        lo = bpy.data.objects.new(f"p{y}", L)
        bpy.context.collection.objects.link(lo)
        lo.location = (0, y, 0)
    for (y, x, z) in [(25, -5.5, 3), (75, 5.5, -3), (130, -5, -3), (190, 5, 3)]:
        L = bpy.data.lights.new(f"cy{y}", "POINT")
        L.color = (0.1, 0.85, 1.0)
        L.energy = 600
        L.shadow_soft_size = 1.5
        lo = bpy.data.objects.new(f"cy{y}", L)
        bpy.context.collection.objects.link(lo)
        lo.location = (x, y, z)
    cam_data.lens = 24
    cam.animation_data_create()
    for f in range(0, LEN + 2):
        b = beat(f)
        cam.location = (0.15 * b * math.sin(f * 1.7), 0, 0.15 * b * math.cos(f * 2.3))
        cam.rotation_euler = Euler((math.radians(90), math.radians(f * 0.25), 0))
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)

elif CLIP == "ppg":
    # cutaway of the wrist: the sensor pod on top, green light going in, a pulsing vessel full of cells
    GREEN = (0.05, 1.0, 0.32)
    # skin: a dark glassy slab with a teal rim (stylised, not skin-coloured)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 22, -2.2))
    slab = bpy.context.active_object
    slab.scale = (30, 6, 7.5)
    bv = slab.modifiers.new("b", "BEVEL")
    bv.width = 0.25
    bv.segments = 4
    slab.data.materials.append(glossy("skin", base=0.0, rough=0.22))
    slab.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.02, 0.07, 0.22, 1)
    # the vessel, running left-right, wall slightly see-through
    bpy.ops.mesh.primitive_cylinder_add(radius=1.25, depth=34, vertices=64, location=(0, 18.6, -3.0), rotation=(0, math.radians(90), 0))
    ves = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    ves.data.materials.append(wall_mat("vwall", (0.18, 0.006, 0.008), alpha=0.45))

    def vfn(f):
        k = 1 + 0.14 * beat(f)
        return (0, 18.6, -3.0), (0, math.radians(90), 0), (k, k, 1)
    bake(ves, vfn)
    for i in range(90):
        o = inst(rbc, f"v{i}")
        x0 = rng.uniform(-17, 17)
        a = rng.uniform(0, 2 * math.pi)
        rr = rng.uniform(0, 0.75)
        ph = rng.uniform(0, 6.3)

        def fn(f, x0=x0, a=a, rr=rr, ph=ph):
            d = 0.05 * f + sum(0.16 * beat(k) for k in range(0, f + 1))
            x = (x0 + d + 17) % 34 - 17
            return (x, 18.6 + math.cos(a) * rr, -3.0 + math.sin(a) * rr), (ph + 0.04 * f, ph, ph * 0.5 + 0.03 * f), (0.42,) * 3
        bake(o, fn)
    # sensor pod sitting on the skin
    pod = to_mesh(poly_curve("pod", rounded_poly([(-3.2, -0.7), (3.2, -0.7), (3.2, 0.7), (-3.2, 0.7)], 0.6), 1.6, 0.25))
    pod.data.materials.append(M_BODY)
    pod.rotation_euler = Euler((math.radians(90), 0, 0))
    pod.location = (0, 18.9, 2.75)
    # LED beams in (green) and the light coming back to the photodiodes (dimmer, dips on each beat)
    def beam(name, x0, x1, power, down=True):
        bm = bpy.data.materials.new(name)
        bm.use_nodes = True
        nt = bm.node_tree
        for n in list(nt.nodes):
            if n.type == "BSDF_PRINCIPLED":
                nt.nodes.remove(n)
        out = [n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"][0]
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = (*GREEN, 1)
        em.inputs["Strength"].default_value = power
        tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        # soft edges: brighter in the core, fading at grazing angles
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        lw.inputs["Blend"].default_value = 0.6
        mix = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(lw.outputs["Facing"], mix.inputs["Fac"])
        nt.links.new(em.outputs[0], mix.inputs[1])
        nt.links.new(tr.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs["Surface"])
        top, bot = Vector((x0, 17.2, 2.05)), Vector((x1, 18.0, -2.2))
        mid = (top + bot) / 2
        d = bot - top
        bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.06 if down else 0.45, radius2=0.45 if down else 0.06, depth=d.length, location=mid)
        ob = bpy.context.active_object
        ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        bpy.ops.object.shade_smooth()
        ob.data.materials.append(bm)
        return em
    ems_in = [beam("in1", -1.4, -0.9, 7), beam("in2", -0.7, -0.3, 7), beam("in3", 0.0, 0.3, 7)]
    ems_out = [beam("out1", 0.9, 0.5, 4, down=False), beam("out2", 1.6, 1.1, 4, down=False)]
    for em in ems_out:
        for f in range(0, LEN + 2):
            em.inputs["Strength"].default_value = 5.0 - 3.5 * beat(f)
            em.inputs["Strength"].keyframe_insert("default_value", frame=f)
    for x in (-1.4, -0.7, 0.0, 0.9, 1.6):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.16, location=(x, 17.15, 2.0), segments=16, ring_count=8)
        d = bpy.context.active_object
        d.data.materials.append(M_INSET)
    gl = bpy.data.lights.new("g", "POINT")
    gl.color = GREEN
    gl.energy = 900
    glo = bpy.data.objects.new("g", gl)
    bpy.context.collection.objects.link(glo)
    glo.location = (-0.3, 17.6, -1.4)
    # colour: cyan from the left, violet from the right
    area("cyanL", (-9, 12, 4), (0.1, 0.85, 1.0), 2600, 6, (0, 18.5, -1))
    area("violetR", (9, 12, -2), (0.45, 0.25, 1.0), 2600, 6, (0, 18.5, -2))
    cam_data.lens = 50
    cam.animation_data_create()
    for f in (0, LEN):
        k = f / LEN
        cam.location = (-1.2 + 2.4 * k, 0, 0.2 - 0.6 * k)
        cam.keyframe_insert("location", frame=f)
    cam_data.dof.use_dof = True
    cam_data.dof.focus_distance = 18
    cam_data.dof.aperture_fstop = 3.2

# ---------------- vivid grade + bloom (blood shots) ----------------
if CLIP in ("vessel", "ppg"):
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = 0.35 if CLIP == "ppg" else -0.1
    if CLIP == "ppg":
        world.node_tree.nodes["Background"].inputs[0].default_value = (0.008, 0.014, 0.04, 1)
if CLIP in ("vessel", "ppg") and not os.environ.get("WHOOP_NO_BLOOM"):  # the compositor needs a GPU
    tree = bpy.data.node_groups.new("comp", "CompositorNodeTree")
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = tree.nodes.new("CompositorNodeRLayers")
    gl2 = tree.nodes.new("CompositorNodeGlare")
    gl2.inputs["Type"].default_value = "Bloom"
    gl2.inputs["Threshold"].default_value = 0.55
    gl2.inputs["Strength"].default_value = 0.9
    gl2.inputs["Size"].default_value = 0.6
    out = tree.nodes.new("NodeGroupOutput")
    tree.links.new(rl.outputs["Image"], gl2.inputs["Image"])
    tree.links.new(gl2.outputs["Image"], out.inputs[0])
    sc.compositing_node_group = tree

# ---------------- output ----------------
os.makedirs(OUT, exist_ok=True)
if STILL is not None:
    sc.frame_set(STILL)
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = os.path.join(OUT, f"{CLIP}_still_{STILL}.png")
    bpy.ops.render.render(write_still=True)
else:
    ims = sc.render.image_settings
    if hasattr(ims, "media_type"):
        ims.media_type = "VIDEO"
    ims.file_format = "FFMPEG"
    sc.render.ffmpeg.format = "MPEG4"
    sc.render.ffmpeg.codec = "H264"
    sc.render.ffmpeg.constant_rate_factor = "PERC_LOSSLESS"
    sc.render.ffmpeg.ffmpeg_preset = "GOOD"
    sc.render.filepath = os.path.join(OUT, f"whoop_{CLIP}.mp4")
    sc.render.use_file_extension = False
    bpy.ops.render.render(animation=True)
