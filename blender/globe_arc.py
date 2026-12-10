"""Night Earth with a flight arc, built on NASA's city-lights map (public domain,
"Earth's City Lights by DMSP, 1994-1995" on Wikimedia Commons, in blender/assets/).

    blender -b --factory-startup --python blender/globe_arc.py -- <out_prefix> <w> <h> <first> <last> <from_lat> <from_lon> <to_lat> <to_lon> [points.json]

The arc grows from the first point to the second; the camera drifts over the route and pushes in
on the destination. If a JSON path is given, the screen position (0..1) of both ends is written
for every frame, so Remotion can pin labels to them.
"""

import bpy, json, math, os, sys, time
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, RX, RY, F0, F1 = argv[0], int(argv[1]), int(argv[2]), int(argv[3]), int(argv[4])
A = (float(argv[5]), float(argv[6]))
B = (float(argv[7]), float(argv[8]))
POINTS = argv[9] if len(argv) > 9 else None
HERE = os.path.dirname(os.path.abspath(__file__))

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


# ---------- the Earth: lights from the NASA map, mapped by latitude and longitude ----------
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
# lights glow warm, the rest is deep blue night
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
base.inputs["Roughness"].default_value = 0.6
add = N.new("ShaderNodeAddShader")
L.new(base.outputs[0], add.inputs[0])
L.new(emit.outputs[0], add.inputs[1])
L.new(add.outputs[0], out.inputs["Surface"])
earth.data.materials.append(m)

# atmosphere: a thin blue glow at the rim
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
ae.inputs["Strength"].default_value = 2.4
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

# space
world = bpy.data.worlds.new("Space")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (*srgb("#03050C"), 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.0
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(60), 0, math.radians(200)))
bpy.context.object.data.energy = 0.6

# ---------- the arc ----------
pa, pb = unit(*A), unit(*B)
omega = math.acos(max(-1, min(1, pa.dot(pb))))
pts = []
NPT = 120
for i in range(NPT + 1):
    t = i / NPT
    s = (math.sin((1 - t) * omega) * pa + math.sin(t * omega) * pb) / math.sin(omega)
    pts.append(s.normalized() * (1.004 + 0.06 * math.sin(math.pi * t)))
cd = bpy.data.curves.new("Arc", "CURVE")
cd.dimensions = "3D"
sp = cd.splines.new("POLY")
sp.points.add(len(pts) - 1)
for i, p in enumerate(pts):
    sp.points[i].co = (p.x, p.y, p.z, 1)
cd.bevel_depth = 0.0032
cd.bevel_resolution = 4
arc = bpy.data.objects.new("Arc", cd)
sc.collection.objects.link(arc)
arcm = bpy.data.materials.new("ArcGlow")
arcm.use_nodes = True
ab = arcm.node_tree.nodes["Principled BSDF"]
ab.inputs["Emission Color"].default_value = (*srgb("#B7A5FF"), 1)
ab.inputs["Emission Strength"].default_value = 18
arc.data.materials.append(arcm)
cd.bevel_factor_end = 0.0
cd.keyframe_insert("bevel_factor_end", frame=10)
cd.bevel_factor_end = 1.0
cd.keyframe_insert("bevel_factor_end", frame=95)

# glowing pins at both ends
for i, p in enumerate((pa, pb)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.009, location=p * 1.004)
    pin = bpy.context.object
    pm = bpy.data.materials.new(f"Pin{i}")
    pm.use_nodes = True
    pm.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1, 1, 1, 1)
    pm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 30
    pin.data.materials.append(pm)

# ---------- camera: wide over the route, then pushing in on the destination ----------
mid = (pa + pb).normalized()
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
up = Vector((0, 0, 1))
for fr, dist, aim, focus in ((1, 3.4, mid, mid * 0.6), (95, 3.0, mid, mid * 0.75), (150, 1.75, pb, pb * 0.95)):
    side = aim.cross(up).normalized()
    cam.location = aim * dist - side * 0.15 - up * 0.35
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
        for key, p in (("from", pa), ("to", pb)):
            c = world_to_camera_view(sc, cam, p * 1.004)
            row[key] = [round(c.x, 4), round(1 - c.y, 4), c.z > 0]
        data.append(row)
    json.dump(data, open(POINTS, "w"))
t = time.time()
bpy.ops.render.render(animation=True)
print("RENDER_SECONDS", round(time.time() - t, 1), "frames", F1 - F0 + 1)
