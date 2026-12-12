"""Adam's flight home on the night Earth: the whole planet first, then the camera closes in on Europe
while a small airliner flies Istanbul -> London, drawing its route behind it.
City lights: NASA "Earth's City Lights by DMSP, 1994-1995" (public domain, Wikimedia Commons).

    blender -b --factory-startup --python blender/globe_flight.py -- <out_prefix> <w> <h> <first> <last> [points.json] [texture]

The airliner is a generic twin-engine jet in plain white with no airline livery.
"""

import bpy, bmesh, json, math, os, sys, time
from mathutils import Matrix, Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, RX, RY, F0, F1 = argv[0], int(argv[1]), int(argv[2]), int(argv[3]), int(argv[4])
POINTS = argv[5] if len(argv) > 5 and argv[5].endswith(".json") else None
HERE = os.path.dirname(os.path.abspath(__file__))
TEX = argv[6] if len(argv) > 6 else os.path.join(HERE, "assets", "earth_lights_dmsp.jpg")
A = (40.98, 28.82)  # Istanbul Airport
B = (51.47, -0.45)  # Heathrow
FLY = (70, 178)  # the flight, in frames

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RX, RY, 100
sc.render.fps = 30
ee = sc.eevee
ee.taa_render_samples = 24
ee.use_bloom = True
ee.bloom_threshold = 0.6
ee.bloom_intensity = 0.1
ee.bloom_radius = 5
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Punchy"


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def unit(lat, lon):
    la, lo = math.radians(lat), math.radians(lon)
    return Vector((math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)))


def emit_mat(name, col, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(col), 1)
    b.inputs["Emission Color"].default_value = (*srgb(col), 1)
    b.inputs["Emission Strength"].default_value = strength
    return m


def mat(name, col, rough=0.35, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(col), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    return m


# ---------- the Earth: lights mapped by latitude and longitude ----------
bpy.ops.mesh.primitive_uv_sphere_add(segments=256, ring_count=128, radius=1)
earth = bpy.context.object
bpy.ops.object.shade_smooth()
m = bpy.data.materials.new("Earth")
m.use_nodes = True
N, L = m.node_tree.nodes, m.node_tree.links
for n in list(N):
    N.remove(n)
out = N.new("ShaderNodeOutputMaterial")
tc = N.new("ShaderNodeTexCoord")
sep = N.new("ShaderNodeSeparateXYZ")
L.new(tc.outputs["Object"], sep.inputs[0])
lon = N.new("ShaderNodeMath")
lon.operation = "ARCTAN2"
L.new(sep.outputs["Y"], lon.inputs[0])
L.new(sep.outputs["X"], lon.inputs[1])
lat = N.new("ShaderNodeMath")
lat.operation = "ARCSINE"
L.new(sep.outputs["Z"], lat.inputs[0])
u = N.new("ShaderNodeMath")
u.operation = "MULTIPLY_ADD"
L.new(lon.outputs[0], u.inputs[0])
u.inputs[1].default_value = 1 / (2 * math.pi)
u.inputs[2].default_value = 0.5
v = N.new("ShaderNodeMath")
v.operation = "MULTIPLY_ADD"
L.new(lat.outputs[0], v.inputs[0])
v.inputs[1].default_value = 1 / math.pi
v.inputs[2].default_value = 0.5
uv = N.new("ShaderNodeCombineXYZ")
L.new(u.outputs[0], uv.inputs["X"])
L.new(v.outputs[0], uv.inputs["Y"])
img = N.new("ShaderNodeTexImage")
img.image = bpy.data.images.load(TEX)
img.interpolation = "Cubic"
L.new(uv.outputs[0], img.inputs["Vector"])
tint = N.new("ShaderNodeMix")
tint.data_type = "RGBA"
tint.blend_type = "MULTIPLY"
tint.inputs["Factor"].default_value = 1.0
L.new(img.outputs["Color"], tint.inputs[6])
tint.inputs[7].default_value = (*srgb("#FFE2B8"), 1)
# NASA Blue Marble for the land and sea (public domain, "Whole world - land and oceans" on Wikimedia Commons),
# dimmed to a night-time palette, with the city lights glowing on top
day = N.new("ShaderNodeTexImage")
day.image = bpy.data.images.load(os.path.join(HERE, "assets", "earth_day_bluemarble.jpg"))
day.interpolation = "Cubic"
L.new(uv.outputs[0], day.inputs["Vector"])
hsv = N.new("ShaderNodeHueSaturation")
hsv.inputs["Saturation"].default_value = 0.85
hsv.inputs["Value"].default_value = 0.55
L.new(day.outputs["Color"], hsv.inputs["Color"])
cool = N.new("ShaderNodeMix")
cool.data_type = "RGBA"
cool.blend_type = "MULTIPLY"
cool.inputs["Factor"].default_value = 0.6
L.new(hsv.outputs["Color"], cool.inputs[6])
cool.inputs[7].default_value = (*srgb("#6F86C8"), 1)
dayglow = N.new("ShaderNodeEmission")
L.new(cool.outputs[2], dayglow.inputs["Color"])
dayglow.inputs["Strength"].default_value = 0.75
emit = N.new("ShaderNodeEmission")
L.new(tint.outputs[2], emit.inputs["Color"])
emit.inputs["Strength"].default_value = 1.6
base = N.new("ShaderNodeBsdfPrincipled")
L.new(cool.outputs[2], base.inputs["Base Color"])
base.inputs["Roughness"].default_value = 0.7
add = N.new("ShaderNodeAddShader")
add2 = N.new("ShaderNodeAddShader")
L.new(base.outputs[0], add.inputs[0])
L.new(dayglow.outputs[0], add.inputs[1])
L.new(add.outputs[0], add2.inputs[0])
L.new(emit.outputs[0], add2.inputs[1])
L.new(add2.outputs[0], out.inputs["Surface"])
earth.data.materials.append(m)

# atmosphere rim
bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=1.035)
atm = bpy.context.object
bpy.ops.object.shade_smooth()
am = bpy.data.materials.new("Atmosphere")
am.use_nodes = True
am.blend_method = "BLEND"
an, al = am.node_tree.nodes, am.node_tree.links
for n in list(an):
    an.remove(n)
ao = an.new("ShaderNodeOutputMaterial")
lw = an.new("ShaderNodeLayerWeight")
lw.inputs["Blend"].default_value = 0.35
ae = an.new("ShaderNodeEmission")
ae.inputs["Color"].default_value = (*srgb("#4F7DFF"), 1)
ae.inputs["Strength"].default_value = 2.6
tr = an.new("ShaderNodeBsdfTransparent")
mix = an.new("ShaderNodeMixShader")
pw = an.new("ShaderNodeMath")
pw.operation = "POWER"
pw.inputs[1].default_value = 2.2
al.new(lw.outputs["Facing"], pw.inputs[0])
al.new(pw.outputs[0], mix.inputs["Fac"])
al.new(tr.outputs[0], mix.inputs[1])
al.new(ae.outputs[0], mix.inputs[2])
al.new(mix.outputs[0], ao.inputs["Surface"])
atm.data.materials.append(am)

world = bpy.data.worlds.new("Space")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (*srgb("#03050C"), 1)
# a scattering of stars
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(60), 0, math.radians(200)))
bpy.context.object.data.energy = 0.8
import random
random.seed(7)
star_m = emit_mat("Star", "#DDE6FF", 6)
for i in range(260):
    d = Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1))).normalized() * 40
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=random.uniform(0.02, 0.06), location=d)
    bpy.context.object.data.materials.append(star_m)

# ---------- the route ----------
pa, pb = unit(*A), unit(*B)
omega = math.acos(max(-1, min(1, pa.dot(pb))))
NPT = 200


def route(t):
    s = (math.sin((1 - t) * omega) * pa + math.sin(t * omega) * pb) / math.sin(omega)
    return s.normalized() * (1.004 + 0.05 * math.sin(math.pi * t))


cd = bpy.data.curves.new("Arc", "CURVE")
cd.dimensions = "3D"
sp = cd.splines.new("POLY")
sp.points.add(NPT)
for i in range(NPT + 1):
    p = route(i / NPT)
    sp.points[i].co = (p.x, p.y, p.z, 1)
cd.bevel_depth = 0.0022
cd.bevel_resolution = 4
arc = bpy.data.objects.new("Arc", cd)
sc.collection.objects.link(arc)
arc.data.materials.append(emit_mat("ArcGlow", "#B7A5FF", 14))

for i, p in enumerate((pa, pb)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.007, location=p * 1.004)
    bpy.context.object.data.materials.append(emit_mat(f"Pin{i}", "#FFFFFF", 30))


# ---------- a generic twin-engine airliner (nose along +X, up +Z) ----------
def trapezoid(name, root, tip, span, sweep, thick, plane="XY"):
    bm = bmesh.new()
    pts = [(root / 2, 0), (-root / 2, 0), (-sweep - tip / 2, span), (-sweep + tip / 2, span)]
    top, bot = [], []
    for x, y in pts:
        if plane == "XY":
            top.append(bm.verts.new((x, y, thick / 2)))
            bot.append(bm.verts.new((x, y, -thick / 2)))
        else:  # XZ, for the fin
            top.append(bm.verts.new((x, thick / 2, y)))
            bot.append(bm.verts.new((x, -thick / 2, y)))
    bm.faces.new(top)
    bm.faces.new(list(reversed(bot)))
    for i in range(4):
        bm.faces.new((top[i], top[(i + 1) % 4], bot[(i + 1) % 4], bot[i]))
    bm.normal_update()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    return o


plane = bpy.data.objects.new("Airliner", None)
sc.collection.objects.link(plane)
BODY = mat("Body", "#F4F6FA", 0.25, 0.0, coat=0.8)
WINGM = mat("Wing", "#C9CED8", 0.35, 0.2)
# a soft self-glow so the white jet reads against the night side
for _m, _s in ((BODY, 0.9), (WINGM, 0.5)):
    _b = _m.node_tree.nodes["Principled BSDF"]
    _b.inputs["Emission Color"].default_value = _b.inputs["Base Color"].default_value
    _b.inputs["Emission Strength"].default_value = _s
FIN = mat("Fin", "#28407A", 0.3, 0.1, coat=0.6)
ENG = mat("Engine", "#9EA5B2", 0.3, 0.6)
parts = []
bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.055, depth=0.78, rotation=(0, math.radians(90), 0))
parts.append((bpy.context.object, BODY))
bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.055, location=(0.39, 0, 0))
bpy.context.object.scale = (2.2, 1, 1)
parts.append((bpy.context.object, BODY))
bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.055, radius2=0.012, depth=0.26, location=(-0.52, 0, 0.018), rotation=(0, math.radians(-90), 0))
parts.append((bpy.context.object, BODY))
for side in (1, -1):
    w = trapezoid(f"Wing{side}", 0.26, 0.07, 0.5, 0.2, 0.014)
    w.location = (0.03, 0, -0.025)
    w.scale = (1, side, 1)
    parts.append((w, WINGM))
    t = trapezoid(f"Tailplane{side}", 0.12, 0.05, 0.18, 0.08, 0.01)
    t.location = (-0.52, 0, 0.02)
    t.scale = (1, side, 1)
    parts.append((t, WINGM))
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.028, depth=0.13, location=(0.1, side * 0.17, -0.06), rotation=(0, math.radians(90), 0))
    parts.append((bpy.context.object, ENG))
    # navigation lights: red on the left wingtip, green on the right
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.012, location=(-0.17, side * 0.5, -0.02))
    parts.append((bpy.context.object, emit_mat(f"Nav{side}", "#34E07A" if side < 0 else "#FF3B30", 40)))
fin = trapezoid("Fin", 0.2, 0.08, 0.2, 0.14, 0.01, plane="XZ")
fin.location = (-0.5, 0, 0.04)
parts.append((fin, FIN))
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.01, location=(-0.66, 0, 0.27))
parts.append((bpy.context.object, emit_mat("Strobe", "#FFFFFF", 60)))
for o, mm in parts:
    o.data.materials.append(mm)
    for poly in o.data.polygons:
        poly.use_smooth = True
    o.parent = plane
PLANE_SCALE = 0.1
plane.scale = (PLANE_SCALE,) * 3


def ease(x):
    return x * x * (3 - 2 * x)


def flight_t(fr):
    return ease(max(0.0, min(1.0, (fr - FLY[0]) / (FLY[1] - FLY[0]))))


# keyframe the plane and the arc together, every frame, so the trail always ends at the jet
for fr in range(1, 211):
    t = flight_t(fr)
    p = route(t) + route(t).normalized() * 0.012
    ahead = route(min(1.0, t + 0.004)) - route(max(0.0, t - 0.004))
    fwd = ahead.normalized()
    upv = p.normalized()
    side = upv.cross(fwd).normalized()
    upv = fwd.cross(side).normalized()
    rot = Matrix((fwd, side, upv)).transposed().to_euler()
    plane.location = p
    plane.rotation_euler = rot
    plane.keyframe_insert("location", frame=fr)
    plane.keyframe_insert("rotation_euler", frame=fr)
    cd.bevel_factor_end = max(0.0005, t)
    cd.keyframe_insert("bevel_factor_end", frame=fr)
    s = PLANE_SCALE * (0 if fr < FLY[0] - 4 else min(1.0, (fr - (FLY[0] - 4)) / 6))
    if fr > FLY[1] + 6:
        s = PLANE_SCALE * max(0.0, 1 - (fr - FLY[1] - 6) / 8)
    plane.scale = (s, s, s)
    plane.keyframe_insert("scale", frame=fr)

# ---------- camera: the whole planet, then down onto the route, then London ----------
bpy.ops.object.camera_add()
cam = bpy.context.object
sc.camera = cam
cam.data.lens = 50
cam.data.clip_end = 200
look = bpy.data.objects.new("Look", None)
sc.collection.objects.link(look)
trk = cam.constraints.new("TRACK_TO")
trk.target = look
trk.track_axis = "TRACK_NEGATIVE_Z"
trk.up_axis = "UP_Y"
mid = (pa + pb).normalized()
upz = Vector((0, 0, 1))
whole = unit(18, -8)
whole2 = unit(26, 8)
for fr, aim, dist, focus in ((1, whole, 5.4, Vector((0, 0, 0))), (55, whole2, 5.0, Vector((0, 0, 0))),
                             (120, mid, 2.9, mid * 0.75), (178, (mid + pb * 1.4).normalized(), 2.65, (mid * 0.4 + pb * 0.6).normalized() * 0.9),
                             (210, pb, 2.7, pb * 0.93)):  # stop at a Europe-wide view: closer, the 3840px texture goes soft
    side = aim.cross(upz).normalized()
    cam.location = aim * dist - upz * (0.0 if dist > 4 else 0.3)
    cam.keyframe_insert("location", frame=fr)
    look.location = focus
    look.keyframe_insert("location", frame=fr)
for fc in cam.animation_data.action.fcurves:
    for kp in fc.keyframe_points:
        kp.interpolation = "BEZIER"
        kp.easing = "EASE_IN_OUT"

sc.frame_start, sc.frame_end = F0, F1
sc.render.filepath = OUT
if POINTS:
    data = []
    for fr in range(F0, F1 + 1):
        sc.frame_set(fr)
        row = {"frame": fr}
        for key, p in (("from", pa * 1.004), ("to", pb * 1.004), ("plane", plane.matrix_world.translation.copy())):
            c = world_to_camera_view(sc, cam, p)
            row[key] = [round(c.x, 4), round(1 - c.y, 4), c.z > 0]
        data.append(row)
    json.dump(data, open(POINTS, "w"))
if os.environ.get("ANCHORS_ONLY"):
    sys.exit(0)
t0 = time.time()
bpy.context.scene.render.use_overwrite = False  # resumable: skip frames already on disk
bpy.ops.render.render(animation=True)
print("RENDER_SECONDS", round(time.time() - t0, 1), "frames", F1 - F0 + 1)
