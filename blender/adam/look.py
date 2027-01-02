"""Turns Parts into Blender objects, and sets up materials, studio light and cameras."""
import os, bpy, numpy as np
from mathutils import Vector
from lib import *

ROUGH = {"skin": .58, "hair": .60, "overshirt": .85, "tee": .9, "chino": .85, "white": .7, "trainer": .55, "sole": .6, "eye": .45,
         "mouth": .42, "glint": .3, "button": .4, "wash": .6, "tear": .04}
SPEC = {"skin": .10, "overshirt": .15, "tee": .15, "chino": .15, "hair": .07, "mouth": .12, "eye": .06, "white": .25, "trainer": .3, "sole": .3, "wash": .08, "tear": .6}


CLOTH = {"overshirt": (.066, .22), "chino": (.088, .30)}        # size of one weave tile, strength
TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), "textures")


def weave(name, n=256, threads=8):
    """A small repeating weave as a normal map, saved next to the scripts so every format can use it."""
    path = os.path.join(TEX, f"Adam_weave_{name}.png")
    if not os.path.exists(path):
        os.makedirs(TEX, exist_ok=True)
        a = (np.arange(n) + .5) / n * threads
        x, y = np.meshgrid(a, a)
        i, j, fx, fy = np.floor(x), np.floor(y), x % 1 - .5, y % 1 - .5
        step = 4 if name == "chino" else 2                       # diagonal twill for the chinos, plain weave for the rest
        over = (i + j) % step < step / 2
        h = np.where(over, np.sqrt(1 - (fx * 1.5) ** 2) * (1 - 1.1 * fy ** 2), np.sqrt(1 - (fy * 1.5) ** 2) * (1 - 1.1 * fx ** 2))
        gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * n / threads / 2
        gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * n / threads / 2
        m = np.stack([-gx * .6, -gy * .6, np.ones_like(h)], -1)
        m /= np.linalg.norm(m, axis=-1, keepdims=True)
        im = bpy.data.images.new("weave", n, n)
        im.colorspace_settings.name = "Non-Color"
        im.pixels.foreach_set(np.dstack([m * .5 + .5, np.ones((n, n))]).astype(np.float32).ravel())
        im.filepath_raw, im.file_format = path, "PNG"
        im.save()
        bpy.data.images.remove(im)
    im = bpy.data.images.load(path, check_existing=True)
    im.colorspace_settings.name = "Non-Color"
    return im


def material(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    a = nt.nodes.new("ShaderNodeVertexColor")
    a.layer_name = "Col"
    nt.links.new(a.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = ROUGH[name]
    b.inputs["Specular IOR Level"].default_value = SPEC.get(name, .4)
    if name == "skin":
        b.inputs["Subsurface Weight"].default_value = .10
        b.inputs["Subsurface Radius"].default_value = (.02, .008, .004)
        b.inputs["Subsurface Scale"].default_value = 1.
    if name == "eye":                                  # keeps the whites clean in the shade of the lids
        nt.links.new(a.outputs["Color"], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = .02
    if name in CLOTH:
        t, nm = nt.nodes.new("ShaderNodeTexImage"), nt.nodes.new("ShaderNodeNormalMap")
        t.image, nm.uv_map = weave(name), "UVMap"
        nm.inputs["Strength"].default_value = CLOTH[name][1]
        nt.links.new(t.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    if name in ("white", "mouth"):                     # teeth and tongue sit in the shade of the lips
        nt.links.new(a.outputs["Color"], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = .30 if name == "white" else .17
    if name == "wash":                                 # blush and tired shade: colour that fades out at its edge
        nt.links.new(a.outputs["Alpha"], b.inputs["Alpha"])
    if name == "tear":
        b.inputs["Alpha"].default_value = .42
    if name == "glint":
        b.inputs["Emission Color"].default_value = (1, 1, 1, 1)
        b.inputs["Emission Strength"].default_value = .48
    return m


def to_object(part, shapes=True):
    me = bpy.data.meshes.new(part.name)
    me.from_pydata(world(part.v).tolist(), [], part.f)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ca = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    ca.data.foreach_set("color", np.c_[part.col, part.alpha].ravel())
    ob = bpy.data.objects.new(part.name, me)
    bpy.context.scene.collection.objects.link(ob)
    mats = [part.mat] if isinstance(part.mat, str) else sorted(set(part.mat))
    for m in mats:
        me.materials.append(material(m))
    if not isinstance(part.mat, str):
        ix = {m: i for i, m in enumerate(mats)}
        me.polygons.foreach_set("material_index", [ix[m] for m in part.mat])
    cloth = np.array([CLOTH.get(m, (0, 0))[0] for m in (part.mat if not isinstance(part.mat, str) else [part.mat] * len(part.f))])
    if cloth.any():                                    # the weave is laid on from the front, side or top, whichever faces it best
        n = len(me.polygons)
        nor, lp, li = np.empty(n * 3), np.empty(n, int), np.empty(len(me.loops), int)
        me.polygons.foreach_get("normal", nor)
        me.polygons.foreach_get("loop_total", lp)
        me.loops.foreach_get("vertex_index", li)
        face = np.repeat(np.arange(n), lp)
        ax = np.abs(nor.reshape(-1, 3)).argmax(1)[face]
        p = part.v[li]
        uv = np.where((ax == 1)[:, None], p[:, [0, 2]], np.where((ax == 0)[:, None], p[:, [1, 2]], p[:, [0, 1]]))
        size = np.where(cloth > 0, cloth, 1)[face]
        me.uv_layers.new(name="UVMap").data.foreach_set("uv", (uv / size[:, None]).ravel())
    for b, w in part.w.items():
        g = ob.vertex_groups.new(name=b)
        w = np.asarray(w)
        for i in np.nonzero(w > .004)[0]:
            g.add([int(i)], float(w[i]), "REPLACE")
    if shapes and part.shapes:
        ob.shape_key_add(name="Basis")
        for k, s in part.shapes.items():
            kb = ob.shape_key_add(name=k, from_mix=False)
            kb.data.foreach_set("co", world(s).ravel())
            kb.value = 0
    return ob


def gpu(samples=48):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "METAL"
    p.get_devices()
    for d in p.devices:
        d.use = d.type == "METAL"
    s.cycles.device = "GPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "None"


def area(name, loc, look, size, power, colour=(1, 1, 1)):
    l = bpy.data.lights.new(name, "AREA")
    l.size, l.energy, l.color = size, power, colour
    o = bpy.data.objects.new(name, l)
    o.location = loc
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o


def studio(reach=3.4):
    """Warm ivory studio: the background stays one flat colour while the light on Adam is softer."""
    w = bpy.data.worlds.new("studio")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
    out = next(n for n in nt.nodes if n.type == "OUTPUT_WORLD")
    bg.inputs[0].default_value = (*hexcol("#FFFAF3"), 1)
    bg.inputs[1].default_value = .71
    seen = nt.nodes.new("ShaderNodeBackground")
    seen.inputs[0].default_value = (*hexcol("#FEF5E8"), 1)
    lp, mix = nt.nodes.new("ShaderNodeLightPath"), nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs[0])
    nt.links.new(bg.outputs[0], mix.inputs[1])
    nt.links.new(seen.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    c = (0, 0, 1.2)
    area("key", (-1.7, -3.4, 2.7), c, 2.0, 62, (1, .97, .93))
    area("fill", (2.6, -2.6, 1.5), c, 2.5, 20, (1, .98, .96))
    area("rim", (1.5, 2.6, 2.7), c, 1.8, 46, (.93, .96, 1))
    floor(radius=reach)


def floor(cell=.42, radius=3.4):
    """Only the shadow and thin grid lines show on the floor, fading out into the background."""
    me = bpy.data.meshes.new("floor")
    me.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new("floor", me)
    bpy.context.scene.collection.objects.link(o)
    o.is_shadow_catcher = True
    o.location.z = -.001
    m = bpy.data.materials.new("floor")
    m.use_nodes = True
    me.materials.append(m)
    # grid: flat ribbons with a fade, so they stay crisp at any size
    V, F, n = [], [], 0
    for i in range(-20, 21):
        for ax in (0, 1):
            for k in range(-20, 20):
                a, b = np.array([i * cell + .13, k * cell + .2]), np.array([i * cell + .13, (k + 1) * cell + .2])
                wd = np.array([.0026, 0])
                q = [a - wd, a + wd, b + wd, b - wd]
                V += [(p[0], p[1], .0004) if ax == 0 else (p[1], p[0], .0004) for p in q]
                F.append((n, n + 1, n + 2, n + 3) if ax == 0 else (n + 3, n + 2, n + 1, n))
                n += 4
    g = bpy.data.meshes.new("grid")
    g.from_pydata(V, [], F)
    go = bpy.data.objects.new("grid", g)
    bpy.context.scene.collection.objects.link(go)
    gm = bpy.data.materials.new("grid")
    gm.use_nodes = True
    nt = gm.node_tree
    out = next(x for x in nt.nodes if x.type == "OUTPUT_MATERIAL")
    em, tr, mix = (nt.nodes.new(x) for x in ("ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeMixShader"))
    em.inputs[0].default_value = (*hexcol("#B9B2A8"), 1)
    geo, ln, mp = nt.nodes.new("ShaderNodeNewGeometry"), nt.nodes.new("ShaderNodeVectorMath"), nt.nodes.new("ShaderNodeMapRange")
    ln.operation = "LENGTH"
    mp.inputs["From Min"].default_value, mp.inputs["From Max"].default_value = .5, radius * 1.5
    mp.inputs["To Min"].default_value, mp.inputs["To Max"].default_value = .75, 0
    nt.links.new(geo.outputs["Position"], ln.inputs[0])
    nt.links.new(ln.outputs["Value"], mp.inputs["Value"])
    nt.links.new(mp.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    g.materials.append(gm)
    go.visible_shadow = go.visible_diffuse = go.visible_glossy = False


def camera(loc, look, lens=85, res=(900, 900)):
    s = bpy.context.scene
    cam = bpy.data.objects.get("cam")
    if not cam:
        cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        s.collection.objects.link(cam)
    s.camera = cam
    cam.data.lens = lens
    cam.location = loc
    cam.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    s.render.resolution_x, s.render.resolution_y = res
    return cam


def shot(path, loc, look, lens=85, res=(900, 900)):
    camera(loc, look, lens, res)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
