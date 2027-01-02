"""Adam's expression panel for Blender: 3D view > sidebar (N) > Adam. Open this text in the Text Editor and press Run Script once.

From Python:  adam_expression({"15_Shock": .7})   or a mix:  adam_expression({"02_FriendlySmile": .5, "14_Concern": .5})
"""
import bpy, re
from bpy_extras.anim_utils import action_get_channelbag_for_slot

CLIP = re.compile(r"^\d\d_")


def owners():
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE" and o.name.startswith("Adam"))
    return [rig] + [o.data.shape_keys for o in bpy.data.objects if o.type == "MESH" and o.parent == rig and o.data.shape_keys]


def values(action, owner):
    slot = next((s for s in action.slots if s.target_id_type == owner.id_type and s.name_display == owner.name), None)
    bag = slot and action_get_channelbag_for_slot(action, slot)
    return {(c.data_path, c.array_index): c.evaluate(0) for c in bag.fcurves} if bag else {}


def adam_expression(mix, key=False):
    """mix: clip name -> intensity 0..1. key=True also sets keyframes on the current frame."""
    for o in owners():
        rest = values(bpy.data.actions["01_Neutral"], o)
        v = dict(rest)
        for n, w in mix.items():
            for k, x in values(bpy.data.actions[n], o).items():
                v[k] = v.get(k, 0.) + w * (x - rest.get(k, 0.))
        if not key and o.animation_data:
            o.animation_data.action = None
        paths = {}
        for (p, i), x in v.items():
            paths.setdefault(p, {})[i] = x
        for p, d in paths.items():
            head, prop = p.rsplit(".", 1)
            t = o.path_resolve(head)
            if p.endswith("rotation_quaternion"):
                n = sum(x * x for x in d.values()) ** .5
                t.rotation_quaternion = [d[i] / n for i in range(4)]
            elif len(d) == 1 and prop == "value":
                t.value = d[0]
            else:
                a = getattr(t, prop)
                for i, x in d.items():
                    a[i] = x
            if key:
                t.keyframe_insert(prop)
    bpy.context.view_layer.update()


def refresh(self, context):
    s = context.scene
    adam_expression({s.adam_a: s.adam_amount * (1 - s.adam_blend), s.adam_b: s.adam_amount * s.adam_blend} if s.adam_a != s.adam_b else {s.adam_a: s.adam_amount})


class ADAM_OT_key(bpy.types.Operator):
    bl_idname, bl_label, bl_options = "adam.key_expression", "Key this face", {"REGISTER", "UNDO"}

    def execute(self, context):
        s = context.scene
        adam_expression({s.adam_a: s.adam_amount * (1 - s.adam_blend), s.adam_b: s.adam_amount * s.adam_blend} if s.adam_a != s.adam_b else {s.adam_a: s.adam_amount}, True)
        return {"FINISHED"}


class ADAM_PT_panel(bpy.types.Panel):
    bl_idname, bl_label, bl_space_type, bl_region_type, bl_category = "ADAM_PT_panel", "Expressions", "VIEW_3D", "UI", "Adam"

    def draw(self, context):
        s, c = context.scene, self.layout.column()
        c.prop(s, "adam_a")
        c.prop(s, "adam_amount", slider=True)
        c.prop(s, "adam_b")
        c.prop(s, "adam_blend", slider=True)
        c.operator("adam.key_expression")
        faces = owners()[1]
        b = self.layout.box().column(align=True)
        b.label(text="Single controls")
        for k in faces.key_blocks[1:]:
            b.prop(k, "value", text=k.name, slider=True)


def register():
    items = [(a.name, a.name.replace("_", " "), "") for a in sorted(bpy.data.actions, key=lambda a: a.name) if CLIP.match(a.name)]
    for c in (ADAM_OT_key, ADAM_PT_panel):
        bpy.utils.register_class(c)
    S = bpy.types.Scene
    S.adam_a = bpy.props.EnumProperty(name="Expression", items=items, update=refresh)
    S.adam_b = bpy.props.EnumProperty(name="Mix with", items=items, update=refresh)
    S.adam_amount = bpy.props.FloatProperty(name="Intensity", min=0, max=1, default=1, subtype="FACTOR", update=refresh)
    S.adam_blend = bpy.props.FloatProperty(name="Mix", min=0, max=1, default=0, subtype="FACTOR", update=refresh)


if __name__ == "__main__":
    register()
