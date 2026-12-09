import React, { useLayoutEffect, useMemo, useRef } from "react";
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
import { Bldg, Buildings, CarFleet, CarState, Crowd, MapGround, Person, Sky, SkyLook, StreetLights, Sun } from "../city3d/kit";
import { LONDON_K, LONDON_MAP_COLOURS, londonCity, mapTexture } from "../city3d/city";

// CASE FILE #003 · How Google Maps got Adam to Heathrow by 10. Realistic London morning, 3D.
// Timed to a natural read of the script; re-timed to the voiceover once it's recorded.

const p = PALETTES.floodlightBlue;
const ACC = "#3B82F6";
const W = 1080;
const H = 1920;
const RED = "#FF4D4D";
const AMBER = "#FF8A3D";
const GREEN = "#34D399";
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const V = THREE.Vector3;
const K = LONDON_K;

const S = {
  home: [0, 458],
  ask: [450, 578],
  phone: [570, 968],
  crowd: [960, 1658],
  berlin: [1650, 2138],
  predict: [2130, 2858],
  graph: [2850, 3578],
  crash: [3570, 4088],
  heathrow: [4080, 4508],
  outro: [4500, 4628],
  follow: [4618, 4723],
} as const;
export const MAPS_FRAMES = S.follow[1];

const MORNING: SkyLook = { top: "#5F8FD0", mid: "#F2CFA8", bottom: "#4A4C55", sun: [-0.6, 0.16, 0.7], sunColor: "#FFD9AE" };
const LOOK = { wall: "#8E847C", glass: "#2B3646", lit: ["#F2D6AE", "#DCE7F5"], litShare: 0.08 };
const CAR_COLS = ["#D4D7DD", "#1F2937", "#6B7280", "#9CA3AF", "#7F1D1D", "#1E3A8A", "#F3F4F6", "#374151"];

// ---------- camera ----------
type Shot = { pos: THREE.Vector3; target: THREE.Vector3; fov: number };
const shot = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov = 50): Shot => ({ pos: new V(px, py, pz), target: new V(tx, ty, tz), fov });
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
  const c = new THREE.PerspectiveCamera(s.fov, W / H, 0.3, 40000);
  c.position.copy(s.pos);
  c.lookAt(s.target);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
};
type Pt = { x: number; y: number; ok: boolean };
const toScreen = (cam: THREE.PerspectiveCamera, v: THREE.Vector3): Pt => {
  const q = v.clone().project(cam);
  return { x: ((q.x + 1) / 2) * W, y: ((1 - q.y) / 2) * H, ok: q.z < 1 && Math.abs(q.x) < 1.1 && Math.abs(q.y) < 1.1 };
};
const Rig: React.FC<{ s: Shot; exposure?: number }> = ({ s, exposure = 1.2 }) => {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  const gl = useThree((st) => st.gl);
  useLayoutEffect(() => {
    gl.toneMappingExposure = exposure;
    camera.fov = s.fov;
    camera.near = 0.3;
    camera.far = 40000;
    camera.position.copy(s.pos);
    camera.lookAt(s.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }, [camera, gl, s, exposure]);
  return null;
};

// ---------- the motorway (from the test, built in 3 m units and scaled up) ----------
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
const simulate = (frame: number, crashF: number) => {
  const cars: Car[] = [];
  let id = 0;
  LANES.forEach(([dir, k, base], li) => {
    for (let j = 0; j < 15; j++) {
      const u = (j + 0.15 + random(`u${li}-${j}`) * 0.6) / 15;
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
    if (exitF < 0 && adam.u >= U_EXIT && f > crashF + 70) exitF = f;
  }
  const adam = cars.find((c) => c.adam)!;
  const onAlt = exitF >= 0;
  const sAlt = onAlt ? Math.min(1, ((frame - exitF) * adam.base * MAIN_LEN) / ALT_LEN) : 0;
  const adamPos = onAlt ? ALT.getPointAt(sAlt) : lanePos(adam.u, 1, 3);
  const adamTan = onAlt ? ALT.getTangentAt(sAlt) : tanAt(adam.u);
  return { cars: cars.filter((c) => !c.adam), adamPos, adamTan, adamU: adam.u, onAlt };
};
const ribbon = (curve: THREE.Curve<THREE.Vector3>, from: number, to: number, width: number, y: number, n = 300, offset = 0) => {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = from + ((to - from) * i) / n;
    const c = curve.getPointAt(u).add(leftOf(curve.getTangentAt(u)).multiplyScalar(offset));
    const l = leftOf(curve.getTangentAt(u));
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
const ROAD = ribbon(MAIN, 0, 1, ROAD_W, 0.05);
const SLIP = ribbon(ALT, 0, 1, 3.4, 0.045, 200);
const C_BLUE = new THREE.Color(ACC);
const C_AMBER = new THREE.Color(AMBER);
const C_RED = new THREE.Color(RED);
const speedColour = (c: number) => (c < 0.5 ? C_BLUE.clone().lerp(C_AMBER, c * 2) : C_AMBER.clone().lerp(C_RED, (c - 0.5) * 2));
const Strip: React.FC<{ fn: (u: number) => number; dir: 1 | -1; width?: number; offset?: number; opacity?: number; from?: number; to?: number }> = ({ fn, dir, width = 0.8, offset, opacity = 1, from = 0, to = 1 }) => {
  const geo = useMemo(() => ribbon(MAIN, from, to, width, 0.09, 300, offset ?? dir * (ROAD_W / 2 + 0.7)), [dir, width, offset, from, to]);
  useLayoutEffect(() => {
    const col = geo.getAttribute("color") as THREE.BufferAttribute;
    for (let i = 0; i <= 300; i++) {
      const c = speedColour(fn(from + ((to - from) * i) / 300));
      col.setXYZ(i * 2, c.r, c.g, c.b);
      col.setXYZ(i * 2 + 1, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  });
  return opacity > 0.01 ? (
    <mesh geometry={geo}>
      <meshBasicMaterial vertexColors transparent opacity={opacity} toneMapped={false} depthWrite={false} />
    </mesh>
  ) : null;
};
const NewRoute: React.FC<{ progress: number }> = ({ progress }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(ALT, 200, 0.32, 8, false), []);
  useLayoutEffect(() => geo.setDrawRange(0, Math.floor((9600 * progress) / 48) * 48), [geo, progress]);
  return progress > 0 ? (
    <mesh geometry={geo} position={[0, 0.25, 0]}>
      <meshBasicMaterial color="#7DB3FF" toneMapped={false} />
    </mesh>
  ) : null;
};
const yaw = (t: THREE.Vector3) => Math.atan2(t.x, t.z);

// London: blocks kept clear of the motorway and the slip road
const CORRIDOR = (() => {
  const pts: [THREE.Vector3, number][] = [];
  for (let i = 0; i <= 300; i++) pts.push([MAIN.getPointAt(i / 300).multiplyScalar(K), 26]);
  for (let i = 0; i <= 120; i++) pts.push([ALT.getPointAt(i / 120).multiplyScalar(K), 16]);
  return (x: number, z: number) => pts.some(([q, d]) => Math.hypot(q.x - x, q.z - z) < d + 12);
})();
const LONDON = londonCity(CORRIDOR);

const World: React.FC<{ s: Shot; children?: React.ReactNode; sunArea?: number; city?: boolean; extra?: Bldg[] }> = ({ s, children, sunArea = 900, city = true, extra }) => {
  const tex = mapTexture(LONDON, LONDON_MAP_COLOURS);
  return (
    <ThreeCanvas width={W} height={H} shadows>
      <Rig s={s} />
      <Sky look={MORNING} />
      <fog attach="fog" args={["#C6CCD6", 600, 3400]} />
      <ambientLight intensity={0.5} />
      <hemisphereLight args={["#DCE8FF", "#4A4640", 0.9]} />
      <Sun dir={[-0.6, 0.45, 0.6]} color="#FFE1BE" intensity={2.4} area={sunArea} center={[s.target.x, 0, s.target.z]} />
      {city ? (
        <>
          <MapGround texture={tex} size={2200} />
          <Buildings items={LONDON.buildings} tile={24} look={LOOK} seed="ldn" roof="#4A4D55" glow={0.5} />
          <StreetLights items={LONDON.lamps} h={8} />
        </>
      ) : null}
      {extra ? <Buildings items={extra} tile={18} look={LOOK} seed="ldn2" roof="#5A3E36" glow={0.4} /> : null}
      {children}
    </ThreeCanvas>
  );
};

const Motorway: React.FC<{ f: number; crashF: number; route?: number; newRoute?: number; strip?: number; phones?: boolean; hideAdam?: boolean; predict?: (u: number) => number }> = ({ f, crashF, route = 0, newRoute = 0, strip = 1, phones = true, hideAdam, predict }) => {
  const sim = useMemo(() => simulate(f, crashF), [f, crashF]);
  const cars: CarState[] = sim.cars
    .filter((c) => c.u > 0.004 && c.u < 0.996)
    .map((c) => ({ p: lanePos(c.u, c.dir, c.k), yaw: yaw(tanAt(c.u).multiplyScalar(c.dir)), color: CAR_COLS[c.id % CAR_COLS.length], brake: c.ratio < 0.6 }));
  if (!hideAdam) cars.push({ p: sim.adamPos, yaw: yaw(sim.adamTan), color: ACC });
  return (
    <group scale={K}>
      <mesh geometry={ROAD} receiveShadow>
        <meshStandardMaterial color="#2C313D" roughness={0.85} />
      </mesh>
      <mesh geometry={SLIP} receiveShadow>
        <meshStandardMaterial color="#2C313D" roughness={0.85} />
      </mesh>
      <Strip dir={1} fn={(u) => jamAt(u, f, crashF)} opacity={strip} />
      <Strip dir={-1} fn={() => 0} opacity={strip} />
      {route > 0 ? <Strip dir={1} offset={laneOff(3)} width={0.5} from={ADAM_U0} to={0.97} fn={predict ?? ((u) => jamAt(u, f, crashF))} opacity={route} /> : null}
      <NewRoute progress={newRoute} />
      <CarFleet cars={cars} len={1.6} max={120} />
      {phones
        ? sim.cars
            .filter((c) => c.u > 0.004 && c.u < 0.996)
            .map((c) => {
              const q = lanePos(c.u, c.dir, c.k).add(new V(0, 1.4, 0));
              const slow = 1 - THREE.MathUtils.clamp(c.ratio, 0, 1);
              return (
                <mesh key={c.id} position={q}>
                  <sphereGeometry args={[0.18, 10, 8]} />
                  <meshBasicMaterial color={speedColour(slow)} toneMapped={false} />
                </mesh>
              );
            })
        : null}
      {!hideAdam ? (
        <mesh position={sim.adamPos.clone().add(new V(0, 1.5, 0))}>
          <sphereGeometry args={[0.32, 14, 10]} />
          <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
        </mesh>
      ) : null}
    </group>
  );
};

// ---------- 2D overlays ----------
const Tag: React.FC<{ s: Pt; children: React.ReactNode; color?: string; o?: number; size?: number; solid?: boolean }> = ({ s, children, color = ACC, o = 1, size = 28, solid }) =>
  s.ok && o > 0.01 ? (
    <div style={{ position: "absolute", left: s.x, top: s.y, translate: "-50% -100%", opacity: o, fontFamily: MONO, fontWeight: 700, fontSize: size, letterSpacing: 2, color: "#FFFFFF", padding: "6px 14px", borderRadius: 10, background: solid ? color : "rgba(10,14,26,0.85)", border: `3px solid ${color}`, whiteSpace: "nowrap", boxShadow: "0 6px 24px rgba(0,0,0,0.45)" }}>
      {children}
    </div>
  ) : null;
const Title: React.FC<{ at: number; children: React.ReactNode; top?: number; size?: number; color?: string; sub?: React.ReactNode }> = ({ at, children, top = 300, size = 110, color = "#FFFFFF", sub }) => {
  const f = useCurrentFrame();
  return f >= at ? (
    <div style={{ position: "absolute", top, left: 40, right: 40, textAlign: "center", ...slam(f, at) }}>
      <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: size, lineHeight: 1, color, textShadow: "0 6px 40px rgba(0,0,0,0.65)" }}>{children}</div>
      {sub ? <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 3, color: "#F2F5FB", marginTop: 18, textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}>{sub}</div> : null}
    </div>
  ) : null;
};
const Shade: React.FC = () => <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(8,12,22,0.6) 0%, rgba(8,12,22,0) 30%, rgba(8,12,22,0) 72%, rgba(8,12,22,0.45) 100%)" }} />;
const Fade: React.FC<{ len: number; children: React.ReactNode; first?: boolean }> = ({ len, children, first }) => {
  const f = useCurrentFrame();
  const o = Math.min(first ? 1 : interpolate(f, [0, 8], [0, 1], CL), interpolate(f, [len - 8, len], [1, 0], CL));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

// the arrival card that follows Adam all the way to Heathrow
const Eta: React.FC<{ mins: number; colour?: string; note?: string; o?: number; label?: string }> = ({ mins, colour = "#FFFFFF", note, o = 1, label = "ARRIVING AT HEATHROW" }) => (
  <div style={{ position: "absolute", top: 200, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o }}>
    <div style={{ padding: "16px 32px", borderRadius: 24, background: "rgba(10,14,26,0.88)", border: `3px solid ${colour === "#FFFFFF" ? "#2A3552" : colour}`, textAlign: "center", boxShadow: "0 10px 40px rgba(0,0,0,0.4)" }}>
      <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 4, color: "#9FB0D0" }}>{label}</div>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 18, marginTop: 4 }}>
        <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 88, color: colour }}>08:{String(Math.round(mins)).padStart(2, "0")}</span>
        {note ? <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, color: colour }}>{note}</span> : null}
      </div>
    </div>
  </div>
);

// ---------- 1 · 7am: Adam, a flight to Turkey, Heathrow by 10 ----------
const HOUSES: Bldg[] = Array.from({ length: 14 }, (_, i) => ({ x: -42 + i * 6.2, z: -9, w: 6, d: 9, h: 9 + (i % 3) * 0.6, tint: 0.9 + (i % 4) * 0.06 })).concat(
  Array.from({ length: 14 }, (_, i) => ({ x: -42 + i * 6.2, z: 23, w: 6, d: 9, h: 9 + (i % 2) * 0.8, tint: 0.92 + (i % 3) * 0.05 })),
);
const parked: CarState[] = [
  { p: new V(-14, 0, 2.6), yaw: Math.PI / 2, color: "#1F2937" },
  { p: new V(9, 0, 2.6), yaw: Math.PI / 2, color: "#9CA3AF" },
  { p: new V(20, 0, 10.6), yaw: -Math.PI / 2, color: "#7F1D1D" },
];
const Home: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(-6, 3.2, 17, 0, 1.4, 1, 50)],
    [458, shot(-2, 3.6, 19, 1, 1.2, 1, 50)],
  ]);
  const walk = interpolate(f, [30, 200], [0, 1], CL);
  const adam: Person = { p: new V(-4 + walk * 4.5, 0, -3.2 + walk * 4.2), yaw: Math.atan2(4.5, 4.2), phase: f * 0.3, walk: walk > 0 && walk < 1 ? 1 : 0, shirt: "#2563EB", legs: "#1F2A44", skin: "#C68E63" };
  const card = interpolate(f, [235, 260], [0, 1], { ...CL, easing: ease });
  return (
    <Fade len={S.home[1] - S.home[0]} first>
      <World s={s} city={false} sunArea={40} extra={HOUSES}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[400, 400]} />
          <meshStandardMaterial color="#6E7076" roughness={0.95} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 7]} receiveShadow>
          <planeGeometry args={[400, 8.5]} />
          <meshStandardMaterial color="#34373F" roughness={0.9} />
        </mesh>
        <CarFleet cars={[...parked, { p: new V(1.5, 0, 2.6), yaw: Math.PI / 2, color: ACC }]} len={4.4} />
        <Crowd people={[adam]} />
        <mesh position={[adam.p.x + 0.45, 0.35, adam.p.z]} castShadow>
          <boxGeometry args={[0.25, 0.6, 0.42]} />
          <meshStandardMaterial color="#B91C1C" roughness={0.5} />
        </mesh>
      </World>
      <Shade />
      <div style={{ position: "absolute", top: 210, left: 0, right: 0, textAlign: "center", ...slam(f, 4, 1.6) }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 130, color: "#FFFFFF", textShadow: "0 8px 40px rgba(0,0,0,0.6)" }}>07:00</div>
      </div>
      <div style={{ position: "absolute", top: 390, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 18 }}>
        {f >= 55 ? <div style={{ ...slam(f, 55, 1.7), fontFamily: MONO, fontWeight: 700, fontSize: 32, color: "#FFFFFF", padding: "10px 20px", borderRadius: 12, background: "rgba(10,14,26,0.85)", border: `3px solid ${ACC}` }}>✈ TURKEY</div> : null}
        {f >= 110 ? <div style={{ ...slam(f, 110, 1.7), fontFamily: MONO, fontWeight: 700, fontSize: 32, color: "#FFFFFF", padding: "10px 20px", borderRadius: 12, background: "rgba(10,14,26,0.85)", border: `3px solid ${RED}` }}>HEATHROW BY 10:00</div> : null}
      </div>
      {card > 0 ? (
        <div style={{ position: "absolute", left: 120, right: 120, bottom: 300, translate: `0px ${(1 - card) * 300}px`, opacity: card, borderRadius: 28, background: "#FFFFFF", padding: "26px 30px", boxShadow: "0 20px 60px rgba(0,0,0,0.45)", fontFamily: DISPLAY }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 22, height: 22, borderRadius: 11, background: RED }} />
            <div style={{ fontSize: 40, fontWeight: 700, color: "#111827" }}>Heathrow Airport</div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontSize: 34, color: "#374151" }}>
            <span>
              <b style={{ color: "#15803D" }}>1 hr 10 min</b> · fastest route
            </span>
            <span>arrive <b>08:10</b></span>
          </div>
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 2 · so how does it know? ----------
const Ask: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(30, 40, 160, 0, 0, 0, 50)],
    [128, shot(500, 1200, 1100, 0, 0, 0, 50)],
  ]);
  return (
    <Fade len={S.ask[1] - S.ask[0]}>
      <World s={s}>
        <Motorway f={200} crashF={9999} phones={false} strip={0} />
      </World>
      <Shade />
      {f >= 10 ? <div style={{ position: "absolute", top: 620, width: "100%", textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 320, color: "#FFFFFF", textShadow: "0 10px 60px rgba(0,0,0,0.6)", ...slam(f, 10, 2.4) }}>?</div> : null}
    </Fade>
  );
};

// ---------- 3 · your phone knows where you are, and how fast you're moving ----------
const Phone: React.FC = () => {
  const f = useCurrentFrame();
  const z = (t: number) => 300 - t * 0.6;
  const car = new V(5, 0, z(f));
  const s = shot(car.x + 4 - f * 0.02, 22 - f * 0.01, car.z + 34, car.x, 1, car.z - 12, 50);
  const cam = makeCamera(s);
  const crumbs = Array.from({ length: 10 }, (_, i) => f - (i + 1) * 12).filter((t) => t > 0);
  const mph = Math.round(0.6 * 30 * 2.237);
  return (
    <Fade len={S.phone[1] - S.phone[0]}>
      <World s={s} sunArea={120}>
        <CarFleet cars={[{ p: car, yaw: Math.PI, color: ACC }, { p: new V(-3.2, 0, 200 + f * 0.7), yaw: 0, color: "#9CA3AF" }]} len={4.4} />
        <mesh position={car.clone().add(new V(0, 4, 0))}>
          <sphereGeometry args={[0.9, 16, 12]} />
          <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
        </mesh>
        {crumbs.map((t, i) => (
          <mesh key={t} position={[5, 0.6, z(t)]}>
            <sphereGeometry args={[0.7, 12, 10]} />
            <meshBasicMaterial color={ACC} transparent opacity={0.8 - i * 0.07} toneMapped={false} />
          </mesh>
        ))}
      </World>
      <Shade />
      <Tag s={toScreen(cam, car.clone().add(new V(0, 7, 0)))} color={ACC} o={interpolate(f, [10, 25], [0, 1], CL)} size={30} solid>
        YOUR PHONE · YOU ARE HERE
      </Tag>
      {f >= 200 ? (
        <div style={{ position: "absolute", bottom: 300, width: "100%", textAlign: "center", ...slam(f, 200, 1.6) }}>
          <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 3, color: "#F2F5FB" }}>POSITION CHANGES → SPEED</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 120, color: "#FFFFFF", textShadow: "0 6px 30px rgba(0,0,0,0.6)" }}>{mph} mph</div>
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 4 · one slow phone means nothing, lots of slow phones mean traffic ----------
const TrafficLight: React.FC<{ at: THREE.Vector3; red: boolean }> = ({ at: a, red }) => (
  <group position={a}>
    <mesh position={[0, 2.2, 0]} castShadow>
      <cylinderGeometry args={[0.07, 0.09, 4.4, 8]} />
      <meshStandardMaterial color="#2A2E36" metalness={0.5} roughness={0.5} />
    </mesh>
    <mesh position={[0, 4.6, 0]} castShadow>
      <boxGeometry args={[0.4, 1.1, 0.35]} />
      <meshStandardMaterial color="#1A1D23" />
    </mesh>
    {[0.32, 0, -0.32].map((y, i) => (
      <mesh key={y} position={[0, 4.6 + y, 0.18]}>
        <sphereGeometry args={[0.12, 12, 10]} />
        <meshBasicMaterial color={i === 0 ? (red ? "#FF3030" : "#3A1010") : i === 2 ? (red ? "#0F2A12" : "#2CFF6A") : "#2A2210"} toneMapped={false} />
      </mesh>
    ))}
  </group>
);
const Crowdsource: React.FC = () => {
  const f = useCurrentFrame();
  const B = 330;
  const partA = f < B;
  const s = partA
    ? path(f, [
        [0, shot(5, 30, 128, 3, 0, 60, 50)],
        [B, shot(4, 26, 118, 3, 0, 60, 50)],
      ])
    : path(f - B, [
        [0, shot(260, 260, 240, 60, 0, -40, 50)],
        [368, shot(180, 200, 150, 70, 0, -60, 50)],
      ]);
  const cam = makeCamera(s);
  const pulled = new V(8.5, 0, 75);
  const lightCar = new V(3.2, 0, 52);
  const blink = Math.sin(f * 0.6) > 0;
  return (
    <Fade len={S.crowd[1] - S.crowd[0]}>
      <World s={s} sunArea={partA ? 80 : 700}>
        {partA ? (
          <>
            <CarFleet cars={[{ p: pulled, yaw: Math.PI, color: "#9CA3AF", brake: blink }, { p: lightCar, yaw: Math.PI, color: "#1F2937", brake: true }, { p: new V(-3.2, 0, 90 - f * 1.3), yaw: 0, color: "#D4D7DD" }]} len={4.4} />
            <TrafficLight at={new V(10.5, 0, 46)} red />
            {[pulled, lightCar].map((q, i) => (
              <mesh key={i} position={q.clone().add(new V(0, 3.6, 0))}>
                <sphereGeometry args={[0.7, 14, 10]} />
                <meshBasicMaterial color={RED} toneMapped={false} />
              </mesh>
            ))}
          </>
        ) : (
          <Motorway f={f - B + 300} crashF={0} />
        )}
      </World>
      <Shade />
      {partA ? (
        <>
          <Tag s={toScreen(cam, pulled.clone().add(new V(0, 5.5, 0)))} color={AMBER} o={interpolate(f, [60, 75], [0, 1], CL)}>
            0 mph · PULLED OVER?
          </Tag>
          <Tag s={toScreen(cam, lightCar.clone().add(new V(0, 5.5, 0)))} color={AMBER} o={interpolate(f, [110, 125], [0, 1], CL)}>
            0 mph · RED LIGHT?
          </Tag>
        </>
      ) : (
        <>
          <Tag s={toScreen(cam, lanePos(0.6, 1, 2).multiplyScalar(K).add(new V(0, 14, 0)))} color={RED} o={interpolate(f - B, [30, 45], [0, 1], CL)} solid>
            LOTS OF PHONES · ALL SLOW
          </Tag>
          <Title at={B + 260} top={300} size={110} sub="EVERY PHONE ADDS TO THE PICTURE">
            CROWDSOURCING
          </Title>
        </>
      )}
    </Fade>
  );
};

// ---------- 5 · Berlin, 2020: 99 phones in a little red wagon ----------
const PHONES99 = Array.from({ length: 99 }, (_, i) => new V(((i % 11) - 5) * 0.085, 0.42 + Math.floor(i / 33) * 0.02, (Math.floor(i / 11) % 3 - 1) * 0.16 + ((Math.floor(i / 11) % 3) * 0.04)));
const Wagon: React.FC<{ at: THREE.Vector3 }> = ({ at: a }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    PHONES99.forEach((q, i) => ref.current!.setMatrixAt(i, m.makeTranslation(q.x, q.y, q.z * 1.4)));
    ref.current!.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <group position={a}>
      <mesh position={[0, 0.32, 0]} castShadow>
        <boxGeometry args={[1.05, 0.22, 0.62]} />
        <meshStandardMaterial color="#C1121F" roughness={0.45} metalness={0.2} />
      </mesh>
      {[-0.4, 0.4].flatMap((x) => [-0.32, 0.32].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 0.12, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.05, 14]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      )))}
      <mesh position={[-0.85, 0.42, 0]} rotation={[0, 0, -0.6]}>
        <cylinderGeometry args={[0.015, 0.015, 0.75, 6]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, 99]}>
        <boxGeometry args={[0.07, 0.015, 0.14]} />
        <meshBasicMaterial color="#9CC8FF" toneMapped={false} />
      </instancedMesh>
    </group>
  );
};
const BerlinSet: React.FC<{ f: number; s: Shot }> = ({ f, s }) => {
  const x = -40 + f * 0.045;
  const walker: Person = { p: new V(x - 1.3, 0, 0), yaw: Math.PI / 2, phase: f * 0.18, walk: 1, shirt: "#374151", legs: "#1F2937", skin: "#E0AC88" };
  const red = interpolate(f, [60, 200], [0, 1], CL);
  return (
    <World s={s} sunArea={70}>
      <Crowd people={[walker]} />
      <Wagon at={new V(x, 0, 0)} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x - 30 * red + 15 * red, 0.06, 0]}>
        <planeGeometry args={[Math.max(0.1, 60 * red), 7]} />
        <meshBasicMaterial color={RED} transparent opacity={0.45 * red} toneMapped={false} depthWrite={false} />
      </mesh>
    </World>
  );
};
const Berlin: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(-30, 2.2, 9, -38, 0.8, 0, 50)],
    [488, shot(-10, 16, 30, -20, 0, 0, 50)],
  ]);
  return (
    <Fade len={S.berlin[1] - S.berlin[0]}>
      <BerlinSet f={f} s={s} />
      <Shade />
      <div style={{ position: "absolute", top: 220, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 18 }}>
        {f >= 10 ? <div style={{ ...slam(f, 10, 1.7), fontFamily: MONO, fontWeight: 700, fontSize: 34, color: "#FFFFFF", padding: "10px 20px", borderRadius: 12, background: "rgba(10,14,26,0.85)", border: `3px solid ${ACC}` }}>BERLIN · 2020</div> : null}
        {f >= 70 ? <div style={{ ...slam(f, 70, 1.7), fontFamily: MONO, fontWeight: 700, fontSize: 34, color: "#FFFFFF", padding: "10px 20px", borderRadius: 12, background: "rgba(10,14,26,0.85)", border: `3px solid ${RED}` }}>99 PHONES</div> : null}
      </div>
      {f >= 140 ? (
        <div style={{ position: "absolute", bottom: 320, left: 120, right: 120, borderRadius: 24, background: "#FFFFFF", padding: "22px 28px", boxShadow: "0 20px 60px rgba(0,0,0,0.45)", ...slam(f, 140, 1.4) }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 38, color: "#B91C1C" }}>Heavy traffic</div>
          <div style={{ fontFamily: DISPLAY, fontSize: 30, color: "#374151", marginTop: 6 }}>Usual delays · on this road</div>
        </div>
      ) : null}
      {f >= 330 ? (
        <div style={{ position: "absolute", top: 330, width: "100%", textAlign: "center", fontFamily: MONO, fontSize: 32, letterSpacing: 3, color: "#FFFFFF", textShadow: "0 2px 12px rgba(0,0,0,0.9)", ...slam(f, 330, 1.4) }}>
          99 PHONES AT WALKING PACE = 99 SLOW CARS
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 6 · live traffic plus what's normal at this time = a prediction ----------
const usual = (u: number, clock: number) => {
  // a stretch that usually gets busy around 07:40
  const busy = interpolate(clock, [25, 40, 55], [0, 1, 0.2], CL);
  return u > 0.58 && u < 0.76 ? busy * 0.75 : 0;
};
const Predict: React.FC = () => {
  const f = useCurrentFrame();
  const clock = interpolate(f, [140, 520], [10, 50], CL);
  const s = path(f, [
    [0, shot(-260, 160, 300, -120, 0, 60, 50)],
    [300, shot(60, 260, 320, 80, 0, -40, 50)],
    [728, shot(120, 300, 300, 100, 0, -60, 50)],
  ]);
  return (
    <Fade len={S.predict[1] - S.predict[0]}>
      <World s={s} sunArea={700}>
        <Motorway f={80 + f * 0.25} crashF={99999} route={interpolate(f, [60, 90], [0, 1], CL)} predict={(u) => usual(u, clock)} />
      </World>
      <Shade />
      <div style={{ position: "absolute", top: 210, left: 90, right: 90, display: "flex", gap: 20, ...slam(f, 150, 1.4), opacity: f >= 150 ? 1 : 0 }}>
        {[
          ["LIVE", "what's happening now", ACC],
          ["USUAL", "this road at this time", AMBER],
        ].map(([a, b, c]) => (
          <div key={a} style={{ flex: 1, padding: "16px 18px", borderRadius: 18, background: "rgba(10,14,26,0.88)", border: `3px solid ${c}` }}>
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, color: "#FFFFFF" }}>{a}</div>
            <div style={{ fontFamily: DISPLAY, fontSize: 26, color: "#C7D0E0", marginTop: 4 }}>{b}</div>
          </div>
        ))}
      </div>
      {f >= 150 ? (
        <div style={{ position: "absolute", top: 400, width: "100%", textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 40, color: "#FFFFFF", textShadow: "0 2px 12px rgba(0,0,0,0.9)" }}>
          WHEN ADAM GETS THERE: 07:{String(Math.round(clock)).padStart(2, "0")}
        </div>
      ) : null}
      {f >= 560 ? (
        <div style={{ position: "absolute", bottom: 300, width: "100%", textAlign: "center", ...slam(f, 560, 1.6) }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 150, color: "#FFFFFF", lineHeight: 1, textShadow: "0 8px 40px rgba(0,0,0,0.6)" }}>97%</div>
          <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 3, color: "#F2F5FB", marginTop: 10 }}>OF TRIPS ACCURATE · SOURCE: GOOGLE</div>
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 7 · the route is a graph: junctions are dots, roads are lines with times ----------
const NODES: [number, number][] = [
  [620, 380], // A: Adam
  [430, 380],
  [240, 380],
  [50, 380],
  [-140, 380],
  [-330, 380],
  [-560, 300], // H: Heathrow
  [620, 95],
  [335, 0],
  [50, -95],
  [-235, -95],
  [-475, 95],
];
const EDGES: [number, number, number][] = [
  [0, 1, 4],
  [1, 2, 9],
  [2, 3, 12],
  [3, 4, 11],
  [4, 5, 5],
  [5, 6, 5],
  [0, 7, 4],
  [7, 8, 5],
  [8, 9, 6],
  [9, 10, 5],
  [10, 11, 6],
  [11, 6, 5],
  [2, 8, 6],
  [4, 10, 7],
];
const SHORT = [0, 1, 2, 3, 4, 5]; // straight across, but jammed: 4+9+12+11+5+5 = 46
const FAST = [6, 7, 8, 9, 10, 11]; // longer way round, moving: 4+5+6+5+6+5 = 31
const Graph: React.FC = () => {
  const f = useCurrentFrame();
  const lift = interpolate(f, [40, 120], [0, 40], { ...CL, easing: ease });
  const s = path(f, [
    [0, shot(0, 1500, 1300, 0, 0, 100, 50)],
    [120, shot(40, 1750, 900, 0, 0, 130, 50)],
    [728, shot(60, 1700, 880, 0, 0, 130, 50)],
  ]);
  const cam = makeCamera(s);
  const node = (i: number) => new V(NODES[i][0], lift, NODES[i][1]);
  const search = interpolate(f, [330, 520], [0, 1], CL);
  const short = interpolate(f, [520, 560], [0, 1], CL);
  const done = f >= 600;
  const segs = (list: number[]) => {
    const a = new Float32Array(list.length * 6);
    list.forEach((e, k) => {
      const [i, j] = EDGES[e];
      const pi = node(i);
      const pj = node(j);
      a.set([pi.x, pi.y, pi.z, pj.x, pj.y, pj.z], k * 6);
    });
    return a;
  };
  const allE = EDGES.map((_, i) => i);
  const geo = (list: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(segs(list), 3));
    return g;
  };
  return (
    <Fade len={S.graph[1] - S.graph[0]}>
      <World s={s} sunArea={1100}>
        {lift > 0 ? (
          <>
            <lineSegments geometry={geo(allE)}>
              <lineBasicMaterial color="#FFFFFF" transparent opacity={0.85} toneMapped={false} />
            </lineSegments>
            {NODES.map((_, i) => (
              <mesh key={i} position={node(i)}>
                <sphereGeometry args={[i === 0 || i === 6 ? 26 : 16, 16, 12]} />
                <meshBasicMaterial color={i === 0 ? ACC : i === 6 ? GREEN : "#FFFFFF"} toneMapped={false} />
              </mesh>
            ))}
            {search > 0 ? (
              <lineSegments geometry={geo(FAST.slice(0, Math.ceil(search * FAST.length)).concat(SHORT.slice(0, Math.ceil(search * SHORT.length))))}>
                <lineBasicMaterial color="#9CC8FF" toneMapped={false} />
              </lineSegments>
            ) : null}
            {short > 0 ? (
              <lineSegments geometry={geo(SHORT)}>
                <lineBasicMaterial color={RED} toneMapped={false} />
              </lineSegments>
            ) : null}
            {done ? (
              <lineSegments geometry={geo(FAST)}>
                <lineBasicMaterial color={GREEN} toneMapped={false} linewidth={3} />
              </lineSegments>
            ) : null}
          </>
        ) : null}
      </World>
      <Shade />
      {EDGES.map(([i, j, m], e) => {
        const mid = node(i).lerp(node(j), 0.5);
        const jam = SHORT.includes(e) && short > 0;
        const win = FAST.includes(e) && done;
        return (
          <Tag key={e} s={toScreen(cam, mid.add(new V(0, 20, 0)))} color={jam ? RED : win ? GREEN : "#64748B"} o={interpolate(f, [150 + e * 6, 165 + e * 6], [0, 1], CL)} size={22} solid={jam || win}>
            {m} min
          </Tag>
        );
      })}
      <Tag s={toScreen(cam, node(0).add(new V(0, 50, 0)))} color={ACC} o={interpolate(f, [60, 80], [0, 1], CL)} solid>
        ADAM
      </Tag>
      <Tag s={toScreen(cam, node(6).add(new V(0, 50, 0)))} color={GREEN} o={interpolate(f, [60, 80], [0, 1], CL)} solid>
        HEATHROW
      </Tag>
      <div style={{ position: "absolute", top: 200, left: 60, right: 60, display: "flex", justifyContent: "center", gap: 16 }}>
        {f >= 70 ? <div style={{ ...slam(f, 70, 1.6), fontFamily: MONO, fontWeight: 700, fontSize: 28, color: "#FFFFFF", padding: "8px 16px", borderRadius: 12, background: "rgba(10,14,26,0.85)", border: "3px solid #FFFFFF" }}>● JUNCTION</div> : null}
        {f >= 110 ? <div style={{ ...slam(f, 110, 1.6), fontFamily: MONO, fontWeight: 700, fontSize: 28, color: "#FFFFFF", padding: "8px 16px", borderRadius: 12, background: "rgba(10,14,26,0.85)", border: "3px solid #FFFFFF" }}>— ROAD = MINUTES</div> : null}
      </div>
      <Title at={260} top={300} size={120}>
        A GRAPH
      </Title>
      {f >= 560 ? (
        <div style={{ position: "absolute", bottom: 300, left: 90, right: 90, display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ ...slam(f, 560, 1.4), display: "flex", justifyContent: "space-between", padding: "16px 24px", borderRadius: 18, background: "rgba(10,14,26,0.9)", border: `3px solid ${RED}`, fontFamily: MONO, fontWeight: 700, fontSize: 34, color: "#FFFFFF" }}>
            <span>SHORTER, JAMMED</span>
            <span style={{ color: RED }}>46 min</span>
          </div>
          {done ? (
            <div style={{ ...slam(f, 600, 1.4), display: "flex", justifyContent: "space-between", padding: "16px 24px", borderRadius: 18, background: "rgba(10,14,26,0.9)", border: `3px solid ${GREEN}`, fontFamily: MONO, fontWeight: 700, fontSize: 34, color: "#FFFFFF" }}>
              <span>LONGER, MOVING ✓</span>
              <span style={{ color: GREEN }}>31 min</span>
            </div>
          ) : null}
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 8 · crash on the North Circular, a new route round it ----------
const CF = 60;
const Crash: React.FC = () => {
  const f = useCurrentFrame();
  const sim = useMemo(() => simulate(f + 100, CF + 100), [f]);
  const ap = sim.adamPos.clone().multiplyScalar(K);
  const at3 = sim.adamTan;
  const side = leftOf(at3);
  const s = mixShot(
    { pos: ap.clone().add(at3.clone().multiplyScalar(-45)).add(side.clone().multiplyScalar(-18)).add(new V(0, 40, 0)), target: ap.clone().add(at3.clone().multiplyScalar(40)), fov: 50 },
    { pos: ap.clone().add(at3.clone().multiplyScalar(-70)).add(side.clone().multiplyScalar(-45)).add(new V(0, 130, 0)), target: ap.clone().add(at3.clone().multiplyScalar(40)).add(side.clone().multiplyScalar(18)), fov: 50 },
    ease(interpolate(f, [60, 140], [0, 1], CL)),
  );
  const cam = makeCamera(s);
  const eta = 10 + interpolate(f, [CF + 10, CF + 60], [0, 22], CL) - interpolate(f, [CF + 90, CF + 130], [0, 13], { ...CL, easing: ease });
  const etaColour = f >= CF + 90 ? ACC : f >= CF + 10 ? RED : "#FFFFFF";
  const crashPos = lanePos(CRASH_U, 1, 2).multiplyScalar(K).add(new V(0, 10, 0));
  return (
    <Fade len={S.crash[1] - S.crash[0]}>
      <World s={s} sunArea={500}>
        <Motorway f={f + 100} crashF={CF + 100} route={interpolate(f, [0, 20], [0, 0.9], CL) * interpolate(f, [CF + 100, CF + 130], [1, 0], CL)} newRoute={interpolate(f, [CF + 70, CF + 110], [0, 1], { ...CL, easing: ease })} />
      </World>
      <Shade />
      <Eta mins={eta} colour={etaColour} note={eta > 10.5 ? `+${Math.round(eta - 10)} min` : undefined} />
      <Tag s={toScreen(cam, ap.clone().add(new V(0, 10, 0)))} color={ACC} solid>
        Adam
      </Tag>
      {f >= CF ? (
        <Tag s={toScreen(cam, crashPos)} color={RED} solid o={interpolate(f, [CF + 120, CF + 140], [1, 0], CL)}>
          CRASH · NORTH CIRCULAR
        </Tag>
      ) : null}
      {f >= CF + 100 ? (
        <Tag s={toScreen(cam, ALT.getPointAt(0.35).multiplyScalar(K).add(new V(0, 12, 0)))} color={ACC} o={interpolate(f, [CF + 100, CF + 115], [0, 1], CL)} size={30}>
          NEW ROUTE · M25
        </Tag>
      ) : null}
    </Fade>
  );
};

// ---------- 9 · Heathrow with time to spare, and the man with the wagon ----------
const Plane: React.FC<{ at: THREE.Vector3; pitch: number }> = ({ at: a, pitch }) => (
  <group position={a} rotation={[0, Math.PI / 2, pitch]}>
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[2, 2, 36, 20]} />
      <meshStandardMaterial color="#F5F7FA" metalness={0.4} roughness={0.35} />
    </mesh>
    <mesh position={[18, 0, 0]} scale={[2, 1, 1]}>
      <sphereGeometry args={[2, 18, 14]} />
      <meshStandardMaterial color="#F5F7FA" metalness={0.4} roughness={0.35} />
    </mesh>
    <mesh position={[0, -0.6, 0]} castShadow>
      <boxGeometry args={[6, 0.4, 34]} />
      <meshStandardMaterial color="#E5E8EE" metalness={0.4} roughness={0.4} />
    </mesh>
    <mesh position={[-16, 3.5, 0]}>
      <boxGeometry args={[4, 6, 0.4]} />
      <meshStandardMaterial color="#1E3A8A" />
    </mesh>
    <mesh position={[-16, 0.5, 0]}>
      <boxGeometry args={[3, 0.3, 11]} />
      <meshStandardMaterial color="#E5E8EE" />
    </mesh>
    {[-7, 7].map((z) => (
      <mesh key={z} position={[1.5, -2, z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1, 1, 4.5, 16]} />
        <meshStandardMaterial color="#9AA3B2" metalness={0.6} roughness={0.3} />
      </mesh>
    ))}
  </group>
);
const TERMINAL: Bldg[] = [{ x: -170, z: -110, w: 60, d: 240, h: 24, tint: 1.1 }];
const Heathrow: React.FC = () => {
  const f = useCurrentFrame();
  const CUTB = 230;
  if (f >= CUTB) {
    const s = path(f - CUTB, [
      [0, shot(-20, 3, 8, -30, 0.8, 0, 50)],
      [198, shot(-14, 10, 20, -26, 0, 0, 50)],
    ]);
    return (
      <Fade len={S.heathrow[1] - S.heathrow[0]}>
        <BerlinSet f={f - CUTB + 260} s={s} />
        <Shade />
        <div style={{ position: "absolute", top: 260, left: 60, right: 60, textAlign: "center", ...slam(f, CUTB + 10, 1.5) }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 84, color: "#FFFFFF", lineHeight: 1.1, textShadow: "0 6px 30px rgba(0,0,0,0.7)" }}>
            a traffic jam
            <br />= <span style={{ color: RED }}>lots of slow phones</span>
          </div>
        </div>
      </Fade>
    );
  }
  const take = interpolate(f, [60, 220], [0, 1], { ...CL, easing: Easing.in(Easing.quad) });
  const plane = new V(-300 + take * 700, 4 + Math.max(0, take - 0.45) * 220, -220);
  const s = path(f, [
    [0, shot(50, 14, 40, -10, 8, -200, 50)],
    [230, shot(40, 18, 46, 20, 26, -220, 50)],
  ]);
  return (
    <Fade len={S.heathrow[1] - S.heathrow[0]}>
      <World s={s} city={false} sunArea={300} extra={TERMINAL}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[3000, 3000]} />
          <meshStandardMaterial color="#5E6E55" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -220]} receiveShadow>
          <planeGeometry args={[2400, 60]} />
          <meshStandardMaterial color="#2E3138" roughness={0.9} />
        </mesh>
        {Array.from({ length: 40 }, (_, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-1000 + i * 50, 0.05, -220]}>
            <planeGeometry args={[24, 1.2]} />
            <meshBasicMaterial color="#F2F2F2" />
          </mesh>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -30]} receiveShadow>
          <planeGeometry args={[400, 30]} />
          <meshStandardMaterial color="#3A3D45" roughness={0.9} />
        </mesh>
        <CarFleet cars={[{ p: new V(20 - interpolate(f, [0, 90], [60, 0], CL), 0, -30), yaw: -Math.PI / 2, color: ACC, brake: f > 80 }, { p: new V(-10, 0, -34), yaw: -Math.PI / 2, color: "#D4D7DD" }]} len={4.4} />
        <Plane at={plane} pitch={Math.max(0, take - 0.45) * 0.35} />
      </World>
      <Shade />
      <Eta mins={19} colour={GREEN} note="✓ ARRIVED" label="HEATHROW · FLIGHT AT 10:00" />
    </Fade>
  );
};

const Outro: React.FC = () => (
  <Fade len={S.outro[1] - S.outro[0]}>
    <CaseClosed accent={ACC} next={<>How Street View <span style={{ color: ACC }}>blurs your face</span></>} disclaimer="Not affiliated with or endorsed by Google." />
  </Fade>
);

const SCENES: [keyof typeof S, React.FC][] = [
  ["home", Home],
  ["ask", Ask],
  ["phone", Phone],
  ["crowd", Crowdsource],
  ["berlin", Berlin],
  ["predict", Predict],
  ["graph", Graph],
  ["crash", Crash],
  ["heathrow", Heathrow],
  ["outro", Outro],
];

export const MapsEpisode3D: React.FC<{ handle?: string }> = ({ handle = BRAND.handle }) => (
  <PaletteContext.Provider value={p}>
    <AbsoluteFill style={{ backgroundColor: "#0B1020" }}>
      {SCENES.map(([name, Scene]) => (
        <Sequence key={name} name={name} from={S[name][0]} durationInFrames={S[name][1] - S[name][0]} premountFor={20}>
          <Scene />
        </Sequence>
      ))}
      <Sequence name="follow" from={S.follow[0]} durationInFrames={S.follow[1] - S.follow[0]}>
        <FollowCard handle={handle} />
      </Sequence>
      <Hud caseNo="003" topic="GOOGLE MAPS" accent={ACC} />
      <Audio name="Music bed" src={staticFile("audio/music.wav")} volume={(fr) => interpolate(fr, [0, 6, MAPS_FRAMES - 45, MAPS_FRAMES], [0, 0.28, 0.28, 0], CL)} />
    </AbsoluteFill>
  </PaletteContext.Provider>
);
