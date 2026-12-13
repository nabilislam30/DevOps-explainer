"""The Tube episode's overnight scenes, in one dark, glossy 3D world.

  night      every gateline in London sends its taps back to TfL's back office; at 04:30 the travel day
             closes; each tap in is paired with its tap out (a journey); one card's journeys stack up
             against the daily cap, the part above the cap is cut off, and what's left is squashed into
             one charge that flies to the bank. (frames 1-730)
  broadcast  Adam's card goes onto the deny list in the back office, and the list goes out as a wave
             to every gateline. (frames 1-210)

    blender -b --factory-startup --python blender/tube_ledger.py -- <out_prefix> <w> <h> <first> <last> <night|broadcast> [anchors.json]

All amounts are illustrative: block heights stand for fares, the glass plane for the daily cap.
"""

import bpy, bmesh, json, math, random, sys, time
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, RX, RY, F0, F1 = argv[0], int(argv[1]), int(argv[2]), int(argv[3]), int(argv[4])
SHOT = argv[5] if len(argv) > 5 else "night"
ANCHORS = argv[6] if len(argv) > 6 else None
rnd = random.Random(8)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RX, RY, 100
sc.render.fps = 30
ee = sc.eevee
ee.taa_render_samples = 14
ee.use_bloom = True
ee.bloom_threshold = 1.1
ee.bloom_intensity = 0.035
ee.bloom_radius = 4.5
ee.use_gtao = False  # flat glossy floor: no visible gain, real cost
ee.use_ssr = True
ee.ssr_quality = 0.5
ee.use_soft_shadows = False
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def mat(name, base, rough=0.4, metal=0.0, emit=None, strength=0.0, coat=0.0):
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


def emission_input(m):
    return m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]


def box(name, loc, size, m, bevel=0.0, segs=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        b = o.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = segs
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def text(body, size, m, loc, rot=(0, 0, 0), parent=None):
    cu = bpy.data.curves.new(body, "FONT")
    cu.body = body
    cu.size = size
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.extrude = 0.004
    o = bpy.data.objects.new(body, cu)
    sc.collection.objects.link(o)
    o.data.materials.append(m)
    o.location = loc
    o.rotation_euler = rot
    if parent:
        o.parent = parent
    return o


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def key(o, fr, loc=None, scale=None):
    if loc is not None:
        o.location = loc
        o.keyframe_insert("location", frame=fr)
    if scale is not None:
        o.scale = scale
        o.keyframe_insert("scale", frame=fr)


def show(o, frames):
    """frames: list of (frame, visible)"""
    for fr, vis in frames:
        o.hide_render = not vis
        o.keyframe_insert("hide_render", frame=fr)
        for ch in o.children:
            ch.hide_render = not vis
            ch.keyframe_insert("hide_render", frame=fr)


# ---------- materials ----------
FLOOR = mat("Floor", "#18204A", 0.22, 0.0, coat=0.5)
PED = mat("Pedestal", "#8D949E", 0.3, 1.0)
HUB = mat("Hub", "#1B2350", 0.28, 0.4, coat=0.7)
RACK = mat("Rack", "#7FE7FF", 0.3, 0, "#7FE7FF", 2.0)
GATE_LIGHT = mat("GateLight", "#34E07A", 0.3, 0, "#34E07A", 4.0)
TOKEN = mat("Token", "#9FF0FF", 0.3, 0, "#9FF0FF", 10.0)
CYAN = mat("TapIn", "#7FE7FF", 0.3, 0, "#7FE7FF", 1.3)
VIOLET = mat("TapOut", "#B8A6F0", 0.3, 0, "#B8A6F0", 1.3)
WHITE = mat("Journey", "#EEF2F8", 0.35, 0, "#EEF2F8", 0.25)
GREY = mat("Excess", "#5A6478", 0.5, 0.0, "#5A6478", 0.35)
INK = mat("Ink", "#0A0D16", 0.4)
TAP_MATS = [TOKEN, mat("TapPurple", "#A98CFF", 0.3, 0, "#A98CFF", 9.0), mat("TapRed", "#FF5A55", 0.3, 0, "#FF5A55", 8.0)]
CHARGE = mat("Charge", "#EEF2F8", 0.3, 0, "#CFF6FF", 0.5)
EDGE = mat("CapEdge", "#CFF6FF", 0.3, 0, "#CFF6FF", 5.0)
GLASS = mat("CapGlass", "#7FE7FF", 0.1, 0, "#7FE7FF", 0.25)
GLASS.blend_method = "BLEND"
GLASS.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.16
GLASS.show_transparent_back = True

# ---------- world, floor, light ----------
world = bpy.data.worlds.new("Night")
sc.world = world
world.use_nodes = True
WN, WL = world.node_tree.nodes, world.node_tree.links
tc, sep, ramp = WN.new("ShaderNodeTexCoord"), WN.new("ShaderNodeSeparateXYZ"), WN.new("ShaderNodeValToRGB")
WL.new(tc.outputs["Generated"], sep.inputs[0])
WL.new(sep.outputs["Z"], ramp.inputs["Fac"])
ramp.color_ramp.elements[0].color = (*srgb("#0A0E2A"), 1)
ramp.color_ramp.elements[1].color = (*srgb("#2C3C82"), 1)
WL.new(ramp.outputs["Color"], WN["Background"].inputs["Color"])
WN["Background"].inputs["Strength"].default_value = 1.3

bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 10, 0))
bpy.context.object.data.materials.append(FLOOR)

for loc, e, col, size in (((4, -6, 7), 1300, "#EAF0FF", 8), ((-7, 2, 5), 900, "#7FB8FF", 8), ((2, 14, 6), 1500, "#A98CFF", 8)):
    bpy.ops.object.light_add(type="AREA", location=loc)
    l = bpy.context.object
    l.data.size = size
    l.data.specular_factor = 0.08  # no hard light-shaped highlights on the glossy floor
    l.data.use_shadow = False  # no hard shadow wedges across the floor
    l.data.energy = e
    l.data.color = srgb(col)
    c = l.constraints.new("TRACK_TO")
    tgt = bpy.data.objects.get("Origin") or bpy.data.objects.new("Origin", None)
    if tgt.name not in sc.collection.objects:
        sc.collection.objects.link(tgt)
    c.target = tgt
    c.track_axis = "TRACK_NEGATIVE_Z"
    c.up_axis = "UP_Y"

# ---------- every gateline in London: a field of small gatelines with green lights ----------
GATES = []
ped_mesh = None
for gy in (11, 14, 17, 20.5, 24, 28):
    for gx in range(-6, 7):
        x = gx * 2.3 + rnd.uniform(-0.5, 0.5) + (1.1 if int(gy) % 2 else 0)
        y = gy + rnd.uniform(-0.6, 0.6)
        if abs(x) < 2.2 and y < 12.5:
            continue  # keep the hub's surroundings clear
        for k in range(3):
            p = box(f"Ped{len(GATES)}_{k}", (x + (k - 1) * 0.32, y, 0.22), (0.1, 0.5, 0.44), PED, 0.012, 2)
        lm = GATE_LIGHT if SHOT == "night" else mat(f"GateLight{len(GATES)}", "#34E07A", 0.3, 0, "#34E07A", 4.0)
        lt = box(f"GateLamp{len(GATES)}", (x, y - 0.26, 0.5), (0.5, 0.04, 0.05), lm, 0.0)
        GATES.append((Vector((x, y - 0.26, 0.5)), lm))

# ---------- TfL's back office: a tall dark cabinet with rack lights ----------
HUB_AT = Vector((0, 6.5, 0))
hub = box("Hub", (HUB_AT.x, HUB_AT.y, 1.4), (3.2, 1.3, 2.8), HUB, 0.04, 4)
racks = []
for i in range(11):
    r = box(f"RackLight{i}", (HUB_AT.x, HUB_AT.y - 0.655, 0.35 + i * 0.22), (2.6, 0.01, 0.025), RACK, 0.0)
    racks.append(r)
slot = box("Slot", (HUB_AT.x, HUB_AT.y - 0.66, 2.72), (1.2, 0.01, 0.06), mat("SlotLight", "#EEF2F8", 0.3, 0, "#EEF2F8", 3.0), 0.0)
rk = emission_input(RACK)
INLET = Vector((HUB_AT.x, HUB_AT.y, 3.05))

anchors = {}  # name -> object or callable returning a world point

if SHOT == "night":
    # ---- taps streaming in from every gate, until the travel day closes at frame 228 ----
    for i in range(110):
        g = GATES[rnd.randrange(len(GATES))][0]
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=1, location=(0, 0, 0))
        tk = bpy.context.object
        tk.data.materials.append(TAP_MATS[i % 3])
        bpy.ops.object.shade_smooth()
        period = rnd.uniform(46, 78)
        off = rnd.uniform(0, period)
        ctrl = (g + INLET) / 2 + Vector((0, 0, 2.2 + (g - INLET).length * 0.12))
        for fr in range(4, 238, 2):
            ph = ((fr + off) % period) / period
            pos = (1 - ph) ** 2 * g + 2 * (1 - ph) * ph * ctrl + ph ** 2 * INLET
            s = 0.1 * min(1, ph * 10) * min(1, (1 - ph) * 10)
            if fr >= 228:
                s = 0.0
            key(tk, fr, tuple(pos), (s, s, s))
        for fc in tk.animation_data.action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"

    # the back office lights up while it works through the day (from 04:30)
    for fr, v in ((1, 2.0), (226, 2.0), (240, 7.0), (300, 4.0), (430, 2.5)):
        rk.default_value = v
        rk.keyframe_insert("default_value", frame=fr)

    # ---- one card's day: four taps in, four taps out, slid out of the back office onto the floor ----
    FARES = [0.5, 0.74, 0.44, 0.62]  # block heights (illustrative fares)
    CAP = 1.7  # the daily cap's height; the four add up to 2.3
    ROWS = [-1.0 + i * 0.62 for i in range(4)]
    tiles_in, tiles_out, bars = [], [], []
    for i in range(4):
        for kind, m, label, store in (("in", CYAN, "IN", tiles_in), ("out", VIOLET, "OUT", tiles_out)):
            t = box(f"Tile{kind}{i}", (0, 0, 0), (0.62, 0.36, 0.07), m, 0.02, 4)
            text(label, 0.15, INK, (0, -0.02, 0.037), parent=t)
            start = (HUB_AT.x + rnd.uniform(-0.6, 0.6), HUB_AT.y - 0.9, 0.05)
            scatter = (rnd.uniform(-1.15, 1.15), rnd.uniform(-1.2, 2.4), 0.036)
            slot_t = (-0.36 if kind == "in" else 0.36, ROWS[i], 0.036)
            t.rotation_euler = (0, 0, rnd.uniform(-0.5, 0.5))
            t.keyframe_insert("rotation_euler", frame=300)
            t.rotation_euler = (0, 0, 0)
            t.keyframe_insert("rotation_euler", frame=330 + i * 8)
            d = i * 6 + (0 if kind == "in" else 3)
            key(t, 1, start, (0, 0, 0))
            key(t, 246 + d, start, (0, 0, 0))
            key(t, 252 + d, start, (1, 1, 1))
            key(t, 282 + d, scatter)
            key(t, 300 + i * 6, scatter)
            key(t, 336 + i * 8, slot_t)
            # fuse into a journey: squeeze towards the middle
            key(t, 376 + i * 6, slot_t, (1, 1, 1))
            key(t, 392 + i * 6, (0, ROWS[i], 0.036), (0.05, 1, 1))
            show(t, [(1, True), (393 + i * 6, False)])
            store.append(t)
        L = 0.9 + FARES[i] * 0.6
        bar = box(f"Journey{i}", (0, 0, 0), (1, 1, 1), WHITE, 0.012, 3)
        bars.append(bar)
        # the bar: grows out of the fused pair, then flies to the stack and becomes a block
        base_z = sum(FARES[:i])
        key(bar, 1, (0, ROWS[i], 0.036), (0.05, 0.34, 0.07))
        key(bar, 388 + i * 6, (0, ROWS[i], 0.036), (0.05, 0.34, 0.07))
        key(bar, 404 + i * 6, (0, ROWS[i], 0.036), (L, 0.34, 0.07))
        key(bar, 436 + i * 14, (0, ROWS[i], 0.036), (L, 0.34, 0.07))
        STACK = (0.0, -2.2)
        key(bar, 470 + i * 14, (STACK[0], STACK[1], base_z + FARES[i] / 2 + 0.6), (0.56, 0.56, FARES[i] - 0.012))
        key(bar, 482 + i * 14, (STACK[0], STACK[1], base_z + FARES[i] / 2), (0.56, 0.56, FARES[i] - 0.012))
        show(bar, [(1, False), (388 + i * 6, True), (544, False)])

    # the daily cap: a glass plane with a bright edge
    cap = bpy.data.objects.new("Cap", None)
    sc.collection.objects.link(cap)
    cap.location = (0.0, -2.2, CAP)
    glass = box("CapGlass", (0, 0, 0), (1.5, 1.5, 0.006), GLASS, 0.0)
    glass.parent = cap
    for (dx, dy, sx, sy) in ((0, -0.75, 1.52, 0.02), (0, 0.75, 1.52, 0.02), (-0.75, 0, 0.02, 1.52), (0.75, 0, 0.02, 1.52)):
        e = box("CapEdge", (dx, dy, 0), (sx, sy, 0.02), EDGE, 0.0)
        e.parent = cap
    cap.scale = (0, 0, 0)
    cap.keyframe_insert("scale", frame=488)
    cap.scale = (1, 1, 1)
    cap.keyframe_insert("scale", frame=506)
    cap.keyframe_insert("scale", frame=640)
    cap.scale = (0, 0, 0)
    cap.keyframe_insert("scale", frame=652)

    # at 544 the stack becomes: what you pay (up to the cap) + the excess above it, which turns grey and goes
    paid = box("Paid", (0, 0, 0), (1, 1, 1), CHARGE, 0.012, 3)
    key(paid, 1, (0.0, -2.2, CAP / 2), (0.56, 0.56, CAP))
    key(paid, 606, (0.0, -2.2, CAP / 2), (0.56, 0.56, CAP))
    key(paid, 640, (0.0, -2.2, 0.09), (0.56, 0.56, 0.16))  # squashed into one charge
    key(paid, 652, (0.0, -2.2, 0.35), (0.56, 0.56, 0.16))
    BANK_AT = Vector((4.8, -1.0, 0))
    key(paid, 700, (BANK_AT.x, BANK_AT.y - 0.9, 0.7), (0.4, 0.4, 0.12))
    key(paid, 712, (BANK_AT.x, BANK_AT.y - 0.5, 0.62), (0.02, 0.02, 0.02))
    show(paid, [(1, False), (544, True), (712, False)])
    ce = emission_input(CHARGE)
    for fr, v in ((544, 0.7), (606, 0.7), (640, 3.0), (712, 3.0)):
        ce.default_value = v
        ce.keyframe_insert("default_value", frame=fr)
    excess_h = sum(FARES) - CAP

    def excess_keys(o):
        key(o, 1, (0.0, -2.2, CAP + excess_h / 2), (0.56, 0.56, excess_h))
        key(o, 566, (0.0, -2.2, CAP + excess_h / 2), (0.56, 0.56, excess_h))
        key(o, 600, (1.25, -1.9, excess_h / 2 + 0.02), (0.5, 0.5, excess_h))
        key(o, 616, (1.4, -1.8, excess_h / 2 + 0.02), (0.0, 0.0, 0.0))

    # the part above the cap: white for a moment, then greyed out, then pushed off the stack
    excess = box("Excess", (0, 0, 0), (1, 1, 1), WHITE, 0.012, 3)
    excess_keys(excess)
    show(excess, [(1, False), (544, True), (548, False)])
    excess_g = box("ExcessGrey", (0, 0, 0), (1, 1, 1), GREY, 0.012, 3)
    excess_keys(excess_g)
    show(excess_g, [(1, False), (548, True), (617, False)])

    # the bank, waiting on the right
    STONE = mat("Stone", "#E6E8EE", 0.5)
    STONE2 = mat("StoneShade", "#C9CDD6", 0.55)
    DOOR = mat("Door", "#1B2340", 0.35, 0.3)
    WIN = mat("Window", "#DCEBFF", 0.3, 0, "#DCEBFF", 2.0)
    bank = bpy.data.objects.new("Bank", None)
    sc.collection.objects.link(bank)
    parts = []
    for i, (w, d) in enumerate(((2.3, 1.5), (2.15, 1.38), (2.0, 1.26))):
        parts.append(box(f"Step{i}", (0, 0, 0.05 + i * 0.1), (w, d, 0.1), STONE2, 0.004))
    parts.append(box("Hall", (0, 0.2, 0.95), (1.75, 0.8, 1.3), STONE, 0.006))
    parts.append(box("Door", (0, -0.205, 0.62), (0.34, 0.02, 0.62), DOOR, 0.004))
    for x in (-0.55, 0.55):
        parts.append(box(f"Win{x}", (x, -0.205, 0.95), (0.22, 0.02, 0.42), WIN, 0.004))
    for i in range(6):
        x = -0.85 + i * 0.34
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.075, depth=1.12, location=(x, -0.5, 0.86))
        c = bpy.context.object
        c.data.materials.append(STONE)
        bpy.ops.object.shade_smooth()
        parts.append(c)
        parts.append(box(f"Cap{i}", (x, -0.5, 1.45), (0.22, 0.22, 0.06), STONE, 0.004))
        parts.append(box(f"Plinth{i}", (x, -0.5, 0.33), (0.2, 0.2, 0.06), STONE, 0.004))
    parts.append(box("Architrave", (0, -0.15, 1.53), (2.05, 0.95, 0.1), STONE, 0.004))
    parts.append(box("Frieze", (0, -0.15, 1.65), (2.0, 0.92, 0.14), STONE, 0.004))
    bm = bmesh.new()
    a = [bm.verts.new(v) for v in ((-1.05, -0.62, 1.72), (1.05, -0.62, 1.72), (0, -0.62, 2.12))]
    b2 = [bm.verts.new(v) for v in ((-1.05, 0.62, 1.72), (1.05, 0.62, 1.72), (0, 0.62, 2.12))]
    bm.faces.new(a)
    bm.faces.new(list(reversed(b2)))
    for i in range(3):
        bm.faces.new((a[i], a[(i + 1) % 3], b2[(i + 1) % 3], b2[i]))
    me = bpy.data.meshes.new("Pediment")
    bm.to_mesh(me)
    bm.free()
    ped = bpy.data.objects.new("Pediment", me)
    sc.collection.objects.link(ped)
    ped.data.materials.append(STONE)
    parts.append(ped)
    for p_ in parts:
        p_.parent = bank
    bank.location = BANK_AT
    bank.rotation_euler = (0, 0, math.radians(-12))
    bank.scale = (0.9, 0.9, 0.9)

    anchors = {
        "hub": lambda: Vector((HUB_AT.x, HUB_AT.y - 0.65, 2.95)),
        "field": lambda: Vector((0, 17, 0.6)),
        "in0": lambda: tiles_in[0].matrix_world.translation + Vector((0, 0, 0.05)),
        "out0": lambda: tiles_out[0].matrix_world.translation + Vector((0, 0, 0.05)),
        "bar0": lambda: bars[0].matrix_world.translation + Vector((0, 0, 0.05)),
        "stack": lambda: Vector((0.0, -2.2, sum(FARES))),
        "cap": lambda: Vector((0.75, -2.2, CAP)),
        "excess": lambda: excess_g.matrix_world.translation,
        "paid": lambda: paid.matrix_world.translation,
        "bank": lambda: BANK_AT + Vector((0, -0.6, 1.9)),
    }

    # camera: wide over the gatelines and the back office, then down onto the floor where the day is worked out
    CAMS = [
        (1, (0, -5.0, 4.4), (0, 9.0, 2.6), 26),
        (180, (0, -4.0, 4.0), (0, 8.0, 2.3), 26),
        (236, (0, -3.6, 4.2), (0, 7.0, 2.0), 26),
        (318, (0, -4.6, 6.4), (0, 0.5, 0.0), 32),
        (430, (0, -4.4, 6.2), (0, 0.4, 0.0), 32),
        (470, (1.4, -7.2, 2.4), (0, -2.2, 1.1), 36),
        (610, (1.5, -7.4, 2.3), (0, -2.2, 1.1), 36),
        (660, (1.8, -7.6, 2.0), (0.6, -2.0, 0.6), 36),
        (712, (4.4, -7.4, 2.3), (4.6, -1.2, 1.0), 36),
        (730, (4.45, -7.35, 2.3), (4.6, -1.2, 1.0), 36),
    ]

else:  # broadcast
    # Adam's card, as a red tile, slides into the back office's deny list
    REDM = mat("DenyTile", "#FF4D4D", 0.3, 0, "#FF4D4D", 1.6)
    adam = box("AdamTile", (0, 0, 0), (0.9, 0.5, 0.08), REDM, 0.025, 4)
    text("•••• 2210", 0.11, INK, (0, -0.02, 0.042), parent=adam)
    key(adam, 1, (0, 3.6, 0.05), (0, 0, 0))
    key(adam, 8, (0, 3.6, 0.05), (1, 1, 1))
    key(adam, 40, (0, 4.6, 1.5))
    key(adam, 70, (0, HUB_AT.y - 0.66, 2.72), (0.5, 0.5, 0.5))
    key(adam, 78, (0, HUB_AT.y - 0.3, 2.72), (0.05, 0.05, 0.05))
    show(adam, [(1, True), (79, False)])
    for fr, v in ((1, 2.0), (72, 2.0), (80, 7.0), (110, 3.0)):
        rk.default_value = v
        rk.keyframe_insert("default_value", frame=fr)
    # the list goes out: a red ring sweeps across the floor; each gateline's light blinks red as it passes
    WAVE = mat("Wave", "#FF4D4D", 0.3, 0, "#FF4D4D", 6.0)
    bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=0.012, major_segments=256, minor_segments=8, location=(HUB_AT.x, HUB_AT.y, 0.04))
    wave = bpy.context.object
    wave.data.materials.append(WAVE)
    T0, SPEED = 92, 0.26  # frames, units per frame
    for fr in (1, T0, 200):
        r = max(0.001, (fr - T0) * SPEED) if fr > T0 else 0.001
        wave.scale = (r, r, 1)
        wave.keyframe_insert("scale", frame=fr)
    for fc in wave.animation_data.action.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"
    for pos, lm in GATES:
        d = (pos.xy - HUB_AT.xy).length
        hit = T0 + d / SPEED
        col = lm.node_tree.nodes["Principled BSDF"].inputs["Emission Color"]
        st = lm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
        for fr, c, v in ((1, "#34E07A", 4.0), (hit - 1, "#34E07A", 4.0), (hit + 1, "#FF4D4D", 9.0), (hit + 16, "#FF4D4D", 6.0), (hit + 30, "#34E07A", 4.0)):
            col.default_value = (*srgb(c), 1)
            col.keyframe_insert("default_value", frame=fr)
            st.default_value = v
            st.keyframe_insert("default_value", frame=fr)
    anchors = {
        "hub": lambda: Vector((HUB_AT.x, HUB_AT.y - 0.65, 2.95)),
        "adam": lambda: adam.matrix_world.translation + Vector((0, 0, 0.06)),
        "field": lambda: Vector((0, 17, 0.6)),
    }
    CAMS = [
        (1, (0.3, -1.2, 2.6), (0, 6.0, 1.8), 30),
        (80, (0.2, -2.0, 3.2), (0, 6.0, 1.9), 30),
        (150, (0, -6.0, 10.0), (0, 14, 0.0), 26),
        (210, (0, -6.4, 10.6), (0, 15, 0.0), 26),
    ]

# ---------- camera ----------
bpy.ops.object.camera_add()
cam = bpy.context.object
sc.camera = cam
look = bpy.data.objects.new("Look", None)
sc.collection.objects.link(look)
trc = cam.constraints.new("TRACK_TO")
trc.target = look
trc.track_axis = "TRACK_NEGATIVE_Z"
trc.up_axis = "UP_Y"
for fr, pos, tgt, lens in CAMS:
    cam.location = pos
    cam.keyframe_insert("location", frame=fr)
    look.location = tgt
    look.keyframe_insert("location", frame=fr)
    cam.data.lens = lens
    cam.data.keyframe_insert("lens", frame=fr)
for ob in (cam, look, cam.data):
    for fc in ob.animation_data.action.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.easing = "EASE_IN_OUT"
            kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 8.0
cam.data.dof.focus_object = look

sc.frame_start, sc.frame_end = F0, F1
sc.render.filepath = OUT
if ANCHORS:
    data = []
    for fr in range(F0, F1 + 1):
        sc.frame_set(fr)
        row = {"frame": fr}
        for name, fn in anchors.items():
            c = world_to_camera_view(sc, cam, fn())
            row[name] = [round(c.x, 4), round(1 - c.y, 4)]
        data.append(row)
    json.dump(data, open(ANCHORS, "w"))
    import os
    if os.environ.get("ANCHORS_ONLY"):
        sys.exit(0)
t = time.time()
sc.render.use_overwrite = False  # resumable: skip frames already on disk
bpy.ops.render.render(animation=True)
print("RENDER_SECONDS", round(time.time() - t, 1), "frames", F1 - F0 + 1)
