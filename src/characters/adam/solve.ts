import * as THREE from "three";
import rigData from "./adam-rig.json";

// Adam's skeleton solver: the same maths as blender/adam/rig.py (Pose) and acting.py, so a pose looks the same in Blender and here.
// Poses are plain numbers. Directions are for his left side (out, back, up) and are mirrored for his right. Angles are degrees.

export type V3 = [number, number, number];
type M = number[]; // 3x3, row by row
export type ArmName = keyof typeof rigData.arms;
export type HandName = keyof typeof rigData.hands;
export type Feeling = keyof typeof rigData.expressions;
export type PoseState = {
  pos?: V3; hips?: V3; spine?: V3; chest?: V3; head?: V3; // head: x nods down, y tips to his left, z turns to his left
  gaze?: [number, number]; // to his left, up
  shrug?: [number, number];
  lift?: number[]; sink?: number[]; sway?: number[]; cross?: number[]; // shoulders raised, head lowered, head moved to his left (model units), eyes turned in (degrees, 7 at rest)
  armL?: ArmName | number[]; armR?: ArmName | number[];
  handL?: HandName | number[]; handR?: HandName | number[];
  footL?: number[]; footR?: number[]; // ankle moved by x, y, z, then pitch and yaw
  toes?: [number, number];
  reachL?: number[]; reachR?: number[]; // wrist target x, y, z in his own space, then how much of it (0..1)
};
export type Face = Record<string, number>;

export const RIG = rigData;
export const SCALE = rigData.scale;
const FLOOR = rigData.floor;
const ORDER = rigData.bones.map((b) => b.name);
const REST: Record<string, V3> = Object.fromEntries(rigData.bones.map((b) => [b.name, b.head as V3]));
const PAR: Record<string, string | null> = Object.fromEntries(rigData.bones.map((b) => [b.name, b.parent]));
const PAIRS = new Set(rigData.pairs);
const NECK = rigData.neck; // the neck stays upright; nearly all of the tilt happens at the top of it
const one = (v?: number[]) => v?.[0] ?? 0;
// bones that slide as well as turn, in his own axes
const slideOf = (b: string, s: PoseState): V3 | null =>
  b === "hips" ? ((s.pos as V3) ?? null) : b.startsWith("clavicle") ? [(b.endsWith("L") ? -1 : 1) * rigData.draw * one(s.lift), 0, one(s.lift)] : b === "head" ? [one(s.sway), 0, -one(s.sink)] : null;

const I: M = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const mul = (a: M, b: M): M => {
  const o = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return o;
};
const app = (a: M, v: V3): V3 => [a[0] * v[0] + a[1] * v[1] + a[2] * v[2], a[3] * v[0] + a[4] * v[1] + a[5] * v[2], a[6] * v[0] + a[7] * v[1] + a[8] * v[2]];
const T = (a: M): M => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
const cols = (a: V3, b: V3, c: V3): M => [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: V3): V3 => {
  const n = len(a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
const axis = (ax: V3, deg: number): M => {
  const [x, y, z] = unit(ax);
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
};
const euler = (x: number, y: number, z: number): M => mul(axis([0, 0, 1], z), mul(axis([0, 1, 0], y), axis([1, 0, 0], x)));

const DEF = {
  pos: [0, 0, 0], hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], gaze: [0, 0], shrug: [0, 0], armL: "rest", armR: "rest", handL: "rest", handR: "rest",
  footL: [0, 0, 0, 0, 0], footR: [0, 0, 0, 0, 0], toes: [0, 0], lift: [0], sink: [0], sway: [0], cross: [7], reachL: [0, 0, 0, 0], reachR: [0, 0, 0, 0],
} as const;
export const numbers = (k: string, v: unknown): number[] =>
  typeof v === "string" ? ((k.startsWith("arm") ? rigData.arms : rigData.hands) as Record<string, number[]>)[v] : (v as number[]);

export const solve = (s: PoseState) => {
  const d = Object.fromEntries(Object.entries(DEF).map(([k, v]) => [k, numbers(k, (s as Record<string, unknown>)[k] ?? v)])) as Record<keyof typeof DEF, number[]>;
  const r: Record<string, M> = {};
  const turn = (b: string, R: M) => { r[b] = mul(R, r[b] ?? I); };
  for (const b of ["hips", "spine", "chest"] as const) turn(b, euler(d[b][0], d[b][1], d[b][2]));
  const [hx, hy, hz] = d.head;
  turn("neck", euler(hx * NECK, hy * NECK, hz * NECK));
  turn("head", euler(hx * (1 - NECK), hy * (1 - NECK), hz * (1 - NECK)));
  const HL = rigData.hand.L as V3, HW = rigData.hand.W as V3, HN = rigData.hand.N as V3, HT = rigData.hand.thumb as V3;
  (["L", "R"] as const).forEach((side, i) => {
    const sg = i ? -1 : 1;
    turn(`clavicle.${side}`, axis([0, 1, 0], -d.shrug[i] * sg));
    turn(`toe.${side}`, axis([1, 0, 0], -d.toes[i]));
    r[`eye.${side}`] = mul(axis([0, 0, 1], d.gaze[0] - sg * d.cross[0]), axis([1, 0, 0], -d.gaze[1]));
    const h = d[`hand${side}`];
    const put = (b: string, ax: V3, deg: number) => turn(`${b}.${side}`, axis(i ? [ax[0], -ax[1], -ax[2]] : ax, deg));
    put("hand", cross(HL, HN), h[7]);
    put("hand", cross(HL, HW), h[8]);
    put("hand", HL, h[9]);
    ["index", "middle", "ring", "pinky"].forEach((k, j) => {
      put(`${k}1`, cross(HL, HW), (h[4] * (1.5 - j)) / 1.5);
      [0.85, 1.1, 0.75].forEach((g, q) => put(`${k}${q + 1}`, cross(HL, HN), h[j] * g));
    });
    const mix = add([-HW[0] * 0.6, -HW[1] * 0.6, -HW[2] * 0.6], HN, 0.6);
    put("thumb1", cross(HT, HN), h[5]);
    put("thumb1", cross(HT, [-HW[0], -HW[1], -HW[2]]), h[6]);
    put("thumb2", cross(HT, mix), h[6] * 0.9);
    put("thumb3", cross(HT, mix), h[6] * 0.9);
  });

  const G: Record<string, M> = {}, P: Record<string, V3> = {}, two: Record<string, M> = {};
  for (const b of ORDER) {
    const p = PAR[b];
    if (!p) {
      G[b] = r[b] ?? I;
      P[b] = REST[b];
      continue;
    }
    P[b] = add(P[p], app(G[p], add(REST[b], REST[p], -1)));
    const sl = slideOf(b, s);
    if (sl) P[b] = add(P[b], sl);
    G[b] = mul(G[p], r[b] ?? I);
    const base = b.slice(0, -2), side = b.slice(-1) as "L" | "R", m = side === "L" ? 1 : -1;
    if (base === "upper_arm" || base === "thigh") {
      const isArm = base === "upper_arm";
      const mid = `${isArm ? "forearm" : "shin"}.${side}`, end = `${isArm ? "hand" : "foot"}.${side}`;
      const r0 = REST[b], r1 = REST[mid], r2 = REST[end];
      const l1 = len(add(r1, r0, -1)), l2 = len(add(r2, r1, -1));
      const bend = (tgt: V3, pole: V3): [V3, V3] => {
        const v0 = add(tgt, P[b], -1);
        const D = Math.min(len(v0), (l1 + l2) * 0.9995), v = unit(v0);
        const c = Math.min(1, Math.max(-1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D)));
        const q = unit(add(pole, v, -dot(v, pole)));
        const knee = add([v[0] * c * l1, v[1] * c * l1, v[2] * c * l1], q, Math.sqrt(Math.max(0, 1 - c * c)) * l1);
        return [unit(knee), unit(add([v[0] * D, v[1] * D, v[2] * D], knee, -1))];
      };
      let du: V3, df: V3;
      if (isArm) {
        const a = d[`arm${side}`];
        du = unit([a[0] * m, a[1], a[2]]);
        df = unit([a[3] * m, a[4], a[5]]);
        const rc = d[`reach${side}`];
        if (rc[3] > 0) {
          const [u2, f2] = bend([rc[0], rc[1], rc[2]], [0.5 * m, 0.25, -0.8]);
          du = unit(add([du[0] * (1 - rc[3]), du[1] * (1 - rc[3]), du[2] * (1 - rc[3])], u2, rc[3]));
          df = unit(add([df[0] * (1 - rc[3]), df[1] * (1 - rc[3]), df[2] * (1 - rc[3])], f2, rc[3]));
        }
      } else {
        const ft = d[`foot${side}`];
        [du, df] = bend(add(r2, [ft[0], ft[1], ft[2]]), [0.08 * m, -1, 0]);
      }
      const fwd: V3 = isArm ? [0, -1, 0] : [0, 1, 0];
      const u0 = unit(add(r1, r0, -1)), f0 = unit(add(r2, r1, -1));
      let h = cross(du, df);
      if (len(h) < 0.04) h = cross(du, app(G[p], fwd));
      h = unit(h);
      const h0 = unit(cross(u0, fwd));
      G[b] = mul(cols(du, cross(h, du), h), T(cols(u0, cross(h0, u0), h0)));
      const hh = unit(add(h0, f0, -dot(h0, f0)));
      two[mid] = mul(cols(df, cross(h, df), h), T(cols(f0, cross(hh, f0), hh)));
    }
    if (two[b]) G[b] = two[b];
    if (base === "foot") {
      const ft = d[`foot${side}`];
      G[b] = mul(axis([0, 0, 1], ft[4]), mul(axis([1, 0, 0], ft[3]), r[b] ?? I));
    }
  }
  return { G, P };
};

// where a joint is, in metres in the model's own (three.js) space
export const toThree = (p: V3): V3 => [p[0] * SCALE, (p[2] + FLOOR) * SCALE, -p[1] * SCALE];
export const fromThree = (p: V3): V3 => [p[0] / SCALE, -p[2] / SCALE, p[1] / SCALE - FLOOR];

// ---------------- expressions ----------------

export const feel = (mix: Partial<Record<Feeling, number>>) => {
  const face: Face = {}, gaze = [0, 0], head = [0, 0, 0], more = { lift: 0, sink: 0, sway: 0, cross: 0 };
  let shrug = 0, chest = 0;
  for (const [n, w] of Object.entries(mix) as [Feeling, number][]) {
    const e = rigData.expressions[n] as { face: Record<string, number>; gaze: number[]; head: number[]; shrug: number; chest: number; lift: number; sink: number; sway: number };
    for (const [k, v] of Object.entries(e.face)) for (const q of PAIRS.has(k) ? [`${k}Left`, `${k}Right`] : [k]) face[q] = (face[q] ?? 0) + v * w;
    gaze[0] += e.gaze[0] * w;
    gaze[1] += e.gaze[1] * w;
    more.cross += ((e.gaze[2] ?? 7) - 7) * w;
    for (const k of ["lift", "sink", "sway"] as const) more[k] += e[k] * w;
    e.head.forEach((v, i) => (head[i] += v * w));
    shrug += e.shrug * w;
    chest += e.chest * w;
  }
  return { face, gaze, head, shrug, chest, ...more };
};

// Every morph target value, with the parts that follow others filled in (the same as Pose.controls in rig.py):
// the lids follow the eyeball, the cheek and brow push the lids, and a half-closed eye is corrected so the lid stays round the eyeball.
export const controls = (face: Face, s: PoseState): Face => {
  const f: Face = { ...face }, [x, z] = s.gaze ?? [0, 0];
  for (const [side, m] of [["Left", 1], ["Right", -1]] as const) {
    const v = (k: string) => Math.max(0, f[k + side] ?? 0);
    const away = 1 - Math.min(1, v("eyeBlink") + v("eyeLaugh") + v("eyeSqueeze"));
    const look = { Up: Math.max(z, 0), Down: Math.max(-z, 0), Out: Math.max(x * m, 0), In: Math.max(-x * m, 0) };
    for (const [k, a] of Object.entries(look)) f[`eyeLook${k}${side}`] = (f[`eyeLook${k}${side}`] ?? 0) + (a / 25) * away;
    f[`cheekLid${side}`] = (f[`cheekSquint${side}`] ?? 0) * away;
    f[`browLid${side}`] = (f[`browDown${side}`] ?? 0) * away;
    const b = Math.min(1, v("eyeBlink"));
    f[`eyeBlinkMid${side}`] = 4 * b * (1 - b);
  }
  return f;
};

// ---------------- skeleton in three.js ----------------

const C: M = [1, 0, 0, 0, 0, 1, 0, -1, 0]; // Blender (z up) -> three.js (y up)
export type Bones = { bone: THREE.Bone; name: string; parent: string | null; rest: THREE.Matrix4; restPos: THREE.Vector3 }[];
export const readBones = (root: THREE.Object3D): Bones => {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const all = new Map<string, THREE.Bone>();
  root.traverse((o) => { if ((o as THREE.Bone).isBone) all.set(o.name, o as THREE.Bone); });
  return ORDER.map((name) => {
    const bone = all.get(THREE.PropertyBinding.sanitizeNodeName(name));
    if (!bone) throw new Error(`No bone ${name}`);
    const w = new THREE.Matrix4().multiplyMatrices(inv, bone.matrixWorld);
    return { bone, name, parent: PAR[name], rest: new THREE.Matrix4().extractRotation(w), restPos: bone.position.clone() };
  });
};
const m4 = (a: M) => new THREE.Matrix4().set(a[0], a[1], a[2], 0, a[3], a[4], a[5], 0, a[6], a[7], a[8], 0, 0, 0, 0, 1);
export const applyPose = (bones: Bones, s: PoseState) => {
  const { G } = solve(s);
  const W: Record<string, THREE.Matrix4> = {};
  for (const b of bones) {
    W[b.name] = m4(mul(C, mul(G[b.name], T(C)))).multiply(b.rest);
    const L = b.parent ? new THREE.Matrix4().copy(W[b.parent]).invert().multiply(W[b.name]) : W[b.name];
    b.bone.quaternion.setFromRotationMatrix(L);
    const sl = slideOf(b.name, s);
    if (sl) {
      const p = new THREE.Vector3(sl[0] * SCALE, sl[2] * SCALE, -sl[1] * SCALE);
      b.bone.position.copy(b.restPos).add(p.applyMatrix4(new THREE.Matrix4().copy(W[b.parent!]).invert()));
    }
  }
};
