import React, { useLayoutEffect, useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Easing, interpolate, random } from "remotion";
import { DISPLAY, MONO } from "../../theme";
import { IG_GLYPH, IG_GLYPH_VB, IG_GRADIENT } from "./instagram";
import { LOGOS } from "./logos";

// The network city for "Four ways China says no": a dark grid, blocks for buildings, Adam's phone,
// a long wall of firewall racks along the border, and the services beyond it.
// Static geometry is built once; everything that moves is driven by the frame number.

export const W = 1080;
export const H = 1920;
export const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const V = THREE.Vector3;
export const CYAN = "#22D3EE";
export const RED = "#FF3B5C";
export const ORANGE = "#FF8A3D";
export const GREEN = "#34E07A";
const ease = Easing.bezier(0.45, 0, 0.2, 1);

// ---------- layout ----------
export const PHONE = new V(0, 0, 4.6);
export const PHONE_TOP = new V(0, 2.3, 3.2); // where requests leave the phone
export const WALL_Z = -4;
export const GATE_Z = -1.6;
export const TILES: { name: "google" | "youtube" | "instagram" | "whatsapp"; at: THREE.Vector3 }[] = [
  { name: "google", at: new V(-8.4, 4.6, -9) },
  { name: "youtube", at: new V(-2.8, 4.6, -9) },
  { name: "instagram", at: new V(2.8, 4.6, -9) },
  { name: "whatsapp", at: new V(8.4, 4.6, -9) },
];
export const IG = TILES[2].at;
export const DNS_AT = new V(9.5, 2.2, -10);

// ---------- camera ----------
export type Shot = { pos: THREE.Vector3; target: THREE.Vector3; fov: number };
export const shot = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov = 42): Shot => ({ pos: new V(px, py, pz), target: new V(tx, ty, tz), fov });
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
  const c = new THREE.PerspectiveCamera(s.fov, W / H, 0.3, 400);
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
    camera.far = 400;
    camera.position.copy(s.pos);
    camera.lookAt(s.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }, [camera, s]);
  return null;
};

// ---------- static world ----------
const mtx = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion(), new V(sx, sy, sz));
const BLOCKS = (() => {
  const out: THREE.Matrix4[] = [];
  for (let i = 0; i < 420 && out.length < 190; i++) {
    const x = (random(`bx${i}`) - 0.5) * 84;
    const z = -34 + random(`bz${i}`) * 72;
    const w = 1.4 + random(`bw${i}`) * 3;
    const d = 1.4 + random(`bd${i}`) * 3;
    const h = 0.4 + Math.pow(random(`bh${i}`), 1.6) * 4;
    if (Math.abs(x) < 6 && z > -13 && z < 14) continue; // the corridor the requests travel down
    if (Math.abs(z - WALL_Z) < 2.4) continue; // the wall
    if (z < -7 && Math.abs(x) < 12 && z > -14) continue; // under the services
    if (Math.abs(x - DNS_AT.x) < 4 && Math.abs(z - DNS_AT.z) < 4) continue;
    out.push(mtx(x, h / 2, z, w, h, d));
  }
  return out;
})();
const RACKS = (() => {
  const racks: THREE.Matrix4[] = [];
  const leds: THREE.Matrix4[] = [];
  const ledPhase: number[] = [];
  for (let x = -46; x <= 46; x += 1.7) {
    racks.push(mtx(x, 1.4, WALL_Z, 1.6, 2.8, 1.7));
    for (let r = 0; r < 5; r++) {
      if (random(`led${x},${r}`) < 0.45) continue;
      leds.push(mtx(x - 0.5 + random(`lx${x},${r}`) * 1.0, 0.6 + r * 0.45, WALL_Z + 0.87, 0.12, 0.07, 0.02));
      ledPhase.push(random(`lp${x},${r}`));
    }
  }
  return { racks, leds, ledPhase };
})();
const GRID = (() => {
  const g = new THREE.BufferGeometry();
  const pts: number[] = [];
  for (let i = -60; i <= 60; i += 2) {
    pts.push(i, 0.01, -60, i, 0.01, 60);
    pts.push(-60, 0.01, i, 60, 0.01, i);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return g;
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

// soft additive glow sprite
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
  const t = new THREE.CanvasTexture(c);
  return t;
})();
export const Glow: React.FC<{ at: THREE.Vector3; color: string; size: number; o?: number }> = ({ at, color, size, o = 1 }) =>
  o > 0.01 ? (
    <sprite position={at} scale={[size, size, 1]}>
      <spriteMaterial map={GLOW_TEX ?? undefined} color={color} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  ) : null;

// a glowing line between two points, drawn from a to a+(b-a)*k
export const Beam: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; color: string; k?: number; width?: number; o?: number }> = ({ a, b, color, k = 1, width = 0.09, o = 1 }) => {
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
        <cylinderGeometry args={[width * 3.2, width * 3.2, len, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.16 * o} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
};

// a data packet: a small bright block with its own glow
export const Packet: React.FC<{ at: THREE.Vector3; color?: string; o?: number; scale?: number; glitch?: number }> = ({ at, color = "#FFFFFF", o = 1, scale = 1, glitch = 0 }) =>
  o > 0.01 ? (
    <group position={at} scale={scale}>
      <mesh rotation={[0, glitch * 0.6, glitch * 0.3]}>
        <boxGeometry args={[0.9, 0.5, 0.9]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} transparent opacity={o} />
      </mesh>
      <Glow at={new V(0, 0, 0)} color={color} size={3.2} o={0.55 * o} />
    </group>
  ) : null;

// ---------- the phone, with a live screen ----------
const SW = 300;
const SH = 560;
export type ScreenMode = "loading" | "wrong" | "reset" | "blocked" | "idle";
const drawScreen = (c: CanvasRenderingContext2D, url: string, mode: ScreenMode, t: number) => {
  c.fillStyle = "#06121C";
  c.fillRect(0, 0, SW, SH);
  const g = c.createRadialGradient(SW / 2, SH / 2, 10, SW / 2, SH / 2, SH * 0.7);
  g.addColorStop(0, "rgba(34,211,238,0.12)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, SW, SH);
  c.fillStyle = "rgba(255,255,255,0.08)";
  c.beginPath();
  c.roundRect(24, 34, SW - 48, 44, 22);
  c.fill();
  c.fillStyle = "#E6F2F8";
  c.font = `500 22px ${MONO}`;
  c.textAlign = "center";
  c.fillText(url, SW / 2, 63);
  const cx = SW / 2;
  const cy = SH / 2 + 10;
  const col = mode === "loading" ? CYAN : RED;
  if (mode === "reset" || mode === "blocked") {
    c.strokeStyle = RED;
    c.lineWidth = 10;
    c.beginPath();
    c.arc(cx, cy, 58, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(cx - 26, cy - 26);
    c.lineTo(cx + 26, cy + 26);
    c.moveTo(cx + 26, cy - 26);
    c.lineTo(cx - 26, cy + 26);
    c.stroke();
    c.fillStyle = "#FFB3BD";
    c.font = `600 24px ${DISPLAY}`;
    c.fillText(mode === "reset" ? "Connection reset" : "Can't connect", cx, cy + 110);
  } else if (mode !== "idle") {
    c.strokeStyle = "rgba(255,255,255,0.1)";
    c.lineWidth = 10;
    c.beginPath();
    c.arc(cx, cy, 58, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = col;
    c.lineCap = "round";
    const a0 = (t / 9) % (Math.PI * 2);
    c.beginPath();
    c.arc(cx, cy, 58, a0, a0 + Math.PI * 1.25);
    c.stroke();
    c.fillStyle = "#BFD3DC";
    c.font = `500 24px ${DISPLAY}`;
    c.fillText(mode === "wrong" ? "Wrong address…" : "Loading", cx, cy + 110);
  }
};
export const Phone: React.FC<{ url: string; mode: ScreenMode; t: number; o?: number }> = ({ url, mode, t, o = 1 }) => {
  const canvas = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = SW;
    cv.height = SH;
    return cv;
  }, []);
  const tex = useMemo(() => {
    const x = new THREE.CanvasTexture(canvas);
    x.colorSpace = THREE.SRGBColorSpace;
    return x;
  }, [canvas]);
  drawScreen(canvas.getContext("2d")!, url, mode, t);
  tex.needsUpdate = true;
  return (
    <group position={PHONE} rotation={[-1.05, 0, 0]} visible={o > 0.01}>
      <mesh position={[0, 0, -0.18]}>
        <boxGeometry args={[3.3, 6.2, 0.36]} />
        <meshStandardMaterial color="#0E1824" roughness={0.35} metalness={0.4} />
      </mesh>
      {/* the cyan rim */}
      <mesh position={[0, 0, 0.005]}>
        <planeGeometry args={[3.32, 6.22]} />
        <meshBasicMaterial color={CYAN} transparent opacity={0.55} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[3.18, 6.08]} />
        <meshBasicMaterial color="#050A10" />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[3.0, 5.6]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
};

// ---------- the inspection gate (on the path to the wall) ----------
export const Gate: React.FC<{ scan?: number; tint?: string; o?: number }> = ({ scan = -1, tint = ORANGE, o = 1 }) => (
  <group position={[0, 0, GATE_Z]}>
    {[-3.2, 3.2].map((x) => (
      <mesh key={x} position={[x, 2.8, 0]}>
        <boxGeometry args={[0.9, 5.6, 1.1]} />
        <meshStandardMaterial color="#26324C" roughness={0.6} />
      </mesh>
    ))}
    <mesh position={[0, 5.9, 0]}>
      <boxGeometry args={[7.3, 0.8, 1.1]} />
      <meshStandardMaterial color="#26324C" roughness={0.6} />
    </mesh>
    <mesh position={[0, 5.42, 0.56]}>
      <boxGeometry args={[5.6, 0.16, 0.02]} />
      <meshBasicMaterial color={tint} toneMapped={false} transparent opacity={o} />
    </mesh>
    <mesh position={[0, 2.75, 0]}>
      <planeGeometry args={[5.5, 5.3]} />
      <meshBasicMaterial color={tint} transparent opacity={0.07 * o} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
    {scan >= 0 ? (
      <mesh position={[0, 0.3 + scan * 4.9, 0]}>
        <boxGeometry args={[5.5, 0.12, 1.0]} />
        <meshBasicMaterial color={tint} transparent opacity={0.9} toneMapped={false} />
      </mesh>
    ) : null}
  </group>
);

// ---------- the whole stage ----------
export const NetStage: React.FC<{ s: Shot; f: number; children?: React.ReactNode }> = ({ s, f, children }) => (
  <ThreeCanvas width={W} height={H}>
    <color attach="background" args={["#070C17"]} />
    <fog attach="fog" args={["#070C17", 60, 150]} />
    <Rig s={s} />
    <ambientLight intensity={0.75} />
    <hemisphereLight args={["#AFC2FF", "#05070D", 0.9]} />
    <directionalLight position={[-18, 60, 20]} intensity={1.7} />
    <directionalLight position={[30, 20, -30]} intensity={0.35} color="#6E8BFF" />
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[220, 220]} />
      <meshStandardMaterial color="#0C182C" roughness={0.95} />
    </mesh>
    <lineSegments geometry={GRID}>
      <lineBasicMaterial color="#22385E" transparent opacity={0.9} />
    </lineSegments>
    <Instanced mats={BLOCKS}>
      <meshStandardMaterial color="#243049" roughness={0.75} />
    </Instanced>
    <Instanced mats={RACKS.racks}>
      <meshStandardMaterial color="#182235" roughness={0.5} metalness={0.3} />
    </Instanced>
    <Instanced mats={RACKS.leds}>
      <meshBasicMaterial color={CYAN} toneMapped={false} transparent opacity={0.55 + 0.45 * Math.sin(f / 7)} />
    </Instanced>
    {/* the DNS building, outside the wall */}
    <mesh position={[DNS_AT.x, 1.6, DNS_AT.z]}>
      <boxGeometry args={[3.2, 3.2, 3.2]} />
      <meshStandardMaterial color="#1D2840" roughness={0.6} />
    </mesh>
    <mesh position={[DNS_AT.x - 1.2, 4.2, DNS_AT.z + 1.2]}>
      <cylinderGeometry args={[0.07, 0.07, 2.2, 8]} />
      <meshStandardMaterial color="#5E6E8C" />
    </mesh>
    {/* posts under the services */}
    {TILES.map((t) => (
      <mesh key={t.name} position={[t.at.x, t.at.y / 2 - 0.8, t.at.z]}>
        <cylinderGeometry args={[0.05, 0.05, t.at.y - 1.6, 6]} />
        <meshBasicMaterial color="#3A4A68" />
      </mesh>
    ))}
    {children}
  </ThreeCanvas>
);

// where a line from the phone to a point crosses the wall
export const atWall = (to: THREE.Vector3, z = WALL_Z) => {
  const k = (PHONE_TOP.z - z) / (PHONE_TOP.z - to.z);
  return { k, p: PHONE_TOP.clone().lerp(to, k) };
};
export const along = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));

// ---------- DOM pieces ----------
// an app card with the service's official mark; size shrinks with distance
export const AppTile: React.FC<{ name: string; p: Pt; blocked?: boolean; o?: number; scale?: number }> = ({ name, p, blocked = true, o = 1, scale = 1 }) => {
  if (!p.ok || o < 0.01) return null;
  const s = Math.max(110, Math.min(240, 4200 / p.depth)) * scale;
  const logo =
    name === "instagram" ? (
      <svg width={s * 0.56} height={s * 0.56} viewBox="0 0 100 100">
        <defs>
          <radialGradient id="igg" cx="15%" cy="105%" r="145%">
            {IG_GRADIENT.map((c, i) => (
              <stop key={c} offset={`${(i / (IG_GRADIENT.length - 1)) * 100}%`} stopColor={c} />
            ))}
          </radialGradient>
        </defs>
        <rect width={100} height={100} rx={23} fill="url(#igg)" />
        <g transform={`translate(20 20) scale(${60 / IG_GLYPH_VB})`}>
          <path d={IG_GLYPH} fill="#FFFFFF" />
        </g>
      </svg>
    ) : (
      <svg width={s * 0.56} height={s * 0.56} viewBox={`0 0 ${LOGOS[name].w} ${LOGOS[name].h}`} dangerouslySetInnerHTML={{ __html: LOGOS[name].body }} />
    );
  return (
    <div style={{ position: "absolute", left: p.x, top: p.y, translate: "-50% -50%", width: s, height: s * 0.86, opacity: o, borderRadius: s * 0.14, background: "linear-gradient(160deg, #1B2333 0%, #111827 100%)", border: "1.5px solid rgba(160,180,220,0.22)", boxShadow: "0 18px 40px rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      {logo}
      {blocked ? (
        <svg width={s * 0.26} height={s * 0.26} viewBox="0 0 40 40" style={{ position: "absolute", right: -s * 0.06, top: -s * 0.08 }}>
          <circle cx={20} cy={20} r={17} fill="#1A0D14" stroke={RED} strokeWidth={4} />
          <line x1={11} y1={29} x2={29} y2={11} stroke={RED} strokeWidth={4} strokeLinecap="round" />
        </svg>
      ) : null}
    </div>
  );
};

// a label pill pinned to a point in the world
const pillX = (x: number, text: string, size: number) => {
  const half = (text.length * size * 0.56 + 56) / 2;
  return Math.max(24 + half, Math.min(W - 24 - half, x));
};
export const Pill: React.FC<{ p: Pt; text: string; color?: string; dashed?: boolean; o?: number; dy?: number; size?: number }> = ({ p, text, color = CYAN, dashed, o = 1, dy = -70, size = 34 }) =>
  p.ok && o > 0.01 ? (
    <div style={{ position: "absolute", left: pillX(p.x, text, size), top: p.y + dy, translate: "-50% -50%", opacity: o, whiteSpace: "nowrap", fontFamily: DISPLAY, fontWeight: 600, fontSize: size, color: "#EAF6FF", padding: "10px 24px", borderRadius: 999, background: "rgba(10,16,28,0.86)", border: `2.5px ${dashed ? "dashed" : "solid"} ${color}`, boxShadow: `0 0 22px ${color}44` }}>
      {text}
    </div>
  ) : null;

// the route bar at the top: Shanghai · phone — wall ··· world
export type Leg = "idle" | "out" | "blocked" | "inspect" | "through";
export const RouteBar: React.FC<{ leg: Leg; o?: number }> = ({ leg, o = 1 }) => {
  const c1 = leg === "blocked" ? RED : leg === "inspect" ? ORANGE : CYAN;
  const solid1 = leg !== "idle";
  const solid2 = leg === "through";
  return (
    <div style={{ position: "absolute", top: 172, left: 36, right: 36, height: 84, opacity: o, display: "flex", alignItems: "center", gap: 18, padding: "0 28px", borderRadius: 42, background: "rgba(10,16,28,0.88)", border: "1.5px solid rgba(160,180,220,0.18)" }}>
      <div style={{ width: 14, height: 14, borderRadius: 7, background: CYAN, boxShadow: `0 0 12px ${CYAN}` }} />
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 6, color: "#E6EEF8" }}>SHANGHAI</div>
      <div style={{ flex: 1 }} />
      <svg width={560} height={60} viewBox="0 0 560 60">
        <rect x={6} y={8} width={26} height={44} rx={7} fill="none" stroke="#C9D4E6" strokeWidth={3} />
        {solid1 && leg === "blocked" ? (
          <polyline points="46,30 150,30 162,40" fill="none" stroke={c1} strokeWidth={5} strokeLinecap="round" />
        ) : (
          <line x1={46} y1={30} x2={226} y2={30} stroke={solid1 ? c1 : "#5B6B88"} strokeWidth={solid1 ? 5 : 3} strokeDasharray={solid1 ? undefined : "3 9"} strokeLinecap="round" />
        )}
        {leg === "blocked" ? <line x1={176} y1={30} x2={226} y2={30} stroke="#5B6B88" strokeWidth={3} strokeDasharray="3 9" /> : null}
        <rect x={236} y={12} width={64} height={36} rx={8} fill="none" stroke={leg === "inspect" ? ORANGE : "#C9D4E6"} strokeWidth={3} />
        {[0, 1, 2].map((i) => (
          <rect key={i} x={246 + i * 16} y={20} width={10} height={20} rx={2} fill={leg === "inspect" ? ORANGE : "#8FA0BF"} />
        ))}
        <line x1={312} y1={30} x2={492} y2={30} stroke={solid2 ? CYAN : "#5B6B88"} strokeWidth={solid2 ? 5 : 3} strokeDasharray={solid2 ? undefined : "3 9"} />
        <circle cx={524} cy={30} r={22} fill="none" stroke="#C9D4E6" strokeWidth={3} />
        <ellipse cx={524} cy={30} rx={9} ry={22} fill="none" stroke="#C9D4E6" strokeWidth={2.5} />
        <line x1={502} y1={30} x2={546} y2={30} stroke="#C9D4E6" strokeWidth={2.5} />
      </svg>
    </div>
  );
};

// captions in a pill near the bottom, the key word in cyan
export const PillCaption: React.FC<{ words: string[]; isKey: (w: string) => boolean; rise: number; o: number }> = ({ words, isKey, rise, o }) => (
  <div style={{ position: "absolute", top: 1300, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o, translate: `0 ${rise}px` }}>
    <div style={{ maxWidth: 980, padding: "18px 38px 20px", borderRadius: 26, background: "rgba(10,16,28,0.9)", border: "1.5px solid rgba(160,180,220,0.16)", borderTop: `3px solid ${CYAN}88`, boxShadow: "0 20px 50px rgba(0,0,0,0.5)", fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, lineHeight: 1.15, textAlign: "center", color: "#F2F6FB" }}>
      {words.map((w, i) => (
        <span key={i} style={{ color: isKey(w) ? CYAN : "#F2F6FB" }}>
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </div>
  </div>
);

export const kIn = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { ...CL, easing: ease });
