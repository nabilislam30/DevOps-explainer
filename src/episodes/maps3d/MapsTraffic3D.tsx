import React, { useLayoutEffect, useMemo, useRef } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { Hud } from "../../components/Hud";
import { DISPLAY, MONO } from "../../theme";

// 3D look test for Case File #003 (Google Maps): every car's phone reports its speed, the road colours
// itself, a crash backs traffic up, Adam's arrival time climbs, and a new route takes him round it.
// Everything moves off useCurrentFrame(), and cars drive on the left.

export const MAPS3D_FRAMES = 360;
const W = 1080;
const H = 1920;
const BG = "#070B16";
const ACC = "#3B82F6";
const RED = "#FF4D4D";
const AMBER = "#FF8A3D";
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);

// ---------- the roads ----------
const MAIN = new THREE.CatmullRomCurve3(
  [
    [-95, 42],
    [-60, 34],
    [-30, 20],
    [-5, 4],
    [18, -14],
    [40, -28],
    [70, -36],
    [110, -40],
  ].map(([x, z]) => new THREE.Vector3(x, 0, z)),
  false,
  "centripetal",
);
const MAIN_LEN = MAIN.getLength();
const ROAD_W = 8;
const laneOff = (k: number) => 0.8 + (k - 1) * 1.2; // k = 1 (by the central reservation) … 3 (nearside)
const at = (u: number) => MAIN.getPointAt(THREE.MathUtils.clamp(u, 0, 1));
const tanAt = (u: number) => MAIN.getTangentAt(THREE.MathUtils.clamp(u, 0, 1));
const leftOf = (t: THREE.Vector3) => new THREE.Vector3(t.z, 0, -t.x); // left of travel, y up
const lanePos = (u: number, dir: 1 | -1, k: number) => at(u).add(leftOf(tanAt(u)).multiplyScalar(dir * laneOff(k)));

// Adam leaves the motorway here, on the slip road (UK exits are on the left)
const U_EXIT = 0.47;
const ALT = (() => {
  const s = lanePos(U_EXIT, 1, 3);
  const t = tanAt(U_EXIT);
  const l = leftOf(t);
  const par = (u: number, d: number) => at(u).add(leftOf(tanAt(u)).multiplyScalar(d));
  return new THREE.CatmullRomCurve3(
    [s, s.clone().add(t.clone().multiplyScalar(7)).add(l.clone().multiplyScalar(2.2)), par(0.56, 15), par(0.66, 20), par(0.76, 17), par(0.84, 8), lanePos(0.875, 1, 3)],
    false,
    "centripetal",
  );
})();
const ALT_LEN = ALT.getLength();

// ---------- the crash and the jam ----------
const CRASH_F = 140;
const CRASH_U = 0.68;
const jamTail = (f: number) => CRASH_U - interpolate(f, [CRASH_F, CRASH_F + 60], [0.01, 0.15], CL);
const jam = (u: number, f: number) => {
  if (f < CRASH_F) return 0;
  const tail = jamTail(f);
  if (u < tail - 0.03 || u > CRASH_U + 0.004) return 0;
  return THREE.MathUtils.clamp((u - (tail - 0.03)) / 0.03, 0, 1);
};

// ---------- traffic ----------
type Car = { id: number; dir: 1 | -1; k: number; u: number; base: number; adam?: boolean; ratio: number };
const LANES: [1 | -1, number, number][] = [
  [1, 1, 0.0019],
  [1, 2, 0.0017],
  [1, 3, 0.0015],
  [-1, 1, 0.0019],
  [-1, 2, 0.0017],
  [-1, 3, 0.0015],
];
const PER_LANE = 15;
const GAP = 2.4 / MAIN_LEN;
const ADAM_U0 = 0.1;

const initialCars = (): Car[] => {
  const cars: Car[] = [];
  let id = 0;
  LANES.forEach(([dir, k, base], li) => {
    for (let j = 0; j < PER_LANE; j++) {
      const u = (j + 0.15 + random(`u${li}-${j}`) * 0.6) / PER_LANE;
      if (dir === 1 && k === 3 && Math.abs(u - ADAM_U0) < 0.06) continue; // room for Adam
      cars.push({ id: id++, dir, k, u, base: base * (k === 3 ? 1 : 0.92 + random(`b${li}-${j}`) * 0.16), ratio: 1 });
    }
  });
  cars.push({ id: 999, dir: 1, k: 3, u: ADAM_U0, base: 0.0015, adam: true, ratio: 1 });
  return cars;
};

// Re-run the traffic from frame 0, so any frame can be rendered on its own
const simulate = (frame: number) => {
  const cars = initialCars();
  let exitF = -1;
  for (let f = 1; f <= frame; f++) {
    for (const [dir, k] of LANES) {
      // position along the direction of travel
      const lane = cars.filter((c) => c.dir === dir && c.k === k && !(c.adam && exitF >= 0));
      const s = (c: Car) => (dir === 1 ? c.u : 1 - c.u);
      lane.sort((a, b) => s(b) - s(a));
      let lead = Infinity;
      for (const c of lane) {
        const slow = dir === 1 ? 1 - 0.94 * jam(c.u, f) : 1;
        let ns = s(c) + c.base * slow;
        if (ns > lead - GAP) ns = Math.max(s(c), lead - GAP);
        c.ratio = (ns - s(c)) / c.base;
        lead = ns;
        if (ns > 1.03) ns -= 1.06; // off one end, back on at the other
        c.u = dir === 1 ? ns : 1 - ns;
      }
    }
    const adam = cars.find((c) => c.adam)!;
    if (exitF < 0 && adam.u >= U_EXIT) exitF = f;
  }
  const adam = cars.find((c) => c.adam)!;
  let adamPos: THREE.Vector3;
  let adamTan: THREE.Vector3;
  if (exitF >= 0) {
    const sAlt = Math.min(1, ((frame - exitF) * adam.base * MAIN_LEN) / ALT_LEN);
    adamPos = ALT.getPointAt(sAlt);
    adamTan = ALT.getTangentAt(sAlt);
  } else {
    adamPos = lanePos(adam.u, 1, 3);
    adamTan = tanAt(adam.u);
  }
  return { cars: cars.filter((c) => !c.adam), adamPos, adamTan, exitF };
};

// ---------- camera ----------
type Shot = { pos: THREE.Vector3; target: THREE.Vector3; fov: number };
const mix = (a: Shot, b: Shot, t: number): Shot => ({
  pos: a.pos.clone().lerp(b.pos, t),
  target: a.target.clone().lerp(b.target, t),
  fov: a.fov + (b.fov - a.fov) * t,
});
const camAt = (f: number, adamPos: THREE.Vector3, adamTan: THREE.Vector3): Shot => {
  const orbit = (f / 360) * 0.5;
  const wide: Shot = {
    pos: new THREE.Vector3(-85 + Math.sin(orbit) * 12, 78 - f * 0.15, 78 - f * 0.12),
    target: new THREE.Vector3(-5 + f * 0.05, 0, 0),
    fov: 44,
  };
  const side = leftOf(adamTan);
  const chase: Shot = {
    pos: adamPos.clone().add(adamTan.clone().multiplyScalar(-15)).add(side.clone().multiplyScalar(-6)).add(new THREE.Vector3(0, 13, 0)),
    target: adamPos.clone().add(adamTan.clone().multiplyScalar(14)),
    fov: 46,
  };
  const ahead: Shot = {
    pos: adamPos.clone().add(adamTan.clone().multiplyScalar(-10)).add(side.clone().multiplyScalar(-10)).add(new THREE.Vector3(0, 34, 0)),
    target: at(0.62),
    fov: 46,
  };
  const reroute: Shot = {
    pos: adamPos.clone().add(adamTan.clone().multiplyScalar(-22)).add(side.clone().multiplyScalar(-14)).add(new THREE.Vector3(0, 46, 0)),
    target: adamPos.clone().add(adamTan.clone().multiplyScalar(14)).add(side.clone().multiplyScalar(6)),
    fov: 46,
  };
  const k = (a: number, b: number) => ease(THREE.MathUtils.clamp((f - a) / (b - a), 0, 1));
  let s = wide;
  s = mix(s, chase, k(70, 130));
  s = mix(s, ahead, k(150, 195));
  s = mix(s, reroute, k(215, 265));
  return s;
};
const makeCamera = (shot: Shot) => {
  const c = new THREE.PerspectiveCamera(shot.fov, W / H, 0.5, 600);
  c.position.copy(shot.pos);
  c.lookAt(shot.target);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
};
const toScreen = (cam: THREE.PerspectiveCamera, v: THREE.Vector3) => {
  const p = v.clone().project(cam);
  return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H, ok: p.z < 1 && Math.abs(p.x) < 1.2 && Math.abs(p.y) < 1.2 };
};

const CameraRig: React.FC<{ shot: Shot }> = ({ shot }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.fov = shot.fov;
    camera.near = 0.5;
    camera.far = 600;
    camera.position.copy(shot.pos);
    camera.lookAt(shot.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }, [camera, shot]);
  return null;
};

// ---------- static scenery ----------
const ribbon = (curve: THREE.Curve<THREE.Vector3>, from: number, to: number, width: number, y: number, n = 300, offset = 0) => {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = from + ((to - from) * i) / n;
    const p = curve.getPointAt(u);
    const l = leftOf(curve.getTangentAt(u));
    const c = p.clone().add(l.clone().multiplyScalar(offset));
    const a = c.clone().add(l.clone().multiplyScalar(width / 2));
    const b = c.clone().add(l.clone().multiplyScalar(-width / 2));
    pos.push(a.x, y, a.z, b.x, y, b.z);
    uv.push(0, i / n, 1, i / n);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Array((n + 1) * 2 * 3).fill(1), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const nearRoad = (() => {
  const pts: [THREE.Vector3, number][] = [];
  for (let i = 0; i <= 400; i++) pts.push([MAIN.getPointAt(i / 400), 8]);
  for (let i = 0; i <= 200; i++) pts.push([ALT.getPointAt(i / 200), 4.5]);
  return (x: number, z: number, r: number) => pts.some(([p, d]) => Math.hypot(p.x - x, p.z - z) < d + r);
})();

const BUILDINGS = (() => {
  const out: { x: number; z: number; w: number; d: number; h: number; c: string }[] = [];
  const shades = ["#1A2440", "#1E2A4A", "#223054", "#26355C", "#1B2644"];
  for (let gx = -120; gx <= 130; gx += 7.5) {
    for (let gz = -110; gz <= 90; gz += 7.5) {
      const x = gx + (random(`bx${gx},${gz}`) - 0.5) * 2;
      const z = gz + (random(`bz${gx},${gz}`) - 0.5) * 2;
      const w = 3 + random(`bw${gx},${gz}`) * 3;
      const d = 3 + random(`bd${gx},${gz}`) * 3;
      if (random(`skip${gx},${gz}`) < 0.18 || nearRoad(x, z, Math.max(w, d) / 2)) continue;
      const centre = Math.max(0, 1 - Math.hypot(x - 20, z + 10) / 120);
      const h = 1.5 + random(`bh${gx},${gz}`) * (4 + 16 * centre * centre);
      out.push({ x, z, w, d, h, c: shades[Math.floor(random(`bc${gx},${gz}`) * shades.length)] });
    }
  }
  return out;
})();

const Buildings: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    BUILDINGS.forEach((b, i) => {
      m.compose(new THREE.Vector3(b.x, b.h / 2, b.z), new THREE.Quaternion(), new THREE.Vector3(b.w, b.h, b.d));
      ref.current!.setMatrixAt(i, m);
      ref.current!.setColorAt(i, col.set(b.c));
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, BUILDINGS.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.85} metalness={0.1} />
    </instancedMesh>
  );
};

// little lit windows on the taller blocks, so the city reads at night
const WINDOWS = (() => {
  const out: [number, number, number, number][] = [];
  BUILDINGS.forEach((b, i) => {
    if (b.h < 6) return;
    const rows = Math.floor(b.h / 1.6);
    for (let r = 0; r < rows; r++) {
      if (random(`w${i},${r}`) < 0.55) continue;
      const face = random(`wf${i},${r}`) < 0.5 ? 1 : -1;
      out.push([b.x + (random(`wx${i},${r}`) - 0.5) * b.w * 0.6, 1 + r * 1.6, b.z + face * (b.d / 2 + 0.02), face]);
    }
  });
  return out;
})();
const Windows: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    WINDOWS.forEach(([x, y, z], i) => {
      m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(0.9, 0.5, 0.05));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, WINDOWS.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#9DB8E8" transparent opacity={0.55} />
    </instancedMesh>
  );
};

const LaneDashes: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    const steps = Math.floor(MAIN_LEN / 3.2);
    for (let i = 0; i < steps; i++) {
      const u = i / steps;
      const t = tanAt(u);
      const rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(t.x, t.z));
      for (const dir of [1, -1] as const) {
        for (const k of [1.5, 2.5]) {
          const p = at(u).add(leftOf(t).multiplyScalar(dir * (0.8 + (k - 1) * 1.2)));
          out.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, 0.03, p.z), rot, new THREE.Vector3(0.1, 0.02, 1.2)));
        }
      }
    }
    return out;
  }, []);
  useLayoutEffect(() => {
    items.forEach((m, i) => ref.current!.setMatrixAt(i, m));
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#5B6680" />
    </instancedMesh>
  );
};

const ROAD_GEO = ribbon(MAIN, 0, 1, ROAD_W, 0.02);
const MEDIAN_GEO = ribbon(MAIN, 0, 1, 0.25, 0.04);
const SLIP_GEO = ribbon(ALT, 0, 1, 3.4, 0.015, 200);

// ---------- colour by speed ----------
const C_BLUE = new THREE.Color(ACC);
const C_AMBER = new THREE.Color(AMBER);
const C_RED = new THREE.Color(RED);
const speedColour = (c: number) => (c < 0.5 ? C_BLUE.clone().lerp(C_AMBER, c * 2) : C_AMBER.clone().lerp(C_RED, (c - 0.5) * 2));

// a strip along each carriageway that shows Maps' traffic colour
const TrafficStrip: React.FC<{ dir: 1 | -1; f: number; grow: number }> = ({ dir, f, grow }) => {
  const geo = useMemo(() => ribbon(MAIN, 0, 1, 0.7, 0.05, 300, dir * (ROAD_W / 2 + 0.6)), [dir]);
  useLayoutEffect(() => {
    const col = geo.getAttribute("color") as THREE.BufferAttribute;
    for (let i = 0; i <= 300; i++) {
      const u = i / 300;
      const shown = dir === 1 ? u <= grow : 1 - u <= grow;
      const c = shown ? speedColour(dir === 1 ? jam(u, f) : 0) : new THREE.Color(BG);
      col.setXYZ(i * 2, c.r, c.g, c.b);
      col.setXYZ(i * 2 + 1, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  }, [geo, f, grow, dir]);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial vertexColors />
    </mesh>
  );
};

// Adam's route line: blue, red where it runs into the jam, then replaced by the new route
const RouteLine: React.FC<{ f: number; opacity: number }> = ({ f, opacity }) => {
  const geo = useMemo(() => ribbon(MAIN, ADAM_U0, 0.97, 0.55, 0.07, 300, laneOff(3)), []);
  useLayoutEffect(() => {
    const col = geo.getAttribute("color") as THREE.BufferAttribute;
    for (let i = 0; i <= 300; i++) {
      const u = ADAM_U0 + ((0.97 - ADAM_U0) * i) / 300;
      const c = speedColour(jam(u, f));
      col.setXYZ(i * 2, c.r, c.g, c.b);
      col.setXYZ(i * 2 + 1, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  }, [geo, f]);
  return opacity > 0.01 ? (
    <mesh geometry={geo}>
      <meshBasicMaterial vertexColors transparent opacity={opacity} depthWrite={false} />
    </mesh>
  ) : null;
};

const NewRoute: React.FC<{ progress: number }> = ({ progress }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(ALT, 200, 0.32, 8, false), []);
  const glow = useMemo(() => new THREE.TubeGeometry(ALT, 200, 0.9, 8, false), []);
  const total = 200 * 8 * 6;
  const count = Math.floor((total * progress) / 48) * 48;
  useLayoutEffect(() => {
    geo.setDrawRange(0, count);
    glow.setDrawRange(0, count);
  }, [geo, glow, count]);
  return progress > 0 ? (
    <>
      <mesh geometry={geo} position={[0, 0.25, 0]}>
        <meshBasicMaterial color="#7DB3FF" />
      </mesh>
      <mesh geometry={glow} position={[0, 0.25, 0]}>
        <meshBasicMaterial color={ACC} transparent opacity={0.22} depthWrite={false} />
      </mesh>
    </>
  ) : null;
};

// ---------- cars and their phones ----------
const CAR_COLS = ["#DDE3EE", "#B7C0D2", "#8F99AE", "#E9ECF2", "#6E788E", "#C9D0DE"];
const CarBody: React.FC<{ color: string; emissive?: string; glow?: number; brake?: boolean }> = ({ color, emissive = "#000000", glow = 0, brake = false }) => (
  <>
    <mesh position={[0, 0.32, 0]}>
      <boxGeometry args={[0.85, 0.42, 1.8]} />
      <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={glow} roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.68, -0.1]}>
      <boxGeometry args={[0.72, 0.32, 0.95]} />
      <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={glow} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.36, 0.91]}>
      <boxGeometry args={[0.7, 0.1, 0.04]} />
      <meshBasicMaterial color="#F4F7FF" />
    </mesh>
    <mesh position={[0, 0.36, -0.91]}>
      <boxGeometry args={[0.7, 0.1, 0.04]} />
      <meshBasicMaterial color={brake ? "#FF2E2E" : "#B3262A"} />
    </mesh>
  </>
);

const Phone: React.FC<{ y: number; colour: THREE.Color; ping: number | null; scale: number }> = ({ y, colour, ping, scale }) => (
  <group position={[0, y, 0]} scale={scale}>
    <mesh>
      <sphereGeometry args={[0.2, 12, 12]} />
      <meshBasicMaterial color={colour} />
    </mesh>
    <mesh>
      <sphereGeometry args={[0.5, 12, 12]} />
      <meshBasicMaterial color={colour} transparent opacity={0.22} depthWrite={false} />
    </mesh>
    {ping !== null ? (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, ping * 1.6, 0]} scale={0.4 + ping * 2.2}>
        <ringGeometry args={[0.8, 1, 32]} />
        <meshBasicMaterial color={colour} transparent opacity={(1 - ping) * 0.7} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    ) : null}
  </group>
);

const yaw = (t: THREE.Vector3) => Math.atan2(t.x, t.z);

// ---------- the composition ----------
export const MapsTraffic3D: React.FC = () => {
  const f = useCurrentFrame();
  const sim = useMemo(() => simulate(f), [f]);
  const shot = useMemo(() => camAt(f, sim.adamPos, sim.adamTan), [f, sim]);
  const cam = useMemo(() => makeCamera(shot), [shot]);
  const phonesOn = interpolate(f, [20, 45], [0, 1], CL);
  const grow = interpolate(f, [40, 90], [0, 1], { ...CL, easing: ease });
  const routeIn = interpolate(f, [95, 115], [0, 0.9], CL) * interpolate(f, [235, 260], [1, 0], CL);
  const altProgress = interpolate(f, [205, 245], [0, 1], { ...CL, easing: ease });
  const blink = Math.sin(f * 0.6) > 0 ? 1 : 0.2;

  // arrival time at Heathrow, in minutes after 8:00
  const eta = Math.round(10 + interpolate(f, [150, 200], [0, 22], CL) - interpolate(f, [222, 250], [0, 13], { ...CL, easing: ease }));
  const etaColour = f >= 222 ? ACC : f >= 150 ? RED : "#FFFFFF";
  const etaDelta = eta - 10;

  const adamScreen = toScreen(cam, sim.adamPos.clone().add(new THREE.Vector3(0, 3.2, 0)));
  const jamU = 0.6;
  const jamScreen = toScreen(cam, lanePos(jamU, 1, 2).add(new THREE.Vector3(0, 2.5, 0)));
  const jamMph = Math.round(62 * (1 - 0.94 * jam(jamU, f)));
  const crashScreen = toScreen(cam, lanePos(CRASH_U, 1, 2).add(new THREE.Vector3(0, 3, 0)));
  const altRaw = toScreen(cam, ALT.getPointAt(0.3).add(new THREE.Vector3(0, 2, 0)));
  const altScreen = { ...altRaw, y: Math.max(altRaw.y, 520) };

  // a few phones show the speed they're reporting
  const readouts = sim.cars.filter((c) => c.dir === 1 && [3, 11, 19, 27, 35].includes(c.id));

  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <ThreeCanvas width={W} height={H} flat>
        <color attach="background" args={[BG]} />
        <fog attach="fog" args={[BG, 70, 230]} />
        <CameraRig shot={shot} />
        <ambientLight intensity={0.7} />
        <hemisphereLight args={["#A8C8FF", "#0A0F1E", 1.0]} />
        <directionalLight position={[40, 90, 30]} intensity={1.6} />
        <directionalLight position={[-60, 40, -50]} intensity={0.5} color="#6E8BFF" />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <planeGeometry args={[600, 600]} />
          <meshStandardMaterial color="#0C1426" roughness={1} />
        </mesh>
        <gridHelper args={[600, 120, "#121B30", "#0F172A"]} position={[0, 0, 0]} />
        <Buildings />
        <Windows />

        <mesh geometry={ROAD_GEO}>
          <meshStandardMaterial color="#232C44" roughness={0.9} />
        </mesh>
        <mesh geometry={MEDIAN_GEO}>
          <meshBasicMaterial color="#3A4560" />
        </mesh>
        <mesh geometry={SLIP_GEO}>
          <meshStandardMaterial color="#1B2235" roughness={0.9} />
        </mesh>
        <LaneDashes />
        <TrafficStrip dir={1} f={f} grow={grow} />
        <TrafficStrip dir={-1} f={f} grow={grow} />
        <RouteLine f={f} opacity={routeIn} />
        <NewRoute progress={altProgress} />

        {/* the crash */}
        {f >= CRASH_F - 2 ? (
          <>
            {[
              [2, 0.4],
              [1, -0.5],
            ].map(([k, r], i) => {
              const p = lanePos(CRASH_U + 0.004 * i, 1, k);
              return (
                <group key={i} position={[p.x, 0, p.z]} rotation={[0, yaw(tanAt(CRASH_U)) + r, 0]}>
                  <CarBody color="#7A8396" />
                </group>
              );
            })}
            <mesh position={[lanePos(CRASH_U, 1, 2).x, 1.6, lanePos(CRASH_U, 1, 2).z]} scale={0.6 + blink * 0.5}>
              <sphereGeometry args={[0.5, 16, 16]} />
              <meshBasicMaterial color={AMBER} transparent opacity={0.35 + blink * 0.5} depthWrite={false} />
            </mesh>
          </>
        ) : null}

        {sim.cars.map((c) => {
          if (c.u < 0.004 || c.u > 0.996) return null;
          const p = lanePos(c.u, c.dir, c.k);
          const t = tanAt(c.u).multiplyScalar(c.dir);
          const slow = 1 - THREE.MathUtils.clamp(c.ratio, 0, 1);
          const pingT = c.id % 3 === 0 ? ((f + c.id * 7) % 40) / 40 : null;
          return (
            <group key={c.id} position={[p.x, 0, p.z]} rotation={[0, yaw(t), 0]}>
              <CarBody color={CAR_COLS[c.id % CAR_COLS.length]} brake={slow > 0.4} />
              {phonesOn > 0 ? <Phone y={1.45} colour={speedColour(slow)} ping={pingT} scale={phonesOn} /> : null}
            </group>
          );
        })}

        {/* Adam */}
        <group position={[sim.adamPos.x, 0, sim.adamPos.z]} rotation={[0, yaw(sim.adamTan), 0]}>
          <CarBody color={ACC} emissive={ACC} glow={0.6} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} scale={1 + 0.12 * Math.sin(f / 5)}>
            <ringGeometry args={[1.5, 1.85, 40]} />
            <meshBasicMaterial color={ACC} transparent opacity={0.8} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, 5, 0]}>
            <cylinderGeometry args={[0.08, 0.5, 10, 16, 1, true]} />
            <meshBasicMaterial color={ACC} transparent opacity={0.18 * interpolate(f, [0, 60, 120], [1, 1, 0.3], CL)} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <Phone y={1.45} colour={new THREE.Color("#FFFFFF")} ping={((f % 40) / 40) as number} scale={phonesOn} />
        </group>
      </ThreeCanvas>

      {/* ---------- labels that sit on the 3D scene ---------- */}
      {readouts.map((c) => {
        const s = toScreen(cam, lanePos(c.u, c.dir, c.k).add(new THREE.Vector3(0, 2.6, 0)));
        const mph = Math.round(62 * THREE.MathUtils.clamp(c.ratio, 0, 1.1));
        const o = interpolate(f, [45, 60, 120, 135], [0, 1, 1, 0], CL);
        return s.ok && o > 0 ? (
          <div key={c.id} style={{ position: "absolute", left: s.x, top: s.y, translate: "-50% -100%", opacity: o, fontFamily: MONO, fontWeight: 700, fontSize: 26, color: "#FFFFFF", padding: "4px 10px", borderRadius: 8, background: "rgba(10,16,32,0.85)", border: `2px solid ${ACC}`, whiteSpace: "nowrap" }}>
            {mph} mph
          </div>
        ) : null;
      })}
      {adamScreen.ok && f >= 85 ? (
        <div style={{ position: "absolute", left: adamScreen.x, top: adamScreen.y, translate: "-50% -100%", opacity: interpolate(f, [85, 100], [0, 1], CL), fontFamily: DISPLAY, fontWeight: 700, fontSize: 34, color: "#FFFFFF", padding: "6px 16px", borderRadius: 12, background: ACC, boxShadow: `0 0 30px ${ACC}` }}>
          Adam
        </div>
      ) : null}
      {crashScreen.ok && f >= CRASH_F ? (
        <div style={{ position: "absolute", left: crashScreen.x, top: crashScreen.y, translate: "-50% -100%", scale: String(interpolate(f, [CRASH_F, CRASH_F + 8], [0.4, 1], { ...CL, easing: Easing.out(Easing.back(2)) })), fontFamily: MONO, fontWeight: 700, fontSize: 28, color: "#FFFFFF", padding: "6px 14px", borderRadius: 10, background: RED, letterSpacing: 3, opacity: interpolate(f, [215, 235], [1, 0], CL) }}>
          CRASH
        </div>
      ) : null}
      {jamScreen.ok && f >= CRASH_F + 10 && f < 240 ? (
        <div style={{ position: "absolute", left: jamScreen.x, top: jamScreen.y, translate: "-50% -100%", fontFamily: MONO, fontWeight: 700, fontSize: 30, color: jamMph < 30 ? "#FFFFFF" : "#FFFFFF", padding: "6px 14px", borderRadius: 10, background: jamMph < 30 ? RED : "rgba(10,16,32,0.85)", border: `2px solid ${jamMph < 30 ? RED : ACC}` }}>
          {jamMph} mph
        </div>
      ) : null}
      {altScreen.ok && altProgress > 0.6 ? (
        <div style={{ position: "absolute", left: altScreen.x, top: altScreen.y, translate: "-50% -100%", opacity: interpolate(altProgress, [0.6, 1], [0, 1]), fontFamily: DISPLAY, fontWeight: 700, fontSize: 32, color: "#FFFFFF", padding: "6px 16px", borderRadius: 12, background: "rgba(10,16,32,0.9)", border: `3px solid ${ACC}`, whiteSpace: "nowrap" }}>
          New route
        </div>
      ) : null}

      {/* arrival time */}
      <div style={{ position: "absolute", top: 210, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: interpolate(f, [95, 110], [0, 1], CL) }}>
        <div style={{ padding: "18px 34px", borderRadius: 24, background: "rgba(8,12,24,0.88)", border: `3px solid ${etaColour === "#FFFFFF" ? "#2A3552" : etaColour}`, textAlign: "center", boxShadow: `0 0 50px ${etaColour === "#FFFFFF" ? "transparent" : etaColour}55` }}>
          <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 4, color: "#8B97B3" }}>ARRIVING AT HEATHROW</div>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 18, marginTop: 6 }}>
            <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 92, color: etaColour }}>08:{String(eta).padStart(2, "0")}</span>
            {etaDelta > 0 ? <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 36, color: f >= 222 ? ACC : RED }}>+{etaDelta} min</span> : null}
          </div>
        </div>
      </div>
      <Hud caseNo="003" topic="GOOGLE MAPS" accent={ACC} />
    </AbsoluteFill>
  );
};
