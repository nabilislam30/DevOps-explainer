"""The Great Firewall on the night Earth: NASA city lights, a glowing curtain standing along China's
real mainland border (Natural Earth data, blender/assets/china_border.json), and a request arc that
leaves Shanghai for the outside world and stops dead at the wall.

    blender -b --factory-startup --python blender/globe_wall.py -- <out_prefix> <w> <h> <first> <last> [points.json]
"""

import bpy, json, math, os, sys, time
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, RX, RY, F0, F1 = argv[0], int(argv[1]), int(argv[2]), int(argv[3]), int(argv[4])
POINTS = argv[5] if len(argv) > 5 else None
HERE = os.path.dirname(os.path.abspath(__file__))
SHANGHAI = (31.23, 121.47)
FAR = (37.4, -122.1)  # the arc heads out across the Pacific

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RX, RY, 100
sc.render.fps = 30
ee = sc.eevee
ee.taa_render_samples = 32
ee.use_bloom = True
ee.bloom_threshold = 0.6
ee.bloom_intensity = 0.12
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Punchy"


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def unit(lat, lon):
    la, lo = math.radians(lat), math.radians(lon)
    return Vector((math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)))


def emissive(name, col, strength, alpha=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(col), 1)
    b.inputs["Emission Color"].default_value = (*srgb(col), 1)
    b.inputs["Emission Strength"].default_value = strength
    if alpha is not None:
        b.inputs["Alpha"].default_value = alpha
        m.blend_method = "BLEND"
        m.show_transparent_back = True
    return m


# ---------- the Earth (same lat/lon mapping as globe_arc.py) ----------
bpy.ops.mesh.primitive_uv_sphere_add(segments=192, ring_count=96, radius=1)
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
img.image = bpy.data.images.load(os.path.join(HERE, "assets", "earth_lights_dmsp.jpg"))
img.interpolation = "Cubic"
L.new(uv.outputs[0], img.inputs["Vector"])
tint = N.new("ShaderNodeMix")
tint.data_type = "RGBA"
tint.blend_type = "MULTIPLY"
tint.inputs["Factor"].default_value = 1.0
L.new(img.outputs["Color"], tint.inputs[6])
tint.inputs[7].default_value = (*srgb("#FFD9A0"), 1)
emit = N.new("ShaderNodeEmission")
L.new(tint.outputs[2], emit.inputs["Color"])
emit.inputs["Strength"].default_value = 3.2
base = N.new("ShaderNodeBsdfPrincipled")
base.inputs["Base Color"].default_value = (*srgb("#0A1638"), 1)
add = N.new("ShaderNodeAddShader")
L.new(base.outputs[0], add.inputs[0])
L.new(emit.outputs[0], add.inputs[1])
L.new(add.outputs[0], out.inputs["Surface"])
earth.data.materials.append(m)

world = bpy.data.worlds.new("Space")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (*srgb("#03050C"), 1)
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(60), 0, math.radians(200)))
bpy.context.object.data.energy = 0.6

# ---------- the wall along China's mainland border ----------
border = json.load(open(os.path.join(HERE, "assets", "china_border.json")))
border = border[::3]  # plenty of detail at this distance
verts, faces = [], []
H_WALL = 0.06
for i, (la, lo) in enumerate(border):
    p = unit(la, lo)
    verts += [tuple(p * 1.001), tuple(p * (1.001 + H_WALL))]
n = len(border)
for i in range(n):
    a, b = 2 * i, 2 * ((i + 1) % n)
    faces.append((a, b, b + 1, a + 1))
me = bpy.data.meshes.new("Wall")
me.from_pydata(verts, [], faces)
wall = bpy.data.objects.new("Wall", me)
sc.collection.objects.link(wall)
wm = bpy.data.materials.new("WallGlow")
wm.use_nodes = True
wm.blend_method = "BLEND"
wm.show_transparent_back = True
WN_, WL_ = wm.node_tree.nodes, wm.node_tree.links
for nd in list(WN_):
    WN_.remove(nd)
wo = WN_.new("ShaderNodeOutputMaterial")
we = WN_.new("ShaderNodeEmission")
we.inputs["Color"].default_value = (*srgb("#FF4D4D"), 1)
we.inputs["Strength"].default_value = 3.0
wt = WN_.new("ShaderNodeBsdfTransparent")
wmix = WN_.new("ShaderNodeMixShader")
wtc = WN_.new("ShaderNodeTexCoord")
wuv = WN_.new("ShaderNodeSeparateXYZ")
WL_.new(wtc.outputs["Generated"], wuv.inputs[0])
# fade towards the top of the curtain using the vertex height (generated Z works per object bounds poorly), so use a ramp on facing
lw = WN_.new("ShaderNodeLayerWeight")
lw.inputs["Blend"].default_value = 0.6
WL_.new(lw.outputs["Facing"], wmix.inputs["Fac"])
WL_.new(we.outputs[0], wmix.inputs[1])
WL_.new(wt.outputs[0], wmix.inputs[2])
WL_.new(wmix.outputs[0], wo.inputs["Surface"])
wall.data.materials.append(wm)
# a bright line along the top edge
cd = bpy.data.curves.new("WallTop", "CURVE")
cd.dimensions = "3D"
sp = cd.splines.new("POLY")
sp.points.add(n)
for i in range(n + 1):
    la, lo = border[i % n]
    p = unit(la, lo) * (1.001 + H_WALL)
    sp.points[i].co = (p.x, p.y, p.z, 1)
cd.bevel_depth = 0.0012
top = bpy.data.objects.new("WallTop", cd)
sc.collection.objects.link(top)
top.data.materials.append(emissive("WallTopGlow", "#FF8A80", 14))
# grow the wall up at the start
wall.scale = (1, 1, 1)


# ---------- the request arc, stopped at the wall ----------
def inside(lat, lon):
    c = False
    j = len(border) - 1
    for i in range(len(border)):
        yi, xi = border[i]
        yj, xj = border[j]
        if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi + 1e-12) + xi:
            c = not c
        j = i
    return c


pa, pb = unit(*SHANGHAI), unit(*FAR)
omega = math.acos(max(-1, min(1, pa.dot(pb))))
pts, stop = [], None
for i in range(201):
    t = i / 200
    s = (math.sin((1 - t) * omega) * pa + math.sin(t * omega) * pb) / math.sin(omega)
    s = s.normalized()
    la = math.degrees(math.asin(s.z))
    lo = math.degrees(math.atan2(s.y, s.x))
    if stop is None and i > 2 and not inside(la, lo):
        stop = i
    pts.append(s * (1.004 + min(0.055, 0.9 * t)))
stop = stop or 20
pts = pts[: stop + 1]
acd = bpy.data.curves.new("Arc", "CURVE")
acd.dimensions = "3D"
asp = acd.splines.new("POLY")
asp.points.add(len(pts) - 1)
for i, p in enumerate(pts):
    asp.points[i].co = (p.x, p.y, p.z, 1)
acd.bevel_depth = 0.0028
acd.bevel_factor_end = 0
acd.keyframe_insert("bevel_factor_end", frame=108)
acd.bevel_factor_end = 1
acd.keyframe_insert("bevel_factor_end", frame=122)
arc = bpy.data.objects.new("Arc", acd)
sc.collection.objects.link(arc)
arc.data.materials.append(emissive("ArcGlow", "#B7A5FF", 18))
# the impact flash at the wall
hit = pts[-1]
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.012, location=hit)
flash = bpy.context.object
fm = emissive("Flash", "#FF6A5E", 0)
flash.data.materials.append(fm)
fs = fm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
fs.default_value = 0
fs.keyframe_insert("default_value", frame=121)
fs.default_value = 60
fs.keyframe_insert("default_value", frame=125)
fs.default_value = 12
fs.keyframe_insert("default_value", frame=150)
# Shanghai pin
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.008, location=pa * 1.004)
bpy.context.object.data.materials.append(emissive("Pin", "#FFFFFF", 30))

# ---------- camera: East Asia from space, easing in on Shanghai ----------
bpy.ops.object.camera_add()
cam = bpy.context.object
sc.camera = cam
cam.data.lens = 50
look = bpy.data.objects.new("Look", None)
sc.collection.objects.link(look)
trk = cam.constraints.new("TRACK_TO")
trk.target = look
trk.track_axis = "TRACK_NEGATIVE_Z"
trk.up_axis = "UP_Y"
centre = unit(33, 108)
for fr, dist, aim, focus in ((1, 3.3, centre, centre * 0.55), (80, 3.0, centre, centre * 0.7), (150, 1.65, (centre + 2 * pa).normalized(), pa * 0.93)):
    side = aim.cross(Vector((0, 0, 1))).normalized()
    cam.location = aim * dist - Vector((0, 0, 0.25))
    cam.keyframe_insert("location", frame=fr)
    look.location = focus
    look.keyframe_insert("location", frame=fr)

sc.frame_start, sc.frame_end = F0, F1
sc.render.filepath = OUT
if POINTS:
    data = []
    for fr in range(F0, F1 + 1):
        sc.frame_set(fr)
        row = {"frame": fr}
        for key, p in (("shanghai", pa * 1.004), ("hit", hit)):
            c = world_to_camera_view(sc, cam, p)
            row[key] = [round(c.x, 4), round(1 - c.y, 4)]
        data.append(row)
    json.dump(data, open(POINTS, "w"))
t = time.time()
bpy.ops.render.render(animation=True)
print("RENDER_SECONDS", round(time.time() - t, 1), "frames", F1 - F0 + 1)
