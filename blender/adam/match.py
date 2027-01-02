"""Renders expressions in the framing of the reference sheets, for comparing. blender -b --factory-startup -P match.py -- <out> <scale> <samples> [numbers]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import bpy, time
bpy.ops.wm.read_factory_settings(use_empty=True)
import build, look, frame
from expressions import EXPRESSIONS, express
a = sys.argv[sys.argv.index("--") + 1:]
out, k, s = a[0], float(a[1]), int(a[2])
t = time.time()
rig, obs, faces = build.cached()
look.studio(); look.gpu(s)
bpy.data.objects["floor"].hide_render = bpy.data.objects["grid"].hide_render = True
print("built", round(time.time() - t, 1), {o.name: len(o.data.vertices) for o in obs})
frame.portrait(k)
names = list(EXPRESSIONS)
for i in ([int(x) for x in a[3:]] or range(1, 30)):
    express(names[i - 1]).apply(rig, faces)
    bpy.context.scene.render.filepath = f"{out}/m{i:02d}.png"
    bpy.ops.render.render(write_still=True)
print("done", round(time.time() - t, 1))
