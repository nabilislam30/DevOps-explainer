"""Exploded view of the gate's reader head, in the reference's product-shot style but brighter:
top cover with the white tap disc, the copper antenna coil, the circuit board (processor and the
memory chip that holds the deny list) and the base. Then field lines loop out of the coil.

    blender -b --factory-startup --python blender/reader_exploded.py -- <out_prefix> <w> <h> <first> <last> [anchors.json]

Frames 1-20 assembled, 20-70 the layers separate, 70-100 Adam's phone comes down over the reader,
100-330 the coil's field pulses up to the phone (rings, period 40 frames), 185-195 the memory chip lights.
anchors.json gets the screen position (0..1) of each layer per frame, for Remotion's labels.
"""

import bpy, json, math, sys, time
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, RX, RY, F0, F1 = argv[0], int(argv[1]), int(argv[2]), int(argv[3]), int(argv[4])
ANCHORS = argv[5] if len(argv) > 5 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RX, RY, 100
sc.render.fps = 30
ee = sc.eevee
ee.taa_render_samples = 24
ee.use_bloom = True
ee.bloom_threshold = 1.2
ee.bloom_intensity = 0.025
ee.use_gtao = True
ee.use_ssr = True
ee.use_soft_shadows = True
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def mat(name, base, rough=0.5, metal=0.0, emit=None, strength=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = strength
    return m


BLACK = mat("Housing", srgb("#0B0C0F"), 0.42, 0.05, coat=0.35)
DISC = mat("Disc", srgb("#E9EBEF"), 0.3, 0, srgb("#FFFFFF"), 0.04)
COPPER = mat("Copper", srgb("#D07A45"), 0.22, 1.0)
PCB = mat("PCB", srgb("#0F3B3A"), 0.45, 0.1)
GOLD = mat("Gold", srgb("#E8B65A"), 0.2, 1.0)
CHIP = mat("Chip", srgb("#1A1C22"), 0.35, 0.2)
MEM = mat("MemChip", srgb("#1A1C22"), 0.3, 0.2, srgb("#6950A1"), 0.0)
FIELD = mat("Field", srgb("#7FE7FF"), 0.3, 0, srgb("#7FE7FF"), 4)


def rbox(name, loc, size, m, bevel=0.004):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        b = o.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 4
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


W_, D_ = 0.19, 0.24  # reader footprint, metres
layers = {}

# top cover with the white disc
top = rbox("Top", (0, 0, 0), (W_, D_, 0.018), BLACK, 0.008)
bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=0.07, depth=0.003, location=(0, -0.01, 0.0095))
disc = bpy.context.object
disc.data.materials.append(DISC)
bpy.ops.object.shade_smooth()
disc.parent = top
layers["top"] = top

# antenna: a flat rectangular copper spiral
cd = bpy.data.curves.new("Coil", "CURVE")
cd.dimensions = "3D"
sp = cd.splines.new("POLY")
pts = []
turns, w0, d0, step = 6, 0.16, 0.20, 0.009
for t in range(turns):
    w, d = w0 / 2 - t * step, d0 / 2 - t * step
    pts += [(-w, -d), (w, -d), (w, d), (-w, d)]
pts.append((-(w0 / 2 - turns * step), -(d0 / 2 - turns * step)))
sp.points.add(len(pts) - 1)
for i, (x, y) in enumerate(pts):
    sp.points[i].co = (x, y, 0, 1)
cd.bevel_depth = 0.0016
coil = bpy.data.objects.new("Coil", cd)
sc.collection.objects.link(coil)
coil.data.materials.append(COPPER)
layers["coil"] = coil

# circuit board with gold traces, a processor and the memory chip
board = rbox("Board", (0, 0, 0), (W_ - 0.01, D_ - 0.01, 0.003), PCB, 0.002)
proc = rbox("Processor", (-0.035, 0.02, 0.004), (0.045, 0.045, 0.006), CHIP, 0.002)
proc.parent = board
mem = rbox("Memory", (0.045, -0.04, 0.004), (0.04, 0.03, 0.006), MEM, 0.002)
mem.parent = board
for i in range(18):
    x = -0.08 + i * 0.0095
    tr_ = rbox(f"Trace{i}", (x, 0.07 - (i % 3) * 0.01, 0.0018), (0.0018, 0.05 + (i % 4) * 0.012, 0.0006), GOLD, 0)
    tr_.parent = board
for i in range(10):
    tr_ = rbox(f"TraceH{i}", (0.02, -0.09 + i * 0.006, 0.0018), (0.09, 0.0016, 0.0006), GOLD, 0)
    tr_.parent = board
for i in range(8):
    pin = rbox(f"Pin{i}", (-0.035 + (i - 3.5) * 0.0055, 0.045, 0.002), (0.002, 0.006, 0.001), GOLD, 0)
    pin.parent = board
layers["board"] = board
layers["memory"] = mem

base = rbox("Base", (0, 0, 0), (W_, D_, 0.03), BLACK, 0.008)
layers["base"] = base

# stack them, then pull them apart
stack = {"top": 0.06, "coil": 0.045, "board": 0.032, "base": 0.0}
spread = {"top": 0.30, "coil": 0.20, "board": 0.10, "base": 0.0}
for key, o in layers.items():
    if key == "memory":
        continue
    o.location = (0, 0, stack[key])
    o.keyframe_insert("location", frame=20)
    o.location = (0, 0, stack[key] + spread[key])
    o.keyframe_insert("location", frame=70)
    for fc in o.animation_data.action.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.easing = "EASE_IN_OUT"
    o.rotation_euler = (0, 0, math.radians(-18))

# Adam's phone: comes down over the reader, screen up, his debit card in the wallet
import os
HERE = os.path.dirname(os.path.abspath(__file__))
PHONE_Z = 0.53
PBODY = mat("PhoneBody", srgb("#4A1220"), 0.35, 0.6)
phone = rbox("Phone", (0, 0, 0), (0.072, 0.15, 0.0085), PBODY, 0.0)
pbv = phone.modifiers.new("Round", "BEVEL")
pbv.width, pbv.segments, pbv.limit_method = 0.011, 8, "ANGLE"
SCR = bpy.data.materials.new("PhoneScreen")
SCR.use_nodes = True
SN, SL = SCR.node_tree.nodes, SCR.node_tree.links
for n in list(SN):
    SN.remove(n)
s_out, s_em, s_mix, s_tex, s_map, s_uv = (SN.new(t) for t in ("ShaderNodeOutputMaterial", "ShaderNodeEmission", "ShaderNodeMixRGB", "ShaderNodeTexImage", "ShaderNodeMapping", "ShaderNodeTexCoord"))
s_tex.image = bpy.data.images.load(os.path.join(HERE, "assets", "debit_card_face.png"))
s_tex.extension = "CLIP"
s_map.inputs["Scale"].default_value = (1.12, 3.9, 1)
s_map.inputs["Location"].default_value = (-0.06, -2.15, 0)
SL.new(s_uv.outputs["UV"], s_map.inputs["Vector"])
SL.new(s_map.outputs["Vector"], s_tex.inputs["Vector"])
s_mix.inputs["Color1"].default_value = (0.004, 0.004, 0.006, 1)
SL.new(s_tex.outputs["Alpha"], s_mix.inputs["Fac"])
SL.new(s_tex.outputs["Color"], s_mix.inputs["Color2"])
SL.new(s_mix.outputs["Color"], s_em.inputs["Color"])
s_em.inputs["Strength"].default_value = 1.5
SL.new(s_em.outputs[0], s_out.inputs["Surface"])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0.0046))
scr = bpy.context.object
scr.scale = (0.066, 0.143, 1)
bpy.ops.object.transform_apply(scale=True)
scr.data.materials.append(SCR)
scr.parent = phone
phone.rotation_euler = (math.radians(10), 0, math.radians(-18))
phone.location = (0, 0.02, 1.05)
phone.keyframe_insert("location", frame=70)
phone.location = (0, 0.02, PHONE_Z)
phone.keyframe_insert("location", frame=100)
for fc in phone.animation_data.action.fcurves:
    for kp in fc.keyframe_points:
        kp.interpolation = "BEZIER"
        kp.easing = "EASE_OUT"
layers["phone"] = phone

# the coil's field: thin rings rising to the phone, period 40 frames (so any 40-frame stretch loops)
COIL_Z = stack["coil"] + spread["coil"]
for i in range(4):
    bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=0.012, major_segments=128, minor_segments=8)
    ring = bpy.context.object
    rm = mat(f"Ring{i}", srgb("#7FE7FF"), 0.3, 0, srgb("#7FE7FF"), 0)
    ring.data.materials.append(rm)
    strength = rm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
    ring.rotation_euler = (0, 0, 0)
    for fr in range(96, 331):
        t = ((fr - 100 - i * 10) % 40) / 40 if fr >= 100 + i * 10 else 0
        on = fr >= 100 + i * 10
        z = COIL_Z + t * (PHONE_Z - 0.02 - COIL_Z)
        rad = 0.085 - 0.03 * t
        ring.location = (0, 0.0, z)
        ring.scale = (rad, rad * 1.2, rad)
        ring.keyframe_insert("location", frame=fr)
        ring.keyframe_insert("scale", frame=fr)
        strength.default_value = (7 * math.sin(math.pi * t)) if on else 0
        strength.keyframe_insert("default_value", frame=fr)
    for fc in list(ring.animation_data.action.fcurves) + list(rm.node_tree.animation_data.action.fcurves):
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"
    ring.rotation_euler = (0, 0, math.radians(-18))

# the memory chip lights up purple when the deny list is checked (frames 120+)
mb = MEM.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
mb.default_value = 0
mb.keyframe_insert("default_value", frame=185)
mb.default_value = 9
mb.keyframe_insert("default_value", frame=196)

# ---------- studio: bright purple-to-blue sweep, soft lights ----------
world = bpy.data.worlds.new("Studio")
sc.world = world
world.use_nodes = True
WN, WL = world.node_tree.nodes, world.node_tree.links
tc, sep, ramp = WN.new("ShaderNodeTexCoord"), WN.new("ShaderNodeSeparateXYZ"), WN.new("ShaderNodeValToRGB")
WL.new(tc.outputs["Generated"], sep.inputs[0])
WL.new(sep.outputs["Z"], ramp.inputs["Fac"])
ramp.color_ramp.elements[0].color = (*srgb("#05070D"), 1)
ramp.color_ramp.elements[1].color = (*srgb("#1A2246"), 1)
WL.new(ramp.outputs["Color"], WN["Background"].inputs["Color"])
WN["Background"].inputs["Strength"].default_value = 0.7
for loc, e, col in (((0.5, -0.6, 0.8), 38, "#FFF2E4"), ((-0.6, 0.4, 0.6), 46, "#9FB4FF"), ((0, 0, 1.2), 14, "#FFFFFF")):
    bpy.ops.object.light_add(type="AREA", location=loc)
    l = bpy.context.object
    l.data.size = 0.6
    l.data.energy = e
    l.data.color = srgb(col)
    c = l.constraints.new("TRACK_TO")
    c.target = layers["board"]
    c.track_axis = "TRACK_NEGATIVE_Z"
    c.up_axis = "UP_Y"

bpy.ops.object.camera_add()
cam = bpy.context.object
sc.camera = cam
cam.data.lens = 52
look = bpy.data.objects.new("Look", None)
sc.collection.objects.link(look)
look.location = (0, 0, 0.31)
trc = cam.constraints.new("TRACK_TO")
trc.target = look
trc.track_axis = "TRACK_NEGATIVE_Z"
trc.up_axis = "UP_Y"
cam.location = (0.62, -1.12, 0.78)
cam.keyframe_insert("location", frame=1)
cam.location = (0.5, -0.98, 0.7)
cam.keyframe_insert("location", frame=100)  # then held still, so the ring cycles (period 40) loop seamlessly

sc.frame_start, sc.frame_end = F0, F1
sc.render.filepath = OUT
if ANCHORS:
    data = []
    for fr in range(F0, F1 + 1):
        sc.frame_set(fr)
        row = {"frame": fr}
        for key, o in layers.items():
            p = o.matrix_world.translation
            c = world_to_camera_view(sc, cam, p)
            row[key] = [round(c.x, 4), round(1 - c.y, 4)]
        data.append(row)
    json.dump(data, open(ANCHORS, "w"))
    import os
    if os.environ.get("ANCHORS_ONLY"):
        sys.exit(0)
t = time.time()
bpy.context.scene.render.use_overwrite = False  # resumable: skip frames already on disk
bpy.ops.render.render(animation=True)
print("RENDER_SECONDS", round(time.time() - t, 1), "frames", F1 - F0 + 1)
