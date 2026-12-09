import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { random } from "remotion";

// A realistic-looking 3D city kit for the Case Files episodes: a painted street map for the ground,
// buildings with lit windows, a sky that also lights the scene, real-shaped cars and people that walk.
// Everything is deterministic (seeded) and only moves when the caller passes new positions per frame.

const V = THREE.Vector3;
const UP = new V(0, 1, 0);

// ---------- canvas textures ----------
const texCache = new Map<string, THREE.CanvasTexture>();
export const canvasTexture = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true, repeat = true) => {
  const hit = texCache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  texCache.set(key, t);
  return t;
};

export type FacadeLook = { wall: string; glass: string; lit: string[]; litShare: number };
const windowsOf = (seed: string, look: FacadeLook, draw: (c: CanvasRenderingContext2D, x: number, y: number, lit: string | null) => void, c: CanvasRenderingContext2D) => {
  for (let r = 0; r < 8; r++) {
    for (let k = 0; k < 8; k++) {
      const lit = random(`${seed}l${r},${k}`) < look.litShare ? look.lit[Math.floor(random(`${seed}c${r},${k}`) * look.lit.length)] : null;
      draw(c, k * 64 + 9, r * 64 + 12, lit);
    }
  }
};
export const facadeTextures = (seed: string, look: FacadeLook) => {
  const map = canvasTexture(`fm-${seed}`, 512, 512, (c) => {
    c.fillStyle = look.wall;
    c.fillRect(0, 0, 512, 512);
    windowsOf(seed, look, (cx, x, y, lit) => {
      cx.fillStyle = lit ?? look.glass;
      cx.fillRect(x, y, 46, 40);
      cx.fillStyle = "rgba(255,255,255,0.07)";
      cx.fillRect(x, y, 46, 5);
      cx.fillStyle = "rgba(0,0,0,0.35)";
      cx.fillRect(x + 22, y, 2, 40);
    }, c);
    c.fillStyle = "rgba(0,0,0,0.28)";
    for (let r = 0; r < 8; r++) c.fillRect(0, r * 64 + 56, 512, 4);
  });
  const emissive = canvasTexture(`fe-${seed}`, 512, 512, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, 512, 512);
    windowsOf(seed, look, (cx, x, y, lit) => {
      if (!lit) return;
      cx.fillStyle = lit;
      cx.fillRect(x, y, 46, 40);
    }, c);
  });
  return { map, emissive };
};

// ---------- buildings: one merged mesh, windows tile at a constant real size ----------
export type Bldg = { x: number; z: number; w: number; d: number; h: number; tint?: number };
export const buildingGeometry = (items: Bldg[], tile: number) => {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const side: number[] = [];
  const roof: number[] = [];
  let v = 0;
  const quad = (pts: number[][], n: number[], uvs: number[][], into: number[], tint: number) => {
    pts.forEach((p, i) => {
      pos.push(p[0], p[1], p[2]);
      nor.push(n[0], n[1], n[2]);
      uv.push(uvs[i][0], uvs[i][1]);
      col.push(tint, tint, tint * 1.02);
    });
    into.push(v, v + 1, v + 2, v, v + 2, v + 3);
    v += 4;
  };
  items.forEach((b, i) => {
    const x0 = b.x - b.w / 2;
    const x1 = b.x + b.w / 2;
    const z0 = b.z - b.d / 2;
    const z1 = b.z + b.d / 2;
    const h = b.h;
    const t = b.tint ?? 1;
    const u0 = Math.floor(random(`bu${i}`) * 8) / 8;
    const v0 = Math.floor(random(`bv${i}`) * 8) / 8;
    const fu = (len: number) => [u0, u0 + len / tile];
    const fv = [v0, v0 + h / tile];
    const [a, bb] = fu(b.w);
    const [c, d] = fu(b.d);
    quad([[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]], [0, 0, 1], [[a, fv[0]], [bb, fv[0]], [bb, fv[1]], [a, fv[1]]], side, t);
    quad([[x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0]], [0, 0, -1], [[a, fv[0]], [bb, fv[0]], [bb, fv[1]], [a, fv[1]]], side, t);
    quad([[x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1]], [1, 0, 0], [[c, fv[0]], [d, fv[0]], [d, fv[1]], [c, fv[1]]], side, t);
    quad([[x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0]], [-1, 0, 0], [[c, fv[0]], [d, fv[0]], [d, fv[1]], [c, fv[1]]], side, t);
    quad([[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], roof, t);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex([...side, ...roof]);
  g.addGroup(0, side.length, 0);
  g.addGroup(side.length, roof.length, 1);
  g.computeBoundingSphere();
  return g;
};

export const Buildings: React.FC<{ items: Bldg[]; tile: number; look: FacadeLook; seed: string; roof?: string; glow?: number }> = ({ items, tile, look, seed, roof = "#2A3142", glow = 1.4 }) => {
  const geo = useMemo(() => buildingGeometry(items, tile), [items, tile]);
  const mats = useMemo(() => {
    const t = facadeTextures(seed, look);
    return [
      new THREE.MeshStandardMaterial({ map: t.map, emissiveMap: t.emissive, emissive: new THREE.Color("#FFFFFF"), emissiveIntensity: glow, roughness: 0.5, metalness: 0.3, vertexColors: true }),
      new THREE.MeshStandardMaterial({ color: roof, roughness: 0.9, metalness: 0.05 }),
    ];
  }, [seed, look, roof, glow]);
  return <mesh geometry={geo} material={mats} castShadow receiveShadow />;
};

// ---------- sky (also used to light and reflect the whole scene) ----------
export type SkyLook = { top: string; mid: string; bottom: string; sun: [number, number, number]; sunColor: string };
const skyMaterial = (s: SkyLook) =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(s.top) },
      mid: { value: new THREE.Color(s.mid) },
      bottom: { value: new THREE.Color(s.bottom) },
      sunDir: { value: new V(...s.sun).normalize() },
      sunColor: { value: new THREE.Color(s.sunColor) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize((modelMatrix * vec4(position,1.0)).xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunColor; varying vec3 vDir;
      void main(){ float h = normalize(vDir).y; vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h,0.0,1.0), 0.55)) : mix(mid, bottom, clamp(-h*6.0,0.0,1.0));
      float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0); c += sunColor * (pow(s, 900.0) * 3.0 + pow(s, 12.0) * 0.35);
      gl_FragColor = vec4(c, 1.0); }`,
  });
export const Sky: React.FC<{ look: SkyLook }> = ({ look }) => {
  const mat = useMemo(() => skyMaterial(look), [look]);
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), skyMaterial(look)));
    const rt = pm.fromScene(env, 0.02);
    scene.environment = rt.texture;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
    };
  }, [gl, scene, look]);
  const cam = useThree((s) => s.camera);
  return (
    <mesh material={mat} position={cam.position} frustumCulled={false} renderOrder={-1}>
      <sphereGeometry args={[4000, 32, 16]} />
    </mesh>
  );
};

export const Sun: React.FC<{ dir: [number, number, number]; color: string; intensity: number; area: number; center?: [number, number, number] }> = ({ dir, color, intensity, area, center = [0, 0, 0] }) => {
  const ref = useRef<THREE.DirectionalLight>(null);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const l = ref.current!;
    l.target.position.set(...center);
    scene.add(l.target);
    l.target.updateMatrixWorld();
    return () => {
      scene.remove(l.target);
    };
  }, [scene, center]);
  const d = new V(...dir).normalize().multiplyScalar(area * 1.5);
  return (
    <directionalLight
      ref={ref}
      position={[center[0] + d.x, center[1] + d.y, center[2] + d.z]}
      color={color}
      intensity={intensity}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-area}
      shadow-camera-right={area}
      shadow-camera-top={area}
      shadow-camera-bottom={-area}
      shadow-camera-near={1}
      shadow-camera-far={area * 4}
      shadow-bias={-0.0004}
      shadow-normalBias={0.02}
    />
  );
};

// ---------- the ground: a painted street map ----------
export const MapGround: React.FC<{ texture: THREE.Texture; size: number; y?: number }> = ({ texture, size, y = 0 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
    <planeGeometry args={[size, size]} />
    <meshStandardMaterial map={texture} roughness={0.92} metalness={0.02} />
  </mesh>
);

// ---------- instancing helper ----------
const useInstances = (ref: React.RefObject<THREE.InstancedMesh | null>, mats: THREE.Matrix4[], colors?: THREE.Color[]) => {
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    m.count = mats.length;
    mats.forEach((x, i) => m.setMatrixAt(i, x));
    m.instanceMatrix.needsUpdate = true;
    if (colors) {
      colors.forEach((c, i) => m.setColorAt(i, c));
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  });
};
const Inst: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; mats: THREE.Matrix4[]; colors?: THREE.Color[]; max: number; shadow?: boolean }> = ({ geo, mat, mats, colors, max, shadow = true }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useInstances(ref, mats, colors);
  return <instancedMesh ref={ref} args={[geo, mat, max]} castShadow={shadow} receiveShadow={shadow} frustumCulled={false} />;
};

// ---------- cars ----------
export type CarState = { p: THREE.Vector3; yaw: number; color: string; brake?: boolean };
const carParts = (L: number) => {
  const W = 0.44 * L;
  return {
    body: new RoundedBoxGeometry(W, 0.13 * L, L, 3, 0.04 * L),
    cabin: new RoundedBoxGeometry(0.38 * L, 0.11 * L, 0.5 * L, 3, 0.04 * L),
    wheel: new THREE.CylinderGeometry(0.085 * L, 0.085 * L, 0.06 * L, 14).rotateZ(Math.PI / 2),
    light: new THREE.BoxGeometry(0.1 * L, 0.035 * L, 0.02 * L),
    local: {
      body: new THREE.Matrix4().makeTranslation(0, 0.155 * L, 0),
      cabin: new THREE.Matrix4().makeTranslation(0, 0.27 * L, -0.05 * L),
      wheels: [
        [-W / 2, 0.3],
        [W / 2, 0.3],
        [-W / 2, -0.3],
        [W / 2, -0.3],
      ].map(([x, z]) => new THREE.Matrix4().makeTranslation(x, 0.085 * L, z * L)),
      heads: [-0.13, 0.13].map((x) => new THREE.Matrix4().makeTranslation(x * L, 0.17 * L, 0.5 * L)),
      tails: [-0.13, 0.13].map((x) => new THREE.Matrix4().makeTranslation(x * L, 0.18 * L, -0.5 * L)),
    },
  };
};
const carMats = {
  body: new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: 0.65, roughness: 0.32 }),
  glass: new THREE.MeshStandardMaterial({ color: "#0B1322", metalness: 0.9, roughness: 0.08 }),
  tyre: new THREE.MeshStandardMaterial({ color: "#141414", roughness: 0.85 }),
  head: new THREE.MeshBasicMaterial({ color: "#FFF6DA" }),
  tail: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
};
export const CarFleet: React.FC<{ cars: CarState[]; len: number; max?: number }> = ({ cars, len, max = 400 }) => {
  const parts = useMemo(() => carParts(len), [len]);
  const m4 = new THREE.Matrix4();
  const base = cars.map((c) => new THREE.Matrix4().compose(c.p, new THREE.Quaternion().setFromAxisAngle(UP, c.yaw), new V(1, 1, 1)));
  const body = base.map((b) => b.clone().multiply(parts.local.body));
  const cabin = base.map((b) => b.clone().multiply(parts.local.cabin));
  const wheels = base.flatMap((b) => parts.local.wheels.map((w) => b.clone().multiply(w)));
  const heads = base.flatMap((b) => parts.local.heads.map((w) => b.clone().multiply(w)));
  const tails = base.flatMap((b) => parts.local.tails.map((w) => b.clone().multiply(w)));
  const bodyCols = cars.map((c) => new THREE.Color(c.color));
  const tailCols = cars.flatMap((c) => [new THREE.Color(c.brake ? "#FF2A2A" : "#8E1E22"), new THREE.Color(c.brake ? "#FF2A2A" : "#8E1E22")]);
  void m4;
  return (
    <>
      <Inst geo={parts.body} mat={carMats.body} mats={body} colors={bodyCols} max={max} />
      <Inst geo={parts.cabin} mat={carMats.glass} mats={cabin} max={max} />
      <Inst geo={parts.wheel} mat={carMats.tyre} mats={wheels} max={max * 4} shadow={false} />
      <Inst geo={parts.light} mat={carMats.head} mats={heads} max={max * 2} shadow={false} />
      <Inst geo={parts.light} mat={carMats.tail} mats={tails} colors={tailCols} max={max * 2} shadow={false} />
    </>
  );
};

// ---------- people ----------
export type Person = { p: THREE.Vector3; yaw: number; phase: number; walk: number; shirt: string; legs: string; skin: string; scale?: number };
const personParts = {
  head: new THREE.SphereGeometry(0.115, 16, 12),
  hair: new THREE.SphereGeometry(0.12, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  torso: new RoundedBoxGeometry(0.38, 0.55, 0.22, 3, 0.08),
  hips: new RoundedBoxGeometry(0.34, 0.16, 0.21, 2, 0.06),
  leg: new THREE.CapsuleGeometry(0.075, 0.62, 4, 10).translate(0, -0.38, 0),
  arm: new THREE.CapsuleGeometry(0.058, 0.48, 4, 10).translate(0, -0.3, 0),
  shoe: new RoundedBoxGeometry(0.12, 0.08, 0.26, 2, 0.03),
};
const personMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7 });
export const Crowd: React.FC<{ people: Person[]; max?: number }> = ({ people, max = 200 }) => {
  const head: THREE.Matrix4[] = [];
  const hair: THREE.Matrix4[] = [];
  const torso: THREE.Matrix4[] = [];
  const hips: THREE.Matrix4[] = [];
  const legs: THREE.Matrix4[] = [];
  const arms: THREE.Matrix4[] = [];
  const shoes: THREE.Matrix4[] = [];
  const cSkin: THREE.Color[] = [];
  const cShirt: THREE.Color[] = [];
  const cLegs: THREE.Color[] = [];
  const cArm: THREE.Color[] = [];
  const cLegsX2: THREE.Color[] = [];
  const cHair: THREE.Color[] = [];
  const cShoe: THREE.Color[] = [];
  const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
  const RX = (a: number) => new THREE.Matrix4().makeRotationX(a);
  people.forEach((pp, i) => {
    const s = pp.scale ?? 1;
    const bob = Math.abs(Math.sin(pp.phase)) * 0.03 * pp.walk;
    const M = new THREE.Matrix4().compose(pp.p.clone().add(new V(0, bob * s, 0)), new THREE.Quaternion().setFromAxisAngle(UP, pp.yaw), new V(s, s, s));
    const sw = Math.sin(pp.phase) * 0.55 * pp.walk;
    head.push(M.clone().multiply(T(0, 1.63, 0)));
    hair.push(M.clone().multiply(T(0, 1.66, -0.01)));
    torso.push(M.clone().multiply(T(0, 1.22, 0)));
    hips.push(M.clone().multiply(T(0, 0.93, 0)));
    [-1, 1].forEach((side) => {
      const legM = M.clone().multiply(T(side * 0.09, 0.92, 0)).multiply(RX(side * sw));
      legs.push(legM);
      shoes.push(legM.clone().multiply(T(0, -0.84, 0.05)));
      arms.push(M.clone().multiply(T(side * 0.25, 1.45, 0)).multiply(RX(-side * sw * 0.8)));
      cLegsX2.push(new THREE.Color(pp.legs));
      cArm.push(new THREE.Color(pp.shirt));
      cShoe.push(new THREE.Color("#1A1A1A"));
    });
    cSkin.push(new THREE.Color(pp.skin));
    cShirt.push(new THREE.Color(pp.shirt));
    cLegs.push(new THREE.Color(pp.legs));
    cHair.push(new THREE.Color(random(`hair${i}`) < 0.5 ? "#1B1410" : "#3A2A1E"));
  });
  return (
    <>
      <Inst geo={personParts.head} mat={personMat} mats={head} colors={cSkin} max={max} />
      <Inst geo={personParts.hair} mat={personMat} mats={hair} colors={cHair} max={max} />
      <Inst geo={personParts.torso} mat={personMat} mats={torso} colors={cShirt} max={max} />
      <Inst geo={personParts.hips} mat={personMat} mats={hips} colors={cLegs} max={max} />
      <Inst geo={personParts.leg} mat={personMat} mats={legs} colors={cLegsX2} max={max * 2} />
      <Inst geo={personParts.arm} mat={personMat} mats={arms} colors={cArm} max={max * 2} />
      <Inst geo={personParts.shoe} mat={personMat} mats={shoes} colors={cShoe} max={max * 2} />
    </>
  );
};

// ---------- palm trees and street lights ----------
export type Palm = { x: number; z: number; h: number; lean: number; rot: number };
const palmGeo = {
  trunk: new THREE.CylinderGeometry(0.16, 0.28, 1, 8).translate(0, 0.5, 0),
  frond: new THREE.SphereGeometry(1, 10, 6).scale(0.35, 0.06, 1.6).translate(0, 0, 1.5),
};
const palmMats = {
  trunk: new THREE.MeshStandardMaterial({ color: "#6B5338", roughness: 0.9 }),
  frond: new THREE.MeshStandardMaterial({ color: "#2F6B3C", roughness: 0.8, side: THREE.DoubleSide }),
};
export const Palms: React.FC<{ items: Palm[] }> = ({ items }) => {
  const trunks: THREE.Matrix4[] = [];
  const fronds: THREE.Matrix4[] = [];
  items.forEach((t) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, t.rot, t.lean));
    trunks.push(new THREE.Matrix4().compose(new V(t.x, 0, t.z), q, new V(1, t.h, 1)));
    const top = new V(0, t.h, 0).applyQuaternion(q).add(new V(t.x, 0, t.z));
    for (let k = 0; k < 8; k++) {
      const fq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.45 + (k % 2) * 0.2, t.rot + (k / 8) * Math.PI * 2, 0, "YXZ"));
      fronds.push(new THREE.Matrix4().compose(top, fq, new V(1, 1, 1)));
    }
  });
  return (
    <>
      <Inst geo={palmGeo.trunk} mat={palmMats.trunk} mats={trunks} max={items.length} />
      <Inst geo={palmGeo.frond} mat={palmMats.frond} mats={fronds} max={items.length * 8} />
    </>
  );
};

const lampGeo = {
  pole: new THREE.CylinderGeometry(0.08, 0.1, 1, 6).translate(0, 0.5, 0),
  bulb: new THREE.SphereGeometry(0.35, 10, 8),
};
const lampMats = {
  pole: new THREE.MeshStandardMaterial({ color: "#3A4150", roughness: 0.6, metalness: 0.5 }),
  bulb: new THREE.MeshBasicMaterial({ color: "#FFD9A0" }),
};
export const StreetLights: React.FC<{ items: [number, number][]; h: number }> = ({ items, h }) => {
  const poles = items.map(([x, z]) => new THREE.Matrix4().compose(new V(x, 0, z), new THREE.Quaternion(), new V(1, h, 1)));
  const bulbs = items.map(([x, z]) => new THREE.Matrix4().makeTranslation(x, h, z));
  return (
    <>
      <Inst geo={lampGeo.pole} mat={lampMats.pole} mats={poles} max={items.length} shadow={false} />
      <Inst geo={lampGeo.bulb} mat={lampMats.bulb} mats={bulbs} max={items.length} shadow={false} />
    </>
  );
};
