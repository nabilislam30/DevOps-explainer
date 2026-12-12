import React, { useLayoutEffect, useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Easing, interpolate, random } from "remotion";
import { DISPLAY } from "../../theme";
import { IG_GLYPH, IG_GLYPH_VB, IG_GRADIENT } from "./instagram";
import { LOGOS } from "./logos";
import { drawIgScreen } from "./igScreen";
import { SH as IG_SH, SW as IG_SW } from "../maps3d/Iphone";
import BORDER from "../../../blender/assets/china_border.json";

// The Shanghai coast at night, built from China's real border (Natural Earth 1:50m, the same data as the
// globe shot). The red wall stands on the actual coastline; Adam's phone is in the city; the services sit
// out across the East China Sea. 1 unit = 4 km.

export const W = 1080;
export const H = 1920;
export const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const V = THREE.Vector3;
export const CYAN = "#22D3EE";
export const RED = "#FF4D4D";
export const ORANGE = "#FF8A3D";
export const GREEN = "#34E07A";
const ease = Easing.bezier(0.45, 0, 0.2, 1);

// ---------- geography ----------
const LAT0 = 31.23;
const LON0 = 121.47;
const KX = (111.32 * Math.cos((LAT0 * Math.PI) / 180)) / 4;
const KZ = 110.57 / 4;
const proj = (lat: number, lon: number): [number, number] => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
const RING = (BORDER as [number, number][]).map(([la, lo]) => proj(la, lo));
export const onLand = (x: number, z: number) => {
  let c = false;
  for (let i = 0, j = RING.length - 1; i < RING.length; j = i++) {
    const [xi, zi] = RING[i];
    const [xj, zj] = RING[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi) c = !c;
  }
  return c;
};

// ---------- layout ----------
export const PHONE_AT = new V(-1.5, 0, 0.5);
export const PHONE_TOP = new V(-1.1, 3.6, 0.5); // where requests leave the phone
export const WALL_H = 2.0;
export const BEACONS: { name: "google" | "youtube" | "instagram" | "whatsapp"; at: THREE.Vector3 }[] = [
  { name: "google", at: new V(13.5, 3.0, -8) },
  { name: "youtube", at: new V(15, 3.0, -2.7) },
  { name: "instagram", at: new V(15, 3.0, 2.7) },
  { name: "whatsapp", at: new V(13.5, 3.0, 8) },
];
export const IG = BEACONS[2].at;
export const DNS_AT = new V(12.5, 2.6, -5);
// where a straight request from the phone to a destination meets the coast (and the wall)
export const crossing = (to: THREE.Vector3) => {
  for (let k = 0.02; k < 1; k += 0.004) {
    const p = PHONE_TOP.clone().lerp(to, k);
    if (!onLand(p.x, p.z)) return { k, p: new V(p.x, Math.min(p.y, WALL_H * 0.62), p.z) };
  }
  return { k: 0.5, p: PHONE_TOP.clone().lerp(to, 0.5) };
};
export const along = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
// requests travel low across the city to the wall, then climb out to sea
export const route = (to: THREE.Vector3) => {
  const c = crossing(to);
  const a = new V(PHONE_TOP.x, PHONE_TOP.y, PHONE_TOP.z);
  const at = (t: number) => (t < 0.5 ? along(a, c.p, t / 0.5) : along(c.p, to, (t - 0.5) / 0.5));
  return { c: c.p, at };
};

// ---------- camera ----------
export type Shot = { pos: THREE.Vector3; target: THREE.Vector3; fov: number };
export const shot = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov = 46): Shot => ({ pos: new V(px, py, pz), target: new V(tx, ty, tz), fov });
const mixShot = (a: Shot, b: Shot, t: number): Shot => ({ pos: a.pos.clone().lerp(b.pos, t), target: a.target.clone().lerp(b.target, t), fov: a.fov + (b.fov - a.fov) * t });
export const path = (f: number, keys: [number, Shot][]): Shot => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, sa] = keys[i];
    const [b, sb] = keys[i + 1];
    if (f <= b) return mixShot(sa, sb, ease((f - a) / (b - a)));
  }
  return keys[keys.length - 1][1];
};
export const makeCamera = (s: Shot) => {
  const c = new THREE.PerspectiveCamera(s.fov, W / H, 0.3, 600);
  c.position.copy(s.pos);
  c.lookAt(s.target);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
};
export type Pt = { x: number; y: number; ok: boolean; depth: number };
export const toScreen = (cam: THREE.PerspectiveCamera, v: THREE.Vector3): Pt => {
  const q = v.clone().project(cam);
  return { x: ((q.x + 1) / 2) * W, y: ((1 - q.y) / 2) * H, ok: q.z < 1, depth: cam.position.distanceTo(v) };
};
const Rig: React.FC<{ s: Shot }> = ({ s }) => {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.fov = s.fov;
    camera.near = 0.3;
    camera.far = 600;
    camera.position.copy(s.pos);
    camera.lookAt(s.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }, [camera, s]);
  return null;
};

// ---------- static geometry ----------
const LAND_GEO = (() => {
  const shape = new THREE.Shape(RING.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ShapeGeometry(shape, 1);
  g.rotateX(-Math.PI / 2);
  return g;
})();
const COAST_LINE = (() => {
  const pts: number[] = [];
  RING.forEach(([x, z], i) => {
    const [x2, z2] = RING[(i + 1) % RING.length];
    if (Math.hypot(x, z) < 120 && Math.hypot(x2, z2) < 120) pts.push(x, 0.03, z, x2, 0.03, z2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return g;
})();
// the wall: a glowing curtain standing on the coastline near Shanghai, as on the globe
const WALL_GEO = (() => {
  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i < RING.length; i++) {
    const [x, z] = RING[i];
    const [x2, z2] = RING[(i + 1) % RING.length];
    if (Math.hypot(x, z) > 90 || Math.hypot(x2, z2) > 90) continue;
    pos.push(x, 0, z, x2, 0, z2, x2, WALL_H, z2, x, 0, z, x2, WALL_H, z2, x, WALL_H, z);
    uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
})();
const WALL_TOP = (() => {
  const pts: number[] = [];
  RING.forEach(([x, z], i) => {
    const [x2, z2] = RING[(i + 1) % RING.length];
    if (Math.hypot(x, z) < 90 && Math.hypot(x2, z2) < 90) pts.push(x, WALL_H, z, x2, WALL_H, z2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return g;
})();
const WALL_TEX = (() => {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 128, 0, 0);
  gr.addColorStop(0, "rgba(255,77,77,0.85)");
  gr.addColorStop(0.7, "rgba(255,77,77,0.25)");
  gr.addColorStop(1, "rgba(255,120,120,0.6)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c);
  return t;
})();
const mtx = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion(), new V(sx, sy, sz));
// the city: low blocks and warm lights, only on land, thickest around the centre
const CITY = (() => {
  const blocks: THREE.Matrix4[] = [];
  const lights: THREE.Matrix4[] = [];
  for (let i = 0; i < 2600; i++) {
    const r = Math.pow(random(`cr${i}`), 0.75) * 15;
    const a = random(`ca${i}`) * Math.PI * 2;
    const x = Math.cos(a) * r - 1;
    const z = Math.sin(a) * r;
    if (!onLand(x, z) || Math.hypot(x - PHONE_AT.x, z - PHONE_AT.z) < 2.2) continue;
    if (i % 3 === 0 && blocks.length < 520) {
      const h = 0.08 + Math.pow(random(`ch${i}`), 3) * (r < 5 ? 1.1 : 0.4);
      blocks.push(mtx(x, h / 2, z, 0.26, h, 0.26));
    } else lights.push(mtx(x, 0.05, z, 0.09, 0.06, 0.09));
  }
  return { blocks, lights };
})();
const Instanced: React.FC<{ mats: THREE.Matrix4[]; children: React.ReactNode; geo?: React.ReactNode }> = ({ mats, children, geo }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    mats.forEach((x, i) => m.setMatrixAt(i, x));
    m.instanceMatrix.needsUpdate = true;
  }, [mats]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, mats.length]}>
      {geo ?? <boxGeometry args={[1, 1, 1]} />}
      {children}
    </instancedMesh>
  );
};
const GLOW_TEX = (() => {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.35, "rgba(255,255,255,0.45)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
export const Glow: React.FC<{ at: THREE.Vector3; color: string; size: number; o?: number }> = ({ at, color, size, o = 1 }) =>
  o > 0.01 ? (
    <sprite position={at} scale={[size, size, 1]}>
      <spriteMaterial map={GLOW_TEX ?? undefined} color={color} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  ) : null;

// a glowing cable, drawn from a towards b up to k
export const Beam: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; color: string; k?: number; width?: number; o?: number }> = ({ a, b, color, k = 1, width = 0.08, o = 1 }) => {
  if (k <= 0.001 || o <= 0.01) return null;
  const end = a.clone().lerp(b, k);
  const mid = a.clone().add(end).multiplyScalar(0.5);
  const len = a.distanceTo(end);
  const q = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), end.clone().sub(a).normalize());
  return (
    <group position={mid} quaternion={q}>
      <mesh>
        <cylinderGeometry args={[width, width, len, 8]} />
        <meshBasicMaterial color={color} transparent opacity={o} toneMapped={false} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[width * 3, width * 3, len, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.15 * o} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
};
// a request as a glowing capsule, pointing along its direction of travel
export const Capsule: React.FC<{ at: THREE.Vector3; dir?: THREE.Vector3; color?: string; o?: number; static?: number }> = ({ at, dir = new V(1, 0, 0), color = "#FFFFFF", o = 1, static: noise = 0 }) => {
  if (o < 0.01) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), dir.clone().normalize());
  return (
    <group position={at}>
      <mesh quaternion={q} rotation={noise ? [noise, noise * 2, 0] : undefined}>
        <capsuleGeometry args={[0.3, 0.9, 6, 12]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={noise ? 0.4 : 1} transparent opacity={o} wireframe={noise > 0} />
      </mesh>
      <Glow at={new V(0, 0, 0)} color={color} size={2.8} o={0.6 * o} />
    </group>
  );
};
// a scanner ring around the cable at the coast
export const Scanner: React.FC<{ at: THREE.Vector3; dir: THREE.Vector3; color: string; spin: number; o?: number }> = ({ at, dir, color, spin, o = 1 }) => {
  if (o < 0.01) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(new V(0, 0, 1), dir.clone().normalize());
  return (
    <group position={at} quaternion={q}>
      <mesh rotation={[0, 0, spin]}>
        <torusGeometry args={[1.05, 0.07, 10, 48, Math.PI * 1.6]} />
        <meshBasicMaterial color={color} transparent opacity={o} toneMapped={false} />
      </mesh>
      <mesh rotation={[0, 0, -spin * 1.4]}>
        <torusGeometry args={[1.35, 0.03, 8, 48, Math.PI * 0.9]} />
        <meshBasicMaterial color={color} transparent opacity={0.7 * o} toneMapped={false} />
      </mesh>
      <Glow at={new V(0, 0, 0)} color={color} size={4} o={0.35 * o} />
    </group>
  );
};

// ---------- Adam's phone: the burgundy iPhone from the opening, still on Instagram ----------
export type ScreenMode = "loading" | "reset";
export const AdamPhone: React.FC<{ t: number; mode: ScreenMode }> = ({ t, mode }) => {
  const canvas = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = IG_SW;
    cv.height = IG_SH;
    return cv;
  }, []);
  const tex = useMemo(() => {
    const x = new THREE.CanvasTexture(canvas);
    x.colorSpace = THREE.SRGBColorSpace;
    return x;
  }, [canvas]);
  const c = canvas.getContext("2d")!;
  drawIgScreen(c, 120 + t);
  if (mode === "reset") {
    c.fillStyle = "rgba(0,0,0,0.55)";
    c.fillRect(0, 0, IG_SW, IG_SH);
    c.fillStyle = "rgba(245,246,250,0.96)";
    c.beginPath();
    c.roundRect(60, 560, IG_SW - 120, 170, 28);
    c.fill();
    c.fillStyle = "#0B1020";
    c.font = `700 40px ${DISPLAY}`;
    c.textAlign = "center";
    c.fillText("Connection reset", IG_SW / 2, 640);
    c.fillStyle = "#4A5468";
    c.font = `500 28px ${DISPLAY}`;
    c.fillText("Try again", IG_SW / 2, 690);
  }
  tex.needsUpdate = true;
  return (
    <group position={[PHONE_AT.x, 2.2, PHONE_AT.z]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 0, -0.1]}>
        <boxGeometry args={[2.15, 4.4, 0.22]} />
        <meshStandardMaterial color="#5E1626" metalness={0.8} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[2.0, 4.25]} />
        <meshBasicMaterial color="#05070B" />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[1.9, 4.12]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
};

// ---------- the stage ----------
export const CoastStage: React.FC<{ s: Shot; f: number; wall?: number; children?: React.ReactNode }> = ({ s, f, wall = 1, children }) => (
  <ThreeCanvas width={W} height={H}>
    <color attach="background" args={["#04070F"]} />
    <fog attach="fog" args={["#04070F", 50, 130]} />
    <Rig s={s} />
    <ambientLight intensity={0.6} />
    <hemisphereLight args={["#9DB4FF", "#02040A", 0.8]} />
    <directionalLight position={[-30, 50, 20]} intensity={1.2} />
    {/* the sea, with long faint swell lines */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
      <planeGeometry args={[600, 600]} />
      <meshStandardMaterial color="#061226" roughness={0.35} metalness={0.4} />
    </mesh>
    {/* the land */}
    <mesh geometry={LAND_GEO} position={[0, 0.01, 0]}>
      <meshStandardMaterial color="#121A2C" roughness={0.9} />
    </mesh>
    <lineSegments geometry={COAST_LINE}>
      <lineBasicMaterial color="#4B6BA8" />
    </lineSegments>
    <Instanced mats={CITY.blocks}>
      <meshStandardMaterial color="#26324D" emissive="#3A4A70" emissiveIntensity={0.25} roughness={0.7} />
    </Instanced>
    <Instanced mats={CITY.lights}>
      <meshBasicMaterial color="#FFE8C8" toneMapped={false} />
    </Instanced>
    {/* the wall on the coastline */}
    <mesh geometry={WALL_GEO}>
      <meshBasicMaterial map={WALL_TEX ?? undefined} transparent opacity={0.42 * wall + 0.08 * Math.sin(f / 9) * wall} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
    <lineSegments geometry={WALL_TOP}>
      <lineBasicMaterial color="#FF9A9A" transparent opacity={wall} />
    </lineSegments>
    {/* the services' beacons out at sea, and a DNS resolver outside the wall */}
    {[...BEACONS.map((b) => b.at), DNS_AT].map((p, i) => (
      <group key={i}>
        <mesh position={[p.x, p.y / 2 - 0.4, p.z]}>
          <cylinderGeometry args={[0.06, 0.06, p.y - 0.8, 8]} />
          <meshBasicMaterial color="#8FB4FF" transparent opacity={0.7} toneMapped={false} />
        </mesh>
        <mesh position={[p.x, 0.02, p.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.6, 0.75, 40]} />
          <meshBasicMaterial color="#8FB4FF" transparent opacity={0.5} />
        </mesh>
      </group>
    ))}
    {children}
  </ThreeCanvas>
);

// ---------- DOM pieces ----------
// the service at the top of its beacon: a round holographic disc with the official mark
export const Beacon: React.FC<{ name: string; p: Pt; blocked?: boolean; o?: number }> = ({ name, p, blocked = true, o = 1 }) => {
  if (!p.ok || o < 0.01) return null;
  const s = Math.max(96, Math.min(200, 5200 / p.depth));
  const logo =
    name === "instagram" ? (
      <svg width={s * 0.5} height={s * 0.5} viewBox="0 0 100 100">
        <defs>
          <radialGradient id="igb" cx="15%" cy="105%" r="145%">
            {IG_GRADIENT.map((c, i) => (
              <stop key={c} offset={`${(i / (IG_GRADIENT.length - 1)) * 100}%`} stopColor={c} />
            ))}
          </radialGradient>
        </defs>
        <rect width={100} height={100} rx={23} fill="url(#igb)" />
        <g transform={`translate(20 20) scale(${60 / IG_GLYPH_VB})`}>
          <path d={IG_GLYPH} fill="#FFFFFF" />
        </g>
      </svg>
    ) : (
      <svg width={s * 0.5} height={s * 0.5} viewBox={`0 0 ${LOGOS[name].w} ${LOGOS[name].h}`} dangerouslySetInnerHTML={{ __html: LOGOS[name].body }} />
    );
  return (
    <div style={{ position: "absolute", left: p.x, top: p.y, translate: "-50% -50%", width: s, height: s, opacity: o, borderRadius: "50%", background: "radial-gradient(circle at 50% 40%, rgba(30,44,78,0.95) 0%, rgba(8,12,24,0.95) 70%)", border: `2px solid ${blocked ? "rgba(255,77,77,0.85)" : "rgba(143,180,255,0.7)"}`, boxShadow: blocked ? "0 0 30px rgba(255,77,77,0.45)" : "0 0 30px rgba(143,180,255,0.35)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      {logo}
      {blocked ? <div style={{ position: "absolute", width: s * 1.04, height: 4, background: RED, rotate: "-38deg", borderRadius: 2, boxShadow: `0 0 10px ${RED}` }} /> : null}
    </div>
  );
};

export const kIn = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { ...CL, easing: ease });
