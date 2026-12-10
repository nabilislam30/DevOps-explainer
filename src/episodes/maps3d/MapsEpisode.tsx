import React, { createContext, useContext, useLayoutEffect, useMemo, useRef } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, random, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CaseClosed } from "../../components/CaseClosed";
import { FollowCard } from "../../components/FollowCard";
import { Hud } from "../../components/Hud";
import { BRAND } from "../../brand";
import { PaletteContext, PALETTES } from "../../palettes";
import { DISPLAY, MONO } from "../../theme";
import { slam } from "../worldcup/fx";
import { CarFleet, CarState, Crowd, Person } from "../city3d/kit";
import { MapsIcon, PhoneShot } from "./Iphone";
import VO from "./vo_timing.json";
import { BERLIN_XY, EU_H, EU_PATHS, EU_W } from "./europe";

// CASE FILE #003 · How Google Maps got Adam to Heathrow by 10.
// Night-time low-poly motorway look: every car carries a phone, the road colours itself by speed,
// numbered chapters, a live speed readout, pointer labels and word-by-word captions.
// Timed to a natural read of the script; re-timed to the voiceover once it's recorded.

const p = PALETTES.floodlightBlue;
const W = 1080;
const H = 1920;
const BG = "#070B14";
const TEAL = "#2DD4BF";
const BLUE = "#4F8EF7";
const GREEN = "#2FD27A";
const AMBER = "#F59E0B";
const RED = "#FF4D4D";
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const V = THREE.Vector3;

// scene windows fitted to the recorded voice-over (see vo_timing.json; the voice starts 8 frames into each scene)
const S = {
  hook: [0, 372],
  ask: [364, 475],
  phone: [467, 853],
  crowd: [845, 1469],
  berlin: [1461, 1955],
  predict: [1947, 2460],
  graph: [2452, 3127],
  crash: [3119, 3727],
  end: [3719, 4141],
  outro: [4133, 4261],
  follow: [4253, 4358],
} as const;
export const MAPS_FRAMES = S.follow[1];

// ---------- captions: the script word for word, each line timed to where it is said in the recording ----------
const KEY = new Set(
  "seven turkey heathrow ten maps time know phone location speed slow pulled red traffic together crowdsourcing fool berlin ninety-nine wagon normally predicts junction dot line graph quickest moving jammed crash longer m25 spare jam nothing".split(" "),
);
type Chunk = { from: number; to: number; words: string[] };
const CHUNKS: Chunk[] = VO.captions.flatMap((c) => {
  const words = c.text.split(" ");
  const groups: string[][] = [];
  let cur: string[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const left = words.length - i - 1;
    if ((cur.length >= 3 && left !== 1) || /[,]$/.test(w)) {
      groups.push(cur);
      cur = [];
    }
  });
  if (cur.length) groups.push(cur);
  const total = groups.reduce((n, g) => n + g.join(" ").length + 3, 0);
  let t = c.from * 30;
  const span = (c.to - c.from) * 30;
  return groups.map((g) => {
    const d = ((g.join(" ").length + 3) / total) * span;
    const out = { from: Math.round(t), to: Math.round(t + d), words: g };
    t += d;
    return out;
  });
});
const Clean = createContext(false);
const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const clean = useContext(Clean);
  if (clean) return null;
  const c = CHUNKS.find((k, i) => f >= k.from && f < Math.max(k.to, Math.min((CHUNKS[i + 1]?.from ?? k.to) , k.to + 8)));
  if (!c) return null;
  const pop = interpolate(f - c.from, [0, 4], [0.9, 1], CL);
  return (
    <div style={{ position: "absolute", top: 1290, left: 60, right: 60, textAlign: "center", scale: String(pop) }}>
      <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 62, lineHeight: 1.15, color: "#FFFFFF", textShadow: "0 4px 18px rgba(0,0,0,0.95), 0 0 3px #000" }}>
        {c.words.map((w, i) => {
          const key = KEY.has(w.toLowerCase().replace(/[.,?:!]/g, ""));
          return (
            <span key={i} style={{ color: key ? TEAL : "#FFFFFF" }}>
              {w}
              {i < c.words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </span>
    </div>
  );
};

// ---------- camera ----------
type Shot = { pos: THREE.Vector3; target: THREE.Vector3; fov: number };
const shot = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov = 46): Shot => ({ pos: new V(px, py, pz), target: new V(tx, ty, tz), fov });
const mixShot = (a: Shot, b: Shot, t: number): Shot => ({ pos: a.pos.clone().lerp(b.pos, t), target: a.target.clone().lerp(b.target, t), fov: a.fov + (b.fov - a.fov) * t });
const path = (f: number, keys: [number, Shot][]): Shot => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, sa] = keys[i];
    const [b, sb] = keys[i + 1];
    if (f <= b) return mixShot(sa, sb, ease((f - a) / (b - a)));
  }
  return keys[keys.length - 1][1];
};
const makeCamera = (s: Shot) => {
  const c = new THREE.PerspectiveCamera(s.fov, W / H, 0.3, 2000);
  c.position.copy(s.pos);
  c.lookAt(s.target);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
};
type Pt = { x: number; y: number; ok: boolean };
const toScreen = (cam: THREE.PerspectiveCamera, v: THREE.Vector3): Pt => {
  const q = v.clone().project(cam);
  return { x: ((q.x + 1) / 2) * W, y: ((1 - q.y) / 2) * H, ok: q.z < 1 && Math.abs(q.x) < 1.05 && Math.abs(q.y) < 1.05 };
};
const Rig: React.FC<{ s: Shot }> = ({ s }) => {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.fov = s.fov;
    camera.near = 0.3;
    camera.far = 2000;
    camera.position.copy(s.pos);
    camera.lookAt(s.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }, [camera, s]);
  return null;
};

// ---------- the motorway, slip road and side street ----------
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
  ].map(([x, z]) => new V(x, 0, z)),
  false,
  "centripetal",
);
const MAIN_LEN = MAIN.getLength();
const ROAD_W = 8;
const laneOff = (k: number) => 0.8 + (k - 1) * 1.2;
const at = (u: number) => MAIN.getPointAt(THREE.MathUtils.clamp(u, 0, 1));
const tanAt = (u: number) => MAIN.getTangentAt(THREE.MathUtils.clamp(u, 0, 1));
const leftOf = (t: THREE.Vector3) => new V(t.z, 0, -t.x);
const lanePos = (u: number, dir: 1 | -1, k: number) => at(u).add(leftOf(tanAt(u)).multiplyScalar(dir * laneOff(k)));
const U_EXIT = 0.47;
const ALT = (() => {
  const s = lanePos(U_EXIT, 1, 3);
  const t = tanAt(U_EXIT);
  const l = leftOf(t);
  const par = (u: number, d: number) => at(u).add(leftOf(tanAt(u)).multiplyScalar(d));
  return new THREE.CatmullRomCurve3([s, s.clone().add(t.clone().multiplyScalar(7)).add(l.clone().multiplyScalar(2.2)), par(0.56, 15), par(0.66, 20), par(0.76, 17), par(0.84, 8), lanePos(0.875, 1, 3)], false, "centripetal");
})();
const ALT_LEN = ALT.getLength();
const SIDE_U = 0.22;
const SIDE = (() => {
  const t = tanAt(SIDE_U);
  const l = leftOf(t);
  const a = at(SIDE_U).add(l.clone().multiplyScalar(ROAD_W / 2));
  return new THREE.LineCurve3(a.clone().add(l.clone().multiplyScalar(36)), a);
})();

// traffic, with a crash that can happen at any frame
const CRASH_U = 0.68;
const jamAt = (u: number, f: number, crashF: number) => {
  if (f < crashF) return 0;
  const tail = CRASH_U - interpolate(f, [crashF, crashF + 60], [0.01, 0.15], CL);
  if (u < tail - 0.03 || u > CRASH_U + 0.004) return 0;
  return THREE.MathUtils.clamp((u - (tail - 0.03)) / 0.03, 0, 1);
};
type Car = { id: number; dir: 1 | -1; k: number; u: number; base: number; adam?: boolean; ratio: number };
const LANES: [1 | -1, number, number][] = [
  [1, 1, 0.0019],
  [1, 2, 0.0017],
  [1, 3, 0.0015],
  [-1, 1, 0.0019],
  [-1, 2, 0.0017],
  [-1, 3, 0.0015],
];
const GAP = 2.4 / MAIN_LEN;
const ADAM_U0 = 0.1;
const simulate = (frame: number, crashF: number, exitAfter = 1e9) => {
  const cars: Car[] = [];
  let id = 0;
  LANES.forEach(([dir, k, base], li) => {
    for (let j = 0; j < 16; j++) {
      const u = (j + 0.15 + random(`u${li}-${j}`) * 0.6) / 16;
      if (dir === 1 && k === 3 && Math.abs(u - ADAM_U0) < 0.06) continue;
      cars.push({ id: id++, dir, k, u, base: base * (k === 3 ? 1 : 0.92 + random(`b${li}-${j}`) * 0.16), ratio: 1 });
    }
  });
  cars.push({ id: 999, dir: 1, k: 3, u: ADAM_U0, base: 0.0015, adam: true, ratio: 1 });
  let exitF = -1;
  for (let f = 1; f <= frame; f++) {
    for (const [dir, k] of LANES) {
      const lane = cars.filter((c) => c.dir === dir && c.k === k && !(c.adam && exitF >= 0));
      const sv = (c: Car) => (dir === 1 ? c.u : 1 - c.u);
      lane.sort((a, b) => sv(b) - sv(a));
      let lead = Infinity;
      for (const c of lane) {
        const slow = dir === 1 ? 1 - 0.94 * jamAt(c.u, f, crashF) : 1;
        let ns = sv(c) + c.base * slow;
        if (ns > lead - GAP) ns = Math.max(sv(c), lead - GAP);
        c.ratio = (ns - sv(c)) / c.base;
        lead = ns;
        if (ns > 1.03) ns -= 1.06;
        c.u = dir === 1 ? ns : 1 - ns;
      }
    }
    const adam = cars.find((c) => c.adam)!;
    if (exitF < 0 && adam.u >= U_EXIT && f > exitAfter) exitF = f;
  }
  const adam = cars.find((c) => c.adam)!;
  const onAlt = exitF >= 0;
  const sAlt = onAlt ? Math.min(1, ((frame - exitF) * adam.base * MAIN_LEN) / ALT_LEN) : 0;
  return {
    cars: cars.filter((c) => !c.adam),
    adamPos: onAlt ? ALT.getPointAt(sAlt) : lanePos(adam.u, 1, 3),
    adamTan: onAlt ? ALT.getTangentAt(sAlt) : tanAt(adam.u),
    adamU: adam.u,
    onAlt,
  };
};

// ---------- geometry ----------
const ribbon = (curve: THREE.Curve<THREE.Vector3>, from: number, to: number, width: number, y: number, n = 300, offset = 0) => {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = from + ((to - from) * i) / n;
    const l = leftOf(curve.getTangentAt(u));
    const c = curve.getPointAt(u).add(l.clone().multiplyScalar(offset));
    const a = c.clone().add(l.clone().multiplyScalar(width / 2));
    const b = c.clone().add(l.clone().multiplyScalar(-width / 2));
    pos.push(a.x, y, a.z, b.x, y, b.z);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Array((n + 1) * 6).fill(1), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
const ROAD = ribbon(MAIN, 0, 1, ROAD_W, 0.02);
const MEDIAN = ribbon(MAIN, 0, 1, 0.22, 0.04);
const SLIP = ribbon(ALT, 0, 1, 3.4, 0.015, 200);
const SIDE_GEO = ribbon(SIDE, 0, 1, 3.2, 0.018, 20);

// ---------- roadside detail: car parks, an overpass and sign gantries ----------
type Lot = { u: number; side: 1 | -1; rows: number; cols: number };
const LOTS: Lot[] = [
  { u: 0.3, side: 1, rows: 3, cols: 8 },
  { u: 0.62, side: -1, rows: 3, cols: 9 },
];
const lotFrame = (l: Lot) => {
  const t = tanAt(l.u);
  const left = leftOf(t);
  return { c: at(l.u).add(left.clone().multiplyScalar(l.side * (ROAD_W / 2 + 10))), t, left };
};
const OVER_U = 0.56;
const GANTRY_U = [0.36, Math.min(0.97, simulate(535, 99999).adamU)]; // the second one is where Adam passes under it in the "how does it know?" shot

const nearRoad = (() => {
  const pts: [THREE.Vector3, number][] = [];
  LOTS.forEach((l) => pts.push([lotFrame(l).c, 15]));
  for (let x = -26; x <= 26; x += 3) pts.push([at(OVER_U).add(leftOf(tanAt(OVER_U)).multiplyScalar(x)), 4]);
  for (let i = 0; i <= 400; i++) pts.push([MAIN.getPointAt(i / 400), 8]);
  for (let i = 0; i <= 200; i++) pts.push([ALT.getPointAt(i / 200), 4.5]);
  for (let i = 0; i <= 20; i++) pts.push([SIDE.getPointAt(i / 20), 4]);
  for (let i = 0; i <= 50; i++) pts.push([new V(-70 + i * 2.4, 0, 60), 13]);
  return (x: number, z: number, r: number) => pts.some(([q, d]) => Math.hypot(q.x - x, q.z - z) < d + r);
})();
const BUILDINGS = (() => {
  const out: { x: number; z: number; w: number; d: number; h: number; c: string }[] = [];
  const shades = ["#151C2C", "#181F31", "#1B2336", "#1E273B", "#161D2E"];
  for (let gx = -130; gx <= 140; gx += 7.5) {
    for (let gz = -120; gz <= 100; gz += 7.5) {
      const x = gx + (random(`bx${gx},${gz}`) - 0.5) * 2;
      const z = gz + (random(`bz${gx},${gz}`) - 0.5) * 2;
      const w = 3 + random(`bw${gx},${gz}`) * 3;
      const d = 3 + random(`bd${gx},${gz}`) * 3;
      if (random(`skip${gx},${gz}`) < 0.18 || nearRoad(x, z, Math.max(w, d) / 2)) continue;
      const centre = Math.max(0, 1 - Math.hypot(x - 20, z + 10) / 120);
      out.push({ x, z, w, d, h: 1.5 + random(`bh${gx},${gz}`) * (4 + 16 * centre * centre), c: shades[Math.floor(random(`bc${gx},${gz}`) * shades.length)] });
    }
  }
  return out;
})();
const Instanced: React.FC<{ mats: THREE.Matrix4[]; geo: React.ReactNode; mat: React.ReactNode; colors?: string[] }> = ({ mats, geo, mat, colors }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    mats.forEach((m, i) => ref.current!.setMatrixAt(i, m));
    ref.current!.instanceMatrix.needsUpdate = true;
    if (colors) {
      const c = new THREE.Color();
      colors.forEach((x, i) => ref.current!.setColorAt(i, c.set(x)));
      if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
    }
  }, [mats, colors]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, mats.length]}>
      {geo}
      {mat}
    </instancedMesh>
  );
};
const B_MATS = BUILDINGS.map((b) => new THREE.Matrix4().compose(new V(b.x, b.h / 2, b.z), new THREE.Quaternion(), new V(b.w, b.h, b.d)));
const B_COLS = BUILDINGS.map((b) => b.c);
const DASHES = (() => {
  const out: THREE.Matrix4[] = [];
  const steps = Math.floor(MAIN_LEN / 3.2);
  for (let i = 0; i < steps; i++) {
    const u = i / steps;
    const t = tanAt(u);
    const rot = new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), Math.atan2(t.x, t.z));
    for (const dir of [1, -1] as const) {
      for (const k of [1.5, 2.5]) {
        const q = at(u).add(leftOf(t).multiplyScalar(dir * (0.8 + (k - 1) * 1.2)));
        out.push(new THREE.Matrix4().compose(new V(q.x, 0.03, q.z), rot, new V(0.1, 0.02, 1.2)));
      }
    }
  }
  return out;
})();

const C_GREEN = new THREE.Color(GREEN);
const C_AMBER = new THREE.Color(AMBER);
const C_RED = new THREE.Color(RED);
const speedColour = (c: number) => (c < 0.5 ? C_GREEN.clone().lerp(C_AMBER, c * 2) : C_AMBER.clone().lerp(C_RED, (c - 0.5) * 2));
const Strip: React.FC<{ fn: (u: number) => number; dir: 1 | -1; grow?: number; width?: number; offset?: number; from?: number; to?: number; opacity?: number; plain?: string }> = ({ fn, dir, grow = 1, width = 0.7, offset, from = 0, to = 1, opacity = 1, plain }) => {
  const geo = useMemo(() => ribbon(MAIN, from, to, width, 0.05, 300, offset ?? dir * (ROAD_W / 2 + 0.5)), [dir, width, offset, from, to]);
  useLayoutEffect(() => {
    const col = geo.getAttribute("color") as THREE.BufferAttribute;
    for (let i = 0; i <= 300; i++) {
      const u = from + ((to - from) * i) / 300;
      const shown = dir === 1 ? (u - from) / (to - from) <= grow : 1 - (u - from) / (to - from) <= grow;
      const c = shown ? (plain ? new THREE.Color(plain) : speedColour(fn(u))) : new THREE.Color(BG);
      col.setXYZ(i * 2, c.r, c.g, c.b);
      col.setXYZ(i * 2 + 1, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  });
  return opacity > 0.01 ? (
    <mesh geometry={geo}>
      <meshBasicMaterial vertexColors transparent={opacity < 1} opacity={opacity} />
    </mesh>
  ) : null;
};
const Tube: React.FC<{ curve: THREE.Curve<THREE.Vector3>; progress: number; color: string; r?: number }> = ({ curve, progress, color, r = 0.32 }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 200, r, 8, false), [curve, r]);
  useLayoutEffect(() => geo.setDrawRange(0, Math.floor((9600 * progress) / 48) * 48), [geo, progress]);
  return progress > 0 ? (
    <mesh geometry={geo} position={[0, 0.2, 0]}>
      <meshBasicMaterial color={color} />
    </mesh>
  ) : null;
};
const yaw = (t: THREE.Vector3) => Math.atan2(t.x, t.z);
const CAR_COLS = ["#E9EDF3", "#C9D0DC", "#AEB6C4", "#F5F7FA", "#8D97A8", "#DDE2EA"];

const LOT_CARS: CarState[] = LOTS.flatMap((l, li) => {
  const { c, t, left } = lotFrame(l);
  const out: CarState[] = [];
  for (let r = 0; r < l.rows; r++)
    for (let k = 0; k < l.cols; k++) {
      if (random(`lot${li},${r},${k}`) < 0.2) continue;
      const p = c.clone().add(t.clone().multiplyScalar((k - (l.cols - 1) / 2) * 2.5)).add(left.clone().multiplyScalar((r - (l.rows - 1) / 2) * 4.4));
      out.push({ p, yaw: yaw(t) + (r % 2 ? Math.PI / 2 : -Math.PI / 2), color: CAR_COLS[(li * 7 + r * 3 + k) % CAR_COLS.length] });
    }
  return out;
});
const OVER_CARS: CarState[] = [-14, -5, 9].map((x, i) => {
  const l = leftOf(tanAt(OVER_U));
  return { p: at(OVER_U).add(l.clone().multiplyScalar(x)).add(tanAt(OVER_U).multiplyScalar(i % 2 ? 0.9 : -0.9)).setY(6.1), yaw: yaw(l) + (i % 2 ? Math.PI : 0), color: CAR_COLS[i + 2] };
});
const box = (size: [number, number, number], pos: [number, number, number], color: string, basic = false) => (
  <mesh position={pos}>
    <boxGeometry args={size} />
    {basic ? <meshBasicMaterial color={color} /> : <meshStandardMaterial color={color} roughness={0.8} metalness={0.15} />}
  </mesh>
);
// local frame on the road: x across (to the left of traffic), z along the road
const OnRoad: React.FC<{ u: number; offset?: number; children: React.ReactNode }> = ({ u, offset = 0, children }) => {
  const t = tanAt(u);
  const c = at(u).add(leftOf(t).multiplyScalar(offset));
  return (
    <group position={[c.x, 0, c.z]} rotation={[0, yaw(t), 0]}>
      {children}
    </group>
  );
};
const Roadside: React.FC = () => (
  <>
    {LOTS.map((l, i) => {
      const len = l.cols * 2.5 + 3;
      const wid = l.rows * 4.4 + 2;
      return (
        <OnRoad key={i} u={l.u} offset={l.side * (ROAD_W / 2 + 10)}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
            <planeGeometry args={[wid, len]} />
            <meshStandardMaterial color="#161C2A" roughness={1} />
          </mesh>
          {Array.from({ length: l.cols + 1 }, (_, k) =>
            Array.from({ length: l.rows }, (_, r) => <React.Fragment key={`${k},${r}`}>{box([1.9, 0.02, 0.06], [(r - (l.rows - 1) / 2) * 4.4, 0.03, (k - l.cols / 2) * 2.5], "#3A4560", true)}</React.Fragment>),
          )}
        </OnRoad>
      );
    })}
    <CarFleet cars={LOT_CARS} len={1.75} />
    {/* overpass */}
    <OnRoad u={OVER_U}>
      {box([52, 0.6, 4], [0, 5.7, 0], "#2A3347")}
      {box([52, 0.5, 0.12], [0, 6.25, 1.95], "#3A4560")}
      {box([52, 0.5, 0.12], [0, 6.25, -1.95], "#3A4560")}
      {[-22, -(ROAD_W / 2 + 1.4), 0, ROAD_W / 2 + 1.4, 22].map((x) => (
        <React.Fragment key={x}>{box([0.9, 5.4, 0.9], [x, 2.7, 0], "#222A3B")}</React.Fragment>
      ))}
    </OnRoad>
    <CarFleet cars={OVER_CARS} len={1.75} />
    {/* sign gantries */}
    {GANTRY_U.map((u) => (
      <OnRoad key={u} u={u}>
        {[-1, 1].map((d) => (
          <React.Fragment key={d}>{box([0.3, 6.4, 0.3], [d * (ROAD_W / 2 + 0.9), 3.2, 0], "#3A4458")}</React.Fragment>
        ))}
        {box([ROAD_W + 2.2, 0.45, 0.5], [0, 6.2, 0], "#3A4458")}
        {box([3.2, 1.3, 0.12], [2.0, 6.9, 0.1], "#1C3355")}
        {box([3.2, 1.3, 0.12], [-2.0, 6.9, 0.1], "#1C3355")}
        {box([2.4, 0.08, 0.02], [2.0, 7.1, 0.18], "#C7D2E4", true)}
        {box([1.6, 0.08, 0.02], [2.0, 6.8, 0.18], "#C7D2E4", true)}
        {box([2.4, 0.08, 0.02], [-2.0, 7.1, 0.18], "#C7D2E4", true)}
        {box([0.35, 0.28, 0.55], [1.0, 5.8, -0.1], "#11151E")}
        {box([0.5, 0.18, 0.35], [-1.6, 5.85, -0.1], "#11151E")}
      </OnRoad>
    ))}
  </>
);

const Stage: React.FC<{ s: Shot; children?: React.ReactNode; fog?: [number, number] }> = ({ s, children, fog = [80, 300] }) => (
  <ThreeCanvas width={W} height={H} flat>
    <color attach="background" args={[BG]} />
    <fog attach="fog" args={[BG, fog[0], fog[1]]} />
    <Rig s={s} />
    <ambientLight intensity={0.8} />
    <hemisphereLight args={["#AFC6F0", "#0A0F1E", 1.0]} />
    <directionalLight position={[40, 90, 30]} intensity={1.5} />
    <directionalLight position={[-60, 40, -50]} intensity={0.45} color="#6E8BFF" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
      <planeGeometry args={[900, 900]} />
      <meshStandardMaterial color="#0B111E" roughness={1} />
    </mesh>
    <Instanced mats={B_MATS} colors={B_COLS} geo={<boxGeometry args={[1, 1, 1]} />} mat={<meshStandardMaterial roughness={0.85} metalness={0.1} />} />
    <mesh geometry={ROAD}>
      <meshStandardMaterial color="#1E2433" roughness={0.9} />
    </mesh>
    <mesh geometry={MEDIAN}>
      <meshBasicMaterial color="#3A4560" />
    </mesh>
    <mesh geometry={SLIP}>
      <meshStandardMaterial color="#1E2433" roughness={0.9} />
    </mesh>
    <mesh geometry={SIDE_GEO}>
      <meshStandardMaterial color="#1E2433" roughness={0.9} />
    </mesh>
    <Instanced mats={DASHES} geo={<boxGeometry args={[1, 1, 1]} />} mat={<meshBasicMaterial color="#5B6680" />} />
    <Roadside />
    {children}
  </ThreeCanvas>
);

// the traffic layer: cars, their phones and the speed strips
const Traffic: React.FC<{ f: number; crashF: number; exitAfter?: number; phones?: number; strips?: number; route?: number; routeFn?: (u: number) => number; newRoute?: number; hideAdam?: boolean; skip?: (c: Car) => boolean; pins?: number; adamDot?: boolean }> = ({
  f,
  crashF,
  exitAfter = 1e9,
  phones = 1,
  strips = 1,
  route = 0,
  routeFn,
  newRoute = 0,
  hideAdam,
  skip,
  pins = 0,
  adamDot = true,
}) => {
  const sim = useMemo(() => simulate(f, crashF, exitAfter), [f, crashF, exitAfter]);
  const list = sim.cars.filter((c) => c.u > 0.004 && c.u < 0.996 && !skip?.(c));
  const cars: CarState[] = list.map((c) => ({ p: lanePos(c.u, c.dir, c.k), yaw: yaw(tanAt(c.u).multiplyScalar(c.dir)), color: CAR_COLS[c.id % CAR_COLS.length], brake: c.ratio < 0.6 }));
  if (!hideAdam) cars.push({ p: sim.adamPos, yaw: yaw(sim.adamTan), color: TEAL });
  return (
    <>
      <Strip dir={1} grow={strips} fn={(u) => jamAt(u, f, crashF)} />
      <Strip dir={-1} grow={strips} fn={() => 0} />
      {route > 0 ? <Strip dir={1} offset={laneOff(3)} width={0.5} from={ADAM_U0} to={0.97} fn={routeFn ?? ((u) => jamAt(u, f, crashF))} opacity={route} /> : null}
      <Tube curve={ALT} progress={newRoute} color="#7DD3FC" />
      <CarFleet cars={cars} len={1.75} max={140} />
      {phones > 0
        ? list.map((c) => {
            const q = lanePos(c.u, c.dir, c.k).add(new V(0, 1.45 + pins * 1.3, 0));
            const col = c.ratio < 0.5 ? RED : BLUE;
            return (
              <React.Fragment key={c.id}>
                <mesh position={q} scale={phones * (1 + pins * 0.9)}>
                  <sphereGeometry args={[0.2, 12, 10]} />
                  <meshBasicMaterial color={col} />
                </mesh>
                {pins > 0 ? (
                  <mesh position={q.clone().add(new V(0, -0.95 - pins * 0.2, 0))}>
                    <cylinderGeometry args={[0.025, 0.025, 1.9, 6]} />
                    <meshBasicMaterial color={col} transparent opacity={0.8} />
                  </mesh>
                ) : null}
              </React.Fragment>
            );
          })
        : null}
      {!hideAdam ? (
        <>
          <mesh position={sim.adamPos.clone().add(new V(0, 1.5, 0))} visible={adamDot}>
            <sphereGeometry args={[0.3, 14, 10]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={sim.adamPos.clone().add(new V(0, 0.05, 0))} scale={1 + 0.1 * Math.sin(f / 5)}>
            <ringGeometry args={[1.4, 1.7, 40]} />
            <meshBasicMaterial color={TEAL} transparent opacity={0.85} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </>
      ) : null}
    </>
  );
};

// ---------- 2D overlays in the reference style ----------
const Chapter: React.FC<{ n: string; title: string; at?: number }> = ({ n, title, at: a = 4 }) => {
  const f = useCurrentFrame();
  const clean = useContext(Clean);
  return f >= a && !clean ? (
    <div style={{ position: "absolute", left: 56, top: 150, display: "flex", alignItems: "center", gap: 16, ...slam(f, a, 1.3) }}>
      <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, color: TEAL, padding: "2px 10px", borderRadius: 8, border: `2px solid ${TEAL}`, background: "rgba(45,212,191,0.12)" }}>{n}</span>
      <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 52, color: "#FFFFFF", letterSpacing: 1 }}>{title}</span>
    </div>
  ) : null;
};
const Speed: React.FC<{ mph: number; note: string; usual?: number }> = ({ mph, note, usual }) => {
  const bad = usual !== undefined && mph < usual * 0.5;
  return (
    <div style={{ position: "absolute", left: 50, top: 1150, display: "flex", alignItems: "center", gap: 12, padding: "10px 18px 10px 10px", borderRadius: 12, background: "rgba(10,14,24,0.92)", border: "2px solid #263049" }}>
      <div style={{ width: 6, height: 50, borderRadius: 3, background: bad ? RED : GREEN }} />
      <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 52, color: "#FFFFFF" }}>{Math.round(mph)}</span>
      <span style={{ fontFamily: MONO, fontSize: 22, color: "#9FB0D0" }}>mph</span>
      <span style={{ fontFamily: MONO, fontSize: 20, color: "#6B7A99", marginLeft: 14 }}>{usual !== undefined ? `usual ${usual}` : note}</span>
    </div>
  );
};
const BigSpeed: React.FC<{ mph: number; usual: number; at: number; until?: number }> = ({ mph, usual: u, at: a, until = 1e9 }) => {
  const f = useCurrentFrame();
  return f >= a && f < until ? (
    <div style={{ position: "absolute", left: 56, top: 300, padding: "14px 26px 16px", borderRadius: 14, background: "rgba(40,10,14,0.9)", border: `3px solid ${RED}`, boxShadow: "0 10px 40px rgba(255,77,77,0.35)", ...slam(f, a, 1.5) }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 120, lineHeight: 1, color: "#FFFFFF" }}>{mph}</span>
        <span style={{ fontFamily: MONO, fontSize: 34, color: "#FFC9C9" }}>mph</span>
      </div>
      <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 2, color: "#FF9B9B", marginTop: 4 }}>normally {u} here</div>
    </div>
  ) : null;
};
// the label flips side or slides in if it would leave the frame
const SAFE = 36;
const Callout: React.FC<{ s: Pt; dx: number; dy: number; text: React.ReactNode; color?: string; o?: number }> = ({ s, dx: dx0, dy, text, color = "#C7D2E4", o = 1 }) => {
  const w = String(typeof text === "string" || typeof text === "number" ? text : "").length * 14.4 + 30;
  let dx = dx0;
  if (dx > 0 && s.x + dx + w > W - SAFE) dx = -Math.abs(dx);
  else if (dx < 0 && s.x + dx - w < SAFE) dx = Math.abs(dx);
  const lx = dx > 0 ? Math.min(s.x + dx, W - SAFE - w) : Math.max(s.x + dx, SAFE + w);
  dx = lx - s.x;
  return s.ok && o > 0.01 ? (
    <>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: o, pointerEvents: "none" }}>
        <polyline points={`${s.x},${s.y} ${s.x},${s.y + dy} ${s.x + dx},${s.y + dy}`} fill="none" stroke={color} strokeWidth={2} />
        <circle cx={s.x} cy={s.y} r={5} fill={color} />
      </svg>
      <div style={{ position: "absolute", left: s.x + dx, top: s.y + dy, translate: `${dx < 0 ? "-100%" : "0"} -50%`, opacity: o, fontFamily: MONO, fontSize: 24, color: "#FFFFFF", padding: "5px 12px", borderRadius: 999, background: "rgba(10,14,24,0.92)", border: `2px solid ${color}`, whiteSpace: "nowrap" }}>{text}</div>
    </>
  ) : null;
};
const Eta: React.FC<{ mins: number; colour?: string; note?: string; o?: number; label?: string }> = ({ mins, colour = "#FFFFFF", note, o = 1, label = "ARRIVING AT HEATHROW" }) => (
  <div style={{ position: "absolute", top: 240, right: 56, opacity: o, textAlign: "right" }}>
    <div style={{ display: "inline-block", padding: "12px 22px", borderRadius: 16, background: "rgba(10,14,24,0.92)", border: `2px solid ${colour === "#FFFFFF" ? "#263049" : colour}` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, fontFamily: MONO, fontSize: 18, letterSpacing: 3, color: "#9FB0D0" }}>
        <MapsIcon size={30} />
        {label}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "flex-end", gap: 12 }}>
        <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 64, color: colour }}>08:{String(Math.round(mins)).padStart(2, "0")}</span>
        {note ? <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, color: colour }}>{note}</span> : null}
      </div>
    </div>
  </div>
);
const Fade: React.FC<{ len: number; children: React.ReactNode; first?: boolean }> = ({ len, children, first }) => {
  const f = useCurrentFrame();
  const o = Math.min(first ? 1 : interpolate(f, [0, 8], [0, 1], CL), interpolate(f, [len - 8, len], [1, 0], CL));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};
const Chip: React.FC<{ at: number; children: React.ReactNode; color: string }> = ({ at: a, children, color }) => {
  const f = useCurrentFrame();
  return f >= a ? <div style={{ ...slam(f, a, 1.6), fontFamily: MONO, fontWeight: 700, fontSize: 30, color: "#FFFFFF", padding: "8px 18px", borderRadius: 12, background: "rgba(10,14,24,0.9)", border: `2px solid ${color}` }}>{children}</div> : null;
};

// ---------- hook: 7am, a flight to Turkey, Heathrow by 10 ----------
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const sim = useMemo(() => simulate(f, 99999), [f]);
  const side = leftOf(sim.adamTan);
  const chase = shot(0, 0, 0, 0, 0, 0, 46);
  chase.pos = sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(-15)).add(side.clone().multiplyScalar(-6)).add(new V(0, 13, 0));
  chase.target = sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(14));
  const s = mixShot(path(f, [[0, shot(-110, 26, 70, -40, 0, 20, 44)], [90, shot(-85, 78, 78, -5, 0, 0, 44)]]), chase, ease(interpolate(f, [90, 200], [0, 1], CL)));
  const cam = makeCamera(s);
  const probe = sim.cars.filter((c) => c.dir === -1 && c.u > 0.1 && c.u < 0.4).sort((a, b) => Math.abs(a.u - 0.24) - Math.abs(b.u - 0.24))[0];
  return (
    <Fade len={S.hook[1] - S.hook[0]} first>
      <Stage s={s}>
        <Traffic f={f} crashF={99999} phones={interpolate(f, [20, 45], [0, 1], CL)} strips={interpolate(f, [30, 90], [0, 1], CL)} />
      </Stage>
      <div style={{ position: "absolute", top: 150, left: 56, display: "flex", gap: 14 }}>
        <Chip at={8} color={TEAL}>07:00</Chip>
        <Chip at={45} color={BLUE}>✈ TURKEY</Chip>
        <Chip at={100} color={RED}>HEATHROW BY 10:00</Chip>
      </div>
      {f >= 132 && f < 338 ? (
        <>
          <AbsoluteFill style={{ backgroundColor: "#04070F", opacity: 0.78 * interpolate(f, [132, 146, 322, 338], [0, 1, 1, 0], CL) }} />
          <AbsoluteFill style={{ opacity: interpolate(f, [322, 338], [1, 0], CL) }}>
            <PhoneShot t={f - 140} width={W} height={H} />
          </AbsoluteFill>
        </>
      ) : null}
      {f >= 330 ? <Eta mins={30} o={interpolate(f, [330, 345], [0, 1], CL)} /> : null}
      <Callout s={toScreen(cam, sim.adamPos.clone().add(new V(0, 1.6, 0)))} dx={90} dy={-320} text="Adam" color={TEAL} o={interpolate(f, [345, 360], [0, 1], CL)} />
      {probe ? <Callout s={toScreen(cam, lanePos(probe.u, probe.dir, probe.k).add(new V(0, 1.45, 0)))} dx={150} dy={-170} text="a dot = someone's phone" color={BLUE} o={interpolate(f, [40, 55, 120, 135], [0, 1, 1, 0], CL)} /> : null}
      <AbsoluteFill style={{ opacity: interpolate(f, [132, 140, 330, 340], [1, 0, 0, 1], CL) }}>
        <Speed mph={62} note="live" />
      </AbsoluteFill>
    </Fade>
  );
};

const Ask: React.FC = () => {
  const f = useCurrentFrame();
  const fr = S.hook[1] + f;
  const sim = useMemo(() => simulate(fr, 99999), [fr]);
  const side = leftOf(sim.adamTan);
  const s: Shot = { pos: sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(-8)).add(side.clone().multiplyScalar(-1.2)).add(new V(0, 2.6, 0)), target: sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(22)).add(new V(0, 4.2, 0)), fov: 50 };
  const cam = makeCamera(s);
  const g = GANTRY_U[1];
  const gl = leftOf(tanAt(g));
  const camBox = at(g).add(gl.clone().multiplyScalar(1.0)).add(new V(0, 5.8, 0));
  const sensor = at(g).add(gl.clone().multiplyScalar(-1.6)).add(new V(0, 5.85, 0));
  return (
    <Fade len={S.ask[1] - S.ask[0]}>
      <Stage s={s}>
        <Traffic f={fr} crashF={99999} phones={0} adamDot={false} />
      </Stage>
      <Callout s={toScreen(cam, camBox)} dx={110} dy={-150} text="a camera?" color="#C7D2E4" o={interpolate(f, [8, 20, 60, 70], [0, 1, 1, 0], CL)} />
      <Callout s={toScreen(cam, sensor)} dx={-110} dy={-230} text="a road sensor?" color="#C7D2E4" o={interpolate(f, [22, 34, 60, 70], [0, 1, 1, 0], CL)} />
      <Speed mph={62} note="live" />
    </Fade>
  );
};

// ---------- 01 your phone ----------
const Satellite: React.FC<{ at: THREE.Vector3 }> = ({ at: a }) => (
  <group position={a} rotation={[0.3, 0.6, 0.2]}>
    <mesh>
      <boxGeometry args={[1.2, 1.2, 1.6]} />
      <meshStandardMaterial color="#C9D1DF" metalness={0.6} roughness={0.3} />
    </mesh>
    {[-1, 1].map((d) => (
      <mesh key={d} position={[d * 2.4, 0, 0]}>
        <boxGeometry args={[3, 0.08, 1.4]} />
        <meshStandardMaterial color="#2B4C8C" metalness={0.5} roughness={0.4} />
      </mesh>
    ))}
  </group>
);
const Dashed: React.FC<{ from: THREE.Vector3; to: THREE.Vector3; color: string; o?: number }> = ({ from, to, color, o = 1 }) => {
  const ref = useRef<THREE.LineSegments>(null);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  useLayoutEffect(() => {
    geo.setFromPoints([from, to]);
    ref.current?.computeLineDistances();
  });
  return o > 0.01 ? (
    <lineSegments ref={ref} geometry={geo}>
      <lineDashedMaterial color={color} dashSize={0.9} gapSize={0.6} transparent opacity={o} />
    </lineSegments>
  ) : null;
};
const Phone: React.FC = () => {
  const f = useCurrentFrame();
  const fr = 100 + f;
  const sim = useMemo(() => simulate(fr, 99999), [fr]);
  const side = leftOf(sim.adamTan);
  const low: Shot = { pos: sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(-9)).add(side.clone().multiplyScalar(-2.2)).add(new V(0, 2.4, 0)), target: sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(22)).add(new V(0, 6.5, 0)), fov: 54 };
  const high: Shot = { pos: sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(-11)).add(side.clone().multiplyScalar(-5)).add(new V(0, 11, 0)), target: sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(10)).add(new V(0, 1, 0)), fov: 48 };
  const s = mixShot(low, high, ease(interpolate(f, [140, 200], [0, 1], CL)));
  const cam = makeCamera(s);
  const sats = [
    sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(38)).add(side.clone().multiplyScalar(-11)).add(new V(0, 21, 0)),
    sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(44)).add(side.clone().multiplyScalar(2)).add(new V(0, 26, 0)),
    sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(36)).add(side.clone().multiplyScalar(12)).add(new V(0, 20, 0)),
  ];
  const dot = sim.adamPos.clone().add(new V(0, 1.5, 0));
  const beamsOn = interpolate(f, [20, 40, 190, 210], [0, 1, 1, 0], CL);
  const crumbs = [12, 24, 36, 48, 60, 72].map((d) => lanePos(ADAM_U0 + 0.0015 * Math.max(0, fr - d), 1, 3));
  return (
    <Fade len={S.phone[1] - S.phone[0]}>
      <Stage s={s}>
        <Traffic f={fr} crashF={99999} phones={0.6} />
        {sats.map((q, i) => (
          <React.Fragment key={i}>
            <Satellite at={q} />
            <Dashed from={q} to={dot} color="#9FB6E0" o={beamsOn * 0.9} />
            {beamsOn > 0.5 ? <mesh position={q.clone().lerp(dot, ((f + i * 11) % 34) / 34)}>
              <sphereGeometry args={[0.28, 10, 8]} />
              <meshBasicMaterial color="#FFFFFF" />
            </mesh> : null}
          </React.Fragment>
        ))}
        <mesh position={sim.adamPos.clone().add(new V(0, 4, 0))}>
          <cylinderGeometry args={[0.32, 0.32, 8, 16, 1, true]} />
          <meshBasicMaterial color={TEAL} transparent opacity={0.28 * beamsOn} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        {f >= 150
          ? crumbs.map((q, i) => (
              <mesh key={i} position={q.clone().add(new V(0, 0.2, 0))}>
                <sphereGeometry args={[0.42, 12, 10]} />
                <meshBasicMaterial color={TEAL} transparent opacity={0.85 - i * 0.12} />
              </mesh>
            ))
          : null}
      </Stage>
      <Chapter n="01" title="YOUR PHONE" />
      <Callout s={toScreen(cam, sats[1])} dx={-130} dy={-70} text="GPS satellites" color="#9FB6E0" o={beamsOn} />
      <Callout s={toScreen(cam, dot)} dx={110} dy={-260} text="your phone · your location" color={TEAL} o={interpolate(f, [50, 65, 190, 205], [0, 1, 1, 0], CL)} />
      {f >= 200 ? <Callout s={toScreen(cam, crumbs[2].clone().add(new V(0, 0.3, 0)))} dx={-100} dy={110} text="new position as you move" o={interpolate(f, [200, 215], [0, 1], CL)} /> : null}
      {f >= 260 ? <Callout s={toScreen(cam, crumbs[4].clone().add(new V(0, 0.3, 0)))} dx={120} dy={160} text="gap between them = how fast" color={TEAL} o={interpolate(f, [260, 275], [0, 1], CL)} /> : null}
      <Speed mph={62} note={f >= 260 ? "from your position" : "live"} />
    </Fade>
  );
};

// ---------- 02 many phones ----------
const PULLED = (() => {
  const t = tanAt(0.3);
  return at(0.3).add(leftOf(t).multiplyScalar(ROAD_W / 2 - 0.2));
})();
const LIGHT_CAR = SIDE.getPointAt(0.82).add(new V(0.6, 0, 0));
const TrafficLight: React.FC<{ at: THREE.Vector3 }> = ({ at: a }) => (
  <group position={a}>
    <mesh position={[0, 1.6, 0]}>
      <cylinderGeometry args={[0.06, 0.08, 3.2, 8]} />
      <meshStandardMaterial color="#2A2E36" />
    </mesh>
    <mesh position={[0, 3.3, 0]}>
      <boxGeometry args={[0.35, 0.9, 0.3]} />
      <meshStandardMaterial color="#14171D" />
    </mesh>
    {[0.25, 0, -0.25].map((y, i) => (
      <mesh key={y} position={[0, 3.3 + y, 0.16]}>
        <sphereGeometry args={[0.1, 10, 8]} />
        <meshBasicMaterial color={i === 0 ? "#FF3030" : "#2A1414"} />
      </mesh>
    ))}
  </group>
);
const Crowdsource: React.FC = () => {
  const f = useCurrentFrame();
  const B = 330;
  const partA = f < B;
  const fr = 980 + f;
  const s = partA
    ? path(f, [
        [0, shot(-26, 30, 52, -50, 0, 16, 46)],
        [B, shot(-30, 26, 48, -50, 0, 16, 46)],
      ])
    : f < B + 170
      ? path(f - B, [
          [0, { pos: at(0.585).add(leftOf(tanAt(0.585)).multiplyScalar(-6)).add(new V(0, 5.5, 0)), target: at(0.665).add(new V(0, 1.5, 0)), fov: 48 }],
          [170, { pos: at(0.6).add(leftOf(tanAt(0.6)).multiplyScalar(-6)).add(new V(0, 5, 0)), target: at(0.675).add(new V(0, 1.5, 0)), fov: 48 }],
        ])
      : path(f - B - 170, [
          [0, shot(-6, 52, 30, 28, 0, -16, 46)],
          [198, shot(4, 44, 22, 30, 0, -18, 46)],
        ]);
  const cam = makeCamera(s);
  const blink = Math.sin(f * 0.6) > 0;
  const sideTan = SIDE.getTangentAt(0.5);
  const jamCars = partA ? 0 : simulate(fr - 600, 0).cars.filter((c) => c.dir === 1 && jamAt(c.u, fr - 600, 0) > 0.3).length;
  return (
    <Fade len={S.crowd[1] - S.crowd[0]}>
      <Stage s={s}>
        {partA ? (
          <>
            <Traffic f={fr} crashF={99999} skip={(c) => c.dir === 1 && c.k === 3 && Math.abs(c.u - 0.3) < 0.04} />
            <CarFleet cars={[{ p: PULLED, yaw: yaw(tanAt(0.3)), color: "#C9D0DC", brake: blink }, { p: LIGHT_CAR, yaw: yaw(sideTan), color: "#AEB6C4", brake: true }]} len={1.75} />
            <TrafficLight at={SIDE.getPointAt(0.95).add(leftOf(sideTan).multiplyScalar(-2))} />
            {[PULLED, LIGHT_CAR, LOT_CARS[9].p].map((q, i) => (
              <mesh key={i} position={q.clone().add(new V(0, 1.45, 0))}>
                <sphereGeometry args={[0.24, 12, 10]} />
                <meshBasicMaterial color={BLUE} />
              </mesh>
            ))}
          </>
        ) : (
          <Traffic f={fr - 600} crashF={0} pins={f < B + 170 ? 1 : 0} />
        )}
      </Stage>
      <Chapter n="02" title="MANY PHONES" />
      {partA ? (
        <>
          <Callout s={toScreen(cam, PULLED.clone().add(new V(0, 1.5, 0)))} dx={110} dy={-120} text="0 mph · pulled over?" color={AMBER} o={interpolate(f, [60, 75], [0, 1], CL)} />
          <Callout s={toScreen(cam, LIGHT_CAR.clone().add(new V(0, 1.5, 0)))} dx={-110} dy={-160} text="0 mph · red light?" color={AMBER} o={interpolate(f, [120, 135], [0, 1], CL)} />
          <Callout s={toScreen(cam, LOT_CARS[9].p.clone().add(new V(0, 1.5, 0)))} dx={-120} dy={140} text="0 mph · just parked" color={AMBER} o={interpolate(f, [180, 195], [0, 1], CL)} />
          <Speed mph={0} note="one phone" />
        </>
      ) : (
        <>
          {f < B + 170 ? (
            <Callout s={toScreen(cam, lanePos(0.64, 1, 2).add(new V(0, 2.8, 0)))} dx={110} dy={-240} text="all of them: barely moving" color={RED} o={interpolate(f - B, [50, 65], [0, 1], CL)} />
          ) : (
            <Callout s={toScreen(cam, lanePos(0.6, 1, 2).add(new V(0, 1.5, 0)))} dx={120} dy={-200} text={`${jamCars} phones · this stretch`} color={RED} o={interpolate(f - B, [180, 195], [0, 1], CL)} />
          )}
          <BigSpeed mph={14} usual={62} at={B + 100} until={B + 240} />
          <Speed mph={14} note="" usual={62} />
          {f >= B + 250 ? (
            <div style={{ position: "absolute", top: 420, width: "100%", textAlign: "center", ...slam(f, B + 250, 1.6) }}>
              <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 96, color: "#FFFFFF", textShadow: "0 6px 30px rgba(0,0,0,0.8)" }}>CROWDSOURCING</span>
            </div>
          ) : null}
        </>
      )}
    </Fade>
  );
};

// ---------- 03 fooling it: Berlin, 2020 ----------
const STREET = new THREE.LineCurve3(new V(-60, 0, 60), new V(40, 0, 60));
const STREET_GEO = ribbon(STREET, 0, 1, 5, 0.02, 40);
const STREET_STRIP_L = ribbon(STREET, 0, 1, 0.6, 0.09, 200, 2.85);
const STREET_STRIP_R = ribbon(STREET, 0, 1, 0.6, 0.09, 200, -2.85);
const PHONES99 = Array.from({ length: 99 }, (_, i) => new THREE.Matrix4().makeTranslation(((i % 11) - 5) * 0.085, 0.45 + Math.floor(i / 33) * 0.03, ((Math.floor(i / 11) % 3) - 1) * 0.17));
// cars parked along both kerbs of the Berlin street
const PARKED: CarState[] = [-1, 1].flatMap((side) =>
  Array.from({ length: 40 }, (_, i) => ({ x: -58 + i * 2.45, i }))
    .filter(({ i }) => random(`pk${side},${i}`) > 0.25)
    .map(({ x, i }) => ({ p: new V(x, 0, 60 + side * 1.85), yaw: side > 0 ? -Math.PI / 2 : Math.PI / 2, color: CAR_COLS[(i + (side > 0 ? 3 : 0)) % CAR_COLS.length] })),
);
const FACADE_COLS = ["#E6DECF", "#D8C9AF", "#C9CFC4", "#BCC7D2", "#E1D3BE", "#CDB9A0", "#D6D6D0", "#B9C2B4"];
const FRONT = 9; // facades stand 9 m either side of the street's centre line: narrow road, wide pavements
const mtx = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion(), new V(sx, sy, sz));
const BERLIN_ST = (() => {
  const blocks: THREE.Matrix4[] = [];
  const blockCols: string[] = [];
  const trim: THREE.Matrix4[] = [];
  const glass: THREE.Matrix4[] = [];
  const shop: THREE.Matrix4[] = [];
  const roof: THREE.Matrix4[] = [];
  ([-1, 1] as const).forEach((side) => {
    let x = -68;
    let i = 0;
    while (x < 46) {
      const w = 7 + random(`bw${side}${i}`) * 3.5;
      const h = 16 + random(`bh${side}${i}`) * 3.5;
      const cx = x + w / 2;
      const zf = 60 + side * FRONT;
      blocks.push(mtx(cx, h / 2, zf + side * 5, w - 0.06, h, 10));
      blockCols.push(FACADE_COLS[Math.floor(random(`bc${side}${i}`) * FACADE_COLS.length)]);
      roof.push(mtx(cx, h + 0.7, zf + side * 5, w - 0.06, 1.4, 10));
      trim.push(mtx(cx, h - 0.3, zf - side * 0.25, w - 0.06, 0.55, 0.6)); // main cornice
      shop.push(mtx(cx, 1.75, zf - side * 0.04, w - 0.3, 3.5, 0.08)); // ground floor
      glass.push(mtx(cx, 1.65, zf - side * 0.1, (w - 0.3) * 0.62, 2.3, 0.05)); // shop window
      const n = Math.max(2, Math.floor((w - 1) / 2.3));
      for (let fl = 0; fl < 4; fl++) {
        const y = 4.6 + fl * 3.3;
        trim.push(mtx(cx, y - 1.25, zf - side * 0.1, w - 0.06, 0.16, 0.25)); // floor band
        for (let k = 0; k < n; k++) {
          const wx = x + (w / n) * (k + 0.5);
          trim.push(mtx(wx, y, zf - side * 0.03, 1.38, 2.2, 0.08)); // window surround
          glass.push(mtx(wx, y, zf - side * 0.075, 1.08, 1.92, 0.05));
        }
      }
      x += w;
      i++;
    }
  });
  const trunks: THREE.Matrix4[] = [];
  const crowns: THREE.Matrix4[] = [];
  const poles: THREE.Matrix4[] = [];
  const lamps: THREE.Matrix4[] = [];
  ([-1, 1] as const).forEach((side) => {
    for (let x = -64; x < 44; x += 10) {
      const z = 60 + side * 4.7;
      trunks.push(mtx(x, 1.7, z, 0.36, 3.4, 0.36));
      crowns.push(mtx(x, 5.0, z, 2.3, 2.0, 2.3));
      crowns.push(mtx(x + 0.9, 5.9, z + side * 0.4, 1.6, 1.4, 1.6));
    }
    for (let x = -59; x < 44 && side < 0; x += 15) {
      // lamps only on the far pavement, so none blocks the camera on the near side
      poles.push(mtx(x, 2.4, 60 + side * 3.0, 0.14, 4.8, 0.14));
      lamps.push(mtx(x, 4.95, 60 + side * 3.0, 0.42, 0.6, 0.42));
    }
  });
  // the pavement starts just beyond the traffic colour strips, so the street can visibly turn red
  const pave = [-1, 1].map((side) => mtx(-12, 0.07, 60 + side * (3.35 + (FRONT - 3.35) / 2), 116, 0.14, FRONT - 3.35));
  const kerb = [-1, 1].map((side) => mtx(-12, 0.08, 60 + side * 3.3, 116, 0.17, 0.14));
  return { blocks, blockCols, trim, glass, shop, roof, trunks, crowns, poles, lamps, pave, kerb };
})();
const BerlinStreet: React.FC = () => (
  <group>
    <Instanced mats={BERLIN_ST.pave} geo={<boxGeometry args={[1, 1, 1]} />} mat={<meshStandardMaterial color="#8D9097" roughness={0.9} />} />
    <Instanced mats={BERLIN_ST.kerb} geo={<boxGeometry args={[1, 1, 1]} />} mat={<meshStandardMaterial color="#B6B8BC" roughness={0.8} />} />
    <Instanced mats={BERLIN_ST.blocks} colors={BERLIN_ST.blockCols} geo={<boxGeometry args={[1, 1, 1]} />} mat={<meshStandardMaterial roughness={0.85} />} />
    <Instanced mats={BERLIN_ST.roof} geo={<boxGeometry args={[1, 1, 1]} />} mat={<meshStandardMaterial color="#4E535C" roughness={0.8} />} />
    <Instanced mats={BERLIN_ST.trim} geo={<boxGeometry args={[1, 1, 1]} />} mat={<meshStandardMaterial color="#F1EEE6" roughness={0.7} />} />
    <Instanced mats={BERLIN_ST.shop} geo={<boxGeometry args={[1, 1, 1]} />} mat={<meshStandardMaterial color="#3F444D" roughness={0.6} />} />
    <Instanced mats={BERLIN_ST.glass} geo={<boxGeometry args={[1, 1, 1]} />} mat={<meshStandardMaterial color="#26303D" roughness={0.15} metalness={0.4} emissive="#3A4660" emissiveIntensity={0.25} />} />
    <Instanced mats={BERLIN_ST.trunks} geo={<cylinderGeometry args={[0.5, 0.5, 1, 10]} />} mat={<meshStandardMaterial color="#4A3A2C" roughness={0.9} />} />
    <Instanced mats={BERLIN_ST.crowns} geo={<icosahedronGeometry args={[1, 1]} />} mat={<meshStandardMaterial color="#3F6B3B" roughness={0.9} flatShading />} />
    <Instanced mats={BERLIN_ST.poles} geo={<cylinderGeometry args={[0.5, 0.5, 1, 8]} />} mat={<meshStandardMaterial color="#2F3A35" roughness={0.6} metalness={0.4} />} />
    <Instanced mats={BERLIN_ST.lamps} geo={<boxGeometry args={[1, 1, 1]} />} mat={<meshStandardMaterial color="#FFF1D6" emissive="#FFE7BC" emissiveIntensity={0.9} />} />
  </group>
);
// the quick hop to Berlin: a real map of Europe (Natural Earth), zooming in on the city
const BerlinMap: React.FC<{ f: number }> = ({ f }) => {
  const k = interpolate(f, [0, 135], [0.5, 4.2], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const t = interpolate(f, [0, 120], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const bx = interpolate(t, [0, 1], [EU_W * 0.52, BERLIN_XY[0]]);
  const by = interpolate(t, [0, 1], [EU_H * 0.5, BERLIN_XY[1]]);
  const pin = interpolate(f, [100, 112], [0, 1], CL);
  return (
    <AbsoluteFill style={{ backgroundColor: "#060A14", opacity: interpolate(f, [150, 176], [1, 0], CL) }}>
      <svg width={W} height={H}>
        <g transform={`translate(${W / 2},${H / 2}) scale(${k}) translate(${-bx},${-by})`}>
          {EU_PATHS.map(([name, d]) => (
            <path key={name} d={d} fill={name === "Germany" ? "#1B2E57" : "#111B30"} stroke={name === "Germany" ? TEAL : "#2C3C60"} strokeWidth={(name === "Germany" ? 2.2 : 1.2) / k} />
          ))}
          <circle cx={BERLIN_XY[0]} cy={BERLIN_XY[1]} r={(10 + 26 * ((f % 30) / 30)) / k} fill="none" stroke={TEAL} strokeWidth={3 / k} opacity={pin * (1 - (f % 30) / 30)} />
          <circle cx={BERLIN_XY[0]} cy={BERLIN_XY[1]} r={9 / k} fill={TEAL} opacity={pin} />
        </g>
      </svg>
      {pin > 0 ? (
        <div style={{ position: "absolute", left: W / 2 + 26, top: H / 2 - 64, opacity: pin, fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, color: "#FFFFFF", textShadow: "0 4px 18px rgba(0,0,0,0.8)" }}>
          Berlin
          <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 24, letterSpacing: 3, color: TEAL }}>GERMANY · 2020</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
const Berlin: React.FC = () => {
  const f = useCurrentFrame();
  const x = -40 + f * 0.04;
  const s = path(f, [
    [150, shot(x - 12, 2.4, 65.5, x - 2, 1.6, 60, 52)],
    [495, shot(x - 7, 6.5, 66, x, 0.4, 60, 50)],
  ]);
  const cam = makeCamera(s);
  const red = interpolate(f, [300, 400], [0, 1], CL);
  const stripColour = (col: THREE.BufferAttribute) => {
    for (let i = 0; i <= 200; i++) {
      const sx = -60 + (i / 200) * 100;
      const near = Math.max(0, 1 - Math.abs(sx - x) / (8 + 40 * red));
      const c = speedColour(near * red);
      col.setXYZ(i * 2, c.r, c.g, c.b);
      col.setXYZ(i * 2 + 1, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  };
  useLayoutEffect(() => {
    stripColour(STREET_STRIP_L.getAttribute("color") as THREE.BufferAttribute);
    stripColour(STREET_STRIP_R.getAttribute("color") as THREE.BufferAttribute);
  });
  const walker: Person = { p: new V(x - 1.4, 0, 60), yaw: Math.PI / 2, phase: f * 0.16, walk: 1, shirt: "#4B5563", legs: "#1F2937", skin: "#E0AC88", scale: 0.55 };
  return (
    <Fade len={S.berlin[1] - S.berlin[0]}>
      <Stage s={s}>
        <mesh geometry={STREET_GEO}>
          <meshStandardMaterial color="#1E2433" roughness={0.9} />
        </mesh>
        <mesh geometry={STREET_STRIP_L}>
          <meshBasicMaterial vertexColors />
        </mesh>
        <mesh geometry={STREET_STRIP_R}>
          <meshBasicMaterial vertexColors />
        </mesh>
        <BerlinStreet />
        <Crowd people={[walker]} />
        <CarFleet cars={PARKED} len={1.75} />
        <group position={[x, 0, 60]} scale={0.55}>
          <mesh position={[0, 0.32, 0]}>
            <boxGeometry args={[1.05, 0.22, 0.62]} />
            <meshStandardMaterial color="#C1121F" roughness={0.45} />
          </mesh>
          {[-0.4, 0.4].flatMap((wx) =>
            [-0.32, 0.32].map((wz) => (
              <mesh key={`${wx}${wz}`} position={[wx, 0.12, wz]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.12, 0.12, 0.05, 14]} />
                <meshStandardMaterial color="#111" />
              </mesh>
            )),
          )}
          <mesh position={[-0.85, 0.42, 0]} rotation={[0, 0, -0.6]}>
            <cylinderGeometry args={[0.015, 0.015, 0.75, 6]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          <Instanced mats={PHONES99} geo={<boxGeometry args={[0.07, 0.02, 0.14]} />} mat={<meshBasicMaterial color={BLUE} />} />
        </group>
      </Stage>
      {f < 176 ? <BerlinMap f={f} /> : null}
      <Chapter n="03" title="FOOLING IT" />
      <div style={{ position: "absolute", top: 240, left: 56, display: "flex", gap: 14 }}>
        <Chip at={176} color={BLUE}>BERLIN · 2020</Chip>
      </div>
      <Callout s={toScreen(cam, new V(x, 0.35, 60))} dx={120} dy={-180} text="99 phones" color={BLUE} o={interpolate(f, [190, 205], [0, 1], CL)} />
      <Speed mph={3} note="" usual={30} />
    </Fade>
  );
};

// ---------- 04 what's normal ----------
const usual = (u: number, clock: number) => (u > 0.58 && u < 0.76 ? interpolate(clock, [20, 40, 55], [0, 0.75, 0.2], CL) : 0);
const Predict: React.FC = () => {
  const f = useCurrentFrame();
  const clock = interpolate(f, [150, 480], [10, 40], CL);
  const fr = 300 + Math.floor(f * 0.3);
  const s = path(f, [
    [0, shot(-80, 60, 70, -20, 0, 10, 46)],
    [330, shot(20, 70, 40, 50, 0, -26, 46)],
    [728, shot(30, 64, 30, 55, 0, -30, 46)],
  ]);
  const cam = makeCamera(s);
  return (
    <Fade len={S.predict[1] - S.predict[0]}>
      <Stage s={s}>
        <Traffic f={fr} crashF={99999} route={interpolate(f, [60, 90], [0, 1], CL)} routeFn={(u) => usual(u, clock)} />
      </Stage>
      <Chapter n="04" title="WHAT'S NORMAL" />
      <div style={{ position: "absolute", top: 240, left: 56, display: "flex", gap: 14 }}>
        <Chip at={150} color={TEAL}>now 07:10</Chip>
        {f >= 150 ? <Chip at={150} color={AMBER}>{`Adam gets there 07:${String(Math.round(clock)).padStart(2, "0")}`}</Chip> : null}
      </div>
      <Callout s={toScreen(cam, lanePos(0.66, 1, 3).add(new V(0, 1, 0)))} dx={60} dy={-220} text={`usual at 07:40: ${clock > 30 ? 31 : 58} mph`} color={AMBER} o={interpolate(f, [260, 275], [0, 1], CL)} />
      <Speed mph={62} note="" usual={62} />
    </Fade>
  );
};

// ---------- 05 the route: a graph ----------
const NODE_U = [0.12, 0.3, 0.47, 0.6, 0.72, 0.87];
const ALT_S = [0, 0.22, 0.45, 0.68, 0.86, 1];
const MAIN_MIN = [5, 4, 9, 12, 7];
const ALT_MIN = [3, 4, 4, 3, 2];
const Graph: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(-20, 90, 40, 10, 0, -6, 46)],
    [100, shot(12, 150, 6, 12, 0, -5, 46)],
    [728, shot(14, 148, 6, 14, 0, -5, 46)],
  ]);
  const cam = makeCamera(s);
  const nodesMain = NODE_U.map((u) => lanePos(u, 1, 3).add(new V(0, 0.4, 0)));
  const nodesAlt = ALT_S.map((t) => ALT.getPointAt(t).add(new V(0, 0.4, 0)));
  const jam = interpolate(f, [420, 460], [0, 1], CL);
  const pick = interpolate(f, [560, 620], [0, 1], CL);
  return (
    <Fade len={S.graph[1] - S.graph[0]}>
      <Stage s={s} fog={[200, 400]}>
        <Strip dir={1} fn={(u) => (u > 0.55 && u < 0.75 ? jam : 0)} />
        <Strip dir={-1} fn={() => 0} />
        <Tube curve={ALT} progress={interpolate(f, [120, 200], [0, 1], CL)} color={pick > 0 ? TEAL : "#64748B"} r={0.5} />
        {[...nodesMain, ...nodesAlt].map((q, i) => (
          <mesh key={i} position={q} scale={interpolate(f, [60 + i * 3, 72 + i * 3], [0, 1], CL)}>
            <sphereGeometry args={[1.1, 16, 12]} />
            <meshBasicMaterial color={i === 0 || i === 6 ? BLUE : i === 5 || i === 11 ? GREEN : "#FFFFFF"} />
          </mesh>
        ))}
      </Stage>
      <Chapter n="05" title="THE ROUTE" />
      <div style={{ position: "absolute", top: 160, right: 56, fontFamily: MONO, fontSize: 20, color: "#6B7A99" }}>illustrative</div>
      {nodesMain.slice(0, -1).map((q, i) => (
        <Callout key={`m${i}`} s={toScreen(cam, q.clone().lerp(nodesMain[i + 1], 0.5))} dx={30} dy={-40} text={`${jam > 0.5 && i >= 2 ? MAIN_MIN[i] + 8 : MAIN_MIN[i]} min`} color={jam > 0.5 && i >= 2 ? RED : "#94A3B8"} o={interpolate(f, [200 + i * 8, 215 + i * 8], [0, 1], CL)} />
      ))}
      {nodesAlt.slice(0, -1).map((q, i) => (
        <Callout key={`a${i}`} s={toScreen(cam, q.clone().lerp(nodesAlt[i + 1], 0.5))} dx={-30} dy={40} text={`${ALT_MIN[i]} min`} color={pick > 0 ? TEAL : "#94A3B8"} o={interpolate(f, [260 + i * 8, 275 + i * 8], [0, 1], CL)} />
      ))}
      <Callout s={toScreen(cam, nodesMain[0])} dx={-80} dy={-90} text="junction = dot" color="#FFFFFF" o={interpolate(f, [80, 95], [0, 1], CL) * interpolate(f, [330, 345], [1, 0], CL)} />
      <Callout s={toScreen(cam, nodesMain[0].clone().lerp(nodesMain[1], 0.5))} dx={80} dy={90} text="road = line" color="#FFFFFF" o={interpolate(f, [120, 135], [0, 1], CL) * interpolate(f, [330, 345], [1, 0], CL)} />
      {f >= 470 ? (
        <div style={{ position: "absolute", top: 260, left: 56, padding: "14px 20px", borderRadius: 14, background: "rgba(10,14,24,0.92)", border: "2px solid #263049", fontFamily: MONO, ...slam(f, 470, 1.3) }}>
          <div style={{ fontSize: 20, color: "#94A3B8" }}>shortest</div>
          <div style={{ fontSize: 34, color: RED, fontWeight: 700 }}>9.8 mi · 46 min</div>
          {pick > 0 ? (
            <>
              <div style={{ fontSize: 20, color: "#94A3B8", marginTop: 8 }}>fastest</div>
              <div style={{ fontSize: 34, color: TEAL, fontWeight: 700 }}>12.1 mi · 31 min</div>
            </>
          ) : null}
        </div>
      ) : null}
      <div style={{ position: "absolute", left: 50, top: 1150, display: "flex", alignItems: "center", gap: 12, padding: "10px 18px 10px 10px", borderRadius: 12, background: "rgba(10,14,24,0.92)", border: "2px solid #263049" }}>
        <div style={{ width: 6, height: 50, borderRadius: 3, background: pick > 0 ? TEAL : "#94A3B8" }} />
        <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 52, color: "#FFFFFF" }}>{pick > 0 ? 31 : jam > 0.5 ? 46 : 31}</span>
        <span style={{ fontFamily: MONO, fontSize: 22, color: "#9FB0D0" }}>min travel time</span>
      </div>
    </Fade>
  );
};

// ---------- 06 the crash ----------
const CF = 95; // the moment of impact, in scene frames
const CRASH_AT = CRASH_U + 0.012;
// two cars: one drifts out of its lane into the other, both spin and stop
const crashCars = (f: number) => {
  const t = tanAt(CRASH_AT);
  const l = leftOf(t);
  const k = f - CF;
  const pre = Math.min(0, k);
  const hit = interpolate(k, [0, 14], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const drift = interpolate(k, [-25, 0], [0, 1], CL);
  const A = lanePos(CRASH_AT + 0.0016 * pre, 1, 2).add(l.clone().multiplyScalar(-0.9 * drift - 0.5 * hit)).add(t.clone().multiplyScalar(1.4 * hit));
  const B = lanePos(CRASH_AT + 0.006 + 0.0012 * pre, 1, 1).add(t.clone().multiplyScalar(2.6 * hit)).add(l.clone().multiplyScalar(-0.4 * hit));
  return {
    impact: lanePos(CRASH_AT + 0.004, 1, 1).add(l.clone().multiplyScalar(0.3)),
    cars: [
      { p: A, yaw: yaw(t) + 0.12 * drift + 0.8 * hit, color: "#DDE2EA", brake: true },
      { p: B, yaw: yaw(t) - 0.55 * hit, color: "#8D97A8", brake: true },
    ] as CarState[],
  };
};
const DEBRIS = Array.from({ length: 16 }, (_, i) => ({ v: new V((random(`dx${i}`) - 0.5) * 7, 2 + random(`dy${i}`) * 3, (random(`dz${i}`) - 0.5) * 7), s: 0.08 + random(`ds${i}`) * 0.1 }));
const CrashFx: React.FC<{ f: number }> = ({ f }) => {
  const { impact, cars } = crashCars(f);
  const k = f - CF;
  const blink = Math.floor(f / 8) % 2 === 0;
  const t = tanAt(CRASH_AT);
  const l = leftOf(t);
  const amb = interpolate(k, [40, 140], [0, 1], { ...CL, easing: ease });
  const ambP = at(CRASH_U - 0.12 + 0.13 * amb).add(l.clone().multiplyScalar(ROAD_W / 2 + 0.8));
  const siren = Math.floor(f / 5) % 2 === 0;
  return (
    <>
      <CarFleet cars={[...cars, ...(k > 40 ? [{ p: ambP, yaw: yaw(t), color: "#F5F7FA", brake: true }] : [])]} len={1.75} />
      {k > 40 ? (
        <>
          <mesh position={ambP.clone().add(new V(0, 0.95, 0)).add(l.clone().multiplyScalar(0.2))}>
            <boxGeometry args={[0.22, 0.12, 0.22]} />
            <meshBasicMaterial color={siren ? "#3B82F6" : "#1E293B"} />
          </mesh>
          <mesh position={ambP.clone().add(new V(0, 0.95, 0)).add(l.clone().multiplyScalar(-0.2))}>
            <boxGeometry args={[0.22, 0.12, 0.22]} />
            <meshBasicMaterial color={siren ? "#1E293B" : RED} />
          </mesh>
        </>
      ) : null}
      {k >= 0 ? (
        <>
          {/* hazard lights */}
          {cars.flatMap((c, i) =>
            [-1, 1].map((d) => (
              <mesh key={`${i}${d}`} position={c.p.clone().add(new V(Math.sin(c.yaw + d * 0.5) * 0.9, 0.5, Math.cos(c.yaw + d * 0.5) * 0.9))}>
                <sphereGeometry args={[0.09, 8, 6]} />
                <meshBasicMaterial color={blink ? AMBER : "#3A2A10"} />
              </mesh>
            )),
          )}
          {/* debris */}
          {DEBRIS.map((d, i) => {
            const tau = Math.min(k, 20) / 30;
            const p = impact.clone().add(new V(d.v.x * tau, Math.max(0.04, 0.5 + d.v.y * tau - 4.9 * tau * tau), d.v.z * tau));
            return (
              <mesh key={i} position={p} rotation={[i, i * 2, 0]}>
                <boxGeometry args={[d.s, d.s * 0.4, d.s * 1.4]} />
                <meshStandardMaterial color={i % 3 ? "#4B5563" : "#9CA3AF"} />
              </mesh>
            );
          })}
          {/* smoke */}
          {Array.from({ length: 12 }, (_, i) => {
            const age = (k - i * 5 + 600) % 60;
            if (k - i * 5 < 0) return null;
            return (
              <mesh key={`s${i}`} position={impact.clone().add(new V((random(`sx${i}`) - 0.5) * 1.2 + age * 0.01, 0.6 + age * 0.05, (random(`sz${i}`) - 0.5) * 1.2))}>
                <sphereGeometry args={[0.3 + age * 0.012, 12, 10]} />
                <meshBasicMaterial color="#7A8396" transparent opacity={0.36 * (1 - age / 60)} depthWrite={false} />
              </mesh>
            );
          })}
          {/* warning triangle behind */}
          {k > 30 ? (
            <mesh position={lanePos(CRASH_AT - 0.025, 1, 2).add(new V(0, 0.35, 0))} rotation={[0, yaw(t) + Math.PI / 2, 0]}>
              <cylinderGeometry args={[0.4, 0.4, 0.05, 3]} />
              <meshBasicMaterial color={RED} />
            </mesh>
          ) : null}
        </>
      ) : null}
    </>
  );
};
const Crash: React.FC = () => {
  const f = useCurrentFrame();
  const P1 = 0;
  const P2 = 230;
  const late = f >= P2;
  const fr = late ? f - 113 : 500 + f;
  const crashF = late ? 0 : 500 + CF;
  const exitAfter = late ? 200 : 1e9;
  const sim = useMemo(() => simulate(fr, crashF, exitAfter), [fr, crashF, exitAfter]);
  const side = leftOf(sim.adamTan);
  const t = tanAt(CRASH_AT);
  const l = leftOf(t);
  const chase: Shot = { pos: sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(-15)).add(side.clone().multiplyScalar(-6)).add(new V(0, 13, 0)), target: sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(14)), fov: 46 };
  const crashCam: Shot = {
    pos: at(CRASH_AT).add(t.clone().multiplyScalar(-12 + interpolate(f, [P1, P2], [0, 3.5], CL))).add(l.clone().multiplyScalar(-6.5)).add(new V(0, 4.6 - interpolate(f, [P1, P2], [0, 1], CL), 0)),
    target: at(CRASH_AT + 0.006).add(l.clone().multiplyScalar(1.2)).add(new V(0, 0.6, 0)),
    fov: 42,
  };
  const wide: Shot = { pos: sim.adamPos.clone().add(sim.adamTan.clone().multiplyScalar(-30)).add(side.clone().multiplyScalar(-26)).add(new V(0, 70, 0)), target: sim.adamPos.clone().lerp(at(0.6), 0.55), fov: 46 };
  const s = f < P1 ? chase : f < P2 ? crashCam : mixShot(chase, wide, ease(interpolate(f, [P2, P2 + 40], [0.4, 1], CL)));
  const k = f - CF;
  const sh = k >= 0 && k < 14 ? (14 - k) * 1.2 : 0;
  const cam = makeCamera(s);
  const eta = 30 + interpolate(f, [CF + 20, CF + 70], [0, 22], CL) - interpolate(f, [380, 430], [0, 13], { ...CL, easing: ease });
  const colour = f >= 380 ? TEAL : f >= CF + 20 ? RED : "#FFFFFF";
  const hide = (c: Car) => f >= P1 && c.dir === 1 && c.k <= 2 && c.u > CRASH_U + 0.004 && c.u < CRASH_AT + 0.03;
  const queued = lanePos(CRASH_U - 0.03, 1, 2).add(new V(0, 1.5, 0));
  return (
    <Fade len={S.crash[1] - S.crash[0]}>
      <AbsoluteFill style={{ transform: `translate(${Math.sin(f * 2.1) * sh}px, ${Math.cos(f * 1.7) * sh}px)` }}>
        <Stage s={s}>
          <Traffic f={fr} crashF={crashF} exitAfter={exitAfter} skip={hide} hideAdam={!late} route={f >= P2 ? interpolate(f, [P2, P2 + 20], [0, 0.9], CL) * interpolate(f, [360, 390], [1, 0], CL) : 0} newRoute={interpolate(f, [260, 320], [0, 1], { ...CL, easing: ease })} />
          {f >= P1 ? <CrashFx f={f} /> : null}
        </Stage>
      </AbsoluteFill>
      {k >= 0 && k < 6 ? <AbsoluteFill style={{ backgroundColor: "#FFFFFF", opacity: 0.45 * (1 - k / 6) }} /> : null}
      <Chapter n="06" title="THE CRASH" />
      <Eta mins={eta} colour={colour} note={eta > 30.5 ? `+${Math.round(eta - 30)} min` : undefined} />
      {f < P1 || f >= P2 ? <Callout s={toScreen(cam, sim.adamPos.clone().add(new V(0, 1.6, 0)))} dx={90} dy={-300} text="Adam" color={TEAL} /> : null}
      {f >= CF + 6 && f < P2 ? <Callout s={toScreen(cam, crashCars(f).impact.clone().add(new V(0, 1.2, 0)))} dx={-80} dy={-260} text="crash · North Circular" color={RED} o={interpolate(f, [CF + 6, CF + 16], [0, 1], CL)} /> : null}
      {f >= CF + 60 && f < P2 ? <Callout s={toScreen(cam, queued)} dx={110} dy={150} text="phones behind it: stopped" color={RED} o={interpolate(f, [CF + 60, CF + 72], [0, 1], CL)} /> : null}
      {f >= 300 ? <Callout s={toScreen(cam, ALT.getPointAt(0.35).add(new V(0, 1, 0)))} dx={100} dy={110} text="new route · M25" color={TEAL} o={interpolate(f, [300, 315], [0, 1], CL)} /> : null}
      <BigSpeed mph={2} usual={62} at={CF + 40} until={P2} />
      <Speed mph={f >= CF + 20 && f < 380 ? 4 : 58} note="" usual={62} />
    </Fade>
  );
};

// ---------- end: time to spare, and the wagon ----------
const End: React.FC = () => {
  const f = useCurrentFrame();
  const fr = 1100 + f;
  const s = path(f, [
    [0, shot(at(0.46).x, 30, at(0.46).z, at(0.62).x, 0, at(0.62).z, 46)],
    [240, shot(at(0.5).x, 15, at(0.5).z, at(0.64).x, 0, at(0.64).z, 46)],
    [428, shot(at(0.51).x, 13, at(0.51).z, at(0.645).x, 0, at(0.645).z, 46)],
  ]);
  return (
    <Fade len={S.end[1] - S.end[0]}>
      <Stage s={s}>
        <Traffic f={fr} crashF={600} hideAdam />
      </Stage>
      <Eta mins={39} colour={GREEN} note="✓ ARRIVED" label="HEATHROW · FLIGHT AT 10:00" o={interpolate(f, [0, 12, 200, 220], [0, 1, 1, 0], CL)} />
      {f >= 230 ? (
        <div style={{ position: "absolute", top: 330, left: 56, right: 56, ...slam(f, 230, 1.4) }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 72, color: "#FFFFFF", lineHeight: 1.08, textShadow: "0 6px 30px rgba(0,0,0,0.8)" }}>
            TO GOOGLE, A JAM IS
            <br />
            JUST <span style={{ color: RED }}>SLOW PHONES.</span>
          </div>
        </div>
      ) : null}
      <Speed mph={6} note="" usual={62} />
    </Fade>
  );
};

const Outro: React.FC = () => (
  <Fade len={S.outro[1] - S.outro[0]}>
    <CaseClosed accent={TEAL} next={<>The <span style={{ color: TEAL }}>Tube</span></>} disclaimer="Not affiliated with or endorsed by Google." />
  </Fade>
);

const SCENES: [keyof typeof S, React.FC][] = [
  ["hook", Hook],
  ["ask", Ask],
  ["phone", Phone],
  ["crowd", Crowdsource],
  ["berlin", Berlin],
  ["predict", Predict],
  ["graph", Graph],
  ["crash", Crash],
  ["end", End],
  ["outro", Outro],
];

export const MapsEpisode3D: React.FC<{ handle?: string; clean?: boolean }> = ({ handle = BRAND.handle, clean = false }) => (
  <PaletteContext.Provider value={p}>
   <Clean.Provider value={clean}>
    <AbsoluteFill style={{ backgroundColor: BG }}>
      {SCENES.map(([name, Scene]) => (
        <Sequence key={name} name={name} from={S[name][0]} durationInFrames={S[name][1] - S[name][0]} premountFor={20}>
          <Scene />
        </Sequence>
      ))}
      <Sequence name="follow" from={S.follow[0]} durationInFrames={S.follow[1] - S.follow[0]}>
        <FollowCard handle={handle} />
      </Sequence>
      <Captions />
      {clean ? null : <Hud caseNo="003" topic="GOOGLE MAPS" accent={TEAL} />}
      <Audio name="Voice-over" src={staticFile("audio/maps_vo.wav")} />
      <Audio name="Music bed" src={staticFile("audio/music.wav")} volume={(fr) => interpolate(fr, [0, 6, MAPS_FRAMES - 45, MAPS_FRAMES], [0, 0.11, 0.11, 0], CL)} />
    </AbsoluteFill>
   </Clean.Provider>
  </PaletteContext.Provider>
);
