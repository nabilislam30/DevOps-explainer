"""Opens the finished Adam.blend, sets every expression through the panel, and saves where the face ends up, for the web check.

blender -b ../../Adam/Models/Adam.blend --python-exit-code 1 -P check_blend.py -- <out.json>
"""
import bpy, json, sys, numpy as np
ns = {"__name__": "__main__"}
exec(bpy.data.texts["adam_panel.py"].as_string(), ns)
ob = bpy.data.objects["Adam_head"]
rig = bpy.data.objects["Adam_rig"]
n = len(ob.data.vertices)
pick = np.arange(0, n, 23)
rest = np.empty(n * 3)
ob.data.shape_keys.key_blocks[0].data.foreach_get("co", rest)


def now():
    bpy.context.view_layer.update()
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    a = np.empty(n * 3)
    e.data.vertices.foreach_get("co", a)
    m = np.array(ob.matrix_world)
    return (a.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3])[pick]


out = dict(rest=rest.reshape(-1, 3)[pick].round(6).tolist(), poses={})
names = sorted(a.name for a in bpy.data.actions if ns["CLIP"].match(a.name))
for a in names:
    ns["adam_expression"]({a: 1.})
    out["poses"][a] = now().round(5).tolist()
ns["adam_expression"]({"15_Shock": .5})
out["poses"]["15_Shock@50"] = now().round(5).tolist()
ns["adam_expression"]({"02_FriendlySmile": .5, "14_Concern": .5})
out["poses"]["02_FriendlySmile+14_Concern"] = now().round(5).tolist()
# the moving clips, at even frames (the ones that carry a key)
owners, moving = [rig, ob.data.shape_keys], 0
for a in sorted((a for a in bpy.data.actions if not ns["CLIP"].match(a.name) and len(a.slots) == 2), key=lambda a: a.name):
    end = int(a.frame_range[1])
    for o in owners:
        o.animation_data.action = a
        o.animation_data.action_slot = next(s for s in a.slots if s.target_id_type == o.id_type)
    for f in sorted({int(end * q) // 2 * 2 for q in (.08, .21, .37, .52, .68, .83)} | ({20, 22, 24, 72, 80} if a.name == "Blinking" else {20} if a.name == "Talk" else {452, 454, 456} if end > 800 else set())):
        bpy.context.scene.frame_set(f)
        out["poses"][f"{a.name}#{f}"] = now().round(5).tolist()
        moving += 1
for o in owners:
    o.animation_data.action = None
print(moving, "frames of moving clips")
# sliders on their own: the corrective has to follow
ns["adam_expression"]({"01_Neutral": 1.})
k = ob.data.shape_keys.key_blocks
k["eyeBlinkLeft"].value = .5
bpy.context.view_layer.update()
e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.shape_keys.key_blocks if ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.shape_keys else k
print("corrective at half a blink:", round(ob.data.shape_keys.evaluated_get(bpy.context.evaluated_depsgraph_get()).key_blocks["eyeBlinkMidLeft"].value, 3), "should be 1")
print(len(names), "expressions,", len(k) - 1, "controls,", len(pick), "points of the face")
json.dump(out, open(sys.argv[sys.argv.index("--") + 1], "w"))
