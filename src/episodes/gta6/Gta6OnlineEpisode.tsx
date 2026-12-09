import React, { useLayoutEffect, useMemo, useRef } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, getStaticFiles, interpolate, OffthreadVideo, random, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CaseClosed } from "../../components/CaseClosed";
import { FollowCard } from "../../components/FollowCard";
import { Hud } from "../../components/Hud";
import { BRAND } from "../../brand";
import { PaletteContext, PALETTES } from "../../palettes";
import { DISPLAY, MONO } from "../../theme";
import { shake, slam } from "../worldcup/fx";

// CASE FILE #006 · Why can't GTA 6 players play together yet? Sharding and NAT, in 3D.
// Timed to a natural read of the script; re-timed to the voiceover once it's recorded.

const p = PALETTES.floodlightBlue;
const ACC = p.accent;
const W = 1080;
const H = 1920;
const BG = "#070B16";
const CYAN = "#5EE6FF";
const ORANGE = "#FF8A3D";
const RED = "#FF4D4D";
const GREEN = "#34D399";
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const V = THREE.Vector3;

// scene windows (frames @ 30fps), each overlapping the next by 8 for a soft cut
const S = {
  hook: [0, 430],
  why: [422, 520],
  one: [512, 940],
  many: [932, 1640],
  shard: [1632, 1940],
  lobby: [1932, 2330],
  nat: [2322, 3020],
  strict: [3012, 3410],
  end: [3402, 3770],
  outro: [3762, 3890],
  follow: [3880, 3985],
} as const;
export const GTA6_FRAMES = S.follow[1];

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
  const c = new THREE.PerspectiveCamera(s.fov, W / H, 0.5, 800);
  c.position.copy(s.pos);
  c.lookAt(s.target);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
};
type Pt = { x: number; y: number; ok: boolean };
const toScreen = (cam: THREE.PerspectiveCamera, v: THREE.Vector3): Pt => {
  const q = v.clone().project(cam);
  return { x: ((q.x + 1) / 2) * W, y: ((1 - q.y) / 2) * H, ok: q.z < 1 && Math.abs(q.x) < 1.15 && Math.abs(q.y) < 1.15 };
};
const CameraRig: React.FC<{ s: Shot }> = ({ s }) => {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.fov = s.fov;
    camera.near = 0.5;
    camera.far = 800;
    camera.position.copy(s.pos);
    camera.lookAt(s.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }, [camera, s]);
  return null;
};

const Stage: React.FC<{ s: Shot; children: React.ReactNode; fog?: [number, number] }> = ({ s, children, fog = [70, 300] }) => (
  <ThreeCanvas width={W} height={H} flat>
    <color attach="background" args={[BG]} />
    <fog attach="fog" args={[BG, fog[0], fog[1]]} />
    <CameraRig s={s} />
    <ambientLight intensity={0.7} />
    <hemisphereLight args={["#A8C8FF", "#0A0F1E", 1]} />
    <directionalLight position={[40, 90, 30]} intensity={1.5} />
    <directionalLight position={[-60, 40, -50]} intensity={0.5} color="#6E8BFF" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
      <planeGeometry args={[900, 900]} />
      <meshStandardMaterial color="#0C1426" roughness={1} />
    </mesh>
    <gridHelper args={[900, 180, "#13203A", "#0F172A"]} />
    {children}
  </ThreeCanvas>
);

// ---------- reusable 3D pieces ----------
const Dots: React.FC<{ pts: THREE.Vector3[]; r: number; color: string; opacity?: number; scaleY?: number }> = ({ pts, r, color, opacity = 1, scaleY = 1 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const n = pts.length;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const sc = new V(1, scaleY, 1);
    pts.forEach((v, i) => ref.current!.setMatrixAt(i, m.compose(v, q, sc)));
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, Math.max(1, n)]} frustumCulled={false}>
      <sphereGeometry args={[r, 12, 10]} />
      <meshBasicMaterial color={color} transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1} />
    </instancedMesh>
  );
};

const Lines: React.FC<{ segs: Float32Array; color: string; opacity: number; count?: number }> = ({ segs, color, opacity, count }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(segs.length), 3));
    return g;
  }, [segs.length]);
  useLayoutEffect(() => {
    const a = geo.getAttribute("position") as THREE.BufferAttribute;
    (a.array as Float32Array).set(segs);
    a.needsUpdate = true;
    geo.setDrawRange(0, (count ?? segs.length / 6) * 2);
  });
  return opacity > 0.01 ? (
    <lineSegments geometry={geo} frustumCulled={false}>
      <lineBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </lineSegments>
  ) : null;
};

const segsFor = (pairs: [number, number][], pos: THREE.Vector3[], y = 0) => {
  const a = new Float32Array(pairs.length * 6);
  pairs.forEach(([i, j], k) => {
    a.set([pos[i].x, pos[i].y + y, pos[i].z, pos[j].x, pos[j].y + y, pos[j].z], k * 6);
  });
  return a;
};

const allPairs = (n: number, offset = 0) => {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) out.push([offset + i, offset + j]);
  return out;
};

type Block = { x: number; z: number; w: number; d: number; h: number; c: string };
const city = (seed: string, rMin: number, rMax: number, step = 7, tall = 18): Block[] => {
  const shades = ["#1A2440", "#1E2A4A", "#223054", "#26355C", "#1B2644"];
  const out: Block[] = [];
  for (let gx = -rMax; gx <= rMax; gx += step) {
    for (let gz = -rMax; gz <= rMax; gz += step) {
      const k = `${seed}${gx},${gz}`;
      const x = gx + (random(`x${k}`) - 0.5) * 2;
      const z = gz + (random(`z${k}`) - 0.5) * 2;
      const r = Math.hypot(x, z);
      if (r < rMin || r > rMax || random(`s${k}`) < 0.15) continue;
      const w = 2.5 + random(`w${k}`) * 3;
      const d = 2.5 + random(`d${k}`) * 3;
      const near = Math.max(0, 1 - (r - rMin) / (rMax - rMin));
      out.push({ x, z, w, d, h: 1.5 + random(`h${k}`) * (3 + tall * near), c: shades[Math.floor(random(`c${k}`) * shades.length)] });
    }
  }
  return out;
};
const Blocks: React.FC<{ items: Block[] }> = ({ items }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    items.forEach((b, i) => {
      m.compose(new V(b.x, b.h / 2, b.z), new THREE.Quaternion(), new V(b.w, b.h, b.d));
      ref.current!.setMatrixAt(i, m);
      ref.current!.setColorAt(i, col.set(b.c));
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.85} metalness={0.1} />
    </instancedMesh>
  );
};

const Player: React.FC<{ at: THREE.Vector3; color: string; scale?: number; glow?: boolean }> = ({ at, color, scale = 1, glow }) => (
  <group position={at} scale={scale}>
    <mesh position={[0, 0.75, 0]}>
      <capsuleGeometry args={[0.35, 0.7, 4, 10]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
      <ringGeometry args={[0.55, 0.75, 28]} />
      <meshBasicMaterial color={color} transparent opacity={glow ? 0.9 : 0.5} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  </group>
);

// ---------- 2D overlays ----------
const Tag: React.FC<{ s: Pt; children: React.ReactNode; color?: string; o?: number; size?: number; solid?: boolean }> = ({ s, children, color = ACC, o = 1, size = 30, solid }) =>
  s.ok && o > 0.01 ? (
    <div
      style={{
        position: "absolute",
        left: s.x,
        top: s.y,
        translate: "-50% -100%",
        opacity: o,
        fontFamily: MONO,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: 2,
        color: "#FFFFFF",
        padding: "6px 14px",
        borderRadius: 10,
        background: solid ? color : "rgba(8,12,24,0.88)",
        border: `3px solid ${color}`,
        whiteSpace: "nowrap",
        boxShadow: `0 0 24px ${color}66`,
      }}
    >
      {children}
    </div>
  ) : null;

const Title: React.FC<{ at: number; children: React.ReactNode; top?: number; size?: number; color?: string; sub?: React.ReactNode }> = ({ at, children, top = 300, size = 120, color = "#FFFFFF", sub }) => {
  const f = useCurrentFrame();
  return f >= at ? (
    <div style={{ position: "absolute", top, left: 40, right: 40, textAlign: "center", ...slam(f, at) }}>
      <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: size, lineHeight: 1, color, textShadow: `0 0 50px ${color}88` }}>{children}</div>
      {sub ? <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: 3, color: "#9FB0D0", marginTop: 18 }}>{sub}</div> : null}
    </div>
  ) : null;
};

const Fade: React.FC<{ len: number; children: React.ReactNode; first?: boolean; shakes?: number[] }> = ({ len, children, first, shakes = [] }) => {
  const f = useCurrentFrame();
  const o = Math.min(first ? 1 : interpolate(f, [0, 8], [0, 1], CL), interpolate(f, [len - 8, len], [1, 0], CL));
  const sh = shake(f, shakes, 20);
  return <AbsoluteFill style={{ opacity: o, transform: `translate(${sh.x}px, ${sh.y}px)` }}>{children}</AbsoluteFill>;
};

const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");

// ---------- 1 · 32.5 million players, each on their own ----------
const FIELD = (() => {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < 38; i++) for (let j = 0; j < 38; j++) out.push(new V((i - 18.5) * 2.4 + (random(`fx${i},${j}`) - 0.5) * 0.6, 0.45, (j - 18.5) * 2.4 + (random(`fz${i},${j}`) - 0.5) * 0.6));
  return out;
})();
const DOMES = FIELD.map((v) => new V(v.x, 0, v.z));

// Real gameplay for the opening: drop the user's own capture at public/footage/gta6-intro.mp4
const FOOTAGE = "footage/gta6-intro.mp4";
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const hasFootage = useMemo(() => getStaticFiles().some((x) => x.name === FOOTAGE), []);
  const s = path(f, [
    [0, shot(0, 64, 62, 0, 0, -8, 44)],
    [430, shot(6, 30, 32, 0, 0, -4, 44)],
  ]);
  const count = interpolate(f, [8, 60], [0, 32.5], { ...CL, easing: Easing.out(Easing.cubic) });
  const domes = interpolate(f, [150, 195], [0, 1], { ...CL, easing: ease });
  return (
    <Fade len={S.hook[1] - S.hook[0]} first>
      <Stage s={s}>
        <Dots pts={FIELD} r={0.24} color={CYAN} />
        {domes > 0 ? <Dots pts={DOMES} r={0.95 * domes} color="#7DD3FC" opacity={0.2} scaleY={0.8} /> : null}
      </Stage>
      {hasFootage && f < 178 ? (
        <AbsoluteFill style={{ opacity: interpolate(f, [140, 178], [1, 0], CL), scale: String(interpolate(f, [0, 178], [1.08, 1], CL)) }}>
          <OffthreadVideo src={staticFile(FOOTAGE)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(7,11,22,0.75) 0%, rgba(7,11,22,0.15) 40%, rgba(7,11,22,0) 70%)" }} />
        </AbsoluteFill>
      ) : null}
      <div style={{ position: "absolute", top: 240, left: 0, right: 0, textAlign: "center", ...slam(f, 4, 1.6) }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 150, color: "#FFFFFF", lineHeight: 1, textShadow: `0 0 60px ${ACC}` }}>{count.toFixed(1)} million</div>
        <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: "#9FB0D0", marginTop: 16 }}>COPIES SOLD BEFORE LAUNCH</div>
      </div>
      <div style={{ position: "absolute", top: 560, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 20 }}>
        {f >= 255 ? <div style={{ ...slam(f, 255, 1.8), fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: "#FFFFFF", padding: "10px 20px", borderRadius: 12, border: `3px solid ${CYAN}`, background: "rgba(8,12,24,0.85)" }}>SINGLE-PLAYER</div> : null}
        {f >= 335 ? <div style={{ ...slam(f, 335, 1.8), fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: "#FFFFFF", padding: "10px 20px", borderRadius: 12, border: `3px solid ${RED}`, background: "rgba(8,12,24,0.85)" }}>ONLINE: NO DATE YET</div> : null}
      </div>
    </Fade>
  );
};

// ---------- 2 · so why is online so hard? ----------
const CITY = city("c", 16, 110);
const PLAZA_CITY = city("p", 30, 120);
const Why: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(0, 95, 75, 0, 0, 0, 44)],
    [95, shot(0, 14, 26, 0, 1, 0, 46)],
  ]);
  return (
    <Fade len={S.why[1] - S.why[0]}>
      <Stage s={s}>
        <Blocks items={CITY} />
      </Stage>
      {f >= 12 ? <div style={{ position: "absolute", top: 640, width: "100%", textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 320, color: "#FFFFFF", textShadow: `0 0 70px ${ACC}`, ...slam(f, 12, 2.4) }}>?</div> : null}
    </Fade>
  );
};

// ---------- 3 · one player, then two ----------
const walk = (i: number, t: number, r = 3) => {
  const a = random(`a${i}`) * Math.PI * 2;
  const R = r * (0.4 + random(`r${i}`) * 0.6);
  const cx = Math.cos(a) * R * 1.4;
  const cz = Math.sin(a) * R;
  const w = 0.012 + random(`w${i}`) * 0.02;
  return new V(cx + Math.cos(t * w + i) * 1.6, 0, cz + Math.sin(t * w * 1.3 + i) * 1.6);
};
const Packet: React.FC<{ from: THREE.Vector3; to: THREE.Vector3; t: number; color?: string }> = ({ from, to, t, color = "#FFFFFF" }) =>
  t > 0 && t < 1 ? (
    <mesh position={from.clone().lerp(to, t).add(new V(0, 1.4 + Math.sin(t * Math.PI) * 1.2, 0))}>
      <sphereGeometry args={[0.22, 12, 10]} />
      <meshBasicMaterial color={color} />
    </mesh>
  ) : null;

const One: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(0, 10, 19, 0, 1, 0, 46)],
    [428, shot(-7, 8, 17, 0, 1, 0, 46)],
  ]);
  const a = new V(-2.5 + Math.sin(f / 38) * 2, 0, Math.cos(f / 38) * 1.6);
  const b = new V(3 + Math.cos(f / 45) * 1.2, 0, -1 + Math.sin(f / 45) * 1.2);
  const bIn = interpolate(f, [150, 170], [0, 1], { ...CL, easing: Easing.out(Easing.back(2)) });
  const cam = makeCamera(s);
  const ab = f >= 170 ? ((f - 170) % 26) / 26 : 0;
  const ba = f >= 330 ? ((f - 330 + 13) % 26) / 26 : 0;
  return (
    <Fade len={S.one[1] - S.one[0]}>
      <Stage s={s}>
        <Blocks items={PLAZA_CITY} />
        <Player at={a} color={CYAN} glow />
        {bIn > 0 ? <Player at={b} color={ORANGE} scale={bIn} /> : null}
        {f >= 170 ? <Packet from={a} to={b} t={ab} /> : null}
        {f >= 330 ? <Packet from={b} to={a} t={ba} color={ORANGE} /> : null}
      </Stage>
      <Tag s={toScreen(cam, a.clone().add(new V(0, 2.2, 0)))} color={CYAN} o={interpolate(f, [8, 20], [0, 1], CL)}>
        YOU · {(a.x * 10).toFixed(0)}, {(a.z * 10).toFixed(0)}
      </Tag>
      <Tag s={toScreen(cam, b.clone().add(new V(0, 2.2, 0)))} color={ORANGE} o={bIn}>
        PLAYER 2
      </Tag>
      {f >= 330 ? (
        <div style={{ position: "absolute", bottom: 330, width: "100%", textAlign: "center", ...slam(f, 330, 1.6) }}>
          <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 46, color: "#FFFFFF", padding: "12px 26px", borderRadius: 16, background: "rgba(8,12,24,0.88)", border: `3px solid ${GREEN}` }}>2 players · 2 messages</span>
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 4 · thirty players, then a thousand ----------
const PAIRS30 = allPairs(30);
const BIG = (() => {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < 990; i++) out.push(new V((random(`bx${i}`) - 0.5) * 120, 0.4, (random(`bz${i}`) - 0.5) * 120));
  return out;
})();
const BIG_PAIRS = (() => {
  const out: [number, number][] = [];
  for (let k = 0; k < 4500; k++) out.push([Math.floor(random(`p${k}`) * 990), Math.floor(random(`q${k}`) * 990)]);
  return out;
})();
const BIG_SEGS = segsFor(BIG_PAIRS, BIG);
const CUT = 360;

const Many: React.FC = () => {
  const f = useCurrentFrame();
  const lag = f > 540 ? f - (f % 5) : f; // the picture starts to stutter when it's overloaded
  const small = f < CUT;
  const s = small
    ? path(f, [
        [0, shot(0, 12, 22, 0, 0.5, 0, 48)],
        [CUT, shot(10, 16, 20, 0, 0.5, 0, 48)],
      ])
    : path(lag, [
        [CUT, shot(0, 60, 60, 0, 0, 0, 48)],
        [CUT + 140, shot(0, 115, 95, 0, 0, 0, 48)],
      ]);
  const pos = PAIRS30.length ? Array.from({ length: 30 }, (_, i) => walk(i, f, 7)) : [];
  const shown = Math.floor(interpolate(f, [40, 160], [0, PAIRS30.length], CL));
  const msgs = Math.round(interpolate(f, [120, 230], [0, 870], { ...CL, easing: Easing.out(Easing.cubic) }));
  const bigMsgs = Math.round(interpolate(f, [CUT + 40, CUT + 160], [0, 999000], { ...CL, easing: Easing.out(Easing.cubic) }));
  const redFlash = f > 540 ? 0.18 + 0.12 * Math.sin(f * 0.9) : 0;
  return (
    <Fade len={S.many[1] - S.many[0]} shakes={[CUT, 540, 575, 610]}>
      <Stage s={s}>
        {small ? (
          <>
            <Blocks items={PLAZA_CITY} />
            {pos.map((v, i) => (
              <Player key={i} at={v} color={i === 0 ? CYAN : "#9FC4FF"} scale={interpolate(f, [i, i + 12], [0, 1], { ...CL, easing: Easing.out(Easing.back(2)) })} glow={i === 0} />
            ))}
            <Lines segs={segsFor(PAIRS30, pos, 1.2)} count={shown} color="#BFE6FF" opacity={0.55} />
            {f >= 230
              ? PAIRS30.filter((_, k) => k % 3 === 0).map(([i, j], k) => {
                  const t = ((f + k * 7) % 30) / 30;
                  return <Packet key={k} from={pos[i]} to={pos[j]} t={t} />;
                })
              : null}
          </>
        ) : (
          <>
            <Dots pts={BIG} r={0.55} color="#9FC4FF" />
            <Lines segs={BIG_SEGS} color={RED} opacity={interpolate(f, [CUT + 20, CUT + 140], [0, 0.35], CL)} count={Math.floor(interpolate(lag, [CUT + 20, CUT + 160], [0, BIG_PAIRS.length], CL))} />
          </>
        )}
      </Stage>
      {small && f >= 40 ? (
        <div style={{ position: "absolute", top: 280, width: "100%", textAlign: "center", ...slam(f, 40, 1.6) }}>
          <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: "#9FB0D0" }}>30 PLAYERS</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 140, color: "#FFFFFF", lineHeight: 1.05 }}>{fmt(msgs)}</div>
          <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: "#9FB0D0" }}>MESSAGES · ONE UPDATE</div>
        </div>
      ) : null}
      {!small ? (
        <div style={{ position: "absolute", top: 280, width: "100%", textAlign: "center", ...slam(f, CUT + 6, 1.6) }}>
          <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: "#9FB0D0" }}>1,000 PLAYERS</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 140, color: RED, lineHeight: 1.05, textShadow: `0 0 60px ${RED}` }}>{fmt(bigMsgs)}</div>
          <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: "#9FB0D0" }}>MESSAGES · ONE UPDATE</div>
        </div>
      ) : null}
      {redFlash > 0 ? <AbsoluteFill style={{ background: `radial-gradient(circle, transparent 35%, ${RED})`, opacity: redFlash }} /> : null}
      {f === CUT || f === CUT + 1 ? <AbsoluteFill style={{ backgroundColor: "#FFFFFF", opacity: 0.35 }} /> : null}
    </Fade>
  );
};

// ---------- 5 · sharding: small groups that only talk to themselves ----------
const CLUSTERS = (() => {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (out.length < 33) out.push(new V((i - 2.5) * 19, 0, (j - 2.5) * 19));
  return out;
})();
const HOME = BIG.map((_, i) => {
  const c = CLUSTERS[Math.floor(i / 30)];
  const a = random(`ca${i}`) * Math.PI * 2;
  const r = Math.sqrt(random(`cr${i}`)) * 4.2;
  return new V(c.x + Math.cos(a) * r, 0.4, c.z + Math.sin(a) * r);
});
const SHARD_PAIRS = CLUSTERS.flatMap((_, c) => allPairs(30, c * 30));
const SHARD_SEGS = segsFor(SHARD_PAIRS, HOME, 0.2);

const Shard: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(0, 115, 95, 0, 0, 0, 48)],
    [300, shot(0, 92, 70, 0, 0, 0, 48)],
  ]);
  const t = interpolate(f, [55, 150], [0, 1], { ...CL, easing: ease });
  const pos = BIG.map((v, i) => v.clone().lerp(HOME[i], t));
  const domes = interpolate(f, [130, 175], [0, 1], { ...CL, easing: Easing.out(Easing.back(1.6)) });
  return (
    <Fade len={S.shard[1] - S.shard[0]}>
      <Stage s={s}>
        <Dots pts={pos} r={0.55} color="#9FC4FF" />
        <Lines segs={BIG_SEGS} color={RED} opacity={interpolate(f, [0, 40], [0.35, 0], CL)} />
        <Lines segs={SHARD_SEGS} color={CYAN} opacity={interpolate(f, [150, 200], [0, 0.4], CL)} />
        {domes > 0 ? <Dots pts={CLUSTERS} r={6.2 * domes} color="#7DD3FC" opacity={0.16} scaleY={0.55} /> : null}
      </Stage>
      <Title at={222} top={300} size={130} color={CYAN} sub="SMALL GROUPS · EACH ONE ONLY TALKS TO ITSELF">
        SHARDING
      </Title>
    </Fade>
  );
};

// ---------- 6 · a GTA Online lobby: 30 players ----------
const LA = 14;
const LB = 15;
const Lobby: React.FC = () => {
  const f = useCurrentFrame();
  const ca = CLUSTERS[LA];
  const cb = CLUSTERS[LB];
  const mid = ca.clone().lerp(cb, 0.5);
  const s = path(f, [
    [0, shot(0, 92, 70, 0, 0, 0, 48)],
    [70, shot(mid.x + 4, 34, mid.z + 34, mid.x, 0, mid.z - 1, 46)],
    [398, shot(mid.x + 9, 30, mid.z + 31, mid.x, 0, mid.z - 1, 46)],
  ]);
  const cam = makeCamera(s);
  const you = HOME[LA * 30 + 3];
  const mate = HOME[LB * 30 + 7];
  const jump = interpolate(f, [285, 345], [0, 1], { ...CL, easing: ease });
  const youNow = you.clone().lerp(mate.clone().add(new V(1.2, 0, 0.6)), jump).add(new V(0, Math.sin(jump * Math.PI) * 7, 0));
  // a message from the other lobby that never arrives
  const stray = interpolate(f, [150, 210], [0, 1], CL);
  const strayPos = cb.clone().lerp(ca, stray * 0.62).add(new V(0, 1.5, 0));
  const blocked = f >= 210 && f < 240;
  return (
    <Fade len={S.lobby[1] - S.lobby[0]}>
      <Stage s={s}>
        <Dots pts={HOME} r={0.55} color="#9FC4FF" />
        <Lines segs={SHARD_SEGS} color={CYAN} opacity={0.4} />
        <Dots pts={CLUSTERS} r={6.2} color="#7DD3FC" opacity={0.16} scaleY={0.55} />
        <mesh position={youNow.clone().add(new V(0, 0.4, 0))}>
          <sphereGeometry args={[1.05, 16, 14]} />
          <meshBasicMaterial color={CYAN} />
        </mesh>
        <mesh position={mate.clone().add(new V(0, 0.4, 0))}>
          <sphereGeometry args={[1.05, 16, 14]} />
          <meshBasicMaterial color={ORANGE} />
        </mesh>
        {f >= 150 && f < 210 ? (
          <mesh position={strayPos}>
            <sphereGeometry args={[0.5, 12, 10]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        ) : null}
        {blocked ? (
          <mesh position={cb.clone().lerp(ca, 0.62).add(new V(0, 1.5, 0))} scale={1 + (f - 210) * 0.08}>
            <sphereGeometry args={[0.9, 16, 12]} />
            <meshBasicMaterial color={RED} transparent opacity={0.8 - (f - 210) * 0.025} />
          </mesh>
        ) : null}
      </Stage>
      <Tag s={toScreen(cam, ca.clone().add(new V(0, 6, 0)))} color={CYAN} o={interpolate(f, [70, 85], [0, 1], CL)} size={34}>
        LOBBY · 30 PLAYERS
      </Tag>
      <Tag s={toScreen(cam, youNow.clone().add(new V(0, 2.4, 0)))} color={CYAN} o={interpolate(f, [235, 250], [0, 1], CL)} solid>
        YOU
      </Tag>
      <Tag s={toScreen(cam, mate.clone().add(new V(0, 2.4, 0)))} color={ORANGE} o={interpolate(f, [245, 260], [0, 1], CL)} solid>
        YOUR MATE
      </Tag>
      {f >= 290 ? (
        <div style={{ position: "absolute", bottom: 320, width: "100%", textAlign: "center", ...slam(f, 290, 1.6) }}>
          <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 44, letterSpacing: 3, color: "#FFFFFF", padding: "12px 26px", borderRadius: 16, background: "rgba(8,12,24,0.88)", border: `3px solid ${CYAN}` }}>JOIN SESSION</span>
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 7 · NAT: one address for the whole house ----------
const ROUTER = new V(3.6, 1.05, -3);
const FAR = new V(-22, 0.6, -27);
const DEVICES: { name: string; ip: string; at: THREE.Vector3; size: [number, number, number]; color: string }[] = [
  { name: "CONSOLE", ip: "192.168.1.10", at: new V(-3.2, 0.5, 1.2), size: [1.4, 0.4, 1.1], color: "#111827" },
  { name: "TV", ip: "192.168.1.11", at: new V(-3.2, 1.9, -3.6), size: [2.8, 1.6, 0.12], color: "#0B1020" },
  { name: "LAPTOP", ip: "192.168.1.12", at: new V(2.4, 1.0, 1.8), size: [1.1, 0.08, 0.75], color: "#AEB6C6" },
  { name: "PHONE", ip: "192.168.1.13", at: new V(0.4, 1.0, -0.6), size: [0.35, 0.05, 0.7], color: "#1F2937" },
];
const PUBLIC_IP = "203.0.113.7"; // an address reserved for examples
const arc = (a: THREE.Vector3, b: THREE.Vector3, t: number, h = 12) => a.clone().lerp(b, t).add(new V(0, Math.sin(t * Math.PI) * h, 0));
const arcSegs = (a: THREE.Vector3, b: THREE.Vector3, h = 12, n = 40) => {
  const out = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const p0 = arc(a, b, i / n, h);
    const p1 = arc(a, b, (i + 1) / n, h);
    out.set([p0.x, p0.y, p0.z, p1.x, p1.y, p1.z], i * 6);
  }
  return out;
};

const House: React.FC<{ f: number; strict?: boolean; scanning?: number }> = ({ f, strict, scanning = -1 }) => {
  const build = interpolate(f, [0, 40], [0, 1], { ...CL, easing: Easing.out(Easing.back(1.4)) });
  return (
    <group scale={[1, build, 1]}>
      <mesh position={[0, 0.15, -1]}>
        <boxGeometry args={[12, 0.3, 10]} />
        <meshStandardMaterial color="#1C2540" />
      </mesh>
      <mesh position={[0, 2.2, -6]}>
        <boxGeometry args={[12, 4.4, 0.2]} />
        <meshStandardMaterial color="#26355C" transparent opacity={0.85} />
      </mesh>
      <mesh position={[-6, 2.2, -1]}>
        <boxGeometry args={[0.2, 4.4, 10]} />
        <meshStandardMaterial color="#223054" transparent opacity={0.85} />
      </mesh>
      {/* tables */}
      <mesh position={[2.4, 0.6, 1.8]}>
        <boxGeometry args={[2, 0.8, 1.4]} />
        <meshStandardMaterial color="#334066" />
      </mesh>
      <mesh position={[0.4, 0.6, -0.6]}>
        <boxGeometry args={[1.2, 0.8, 1.2]} />
        <meshStandardMaterial color="#334066" />
      </mesh>
      {DEVICES.map((d, i) => (
        <mesh key={d.name} position={d.at}>
          <boxGeometry args={d.size} />
          <meshStandardMaterial color={d.color} emissive={scanning === i ? (i === 0 ? GREEN : ORANGE) : "#000000"} emissiveIntensity={scanning === i ? 0.9 : 0} />
        </mesh>
      ))}
      <mesh position={[-3.2, 0.72, 1.75]}>
        <boxGeometry args={[1.2, 0.04, 0.04]} />
        <meshBasicMaterial color={CYAN} />
      </mesh>
      {/* router */}
      <mesh position={ROUTER}>
        <boxGeometry args={[1.3, 0.35, 0.9]} />
        <meshStandardMaterial color="#E5E9F2" emissive={strict ? RED : "#000000"} emissiveIntensity={strict ? 0.6 : 0} />
      </mesh>
      {[-0.45, 0.45].map((x) => (
        <mesh key={x} position={[ROUTER.x + x, ROUTER.y + 0.6, ROUTER.z - 0.3]}>
          <cylinderGeometry args={[0.05, 0.05, 1, 8]} />
          <meshStandardMaterial color="#C8CFDD" />
        </mesh>
      ))}
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[ROUTER.x - 0.3 + k * 0.3, ROUTER.y + 0.05, ROUTER.z + 0.46]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshBasicMaterial color={(f + k * 7) % 20 < 10 ? GREEN : "#0E3B2A"} />
        </mesh>
      ))}
    </group>
  );
};
const lanSegs = (() => {
  const out = new Float32Array(DEVICES.length * 6);
  DEVICES.forEach((d, i) => out.set([d.at.x, d.at.y, d.at.z, ROUTER.x, ROUTER.y, ROUTER.z], i * 6));
  return out;
})();
const FarConsole: React.FC = () => (
  <group position={FAR}>
    <mesh position={[0, -0.3, 0]}>
      <cylinderGeometry args={[3, 3, 0.4, 32]} />
      <meshStandardMaterial color="#1C2540" />
    </mesh>
    <mesh>
      <boxGeometry args={[1.4, 0.4, 1.1]} />
      <meshStandardMaterial color="#111827" emissive={ORANGE} emissiveIntensity={0.3} />
    </mesh>
  </group>
);

const Nat: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(11, 13, 17, 0, 1, -1.5, 46)],
    [300, shot(12, 12, 16, 0, 1, -1.5, 46)],
    [345, shot(14, 30, 34, -9, 0, -13, 48)],
    [470, shot(14, 30, 34, -9, 0, -13, 48)],
    [540, shot(10, 12, 15, 0, 1, -1.5, 46)],
  ]);
  const cam = makeCamera(s);
  const direct = interpolate(f, [60, 90], [0, 1], CL) * interpolate(f, [150, 175], [1, 0], CL);
  const viaRouter = interpolate(f, [160, 190], [0, 0.8], CL);
  const share = f >= 225 && f < 360;
  const packetT = interpolate(f, [360, 450], [0, 1], { ...CL, easing: ease });
  const scanStep = f >= 455 && f < 540 ? Math.min(3, Math.floor((f - 455) / 20)) : -1;
  const scanOrder = [1, 3, 2, 0];
  const scanning = scanStep >= 0 ? scanOrder[scanStep] : f >= 540 && f < 600 ? 0 : -1;
  const fwd = interpolate(f, [535, 570], [0, 1], CL);
  const console0 = DEVICES[0].at;
  return (
    <Fade len={S.nat[1] - S.nat[0]}>
      <Stage s={s} fog={[90, 320]}>
        <House f={f} scanning={scanning} />
        <FarConsole />
        <Lines segs={lanSegs} color={CYAN} opacity={interpolate(f, [100, 140], [0, share ? 0.9 : 0.45], CL)} />
        <Lines segs={arcSegs(FAR, console0, 14)} color={ORANGE} opacity={direct * 0.9} />
        <Lines segs={arcSegs(FAR, ROUTER, 14)} color={ORANGE} opacity={viaRouter} />
        {packetT > 0 && packetT < 1 ? (
          <mesh position={arc(FAR, ROUTER, packetT, 14)}>
            <sphereGeometry args={[0.45, 14, 12]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        ) : null}
        {fwd > 0 && fwd < 1 ? (
          <mesh position={ROUTER.clone().lerp(console0, fwd).add(new V(0, 0.4, 0))}>
            <sphereGeometry args={[0.35, 14, 12]} />
            <meshBasicMaterial color={GREEN} />
          </mesh>
        ) : null}
      </Stage>
      {DEVICES.map((d, i) => (
        <Tag key={d.name} s={toScreen(cam, d.at.clone().add(new V(0, d.name === "TV" ? 1.2 : 0.9, 0)))} color={scanning === i ? (i === 0 ? GREEN : ORANGE) : CYAN} o={interpolate(f, [45 + i * 12, 60 + i * 12], [0, 1], CL) * interpolate(f, [330, 345, 480, 500], [1, 0, 0, 1], CL)} size={22}>
          {d.name} · {d.ip}
        </Tag>
      ))}
      <Tag s={toScreen(cam, ROUTER.clone().add(new V(0, 1.6, 0)))} color={share ? "#FFFFFF" : ACC} o={interpolate(f, [200, 220], [0, 1], CL)} size={share ? 30 : 24} solid={share}>
        <span style={{ color: share ? BG : "#FFFFFF" }}>ROUTER · {PUBLIC_IP}</span>
      </Tag>
      <Tag s={toScreen(cam, FAR.clone().add(new V(0, 2.5, 0)))} color={ORANGE} o={interpolate(f, [60, 75], [0, 1], CL)} size={24}>
        ANOTHER PLAYER
      </Tag>
      {share ? (
        <div style={{ position: "absolute", bottom: 330, width: "100%", textAlign: "center", ...slam(f, 225, 1.6) }}>
          <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 38, letterSpacing: 2, color: "#FFFFFF", padding: "12px 24px", borderRadius: 16, background: "rgba(8,12,24,0.9)", border: `3px solid ${ACC}` }}>ONE ADDRESS · WHOLE HOUSE</span>
        </div>
      ) : null}
      {f >= 455 && f < 560 ? (
        <Tag s={toScreen(cam, ROUTER.clone().add(new V(0, 3.2, 0)))} color={ORANGE} size={30} solid>
          WHICH DEVICE?
        </Tag>
      ) : null}
      <Title at={578} top={280} size={170} color={ACC} sub="NETWORK ADDRESS TRANSLATION">
        NAT
      </Title>
    </Fade>
  );
};

// ---------- 8 · strict NAT ----------
const Strict: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(14, 22, 28, -6, 0, -10, 48)],
    [160, shot(14, 24, 30, -7, 0, -11, 48)],
  ]);
  const bounces = [10, 55, 100];
  return (
    <Fade len={S.strict[1] - S.strict[0]}>
      <Stage s={s} fog={[90, 320]}>
        <House f={100} strict />
        <FarConsole />
        <Lines segs={arcSegs(FAR, ROUTER, 14)} color={ORANGE} opacity={0.6} />
        <mesh position={ROUTER.clone().add(new V(-1.4, 1.4, -1.2))} rotation={[0, Math.PI / 4, 0]}>
          <planeGeometry args={[3.2, 3]} />
          <meshBasicMaterial color={RED} transparent opacity={0.35 + 0.1 * Math.sin(f / 4)} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        {bounces.map((b) => {
          const t = (f - b) / 40;
          if (t < 0 || t > 1.4) return null;
          const along = t < 1 ? t * 0.93 : 0.93 - (t - 1) * 1.2;
          return (
            <mesh key={b} position={arc(FAR, ROUTER, along, 14)}>
              <sphereGeometry args={[0.45, 14, 12]} />
              <meshBasicMaterial color={t < 1 ? "#FFFFFF" : RED} />
            </mesh>
          );
        })}
      </Stage>
      <Title at={6} top={280} size={120} color={RED}>
        STRICT
      </Title>
      {f >= 165 ? (
        <div style={{ position: "absolute", top: 1120, left: 90, right: 90, display: "flex", flexDirection: "column", gap: 26 }}>
          {[
            { a: "STRICT", b: "OPEN", ok: true, at: 165 },
            { a: "STRICT", b: "STRICT", ok: false, at: 215 },
          ].map((r) =>
            f >= r.at ? (
              <div key={r.b} style={{ ...slam(f, r.at, 1.5), display: "flex", alignItems: "center", justifyContent: "space-between", padding: "22px 30px", borderRadius: 22, background: "rgba(8,12,24,0.92)", border: `3px solid ${r.ok ? GREEN : RED}` }}>
                <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 44, color: "#FFFFFF" }}>
                  {r.a} <span style={{ color: "#6B7A99" }}>+</span> {r.b}
                </span>
                <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, color: r.ok ? GREEN : RED }}>{r.ok ? "✓" : "✗"}</span>
              </div>
            ) : null,
          )}
          <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 2, color: "#7D8BAA", textAlign: "center", opacity: interpolate(f, [235, 255], [0, 1], CL) }}>SOURCE: ROCKSTAR GAMES SUPPORT</div>
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 9 · millions of consoles agreeing on one world ----------
const CROWD = (() => {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < 2600; i++) {
    const a = random(`ma${i}`) * Math.PI * 2;
    const r = 6 + Math.sqrt(random(`mr${i}`)) * 120;
    out.push(new V(Math.cos(a) * r, 0.5, Math.sin(a) * r));
  }
  return out;
})();
const CROWD_PAIRS = (() => {
  const out: [number, number][] = [];
  for (let k = 0; k < 2200; k++) out.push([Math.floor(random(`m${k}`) * 2600), Math.floor(random(`n${k}`) * 2600)]);
  return out;
})();
const CROWD_SEGS = segsFor(CROWD_PAIRS, CROWD, 0.3);
const END_CITY = city("e", 8, 140, 8, 26);

const End: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(0, 22, 40, 0, 2, 0, 46)],
    [360, shot(-30, 120, 110, 0, 0, 0, 46)],
  ]);
  return (
    <Fade len={S.end[1] - S.end[0]}>
      <Stage s={s} fog={[80, 360]}>
        <Blocks items={END_CITY} />
        <Dots pts={CROWD} r={0.45} color={CYAN} />
        <Lines segs={CROWD_SEGS} color="#BFE6FF" opacity={0.12 + 0.08 * Math.sin(f / 6)} count={Math.floor(interpolate(f, [0, 200], [200, CROWD_PAIRS.length], CL))} />
      </Stage>
      {f >= 230 ? (
        <div style={{ position: "absolute", top: 300, left: 60, right: 60, textAlign: "center", ...slam(f, 230, 1.6) }}>
          <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: "#9FB0D0" }}>GTA 6 ONLINE</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 92, color: "#FFFFFF", lineHeight: 1.05, marginTop: 10 }}>
            one world,
            <br />
            <span style={{ color: CYAN }}>millions of consoles</span>
          </div>
        </div>
      ) : null}
    </Fade>
  );
};

const Outro: React.FC = () => (
  <Fade len={S.outro[1] - S.outro[0]}>
    <CaseClosed accent={ACC} next={<>What actually happens when you <span style={{ color: ACC }}>tap your card</span></>} disclaimer="Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive." />
  </Fade>
);

const SCENES: [keyof typeof S, React.FC][] = [
  ["hook", Hook],
  ["why", Why],
  ["one", One],
  ["many", Many],
  ["shard", Shard],
  ["lobby", Lobby],
  ["nat", Nat],
  ["strict", Strict],
  ["end", End],
  ["outro", Outro],
];

export const Gta6OnlineEpisode: React.FC<{ handle?: string }> = ({ handle = BRAND.handle }) => (
  <PaletteContext.Provider value={p}>
    <AbsoluteFill style={{ backgroundColor: BG }}>
      {SCENES.map(([name, Scene]) => (
        <Sequence key={name} name={name} from={S[name][0]} durationInFrames={S[name][1] - S[name][0]} premountFor={20}>
          <Scene />
        </Sequence>
      ))}
      <Sequence name="follow" from={S.follow[0]} durationInFrames={S.follow[1] - S.follow[0]}>
        <FollowCard handle={handle} />
      </Sequence>
      <Hud caseNo="006" topic="GTA 6 ONLINE" accent={ACC} />
      <Audio
        name="Music bed"
        src={staticFile("audio/music.wav")}
        volume={(fr) => interpolate(fr, [0, 6, GTA6_FRAMES - 45, GTA6_FRAMES], [0, 0.28, 0.28, 0], CL)}
      />
    </AbsoluteFill>
  </PaletteContext.Provider>
);
