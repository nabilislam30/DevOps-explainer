"""Adam's iPhone for the Blender shots: iPhone 15 Pro proportions (71.6 x 146.6 x 8.25 mm), rounded titanium
frame in his burgundy, black glass front with the screen inset, side buttons, Action button, and the camera
plateau on the back. The screen is an emissive texture that switches from one image to another at a frame.

    from iphone import make_iphone
    root = make_iphone(sc, hold_png, done_png, switch_frame=36)   # an empty; move/rotate it
The phone is built standing up, screen facing -Y, top towards +Z, origin at its centre.
"""

import bpy, bmesh, math

W, H, D = 0.0716, 0.1466, 0.00825
R = 0.0105  # corner radius


def _srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def _rounded_prism(name, w, h, d, r, n=12):
    """A rounded-rectangle slab: w along X, h along Z, d along Y, centred."""
    bm = bmesh.new()
    pts = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(n + 1):
            a = math.radians(a0 + k * 90 / n)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    front = [bm.verts.new((x, -d / 2, z)) for x, z in pts]
    back = [bm.verts.new((x, d / 2, z)) for x, z in pts]
    bm.faces.new(list(reversed(front)))
    bm.faces.new(back)
    m = len(pts)
    for i in range(m):
        bm.faces.new((front[i], front[(i + 1) % m], back[(i + 1) % m], back[i]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    for p in me.polygons:
        p.use_smooth = True
    return o


def _mat(name, base, rough, metal=0.0, coat=0.0, aniso=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*_srgb(base), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Anisotropic"].default_value = aniso
    return m


def _screen_mat(hold_png, done_png, switch_frame, strength):
    m = bpy.data.materials.new("iPhoneScreen")
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    for n in list(N):
        N.remove(n)
    out = N.new("ShaderNodeOutputMaterial")
    uv = N.new("ShaderNodeTexCoord")
    texs = []
    for p in (hold_png, done_png):
        t = N.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(p)
        t.extension = "CLIP"
        t.interpolation = "Cubic"
        L.new(uv.outputs["UV"], t.inputs["Vector"])
        texs.append(t)
    swap = N.new("ShaderNodeMixRGB")
    L.new(texs[0].outputs["Color"], swap.inputs["Color1"])
    L.new(texs[1].outputs["Color"], swap.inputs["Color2"])
    fac = swap.inputs["Fac"]
    if switch_frame:
        fac.default_value = 0
        fac.keyframe_insert("default_value", frame=switch_frame)
        fac.default_value = 1
        fac.keyframe_insert("default_value", frame=switch_frame + 4)
    # transparent screen corners show the black glass
    black = N.new("ShaderNodeMixRGB")
    black.inputs["Color1"].default_value = (0.002, 0.002, 0.003, 1)
    L.new(texs[0].outputs["Alpha"], black.inputs["Fac"])
    L.new(swap.outputs["Color"], black.inputs["Color2"])
    em = N.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = strength
    L.new(black.outputs["Color"], em.inputs["Color"])
    # a little glass reflection on top of the light
    gl = N.new("ShaderNodeBsdfGlossy")
    gl.inputs["Roughness"].default_value = 0.05
    gl.inputs["Color"].default_value = (1, 1, 1, 1)
    fr = N.new("ShaderNodeLayerWeight")
    fr.inputs["Blend"].default_value = 0.12
    add = N.new("ShaderNodeMixShader")
    L.new(fr.outputs["Fresnel"], add.inputs["Fac"])
    L.new(em.outputs[0], add.inputs[1])
    L.new(gl.outputs[0], add.inputs[2])
    L.new(add.outputs[0], out.inputs["Surface"])
    return m


def make_iphone(sc, hold_png, done_png=None, switch_frame=None, frame_hex="#7B1E35", strength=1.25, name="AdamPhone"):
    root = bpy.data.objects.new(name, None)
    sc.collection.objects.link(root)
    FRAME = _mat("iPhoneFrame", frame_hex, 0.22, 0.95, coat=0.3, aniso=0.4)
    BACK = _mat("iPhoneBack", frame_hex, 0.55, 0.2, coat=0.7)  # matte glass back in the same colour
    GLASS = _mat("iPhoneFrontGlass", "#030304", 0.04, 0.0, coat=1.0)
    LENS = _mat("iPhoneLens", "#06070A", 0.05, 0.3, coat=1.0)
    RINGM = _mat("iPhoneLensRing", "#B9BCC4", 0.25, 1.0)

    # titanium band: the full slab, with the edges rounded front and back
    body = _rounded_prism("iPhoneBody", W, H, D, R)
    bv = body.modifiers.new("Round", "BEVEL")
    bv.width, bv.segments, bv.limit_method = 0.0016, 6, "ANGLE"
    body.data.materials.append(FRAME)
    body.parent = root
    # black front glass, then the screen just in front of it (1.6 mm black border all round)
    glass = _rounded_prism("iPhoneGlass", W - 0.0012, H - 0.0012, 0.0006, R - 0.0006)
    glass.location = (0, -D / 2 - 0.0002, 0)
    glass.data.materials.append(GLASS)
    glass.parent = root
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -D / 2 - 0.00055, 0), rotation=(math.radians(90), 0, 0))
    scr = bpy.context.object
    scr.name = "iPhoneScreen"
    scr.scale = (W - 0.0044, H - 0.0044, 1)  # the plane's own X/Y, before the 90-degree turn stands it up
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    scr.data.materials.append(_screen_mat(hold_png, done_png or hold_png, switch_frame, strength))
    scr.parent = root
    # back glass
    back = _rounded_prism("iPhoneBackGlass", W - 0.0012, H - 0.0012, 0.0006, R - 0.0006)
    back.location = (0, D / 2 + 0.0002, 0)
    back.data.materials.append(BACK)
    back.parent = root
    # camera plateau, three lenses
    pl = _rounded_prism("iPhonePlateau", 0.036, 0.0375, 0.0016, 0.007)
    pl.location = (W / 2 - 0.0215, D / 2 + 0.0011, H / 2 - 0.0225)
    pl.data.materials.append(BACK)
    pl.parent = root
    for (dx, dz) in ((-0.0085, 0.009), (-0.0085, -0.0085), (0.0085, 0.0)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.0062, depth=0.0018, location=(pl.location.x + dx, D / 2 + 0.0024, pl.location.z + dz), rotation=(math.radians(90), 0, 0))
        ring = bpy.context.object
        ring.data.materials.append(RINGM)
        bpy.ops.object.shade_smooth()
        ring.parent = root
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.0047, depth=0.0006, location=(pl.location.x + dx, D / 2 + 0.0034, pl.location.z + dz), rotation=(math.radians(90), 0, 0))
        lens = bpy.context.object
        lens.data.materials.append(LENS)
        bpy.ops.object.shade_smooth()
        lens.parent = root
    # buttons: Action + volume on the left, side button on the right
    for (x, z, h) in ((-W / 2 - 0.0006, H / 2 - 0.031, 0.0085), (-W / 2 - 0.0006, H / 2 - 0.047, 0.012), (-W / 2 - 0.0006, H / 2 - 0.064, 0.012), (W / 2 + 0.0006, H / 2 - 0.052, 0.02)):
        b = _rounded_prism("iPhoneButton", 0.0018, h, 0.0032, 0.0008, 4)
        b.location = (x, 0, z)
        b.data.materials.append(FRAME)
        b.parent = root
    return root
