"""Fills Adam/Materials, Adam/Rig and Adam/Expressions from the finished model.

blender -b ../../Adam/Models/Adam.blend --python-exit-code 1 -P package.py
"""
import bpy, json, os, shutil
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", "..", "Adam"))
rig = json.load(open(os.path.join(HERE, "..", "..", "src", "characters", "adam", "adam-rig.json")))


def put(path, data):
    path = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    json.dump(data, open(path, "w"), indent=2)


MATERIALS = {"Skin": ("skin", "wash", "tear", "mouth", "white"), "Hair": ("hair",), "Eyes": ("eye", "glint"), "Clothing": ("overshirt", "tee", "chino", "button", "trainer", "sole")}
ABOUT = {"skin": "face, ears, neck, arms", "wash": "blush and tired shade, fades out at its edge", "tear": "tear on his left cheek", "mouth": "mouth lining and tongue", "white": "teeth",
         "hair": "hair, brows and lashes", "eye": "eyeball, iris and pupil", "glint": "catchlight", "overshirt": "navy overshirt", "tee": "white ribbed tee", "chino": "charcoal chinos",
         "button": "buttons", "trainer": "white trainers", "sole": "trainer soles"}
for folder, names in MATERIALS.items():
    ms = {bpy.data.materials[n] for n in names if n in bpy.data.materials}
    os.makedirs(os.path.join(ROOT, "Materials", folder), exist_ok=True)
    bpy.data.libraries.write(os.path.join(ROOT, "Materials", folder, f"Adam_{folder}.blend"), ms, fake_user=True, compress=True)
    out = {}
    for m in sorted(ms, key=lambda m: m.name):
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        g = lambda k: round(float(b.inputs[k].default_value), 3)
        out[m.name] = dict(used_for=ABOUT[m.name], colour="vertex colours (layer Col)", roughness=g("Roughness"), specular=g("Specular IOR Level"), subsurface=g("Subsurface Weight"))
    put(f"Materials/{folder}/Adam_{folder}.json", out)
for f in os.listdir(os.path.join(HERE, "textures")):
    shutil.copy(os.path.join(HERE, "textures", f), os.path.join(ROOT, "Materials", "Clothing", f))

keys = [k.name for k in bpy.data.objects["Adam_head"].data.shape_keys.key_blocks[1:]]
fix = {"eyeBlinkMid": "4 x eyeBlink x (1 - eyeBlink): keeps a half-closed lid level and wrapped round the eyeball", "cheekLid": "cheekSquint x (1 - how shut the eye is): a raised cheek pushes the lower lid up",
       "browLid": "browDown x (1 - how shut the eye is): a low brow presses on the upper lid"}
mid = [k for k in keys if k.startswith(tuple(fix))]
# the names used in the brief -> the controls in the files
ALIAS = {"BrowInnerUp": "browInnerUp", "BrowOuterUp": "browOuterUp", "BrowDown": "browDown", "EyeBlink": "eyeBlink", "EyeSquint": "eyeSquint", "EyeWide": "eyeWide", "EyeLookUp": "eyeLookUp", "EyeLookDown": "eyeLookDown",
         "EyeLookIn": "eyeLookIn", "EyeLookOut": "eyeLookOut", "CheekSquint": "cheekSquint", "CheekPuff": "cheekPuff", "NoseSneer": "noseSneer", "JawOpen": "jawOpen", "JawForward": "jawForward", "JawLeft": "jawLeft",
         "JawRight": "jawRight", "MouthSmile": "mouthSmile", "MouthFrown": "mouthFrown", "MouthDimple": "mouthDimple", "MouthStretch": "mouthStretch", "MouthPress": "mouthPress", "MouthPucker": "mouthPucker",
         "MouthFunnel": "mouthFunnel", "MouthRollUpper": "mouthRollUpper", "MouthRollLower": "mouthRollLower", "MouthUpperUp": "mouthUpperUp", "MouthLowerDown": "mouthLowerDown", "MouthClose": "mouthClose", "ChinRaise": "chinRaise",
         "LipCornerPull": "lipCornerPull", "LipCornerDepress": "lipCornerDepress"}
found = {a: [k for k in (b, b + "Left", b + "Right") if k in keys] for a, b in ALIAS.items()}
missing = [a for a, k in found.items() if not k]
print("controls", len(keys), "| correctives", len(mid), "| asked for but missing:", missing or "none")
put("Rig/FacialControls/FacialControls.json", dict(mesh="Adam_head", range=[0, 1], left_right="Left and Right are his own left and right", asked_for=found, all=[k for k in keys if k not in mid and not k.startswith("viseme_")], speech=[k for k in keys if k.startswith("viseme_")]))
shutil.copy(os.path.join(HERE, "panel.py"), os.path.join(ROOT, "Rig", "FacialControls", "adam_panel.py"))
put("Rig/CorrectiveBlendshapes/CorrectiveBlendshapes.json", {k: next(v for n, v in fix.items() if k.startswith(n)) for k in mid})
put("Rig/BodyControls/BodyControls.json", dict(bones=[b["name"] for b in rig["bones"]], handles=["ik_hand.L", "ik_hand.R", "ik_foot.L", "ik_foot.R", "pole_elbow.L", "pole_elbow.R", "pole_knee.L", "pole_knee.R", "look_at"],
                                               switches=dict(IK_hands="0..1", IK_feet="0..1", Look_at="0..1"), arm_poses=rig["arms"], hand_shapes=rig["hands"]))
for i, (n, e) in enumerate(rig["expressions"].items()):
    c = f"{i + 1:02d}_" + "".join(w[0].upper() + w[1:] for w in n.split())
    assert c in bpy.data.actions, c
    d = dict(number=i + 1, name=n, clip=c, controls=e["face"], gaze_degrees=dict(to_his_left=e["gaze"][0], up=e["gaze"][1], turned_in=e["gaze"][2] if len(e["gaze"]) > 2 else 7),
             head_degrees=dict(nod_down=e["head"][0], tip_to_his_left=e["head"][1], turn_to_his_left=e["head"][2]), shoulders_up_degrees=e["shrug"], shoulders_raised=e["lift"], head_lowered=e["sink"], head_to_his_left=e["sway"], chest_forward_degrees=e["chest"])
    put(f"Expressions/{c}/{c}.json", d)
print("presets", len(rig["expressions"]))
