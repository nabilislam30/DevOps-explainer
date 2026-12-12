"""Hero gate for the Tube episode, modelled from photos of an Elizabeth line gateline
(Wikimedia Commons: "Canary Wharf Elizabeth line gateline.jpg", "Elizabeth Line Farringdon ticket barriers").

Brushed-steel pedestals, tall black paddle doors, a black reader head with a white tap disc,
a slim black post with the green arrow display. A phone comes down onto the reader and the paddles open.

    blender -b --factory-startup --python blender/tube_gate.py -- <out_prefix> <w> <h> <first> <last> [shut]
"""

import bpy, math, sys, time

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, RX, RY, F0, F1 = argv[0], int(argv[1]), int(argv[2]), int(argv[3]), int(argv[4])
SHUT = len(argv) > 5 and argv[5] == "shut"  # the morning-after version: stays closed, red light

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RX, RY, 100
sc.render.fps = 30
ee = sc.eevee
ee.taa_render_samples = 32
ee.use_bloom = True
ee.bloom_threshold = 0.9
ee.bloom_intensity = 0.06
ee.use_gtao = True
ee.gtao_distance = 0.6
ee.use_ssr = True
ee.use_soft_shadows = True
ee.shadow_cube_size = "2048"
ee.shadow_cascade_size = "2048"
sc.view_settings.view_transform = "Standard"
sc.view_settings.look = "None"
sc.view_settings.exposure = -0.75


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def mat(name, base, rough=0.5, metal=0.0, emit=None, strength=0.0, coat=0.0, aniso=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Anisotropic"].default_value = aniso
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = strength
    return m


STEEL = mat("BrushedSteel", srgb("#C9CDD2"), 0.28, 1.0, aniso=0.6)
RUBBER = mat("Paddle", srgb("#26282C"), 0.62, 0.0)
BLACK = mat("ReaderBody", srgb("#121316"), 0.35, 0.1, coat=0.6)
# Elizabeth line readers have a white tap disc; the Underground (Shepherd's Bush, Central line) uses the yellow reader
DISC = mat("TapDisc", srgb("#FFD100"), 0.3, 0.0, srgb("#FFD100"), 0.2) if SHUT else mat("TapDisc", srgb("#F3F4F6"), 0.25, 0.0, srgb("#FFFFFF"), 0.25)
GREEN = mat("Arrow", srgb("#2BFF6A"), 0.3, 0, srgb("#2BFF6A"), 2.5)
RED = mat("Cross", srgb("#FF2A2A"), 0.3, 0, srgb("#FF2A2A"), 2.5)
DARKSCREEN = mat("DarkScreen", srgb("#050607"), 0.2)
FLOOR = mat("Granite", srgb("#555A64"), 0.3, 0.0)
PURPLE = mat("Purple", srgb("#6950A1"), 0.4, 0, srgb("#6950A1"), 1.5)
# the morning-after reader display: green until Adam taps, then red
HERO_GLYPH = mat("HeroGlyph", srgb("#2BFF6A"), 0.3, 0, srgb("#2BFF6A"), 2.5)
_hg = HERO_GLYPH.node_tree.nodes["Principled BSDF"]
for _fr, _c in ((36, "#2BFF6A"), (38, "#FF2A2A")):
    _hg.inputs["Emission Color"].default_value = (*srgb(_c), 1)
    _hg.inputs["Emission Color"].keyframe_insert("default_value", frame=_fr)
    _hg.inputs["Base Color"].default_value = (*srgb(_c), 1)
    _hg.inputs["Base Color"].keyframe_insert("default_value", frame=_fr)


def flat(name, hex_col):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    N = m.node_tree.nodes
    for n in list(N):
        N.remove(n)
    e = N.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*srgb(hex_col), 1)
    e.inputs["Strength"].default_value = 2 ** 0.75
    m.node_tree.links.new(e.outputs[0], N.new("ShaderNodeOutputMaterial").inputs["Surface"])
    return m


def rbox(name, loc, size, m, bevel=0.01, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        bv = o.modifiers.new("Bevel", "BEVEL")
        bv.width = bevel
        bv.segments = 4
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def paddle_mesh(name, w=0.44, h=0.92, t=0.04, r=0.17):
    """A tall rounded-rectangle paddle door, like the real ones."""
    import bmesh
    bm = bmesh.new()
    pts = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(9):
            a = math.radians(a0 + k * 90 / 8)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    front = [bm.verts.new((x, -t / 2, z)) for x, z in pts]
    back = [bm.verts.new((x, t / 2, z)) for x, z in pts]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    n = len(pts)
    for i in range(n):
        bm.faces.new((front[i], front[(i + 1) % n], back[(i + 1) % n], back[i]))
    bm.normal_update()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    bv = o.modifiers.new("Bevel", "BEVEL")
    bv.width = 0.012
    bv.segments = 4
    o.data.materials.append(RUBBER)
    for poly in me.polygons:
        poly.use_smooth = True
    return o


# ---------- floor and backdrop: bright station granite, a purple-to-blue gradient wall ----------
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
bpy.context.object.data.materials.append(FLOOR)
world = bpy.data.worlds.new("Station")
sc.world = world
world.use_nodes = True
WN, WL = world.node_tree.nodes, world.node_tree.links
tc, sep, ramp = WN.new("ShaderNodeTexCoord"), WN.new("ShaderNodeSeparateXYZ"), WN.new("ShaderNodeValToRGB")
WL.new(tc.outputs["Generated"], sep.inputs[0])
WL.new(sep.outputs["Z"], ramp.inputs["Fac"])
ramp.color_ramp.elements[0].color = (*srgb("#9AA2B4"), 1)
ramp.color_ramp.elements[1].color = (*srgb("#E8ECF4"), 1)
WL.new(ramp.outputs["Color"], WN["Background"].inputs["Color"])
WN["Background"].inputs["Strength"].default_value = 0.22
# a curved backdrop with the Elizabeth line purple fading into TfL blue
BACK = bpy.data.materials.new("Backdrop")
BACK.use_nodes = True
BN, BL = BACK.node_tree.nodes, BACK.node_tree.links
for n in list(BN):
    BN.remove(n)
outn = BN.new("ShaderNodeOutputMaterial")
em = BN.new("ShaderNodeEmission")
gtc = BN.new("ShaderNodeTexCoord")
gsep = BN.new("ShaderNodeSeparateXYZ")
gramp = BN.new("ShaderNodeValToRGB")
gramp.color_ramp.elements[0].color = (*srgb("#6950A1"), 1)
gramp.color_ramp.elements[1].color = (*srgb("#1C3F94"), 1)
BL.new(gtc.outputs["Generated"], gsep.inputs[0])
BL.new(gsep.outputs["Z"], gramp.inputs["Fac"])
BL.new(gramp.outputs["Color"], em.inputs["Color"])
em.inputs["Strength"].default_value = 1.4
BL.new(em.outputs[0], outn.inputs["Surface"])
# back wall: tall white ceramic panels with thin joints (as at Canary Wharf)
TILE = bpy.data.materials.new("WallTiles")
TILE.use_nodes = True
TN, TL = TILE.node_tree.nodes, TILE.node_tree.links
brick = TN.new("ShaderNodeTexBrick")
brick.inputs["Color1"].default_value = (*srgb("#A3A8B2"), 1)
brick.inputs["Color2"].default_value = (*srgb("#9AA0AA"), 1)
brick.inputs["Mortar"].default_value = (*srgb("#6B707A"), 1)
brick.inputs["Scale"].default_value = 1.0
brick.inputs["Mortar Size"].default_value = 0.006
brick.inputs["Brick Width"].default_value = 0.32
brick.inputs["Row Height"].default_value = 1.2
brick.offset = 0.0
ttc = TN.new("ShaderNodeTexCoord")
TL.new(ttc.outputs["Object"], brick.inputs["Vector"])
TL.new(brick.outputs["Color"], TN["Principled BSDF"].inputs["Base Color"])
TN["Principled BSDF"].inputs["Roughness"].default_value = 0.25
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 3.2, 2.0))
wall = bpy.context.object
wall.scale = (14, 1, 4)
wall.rotation_euler = (math.radians(90), 0, 0)
wall.data.materials.append(TILE)
# dark slatted ceiling with round downlights
CEIL = mat("Ceiling", srgb("#1A1C21"), 0.6, 0.2)
DL = mat("Downlight", (1, 1, 1), 0.2, 0, srgb("#FFF6EA"), 30)
for i in range(-16, 17):
    rbox(f"Slat{i}", (i * 0.22, 0.6, 3.6), (0.09, 6.2, 0.12), CEIL, 0.0)
for gx in (-2.2, -0.8, 0.6, 2.0):
    for gy in (-1.6, 0.4, 2.2):
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.06, depth=0.02, location=(gx, gy, 3.52))
        bpy.context.object.data.materials.append(DL)
        bpy.ops.object.light_add(type="SPOT", location=(gx, gy, 3.5))
        sp = bpy.context.object
        sp.data.energy = 45
        sp.data.spot_size = math.radians(70)
        sp.data.spot_blend = 0.6
        sp.data.color = srgb("#FFF1E0")
# the official roundel (no text). Proportions from the TfL roundel artwork on Wikimedia Commons
# ("Underground (no text).svg"): outer radius 203.13, inner 131.07, bar 500 x 82.17
def roundel(center, size, ring_col, bar_col):
    k = size / 24.0  # size = bar width; the drawing below is in 24-unit terms
    # flat emission so the rendered colour is the official one: Standard view, strength undoes the exposure
    ring_m, bar_m = flat("RoundelRing", ring_col), flat("RoundelBar", bar_col)
    import bmesh
    bm = bmesh.new()
    n = 96
    outer = [bm.verts.new(((24 * 203.13 / 500) * k * math.cos(2 * math.pi * i / n), 0, (24 * 203.13 / 500) * k * math.sin(2 * math.pi * i / n))) for i in range(n)]
    inner = [bm.verts.new(((24 * 131.07 / 500) * k * math.cos(2 * math.pi * i / n), 0, (24 * 131.07 / 500) * k * math.sin(2 * math.pi * i / n))) for i in range(n)]
    for i in range(n):
        bm.faces.new((outer[i], outer[(i + 1) % n], inner[(i + 1) % n], inner[i]))
    me = bpy.data.meshes.new("Ring")
    bm.to_mesh(me)
    bm.free()
    ring = bpy.data.objects.new("RoundelRing", me)
    sc.collection.objects.link(ring)
    ring.location = center
    ring.data.materials.append(ring_m)
    sol = ring.modifiers.new("Thick", "SOLIDIFY")
    sol.thickness = 0.02
    bar = rbox("RoundelBar", (center[0], center[1] - 0.012, center[2]), (24 * k, 0.02, (24 * 82.17 / 500) * k), bar_m, 0.0)
    return ring, bar
# Elizabeth line roundel at Heathrow; the red Underground roundel at Shepherd's Bush the next morning
# mounted high above the gateline so it sits clear of the captions in the 9:16 frame
roundel((-0.3, 3.12, 2.32), 0.72, "#DC241F" if SHUT else "#6950A1", "#0019A8")
# a purple Elizabeth line band along the wall, as on the signage
if not SHUT:
    rbox("Band", (0, 3.17, 1.42), (14, 0.01, 0.07), PURPLE, 0.0)

# ---------- the gateline: three pedestals, two aisles, paddles closing to the middle ----------
PED_W, PED_H, PED_L = 0.22, 1.0, 1.25
AISLE = 0.62
PEDS = [-(AISLE + PED_W), 0.0, AISLE + PED_W]
for i, x in enumerate(PEDS):
    rbox(f"Pedestal{i}", (x, 0, PED_H / 2), (PED_W, PED_L, PED_H), STEEL, 0.015)
    # dark side recess the paddles fold into
    rbox(f"Recess{i}", (x, 0.05, 0.58), (PED_W + 0.004, 0.5, 0.62), BLACK, 0.004)
    # reader head on the entry end of the pedestal, tilted towards the passenger
    head = rbox(f"Reader{i}", (x, -PED_L / 2 + 0.16, PED_H + 0.07), (0.19, 0.24, 0.12), BLACK, 0.02, rot=(math.radians(-14), 0, 0))
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.07, depth=0.008, location=(x, -PED_L / 2 + 0.155, PED_H + 0.14), rotation=(math.radians(-14), 0, 0))
    bpy.context.object.data.materials.append(DISC)
    bpy.ops.object.shade_smooth()
    # slim post with the arrow display
    rbox(f"Post{i}", (x, -PED_L / 2 + 0.38, PED_H + 0.2), (0.05, 0.06, 0.42), BLACK, 0.008)
    rbox(f"Display{i}", (x, -PED_L / 2 + 0.36, PED_H + 0.42), (0.1, 0.08, 0.12), BLACK, 0.012)
    rbox(f"Glyph{i}", (x, -PED_L / 2 + 0.315, PED_H + 0.43), (0.06, 0.005, 0.06), HERO_GLYPH if (SHUT and i == 1) else GREEN, 0.0)
    # small purple label under the reader (the Elizabeth line plate)
    if not SHUT:
        rbox(f"Plate{i}", (x, -PED_L / 2 + 0.005, PED_H - 0.12), (0.12, 0.004, 0.05), PURPLE, 0.0)

# paddles for the hero aisle (between pedestal 0 and 1), hinged at each pedestal
HINGE_Y = 0.12
paddles = []
for side, x in ((-1, PEDS[0] + PED_W / 2), (1, PEDS[1] - PED_W / 2)):
    pivot = bpy.data.objects.new(f"Hinge{side}", None)
    sc.collection.objects.link(pivot)
    pivot.location = (x, HINGE_Y, 0.58)
    p = paddle_mesh(f"Paddle{side}")
    p.parent = pivot
    p.location = (-side * 0.2, 0, 0)  # the paddle reaches into the aisle
    paddles.append((side, pivot))
# and the next aisle, simply closed
for side, x in ((-1, PEDS[1] + PED_W / 2), (1, PEDS[2] - PED_W / 2)):
    p = paddle_mesh(f"PaddleB{side}")
    p.location = (x - side * 0.2, HINGE_Y, 0.58)

# open the hero paddles at frame 40 (closed again only in the morning-after version: never opens)
for side, pivot in paddles:
    pivot.rotation_euler = (0, 0, 0)
    pivot.keyframe_insert("rotation_euler", frame=1)
    pivot.keyframe_insert("rotation_euler", frame=40)
    if not SHUT:
        pivot.rotation_euler = (0, 0, side * math.radians(-84))
        pivot.keyframe_insert("rotation_euler", frame=52)

# ---------- the phone: comes down onto the reader of pedestal 1 ----------
PHONE_SCREEN = mat("PhoneScreen", srgb("#101318"), 0.15, 0, srgb("#7A5FD0"), 1.6)
PHONE_BODY = mat("PhoneBody", srgb("#5E1626"), 0.3, 0.85)  # Adam's burgundy iPhone, as in the Maps episode
phone = rbox("Phone", (0, 0, 0), (0.072, 0.0085, 0.15), PHONE_BODY, 0.006)
scr = rbox("PhoneScreenFace", (0, -0.0046, 0), (0.067, 0.001, 0.145), PHONE_SCREEN, 0.004)
scr.parent = phone
reader_top = (PEDS[1], -PED_L / 2 + 0.15, PED_H + 0.2)
phone.rotation_euler = (math.radians(-38), 0, math.radians(-12))  # screen towards Adam, top leaning onto the reader
phone.location = (reader_top[0] + 0.22, reader_top[1] - 0.55, reader_top[2] + 0.06)
phone.keyframe_insert("location", frame=1)
phone.location = (reader_top[0] - 0.01, reader_top[1] - 0.07, reader_top[2] + 0.02)
phone.keyframe_insert("location", frame=34)
phone.keyframe_insert("location", frame=44)
phone.location = (reader_top[0] - 0.3, reader_top[1] + 0.45, reader_top[2] + 0.05)
if SHUT:  # refused: the phone comes back towards Adam instead of going through
    phone.location = (reader_top[0] + 0.18, reader_top[1] - 0.5, reader_top[2] + 0.02)
phone.keyframe_insert("location", frame=70)

# ---------- lights: soft key, cool rim, overhead station strip ----------
bpy.ops.object.light_add(type="AREA", location=(1.6, -2.2, 2.4))
k = bpy.context.object
k.data.size = 2.5
k.data.energy = 380
k.data.color = srgb("#FFF3E6")
k.rotation_euler = (math.radians(55), 0, math.radians(35))
bpy.ops.object.light_add(type="AREA", location=(-2.0, 1.5, 2.0))
r = bpy.context.object
r.data.size = 2.0
r.data.energy = 700
r.data.color = srgb("#8FA8FF")
r.rotation_euler = (math.radians(-55), 0, math.radians(-140))
bpy.ops.object.light_add(type="AREA", location=(0, 0, 3.2))
o = bpy.context.object
o.data.shape = "RECTANGLE"
o.data.size, o.data.size_y = 0.3, 6
o.data.energy = 500

# ---------- camera: low three-quarter, slow push in on the reader ----------
bpy.ops.object.camera_add()
cam = bpy.context.object
sc.camera = cam
cam.data.lens = 30
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 2.2
look = bpy.data.objects.new("Look", None)
sc.collection.objects.link(look)
look.location = (PEDS[1] - 0.2, -0.2, 0.95)
cam.data.dof.focus_object = look
tr = cam.constraints.new("TRACK_TO")
tr.target = look
tr.track_axis = "TRACK_NEGATIVE_Z"
tr.up_axis = "UP_Y"
cam.location = (-0.3, -1.95, 1.55)
cam.keyframe_insert("location", frame=1)
cam.location = (-0.34, -1.58, 1.45)
cam.keyframe_insert("location", frame=90)

sc.frame_start, sc.frame_end = F0, F1
sc.render.filepath = OUT
t = time.time()
bpy.context.scene.render.use_overwrite = False  # resumable: skip frames already on disk
bpy.ops.render.render(animation=True)
print("RENDER_SECONDS", round(time.time() - t, 1), "frames", F1 - F0 + 1)
