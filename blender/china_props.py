"""Product-style hero shots for "Four ways China says no", on a bright purple-to-blue studio sweep.

    blender -b --factory-startup --python blender/china_props.py -- <shot> <out_prefix> <w> <h> <first> <last> [anchors.json]

shots:
  dns       a question capsule runs along a fibre; a box at the border fires a fake answer back first
  envelope  a sealed envelope turns in the light; the address label reads instagram.com; a scan beam sweeps it
  hangup    two handsets joined by a glowing line; a forged hang-up races out from the middle to both ends
  parcel    labelled parcels ride a belt; a plain, unmarked box trips the scanner and is pushed off
"""

import bpy, json, math, os, sys, time
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:]
SHOT, OUT, RX, RY, F0, F1 = argv[0], argv[1], int(argv[2]), int(argv[3]), int(argv[4]), int(argv[5])
ANCHORS = argv[6] if len(argv) > 6 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RX, RY, 100
sc.render.fps = 30
ee = sc.eevee
ee.taa_render_samples = 24
ee.use_bloom = True
ee.bloom_threshold = 0.8
ee.bloom_intensity = 0.08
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
    b.inputs["Base Color"].default_value = (*srgb(base), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*srgb(emit), 1)
        b.inputs["Emission Strength"].default_value = strength
    return m


def box(name, loc, size, m, bevel=0.01, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    # scale only: applying location too would move the origin to the world centre and break keyframes and anchors
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        b = o.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 4
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def key(o, attr, frames_vals, interp="BEZIER"):
    for fr, val in frames_vals:
        setattr(o, attr, val)
        o.keyframe_insert(attr, frame=fr)
    if o.animation_data:
        for fc in o.animation_data.action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = interp


def text(body, loc, size, m, rot=(math.radians(90), 0, 0), align="CENTER"):
    cu = bpy.data.curves.new("T", "FONT")
    cu.body = body
    cu.size = size
    cu.align_x = align
    cu.align_y = "CENTER"
    cu.extrude = 0.002
    o = bpy.data.objects.new("T", cu)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    o.data.materials.append(m)
    return o


# ---------- studio ----------
world = bpy.data.worlds.new("Studio")
sc.world = world
world.use_nodes = True
WN, WL = world.node_tree.nodes, world.node_tree.links
tc, sep, ramp = WN.new("ShaderNodeTexCoord"), WN.new("ShaderNodeSeparateXYZ"), WN.new("ShaderNodeValToRGB")
WL.new(tc.outputs["Generated"], sep.inputs[0])
WL.new(sep.outputs["Z"], ramp.inputs["Fac"])
ramp.color_ramp.elements[0].color = (*srgb("#3B2A7A"), 1)
ramp.color_ramp.elements[1].color = (*srgb("#123A8C"), 1)
WL.new(ramp.outputs["Color"], WN["Background"].inputs["Color"])
WN["Background"].inputs["Strength"].default_value = 0.8
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
bpy.context.object.data.materials.append(mat("Floor", "#232A5C", 0.62, 0.0))
for loc, e, col in (((2.5, -3, 3.5), 650, "#FFF2E4"), ((-3.2, -0.5, 2.6), 420, "#7C5CFF"), ((0.5, 4.5, 4.5), 500, "#2EC5FF")):
    bpy.ops.object.light_add(type="AREA", location=loc)
    l = bpy.context.object
    l.data.size = 2.5
    l.data.energy = e
    l.data.color = srgb(col)
    l.rotation_euler = (Vector((0, 0, 0.5)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

anchors = {}
cam_keys = []
LENS = 45

if SHOT == "dns":
    D = Vector((0.32, 1.0, 0.0)).normalized()
    P = lambda t: Vector((0, 0, 0.5)) + D * t
    FIBRE = mat("Fibre", "#2C3A66", 0.3, 0.2, "#5EE6FF", 0.8)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=14, location=P(2.5))
    fib = bpy.context.object
    fib.rotation_euler = D.to_track_quat("Z", "Y").to_euler()
    fib.data.materials.append(FIBRE)
    # the machine at the border, right beside the fibre
    M = P(1.0) + Vector((0.42, -0.14, 0))
    machine = box("Machine", M, (0.42, 0.32, 0.62), mat("Machine", "#121318", 0.35, 0.4, coat=0.6), 0.03, rot=(0, 0, math.atan2(D.x, D.y) * -1))
    eye = box("Eye", M + Vector((-0.08, -0.17, 0.12)), (0.24, 0.01, 0.05), mat("Eye", "#FF3B30", 0.2, 0, "#FF3B30", 0), 0, rot=machine.rotation_euler)
    es = eye.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
    for fr, v in ((26, 0), (30, 16), (150, 16)):
        es.default_value = v
        es.keyframe_insert("default_value", frame=fr)
    rot = D.to_track_quat("X", "Z").to_euler()
    def capsule(name, col):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.06, location=P(0))
        o = bpy.context.object
        o.name = name
        o.rotation_euler = rot
        o.data.materials.append(mat(name, col, 0.3, 0, col, 10))
        return o
    q = capsule("Question", "#7FE7FF")
    key(q, "location", [(1, P(-2.0)), (60, P(7.0))], "LINEAR")
    key(q, "scale", [(1, (2.4, 1, 1))], "LINEAR")
    fake = capsule("Fake", "#FF4D4D")
    key(fake, "location", [(1, P(1.0)), (30, P(1.0)), (62, P(-2.4))], "LINEAR")
    key(fake, "scale", [(1, (0, 0, 0)), (30, (0, 0, 0)), (33, (2.4, 1, 1))], "LINEAR")
    real = capsule("Real", "#34E07A")
    key(real, "location", [(1, P(7.0)), (62, P(7.0)), (150, P(-2.4))], "LINEAR")
    key(real, "scale", [(1, (2.4, 1, 1))], "LINEAR")
    anchors = {"machine": machine, "question": q, "fake": fake, "real": real}
    cam_keys = [(1, (-1.25, -2.9, 1.25), P(1.2)), (150, (-1.0, -2.4, 1.05), P(0.9))]

elif SHOT == "envelope":
    PAPER = mat("Paper", "#F2EDE4", 0.55, 0.0)
    env = bpy.data.objects.new("EnvRig", None)
    sc.collection.objects.link(env)
    env.location = (0, 0, 1.2)
    env.scale = (0.6, 0.6, 0.6)
    body = box("Body", (0, 0, 0), (1.6, 0.02, 1.0), PAPER, 0.01)
    body.parent = env
    # flap on the back
    bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=0.95, depth=0.012, location=(0, 0.016, 0.12), rotation=(math.radians(90), 0, math.radians(180)))
    flap = bpy.context.object
    flap.scale = (0.87, 0.5, 1)
    flap.data.materials.append(mat("Flap", "#E8E1D5", 0.6))
    flap.parent = env
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.12, depth=0.03, location=(0, 0.03, -0.12), rotation=(math.radians(90), 0, 0))
    seal = bpy.context.object
    seal.data.materials.append(mat("Seal", "#7A1F2B", 0.35, 0.1, "#FF4D4D", 0.6))
    seal.parent = env
    # the address label on the front: the name of the site, in clear print
    label = box("Label", (0.15, -0.012, -0.05), (0.9, 0.004, 0.26), mat("Label", "#FFFFFF", 0.4), 0.006)
    label.parent = env
    t = text("instagram.com", (0.15, -0.02, -0.05), 0.13, mat("Ink", "#0B1020", 0.6))
    t.parent = env
    t2 = text("TO:", (-0.38, -0.02, 0.05), 0.06, mat("Ink2", "#5E6B8C", 0.6))
    t2.parent = env
    key(env, "rotation_euler", [(1, (0, 0, math.radians(200))), (70, (0, 0, math.radians(360))), (150, (0, 0, math.radians(372)))])
    # the scan beam sweeping the label
    beam = box("Beam", (0, -0.05, 1.2), (0.022, 0.004, 0.3), mat("Beam", "#FF3B30", 0.2, 0, "#FF3B30", 6), 0)
    key(beam, "location", [(1, (-0.3, -0.07, 1.17)), (85, (-0.3, -0.07, 1.17)), (130, (0.45, -0.07, 1.17))], "LINEAR")
    anchors = {"label": label, "seal": seal}
    cam_keys = [(1, (0.25, -3.0, 1.45), (0, 0, 1.17)), (150, (0.1, -2.3, 1.3), (0.06, 0, 1.17))]

elif SHOT == "hangup":
    PHONE = mat("Handset", "#E9EDF6", 0.25, 0.0, coat=1.0)
    def handset(x, d):
        rig = bpy.data.objects.new(f"Handset{d}", None)
        sc.collection.objects.link(rig)
        rig.location = (x, 0, 0.9)
        rig.scale = (0.75, 0.75, 0.75)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=0.7, rotation=(0, math.radians(90), 0))
        grip = bpy.context.object
        grip.data.materials.append(PHONE)
        grip.parent = rig
        for e in (-1, 1):
            bpy.ops.mesh.primitive_cylinder_add(radius=0.11, depth=0.1, location=(e * 0.38, 0, -0.06))
            cup = bpy.context.object
            cup.data.materials.append(PHONE)
            cup.parent = rig
        base = box(f"Cradle{d}", (x, 0, 0.12), (0.6, 0.34, 0.2), mat(f"Cradle{d}", "#2A3566", 0.4, 0.3), 0.04)
        key(rig, "location", [(1, (x, 0, 0.9)), (70, (x, 0, 0.9)), (82, (x, 0, 0.3))])
        key(rig, "rotation_euler", [(1, (0, d * math.radians(14), 0)), (70, (0, d * math.radians(14), 0)), (82, (0, 0, 0))])
        return rig, base
    left, _ = handset(-0.62, 1)
    right, _ = handset(0.62, -1)
    # the line between them
    LINE = mat("Line", "#34E07A", 0.3, 0, "#34E07A", 6)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.012, depth=0.8, location=(0, 0, 0.9), rotation=(0, math.radians(90), 0))
    line = bpy.context.object
    line.data.materials.append(LINE)
    ls = LINE.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
    for fr, v in ((1, 6), (68, 6), (74, 0)):
        ls.default_value = v
        ls.keyframe_insert("default_value", frame=fr)
    # two forged "goodbye" pulses race out from the middle
    for d in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=(0, 0, 0.9))
        p = bpy.context.object
        p.data.materials.append(mat(f"Pulse{d}", "#FF4D4D", 0.3, 0, "#FF4D4D", 14))
        key(p, "location", [(1, (0, 0, 0.9)), (40, (0, 0, 0.9)), (68, (d * 0.4, 0, 0.9))], "LINEAR")
        key(p, "scale", [(1, (0, 0, 0)), (40, (0, 0, 0)), (42, (1, 1, 1)), (68, (1, 1, 1)), (70, (0, 0, 0))], "LINEAR")
    anchors = {"left": left, "right": right, "middle": line}
    cam_keys = [(1, (0.2, -3.6, 1.8), (0, 0, 0.6)), (150, (0, -3.2, 1.6), (0, 0, 0.58))]
    LENS = 32

elif SHOT == "parcel":
    BELT = mat("Belt", "#1C1E24", 0.7, 0.0)
    box("Belt", (0, 0, 0.45), (7, 0.9, 0.08), BELT, 0.02)
    box("Frame", (0, 0, 0.2), (7, 0.95, 0.4), mat("Steel", "#8E95A3", 0.3, 0.9), 0.02)
    # scanner arch
    ARCH = mat("Arch", "#2A2F3A", 0.35, 0.6)
    for x in (-0.55, 0.55):
        box(f"ArchLeg{x}", (0.6, x, 0.95), (0.12, 0.08, 1.0), ARCH, 0.02)
    box("ArchTop", (0.6, 0, 1.45), (0.12, 1.2, 0.1), ARCH, 0.02)
    scan = box("ScanLight", (0.6, 0, 1.38), (0.04, 1.0, 0.03), mat("Scan", "#34E07A", 0.2, 0, "#34E07A", 12), 0)
    sm = scan.data.materials[0].node_tree.nodes["Principled BSDF"]
    for fr, col in ((1, "#34E07A"), (88, "#34E07A"), (92, "#FF4D4D")):
        sm.inputs["Emission Color"].default_value = (*srgb(col), 1)
        sm.inputs["Emission Color"].keyframe_insert("default_value", frame=fr)
    LABELS = [("#3B82F6", "HTTPS"), ("#E5E7EB", "VIDEO"), ("#34D399", "MAIL"), ("#F97316", "MAPS")]
    CARD = mat("Card", "#B08A62", 0.7)
    for i, (col, word) in enumerate(LABELS):
        b = box(f"Box{i}", (0, 0, 0.72), (0.55, 0.5, 0.45), CARD, 0.02)
        lab = box(f"Lab{i}", (0, -0.252, 0.04), (0.46, 0.004, 0.22), mat(f"L{i}", col, 0.4, 0, col, 0.4), 0)
        lab.parent = b
        tt = text(word, (0, -0.258, 0.04), 0.11, mat(f"W{i}", "#0B1020", 0.5))
        tt.parent = b
        start = -3.6 - i * 1.1
        key(b, "location", [(1, (start, 0, 0.72)), (150, (start + 7.5, 0, 0.72))], "LINEAR")
    plain = box("Plain", (0, 0, 0.72), (0.55, 0.5, 0.45), CARD, 0.02)
    key(plain, "location", [(1, (-1.3, 0, 0.72)), (88, (0.6, 0, 0.72)), (96, (0.6, 0, 0.72)), (108, (0.6, -0.7, 0.72)), (124, (0.6, -1.05, 0.25))], "LINEAR")
    key(plain, "rotation_euler", [(108, (0, 0, 0)), (124, (math.radians(55), 0, math.radians(-12)))], "LINEAR")
    pusher = box("Pusher", (0.6, 1.2, 0.75), (0.5, 0.12, 0.3), mat("Pusher", "#FF4D4D", 0.35, 0.3), 0.02)
    key(pusher, "location", [(1, (0.6, 1.2, 0.75)), (94, (0.6, 1.2, 0.75)), (108, (0.6, -0.2, 0.75)), (126, (0.6, 1.2, 0.75))], "LINEAR")
    anchors = {"plain": plain, "scanner": scan}
    cam_keys = [(1, (2.5, -3.9, 2.1), (0.35, 0, 0.75)), (150, (2.1, -3.3, 1.85), (0.5, -0.2, 0.7))]

# ---------- camera ----------
bpy.ops.object.camera_add()
cam = bpy.context.object
sc.camera = cam
cam.data.lens = LENS
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 2.8
look = bpy.data.objects.new("Look", None)
sc.collection.objects.link(look)
cam.data.dof.focus_object = look
trk = cam.constraints.new("TRACK_TO")
trk.target = look
trk.track_axis = "TRACK_NEGATIVE_Z"
trk.up_axis = "UP_Y"
for fr, loc, tgt in cam_keys:
    cam.location = loc
    cam.keyframe_insert("location", frame=fr)
    look.location = tgt
    look.keyframe_insert("location", frame=fr)

sc.frame_start, sc.frame_end = F0, F1
sc.render.filepath = OUT
if ANCHORS:
    data = []
    for fr in range(F0, F1 + 1):
        sc.frame_set(fr)
        row = {"frame": fr}
        for k, o in anchors.items():
            c = world_to_camera_view(sc, cam, o.matrix_world.translation)
            row[k] = [round(c.x, 4), round(1 - c.y, 4)]
        data.append(row)
    json.dump(data, open(ANCHORS, "w"))
if os.environ.get("ANCHORS_ONLY"):
    print("ANCHORS_ONLY: skipped render")
    sys.exit(0)
t = time.time()
bpy.ops.render.render(animation=True)
print("RENDER_SECONDS", round(time.time() - t, 1), "frames", F1 - F0 + 1)
