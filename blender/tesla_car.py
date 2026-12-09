"""Hero shot for the Tesla FSD episode: a white crossover with Model Y proportions on a wet night road.

    blender -b --factory-startup --python blender/tesla_car.py -- <out_prefix> <width> <height> <first> <last>

Renders frames first..last (inclusive) to <out_prefix>####.png. Frame 1 alone is the look test.
The car is our own model built to the published proportions (4.75 m long, 1.92 m wide, 1.62 m tall,
2.89 m wheelbase); no badges or logos.
"""

import bpy, bmesh, math, random, sys, time
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, RX, RY, F0, F1 = argv[0], int(argv[1]), int(argv[2]), int(argv[3]), int(argv[4])
random.seed(3)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RX, RY, 100
sc.render.fps = 30
ee = sc.eevee
ee.taa_render_samples = 24
ee.use_bloom = True
ee.bloom_threshold = 1.0
ee.bloom_intensity = 0.05
ee.bloom_radius = 6
ee.use_gtao = True
ee.use_ssr = True
ee.ssr_quality = 0.5
ee.ssr_thickness = 0.4
ee.use_soft_shadows = True
ee.shadow_cube_size = "1024"
ee.shadow_cascade_size = "2048"
ee.use_motion_blur = True
ee.motion_blur_shutter = 0.4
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
    b.inputs["Coat Roughness"].default_value = 0.03
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = strength
    return m


PAINT = mat("Paint", srgb("#E9ECEF"), 0.28, 0.15, coat=1.0)
GLASS = mat("Glass", srgb("#0C121C"), 0.02, 0.35, coat=1.0)
TYRE = mat("Tyre", srgb("#111214"), 0.75)
RIM = mat("Rim", srgb("#6B7280"), 0.3, 0.9)
TRIM = mat("Trim", srgb("#0B0C0F"), 0.4, 0.2)
HEAD = mat("Head", (1, 1, 1), 0.2, 0, srgb("#EAF2FF"), 60)
TAIL = mat("Tail", srgb("#FF2A2A"), 0.2, 0, srgb("#FF1E1E"), 30)

# ---------- the body: lofted cross-sections, then subdivided ----------
L, HW = 4.75, 0.95  # length, half width


def section(s):
    """s = 0 at the nose, 1 at the tail. Returns bottom, top, half width, belt line height.
    Profile follows a Model Y-like crossover: short rounded nose, steep long windscreen,
    one continuous roof arc into a fastback with a small lip at the tail."""
    def lerp(a, b, t):
        return a + (b - a) * max(0.0, min(1.0, t))

    def sm(t):
        t = max(0.0, min(1.0, t))
        return t * t * (3 - 2 * t)

    if s < 0.04:
        top = 0.66 + 0.22 * math.sin((s / 0.04) * math.pi / 2)  # rounded nose, tall front
    elif s < 0.22:
        top = lerp(0.88, 1.02, (s - 0.04) / 0.18)  # short, rising hood
    elif s < 0.42:
        top = lerp(1.02, 1.55, sm((s - 0.22) / 0.20) ** 0.8)  # steep windscreen
    elif s < 0.92:
        k = (s - 0.42) / 0.50
        top = 1.55 + 0.07 * math.sin(k * math.pi * 0.6) - 0.44 * k ** 2.4  # high roof, late fastback
    else:
        top = lerp(1.15, 1.04, (s - 0.92) / 0.08)
    if s < 0.06:
        bottom = lerp(0.34, 0.22, s / 0.06)
    elif s > 0.92:
        bottom = lerp(0.22, 0.40, (s - 0.92) / 0.08)
    else:
        bottom = 0.21
    hw = HW * (0.78 + 0.22 * math.sin(min(1, s / 0.1) * math.pi / 2) if s < 0.1 else (lerp(1.0, 0.86, (s - 0.9) / 0.1) if s > 0.9 else 1.0))
    belt = top if s < 0.22 else min(top, 1.04 + 0.08 * (s - 0.22) / 0.7)
    return bottom, top, hw, belt


NS, NR = 110, 72
bm = bmesh.new()
rings = []
for i in range(NS + 1):
    s = i / NS
    s = 0.5 - 0.5 * math.cos(s * math.pi)  # denser near the ends
    b, t, hw, belt = section(s)
    y = (0.5 - s) * L  # +y is forward
    ring = []
    for k in range(NR):
        a = 2 * math.pi * k / NR
        u, v = math.cos(a), math.sin(a)
        xs = math.copysign(abs(u) ** 0.5, u)
        ys = math.copysign(abs(v) ** 0.5, v)
        z = b + (ys + 1) / 2 * (t - b)
        q = max(0.0, (z - belt + 0.04) / max(0.05, t - belt + 0.04))
        taper = 1.0 - 0.26 * q ** 1.3
        ring.append(bm.verts.new((xs * hw * taper, y, z)))
    rings.append(ring)
for i in range(NS):
    for k in range(NR):
        bm.faces.new((rings[i][k], rings[i][(k + 1) % NR], rings[i + 1][(k + 1) % NR], rings[i + 1][k]))
bm.faces.new(list(reversed(rings[0])))
bm.faces.new(rings[-1])
bm.normal_update()
me = bpy.data.meshes.new("Body")
bm.to_mesh(me)
bm.free()
body = bpy.data.objects.new("Body", me)
sc.collection.objects.link(body)
CAR = [body]
body.data.materials.append(PAINT)
body.data.materials.append(GLASS)
# glass: the greenhouse above the belt line, from the windscreen to the rear window
for p in me.polygons:
    c = p.center
    s = 0.5 - c.y / L
    _, top, _, belt = section(max(0, min(1, s)))
    if 0.27 < s < 0.94 and c.z > belt + 0.02:
        p.material_index = 1
for p in me.polygons:
    p.use_smooth = True
# dense cage, smooth shading: the shape stays exactly on the profile (a subdivision cage would sag)

# wheel arches cut out of the body
WB, TRACK, WR = 2.89, 1.64, 0.37
AXLES = [L / 2 - 0.92, L / 2 - 0.92 - WB]
for ay in AXLES:
    bpy.ops.mesh.primitive_cylinder_add(radius=WR + 0.07, depth=2.4, location=(0, ay, WR), rotation=(0, math.pi / 2, 0))
    cutter = bpy.context.object
    cutter.hide_render = True
    cutter.display_type = "WIRE"
    CAR.append(cutter)
    boo = body.modifiers.new(f"Arch{ay:.1f}", "BOOLEAN")
    boo.object = cutter
    boo.operation = "DIFFERENCE"
    boo.solver = "FAST"

# wheels: tyre, aero rim, hub
for ay in AXLES:
    for side in (-1, 1):
        x = side * (TRACK / 2 + 0.02)
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=WR, depth=0.26, location=(x, ay, WR), rotation=(0, math.pi / 2, 0))
        tyre = bpy.context.object
        tyre.data.materials.append(TYRE)
        bpy.ops.object.shade_smooth()
        CAR.append(tyre)
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=WR * 0.72, depth=0.02, location=(x + side * 0.13, ay, WR), rotation=(0, math.pi / 2, 0))
        bpy.context.object.data.materials.append(RIM)
        CAR.append(bpy.context.object)
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=WR * 0.16, depth=0.03, location=(x + side * 0.145, ay, WR), rotation=(0, math.pi / 2, 0))
        bpy.context.object.data.materials.append(TRIM)
        CAR.append(bpy.context.object)

# full-width light bars, mirrors, a dark lower trim line
def box(loc, size, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.scale = size
    o.data.materials.append(m)
    return o


CAR.append(box((0, (0.5 - 0.03) * L, 0.64), (1.45, 0.06, 0.025), HEAD))
CAR.append(box((0, (0.5 - 0.985) * L, 0.95), (1.55, 0.06, 0.03), TAIL))
for side in (-1, 1):
    CAR.append(box((side * 0.98, L / 2 - 1.5, 1.02), (0.16, 0.1, 0.09), PAINT))

# ---------- the road: wet asphalt, lane lines, streetlights, distant city lights ----------
ROAD = mat("Asphalt", srgb("#0B0D12"), 0.12, 0.0)
LINE = mat("Line", srgb("#C9CED8"), 0.4, 0, srgb("#C9CED8"), 0.6)
box((0, 0, -0.02), (14, 600, 0.04), ROAD)
GRASS = mat("Verge", srgb("#07090C"), 0.9)
box((-30, 0, -0.03), (40, 600, 0.04), GRASS)
box((30, 0, -0.03), (40, 600, 0.04), GRASS)
for yy in range(-300, 300, 9):
    box((-1.8, yy, 0.003), (0.12, 3.5, 0.01), LINE)
    box((1.8, yy, 0.003), (0.12, 3.5, 0.01), LINE)
box((-5.3, 0, 0.003), (0.14, 600, 0.01), LINE)
box((5.3, 0, 0.003), (0.14, 600, 0.01), LINE)
LAMP = mat("Lamp", (1, 1, 1), 0.3, 0, srgb("#FFD6A8"), 40)
POLE = mat("Pole", srgb("#2A2E36"), 0.5, 0.7)
for yy in range(-240, 240, 28):
    for side in (-1, 1):
        box((side * 7.2, yy, 4.5), (0.12, 0.12, 9), POLE)
        box((side * 6.2, yy, 9.0), (2.2, 0.15, 0.1), POLE)
        box((side * 5.3, yy, 8.92), (0.6, 0.3, 0.08), LAMP)
        bpy.ops.object.light_add(type="POINT", location=(side * 5.3, yy, 8.6))
        l = bpy.context.object.data
        l.energy = 900
        l.color = srgb("#FFD6A8")
        l.shadow_soft_size = 0.4
CITY = mat("City", (1, 1, 1), 0.5, 0, srgb("#9DB8FF"), 8)
CITYW = mat("CityW", (1, 1, 1), 0.5, 0, srgb("#FFC98A"), 8)
for k in range(260):
    x = random.choice([-1, 1]) * random.uniform(30, 160)
    y = random.uniform(-100, 400)
    z = random.uniform(0.5, 30)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(0.2, 0.6), location=(x, y, z), segments=8, ring_count=6)
    bpy.context.object.data.materials.append(random.choice([CITY, CITYW]))

# world: deep night blue
world = bpy.data.worlds.new("Night")
sc.world = world
world.use_nodes = True
WN, WL = world.node_tree.nodes, world.node_tree.links
tc = WN.new("ShaderNodeTexCoord")
sep = WN.new("ShaderNodeSeparateXYZ")
mr = WN.new("ShaderNodeMapRange")
mr.inputs["From Min"].default_value = -0.02
mr.inputs["From Max"].default_value = 0.16
ramp = WN.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = (*srgb("#C8735C"), 1)
ramp.color_ramp.elements[0].position = 0.0
mid = ramp.color_ramp.elements.new(0.25)
mid.color = (*srgb("#3B2F6E"), 1)
ramp.color_ramp.elements[2].color = (*srgb("#0B1230"), 1)
ramp.color_ramp.elements[2].position = 0.7
WL.new(tc.outputs["Generated"], sep.inputs[0])
WL.new(sep.outputs["Z"], mr.inputs["Value"])
WL.new(mr.outputs["Result"], ramp.inputs["Fac"])
WL.new(ramp.outputs["Color"], WN["Background"].inputs["Color"])
WN["Background"].inputs["Strength"].default_value = 1.0
# a soft key light from above for the paint
for side in (-1, 1):
    bpy.ops.object.light_add(type="AREA", location=(side * 6 + 2, 40, 5.5), rotation=(0, side * math.radians(60), 0))
    strip = bpy.context.object
    strip.data.shape = "RECTANGLE"
    strip.data.size = 0.4
    strip.data.size_y = 120
    strip.data.energy = 3500
    strip.data.color = srgb("#CFDDFF")

# ---------- animation: the car drives forward, the camera tracks it ----------
rig = bpy.data.objects.new("CarRig", None)
sc.collection.objects.link(rig)
for o in CAR:
    o.parent = rig
SPEED = 0.9  # metres per frame (about 60 mph)
rig.location = (2.0, 0, 0)
rig.keyframe_insert("location", frame=1)
rig.location = (2.0, SPEED * 150, 0)
rig.keyframe_insert("location", frame=151)
for fc in rig.animation_data.action.fcurves:
    for kp in fc.keyframe_points:
        kp.interpolation = "LINEAR"

bpy.ops.object.camera_add()
cam = bpy.context.object
sc.camera = cam
cam.data.lens = 45
cam.data.dof.use_dof = True
cam.data.dof.focus_object = rig
cam.data.dof.aperture_fstop = 2.0
cam.parent = rig
# front three-quarter, low, swinging round to the side as the shot goes on
for fr, loc in [(1, (-3.9, 6.9, 1.05)), (151, (-5.4, 0.4, 1.2))]:
    cam.location = loc
    cam.keyframe_insert("location", frame=fr)
look = bpy.data.objects.new("Look", None)
sc.collection.objects.link(look)
look.parent = rig
look.location = (0, 0.2, 0.85)
tr = cam.constraints.new("TRACK_TO")
tr.target = look
tr.track_axis = "TRACK_NEGATIVE_Z"
tr.up_axis = "UP_Y"

bpy.ops.object.light_add(type="AREA", location=(0, -4, 3.2))
rim = bpy.context.object
rim.data.size = 3
rim.data.energy = 800
rim.data.color = srgb("#F0B48A")
rim.parent = rig
rt = rim.constraints.new("TRACK_TO")
rt.target = look
rt.track_axis = "TRACK_NEGATIVE_Z"
rt.up_axis = "UP_Y"

sc.frame_start, sc.frame_end = F0, F1
sc.render.filepath = OUT
sc.render.image_settings.file_format = "PNG"
t = time.time()
bpy.ops.render.render(animation=True)
print("RENDER_SECONDS", round(time.time() - t, 1), "frames", F1 - F0 + 1)
