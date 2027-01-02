"""Writes Adam.blend, Adam.glb and adam-rig.json.

blender -b --factory-startup --python-exit-code 1 -P export.py
"""
import sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import bpy, numpy as np
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
import build, look, rig as R, acting as A, body
from expressions import DRAW, EXPRESSIONS, NECK
from lib import *

SITE = os.path.normpath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(SITE, "Adam", "Models")
os.makedirs(OUT, exist_ok=True)
sc = bpy.context.scene
sc.render.fps = 30
rig, obs, faces = build.make()
look.studio()
look.gpu(48)

# ---------- reusable actions ----------
STEP = 2
owners = [rig] + [o.data.shape_keys for o in faces]
for o in owners:
    o.animation_data_create()
for name, (n, fn) in A.ACTIONS.items():
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    for o in owners:
        o.animation_data.action = act
        slot = act.slots.new(o.id_type, o.name)
        o.animation_data.action_slot = slot
    for t in list(range(0, n, STEP)) + [n]:
        fn(t).apply(rig, faces, key=t)
    print("action", name, n)

# ---------- small data file for Remotion: skeleton, poses, expressions ----------
fl = lambda a: [round(float(x), 5) for x in np.ravel(a)]
data = dict(scale=SCALE, floor=FLOOR, walk=A.WALK, pairs=list(R.PAIRS), arms=A.ARMS, hands=A.HANDS,
            neck=NECK, draw=DRAW, bones=[dict(name=b, parent=R.PAR[b], head=fl(R.REST[b])) for b in R.ORDER],
            hand=dict(L=fl(body.HAND_L), W=fl(body.HAND_W), N=fl(body.HAND_N), thumb=fl((lambda j: (j[3] - j[0]) / np.linalg.norm(j[3] - j[0]))(body.finger_joints("thumb")))),
            expressions=EXPRESSIONS)
# a few solved poses, so the Remotion version can be tested against this one
tests = []
for n, t in (("Walk", 5), ("Think", 20), ("Type", 7), ("Surprised", 30), ("Idle", 100), *((c, 0) for c in A.CLIPS.values())):
    seen, real = {}, A.pose
    A.pose = lambda s, face=None: (seen.update({k: fl(A.value(k, s.get(k, v))) for k, v in A.DEFAULT.items()}), real(s, face))[1]
    G = A.ACTIONS[n][1](t).solve()
    A.pose = real
    tests.append(dict(action=n, frame=t, pose=seen, G={b: fl(G[b]) for b in R.ORDER}))
json.dump(data, open(os.path.join(SITE, "src/characters/adam/adam-rig.json"), "w"), separators=(",", ":"))
json.dump(tests, open(os.path.join(HERE, "test-poses.json"), "w"), separators=(",", ":"))

# ---------- glb ----------   ("ACTIONS", not "NLA_TRACKS": in Blender 5.3.1 that mode freezes the face in every moving clip)
for o in owners:
    o.animation_data.action = None
A.pose({}, {}).apply(rig, faces)
R.Pose().gaze(0, 0, 0)
for pb in rig.pose.bones:
    pb.rotation_quaternion, pb.location = (1, 0, 0, 0), (0, 0, 0)
bpy.ops.object.select_all(action="DESELECT")
for o in [rig] + obs:
    o.select_set(True)
bpy.context.view_layer.objects.active = rig
for o in owners:                                    # one track per action, so body and face travel together under one name
    o.animation_data.action = None
    for name, (n, _) in A.ACTIONS.items():
        act = bpy.data.actions[name]
        tr = o.animation_data.nla_tracks.new()
        tr.name = name
        st = tr.strips.new(name, 0, act)
        st.action_slot = next(q for q in act.slots if q.target_id_type == o.id_type and q.name_display == o.name)
        tr.mute = True
# soft contact shading (where the collar meets the neck, under the hair, inside the ears) painted into the colours of the web version
for o in (o for o in sc.objects if o.type == "MESH" and o not in obs):
    o.hide_render = True
sc.cycles.samples = 64
sc.world.light_settings.distance = .075
sc.render.bake.target = "VERTEX_COLORS"
plain = {}
for o in obs:
    me = o.data
    n = len(me.vertices)
    a, c = np.empty(n * 4), np.empty(n * 4)
    b = o
    if o.name == "Adam_head":                            # brows and lashes move, so they must not leave their shade on the skin under them
        b = o.copy()
        b.data = me.copy()
        sc.collection.objects.link(b)
        b.shape_key_clear()
        co = np.empty(n * 3)
        b.data.vertices.foreach_get("co", co)
        co = co.reshape(-1, 3)
        thin = [i for i, mat in enumerate(me.materials) if mat.name == "hair"]
        co[np.unique([v for p in me.polygons if p.material_index in thin for v in p.vertices])] += (0, 0, 50)
        b.data.vertices.foreach_set("co", co.ravel())
        o.hide_render = True
    b.data.color_attributes.new("AO", "FLOAT_COLOR", "POINT")
    b.data.color_attributes.active_color = b.data.color_attributes["AO"]
    bpy.ops.object.select_all(action="DESELECT")
    b.select_set(True)
    bpy.context.view_layer.objects.active = b
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    b.data.color_attributes["AO"].data.foreach_get("color", a)
    if b is not o:
        d = b.data
        bpy.data.objects.remove(b)
        bpy.data.meshes.remove(d)
        o.hide_render = False
    me.color_attributes["Col"].data.foreach_get("color", c)
    plain[o] = c.copy()
    a, c = np.clip(a.reshape(-1, 4)[:, :1], 0, 1), c.reshape(-1, 4)
    k = {"Adam_head": .50, "Adam_hair": .55, "Adam_tee": .22, "Adam_trainers": .25}.get(o.name, .60)
    for i, mat in enumerate(me.materials):                # what hides inside the head is lit when it shows, so it gets no shading here
        if mat.name in ("wash", "tear", "mouth", "white", "eye", "glint") and o.name == "Adam_head":
            a[np.unique([v for p in me.polygons if p.material_index == i for v in p.vertices])] = 1.
    c[:, :3] *= 1 - k * (1 - a) * (np.array([.86, 1., 1.06]) if o.name in ("Adam_head", "Adam_arms") else 1.)        # shade stays warm
    me.color_attributes["Col"].data.foreach_set("color", np.clip(c, 0, 1).ravel())
    if "AO" in me.color_attributes:
        me.color_attributes.remove(me.color_attributes["AO"])
    me.color_attributes.active_color = me.color_attributes["Col"]
    me.color_attributes.render_color_index = 0
    print("shade", o.name, round(float(a.mean()), 3), round(float(a.min()), 3))
bpy.ops.object.select_all(action="DESELECT")
for o in [rig] + obs:
    o.select_set(True)
# lighter copies of the big meshes for the web; the Blender file keeps the full ones
full = {}
for o in obs:
    r = {"Adam_hair": .32, "Adam_arms": .22, "Adam_chinos": .45, "Adam_overshirt": .60, "Adam_trainers": .50}.get(o.name)
    if r:
        full[o] = o.data
        o.data = o.data.copy()
        m = o.modifiers.new("lighter", "DECIMATE")
        m.ratio = r
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_move_to_index(modifier="lighter", index=0)
        bpy.ops.object.modifier_apply(modifier="lighter")
bpy.context.view_layer.objects.active = rig
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "Adam.glb"), export_format="GLB", use_selection=True, export_apply=False, export_yup=True,
                          export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True, export_frame_step=2, export_morph=True, export_morph_normal=True, export_morph_tangent=False,
                          export_skins=True, export_def_bones=False, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_attributes=False, export_tangents=False, export_cameras=False, export_lights=False,
                          export_optimize_animation_size=True, export_rest_position_armature=True)
for o, d in full.items():
    light, o.data = o.data, d
    bpy.data.meshes.remove(light)
for o, c in plain.items():
    o.data.color_attributes["Col"].data.foreach_set("color", c)
for o in sc.objects:
    o.hide_render = False

# ---------- the Blender file: corrective shapes that follow the sliders ----------
for o in faces:
    kb = o.data.shape_keys
    for s in ("Left", "Right"):
        for name, main, rule in ((f"eyeBlinkMid{s}", None, "4*min(max(blink,0),1)*(1-min(max(blink,0),1))"), (f"cheekLid{s}", f"cheekSquint{s}", "main*(1-min(max(blink,0)+max(laugh,0)+max(squeeze,0),1))"),
                                 (f"browLid{s}", f"browDown{s}", "main*(1-min(max(blink,0)+max(laugh,0)+max(squeeze,0),1))")):
            if name not in kb.key_blocks:
                continue
            d = kb.driver_add(f'key_blocks["{name}"].value').driver
            d.type = "SCRIPTED"
            for v, src in (("blink", f"eyeBlink{s}"), ("laugh", f"eyeLaugh{s}"), ("squeeze", f"eyeSqueeze{s}"), ("main", main)):
                if src and v in rule:
                    q = d.variables.new()
                    q.name = v
                    q.targets[0].id_type, q.targets[0].id, q.targets[0].data_path = "KEY", kb, f'key_blocks["{src}"].value'
            d.expression = rule
panel = bpy.data.texts.new("adam_panel.py")
panel.write(open(os.path.join(HERE, "panel.py")).read())

# ---------- the Blender file: IK handles for hands and feet, a gaze target ----------
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
eb = rig.data.edit_bones
for s in ("L", "R"):
    m = np.array([1 if s == "L" else -1, 1, 1])
    for n, p, d in (("ik_hand", "hand", .18), ("ik_foot", "foot", .18)):
        b = eb.new(f"{n}.{s}")
        b.head = eb[f"{p}.{s}"].head
        b.tail = b.head + (eb[f"{p}.{s}"].tail - eb[f"{p}.{s}"].head).normalized() * d
        b.roll, b.parent, b.use_deform = eb[f"{p}.{s}"].roll, eb["root"], False
    for n, u, p in (("pole_elbow", "upper_arm", "forearm"), ("pole_knee", "thigh", "shin")):
        b = eb.new(f"{n}.{s}")
        r0, mid, tip = eb[f"{u}.{s}"].head.copy(), eb[f"{p}.{s}"].head.copy(), eb[f"{p}.{s}"].tail.copy()
        ax = (tip - r0).normalized()
        b.head = mid + (mid - r0 - ax * (mid - r0).dot(ax)).normalized() * .55
        b.tail = b.head + Vector((0, 0, .08))
        b.parent, b.use_deform = eb["root"], False
b = eb.new("look_at")
b.head = (eb["eye.L"].head + eb["eye.R"].head) / 2 + Vector((0, -1.2, 0))
b.tail = b.head + Vector((0, 0, .08))
b.parent, b.use_deform = eb["root"], False
bpy.ops.object.mode_set(mode="OBJECT")
rig["IK_hands"], rig["IK_feet"], rig["Look_at"] = 0., 0., 0.
for k, d in (("IK_hands", "1 = the hand handles move the arms"), ("IK_feet", "1 = the foot handles move the legs"), ("Look_at", "1 = the eyes follow the look_at handle")):
    rig.id_properties_ui(k).update(min=0, max=1, description=d)


def driven(c, prop):
    d = c.driver_add("influence").driver
    d.type = "AVERAGE"
    v = d.variables.new()
    v.targets[0].id, v.targets[0].data_path = rig, f'["{prop}"]'


LIMBS = []
for s in ("L", "R"):
    for lower, upper, h, pole, prop in (("forearm", "upper_arm", "ik_hand", "pole_elbow", "IK_hands"), ("shin", "thigh", "ik_foot", "pole_knee", "IK_feet")):
        c = rig.pose.bones[f"{lower}.{s}"].constraints.new("IK")
        c.target, c.subtarget, c.pole_target, c.pole_subtarget, c.chain_count = rig, f"{h}.{s}", rig, f"{pole}.{s}", 2
        LIMBS.append((c, f"{lower}.{s}"))
        driven(c, prop)
        e = rig.pose.bones[f"{'hand' if h == 'ik_hand' else 'foot'}.{s}"].constraints.new("COPY_ROTATION")
        e.target, e.subtarget = rig, f"{h}.{s}"
        driven(e, prop)
    c = rig.pose.bones[f"eye.{s}"].constraints.new("DAMPED_TRACK")
    c.target, c.subtarget, c.track_axis = rig, "look_at", "TRACK_Y"
    driven(c, "Look_at")
for c in rig.data.bones:
    c.color.palette = "THEME01" if c.name.startswith(("ik_", "pole_", "look")) else "DEFAULT"

# check: switching the handles on must not move him
for o in owners:
    o.animation_data.action = None
for pb in rig.pose.bones:
    pb.rotation_quaternion, pb.location = (1, 0, 0, 0), (0, 0, 0)
bpy.context.view_layer.update()
before = {b.name: b.tail.copy() for b in rig.pose.bones}
rig["IK_hands"] = rig["IK_feet"] = 1.
for c, low in LIMBS:                                # turn each pole so the limb stays exactly where it was
    def off(a):
        c.pole_angle = a
        bpy.context.view_layer.update()
        return (rig.pose.bones[low].head - rig.data.bones[low].head_local).length
    best, w = 0., math.pi
    for _ in range(7):
        best = min((best + w * k / 8 for k in range(-8, 9)), key=off)
        w /= 5
    off(best)
print("IK rest error (m): %.5f" % max((b.tail - before[b.name]).length for b in rig.pose.bones))
rig.pose.bones["ik_hand.L"].location = (0, -.25, 0)
bpy.context.view_layer.update()
print("IK hand moved (m): %.3f, off its handle: %.5f" % ((rig.pose.bones["hand.L"].head - rig.data.bones["hand.L"].head_local).length, (rig.pose.bones["hand.L"].head - rig.pose.bones["ik_hand.L"].head).length))
rig.pose.bones["ik_hand.L"].location = (0, 0, 0)
rig["IK_hands"] = rig["IK_feet"] = 0.
for o in owners:
    o.animation_data.action = bpy.data.actions["Idle"]
    o.animation_data.action_slot = next(s for s in bpy.data.actions["Idle"].slots if s.target_id_type == o.id_type)
sc.frame_start, sc.frame_end = 0, A.ACTIONS["Idle"][0] - 1
look.camera((0, -6.2, 1.1), (0, 0, .92), 85, (1080, 1920))
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "Adam.blend"), compress=True)
