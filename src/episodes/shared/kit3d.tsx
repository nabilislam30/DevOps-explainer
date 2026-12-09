import React, { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { DISPLAY, MONO } from "../../theme";
import { slam } from "../worldcup/fx";

// Shared pieces for the 3D Case Files episodes: camera rig and projection, the reference-style
// overlays (chips, titles, live stat panel), captions built from the script, and a few 3D helpers.

export const W = 1080;
export const H = 1920;
export const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = Easing.bezier(0.45, 0, 0.2, 1);
export const V = THREE.Vector3;
export const C = { cyan: "#5EE6FF", violet: "#8B5CF6", orange: "#FF8A3D", red: "#FF4D4D", green: "#34D399", blue: "#3B82F6", muted: "#9AA6C8" };

// ---------- camera ----------
export type Shot = { pos: THREE.Vector3; target: THREE.Vector3; fov: number };
export const shot = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov = 45): Shot => ({ pos: new V(px, py, pz), target: new V(tx, ty, tz), fov });
export const mixShot = (a: Shot, b: Shot, t: number): Shot => ({ pos: a.pos.clone().lerp(b.pos, t), target: a.target.clone().lerp(b.target, t), fov: a.fov + (b.fov - a.fov) * t });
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
  const c = new THREE.PerspectiveCamera(s.fov, W / H, 0.05, 20000);
  c.position.copy(s.pos);
  c.lookAt(s.target);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
};
export type Pt = { x: number; y: number; ok: boolean };
export const toScreen = (cam: THREE.PerspectiveCamera, v: THREE.Vector3): Pt => {
  const q = v.clone().project(cam);
  return { x: ((q.x + 1) / 2) * W, y: ((1 - q.y) / 2) * H, ok: q.z < 1 && Math.abs(q.x) < 1.1 && Math.abs(q.y) < 1.1 };
};
export const Rig: React.FC<{ s: Shot; exposure?: number }> = ({ s, exposure }) => {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  const gl = useThree((st) => st.gl);
  useLayoutEffect(() => {
    if (exposure !== undefined) gl.toneMappingExposure = exposure;
    camera.fov = s.fov;
    camera.near = 0.05;
    camera.far = 20000;
    camera.position.copy(s.pos);
    camera.lookAt(s.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }, [camera, gl, s, exposure]);
  return null;
};
// soft studio reflections for shiny things (car paint, glass, phones)
export const Env: React.FC<{ intensity?: number }> = () => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = rt.texture;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
    };
  }, [gl, scene]);
  return null;
};

// ---------- 3D helpers ----------
export const Lines: React.FC<{ segs: Float32Array; color: string; opacity: number; dashed?: boolean }> = ({ segs, color, opacity, dashed }) => {
  const ref = React.useRef<THREE.LineSegments>(null);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  useLayoutEffect(() => {
    geo.setAttribute("position", new THREE.BufferAttribute(segs, 3));
    geo.computeBoundingSphere();
    if (dashed) ref.current?.computeLineDistances();
  });
  return opacity > 0.01 ? (
    <lineSegments ref={ref} geometry={geo} frustumCulled={false}>
      {dashed ? <lineDashedMaterial color={color} dashSize={1.2} gapSize={0.8} transparent opacity={opacity} depthWrite={false} /> : <lineBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />}
    </lineSegments>
  ) : null;
};
export const Rack: React.FC<{ at: THREE.Vector3; s?: number; on?: number; color?: string; f: number; seed?: number }> = ({ at, s = 1, on = 1, color = C.cyan, f, seed = 0 }) => (
  <group position={at} scale={s}>
    <mesh>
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

// ---------- 2D overlays ----------
const SAFE = 36;
const textOf = (n: React.ReactNode): string =>
  React.Children.toArray(n)
    .map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : React.isValidElement(c) ? textOf((c.props as { children?: React.ReactNode }).children) : ""))
    .join("");
const keepIn = (x: number, half: number) => Math.min(W - SAFE - half, Math.max(SAFE + half, x));
export const Tag: React.FC<{ s: Pt; children: React.ReactNode; color?: string; o?: number; size?: number; solid?: boolean }> = ({ s, children, color = C.cyan, o = 1, size = 26, solid }) =>
  s.ok && o > 0.01 ? (
    <div style={{ position: "absolute", left: keepIn(s.x, (textOf(children).length * (size * 0.6 + 3) + size * 0.32 + 40) / 2), top: Math.max(SAFE + 60, s.y), translate: "-50% -100%", opacity: o, display: "flex", alignItems: "center", gap: 10, fontFamily: MONO, fontWeight: 700, fontSize: size, letterSpacing: 3, color: solid ? "#0A0E1C" : "#FFFFFF", padding: "7px 14px", borderRadius: 6, background: solid ? color : "rgba(10,12,26,0.85)", border: `1.5px solid ${solid ? color : "rgba(170,180,255,0.35)"}`, whiteSpace: "nowrap", boxShadow: "0 6px 24px rgba(0,0,0,0.4)" }}>
      <span style={{ width: size * 0.32, height: size * 0.32, borderRadius: 99, background: solid ? "#0A0E1C" : color }} />
      {children}
    </div>
  ) : null;
export const Chip: React.FC<{ children: React.ReactNode; color?: string; size?: number }> = ({ children, color = C.cyan, size = 30 }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 12, fontFamily: MONO, fontWeight: 700, fontSize: size, letterSpacing: 4, color: "#FFFFFF", padding: "8px 18px", borderRadius: 6, background: "rgba(10,12,26,0.85)", border: "1.5px solid rgba(170,180,255,0.35)" }}>
    <span style={{ width: 10, height: 10, borderRadius: 99, background: color }} />
    {children}
  </span>
);
export const Pill: React.FC<{ at: number; until?: number; children: React.ReactNode; color: string; top: number }> = ({ at, until = 1e9, children, color, top }) => {
  const f = useCurrentFrame();
  return f >= at && f < until ? (
    <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", ...slam(f, at, 1.8) }}>
      <Chip color={color}>{children}</Chip>
    </div>
  ) : null;
};
export const Title: React.FC<{ at: number; until?: number; children: React.ReactNode; top?: number; size?: number; color?: string; sub?: React.ReactNode; line?: string }> = ({ at, until = 1e9, children, top = 300, size = 120, color = "#FFFFFF", sub, line = C.cyan }) => {
  const f = useCurrentFrame();
  const grow = interpolate(f, [at + 4, at + 16], [0, 1], { ...CL, easing: ease });
  const out = interpolate(f, [until, until + 10], [1, 0], CL);
  return f >= at && out > 0 ? (
    <div style={{ position: "absolute", top, left: 40, right: 40, textAlign: "center", ...slam(f, at), opacity: out }}>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: size, lineHeight: 0.98, letterSpacing: -1, textTransform: "uppercase", color, textShadow: "0 6px 40px rgba(0,0,0,0.7)" }}>{children}</div>
      <div style={{ margin: "22px auto 0", height: 4, width: 300 * grow, background: line }} />
      {sub ? <div style={{ marginTop: 22, opacity: interpolate(f, [at + 10, at + 18], [0, 1], CL) }}><Chip color={line}>{sub}</Chip></div> : null}
    </div>
  ) : null;
};
export const Meter: React.FC<{ label: string; value: string; unit: string; frac: number; color?: string; legend?: [string, string][]; o?: number; warn?: boolean }> = ({ label, value, unit, frac, color = C.cyan, legend, o = 1, warn }) => {
  const f = useCurrentFrame();
  const n = 32;
  const lit = Math.round(Math.min(1, Math.max(0, frac)) * n);
  return o > 0.01 ? (
    <div style={{ position: "absolute", left: 56, top: 190, width: 500, opacity: o, padding: "14px 20px 16px", borderRadius: 10, background: "rgba(10,12,26,0.85)", border: `1.5px solid ${warn ? C.red : "rgba(170,180,255,0.3)"}`, boxShadow: warn ? `0 0 30px rgba(255,77,77,${0.3 + 0.2 * Math.sin(f / 3)})` : "0 10px 30px rgba(0,0,0,0.3)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 21, letterSpacing: 4, color: C.muted, whiteSpace: "nowrap" }}>
        <span>{label}</span>
        <span style={{ color: "#6F7BA0" }}>{unit}</span>
      </div>
      <div style={{ fontFamily: MONO, fontSize: 50, fontWeight: 700, lineHeight: 1.1, marginTop: 4, color: warn ? C.red : "#FFFFFF" }}>{value}</div>
      <div style={{ display: "flex", gap: 3, marginTop: 10 }}>
        {Array.from({ length: n }, (_, i) => (
          <div key={i} style={{ flex: 1, height: 16, borderRadius: 2, background: i < lit ? (warn ? C.red : color) : "rgba(120,130,180,0.18)" }} />
        ))}
      </div>
      {legend ? (
        <div style={{ display: "flex", gap: 18, marginTop: 12, fontFamily: MONO, fontSize: 19, letterSpacing: 2, color: C.muted, whiteSpace: "nowrap" }}>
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
export const Shade: React.FC = () => <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(6,9,18,0.6) 0%, rgba(6,9,18,0) 28%, rgba(6,9,18,0) 66%, rgba(6,9,18,0.55) 100%)" }} />;
export const Fade: React.FC<{ len: number; children: React.ReactNode; first?: boolean }> = ({ len, children, first }) => {
  const f = useCurrentFrame();
  const o = Math.min(first ? 1 : interpolate(f, [0, 8], [0, 1], CL), interpolate(f, [len - 8, len], [1, 0], CL));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};
export const BigWords: React.FC<{ at: number; top: number; lines: [string, number, string?][] }> = ({ at, top, lines }) => {
  const f = useCurrentFrame();
  return f >= at ? (
    <div style={{ position: "absolute", top, left: 40, right: 40, textAlign: "center", textTransform: "uppercase", textShadow: "0 6px 30px rgba(0,0,0,0.65)" }}>
      {lines.map(([t, size, color], i) => (
        <div key={i} style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: size, lineHeight: 1.02, color: color ?? "#FFFFFF", ...slam(f, at + i * 6, size > 100 ? 2 : 1.4) }}>
          {t}
        </div>
      ))}
    </div>
  ) : null;
};

// ---------- captions from the script, timed to the scene windows ----------
export const makeCaptions = <K extends string>(S: Record<K, readonly [number, number]>, script: [K, string][], key: Set<string>, accent = C.cyan) => {
  type Chunk = { from: number; to: number; words: string[] };
  const chunks: Chunk[] = [];
  script.forEach(([scene, text]) => {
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
      chunks.push({ from: Math.round(t), to: Math.round(t + d), words: g });
      t += d;
    });
  });
  const Captions: React.FC = () => {
    const f = useCurrentFrame();
    const c = chunks.find((k) => f >= k.from && f < k.to);
    if (!c) return null;
    const pop = interpolate(f - c.from, [0, 4], [0.9, 1], CL);
    return (
      <div style={{ position: "absolute", top: 1300, left: 60, right: 60, textAlign: "center", scale: String(pop) }}>
        <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 64, lineHeight: 1.15, color: "#FFFFFF", textShadow: "0 4px 18px rgba(0,0,0,0.95), 0 0 3px #000" }}>
          {c.words.map((w, i) => {
            const k = w.toLowerCase().replace(/[.,?:!']/g, "");
            return (
              <span key={i} style={{ color: key.has(k) || key.has(k.replace(/s$/, "")) ? accent : "#FFFFFF" }}>
                {w}
                {i < c.words.length - 1 ? " " : ""}
              </span>
            );
          })}
        </span>
      </div>
    );
  };
  return Captions;
};
