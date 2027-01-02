"""Adam-Reference.png: four views in a row on one studio floor, 4320 x 1920.

blender -b --factory-startup --python-exit-code 1 -P reference.py -- <output folder> [scale] [samples]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import bpy, math, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
import build, look, rig as R
from expressions import express
from lib import *

arg = sys.argv[sys.argv.index("--") + 1:]
OUT, K, SAMPLES = arg[0], float(arg[1]) if len(arg) > 1 else 1., int(arg[2]) if len(arg) > 2 else 64
W, H, TOP = 4320, 1920, 1.45                       # TOP: height of the hair in model units
os.makedirs(OUT, exist_ok=True)

# name: left and right edge of the picture part, where his middle and the top of his hair go, pixels per model unit, distance, camera height, angle
VIEWS = {"1_full": (0, 1010, 528, 300, 236, 6.2, 1.18, 0), "2_portrait": (930, 2200, 1545, 236, 570, 5.0, 1.36, 0),
         "3_surprised": (2040, 3420, 2728, 262, 396, 5.0, 1.34, 0), "4_back": (3360, 4320, 3800, 232, 404, 5.0, 1.42, 207)}


def view(x0, x1, cx, top, ppu, D, zc, turn):
    a = math.radians(turn)
    w = x1 - x0
    cam = look.camera((-math.sin(a) * D * -1, -math.cos(a) * D, zc), (0, 0, zc), 50, (round(w * K), round(H * K)))
    d, ppm = cam.data, ppu / SCALE
    d.sensor_fit, d.sensor_height = "VERTICAL", 36
    d.lens = ppm * D * 36 / H
    d.shift_x = (w / 2 - (cx - x0)) / H
    d.shift_y = (top + (world([0, 0, TOP])[2] - zc) * ppm - H / 2) / H


def render(name):
    bpy.context.scene.render.filepath = f"{OUT}/{name}.png"
    bpy.ops.render.render(write_still=True)


rig, obs, faces = build.make()
look.studio(5.6)
look.gpu(SAMPLES)
sc = bpy.context.scene
sc.render.image_settings.color_mode = "RGBA"
grid = bpy.data.objects["grid"]

# the empty floor, once, for the whole width
for o in obs:
    o.hide_render = True
view(0, W, W / 2, *VIEWS["1_full"][3:])
sc.cycles.samples = 32
render("0_floor")
for o in obs:
    o.hide_render = False
grid.hide_render = True
sc.render.film_transparent = True
sc.cycles.samples = SAMPLES

POSES = {"1_full": lambda: express("Friendly smile"), "2_portrait": lambda: express("Friendly smile"),
         "3_surprised": lambda: express("Shock", R.surprised()), "4_back": lambda: R.relaxed().rot("head", z=-14)}
for n, v in VIEWS.items():
    POSES[n]().apply(rig, faces)
    bpy.data.objects["floor"].hide_render = n != "1_full"
    view(*v)
    render(n)

# lay the four figures on the floor picture
def pixels(n):
    im = bpy.data.images.load(f"{OUT}/{n}.png", check_existing=False)
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(h, w, 4)
base = pixels("0_floor")[..., :3].copy()
for n, v in VIEWS.items():
    p, x = pixels(n), round(v[0] * K)
    p = p[:, :base.shape[1] - x]
    if n == "1_full":                                  # the soft floor shadow fades out before the picture part ends
        q = np.arange(p.shape[1]) / p.shape[1]
        p[..., 3] *= smooth(0, .30, q) * smooth(1, .80, q)
    part = base[:, x:x + p.shape[1]]
    part[:] = part * (1 - p[..., 3:]) + p[..., :3] * p[..., 3:]
h, w = base.shape[:2]
im = bpy.data.images.new("sheet", w, h)
im.pixels.foreach_set(np.dstack([base, np.ones((h, w), np.float32)]).ravel())
im.filepath_raw, im.file_format = f"{OUT}/Adam-Reference.png", "PNG"
im.save()
print("sheet", w, h)
