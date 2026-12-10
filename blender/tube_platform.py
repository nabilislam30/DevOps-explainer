"""An Elizabeth line Class 345 pulling into an underground platform at Heathrow Terminals 2 & 3.
Reference: Class 345 photos on Wikimedia Commons (CC BY-SA 4.0, see the episode credits): white body,
purple lower door panels, dark window band, black wraparound windscreen, black lower front with lights,
orange destination display. Trains from Heathrow Terminals 2 & 3 run to Abbey Wood and Shenfield (TfL).

    blender -b --factory-startup --python blender/tube_platform.py -- <out_prefix> <w> <h> <first> <last>
"""

import bpy, math, os, random, sys, time
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, RX, RY, F0, F1 = argv[0], int(argv[1]), int(argv[2]), int(argv[3]), int(argv[4])

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RX, RY, 100
sc.render.fps = 30
ee = sc.eevee
ee.taa_render_samples = 20
ee.use_bloom = True
ee.bloom_threshold = 0.9
ee.bloom_intensity = 0.06
ee.use_gtao = True
ee.gtao_distance = 1.0
ee.use_ssr = False
ee.use_soft_shadows = False
ee.shadow_cube_size = "1024"
ee.shadow_cascade_size = "2048"
ee.use_motion_blur = True
ee.motion_blur_shutter = 0.5
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = -0.3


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


def box(name, loc, size, m, bevel=0.0, seg=3, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        bv = o.modifiers.new("Bevel", "BEVEL")
        bv.width = bevel
        bv.segments = seg
        bv.limit_method = "NONE"
    o.data.materials.append(m)
    if parent:
        o.parent = parent
    return o


def text(body, loc, size, m, parent=None, rot=(math.radians(90), 0, math.radians(90)), align="LEFT"):
    cu = bpy.data.curves.new("T", "FONT")
    cu.body = body
    cu.size = size
    cu.align_x = align
    cu.align_y = "CENTER"
    o = bpy.data.objects.new("T", cu)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    o.data.materials.append(m)
    if parent:
        o.parent = parent
    return o


# ---------- materials ----------
WHITE = mat("TrainWhite", "#ECEAE6", 0.3, 0.0, coat=0.7)
GREYLOW = mat("TrainLower", "#3A3D44", 0.45, 0.2)
GLASS = mat("Glass", "#07090D", 0.06, 0.0, coat=1.0)
PURPLE = mat("ElizabethPurple", "#6950A1", 0.35, 0.0, coat=0.5)
DOORGREY = mat("DoorGrey", "#C9C8CC", 0.35, 0.1, coat=0.5)
BLACK = mat("CabBlack", "#0C0D10", 0.25, 0.1, coat=0.8)
ROOF = mat("Roof", "#8E9198", 0.5, 0.3)
HEAD = mat("Headlight", "#FFFFFF", 0.2, 0, emit="#FFF6E8", strength=30)
DEST = mat("Destination", "#FF9A2E", 0.3, 0, emit="#FF8C1A", strength=6)
INTERIOR = mat("Interior", "#EDEBE3", 0.4, 0, emit="#FFF3DC", strength=1.4)
PLATFORM = mat("Platform", "#8C9098", 0.5)
EDGE = mat("EdgeLine", "#E8C21C", 0.5)  # the yellow safety line at the platform edge
TACTILE = mat("Tactile", "#BFC2C8", 0.6)
CONC = mat("Concrete", "#A4A8B0", 0.7)
CLAD = mat("Cladding", "#D7D9DE", 0.35, 0.1)
RAIL = mat("Rail", "#9AA0A8", 0.25, 1.0)
BALLAST = mat("TrackBed", "#2A2C30", 0.9)
LIGHTSTRIP = mat("LightStrip", "#FFFFFF", 0.2, 0, emit="#F4F7FF", strength=12)
RING = mat("RoundelPurple", "#6950A1", 0.5)
BAR = mat("RoundelBlue", "#0019A8", 0.5)
BOARD = mat("Board", "#0A0B0E", 0.3, 0.2)
AMBER = mat("BoardText", "#FF9A2E", 0.3, 0, emit="#FF9A2E", strength=5)

# ---------- the station ----------
PT = 1.1      # platform height above rail
EDGE_Y = 1.62  # platform edge
LEN = 220
box("Platform", (0, EDGE_Y + 4.5, PT / 2), (LEN, 9, PT), PLATFORM)
box("EdgeLine", (0, EDGE_Y + 0.12, PT + 0.003), (LEN, 0.1, 0.006), EDGE)
box("Tactile", (0, EDGE_Y + 0.75, PT + 0.004), (LEN, 0.4, 0.008), TACTILE)
box("TrackBed", (0, -1.0, -0.1), (LEN, 6, 0.2), BALLAST)
for y in (-0.72, 0.72):
    box(f"Rail{y}", (0, y, 0.08), (LEN, 0.07, 0.15), RAIL)
box("OppWall", (0, -3.6, 3.5), (LEN, 0.3, 7), CONC)
box("BackWall", (0, EDGE_Y + 8.6, 3.5), (LEN, 0.3, 7), CLAD)
box("Ceiling", (0, 3.0, 7.0), (LEN, 13.5, 0.3), CONC)
box("BackBand", (0, EDGE_Y + 8.44, 2.2), (LEN, 0.02, 0.14), mat("BandPurple", "#6950A1", 0.4, 0, emit="#6950A1", strength=0.8))
box("FarPanel", (0, -3.44, 2.8), (LEN, 0.02, 2.2), mat("FarPanel", "#20294A", 0.5))
# long light lines along the ceiling, as in the modern stations
for y in (-1.0, 2.6, 6.2):
    box(f"Light{y}", (0, y, 6.82), (LEN, 0.18, 0.05), LIGHTSTRIP)
# roundels on the back wall (no lettering)
import bmesh
def roundel(x, z, size, y):
    k = size / 24.0
    bm = bmesh.new()
    n = 72
    ro, ri = 24 * 203.13 / 500 * k, 24 * 131.07 / 500 * k
    outer = [bm.verts.new((x + ro * math.cos(2 * math.pi * i / n), y, z + ro * math.sin(2 * math.pi * i / n))) for i in range(n)]
    inner = [bm.verts.new((x + ri * math.cos(2 * math.pi * i / n), y, z + ri * math.sin(2 * math.pi * i / n))) for i in range(n)]
    for i in range(n):
        bm.faces.new((outer[i], outer[(i + 1) % n], inner[(i + 1) % n], inner[i]))
    me = bpy.data.meshes.new("Ring")
    bm.to_mesh(me)
    bm.free()
    r = bpy.data.objects.new("Ring", me)
    sc.collection.objects.link(r)
    r.data.materials.append(RING)
    box("Bar", (x, y - 0.02, z), (24 * k, 0.02, 24 * 82.17 / 500 * k), BAR)
for x in range(-90, 40, 18):
    roundel(x, 3.4, 1.6, EDGE_Y + 8.4)

# hanging departure screen above the platform
board = bpy.data.objects.new("BoardRig", None)
sc.collection.objects.link(board)
board.location = (0.5, EDGE_Y + 1.35, 4.5)
box("BoardBody", (0, 0, 0), (0.12, 2.6, 0.7), BOARD, 0.02, parent=board)
for dy in (-0.9, 0.9):
    box("Hanger", (0, dy, 1.0), (0.03, 0.03, 1.4), ROOF, parent=board)
# the face towards the camera (+x); seen from there, +y is to the right
rot = (math.radians(90), 0, math.radians(90))
text("1  Abbey Wood", (0.065, -1.18, 0.16), 0.2, AMBER, parent=board, rot=rot)
text("2 min", (0.065, 1.18, 0.16), 0.2, AMBER, parent=board, rot=rot, align="RIGHT")
text("2  Shenfield", (0.065, -1.18, -0.16), 0.2, AMBER, parent=board, rot=rot)
text("12 min", (0.065, 1.18, -0.16), 0.2, AMBER, parent=board, rot=rot, align="RIGHT")

# ---------- people waiting: simple figures, a few with suitcases (it's the airport) ----------
random.seed(4)
COATS = ["#2B3550", "#4A4F5C", "#5B4A6E", "#2F3A3A", "#6B5D52", "#394867"]
def person(x, y, h=1.75, coat="#2B3550", case=False, staff=False):
    rig = bpy.data.objects.new("Person", None)
    sc.collection.objects.link(rig)
    rig.location = (x, y, PT)
    cm = mat(f"Coat{x}{y}", coat, 0.7)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.2, depth=h * 0.5, location=(0, 0, h * 0.53))
    t = bpy.context.object
    t.scale = (1.0, 0.7, 1)
    t.data.materials.append(cm)
    t.parent = rig
    bev = t.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.09
    bev.segments = 4
    for side in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.075, depth=h * 0.46, location=(0, side * 0.09, h * 0.23))
        leg = bpy.context.object
        leg.data.materials.append(mat(f"Leg{x}{y}{side}", "#1C1E24", 0.7))
        leg.parent = rig
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.11, location=(0, 0, h * 0.89))
    hd = bpy.context.object
    hd.data.materials.append(mat(f"Skin{x}{y}", random.choice(["#8D5B3E", "#C68E67", "#E2B595", "#5E3B28"]), 0.6))
    hd.parent = rig
    if staff:  # station staff: dark uniform with a hi-vis vest
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.215, depth=h * 0.3, location=(0, 0, h * 0.6))
        v = bpy.context.object
        v.scale = (1.0, 0.72, 1)
        v.data.materials.append(mat("Vest", "#FF7A1A", 0.5, 0, emit="#FF7A1A", strength=0.3))
        v.parent = rig
    if case:
        box("Case", (0.05, -0.38, 0.36), (0.25, 0.42, 0.62), mat(f"Case{x}{y}", random.choice(["#1F2A44", "#6E7480", "#3C2B55"]), 0.3, 0.2, coat=0.6), 0.04, parent=rig)
        box("Handle", (0.05, -0.38, 0.78), (0.02, 0.2, 0.24), ROOF, parent=rig)
    rig.rotation_euler = (0, 0, random.uniform(-0.5, 0.5) + math.pi / 2)
    return rig
for i, (x, y) in enumerate(((-6, 4.2), (-11, 3.6), (-15, 5.1), (-21, 3.9), (-27, 4.6), (-34, 3.7), (-40, 5.2), (-48, 4.1), (-3, 6.4), (-24, 6.8))):
    person(x, y, random.uniform(1.62, 1.86), COATS[i % len(COATS)], case=(i % 3 == 0))
person(-1.5, 3.9, 1.78, "#1D2536", staff=True)

# ---------- the Class 345 ----------
train = bpy.data.objects.new("Train", None)
sc.collection.objects.link(train)
BW, CAR = 2.78, 22.5
Z0, Z1 = 0.45, 3.85
def car_body(x0, x1, cab=False):
    L = x1 - x0
    xc = (x0 + x1) / 2
    box("Skirt", (xc, 0, Z0 + 0.3), (L, BW - 0.12, 0.6), GREYLOW, 0.05, parent=train)
    box("Body", (xc, 0, 2.1), (L, BW, 2.3), WHITE, 0.08, parent=train)
    box("Roof", (xc, 0, 3.45), (L - 0.2, BW - 0.25, 0.75), ROOF, 0.3, 5, parent=train)
    # window band on the platform side (+y), with lit interiors
    for k in range(int(L // 3.2)):
        wx = x0 + 1.6 + k * 3.2
        box("Window", (wx, BW / 2 + 0.002, 2.45), (2.2, 0.02, 0.95), GLASS, 0.06, parent=train)
        box("Inside", (wx, BW / 2 - 0.3, 2.45), (2.1, 0.02, 0.9), INTERIOR, parent=train)
    # two pairs of doors, purple lower panels
    for dx in (L * 0.28, L * 0.72):
        d = x0 + dx
        box("Door", (d, BW / 2 + 0.006, 1.95), (1.6, 0.02, 2.0), DOORGREY, 0.03, parent=train)
        box("DoorPurple", (d, BW / 2 + 0.012, 1.42), (1.6, 0.02, 0.9), PURPLE, 0.02, parent=train)
        box("DoorGlass", (d - 0.4, BW / 2 + 0.014, 2.45), (0.5, 0.02, 0.8), GLASS, 0.05, parent=train)
        box("DoorGlass", (d + 0.4, BW / 2 + 0.014, 2.45), (0.5, 0.02, 0.8), GLASS, 0.05, parent=train)
        box("DoorSeam", (d, BW / 2 + 0.018, 1.95), (0.025, 0.02, 2.0), BLACK, parent=train)
    for wx in (x0 + 4, x1 - 4):
        for wy in (-0.72, 0.72):
            bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.42, depth=0.12, location=(wx, wy, 0.42), rotation=(math.radians(90), 0, 0))
            w = bpy.context.object
            w.data.materials.append(GREYLOW)
            w.parent = train
# three cars behind the cab, cab car at the front (front end at x = 0, facing +x)
for c in range(4):
    car_body(-(c + 1) * CAR + 0.3, -c * CAR - 0.3 - (2.9 if c == 0 else 0))
# the cab: white rounded shell, black wraparound windscreen, black lower front with lights
cab = bpy.data.objects.new("Cab", None)
sc.collection.objects.link(cab)
cab.parent = train
# the nose: a rounded lower body, the upper part stepping back under the black wraparound windscreen,
# and a black lower front panel carrying the lights
box("CabLower", (-1.2, 0, 1.2), (2.8, BW, 1.5), WHITE, 0.45, 8, parent=cab)
box("CabUpper", (-1.55, 0, 2.85), (2.5, BW - 0.04, 2.0), WHITE, 0.6, 8, parent=cab)
box("Windscreen", (-0.95, 0, 2.78), (1.62, BW + 0.03, 1.32), GLASS, 0.5, 8, parent=cab)
box("LowerFront", (-0.05, 0, 1.18), (0.62, BW - 0.3, 0.95), BLACK, 0.22, 6, parent=cab)
box("Skirt", (-1.0, 0, 0.55), (2.0, BW - 0.2, 0.5), BLACK, 0.12, parent=cab)
for side in (-1, 1):
    for k, (dy, dz) in enumerate(((0.95, 1.38), (0.95, 1.08), (0.66, 1.23))):
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.085, depth=0.05, location=(0.27, side * dy, dz), rotation=(0, math.radians(90), 0))
        h = bpy.context.object
        h.data.materials.append(HEAD if k < 2 else mat("TailOff", "#3A0A0A", 0.3))
        h.parent = cab
# destination display just inside the top of the windscreen, leaning back with the glass
tilt = bpy.data.objects.new("DestTilt", None)
sc.collection.objects.link(tilt)
tilt.location = (-0.13, 0, 3.25)
tilt.rotation_euler = (0, 0, 0)
tilt.parent = cab
dest = text("Abbey Wood", (0.03, 0.0, 0.0), 0.2, DEST, parent=tilt, rot=(math.radians(90), 0, math.radians(90)), align="CENTER")
# headlight beams onto the track
bpy.ops.object.light_add(type="SPOT", location=(0.4, 0, 1.3))
beam = bpy.context.object
beam.data.energy = 900
beam.data.spot_size = math.radians(40)
beam.data.color = srgb("#FFF4E2")
beam.rotation_euler = (0, math.radians(95), 0)
beam.parent = train

# arrival: decelerating to a stop with the cab just past the camera's spot
STOP_X = 2.0
def train_x(fr):
    t = min(1.0, max(0.0, (fr - 1) / 125))
    return STOP_X - 160 * (1 - t) ** 2.2
for fr in range(1, 151):
    train.location = (train_x(fr), 0, 0)
    train.keyframe_insert("location", frame=fr)

# ---------- lights ----------
for x in range(-100, 30, 24):
    bpy.ops.object.light_add(type="AREA", location=(x, 2.4, 6.6))
    l = bpy.context.object
    l.data.size, l.data.shape, l.data.size_y = 22, "RECTANGLE", 1.2
    l.data.energy = 1800
    l.data.color = srgb("#F2F5FF")
    l.rotation_euler = (0, 0, 0)
world = bpy.data.worlds.new("Station")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (*srgb("#1A1F2E"), 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.5

# ---------- camera: on the platform, looking up the line as the train comes in ----------
bpy.ops.object.camera_add()
cam = bpy.context.object
sc.camera = cam
cam.data.lens = 30
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 4.0
look = bpy.data.objects.new("Look", None)
sc.collection.objects.link(look)
cam.data.dof.focus_object = look
trk = cam.constraints.new("TRACK_TO")
trk.target = look
trk.track_axis = "TRACK_NEGATIVE_Z"
trk.up_axis = "UP_Y"
for fr, cl, lk in ((1, (9.5, 3.4, 2.55), (-30, 0.6, 2.3)), (150, (8.6, 3.2, 2.45), (-10, 0.4, 2.2))):
    cam.location = cl
    look.location = lk
    cam.keyframe_insert("location", frame=fr)
    look.keyframe_insert("location", frame=fr)

sc.frame_start, sc.frame_end = F0, F1
sc.render.filepath = OUT
t0 = time.time()
bpy.ops.render.render(animation=True)
print("RENDER_SECONDS", round(time.time() - t0, 1), "frames", F1 - F0 + 1)
