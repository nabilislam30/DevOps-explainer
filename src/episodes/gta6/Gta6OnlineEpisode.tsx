import React, { useLayoutEffect, useMemo } from "react";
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
import { Buildings, canvasTexture, CarFleet, CarState, Crowd, MapGround, Palms, Person, Sky, SkyLook, StreetLights, Sun } from "../city3d/kit";
import { GTA_CITY, GTA_MAP_COLOURS, mapTexture } from "../city3d/city";

// CASE FILE #006 · Why can't GTA 6 players play together yet? Sharding and NAT, set in a realistic
// sunset coastal city. Timed to a natural read of the script; re-timed to the voiceover once recorded.

const p = PALETTES.floodlightBlue;
const ACC = p.accent;
const W = 1080;
const H = 1920;
const CYAN = "#5EE6FF";
const ORANGE = "#FF8A3D";
const RED = "#FF4D4D";
const GREEN = "#34D399";
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const V = THREE.Vector3;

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

// ---------- look ----------
const SKY: SkyLook = { top: "#22356E", mid: "#F09A68", bottom: "#2A2533", sun: [1, 0.07, -0.25], sunColor: "#FFB585" };
const NIGHT: SkyLook = { top: "#0B1330", mid: "#4A3A6A", bottom: "#141522", sun: [1, 0.02, -0.25], sunColor: "#FF8A5A" };
const LOOK = { wall: "#5A5F6E", glass: "#222B3B", lit: ["#F7C98A", "#FBD9A8", "#A9CCF5"], litShare: 0.22 };
const SHIRTS = ["#3B82F6", "#E5E7EB", "#EF4444", "#10B981", "#1F2937", "#F59E0B", "#8B5CF6", "#0EA5E9"];
const LEGS = ["#1F2A44", "#3B3B3B", "#6B5B45", "#2D3748"];
const SKIN = ["#F1C7A3", "#8D5A3B", "#C68E63", "#5C3A26", "#E0AC88"];
const CAR_COLS = ["#B91C1C", "#E5E7EB", "#1F2937", "#6B7280", "#1D4ED8", "#0F766E", "#F5F5F4"];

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
const Rig: React.FC<{ s: Shot; exposure?: number }> = ({ s, exposure = 1.25 }) => {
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

// the city, ready to drop into any scene (optionally copied elsewhere, for the "many copies" shots)
const CityStage: React.FC<{ s: Shot; children?: React.ReactNode; sky?: SkyLook; fog?: [number, number]; sunArea?: number; copies?: THREE.Vector3[]; exposure?: number }> = ({
  s,
  children,
  sky = SKY,
  fog = [500, 3200],
  sunArea = 1100,
  copies = [new V(0, 0, 0)],
  exposure,
}) => {
  const tex = mapTexture(GTA_CITY, GTA_MAP_COLOURS);
  return (
    <ThreeCanvas width={W} height={H} shadows>
      <Rig s={s} exposure={exposure} />
      <Sky look={sky} />
      <fog attach="fog" args={["#B98272", fog[0], fog[1]]} />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={["#F6C3A0", "#2A2C38", 0.9]} />
      <Sun dir={[1, 0.28, -0.3]} color="#FFC69A" intensity={2.6} area={sunArea} center={[s.target.x, 0, s.target.z]} />
      {copies.map((o, i) => (
        <group key={i} position={o}>
          <MapGround texture={tex} size={2200} />
          <Buildings items={GTA_CITY.buildings} tile={26} look={LOOK} seed="vc" glow={0.85} />
          {i === 0 ? <Palms items={GTA_CITY.palms} /> : null}
          {i === 0 ? <StreetLights items={GTA_CITY.lamps} h={9} /> : null}
        </group>
      ))}
      {children}
    </ThreeCanvas>
  );
};

// ---------- small 3D helpers ----------
const Blips: React.FC<{ pts: THREE.Vector3[]; r: number; color: string; opacity?: number }> = ({ pts, r, color, opacity = 1 }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    pts.forEach((v, i) => ref.current!.setMatrixAt(i, m.makeTranslation(v.x, v.y, v.z)));
    ref.current!.count = pts.length;
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, Math.max(1, pts.length)]} frustumCulled={false}>
      <sphereGeometry args={[r, 14, 10]} />
      <meshBasicMaterial color={color} transparent={opacity < 1} opacity={opacity} toneMapped={false} />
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
      <lineBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </lineSegments>
  ) : null;
};
const segsFor = (pairs: [number, number][], pos: THREE.Vector3[], y = 0) => {
  const a = new Float32Array(pairs.length * 6);
  pairs.forEach(([i, j], k) => a.set([pos[i].x, pos[i].y + y, pos[i].z, pos[j].x, pos[j].y + y, pos[j].z], k * 6));
  return a;
};
const allPairs = (n: number, offset = 0) => {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) out.push([offset + i, offset + j]);
  return out;
};
const Glow: React.FC<{ at: THREE.Vector3; r: number; color: string; opacity?: number }> = ({ at, r, color, opacity = 1 }) => (
  <mesh position={at}>
    <sphereGeometry args={[r, 16, 12]} />
    <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} depthWrite={false} />
  </mesh>
);
const Beam: React.FC<{ at: THREE.Vector3; h: number; r: number; color: string; opacity?: number }> = ({ at, h, r, color, opacity = 0.5 }) => (
  <mesh position={[at.x, at.y + h / 2, at.z]}>
    <cylinderGeometry args={[r * 0.35, r, h, 16, 1, true]} />
    <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
  </mesh>
);

// ---------- 2D overlays ----------
const Tag: React.FC<{ s: Pt; children: React.ReactNode; color?: string; o?: number; size?: number; solid?: boolean }> = ({ s, children, color = ACC, o = 1, size = 30, solid }) =>
  s.ok && o > 0.01 ? (
    <div style={{ position: "absolute", left: s.x, top: s.y, translate: "-50% -100%", opacity: o, fontFamily: MONO, fontWeight: 700, fontSize: size, letterSpacing: 2, color: "#FFFFFF", padding: "6px 14px", borderRadius: 10, background: solid ? color : "rgba(8,12,24,0.85)", border: `3px solid ${color}`, whiteSpace: "nowrap", boxShadow: "0 6px 24px rgba(0,0,0,0.5)" }}>
      {children}
    </div>
  ) : null;
const Title: React.FC<{ at: number; children: React.ReactNode; top?: number; size?: number; color?: string; sub?: React.ReactNode }> = ({ at, children, top = 300, size = 120, color = "#FFFFFF", sub }) => {
  const f = useCurrentFrame();
  return f >= at ? (
    <div style={{ position: "absolute", top, left: 40, right: 40, textAlign: "center", ...slam(f, at) }}>
      <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: size, lineHeight: 1, color, textShadow: "0 6px 40px rgba(0,0,0,0.7)" }}>{children}</div>
      {sub ? <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: 3, color: "#E6ECF8", marginTop: 18, textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}>{sub}</div> : null}
    </div>
  ) : null;
};
const Pill: React.FC<{ at: number; children: React.ReactNode; color: string; size?: number }> = ({ at, children, color, size = 34 }) => {
  const f = useCurrentFrame();
  return f >= at ? (
    <div style={{ ...slam(f, at, 1.8), fontFamily: MONO, fontWeight: 700, fontSize: size, letterSpacing: 3, color: "#FFFFFF", padding: "10px 20px", borderRadius: 12, border: `3px solid ${color}`, background: "rgba(8,12,24,0.85)" }}>{children}</div>
  ) : null;
};
const Shade: React.FC = () => <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(6,9,18,0.72) 0%, rgba(6,9,18,0.0) 34%, rgba(6,9,18,0) 70%, rgba(6,9,18,0.55) 100%)" }} />;
const Fade: React.FC<{ len: number; children: React.ReactNode; first?: boolean; shakes?: number[] }> = ({ len, children, first, shakes = [] }) => {
  const f = useCurrentFrame();
  const o = Math.min(first ? 1 : interpolate(f, [0, 8], [0, 1], CL), interpolate(f, [len - 8, len], [1, 0], CL));
  const sh = shake(f, shakes, 20);
  return <AbsoluteFill style={{ opacity: o, transform: `translate(${sh.x}px, ${sh.y}px)` }}>{children}</AbsoluteFill>;
};
const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");

// people walking loops around a point
const walker = (i: number, f: number, cx: number, cz: number, spread: number): Person => {
  const a0 = random(`wa${i}`) * Math.PI * 2;
  const r = spread * (0.35 + random(`wr${i}`) * 0.65);
  const sp = (0.006 + random(`ws${i}`) * 0.006) * (random(`wd${i}`) < 0.5 ? 1 : -1);
  const a = a0 + f * sp;
  const p = new V(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r);
  const yaw = Math.atan2(-Math.sin(a) * Math.sign(sp), Math.cos(a) * Math.sign(sp));
  return { p, yaw, phase: f * 0.32 + i, walk: 1, shirt: SHIRTS[i % SHIRTS.length], legs: LEGS[i % LEGS.length], skin: SKIN[i % SKIN.length] };
};
// traffic on the avenue next to the plaza
const traffic = (f: number, n = 10): CarState[] =>
  Array.from({ length: n }, (_, i) => {
    const dir = i % 2 ? 1 : -1;
    const x = ((((i * 53 + f * 0.9 * dir) % 420) + 420) % 420) - 210;
    return { p: new V(x, 0, dir * 3.2), yaw: dir > 0 ? Math.PI / 2 : -Math.PI / 2, color: CAR_COLS[i % CAR_COLS.length] };
  });

// ---------- 1 · 32.5 million copies, everyone alone ----------
const DOWNTOWN = new V(120, 60, -260);
const COPY_GAP = 2600;
const COPIES9 = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => new V(a * COPY_GAP, 0, b * COPY_GAP)));
const FOOTAGE = "footage/gta6-intro.mp4";

const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const hasFootage = useMemo(() => getStaticFiles().some((x) => x.name === FOOTAGE), []);
  const s = path(f, [
    [0, shot(1350, 35, 120, 120, 70, -260, 52)],
    [150, shot(820, 110, -40, 120, 60, -260, 52)],
    [330, shot(300, 9800, 5200, 0, 0, 0, 50)],
    [430, shot(300, 10400, 5600, 0, 0, 0, 50)],
  ]);
  const count = interpolate(f, [8, 60], [0, 32.5], { ...CL, easing: Easing.out(Easing.cubic) });
  const copiesIn = interpolate(f, [170, 260], [0, 1], CL);
  return (
    <Fade len={S.hook[1] - S.hook[0]} first>
      <CityStage s={s} copies={copiesIn > 0 ? COPIES9 : [new V(0, 0, 0)]} fog={f > 150 ? [8000, 40000] : [500, 3200]} sunArea={f > 200 ? 4200 : 1300}>
        {f > 170
          ? COPIES9.map((o, i) => (
              <React.Fragment key={i}>
                <Glow at={o.clone().add(new V(-200 + random(`hx${i}`) * 400, 60, -200 + random(`hz${i}`) * 400))} r={70 * copiesIn} color={CYAN} />
                <Beam at={o.clone().add(new V(-200 + random(`hx${i}`) * 400, 0, -200 + random(`hz${i}`) * 400))} h={900 * copiesIn} r={60} color={CYAN} opacity={0.35} />
              </React.Fragment>
            ))
          : null}
      </CityStage>
      {hasFootage && f < 178 ? (
        <AbsoluteFill style={{ opacity: interpolate(f, [140, 178], [1, 0], CL) }}>
          <OffthreadVideo src={staticFile(FOOTAGE)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </AbsoluteFill>
      ) : null}
      <Shade />
      <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", ...slam(f, 4, 1.6) }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 150, color: "#FFFFFF", lineHeight: 1, textShadow: "0 8px 50px rgba(0,0,0,0.8)" }}>{count.toFixed(1)} million</div>
        <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: "#F2F5FB", marginTop: 16, textShadow: "0 2px 12px rgba(0,0,0,0.9)" }}>COPIES SOLD BEFORE LAUNCH</div>
      </div>
      <div style={{ position: "absolute", top: 560, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 20 }}>
        <Pill at={255} color={CYAN}>SINGLE-PLAYER</Pill>
        <Pill at={335} color={RED}>ONLINE: NO DATE YET</Pill>
      </div>
      {f >= 200 ? (
        <div style={{ position: "absolute", bottom: 320, width: "100%", textAlign: "center", fontFamily: MONO, fontSize: 32, letterSpacing: 3, color: "#FFFFFF", textShadow: "0 2px 12px rgba(0,0,0,0.9)", opacity: interpolate(f, [200, 230], [0, 1], CL) }}>
          EVERY PLAYER · THEIR OWN COPY OF THE CITY
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 2 · so why is online so hard? ----------
const Why: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(600, 900, 700, 0, 0, 0, 50)],
    [95, shot(30, 9, 46, 0, 3, 0, 52)],
  ]);
  return (
    <Fade len={S.why[1] - S.why[0]}>
      <CityStage s={s} sunArea={f > 50 ? 200 : 1100} />
      <Shade />
      {f >= 12 ? <div style={{ position: "absolute", top: 620, width: "100%", textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 320, color: "#FFFFFF", textShadow: "0 10px 60px rgba(0,0,0,0.8)", ...slam(f, 12, 2.4) }}>?</div> : null}
    </Fade>
  );
};

// ---------- 3 · one player, then two ----------
const Packet: React.FC<{ from: THREE.Vector3; to: THREE.Vector3; t: number; color?: string }> = ({ from, to, t, color = "#FFFFFF" }) =>
  t > 0 && t < 1 ? <Glow at={from.clone().lerp(to, t).add(new V(0, 2.2 + Math.sin(t * Math.PI) * 2.5, 0))} r={0.28} color={color} /> : null;

const One: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(6, 12, 30, 0, 0.6, -2, 50)],
    [428, shot(-3, 11, 31, 0, 0.6, -2, 50)],
  ]);
  const cam = makeCamera(s);
  const you: Person = { p: new V(-1 + Math.sin(f / 70) * 2.5, 0, 11.5), yaw: Math.cos(f / 70) > 0 ? Math.PI / 2 : -Math.PI / 2, phase: f * 0.32, walk: 1, shirt: "#2563EB", legs: "#1F2A44", skin: "#C68E63" };
  const bIn = interpolate(f, [150, 168], [0, 1], CL);
  const mate: Person = { p: new V(1.5 + Math.sin(f / 80) * 2.5, 0, -11.5), yaw: Math.cos(f / 80) > 0 ? Math.PI / 2 : -Math.PI / 2, phase: f * 0.3 + 2, walk: 1, shirt: "#EA580C", legs: "#3B3B3B", skin: "#F1C7A3", scale: bIn };
  const people = bIn > 0 ? [you, mate] : [you];
  const ab = f >= 170 ? ((f - 170) % 26) / 26 : 0;
  const ba = f >= 330 ? ((f - 317) % 26) / 26 : 0;
  return (
    <Fade len={S.one[1] - S.one[0]}>
      <CityStage s={s} sunArea={90}>
        <Crowd people={people} />
        <CarFleet cars={traffic(f, 8)} len={4.5} />
        {f >= 170 ? <Packet from={you.p} to={mate.p} t={ab} color={CYAN} /> : null}
        {f >= 330 ? <Packet from={mate.p} to={you.p} t={ba} color={ORANGE} /> : null}
      </CityStage>
      <Shade />
      <Tag s={toScreen(cam, you.p.clone().add(new V(0, 2.3, 0)))} color={CYAN} o={interpolate(f, [8, 20], [0, 1], CL)} size={28}>
        YOU · {Math.round(you.p.x * 10)}, {Math.round(you.p.z * 10)}
      </Tag>
      <Tag s={toScreen(cam, mate.p.clone().add(new V(0, 2.3, 0)))} color={ORANGE} o={bIn} size={28}>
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
const onStreet = (i: number, seed: string) => {
  const n = 8;
  const alongX = random(`${seed}a${i}`) < 0.5;
  const line = (Math.floor(random(`${seed}l${i}`) * (2 * n)) - n) * 110;
  const t = (random(`${seed}t${i}`) - 0.5) * 2 * n * 110;
  return alongX ? new V(t, 0, line) : new V(line, 0, t);
};
const BIG = Array.from({ length: 990 }, (_, i) => onStreet(i, "big")).filter((v) => v.x < 380);
const BIG_PAIRS = Array.from({ length: 4500 }, (_, k) => [Math.floor(random(`p${k}`) * BIG.length), Math.floor(random(`q${k}`) * BIG.length)] as [number, number]);
const BIG_SEGS = segsFor(BIG_PAIRS, BIG.map((v) => v.clone().add(new V(0, 40, 0))));
const CUT = 360;

const Many: React.FC = () => {
  const f = useCurrentFrame();
  const lag = f > 540 ? f - (f % 5) : f;
  const small = f < CUT;
  const s = small
    ? path(f, [
        [0, shot(18, 7, 30, 0, 1.5, 0, 52)],
        [CUT, shot(26, 12, 24, 0, 1.5, 0, 52)],
      ])
    : path(lag, [
        [CUT, shot(0, 700, 520, -100, 0, -40, 52)],
        [CUT + 150, shot(0, 1250, 900, -100, 0, -40, 52)],
      ]);
  const people = Array.from({ length: 30 }, (_, i) => walker(i, f, 0, 0, 13));
  const chest = people.map((pp) => pp.p.clone().add(new V(0, 1.4, 0)));
  const shown = Math.floor(interpolate(f, [40, 160], [0, PAIRS30.length], CL));
  const msgs = Math.round(interpolate(f, [120, 230], [0, 870], { ...CL, easing: Easing.out(Easing.cubic) }));
  const bigMsgs = Math.round(interpolate(f, [CUT + 40, CUT + 160], [0, 999000], { ...CL, easing: Easing.out(Easing.cubic) }));
  const redFlash = f > 540 ? 0.16 + 0.1 * Math.sin(f * 0.9) : 0;
  return (
    <Fade len={S.many[1] - S.many[0]} shakes={[CUT, 540, 575, 610]}>
      <CityStage s={s} sunArea={small ? 70 : 1400} sky={small ? SKY : NIGHT}>
        {small ? (
          <>
            <Crowd people={people} />
            <Lines segs={segsFor(PAIRS30, chest)} count={shown} color="#BFE6FF" opacity={0.6} />
            {f >= 230
              ? PAIRS30.filter((_, k) => k % 4 === 0).map(([i, j], k) => {
                  const t = ((f + k * 7) % 30) / 30;
                  return t > 0 && t < 1 ? <Glow key={k} at={chest[i].clone().lerp(chest[j], t)} r={0.16} color="#FFFFFF" /> : null;
                })
              : null}
          </>
        ) : (
          <>
            <Blips pts={BIG.map((v) => v.clone().add(new V(0, 40, 0)))} r={7} color={CYAN} />
            <Lines segs={BIG_SEGS} color={RED} opacity={interpolate(f, [CUT + 20, CUT + 140], [0, 0.5], CL)} count={Math.floor(interpolate(lag, [CUT + 20, CUT + 160], [0, BIG_PAIRS.length], CL))} />
          </>
        )}
      </CityStage>
      <Shade />
      <div style={{ position: "absolute", top: 260, width: "100%", textAlign: "center", ...slam(f, small ? 40 : CUT + 6, 1.6) }}>
        <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: "#F2F5FB" }}>{small ? "30 PLAYERS" : "1,000 PLAYERS"}</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 140, color: small ? "#FFFFFF" : RED, lineHeight: 1.05, textShadow: "0 8px 40px rgba(0,0,0,0.8)" }}>{fmt(small ? msgs : bigMsgs)}</div>
        <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: "#F2F5FB" }}>MESSAGES · ONE UPDATE</div>
      </div>
      {redFlash > 0 ? <AbsoluteFill style={{ background: `radial-gradient(circle, transparent 35%, ${RED})`, opacity: redFlash }} /> : null}
      {f === CUT || f === CUT + 1 ? <AbsoluteFill style={{ backgroundColor: "#FFFFFF", opacity: 0.35 }} /> : null}
    </Fade>
  );
};

// ---------- 5 · sharding: every lobby gets its own copy of the city ----------
const LOBBY = (copy: number) =>
  Array.from({ length: 30 }, (_, i) => onStreet(i, `l${copy}`))
    .map((v) => new V(Math.min(v.x, 360), 40, v.z))
    .map((v) => v.add(COPIES9[copy]));
const LOBBIES = COPIES9.map((_, c) => LOBBY(c));
const LOBBY_SEGS = LOBBIES.map((pts) => segsFor(allPairs(30), pts));

const Shard: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(0, 1250, 900, -100, 0, -40, 52)],
    [150, shot(300, 9800, 5200, 0, 0, 0, 50)],
    [300, shot(300, 9200, 4900, 0, 0, 0, 50)],
  ]);
  const t = interpolate(f, [60, 150], [0, 1], { ...CL, easing: ease });
  const copiesIn = interpolate(f, [20, 90], [0, 1], CL);
  const start = BIG.map((v) => v.clone().add(new V(0, 40, 0)));
  return (
    <Fade len={S.shard[1] - S.shard[0]}>
      <CityStage s={s} sky={NIGHT} copies={copiesIn > 0 ? COPIES9 : [new V(0, 0, 0)]} fog={[8000, 40000]} sunArea={4200}>
        <Blips pts={start.slice(270)} r={7} color={CYAN} opacity={1 - t} />
        {LOBBIES.map((pts, c) => (
          <React.Fragment key={c}>
            <Blips pts={pts.map((v, i) => start[c * 30 + i].clone().lerp(v, t))} r={7 + 38 * t} color={CYAN} />
            <Lines segs={LOBBY_SEGS[c]} color={CYAN} opacity={interpolate(f, [150, 200], [0, 0.55], CL)} />
          </React.Fragment>
        ))}
        <Lines segs={BIG_SEGS} color={RED} opacity={interpolate(f, [0, 40], [0.5, 0], CL)} />
      </CityStage>
      <Shade />
      <Title at={222} top={280} size={130} color={CYAN} sub="EVERY LOBBY GETS ITS OWN COPY · 30 PLAYERS EACH">
        SHARDING
      </Title>
    </Fade>
  );
};

// ---------- 6 · a GTA Online lobby ----------
const Lobby: React.FC = () => {
  const f = useCurrentFrame();
  const A = 4;
  const B = 5;
  const ca = COPIES9[A];
  const cb = COPIES9[B];
  const mid = ca.clone().lerp(cb, 0.5);
  const s = path(f, [
    [0, shot(300, 9200, 4900, 0, 0, 0, 50)],
    [80, shot(mid.x + 500, 5600, mid.z + 3200, mid.x, 0, mid.z, 50)],
    [398, shot(mid.x + 650, 5200, mid.z + 3000, mid.x, 0, mid.z, 50)],
  ]);
  const cam = makeCamera(s);
  const you = LOBBIES[A][3];
  const mate = LOBBIES[B][7];
  const jump = interpolate(f, [285, 345], [0, 1], { ...CL, easing: ease });
  const youNow = you.clone().lerp(mate.clone().add(new V(120, 0, 60)), jump).add(new V(0, Math.sin(jump * Math.PI) * 900, 0));
  const stray = interpolate(f, [150, 210], [0, 1], CL);
  const edge = ca.clone().lerp(cb, 0.5).add(new V(0, 60, 0));
  return (
    <Fade len={S.lobby[1] - S.lobby[0]}>
      <CityStage s={s} sky={NIGHT} copies={COPIES9} fog={[8000, 40000]} sunArea={4200}>
        {LOBBIES.map((pts, c) => (
          <React.Fragment key={c}>
            <Blips pts={pts} r={45} color={CYAN} />
            <Lines segs={LOBBY_SEGS[c]} color={CYAN} opacity={0.55} />
          </React.Fragment>
        ))}
        <Glow at={youNow.clone().add(new V(0, 60, 0))} r={110} color="#FFFFFF" />
        <Glow at={mate.clone().add(new V(0, 60, 0))} r={110} color={ORANGE} />
        {f >= 150 && f < 210 ? <Glow at={mate.clone().add(new V(0, 80, 0)).lerp(edge, stray)} r={70} color="#FFFFFF" /> : null}
        {f >= 210 && f < 240 ? <Glow at={edge} r={90 + (f - 210) * 14} color={RED} opacity={0.85 - (f - 210) * 0.028} /> : null}
      </CityStage>
      <Shade />
      <Tag s={toScreen(cam, ca.clone().add(new V(0, 300, 0)))} color={CYAN} o={interpolate(f, [80, 95], [0, 1], CL)} size={34}>
        LOBBY · 30 PLAYERS
      </Tag>
      <Tag s={toScreen(cam, youNow.clone().add(new V(0, 260, 0)))} color={CYAN} o={interpolate(f, [235, 250], [0, 1], CL)} solid>
        YOU
      </Tag>
      <Tag s={toScreen(cam, mate.clone().add(new V(0, 260, 0)))} color={ORANGE} o={interpolate(f, [245, 260], [0, 1], CL) * (jump > 0.8 ? 0 : 1)} solid>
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

// ---------- 7 · NAT: a real living room, one address for the whole house ----------
const woodTex = () =>
  canvasTexture("wood", 512, 512, (c) => {
    for (let r = 0; r < 8; r++) {
      c.fillStyle = ["#6E4B32", "#7A5338", "#664430", "#71503A"][r % 4];
      c.fillRect(0, r * 64, 512, 64);
      c.fillStyle = "rgba(0,0,0,0.25)";
      c.fillRect(0, r * 64, 512, 2);
      c.fillRect((r * 173) % 512, r * 64, 2, 64);
    }
  });
const skylineTex = () =>
  canvasTexture("skyline", 1024, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#1B2550");
    g.addColorStop(0.55, "#E58C63");
    g.addColorStop(1, "#3A2C3A");
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 46; i++) {
      const w = 18 + random(`sw${i}`) * 40;
      const h = 60 + random(`sh${i}`) * 260;
      const x = random(`sx${i}`) * 1024;
      c.fillStyle = "#151A28";
      c.fillRect(x, 512 - h, w, h);
      for (let y = 512 - h + 8; y < 500; y += 12) for (let k = x + 4; k < x + w - 4; k += 9) if (random(`sl${i},${y},${k}`) < 0.35) {
        c.fillStyle = "#F6C98E";
        c.fillRect(k, y, 4, 5);
      }
    }
  }, true, false);
const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => (
  <mesh position={[x, y, z]} castShadow receiveShadow>
    <boxGeometry args={[w, h, d]} />
    <meshStandardMaterial color={color} roughness={0.7} {...extra} />
  </mesh>
);
const ROUTER = new V(-1.0, 1.2, -2.78);
const WINDOW = new V(0.5, 1.65, -3);
const FAR = new V(-15, 3, -48);
const DEVICES = [
  { name: "CONSOLE", ip: "192.168.1.10", at: new V(-3.0, 0.62, 0.9) },
  { name: "TV", ip: "192.168.1.11", at: new V(-3.3, 1.75, 0.2) },
  { name: "LAPTOP", ip: "192.168.1.12", at: new V(2.3, 1.0, -2.45) },
  { name: "PHONE", ip: "192.168.1.13", at: new V(0.55, 0.5, 0.4) },
];
const PUBLIC_IP = "203.0.113.7"; // an address reserved for examples

const Room: React.FC<{ f: number; strict?: boolean; scanning?: number }> = ({ f, strict, scanning = -1 }) => {
  const wood = woodTex();
  const sky = skylineTex();
  wood.repeat.set(3, 3);
  const hi = (i: number) => (scanning === i ? { emissive: i === 0 ? GREEN : ORANGE, emissiveIntensity: 1.2 } : {});
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[7, 6]} />
        <meshStandardMaterial map={wood} roughness={0.55} />
      </mesh>
      {/* back wall with a window */}
      {box(2, 2.8, 0.15, -2.5, 1.4, -3, "#C9C2B6")}
      {box(1, 2.8, 0.15, 3, 1.4, -3, "#C9C2B6")}
      {box(4, 0.9, 0.15, 0.5, 0.45, -3, "#C9C2B6")}
      {box(4, 0.4, 0.15, 0.5, 2.6, -3, "#C9C2B6")}
      {box(4.1, 0.06, 0.3, 0.5, 0.92, -2.9, "#E8E3DA")}
      <mesh position={[0, 12, -60]}>
        <planeGeometry args={[150, 75]} />
        <meshBasicMaterial map={sky} toneMapped={false} />
      </mesh>
      {/* left wall */}
      {box(0.15, 2.8, 6, -3.5, 1.4, 0, "#B9B2A6")}
      {/* rug, sofa, table */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.01, 0.6]} receiveShadow>
        <planeGeometry args={[3.2, 2.2]} />
        <meshStandardMaterial color="#3E4A5E" roughness={1} />
      </mesh>
      {box(2.4, 0.42, 0.95, 0.3, 0.3, 1.75, "#3C4A66")}
      {box(2.4, 0.6, 0.25, 0.3, 0.72, 2.15, "#34415C")}
      {box(0.25, 0.62, 0.95, -0.92, 0.4, 1.75, "#34415C")}
      {box(0.25, 0.62, 0.95, 1.52, 0.4, 1.75, "#34415C")}
      {box(1.2, 0.06, 0.6, 0.4, 0.42, 0.4, "#2B2420")}
      {[-0.5, 0.5].flatMap((x) => [-0.25, 0.25].map((z) => <React.Fragment key={`${x}${z}`}>{box(0.05, 0.4, 0.05, 0.4 + x, 0.2, 0.4 + z, "#1E1A17")}</React.Fragment>))}
      {/* phone on the table */}
      {box(0.09, 0.012, 0.17, 0.55, 0.46, 0.4, "#111827", hi(3))}
      {/* TV, stand and console */}
      {box(0.5, 0.5, 2.2, -3.15, 0.25, 0.2, "#2A2F3A")}
      {box(0.06, 1.0, 1.75, -3.35, 1.3, 0.2, "#0A0C10")}
      <mesh position={[-3.31, 1.3, 0.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.65, 0.92]} />
        <meshBasicMaterial color={scanning === 1 ? ORANGE : "#3D6FB6"} toneMapped={false} />
      </mesh>
      {box(0.36, 0.1, 0.42, -3.05, 0.55, 0.9, "#E8EAEF", hi(0))}
      {box(0.02, 0.02, 0.3, -2.86, 0.56, 0.9, CYAN, { emissive: CYAN, emissiveIntensity: 2 })}
      {/* desk and laptop by the window */}
      {box(1.4, 0.05, 0.6, 2.35, 0.75, -2.45, "#3A2F28")}
      {[-0.6, 0.6].map((x) => <React.Fragment key={x}>{box(0.05, 0.75, 0.55, 2.35 + x, 0.37, -2.45, "#2B2420")}</React.Fragment>)}
      {box(0.36, 0.02, 0.25, 2.3, 0.79, -2.4, "#AEB6C6", hi(2))}
      <mesh position={[2.3, 0.92, -2.53]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[0.36, 0.24, 0.012]} />
        <meshStandardMaterial color="#AEB6C6" emissive={scanning === 2 ? ORANGE : "#6FA0E8"} emissiveIntensity={0.8} />
      </mesh>
      {/* router on a shelf under the window */}
      {box(0.9, 0.04, 0.3, -1.0, 1.1, -2.82, "#E8E3DA")}
      {box(0.34, 0.06, 0.22, ROUTER.x, 1.15, -2.8, strict ? "#5A1F25" : "#F2F4F8", strict ? { emissive: RED, emissiveIntensity: 0.8 } : {})}
      {[-0.12, 0.12].map((x) => (
        <mesh key={x} position={[ROUTER.x + x, 1.32, -2.86]}>
          <cylinderGeometry args={[0.012, 0.012, 0.3, 6]} />
          <meshStandardMaterial color="#D6DAE2" />
        </mesh>
      ))}
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[ROUTER.x - 0.08 + k * 0.08, 1.16, -2.685]}>
          <sphereGeometry args={[0.012, 6, 6]} />
          <meshBasicMaterial color={(f + k * 7) % 20 < 10 ? GREEN : "#0E3B2A"} toneMapped={false} />
        </mesh>
      ))}
      {/* lamp and plant */}
      {box(0.04, 1.5, 0.04, 2.9, 0.75, 1.9, "#2A2A2A")}
      <mesh position={[2.9, 1.55, 1.9]}>
        <cylinderGeometry args={[0.15, 0.25, 0.3, 16, 1, true]} />
        <meshStandardMaterial color="#EDE3CF" emissive="#FFD9A0" emissiveIntensity={0.8} side={THREE.DoubleSide} />
      </mesh>
      <pointLight position={[2.9, 1.5, 1.9]} intensity={6} distance={9} color="#FFD3A0" />
      {box(0.35, 0.4, 0.35, -2.9, 0.2, -2.45, "#7A5A44")}
      <mesh position={[-2.9, 0.75, -2.45]} castShadow>
        <sphereGeometry args={[0.38, 14, 10]} />
        <meshStandardMaterial color="#2F6B3C" roughness={0.9} />
      </mesh>
    </group>
  );
};
const RoomStage: React.FC<{ s: Shot; children: React.ReactNode }> = ({ s, children }) => (
  <ThreeCanvas width={W} height={H} shadows>
    <Rig s={s} exposure={1.1} />
    <color attach="background" args={["#1B2550"]} />
    <ambientLight intensity={0.45} />
    <hemisphereLight args={["#FFE2C4", "#3A3030", 0.8]} />
    <Sun dir={[0.6, 0.5, -1]} color="#FFC69A" intensity={1.8} area={8} />
    {children}
  </ThreeCanvas>
);
const arc = (a: THREE.Vector3, b: THREE.Vector3, t: number, h = 3) => a.clone().lerp(b, t).add(new V(0, Math.sin(t * Math.PI) * h, 0));
const arcSegs = (a: THREE.Vector3, b: THREE.Vector3, h = 3, n = 40) => {
  const out = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const p0 = arc(a, b, i / n, h);
    const p1 = arc(a, b, (i + 1) / n, h);
    out.set([p0.x, p0.y, p0.z, p1.x, p1.y, p1.z], i * 6);
  }
  return out;
};

const Nat: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(3.6, 2.9, 5.6, -1.4, 0.9, -0.6, 60)],
    [300, shot(3.2, 2.7, 5.2, -1.4, 0.9, -0.6, 60)],
    [345, shot(2.6, 1.9, 3.2, -8, 2.5, -40, 58)],
    [470, shot(2.6, 1.9, 3.2, -8, 2.5, -40, 58)],
    [540, shot(3.4, 2.8, 5.4, -1.4, 0.9, -0.6, 60)],
  ]);
  const cam = makeCamera(s);
  const share = f >= 225 && f < 360;
  const packetT = interpolate(f, [360, 450], [0, 1], { ...CL, easing: ease });
  const scanStep = f >= 455 && f < 540 ? Math.min(3, Math.floor((f - 455) / 20)) : -1;
  const scanOrder = [1, 3, 2, 0];
  const scanning = scanStep >= 0 ? scanOrder[scanStep] : f >= 540 && f < 600 ? 0 : -1;
  const fwd = interpolate(f, [535, 570], [0, 1], CL);
  const lan = new Float32Array(DEVICES.length * 6);
  DEVICES.forEach((d, i) => lan.set([d.at.x, d.at.y, d.at.z, ROUTER.x, ROUTER.y, ROUTER.z], i * 6));
  return (
    <Fade len={S.nat[1] - S.nat[0]}>
      <RoomStage s={s}>
        <Room f={f} scanning={scanning} />
        <Glow at={FAR} r={0.8} color={ORANGE} opacity={0.6 + 0.4 * Math.sin(f / 4)} />
        <Lines segs={lan} color={CYAN} opacity={interpolate(f, [100, 140], [0, share ? 0.95 : 0.5], CL)} />
        <Lines segs={arcSegs(FAR, WINDOW, 4)} color={ORANGE} opacity={interpolate(f, [60, 90], [0, 0.9], CL)} />
        {packetT > 0 && packetT < 1 ? <Glow at={packetT < 0.85 ? arc(FAR, WINDOW, packetT / 0.85, 4) : WINDOW.clone().lerp(ROUTER, (packetT - 0.85) / 0.15)} r={0.12 + 0.5 * (1 - packetT)} color="#FFFFFF" /> : null}
        {fwd > 0 && fwd < 1 ? <Glow at={ROUTER.clone().lerp(DEVICES[0].at, fwd)} r={0.07} color={GREEN} /> : null}
      </RoomStage>
      <Shade />
      {DEVICES.map((d, i) => (
        <Tag key={d.name} s={toScreen(cam, d.at.clone().add(new V(0, 0.32, 0)))} color={scanning === i ? (i === 0 ? GREEN : ORANGE) : CYAN} o={interpolate(f, [45 + i * 12, 60 + i * 12], [0, 1], CL) * interpolate(f, [330, 345, 480, 500], [1, 0, 0, 1], CL)} size={22}>
          {d.name} · {d.ip}
        </Tag>
      ))}
      <Tag s={toScreen(cam, ROUTER.clone().add(new V(0, 0.45, 0)))} color={share ? "#FFFFFF" : ACC} o={interpolate(f, [200, 220], [0, 1], CL) * interpolate(f, [330, 345, 480, 500], [1, 0, 0, 1], CL)} size={share ? 28 : 22} solid={share}>
        <span style={{ color: share ? "#0B1020" : "#FFFFFF" }}>ROUTER · {PUBLIC_IP}</span>
      </Tag>
      <Tag s={toScreen(cam, FAR.clone().add(new V(0, 2, 0)))} color={ORANGE} o={interpolate(f, [60, 75], [0, 1], CL)} size={24}>
        ANOTHER PLAYER
      </Tag>
      {share ? (
        <div style={{ position: "absolute", bottom: 330, width: "100%", textAlign: "center", ...slam(f, 225, 1.6) }}>
          <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 38, letterSpacing: 2, color: "#FFFFFF", padding: "12px 24px", borderRadius: 16, background: "rgba(8,12,24,0.9)", border: `3px solid ${ACC}` }}>ONE ADDRESS · WHOLE HOUSE</span>
        </div>
      ) : null}
      {f >= 455 && f < 560 ? (
        <Tag s={toScreen(cam, ROUTER.clone().add(new V(0, 0.75, 0)))} color={ORANGE} size={30} solid>
          WHICH DEVICE?
        </Tag>
      ) : null}
      <Title at={578} top={280} size={170} color="#FFFFFF" sub="NETWORK ADDRESS TRANSLATION">
        NAT
      </Title>
    </Fade>
  );
};

// ---------- 8 · strict NAT ----------
const Strict: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(2.6, 1.9, 3.2, -8, 2.5, -40, 58)],
    [160, shot(3.4, 2.8, 5.4, -1.4, 0.9, -0.6, 60)],
  ]);
  const bounces = [10, 55, 100];
  return (
    <Fade len={S.strict[1] - S.strict[0]}>
      <RoomStage s={s}>
        <Room f={100} strict />
        <Glow at={FAR} r={0.8} color={ORANGE} />
        <Lines segs={arcSegs(FAR, WINDOW, 4)} color={ORANGE} opacity={0.6} />
        <mesh position={[0.5, 1.65, -2.95]}>
          <planeGeometry args={[4, 1.5]} />
          <meshBasicMaterial color={RED} transparent opacity={0.3 + 0.1 * Math.sin(f / 4)} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        {bounces.map((b) => {
          const t = (f - b) / 40;
          if (t < 0 || t > 1.4) return null;
          const along = t < 1 ? t * 0.97 : 0.97 - (t - 1) * 1.2;
          return <Glow key={b} at={arc(FAR, WINDOW, along, 4)} r={0.35} color={t < 1 ? "#FFFFFF" : RED} />;
        })}
      </RoomStage>
      <Shade />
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
          <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 2, color: "#C7D0E0", textAlign: "center", opacity: interpolate(f, [235, 255], [0, 1], CL) }}>SOURCE: ROCKSTAR GAMES SUPPORT</div>
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 9 · millions of consoles, one world ----------
const CROWD = Array.from({ length: 2400 }, (_, i) => onStreet(i, "crowd").add(new V(0, 30, 0))).filter((v) => v.x < 400);
const CROWD_PAIRS = Array.from({ length: 2000 }, (_, k) => [Math.floor(random(`m${k}`) * CROWD.length), Math.floor(random(`n${k}`) * CROWD.length)] as [number, number]);
const CROWD_SEGS = segsFor(CROWD_PAIRS, CROWD);
const End: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, shot(700, 120, 420, DOWNTOWN.x, 40, DOWNTOWN.z, 50)],
    [360, shot(1400, 1500, 1400, 0, 0, 0, 50)],
  ]);
  return (
    <Fade len={S.end[1] - S.end[0]}>
      <CityStage s={s} sky={NIGHT} sunArea={1400}>
        <Blips pts={CROWD} r={5} color={CYAN} />
        <Lines segs={CROWD_SEGS} color="#BFE6FF" opacity={0.18 + 0.08 * Math.sin(f / 6)} count={Math.floor(interpolate(f, [0, 200], [200, CROWD_PAIRS.length], CL))} />
      </CityStage>
      <Shade />
      {f >= 230 ? (
        <div style={{ position: "absolute", top: 280, left: 60, right: 60, textAlign: "center", ...slam(f, 230, 1.6) }}>
          <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: "#F2F5FB" }}>GTA 6 ONLINE</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 92, color: "#FFFFFF", lineHeight: 1.05, marginTop: 10, textShadow: "0 8px 40px rgba(0,0,0,0.8)" }}>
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
    <AbsoluteFill style={{ backgroundColor: "#070B16" }}>
      {SCENES.map(([name, Scene]) => (
        <Sequence key={name} name={name} from={S[name][0]} durationInFrames={S[name][1] - S[name][0]} premountFor={20}>
          <Scene />
        </Sequence>
      ))}
      <Sequence name="follow" from={S.follow[0]} durationInFrames={S.follow[1] - S.follow[0]}>
        <FollowCard handle={handle} />
      </Sequence>
      <Hud caseNo="006" topic="GTA 6 ONLINE" accent={ACC} />
      <Audio name="Music bed" src={staticFile("audio/music.wav")} volume={(fr) => interpolate(fr, [0, 6, GTA6_FRAMES - 45, GTA6_FRAMES], [0, 0.28, 0.28, 0], CL)} />
    </AbsoluteFill>
  </PaletteContext.Provider>
);
