"""All 29 expressions as portraits in the framing of the reference sheets: e01.png .. e29.png. sheets.py lays them out.

blender -b --factory-startup --python-exit-code 1 -P expression_sheet.py -- <output folder> [scale, 2 = 800 x 860] [samples] [numbers]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
import build, look, frame
from expressions import EXPRESSIONS, express

arg = sys.argv[sys.argv.index("--") + 1:]
OUT, K, S = arg[0], float(arg[1]) if len(arg) > 1 else 2., int(arg[2]) if len(arg) > 2 else 192
os.makedirs(OUT, exist_ok=True)
rig, obs, faces = build.cached()
look.studio()
look.gpu(S)
bpy.data.objects["floor"].hide_render = bpy.data.objects["grid"].hide_render = True
frame.portrait(K)
names = list(EXPRESSIONS)
for i in [int(x) for x in arg[3:]] or range(1, len(names) + 1):
    express(names[i - 1]).apply(rig, faces)
    bpy.context.scene.render.filepath = f"{OUT}/e{i:02d}.png"
    bpy.ops.render.render(write_still=True)
print("portraits done")
