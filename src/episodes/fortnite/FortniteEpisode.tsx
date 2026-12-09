import React, { useLayoutEffect, useMemo } from "react";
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
import { Env } from "../shared/kit3d";
import { Crowd, Person, canvasTexture } from "../city3d/kit";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

// CASE FILE #009 · Where does a Fortnite match actually live? A bright cartoon battle-royale island
// (our own, not Epic's map), a flying drop bus, 100 players gliding in, then the dedicated server,
// the AWS fleet, autoscaling and Epic's own 2018 outage write-up.
// Timed to a natural read of the script; re-timed to the voiceover once recorded.

const p = PALETTES.floodlightBlue;
const W = 1080;
const H = 1920;
const CYAN = "#5EE6FF";
const VIOLET = "#8B5CF6";
const ORANGE = "#FF8A3D";
const RED = "#FF4D4D";
const GREEN = "#34D399";
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const V = THREE.Vector3;

const S = {
  hook: [0, 450],
  server: [442, 1042],
  fleet: [1034, 1354],
  scale: [1346, 2096],
  outage: [2088, 2548],
  end: [2540, 2880],
  outro: [2872, 3000],
  follow: [2990, 3095],
} as const;
export const FORTNITE_FRAMES = S.follow[1];

// ---------- script (captions until the voiceover is recorded and aligned) ----------
const SCRIPT: [keyof typeof S, string][] = [
  ["hook", "Every Fortnite match puts 100 players on the same island. You jump off the bus, someone lands right next to you, and you both see exactly the same thing at the same time. So where does that match actually live?"],
  ["server", "Not on your console. In GTA Online, consoles talk straight to each other. Fortnite doesn't. Every match runs on a computer in a data centre, and all 100 players connect to it. That's called a dedicated server. It holds the official version of the match, and it tells everyone what's going on."],
  ["fleet", "And there are thousands of matches running at once. Epic runs almost all of it on Amazon's cloud, AWS. The match servers, the databases, the website, the lot."],
  ["scale", "Here's the clever bit. Fortnite's quiet in the middle of the night and packed on a Friday evening. AWS says at peak it gets more than ten times busier than the quiet times. So Epic doesn't keep enough servers running for the busiest night of the year. As more of you queue up, more servers get switched on. When you log off, they get switched off again. That's called autoscaling."],
  ["outage", "It doesn't always go to plan. In February 2018, 3.4 million people were online at once, and Fortnite kept falling over. Epic's own write-up says one part of its database got so swamped that a single update was taking over 40 seconds."],
  ["end", "So the island looks the same for all 100 of you. But behind it there's a fleet of servers that grows and shrinks with how many of you are playing."],
  ["outro", "Next time, I'll show you why a Tesla doesn't drive from the cloud."],
];
const KEY = new Set("100 island bus same live console gta talk data centre dedicated server official thousands aws matches clever quiet packed ten busier switched autoscaling 2018 3.4 million database 40 seconds fleet grows shrinks tesla cloud".split(" "));
type Chunk = { from: number; to: number; words: string[] };
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  SCRIPT.forEach(([scene, text]) => {
    const [a, b] = S[scene];
    const groups: string[][] = [];
    let cur: string[] = [];
    text.split(" ").forEach((w) => {
      cur.push(w);
      if (cur.length >= 3 || /[.,?:!]$/.test(w)) {
        groups.push(cur);
        cur = [];
      }
    });
    if (cur.length) groups.push(cur);
    const total = groups.reduce((n, g) => n + g.join(" ").length + 4, 0);
    let t = a + 8;
    const span = b - a - 14;
    groups.forEach((g) => {
      const d = ((g.join(" ").length + 4) / total) * span;
      out.push({ from: Math.round(t), to: Math.round(t + d), words: g });
      t += d;
    });
  });
  return out;
})();
const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const c = CHUNKS.find((k) => f >= k.from && f < k.to);
  if (!c) return null;
  const pop = interpolate(f - c.from, [0, 4], [0.9, 1], CL);
  return (
    <div style={{ position: "absolute", top: 1300, left: 60, right: 60, textAlign: "center", scale: String(pop) }}>
      <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 64, lineHeight: 1.15, color: "#FFFFFF", textShadow: "0 4px 18px rgba(0,0,0,0.95), 0 0 3px #000" }}>
        {c.words.map((w, i) => {
          const k = w.toLowerCase().replace(/[.,?:!']/g, "");
          return (
            <span key={i} style={{ color: KEY.has(k) || KEY.has(k.replace(/s$/, "")) ? CYAN : "#FFFFFF" }}>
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
const shot = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov = 45): Shot => ({ pos: new V(px, py, pz), target: new V(tx, ty, tz), fov });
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
  const c = new THREE.PerspectiveCamera(s.fov, W / H, 0.5, 20000);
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
const Rig: React.FC<{ s: Shot }> = ({ s }) => {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.fov = s.fov;
    camera.near = 0.5;
    camera.far = 20000;
    camera.position.copy(s.pos);
    camera.lookAt(s.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }, [camera, s]);
  return null;
};

// ---------- the island ----------
const R0 = 520;
const shore = (a: number) => R0 * (1 + 0.1 * Math.sin(3 * a + 0.4) + 0.06 * Math.sin(5 * a + 1.3) + 0.035 * Math.sin(9 * a + 2.1));
const smooth = (e0: number, e1: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const MOUNT = new V(210, 0, -190);
const TOWNS = [new V(-60, 0, 40), new V(150, 0, 170), new V(-250, 0, -140), new V(40, 0, -300), new V(-220, 0, 260), new V(300, 0, -20)];
const riverD = (x: number, z: number) => Math.abs(z - (70 * Math.sin(x / 130) + 0.35 * x - 90));
const heightAt = (x: number, z: number) => {
  const k = Math.hypot(x, z) / shore(Math.atan2(z, x));
  const land = smooth(1.04, 0.9, k);
  const hills = 9 * Math.sin(x / 85) * Math.cos(z / 105) + 6 * Math.sin((x + z) / 55) + 4 * Math.cos((x - z) / 40);
  const dm = Math.hypot(x - MOUNT.x, z - MOUNT.z);
  const ridge = 0.72 + 0.28 * Math.abs(Math.sin(x / 17) * Math.cos(z / 21));
  const mountain = 78 * Math.exp(-(dm * dm) / (2 * 82 * 82)) * ridge + 38 * Math.exp(-(((x - MOUNT.x - 95) ** 2 + (z - MOUNT.z + 70) ** 2) / (2 * 50 * 50)));
  let h = 5 + Math.max(-3, hills) + 12 + mountain;
  h = THREE.MathUtils.lerp(h, -2.5, smooth(16, 6, riverD(x, z)) * smooth(150, 200, dm));
  // towns sit on flattened ground
  TOWNS.forEach((t) => {
    const d = Math.hypot(x - t.x, z - t.z);
    h = THREE.MathUtils.lerp(h, 16, smooth(70, 40, d));
  });
  return land * h - (1 - land) * 8;
};
const sector = (x: number, z: number) => Math.atan2(z, x) + 0.25 * Math.sin(Math.hypot(x, z) / 60);
const isDesert = (x: number, z: number) => {
  const a = sector(x, z);
  return a > 1.95 && a < 2.95 && Math.hypot(x, z) > 140;
};
const isForest = (x: number, z: number) => {
  const a = sector(x, z);
  return a < -2.0 && a > -3.0 && Math.hypot(x, z) > 120;
};
const biome = (x: number, z: number, h: number) => {
  const k = Math.hypot(x, z) / shore(Math.atan2(z, x));
  if (h < 0.5) return "#EBDDB4";
  if (k > 0.93) return "#F2E3B6"; // beach
  if (h > 62) return "#F4F8FC"; // snow cap
  if (h > 40) return "#8E96A3"; // rock
  if (Math.hypot(x - MOUNT.x, z - MOUNT.z) < 170) return "#5DA866"; // foothills
  if (isDesert(x, z)) return "#DDBB86"; // desert
  if (isForest(x, z)) return "#2E8B3E"; // forest
  return "#5FD24B"; // grass
};
const islandGeo = (seg: number) => {
  const g = new THREE.PlaneGeometry(1300, 1300, seg, seg);
  g.rotateX(-Math.PI / 2);
  const pos = g.getAttribute("position");
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    c.set(biome(x, z, h));
    const n = 0.94 + 0.12 * random(`gn${i % 997}`);
    col.set([c.r * n, c.g * n, c.b * n], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};
const ISLAND = islandGeo(170);
const ISLAND_LO = islandGeo(56);

const LANDING = new V(TOWNS[0].x + 75, 0, TOWNS[0].z + 10);
type Tree = { x: number; z: number; y: number; s: number; kind: 0 | 1 | 2 };
const TREES: Tree[] = (() => {
  const out: Tree[] = [];
  for (let i = 0; i < 2600 && out.length < 950; i++) {
    const x = (random(`tx${i}`) - 0.5) * 1100;
    const z = (random(`tz${i}`) - 0.5) * 1100;
    const y = heightAt(x, z);
    const k = Math.hypot(x, z) / shore(Math.atan2(z, x));
    if (y < 3 || k > 0.88 || y > 40 || riverD(x, z) < 18 || TOWNS.some((t) => Math.hypot(x - t.x, z - t.z) < 55) || Math.hypot(x - LANDING.x, z - LANDING.z) < 30) continue;
    const col = biome(x, z, y);
    const kind: 0 | 1 | 2 = col === "#DDBB86" ? 2 : col === "#2E8B3E" || col === "#5DA866" ? 1 : random(`tk${i}`) < 0.7 ? 0 : 1;
    if (kind === 2 && random(`tc${i}`) < 0.6) continue;
    out.push({ x, z, y, s: 0.8 + random(`ts${i}`) * 0.6, kind });
  }
  return out;
})();
type House = { x: number; z: number; y: number; w: number; d: number; h: number; rot: number; roof: string; wall: string };
const ROOFS = ["#E2483D", "#3B82F6", "#14B8A6", "#F97316", "#22C55E", "#8B5CF6"];
const WALLS = ["#F5F1E8", "#E8EEF5", "#F3E4D0", "#DDE7E1"];
const HOUSES: House[] = TOWNS.flatMap((t, ti) =>
  Array.from({ length: 14 }, (_, i) => {
    const a = random(`ha${ti},${i}`) * Math.PI * 2;
    const r = 8 + random(`hr${ti},${i}`) * 34;
    const x = t.x + Math.cos(a) * r;
    const z = t.z + Math.sin(a) * r;
    return { x, z, y: heightAt(x, z), w: 6 + random(`hw${ti},${i}`) * 5, d: 6 + random(`hd${ti},${i}`) * 4, h: 4 + random(`hh${ti},${i}`) * 4, rot: random(`ho${ti},${i}`) * Math.PI, roof: ROOFS[(ti + i) % ROOFS.length], wall: WALLS[i % WALLS.length] };
  }),
);
const Inst: React.FC<{ mats: THREE.Matrix4[]; colors?: string[]; children: React.ReactNode; shadows?: boolean }> = ({ mats, colors, children, shadows = true }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    mats.forEach((m, i) => ref.current!.setMatrixAt(i, m));
    ref.current!.count = mats.length;
    ref.current!.instanceMatrix.needsUpdate = true;
    if (colors) {
      const c = new THREE.Color();
      colors.forEach((x, i) => ref.current!.setColorAt(i, c.set(x)));
      if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
    }
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, Math.max(1, mats.length)]} castShadow={shadows} receiveShadow={shadows} frustumCulled={false}>
      {children}
    </instancedMesh>
  );
};
const M = (x: number, y: number, z: number, sx: number, sy: number, sz: number, ry = 0) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), ry), new V(sx, sy, sz));
const TREE_TRUNK = TREES.filter((t) => t.kind !== 2).map((t) => M(t.x, t.y + 1.6 * t.s, t.z, 0.5 * t.s, 3.2 * t.s, 0.5 * t.s));
const TREE_ROUND = TREES.filter((t) => t.kind === 0).map((t) => M(t.x, t.y + 5.6 * t.s, t.z, 3 * t.s, 3.4 * t.s, 3 * t.s));
const TREE_PINE = TREES.filter((t) => t.kind === 1).map((t) => M(t.x, t.y + 8 * t.s, t.z, 3.6 * t.s, 10 * t.s, 3.6 * t.s));
const TREE_PINE_COL = TREES.filter((t) => t.kind === 1).map((t) => (heightAt(t.x, t.z) > 30 ? "#2E7D5B" : "#1F7A3A"));
const CACTI = TREES.filter((t) => t.kind === 2).map((t) => M(t.x, t.y + 3 * t.s, t.z, 0.9 * t.s, 6 * t.s, 0.9 * t.s));
const HOUSE_BODY = HOUSES.map((h) => M(h.x, h.y + h.h / 2, h.z, h.w, h.h, h.d, h.rot));
const HOUSE_ROOF = HOUSES.map((h) => M(h.x, h.y + h.h + 2.2, h.z, h.w * 0.78, 4.4, h.d * 0.78, h.rot + Math.PI / 4));

const Island: React.FC<{ lo?: boolean; detail?: boolean }> = ({ lo, detail = true }) => (
  <group>
    <mesh geometry={lo ? ISLAND_LO : ISLAND} receiveShadow castShadow={!lo}>
      <meshStandardMaterial vertexColors roughness={0.95} metalness={0} />
    </mesh>
    {detail ? (
      <>
        <Inst mats={TREE_TRUNK}>
          <cylinderGeometry args={[0.5, 0.6, 1, 6]} />
          <meshStandardMaterial color="#7A5232" roughness={1} />
        </Inst>
        <Inst mats={TREE_ROUND}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color="#45C23E" roughness={0.85} />
        </Inst>
        <Inst mats={TREE_PINE} colors={TREE_PINE_COL}>
          <coneGeometry args={[1, 1, 7]} />
          <meshStandardMaterial roughness={0.9} />
        </Inst>
        <Inst mats={CACTI}>
          <cylinderGeometry args={[0.5, 0.5, 1, 7]} />
          <meshStandardMaterial color="#3E9B4F" roughness={0.9} />
        </Inst>
        <Inst mats={HOUSE_BODY} colors={HOUSES.map((h) => h.wall)}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial roughness={0.8} />
        </Inst>
        <Inst mats={HOUSE_ROOF} colors={HOUSES.map((h) => h.roof)}>
          <coneGeometry args={[0.75, 1, 4]} />
          <meshStandardMaterial roughness={0.7} />
        </Inst>
      </>
    ) : null}
  </group>
);

// sky, sea, clouds and the sun
const skyMat = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { top: { value: new THREE.Color("#2F7BEA") }, bottom: { value: new THREE.Color("#BFE6FF") } },
    vertexShader: "varying vec3 vP; void main(){ vP = (modelMatrix*vec4(position,1.0)).xyz - cameraPosition; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = normalize(vP).y; gl_FragColor = vec4(mix(bottom, top, clamp(h*1.6+0.15,0.0,1.0)),1.0); }",
  });
const SkyDome: React.FC = () => {
  const cam = useThree((s) => s.camera);
  const mat = useMemo(() => skyMat(), []);
  return (
    <mesh material={mat} position={cam.position} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[9000, 32, 16]} />
    </mesh>
  );
};
const CLOUDS = Array.from({ length: 22 }, (_, i) => {
  const a = (i / 22) * Math.PI * 2 + random(`ca${i}`) * 0.2;
  const r = 1350 + random(`cr${i}`) * 900;
  return { x: Math.cos(a) * r, y: 380 + random(`cy${i}`) * 160, z: Math.sin(a) * r, s: 45 + random(`cs${i}`) * 45 };
});
const Clouds: React.FC<{ f: number }> = ({ f }) => (
  <group position={[f * 0.15, 0, 0]}>
    {CLOUDS.map((c, i) => (
      <group key={i} position={[c.x, c.y, c.z]}>
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} position={[(k - 1.5) * c.s * 0.55, Math.sin(k * 2) * c.s * 0.12, (k % 2) * c.s * 0.25]} scale={c.s * (0.55 + 0.25 * Math.sin(k + i))}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color="#FFFFFF" roughness={1} transparent opacity={0.95} />
          </mesh>
        ))}
      </group>
    ))}
  </group>
);
const Sea: React.FC = () => (
  <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[14000, 14000]} />
      <meshStandardMaterial color="#1FA4DA" roughness={0.25} metalness={0.05} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 0]}>
      <ringGeometry args={[R0 * 0.95, R0 * 1.28, 96]} />
      <meshBasicMaterial color="#6FE3F2" transparent opacity={0.35} depthWrite={false} />
    </mesh>
  </>
);
const SunLight: React.FC<{ area: number; center: THREE.Vector3 }> = ({ area, center }) => {
  const ref = React.useRef<THREE.DirectionalLight>(null);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    ref.current!.target.position.copy(center);
    scene.add(ref.current!.target);
    ref.current!.target.updateMatrixWorld();
  });
  const d = new V(0.55, 0.75, 0.35).normalize().multiplyScalar(area * 1.6);
  return (
    <directionalLight
      ref={ref}
      position={[center.x + d.x, center.y + d.y, center.z + d.z]}
      color="#FFF4E0"
      intensity={2.1}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-area}
      shadow-camera-right={area}
      shadow-camera-top={area}
      shadow-camera-bottom={-area}
      shadow-camera-near={1}
      shadow-camera-far={area * 5}
      shadow-bias={-0.0005}
    />
  );
};
const Stage: React.FC<{ s: Shot; f: number; children?: React.ReactNode; area?: number; fog?: [number, number] }> = ({ s, f, children, area = 650, fog = [1600, 6000] }) => (
  <ThreeCanvas width={W} height={H} shadows flat>
    <Rig s={s} />
    <SkyDome />
    <fog attach="fog" args={["#BFE6FF", fog[0], fog[1]]} />
    <ambientLight intensity={0.55} />
    <hemisphereLight args={["#CFE8FF", "#4C7A3A", 0.75]} />
    <SunLight area={area} center={new V(s.target.x, 0, s.target.z)} />
    <Sea />
    <Clouds f={f} />
    {children}
  </ThreeCanvas>
);

// ---------- the storm, the bus and the players ----------
const Storm: React.FC<{ r: number; o?: number }> = ({ r, o = 1 }) => (
  <mesh position={[40, 200, 30]}>
    <cylinderGeometry args={[r, r, 400, 96, 1, true]} />
    <meshBasicMaterial color={VIOLET} transparent opacity={0.42 * o} side={THREE.BackSide} depthWrite={false} />
  </mesh>
);
const BUS_A = new V(-900, 300, 520);
const BUS_B = new V(900, 300, -480);
const busAt = (f: number) => BUS_A.clone().lerp(BUS_B, f / 520);
const Bus: React.FC<{ f: number }> = ({ f }) => {
  const at = busAt(f);
  const dir = BUS_B.clone().sub(BUS_A).normalize();
  const yaw = Math.atan2(dir.x, dir.z);
  return (
    <group position={at} rotation={[0, yaw, 0.04 * Math.sin(f / 12)]} scale={2.2}>
      <mesh castShadow>
        <boxGeometry args={[3.2, 3.2, 11]} />
        <meshStandardMaterial color="#2F6FE0" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.7, 0]}>
        <boxGeometry args={[3.0, 0.3, 10.6]} />
        <meshStandardMaterial color="#F4F7FB" />
      </mesh>
      {[-1, 1].map((d) => (
        <mesh key={d} position={[d * 1.61, 0.6, 0]}>
          <boxGeometry args={[0.05, 1.1, 9]} />
          <meshStandardMaterial color="#14223A" roughness={0.2} metalness={0.4} />
        </mesh>
      ))}
      {[-1, 1].map((d) => (
        <group key={`w${d}`} position={[d * 3.4, -0.2, 0.5]}>
          <mesh>
            <boxGeometry args={[3.6, 0.25, 2.4]} />
            <meshStandardMaterial color="#F4F7FB" />
          </mesh>
          <mesh position={[d * 1.2, 0, -1.6]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.55, 0.7, 2.2, 14]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[d * 1.2, 0, -2.9]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.6, 1.6 + 0.4 * Math.sin(f), 12]} />
            <meshBasicMaterial color={ORANGE} transparent opacity={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
// 100 players: drop off the bus along its line, dive, open a glider, land around the island
const OUTFITS = ["#EF4444", "#3B82F6", "#10B981", "#F97316", "#8B5CF6", "#06B6D4", "#E5E7EB", "#1F2937", "#22C55E", "#0EA5E9"];
type Diver = { jump: number; land: THREE.Vector3; color: string };
const DIVERS: Diver[] = Array.from({ length: 100 }, (_, i) => {
  const jump = 20 + Math.floor(random(`dj${i}`) * 360);
  const town = TOWNS[i % TOWNS.length];
  const a = random(`da${i}`) * Math.PI * 2;
  const r = random(`dr${i}`) < 0.65 ? 10 + random(`dd${i}`) * 40 : 60 + random(`de${i}`) * 260;
  const x = (random(`dr${i}`) < 0.65 ? town.x : 0) + Math.cos(a) * r;
  const z = (random(`dr${i}`) < 0.65 ? town.z : 0) + Math.sin(a) * r;
  return { jump, land: new V(x, heightAt(x, z), z), color: OUTFITS[i % OUTFITS.length] };
});
const FALL = 170;
const diverAt = (d: Diver, f: number) => {
  if (f < d.jump) return { p: busAt(f), state: 0 as const };
  const k = Math.min(1, (f - d.jump) / FALL);
  const from = busAt(d.jump);
  const xz = from.clone().lerp(d.land, ease(k));
  const y = THREE.MathUtils.lerp(from.y, d.land.y + 1.2, 1 - (1 - k) ** 1.6);
  return { p: new V(xz.x, y, xz.z), state: k >= 1 ? (2 as const) : k > 0.55 ? (1 as const) : (0 as const) };
};
const Divers: React.FC<{ f: number; scale?: number; only?: number }> = ({ f, scale = 1, only }) => {
  const list = DIVERS.map((d) => ({ d, s: diverAt(d, f) })).filter(({ d }) => f >= d.jump && (only === undefined || only > 0));
  const body = list.map(({ s }) => M(s.p.x, s.p.y, s.p.z, 1.6 * scale, 1.6 * scale, 1.6 * scale));
  const glide = list.filter(({ s }) => s.state === 1).map(({ s }) => M(s.p.x, s.p.y + 2.6 * scale, s.p.z, 5 * scale, 0.35 * scale, 2.2 * scale));
  return (
    <>
      <Inst mats={body} colors={list.map(({ d }) => d.color)} shadows={false}>
        <capsuleGeometry args={[0.45, 0.9, 4, 8]} />
        <meshStandardMaterial roughness={0.6} />
      </Inst>
      <Inst mats={glide} colors={list.filter(({ s }) => s.state === 1).map(({ d }) => d.color)} shadows={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.6} />
      </Inst>
    </>
  );
};

// ---------- servers ----------
const Rack: React.FC<{ at: THREE.Vector3; s?: number; on?: number; color?: string; f: number; seed?: number }> = ({ at, s = 1, on = 1, color = CYAN, f, seed = 0 }) => (
  <group position={at} scale={s}>
    <mesh castShadow>
      <boxGeometry args={[6, 14, 6]} />
      <meshStandardMaterial color="#1B2232" roughness={0.5} metalness={0.4} />
    </mesh>
    {Array.from({ length: 9 }, (_, i) =>
      [-1, 1].map((side) => (
        <mesh key={`${i}${side}`} position={[0, -5.6 + i * 1.4, side * 3.02]}>
          <boxGeometry args={[4.6, 0.35, 0.05]} />
          <meshBasicMaterial color={on > 0.5 && (Math.floor(f / 4) + i * 3 + seed) % 7 !== 0 ? color : "#26324A"} toneMapped={false} />
        </mesh>
      )),
    )}
    <mesh position={[0, 7.05, 0]}>
      <boxGeometry args={[5.2, 0.1, 5.2]} />
      <meshBasicMaterial color={on > 0.5 ? color : "#1B2232"} toneMapped={false} />
    </mesh>
  </group>
);
const Lines: React.FC<{ segs: Float32Array; color: string; opacity: number }> = ({ segs, color, opacity }) => {
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  useLayoutEffect(() => {
    geo.setAttribute("position", new THREE.BufferAttribute(segs, 3));
    geo.computeBoundingSphere();
  });
  return opacity > 0.01 ? (
    <lineSegments geometry={geo} frustumCulled={false}>
      <lineBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </lineSegments>
  ) : null;
};

// ---------- 2D overlays ----------
const SAFE = 36;
const textOf = (n: React.ReactNode): string =>
  React.Children.toArray(n)
    .map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : React.isValidElement(c) ? textOf((c.props as { children?: React.ReactNode }).children) : ""))
    .join("");
const keepIn = (x: number, half: number) => Math.min(W - SAFE - half, Math.max(SAFE + half, x));
const Tag: React.FC<{ s: Pt; children: React.ReactNode; color?: string; o?: number; size?: number; solid?: boolean }> = ({ s, children, color = CYAN, o = 1, size = 26, solid }) =>
  s.ok && o > 0.01 ? (
    <div style={{ position: "absolute", left: keepIn(s.x, (textOf(children).length * (size * 0.6 + 3) + size * 0.32 + 40) / 2), top: Math.max(SAFE + 60, s.y), translate: "-50% -100%", opacity: o, display: "flex", alignItems: "center", gap: 10, fontFamily: MONO, fontWeight: 700, fontSize: size, letterSpacing: 3, color: solid ? "#0A0E1C" : "#FFFFFF", padding: "7px 14px", borderRadius: 6, background: solid ? color : "rgba(10,12,26,0.85)", border: `1.5px solid ${solid ? color : "rgba(170,180,255,0.35)"}`, whiteSpace: "nowrap", boxShadow: "0 6px 24px rgba(0,0,0,0.4)" }}>
      <span style={{ width: size * 0.32, height: size * 0.32, borderRadius: 99, background: solid ? "#0A0E1C" : color }} />
      {children}
    </div>
  ) : null;
const Chip: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = CYAN }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 12, fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: "#FFFFFF", padding: "8px 18px", borderRadius: 6, background: "rgba(10,12,26,0.85)", border: "1.5px solid rgba(170,180,255,0.35)" }}>
    <span style={{ width: 10, height: 10, borderRadius: 99, background: color }} />
    {children}
  </span>
);
const Pill: React.FC<{ at: number; until?: number; children: React.ReactNode; color: string }> = ({ at, until = 1e9, children, color }) => {
  const f = useCurrentFrame();
  return f >= at && f < until ? (
    <div style={{ ...slam(f, at, 1.8) }}>
      <Chip color={color}>{children}</Chip>
    </div>
  ) : null;
};
const Title: React.FC<{ at: number; until?: number; children: React.ReactNode; top?: number; size?: number; color?: string; sub?: React.ReactNode; line?: string }> = ({ at, until = 1e9, children, top = 300, size = 120, color = "#FFFFFF", sub, line = CYAN }) => {
  const f = useCurrentFrame();
  const grow = interpolate(f, [at + 4, at + 16], [0, 1], { ...CL, easing: ease });
  const out = interpolate(f, [until, until + 10], [1, 0], CL);
  return f >= at && out > 0 ? (
    <div style={{ position: "absolute", top, left: 40, right: 40, textAlign: "center", ...slam(f, at), opacity: out }}>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: size, lineHeight: 0.98, letterSpacing: -1, textTransform: "uppercase", color, textShadow: "0 6px 40px rgba(0,0,0,0.6)" }}>{children}</div>
      <div style={{ margin: "22px auto 0", height: 4, width: 300 * grow, background: line }} />
      {sub ? <div style={{ marginTop: 22, opacity: interpolate(f, [at + 10, at + 18], [0, 1], CL) }}><Chip color={line}>{sub}</Chip></div> : null}
    </div>
  ) : null;
};
const Meter: React.FC<{ label: string; value: string; unit: string; frac: number; color?: string; legend?: [string, string][]; o?: number; warn?: boolean }> = ({ label, value, unit, frac, color = CYAN, legend, o = 1, warn }) => {
  const f = useCurrentFrame();
  const n = 32;
  const lit = Math.round(Math.min(1, Math.max(0, frac)) * n);
  return o > 0.01 ? (
    <div style={{ position: "absolute", left: 56, top: 190, width: 500, opacity: o, padding: "14px 20px 16px", borderRadius: 10, background: "rgba(10,12,26,0.85)", border: `1.5px solid ${warn ? RED : "rgba(170,180,255,0.3)"}`, boxShadow: warn ? `0 0 30px rgba(255,77,77,${0.3 + 0.2 * Math.sin(f / 3)})` : "0 10px 30px rgba(0,0,0,0.3)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 21, letterSpacing: 4, color: "#9AA6C8", whiteSpace: "nowrap" }}>
        <span>{label}</span>
        <span style={{ color: "#6F7BA0" }}>{unit}</span>
      </div>
      <div style={{ fontFamily: MONO, fontSize: 50, fontWeight: 700, lineHeight: 1.1, marginTop: 4, color: warn ? RED : "#FFFFFF" }}>{value}</div>
      <div style={{ display: "flex", gap: 3, marginTop: 10 }}>
        {Array.from({ length: n }, (_, i) => (
          <div key={i} style={{ flex: 1, height: 16, borderRadius: 2, background: i < lit ? (warn || i > n * 0.85 ? RED : i > n * 0.65 ? ORANGE : color) : "rgba(120,130,180,0.18)" }} />
        ))}
      </div>
      {legend ? (
        <div style={{ display: "flex", gap: 18, marginTop: 12, fontFamily: MONO, fontSize: 19, letterSpacing: 2, color: "#9AA6C8", whiteSpace: "nowrap" }}>
          {legend.map(([c, t]) => (
            <span key={t} style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
              <span style={{ width: 9, height: 9, borderRadius: 2, background: c }} />
              {t}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  ) : null;
};
const Shade: React.FC = () => <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(6,9,18,0.55) 0%, rgba(6,9,18,0) 28%, rgba(6,9,18,0) 66%, rgba(6,9,18,0.5) 100%)" }} />;
const Fade: React.FC<{ len: number; children: React.ReactNode; first?: boolean }> = ({ len, children, first }) => {
  const f = useCurrentFrame();
  const o = Math.min(first ? 1 : interpolate(f, [0, 8], [0, 1], CL), interpolate(f, [len - 8, len], [1, 0], CL));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};
const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");

// ---------- 1 · one island, 100 players ----------
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const close = f >= 250;
  const s = close
    ? path(f, [
        [250, shot(LANDING.x + 5, heightAt(LANDING.x, LANDING.z) + 3.2, LANDING.z + 9, LANDING.x, heightAt(LANDING.x, LANDING.z) + 6, LANDING.z, 50)],
        [450, shot(LANDING.x + 4, heightAt(LANDING.x, LANDING.z) + 2.4, LANDING.z + 7, LANDING.x, heightAt(LANDING.x, LANDING.z) + 1.8, LANDING.z, 50)],
      ])
    : path(f, [
        [0, shot(-760, 330, 900, -200, 220, 300, 48)],
        [120, shot(-380, 420, 760, 0, 120, 0, 48)],
        [250, shot(200, 700, 900, 0, 0, 0, 48)],
      ]);
  const cam = makeCamera(s);
  const gy = heightAt(LANDING.x, LANDING.z);
  const land = (t0: number) => interpolate(f, [t0, t0 + 60], [1, 0], { ...CL, easing: Easing.out(Easing.cubic) });
  const youK = land(262);
  const matK = land(300);
  const you: Person = { p: new V(LANDING.x - 1.2, gy + 40 * youK, LANDING.z), yaw: 0.6, phase: f * 0.25, walk: youK > 0 ? 0 : 0.4, shirt: "#3B82F6", legs: "#1F2A44", skin: "#C68E63", scale: 1.25 };
  const mate: Person = { p: new V(LANDING.x + 1.6, gy + 40 * matK, LANDING.z - 0.8), yaw: -0.8, phase: f * 0.25 + 2, walk: 0, shirt: "#F97316", legs: "#3B3B3B", skin: "#F1C7A3", scale: 1.25 };
  const n = DIVERS.filter((d) => f >= d.jump).length;
  return (
    <Fade len={S.hook[1] - S.hook[0]} first>
      <Stage s={s} f={f} area={close ? 40 : 700} fog={close ? [300, 3000] : [1600, 6000]}>
        <Island />
        <Storm r={interpolate(f, [0, 450], [520, 470], CL)} />
        <Bus f={f} />
        {!close ? <Divers f={f} /> : null}
        {close ? (
          <>
            <Crowd people={[you, mate]} />
            {[
              { k: youK, p: you.p, c: "#3B82F6" },
              { k: matK, p: mate.p, c: "#F97316" },
            ].map((g, i) =>
              g.k > 0.02 ? (
                <group key={i} position={[g.p.x, g.p.y + 3.4, g.p.z]}>
                  {[-1, 1].map((d) => (
                    <mesh key={d} position={[d * 1.05, -0.18, 0]} rotation={[0, 0, d * 0.32]}>
                      <boxGeometry args={[2.2, 0.08, 1.3]} />
                      <meshStandardMaterial color={g.c} side={THREE.DoubleSide} />
                    </mesh>
                  ))}
                  <mesh position={[0, 0.02, 0]}>
                    <boxGeometry args={[0.3, 0.1, 1.4]} />
                    <meshStandardMaterial color="#1F2937" />
                  </mesh>
                </group>
              ) : null,
            )}
          </>
        ) : null}
      </Stage>
      <Shade />
      {!close ? (
        <>
          <div style={{ position: "absolute", top: 250, left: 0, right: 0, textAlign: "center", ...slam(f, 6, 1.6) }}>
            <Chip color={VIOLET}>ONE MATCH · ONE ISLAND</Chip>
          </div>
          <div style={{ position: "absolute", top: 340, left: 0, right: 0, textAlign: "center", textTransform: "uppercase", textShadow: "0 6px 30px rgba(0,0,0,0.55)" }}>
            <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 230, lineHeight: 1, color: "#FFFFFF", ...slam(f, 12, 2.2) }}>{Math.max(0, n)}</div>
            <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 64, color: "#FFFFFF", ...slam(f, 18, 1.4) }}>players dropping in</div>
          </div>
          <Tag s={toScreen(cam, busAt(f).add(new V(0, 14, 0)))} color={ORANGE} o={interpolate(f, [30, 45, 220, 240], [0, 1, 1, 0], CL)}>
            THE BUS
          </Tag>
        </>
      ) : (
        <>
          <Tag s={toScreen(cam, you.p.clone().add(new V(0, 3.2, 0)))} color={CYAN} o={interpolate(f, [270, 285, 345, 355], [0, 1, 1, 0], CL)}>
            YOU
          </Tag>
          <Tag s={toScreen(cam, mate.p.clone().add(new V(0, 3.2, 0)))} color={ORANGE} o={interpolate(f, [305, 320, 345, 355], [0, 1, 1, 0], CL)}>
            PLAYER 47
          </Tag>
          <Title at={360} top={300} size={96} sub="SAME ISLAND · SAME MOMENT">
            where does
            <br />
            <span style={{ color: CYAN }}>this match live?</span>
          </Title>
        </>
      )}
    </Fade>
  );
};

// ---------- 2 · not your console: the dedicated server ----------
const SERVER_AT = new V(0, 300, 0);
const LANDED = DIVERS.map((d) => d.land.clone().add(new V(0, 2, 0)));
const MESH_SEGS = (() => {
  const pairs: number[] = [];
  for (let i = 0; i < 100; i++) for (let j = i + 1; j < 100; j += 3) pairs.push(...LANDED[i].toArray(), ...LANDED[j].toArray());
  return new Float32Array(pairs);
})();
const STAR_SEGS = new Float32Array(LANDED.flatMap((q) => [...q.toArray(), SERVER_AT.x, SERVER_AT.y - 7, SERVER_AT.z]));
const Server: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(200, 700, 900, 0, 0, 0, 48)],
    [140, shot(260, 620, 1000, 0, 60, 0, 48)],
    [300, shot(380, 520, 980, 0, 170, 0, 48)],
    [600, shot(420, 500, 940, 0, 180, 0, 48)],
  ]);
  const cam = makeCamera(s);
  const mesh = interpolate(f, [70, 100, 170, 200], [0, 0.55, 0.55, 0], CL);
  const star = interpolate(f, [210, 260], [0, 0.75], CL);
  const rackIn = interpolate(f, [190, 230], [0, 1], { ...CL, easing: Easing.out(Easing.back(1.4)) });
  const pulse = (f % 40) / 40;
  return (
    <Fade len={S.server[1] - S.server[0]}>
      <Stage s={s} f={f + 450}>
        <Island />
        <Storm r={470} o={0.6} />
        <Divers f={9999} scale={1.8} />
        <Lines segs={MESH_SEGS} color={RED} opacity={mesh} />
        <Lines segs={STAR_SEGS} color={CYAN} opacity={star} />
        {rackIn > 0 ? <Rack at={SERVER_AT} s={2.2 * rackIn} f={f} /> : null}
        {star > 0.5
          ? LANDED.filter((_, i) => i % 5 === 0).map((q, i) => (
              <mesh key={i} position={q.clone().lerp(SERVER_AT, (pulse + i * 0.13) % 1)}>
                <sphereGeometry args={[3, 10, 8]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            ))
          : null}
      </Stage>
      <Shade />
      {f >= 60 && f < 200 ? (
        <div style={{ position: "absolute", top: 260, left: 0, right: 0, textAlign: "center" }}>
          <Pill at={60} color={RED}>GTA ONLINE: CONSOLE ↔ CONSOLE</Pill>
        </div>
      ) : null}
      <Tag s={toScreen(cam, SERVER_AT.clone().add(new V(0, 22, 0)))} color={CYAN} o={rackIn * interpolate(f, [310, 325], [1, 0], CL)} solid>
        MATCH SERVER · DATA CENTRE
      </Tag>
      <Title at={330} top={330} size={110} sub="ALL 100 PLAYERS CONNECT TO IT">
        dedicated
        <br />
        server
      </Title>
      {f >= 480 ? (
        <div style={{ position: "absolute", top: 1120, left: 0, right: 0, textAlign: "center" }}>
          <Pill at={480} color={GREEN}>IT HOLDS THE OFFICIAL MATCH</Pill>
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- a premium data centre: glass-fronted racks, status lights, a glossy floor ----------
const AISLES = [-11, -5.5, 0, 5.5, 11];
const NR = 18; // racks per row
const RACK_Z = (i: number) => 2 - i * 0.66;
type RackPos = { x: number; z: number; face: 1 | -1; id: number };
const RACKS: RackPos[] = AISLES.flatMap((ax, ai) =>
  [-1, 1].flatMap((side) => Array.from({ length: NR }, (_, i) => ({ x: ax + side * 2.15, z: RACK_Z(i), face: (side > 0 ? -1 : 1) as 1 | -1, id: ai * 100 + (side > 0 ? 50 : 0) + i }))),
);
const UNITS = 14;
const Q0 = new THREE.Quaternion();
const RACK_BODY = RACKS.map((r) => new THREE.Matrix4().compose(new V(r.x, 1.05, r.z), Q0, new V(1.1, 2.1, 0.62)));
const UNIT_PANEL = RACKS.flatMap((r) => Array.from({ length: UNITS }, (_, u) => new THREE.Matrix4().compose(new V(r.x + r.face * 0.53, 0.28 + u * 0.115, r.z), Q0, new V(0.03, 0.095, 0.56))));
const LED_POS = RACKS.flatMap((r) => Array.from({ length: UNITS * 3 }, (_, k) => new THREE.Matrix4().compose(new V(r.x + r.face * 0.548, 0.28 + Math.floor(k / 3) * 0.115, r.z - 0.2 + (k % 3) * 0.06), Q0, new V(0.01, 0.018, 0.03))));
const EDGE_POS = RACKS.flatMap((r) => [-1, 1].map((d) => new THREE.Matrix4().compose(new V(r.x + r.face * 0.556, 1.05, r.z + d * 0.3), Q0, new V(0.012, 1.95, 0.018))));
const floorTex = () =>
  canvasTexture("dc-floor", 512, 512, (c) => {
    c.fillStyle = "#0E1422";
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = "#22304A";
    c.lineWidth = 4;
    c.strokeRect(2, 2, 508, 508);
    c.fillStyle = "#18223A";
    for (let y = 40; y < 480; y += 28) for (let x = 40; x < 480; x += 28) c.fillRect(x, y, 6, 6);
  });
const isOn = (r: RackPos, on: number) => random(`rk${r.id}`) < on;
const DCFloor: React.FC = () => {
  const mirror = useMemo(() => {
    const m = new Reflector(new THREE.PlaneGeometry(60, 60), { textureWidth: 540, textureHeight: 960, color: new THREE.Color("#7F8AA8"), clipBias: 0.003 });
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, -0.002, -4);
    return m;
  }, []);
  const tex = floorTex();
  tex.repeat.set(100, 100);
  return (
    <>
      <primitive object={mirror} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial map={tex} transparent opacity={0.82} roughness={0.35} metalness={0.3} />
      </mesh>
    </>
  );
};
const DCStage: React.FC<{ s: Shot; children?: React.ReactNode; fog?: [number, number] }> = ({ s, children, fog = [4, 26] }) => (
  <ThreeCanvas width={W} height={H}>
    <Rig s={s} />
    <color attach="background" args={["#05080F"]} />
    <fog attach="fog" args={["#05080F", fog[0], fog[1]]} />
    <Env />
    <ambientLight intensity={0.5} />
    <hemisphereLight args={["#9DB7FF", "#05080F", 0.7]} />
    <DCFloor />
    {/* ceiling light strips over every aisle */}
    {AISLES.map((ax) =>
      Array.from({ length: 6 }, (_, i) => (
        <mesh key={`${ax},${i}`} position={[ax, 3.7, 1 - i * 2.2]}>
          <boxGeometry args={[0.12, 0.02, 1.3]} />
          <meshBasicMaterial color="#AFC4F2" toneMapped={false} />
        </mesh>
      )),
    )}
    {[0, -5, -10].map((z) => (
      <pointLight key={z} position={[0, 3, z]} intensity={6} distance={12} color="#BFD3FF" />
    ))}
    {children}
  </ThreeCanvas>
);
const RackRows: React.FC<{ f: number; on: number; color?: string }> = ({ f, on, color = CYAN }) => {
  const ledCols = useMemo(() => {
    const out: string[] = [];
    RACKS.forEach((r) => {
      const lit = isOn(r, on);
      for (let k = 0; k < UNITS * 3; k++) out.push(lit ? ((Math.floor(f / 3) + k * 7 + r.id) % 11 === 0 ? "#0E1A2A" : k % 3 === 2 ? GREEN : color) : "#141C2C");
    });
    return out;
  }, [f, on, color]);
  const edgeCols = useMemo(() => RACKS.flatMap((r) => [0, 1].map(() => (isOn(r, on) ? color : "#18202F"))), [on, color]);
  return (
    <>
      <Inst mats={RACK_BODY} shadows={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#232B3D" roughness={0.3} metalness={0.45} envMapIntensity={0.8} />
      </Inst>
      <Inst mats={UNIT_PANEL} shadows={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#2E384E" roughness={0.4} metalness={0.4} envMapIntensity={0.7} />
      </Inst>
      <Inst mats={LED_POS} colors={ledCols} shadows={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </Inst>
      <Inst mats={EDGE_POS} colors={edgeCols} shadows={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </Inst>
      {/* glass doors */}
      {AISLES.map((ax) =>
        [-1, 1].map((side) => (
          <mesh key={`${ax}${side}`} position={[ax + side * 1.582, 1.05, RACK_Z((NR - 1) / 2)]} rotation={[0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
            <planeGeometry args={[NR * 0.66, 2.05]} />
            <meshPhysicalMaterial color="#9FB6E0" transparent opacity={0.1} roughness={0.05} metalness={0.2} depthWrite={false} />
          </mesh>
        )),
      )}
      {/* cable trays */}
      {AISLES.map((ax) =>
        [-1, 1].map((side) => (
          <mesh key={`t${ax}${side}`} position={[ax + side * 2.15, 2.55, RACK_Z((NR - 1) / 2)]}>
            <boxGeometry args={[0.5, 0.08, NR * 0.66]} />
            <meshStandardMaterial color="#2A3346" roughness={0.6} metalness={0.6} />
          </mesh>
        )),
      )}
    </>
  );
};
// each running match: a little hologram of the island glowing above its rack
const landOnly = (g: THREE.BufferGeometry) => {
  const src = g.index ? g.toNonIndexed() : g;
  const pos = src.getAttribute("position");
  const col = src.getAttribute("color");
  const P: number[] = [];
  const Cc: number[] = [];
  for (let t = 0; t < pos.count; t += 3) {
    if (pos.getY(t) < 0.5 && pos.getY(t + 1) < 0.5 && pos.getY(t + 2) < 0.5) continue;
    for (let k = 0; k < 3; k++) {
      P.push(pos.getX(t + k), Math.max(0, pos.getY(t + k)), pos.getZ(t + k));
      Cc.push(col.getX(t + k), col.getY(t + k), col.getZ(t + k));
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  out.setAttribute("color", new THREE.Float32BufferAttribute(Cc, 3));
  out.computeVertexNormals();
  return out;
};
const ISLAND_HOLO = landOnly(islandGeo(34));
const ISLAND_HOLO_BIG = landOnly(islandGeo(90));
const Holos: React.FC<{ f: number; on: number; aisles?: number[] }> = ({ f, on, aisles = [0] }) => (
  <>
    {RACKS.filter((r) => isOn(r, on) && aisles.some((a) => Math.abs(r.x - a) < 3) && r.id % 2 === 0).map((r) => (
      <group key={r.id} position={[r.x, 2.38 + 0.03 * Math.sin(f / 15 + r.id), r.z]}>
        <group scale={0.00042} rotation={[0, f / 90 + r.id, 0]}>
          <mesh geometry={ISLAND_HOLO}>
            <meshBasicMaterial vertexColors transparent opacity={0.9} toneMapped={false} />
          </mesh>
        </group>
        <mesh position={[0, -0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.24, 0.27, 40]} />
          <meshBasicMaterial color={CYAN} transparent opacity={0.9} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.25, 0.08, 0.18, 24, 1, true]} />
          <meshBasicMaterial color={CYAN} transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
    ))}
  </>
);
// tilt-shift softness top and bottom
const TiltShift: React.FC<{ px?: number }> = ({ px = 7 }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: "30%", backdropFilter: `blur(${px}px)`, WebkitMaskImage: "linear-gradient(180deg, #000 20%, transparent 100%)", maskImage: "linear-gradient(180deg, #000 20%, transparent 100%)" }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "26%", backdropFilter: `blur(${px}px)`, WebkitMaskImage: "linear-gradient(0deg, #000 20%, transparent 100%)", maskImage: "linear-gradient(0deg, #000 20%, transparent 100%)" }} />
  </AbsoluteFill>
);

// ---------- 3 · thousands of matches on AWS ----------
const Fleet: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(0.9, 1.35, 3.2, -1.5, 1.2, -4, 50)],
    [140, shot(0.8, 1.6, 1.2, -1.4, 1.4, -6, 50)],
    [320, shot(2.5, 5.2, 5.5, 0, 0.8, -6, 50)],
  ]);
  const on = interpolate(f, [0, 130], [0.15, 0.85], CL);
  const matches = Math.round(interpolate(f, [0, 130], [1, 9999], { ...CL, easing: Easing.in(Easing.cubic) }));
  return (
    <Fade len={S.fleet[1] - S.fleet[0]}>
      <DCStage s={s}>
        <RackRows f={f} on={on} />
        <Holos f={f} on={on} aisles={f > 200 ? AISLES : [0]} />
      </DCStage>
      <TiltShift />
      <Shade />
      <Meter label="MATCHES RUNNING" value={matches >= 9999 ? "THOUSANDS" : fmt(matches)} unit="100 EACH" frac={on} legend={[[CYAN, "SERVER ON"], [GREEN, "MATCH LIVE"]]} />
      <Title at={150} top={470} size={110} sub="MATCH SERVERS · DATABASES · WEBSITE">
        runs on <span style={{ color: CYAN }}>aws</span>
      </Title>
      {f >= 240 ? (
        <div style={{ position: "absolute", top: 1120, left: 0, right: 0, textAlign: "center" }}>
          <Pill at={240} color="#9AA6C8">SOURCE: AWS · "NEARLY ENTIRELY ON AWS"</Pill>
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 4 · autoscaling ----------
const load = (h: number) => 0.05 + 0.95 * Math.max(0, Math.sin(((h - 13) / 24) * Math.PI * 2) * 0.5 + 0.5) ** 2.5; // quiet small hours, busy evening (peak ≈ 12× the 3am low)
const Scale: React.FC = () => {
  const f = useCurrentFrame();
  const hour = interpolate(f, [60, 600], [3, 20], CL);
  const peak = load(19);
  const on = (f < 60 ? load(3) : load(hour)) / peak;
  const s = path(f, [
    [0, shot(-0.9, 1.4, 3.6, 1.5, 1.2, -4, 50)],
    [750, shot(-0.8, 1.5, -0.5, 1.5, 1.2, -9, 50)],
  ]);
  return (
    <Fade len={S.scale[1] - S.scale[0]}>
      <DCStage s={s}>
        <RackRows f={f} on={on} color={on > 0.75 ? GREEN : CYAN} />
        <Holos f={f} on={on} />
      </DCStage>
      <TiltShift />
      <Shade />
      <Meter label="SERVERS ON" value={`${Math.round(on * 100)}%`} unit={`${f > 330 ? "FRI " : ""}${String(Math.floor(hour)).padStart(2, "0")}:00`} frac={on} color={GREEN} legend={[[GREEN, "ON"], ["#26324A", "OFF"]]} />
      <svg width={W} height={260} style={{ position: "absolute", left: 0, top: 960 }}>
        <rect x={56} y={10} width={W - 112} height={220} rx={14} fill="rgba(8,11,22,0.88)" stroke="rgba(170,180,255,0.3)" />
        <polyline
          fill="none"
          stroke={GREEN}
          strokeWidth={5}
          strokeLinejoin="round"
          points={Array.from({ length: 49 }, (_, i) => {
            const h = 3 + (i / 48) * 17;
            if (h > hour) return null;
            return `${80 + (i / 48) * (W - 160)},${210 - (load(h) / peak) * 165}`;
          })
            .filter(Boolean)
            .join(" ")}
        />
        <text x={80} y={46} fill="#9AA6C8" fontFamily={MONO} fontSize={22} letterSpacing={3}>
          PLAYERS ONLINE · ILLUSTRATIVE
        </text>
        <text x={80} y={222} fill="#6F7BA0" fontFamily={MONO} fontSize={18}>
          NIGHT
        </text>
        <text x={W - 250} y={222} fill="#6F7BA0" fontFamily={MONO} fontSize={18}>
          FRIDAY EVENING
        </text>
      </svg>
      {f >= 200 ? (
        <div style={{ position: "absolute", top: 760, left: 0, right: 0, textAlign: "center" }}>
          <Pill at={200} color={ORANGE}>PEAK: OVER 10× THE QUIET TIMES · SOURCE: AWS</Pill>
        </div>
      ) : null}
      <Title at={600} top={470} size={110} sub="MORE PLAYERS → MORE SERVERS">
        autoscaling
      </Title>
    </Fade>
  );
};

// ---------- 5 · Feb 2018: 3.4 million online, the database chokes ----------
const SHARDS = 9;
const HOT = 4;
const shardAt = (i: number) => {
  const a = ((i - (SHARDS - 1) / 2) / (SHARDS - 1)) * 1.9;
  return new V(Math.sin(a) * 7, 0, -Math.cos(a) * 7 + 2);
};
const SOURCE = new V(0, 0.7, 15);
const Shard: React.FC<{ at: THREE.Vector3; heat: number; f: number; pulse: boolean }> = ({ at, heat, f, pulse }) => {
  const rim = new THREE.Color(CYAN).lerp(new THREE.Color(ORANGE), Math.min(1, heat * 2)).lerp(new THREE.Color(RED), Math.max(0, heat * 2 - 1));
  return (
    <group position={at}>
      {[0, 1, 2].map((k) => (
        <group key={k} position={[0, 0.3 + k * 0.48, 0]}>
          <mesh>
            <cylinderGeometry args={[0.62, 0.62, 0.36, 48]} />
            <meshPhysicalMaterial color="#0E1626" metalness={0.6} roughness={0.18} clearcoat={1} />
          </mesh>
          {[-1, 1].map((d) => (
            <mesh key={d} position={[0, d * 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.62, 0.022, 8, 64]} />
              <meshBasicMaterial color={pulse && heat > 0.9 && Math.floor(f / 5) % 2 ? "#FFFFFF" : rim} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 1.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.6, 48]} />
        <meshBasicMaterial color={rim} transparent opacity={0.35 + 0.3 * heat} toneMapped={false} />
      </mesh>
    </group>
  );
};
const Outage: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(-2.5, 2.6, 8.5, 0, 0.9, -2, 48)],
    [460, shot(1.8, 2.0, 6.8, 0, 0.9, -2.5, 48)],
  ]);
  const cam = makeCamera(s);
  const ccu = interpolate(f, [10, 90], [0, 3.4], { ...CL, easing: Easing.out(Easing.cubic) });
  const heat = interpolate(f, [130, 320], [0, 1], CL);
  const ms = Math.round(interpolate(f, [150, 330], [12, 41000], { ...CL, easing: Easing.in(Easing.cubic) }));
  const hot = shardAt(HOT);
  const queue = Math.floor(interpolate(f, [120, 360], [0, 40], CL));
  // requests flying in from the players, as short light streaks
  const streaks = Array.from({ length: 40 }, (_, k) => {
    const target = k % 3 === 0 ? HOT : Math.floor(random(`st${k}`) * SHARDS);
    const t = 0.64 + 0.36 * ((f * (0.01 + random(`sv${k}`) * 0.008) + random(`so${k}`)) % 1);
    const to = shardAt(target).add(new V(0, 0.9, 0));
    const from = SOURCE.clone().add(new V((random(`sx${k}`) - 0.5) * 6, random(`sy${k}`) * 1.5, 0));
    const blocked = target === HOT && heat > 0.3 && t > 0.75;
    return { p: from.clone().lerp(to, blocked ? 0.75 : t), dir: to.clone().sub(from).normalize(), hot: target === HOT && heat > 0.3 };
  });
  const ringArc = Math.min(1, ms / 41000) * Math.PI * 2;
  return (
    <Fade len={S.outage[1] - S.outage[0]}>
      <DCStage s={s} fog={[6, 22]}>
        <Env />
        {Array.from({ length: SHARDS }, (_, i) => (
          <Shard key={i} at={shardAt(i)} heat={i === HOT ? heat : 0} f={f} pulse={f >= 330} />
        ))}
        {streaks.map((st, k) => (
          <mesh key={k} position={st.p} quaternion={new THREE.Quaternion().setFromUnitVectors(new V(0, 0, 1), st.dir)}>
            <boxGeometry args={[0.02, 0.02, 0.32]} />
            <meshBasicMaterial color={st.hot ? ORANGE : CYAN} toneMapped={false} />
          </mesh>
        ))}
        {/* writes queuing in front of the busy shard */}
        {Array.from({ length: queue }, (_, k) => (
          <mesh key={`q${k}`} position={hot.clone().add(new V(((k % 4) - 1.5) * 0.24, 0.12 + Math.floor(k / 16) * 0.24, 0.9 + (Math.floor(k / 4) % 4) * 0.24))}>
            <boxGeometry args={[0.18, 0.18, 0.18]} />
            <meshBasicMaterial color={k > 24 ? RED : ORANGE} toneMapped={false} />
          </mesh>
        ))}
        {/* the timer ring above it */}
        {f >= 150 ? (
          <mesh position={hot.clone().add(new V(0, 2.05, 0))} rotation={[-Math.PI / 2.4, 0, 0]}>
            <ringGeometry args={[0.7, 0.8, 96, 1, Math.PI / 2, -ringArc]} />
            <meshBasicMaterial color={heat > 0.6 ? RED : ORANGE} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        ) : null}
      </DCStage>
      <TiltShift px={5} />
      <Shade />
      <Meter label="PLAYERS ONLINE" value={`${ccu.toFixed(1)}M`} unit="FEB 2018" frac={ccu / 3.4} warn={f > 330} />
      <Tag s={toScreen(cam, hot.clone().add(new V(0, 2.6, 0)))} color={heat > 0.5 ? RED : CYAN} o={interpolate(f, [130, 145, 322, 330], [0, 1, 1, 0], CL)} solid={heat > 0.5}>
        MATCHMAKING DATA · {fmt(ms)} ms
      </Tag>
      <Tag s={toScreen(cam, shardAt(0).add(new V(0, 2.2, 0)))} color={CYAN} o={interpolate(f, [60, 75, 125, 135], [0, 1, 1, 0], CL)}>
        DATABASE · 9 SHARDS
      </Tag>
      {f >= 330 ? (
        <div style={{ position: "absolute", top: 470, left: 0, right: 0, textAlign: "center", ...slam(f, 330, 2) }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 120, color: RED, textTransform: "uppercase", lineHeight: 1, textShadow: "0 0 30px rgba(255,77,77,0.5)" }}>40+ seconds</div>
          <div style={{ marginTop: 18 }}>
            <Chip color={RED}>FOR ONE UPDATE · SOURCE: EPIC GAMES</Chip>
          </div>
        </div>
      ) : null}
      {f >= 330 && Math.floor(f / 6) % 2 === 0 ? <AbsoluteFill style={{ background: `radial-gradient(circle, transparent 45%, ${RED})`, opacity: 0.16 }} /> : null}
    </Fade>
  );
};

// ---------- 6 · the same island, a fleet behind it ----------
const End: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(0, 3.2, 5, 0, 2.4, -2, 50)],
    [340, shot(-6, 11, 9, 0, 1, -6, 50)],
  ]);
  const on = interpolate(f, [40, 300], [0.25, 0.95], CL);
  const grow = Math.round(on * RACKS.length);
  return (
    <Fade len={S.end[1] - S.end[0]}>
      <DCStage s={s} fog={[6, 34]}>
        <RackRows f={f} on={on} color={GREEN} />
        <Holos f={f} on={on} aisles={AISLES} />
        <group position={[0, 3.0 + 0.05 * Math.sin(f / 20), -2]} scale={0.0016} rotation={[0, f / 140, 0]}>
          <mesh geometry={ISLAND_HOLO_BIG}>
            <meshBasicMaterial vertexColors toneMapped={false} />
          </mesh>
        </group>
      </DCStage>
      <TiltShift />
      <Shade />
      <Meter label="SERVERS ON" value={`${grow}`} unit="LIVE" frac={on} color={GREEN} />
      {f >= 200 ? (
        <div style={{ position: "absolute", top: 470, left: 40, right: 40, textAlign: "center", textTransform: "uppercase", textShadow: "0 6px 30px rgba(0,0,0,0.6)" }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 70, color: "#FFFFFF", ...slam(f, 200, 1.4) }}>one island.</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 130, lineHeight: 1, color: CYAN, ...slam(f, 206, 2) }}>a fleet</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 70, color: "#FFFFFF", ...slam(f, 212, 1.4) }}>behind it.</div>
        </div>
      ) : null}
    </Fade>
  );
};

const Outro: React.FC = () => (
  <Fade len={S.outro[1] - S.outro[0]}>
    <CaseClosed accent={CYAN} next={<>Why a Tesla <span style={{ color: CYAN }}>doesn't drive from the cloud</span></>} disclaimer="Not affiliated with or endorsed by Epic Games. Island artwork is our own." />
  </Fade>
);

const SCENES: [keyof typeof S, React.FC][] = [
  ["hook", Hook],
  ["server", Server],
  ["fleet", Fleet],
  ["scale", Scale],
  ["outage", Outage],
  ["end", End],
  ["outro", Outro],
];

export const FortniteEpisode: React.FC<{ handle?: string }> = ({ handle = BRAND.handle }) => (
  <PaletteContext.Provider value={p}>
    <AbsoluteFill style={{ backgroundColor: "#0A0F1C" }}>
      {SCENES.map(([name, Scene]) => (
        <Sequence key={name} name={name} from={S[name][0]} durationInFrames={S[name][1] - S[name][0]} premountFor={20}>
          <Scene />
        </Sequence>
      ))}
      <Sequence name="follow" from={S.follow[0]} durationInFrames={S.follow[1] - S.follow[0]}>
        <FollowCard handle={handle} />
      </Sequence>
      <Captions />
      <Hud caseNo="009" topic="FORTNITE" accent={CYAN} />
      <Audio name="Music bed" src={staticFile("audio/music.wav")} volume={(fr) => interpolate(fr, [0, 6, FORTNITE_FRAMES - 45, FORTNITE_FRAMES], [0, 0.28, 0.28, 0], CL)} />
    </AbsoluteFill>
  </PaletteContext.Provider>
);
