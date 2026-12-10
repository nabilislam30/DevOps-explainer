"""Hero props for the Tube episode, rendered on a transparent background for Remotion to place:

    blender -b --factory-startup --python blender/tube_props.py -- <shot> <out_prefix> <w> <h> <first> <last>

shots:
  card   Adam's debit card (a made-up card, face from scripts/make_card_face.mjs) turning into view, silver chip
  bank   a classical bank building, slowly turning
"""

import bpy, bmesh, math, os, sys, time
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
SHOT, OUT, RX, RY, F0, F1 = argv[0], argv[1], int(argv[2]), int(argv[3]), int(argv[4]), int(argv[5])
HERE = os.path.dirname(os.path.abspath(__file__))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RX, RY, 100
sc.render.fps = 30
sc.render.film_transparent = True
sc.render.image_settings.color_mode = "RGBA"
ee = sc.eevee
ee.taa_render_samples = 32
ee.use_bloom = True
ee.bloom_threshold = 0.9
ee.bloom_intensity = 0.05
ee.use_gtao = True
ee.use_ssr = True
ee.use_soft_shadows = True
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def mat(name, col, rough=0.4, metal=0.0, coat=0.0, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(col), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*srgb(emit), 1)
        b.inputs["Emission Strength"].default_value = strength
    return m


def box(name, loc, size, m, bevel=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        bv = o.modifiers.new("Bevel", "BEVEL")
        bv.width = bevel
        bv.segments = 3
    o.data.materials.append(m)
    return o


def rounded_rect(w, h, r, n=10):
    pts = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(n):
            a = math.radians(a0 + k * 90 / (n - 1))
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts


def slab(name, w, h, r, t, m, uv_face=None):
    """A rounded slab in the XZ plane, facing -Y. If uv_face is given, the front gets UVs over the whole card."""
    bm = bmesh.new()
    pts = rounded_rect(w, h, r)
    front = [bm.verts.new((x, -t / 2, z)) for x, z in pts]
    back = [bm.verts.new((x, t / 2, z)) for x, z in pts]
    ff = bm.faces.new(list(reversed(front)))
    bf = bm.faces.new(back)
    n = len(pts)
    for i in range(n):
        bm.faces.new((front[i], front[(i + 1) % n], back[(i + 1) % n], back[i]))
    uvl = bm.loops.layers.uv.new()
    for f in bm.faces:
        for lp in f.loops:
            x, _, z = lp.vert.co
            lp[uvl].uv = (x / w + 0.5, z / h + 0.5)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    o.data.materials.append(m)
    if uv_face is not None:
        o.data.materials.append(uv_face)
        # front face (the first one created) gets the printed face
        o.data.polygons[0].material_index = 1
    return o


# ---------- lights ----------
for loc, e, col, size in (((1.6, -2.4, 1.8), 170 if SHOT == "card" else 260, "#FFF3E6", 2.0), ((-2.2, -0.6, 1.2), 180, "#7C5CFF", 2.0), ((0.6, 2.4, 2.2), 260, "#2EC5FF", 2.5), ((0, -2.5, -1.5), 60, "#C9D6FF", 2.0)):
    bpy.ops.object.light_add(type="AREA", location=loc)
    l = bpy.context.object
    l.data.energy = e
    l.data.size = size
    l.data.color = srgb(col)
    l.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
world = bpy.data.worlds.new("Studio")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (*srgb("#2A3360"), 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.6

bpy.ops.object.camera_add()
cam = bpy.context.object
sc.camera = cam
cam.data.lens = 70

if SHOT == "card":
    W_, H_, R_, T_ = 0.856, 0.54, 0.032, 0.0076
    face = bpy.data.materials.new("CardFace")
    face.use_nodes = True
    fn, fl = face.node_tree.nodes, face.node_tree.links
    tex = fn.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(os.path.join(HERE, "assets", "debit_card_face.png"))
    tex.interpolation = "Cubic"
    pb = fn["Principled BSDF"]
    fl.new(tex.outputs["Color"], pb.inputs["Base Color"])
    pb.inputs["Roughness"].default_value = 0.28
    pb.inputs["Coat Weight"].default_value = 0.35
    pb.inputs["Coat Roughness"].default_value = 0.12
    body = mat("CardBody", "#0D1638", 0.35, 0.1, coat=0.5)
    rig = bpy.data.objects.new("CardRig", None)
    sc.collection.objects.link(rig)
    card = slab("Card", W_, H_, R_, T_, body, face)
    card.parent = rig
    # the EMV chip: silver, with its contact pads
    cx, cz = -0.309, 0.0516
    CHIP = mat("Chip", "#C9CED6", 0.22, 1.0)
    GROOVE = mat("Groove", "#5A606B", 0.4, 0.8)
    chip = slab("Chip", 0.112, 0.085, 0.012, 0.0014, CHIP)
    chip.location = (cx, -T_ / 2 - 0.0006, cz)
    chip.parent = rig
    for dz in (-0.014, 0.014):
        g = box("GrooveH", (cx, -T_ / 2 - 0.0014, cz + dz), (0.112, 0.0004, 0.0018), GROOVE)
        g.parent = rig
    for dx in (-0.02, 0.02):
        g = box("GrooveV", (cx + dx, -T_ / 2 - 0.0014, cz), (0.0018, 0.0004, 0.085), GROOVE)
        g.parent = rig
    # turn into view, then a slow float
    key = [(1, (math.radians(8), 0, math.radians(-100)), (0, 0, -0.25)), (34, (math.radians(-6), 0, math.radians(14)), (0, 0, 0.0)),
           (50, (math.radians(-4), 0, math.radians(-6)), (0, 0, 0.0)), (90, (math.radians(-8), 0, math.radians(-14)), (0, 0, 0.02))]
    for fr, rot, loc in key:
        rig.rotation_euler = rot
        rig.location = loc
        rig.keyframe_insert("rotation_euler", frame=fr)
        rig.keyframe_insert("location", frame=fr)
    cam.location = (0.0, -2.1, 0.32)
    look = Vector((0, 0, 0.0))
    cam.rotation_euler = (look - cam.location).to_track_quat("-Z", "Y").to_euler()

elif SHOT == "bank":
    STONE = mat("Stone", "#E9E6DF", 0.55)
    STONE2 = mat("StoneShade", "#CFCBC2", 0.6)
    DOOR = mat("Door", "#1B2340", 0.35, 0.3)
    GLOW = mat("Window", "#FFE9C7", 0.3, 0, emit="#FFE2B0", strength=2.0)
    rig = bpy.data.objects.new("BankRig", None)
    sc.collection.objects.link(rig)
    parts = []
    # stepped base
    for i, (w, d) in enumerate(((2.3, 1.5), (2.15, 1.38), (2.0, 1.26))):
        parts.append(box(f"Step{i}", (0, 0, 0.05 + i * 0.1), (w, d, 0.1), STONE2, 0.004))
    # the hall behind the columns, with a door and two lit windows
    parts.append(box("Hall", (0, 0.2, 0.95), (1.75, 0.8, 1.3), STONE, 0.006))
    parts.append(box("Door", (0, -0.205, 0.62), (0.34, 0.02, 0.62), DOOR, 0.004))
    for x in (-0.55, 0.55):
        parts.append(box(f"Win{x}", (x, -0.205, 0.95), (0.22, 0.02, 0.42), GLOW, 0.004))
    # six columns
    for i in range(6):
        x = -0.85 + i * 0.34
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.075, depth=1.12, location=(x, -0.5, 0.86))
        c = bpy.context.object
        c.data.materials.append(STONE)
        bpy.ops.object.shade_smooth()
        parts.append(c)
        parts.append(box(f"Cap{i}", (x, -0.5, 1.45), (0.22, 0.22, 0.06), STONE, 0.004))
        parts.append(box(f"Plinth{i}", (x, -0.5, 0.33), (0.2, 0.2, 0.06), STONE, 0.004))
    # entablature and the word on the frieze
    parts.append(box("Architrave", (0, -0.15, 1.53), (2.05, 0.95, 0.1), STONE, 0.004))
    parts.append(box("Frieze", (0, -0.15, 1.65), (2.0, 0.92, 0.14), STONE, 0.004))
    cu = bpy.data.curves.new("BankWord", "FONT")
    cu.body = "BANK"
    cu.size = 0.11
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.extrude = 0.006
    cu.space_character = 1.6
    tw = bpy.data.objects.new("BankWord", cu)
    sc.collection.objects.link(tw)
    tw.location = (0, -0.615, 1.65)
    tw.rotation_euler = (math.radians(90), 0, 0)
    tw.data.materials.append(mat("Letters", "#1B2340", 0.4, 0.2))
    parts.append(tw)
    # pediment
    bm = bmesh.new()
    a = [bm.verts.new(v) for v in ((-1.05, -0.62, 1.72), (1.05, -0.62, 1.72), (0, -0.62, 2.12))]
    b2 = [bm.verts.new(v) for v in ((-1.05, 0.62, 1.72), (1.05, 0.62, 1.72), (0, 0.62, 2.12))]
    bm.faces.new(a)
    bm.faces.new(list(reversed(b2)))
    for i in range(3):
        bm.faces.new((a[i], b2[i], b2[(i + 1) % 3], a[(i + 1) % 3]))
    bm.normal_update()
    me = bpy.data.meshes.new("Pediment")
    bm.to_mesh(me)
    bm.free()
    ped = bpy.data.objects.new("Pediment", me)
    sc.collection.objects.link(ped)
    ped.data.materials.append(STONE)
    parts.append(ped)
    for o in parts:
        o.parent = rig
    rig.location = (0, 0, -1.05)
    rig.rotation_euler = (0, 0, math.radians(-24))
    rig.keyframe_insert("rotation_euler", frame=1)
    rig.rotation_euler = (0, 0, math.radians(-12))
    rig.keyframe_insert("rotation_euler", frame=60)
    cam.data.lens = 50
    cam.location = (0.0, -5.2, 0.55)
    cam.rotation_euler = (Vector((0, 0, 0.02)) - cam.location).to_track_quat("-Z", "Y").to_euler()

sc.frame_start, sc.frame_end = F0, F1
sc.render.filepath = OUT
t0 = time.time()
bpy.ops.render.render(animation=True)
print("RENDER_SECONDS", round(time.time() - t0, 1), "frames", F1 - F0 + 1)
