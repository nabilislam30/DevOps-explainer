"""Adam's skeleton, controls, poses and expressions."""
import bpy, numpy as np, math
from mathutils import Matrix, Vector, Quaternion
from lib import *
from head import SIDED
from body import BONES, HAND_L, HAND_W, HAND_N, finger_joints

ORDER = list(BONES)
REST = {k: np.array(v[0], float) for k, v in BONES.items()}
PAR = {k: v[2] for k, v in BONES.items()}
SLIDING = ("clavicle.L", "clavicle.R", "head")              # bones that may also slide: shoulders rise, head sinks
FN = ("index", "middle", "ring", "pinky")


def axis_rot(ax, deg):
    return np.array(Matrix.Rotation(math.radians(deg), 3, Vector(ax)))


def frame(a, b):
    """Right-handed frame with x along a and z towards a x b."""
    a = np.asarray(a, float) / np.linalg.norm(a)
    c = np.cross(a, b)
    c /= np.linalg.norm(c)
    return np.stack([a, np.cross(c, a), c], 1)


class Pose:
    """Rotations are given around the character's own axes: x = his left, y = behind him, z = up."""

    def __init__(self):
        self.r, self.aim, self.move, self.f, self.feet, self.look, self.shift = {}, {}, np.zeros(3), {}, True, {}, {}

    def rot(self, bone, x=0, y=0, z=0):
        R = axis_rot((0, 0, 1), z) @ axis_rot((0, 1, 0), y) @ axis_rot((1, 0, 0), x)
        self.r[bone] = R @ self.r.get(bone, np.eye(3))
        return self

    def slide(self, bone, x=0., y=0., z=0.):
        """Moves a bone without turning it, in model units along the character's own axes."""
        self.shift[bone] = self.shift.get(bone, np.zeros(3)) + np.array([x, y, z], float)
        return self

    def both(self, bone, x=0, y=0, z=0):
        self.rot(bone + ".L", x, y, z)
        return self.rot(bone + ".R", x, -y, -z)

    def arm(self, side, upper, fore, twist=0.):
        """Point the upper arm and forearm; the elbow always bends the right way. Given for the left, mirrored for the right."""
        m = np.array([1 if side == "L" else -1, 1, 1])
        self.aim["arm." + side] = (np.array(upper, float) * m, np.array(fore, float) * m, twist)
        return self

    def reach(self, side, wrist, pole):
        """Put the wrist at a point (mirrored for the right), elbow towards the pole direction."""
        m = np.array([1 if side == "L" else -1, 1, 1])
        self.aim["reach." + side] = (np.array(wrist, float) * m, np.array(pole, float) * m)
        return self

    def foot(self, side, ankle, pitch=0., yaw=0.):
        self.aim["foot." + side] = (np.array(ankle, float), pitch, yaw)
        return self

    def hand(self, side, curl=(20, 24, 28, 32), spread=0., thumb=(10, 12), bend=0., tilt=0., twist=0.):
        s = 1 if side == "L" else -1
        fx = np.array([1, -1, -1]) if s < 0 else np.ones(3)
        L, W, N = HAND_L, HAND_W, HAND_N
        put = lambda b, ax, d: self.r.__setitem__(b + "." + side, axis_rot(ax * fx, d) @ self.r.get(b + "." + side, np.eye(3)))
        put("hand", np.cross(L, N), bend)
        put("hand", np.cross(L, W), tilt)
        put("hand", L, twist * 1.)
        for i, k in enumerate(FN):
            c = curl[i] if np.ndim(curl) else curl
            put(k + "1", np.cross(L, W), spread * (1.5 - i) / 1.5)
            for j, g in ((1, .85), (2, 1.1), (3, .75)):
                put(f"{k}{j}", np.cross(L, N), c * g)
        j = finger_joints("thumb")
        d = (j[3] - j[0]) / np.linalg.norm(j[3] - j[0])
        put("thumb1", np.cross(d, N), thumb[0])
        put("thumb1", np.cross(d, -W), thumb[1])
        put("thumb2", np.cross(d, -W * .6 + N * .6), thumb[1] * .9)
        put("thumb3", np.cross(d, -W * .6 + N * .6), thumb[1] * .9)
        return self

    def face(self, **k):
        for a, b in k.items():
            if a in PAIRS:
                self.f[a + "Left"] = self.f[a + "Right"] = b
            else:
                self.f[a] = b
        return self

    def gaze(self, x=0., z=0., cross=7.):
        """x: degrees towards his left, z: degrees up."""
        for s, n in ((1, ".L"), (-1, ".R")):
            self.r["eye" + n] = axis_rot((0, 0, 1), x - s * cross) @ axis_rot((1, 0, 0), -z)
            e = "Left" if s > 0 else "Right"                                  # the lids follow the eyeball
            self.look[e] = dict(Up=max(z, 0) / 25, Down=max(-z, 0) / 25, Out=max(x * s, 0) / 25, In=max(-x * s, 0) / 25)
        return self

    def controls(self):
        """Every control value, with the lids that follow the eyes and the half-blink correction filled in."""
        f = dict(self.f)
        for s in ("Left", "Right"):
            away = 1 - min(sum(max(f.get(k + s, 0), 0) for k in ("eyeBlink", "eyeLaugh", "eyeSqueeze")), 1)
            for k, v in self.look.get(s, {}).items():
                f[f"eyeLook{k}{s}"] = f.get(f"eyeLook{k}{s}", 0) + v * away
            f["cheekLid" + s], f["browLid" + s] = f.get("cheekSquint" + s, 0) * away, f.get("browDown" + s, 0) * away
            b = min(max(f.get("eyeBlink" + s, 0), 0), 1)
            f["eyeBlinkMid" + s] = 4 * b * (1 - b)
        return f

    def solve(self):
        G, P = {}, {}
        two = {}
        for b in ORDER:
            p = PAR[b]
            if p is None:
                G[b], P[b] = self.r.get(b, np.eye(3)), REST[b].copy()
                continue
            P[b] = P[p] + G[p] @ (REST[b] - REST[p]) + (self.move if b == "hips" else 0) + self.shift.get(b, 0)
            G[b] = G[p] @ self.r.get(b, np.eye(3))
            base, side = b[:-2], b[-1]
            m = np.array([1 if side == "L" else -1, 1, 1])
            if base in ("upper_arm", "thigh"):
                mid, end = ("forearm", "hand") if base == "upper_arm" else ("shin", "foot")
                r0, r1, r2 = REST[b], REST[mid + "." + side], REST[end + "." + side]
                l1, l2 = np.linalg.norm(r1 - r0), np.linalg.norm(r2 - r1)
                key = None
                if base == "upper_arm" and "arm." + side in self.aim:
                    du, df, tw = self.aim["arm." + side]
                    key = du, df
                elif base == "upper_arm" and "reach." + side in self.aim:
                    tgt, pole = self.aim["reach." + side]
                elif base == "thigh":
                    tgt = self.aim["foot." + side][0] if "foot." + side in self.aim else (r2 if self.feet else None)
                    pole = np.array([.08 * m[0], -1., 0])
                else:
                    tgt = None
                if key is None:
                    if tgt is None:
                        continue
                    v = tgt - P[b]
                    D = min(np.linalg.norm(v), (l1 + l2) * .9995)
                    v = v / np.linalg.norm(v)
                    c = np.clip((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)
                    q = pole - v * (pole @ v)
                    q /= np.linalg.norm(q)
                    knee = v * c * l1 + q * math.sqrt(max(0, 1 - c * c)) * l1
                    key = knee, v * D - knee
                # the hinge: elbows fold forwards, knees fold backwards
                fwd = np.array([0, -1., 0]) if base == "upper_arm" else np.array([0, 1., 0])
                du, df = (np.asarray(k, float) / np.linalg.norm(k) for k in key)
                u0, f0 = (r1 - r0) / l1, (r2 - r1) / l2
                h = np.cross(du, df)
                if np.linalg.norm(h) < .04:
                    h = np.cross(du, G[p] @ fwd)
                h /= np.linalg.norm(h)
                h0 = np.cross(u0, fwd)
                G[b] = np.column_stack([du, np.cross(h, du), h]) @ np.column_stack([u0, np.cross(h0 / np.linalg.norm(h0), u0), h0 / np.linalg.norm(h0)]).T
                hh = h0 / np.linalg.norm(h0)
                hh2 = hh - f0 * (hh @ f0)
                hh2 /= np.linalg.norm(hh2)
                two[mid + "." + side] = np.column_stack([df, np.cross(h, df), h]) @ np.column_stack([f0, np.cross(hh2, f0), hh2]).T
            if b in two:
                G[b] = two[b]
            if base == "foot" and (self.feet or "foot." + side in self.aim):
                a = self.aim.get("foot." + side, (None, 0, 0))
                G[b] = axis_rot((0, 0, 1), a[2]) @ axis_rot((1, 0, 0), a[1]) @ self.r.get(b, np.eye(3))
        return G

    def apply(self, rig, faces, key=None):
        G = self.solve()
        for b in ORDER:
            pb = rig.pose.bones[b]
            p = PAR[b]
            R = (G[p].T if p else np.eye(3)) @ G[b]
            B = np.array(pb.bone.matrix_local.to_3x3())
            q = Matrix(B.T @ R @ B).to_quaternion()
            if key is not None and pb.rotation_quaternion.dot(q) < 0:
                q.negate()
            pb.rotation_quaternion = q
            if b == "hips":
                pb.location = Vector(B.T @ (self.move * SCALE))
            elif b in SLIDING:
                pb.location = Vector(B.T @ G[p].T @ (self.shift.get(b, np.zeros(3)) * SCALE))
            if key is not None:
                pb.keyframe_insert("rotation_quaternion", frame=key)
                if b == "hips" or b in SLIDING:
                    pb.keyframe_insert("location", frame=key)
        f = self.controls()
        for ob in faces:
            for kb in ob.data.shape_keys.key_blocks[1:]:
                v = float(f.get(kb.name, 0))
                if kb.value != v or key is None:
                    kb.value = v
                if key is not None:
                    kb.keyframe_insert("value", frame=key)
        return self


PAIRS = tuple(SIDED)


def relaxed(p=None):
    """Arms resting, fingers softly curled."""
    p = p or Pose()
    for s in "LR":
        p.arm(s, (.235, .03, -.97), (.03, -.13, -.99))
        p.hand(s, curl=(18, 24, 28, 32), spread=2, thumb=(6, 16), bend=4, twist=-38)
    return p.gaze()


def surprised():
    p = Pose()
    for s in "LR":
        p.arm(s, (.95, -.10, -.36), (.03, -.22, .97))
        p.hand(s, curl=(3, 2, 2, 4), spread=9, thumb=(0, -10), bend=-6)
    p.both("clavicle", y=-7)
    p.rot("chest", x=-2)
    return p.gaze()


def build_rig():
    arm = bpy.data.armatures.new("Adam_rig")
    ob = bpy.data.objects.new("Adam_rig", arm)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    for k, (h, t, p) in BONES.items():
        b = arm.edit_bones.new(k)
        b.head, b.tail = world(h), world(t)
        b.align_roll(Vector((0, -1, 0)) if abs((b.tail - b.head).normalized().y) < .9 else Vector((0, 0, 1)))
        if p:
            b.parent = arm.edit_bones[p]
    arm.edit_bones["root"].use_deform = False
    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in ob.pose.bones:
        pb.rotation_mode = "QUATERNION"
    arm.display_type = "STICK"
    ob.show_in_front = True
    return ob


def attach(ob, rig):
    ob.parent = rig
    m = ob.modifiers.new("Skeleton", "ARMATURE")
    m.object = rig
    m.use_deform_preserve_volume = False
