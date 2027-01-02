import React, { createContext, useContext, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { BACK, CL } from "../../components/anim";
import { MONO, PLEX, ease, popIn } from "../terraform-blend/look";
import { COL, CamKey, Database, G, Label, Solid, camAt, useCanvasTex } from "../terraform-blend/world3d";

// Shared kit for the Terraform Deep Dive clips, in the released trailer's look (terraform-blend/ManualTrailer.tsx):
// titles, word-for-word captions, scene lighting, camera effects, and the "site" every clip can build, break and copy.

export type V3 = [number, number, number];
export const X = 72;
const OUTE = (t: number) => 1 - Math.pow(1 - t, 3);
export const FALL = (t: number) => t * t;
export const tween = (f: number, a: number, b: number, from = 0, to = 1, easing: (t: number) => number = Easing.inOut(Easing.cubic)) =>
  interpolate(f, [a, b], [from, to], { ...CL, easing });

// ---------------- narration timing ----------------

export type Word = { l: number; w: string; s: number; e: number };
// frame where a word starts: cue(words, line, "port") or the nth match
export const makeCue = (words: Word[]) => (line: number, start = "", nth = 0) => {
  const hits = words.filter((w) => w.l === line && w.w.toLowerCase().startsWith(start.toLowerCase()));
  if (!hits[nth]) throw new Error(`No word "${start}" in line ${line}`);
  return hits[nth].s;
};

// ---------------- lighting moods ----------------

export type Mood = { bg: string; near: number; far: number; hemi: number; amb: number; key: number; rim: number; floor: string; spot: number; ink: number };
export const MOODS = {
  day: { bg: "#F1E9D8", near: 18, far: 46, hemi: 1.05, amb: 0.35, key: 1.25, rim: 0.55, floor: "#FFFFFF", spot: 0, ink: 0 },
  dim: { bg: "#4C5870", near: 12, far: 34, hemi: 0.4, amb: 0.12, key: 0.45, rim: 0.7, floor: "#8E97AA", spot: 0.7, ink: 1 },
  night: { bg: "#0B1626", near: 12, far: 34, hemi: 0.26, amb: 0.08, key: 0.16, rim: 1.0, floor: "#5A6C8E", spot: 2.2, ink: 1 },
  blue: { bg: "#1B3A63", near: 16, far: 42, hemi: 0.95, amb: 0.3, key: 0.9, rim: 0.6, floor: "#6A90C8", spot: 0, ink: 1 },
} satisfies Record<string, Mood>;
export type MoodKey = [number, keyof typeof MOODS];

const C1 = new THREE.Color();
const C2 = new THREE.Color();
const mixHex = (a: string, b: string, t: number) => "#" + C1.set(a).lerp(C2.set(b), t).getHexString();
const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
export const moodAt = (f: number, keys: MoodKey[]): Mood => {
  const i = keys.findIndex((k) => k[0] > f);
  if (i === -1) return MOODS[keys[keys.length - 1][1]];
  if (i === 0) return MOODS[keys[0][1]];
  const t = (f - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
  const A: Mood = MOODS[keys[i - 1][1]];
  const B: Mood = MOODS[keys[i][1]];
  const n = (k: "near" | "far" | "hemi" | "amb" | "key" | "rim" | "spot" | "ink") => A[k] + (B[k] - A[k]) * t;
  return { bg: mixHex(A.bg, B.bg, t), near: n("near"), far: n("far"), hemi: n("hemi"), amb: n("amb"), key: n("key"), rim: n("rim"), floor: mixHex(A.floor, B.floor, t), spot: n("spot"), ink: n("ink") };
};
export const MoodContext = createContext<MoodKey[]>([[0, "day"]]);

const CONE_ALPHA = (() => {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.6, "#8A8A8A");
  g.addColorStop(1, "#262626");
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 256);
  return new THREE.CanvasTexture(c);
})();
const CONE_MAT = new THREE.MeshBasicMaterial({ color: "#CFDDF2", transparent: true, opacity: 0.16, alphaMap: CONE_ALPHA ?? undefined, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
const CONE_GEO = new THREE.ConeGeometry(1, 1, 48, 1, true);
const UP = new THREE.Vector3(0, 1, 0);

// Hemisphere + spotlight. The spotlight hangs over whatever the scene is about.
export const Lights: React.FC<{ mood: Mood; at: V3; flicker?: [number, number] }> = ({ mood, at, flicker }) => {
  const f = useCurrentFrame();
  const scene = useThree((st) => st.scene);
  const spot = useRef<THREE.SpotLight>(null);
  const k = flicker && f >= flicker[0] && f < flicker[1] ? (random(`fl${Math.floor(f / 2)}`) > 0.45 ? 1.25 : 0.3) : 1;
  const I = mood.spot * k;
  const tgt = new THREE.Vector3(...at);
  const pos = tgt.clone().add(new THREE.Vector3(1.4, 9, 3.6));
  const angle = 0.42;
  useLayoutEffect(() => {
    scene.background = new THREE.Color(mood.bg);
    scene.fog = new THREE.Fog(mood.bg, mood.near, mood.far);
    const s = spot.current;
    if (s) {
      s.position.copy(pos);
      s.target.position.copy(tgt);
      s.target.updateMatrixWorld();
    }
  });
  const len = pos.distanceTo(tgt);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, pos.clone().sub(tgt).normalize());
  const r = len * Math.tan(angle) * 0.95;
  return (
    <>
      <hemisphereLight args={["#FFFFFF", "#8C9AB0", mood.hemi]} />
      <ambientLight intensity={mood.amb} />
      <spotLight ref={spot} intensity={I} angle={angle} penumbra={0.6} decay={0} distance={0} color="#F4F7FF" castShadow={I > 0.05} shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} />
      {mood.spot > 1 && <mesh geometry={CONE_GEO} material={CONE_MAT} position={pos.clone().lerp(tgt, 0.5)} quaternion={q} scale={[r, len, r]} renderOrder={5} />}
    </>
  );
};

// ---------------- impacts, whip blur, colour split ----------------

export type Impact = { at: number; amp: number; flash?: number; split?: number };
export const impactState = (f: number, list: Impact[]) => {
  let sx = 0;
  let sy = 0;
  let flash = 0;
  let split = 0;
  for (const im of list) {
    const t = f - im.at;
    if (t < 0 || t >= 16) continue;
    const k = 1 - t / 16;
    sx += Math.sin(t * 2.9) * im.amp * k;
    sy += Math.cos(t * 3.4) * im.amp * 0.7 * k;
    flash = Math.max(flash, (im.flash ?? 0) * interpolate(t, [0, 2, 10], [0, 1, 0], CL));
    if (t < 6) split = Math.max(split, (im.split ?? 0) * (1 - t / 6));
  }
  return { sx, sy, flash, split };
};
const WHIP = [6, 12, 18, 24];
const SPLIT = [4, 8, 14];
export const EffectDefs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    {WHIP.map((n) => (
      <filter key={n} id={`tfwhip${n}`} x="-20%" y="0" width="140%" height="100%">
        <feGaussianBlur stdDeviation={`${n} 0`} />
      </filter>
    ))}
    {SPLIT.map((n) => (
      <filter key={n} id={`tfrgb${n}`} x="-5%" y="0" width="110%" height="100%" colorInterpolationFilters="sRGB">
        <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
        <feOffset in="r" dx={n} result="r2" />
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
        <feOffset in="gb" dx={-n} result="gb2" />
        <feBlend in="r2" in2="gb2" mode="screen" />
      </filter>
    ))}
  </svg>
);
export const worldFilter = (f: number, keys: CamKey[], split: number) => {
  const blur = Math.min(50, camAt(f, keys).pos.distanceTo(camAt(f + 1, keys).pos) * 12);
  const id = blur < 6 ? null : blur < 18 ? WHIP[0] : blur < 34 ? WHIP[1] : blur < 48 ? WHIP[2] : WHIP[3];
  if (id) return `url(#tfwhip${id})`;
  const sid = split < 2.5 ? null : split < 6 ? SPLIT[0] : split < 11 ? SPLIT[1] : SPLIT[2];
  return sid ? `url(#tfrgb${sid})` : undefined;
};
export const Finish: React.FC<{ flash: number }> = ({ flash }) => {
  const f = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 64%, rgba(5,10,20,0.22) 100%)", pointerEvents: "none" }} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.05, mixBlendMode: "multiply", pointerEvents: "none" }}>
        <filter id="tfgrain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 24} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.4 0" />
        </filter>
        <rect width={1080} height={1920} filter="url(#tfgrain)" />
      </svg>
      {flash > 0 && <AbsoluteFill style={{ background: "#FFFFFF", opacity: flash }} />}
    </>
  );
};

// ---------------- type ----------------

export const FocusWords: React.FC<{ lines: string[]; at: number; size: number; lh: number; color?: string; align?: "left" | "center"; style?: React.CSSProperties }> = ({ lines, at, size, lh, color = COL.navy, align = "left", style }) => {
  const f = useCurrentFrame();
  let k = 0;
  return (
    <div style={{ fontFamily: PLEX, fontWeight: 700, fontSize: size, lineHeight: `${lh}px`, letterSpacing: -size * 0.022, color, textAlign: align, ...style }}>
      {lines.map((l) => (
        <div key={l}>
          {l.split(" ").map((w, i, arr) => {
            const t = interpolate(f, [at + k * 2, at + k * 2 + 10], [0, 1], { ...CL, easing: OUTE });
            k++;
            return (
              <span key={i} style={{ display: "inline-block", marginRight: i < arr.length - 1 ? size * 0.24 : 0, opacity: t, filter: t < 0.99 ? `blur(${(1 - t) * 16}px)` : undefined, transform: `translateY(${(1 - t) * 24}px) scale(${1.22 - 0.22 * t})` }}>
                {w}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

// Scene title: typed red tag, headline out of focus into focus, double red rule. from/to are absolute frames.
export const Title: React.FC<{ tag: string; lines: string[]; from: number; to: number; sub?: string }> = ({ tag, lines, from, to, sub }) => {
  const f = useCurrentFrame();
  const m = moodAt(f, useContext(MoodContext));
  if (f < from || f >= to) return null;
  const o = interpolate(f, [to - 6, to], [1, 0], CL);
  const at = from + 4;
  const typed = Math.floor(Math.max(0, f - at) * 1.6);
  const rulesY = 262 + lines.length * 88 + 18;
  return (
    <AbsoluteFill style={{ opacity: o, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: rulesY + (sub ? 230 : 150), background: `linear-gradient(${rgba(m.bg, 0.97)} 0%, ${rgba(m.bg, 0.9)} 66%, ${rgba(m.bg, 0)})` }} />
      <div style={{ position: "absolute", left: X, top: 206, fontFamily: MONO, fontWeight: 700, fontSize: 28, letterSpacing: 6, color: m.ink > 0.5 ? COL.hot : COL.red }}>
        {tag.slice(0, typed)}
        {typed < tag.length && <span style={{ opacity: Math.floor(f / 4) % 2 ? 1 : 0 }}>▌</span>}
      </div>
      <FocusWords lines={lines} at={at + 4} size={80} lh={88} color={mixHex(COL.navy, COL.cream, m.ink)} style={{ position: "absolute", left: X - 2, right: 0, top: 256, whiteSpace: "nowrap" }} />
      <div style={{ position: "absolute", left: X, top: rulesY, width: 200 * ease(f, at + 10, at + 22), height: 8, background: COL.red }} />
      <div style={{ position: "absolute", left: X, top: rulesY + 16, width: 130 * ease(f, at + 13, at + 25), height: 8, background: COL.red }} />
      {sub && (
        <div style={{ position: "absolute", left: X, right: X, top: rulesY + 44, fontFamily: PLEX, fontWeight: 600, fontSize: 42, lineHeight: 1.25, color: mixHex(COL.navy, COL.cream, m.ink), opacity: ease(f, at + 16, at + 26) }}>{sub}</div>
      )}
    </AbsoluteFill>
  );
};

// Word-for-word captions. Sentences break at commas, long clauses split into even parts; each word darkens as it is said.
const MAX = 47;
const chars = (p: Word[]) => p.reduce((n, x) => n + x.w.length + 1, 0);
const phrases = (words: Word[]) => {
  const clauses: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    if (/[.?!]$/.test(w.w) || words[i + 1]?.l !== w.l || (/,$/.test(w.w) && chars(cur) > 20)) {
      clauses.push(cur);
      cur = [];
    }
  });
  return clauses.flatMap((c) => {
    const n = Math.ceil(chars(c) / MAX);
    const out: Word[][] = Array.from({ length: n }, () => []);
    let used = 0;
    c.forEach((w) => {
      out[Math.min(n - 1, Math.floor(((used + w.w.length / 2) / chars(c)) * n))].push(w);
      used += w.w.length + 1;
    });
    return out.filter((x) => x.length);
  });
};
export const Captions: React.FC<{ words: Word[]; top?: number }> = ({ words, top = 1430 }) => {
  const f = useCurrentFrame();
  const list = useMemo(() => phrases(words), [words]);
  const i = list.findIndex((p, k) => f >= p[0].s - 3 && f < Math.min(p[p.length - 1].e + 16, (list[k + 1]?.[0].s ?? Infinity) - 3));
  if (i < 0) return null;
  const p = list[i];
  const inn = ease(f, p[0].s - 3, p[0].s + 4);
  return (
    <div style={{ position: "absolute", left: X, right: X, top, height: 176, display: "flex", alignItems: "center" }}>
      <div style={{ width: "100%", boxSizing: "border-box", padding: "22px 28px 24px 30px", background: "rgba(251,247,238,0.97)", borderLeft: `10px solid ${COL.red}`, boxShadow: "0 18px 44px rgba(0,0,0,0.2)", fontFamily: PLEX, fontWeight: 600, fontSize: 48, lineHeight: 1.24, transform: `translateY(${(1 - inn) * 14}px)`, opacity: 0.4 + 0.6 * inn, textWrap: "balance" }}>
        {p.map((w, k) => (
          <span key={k} style={{ color: f >= w.s - 1 ? COL.navy : "rgba(30,62,102,0.42)" }}>
            {w.w}
            {k < p.length - 1 ? " " : ""}
          </span>
        ))}
      </div>
    </div>
  );
};

// ---------------- small 3D parts ----------------

export const Dust: React.FC<{ at: number; position: V3; r: number }> = ({ at, position, r }) => {
  const f = useCurrentFrame();
  const t = (f - at) / 16;
  if (t < 0 || t > 1) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={position}>
      <ringGeometry args={[r * (0.8 + t), r * (0.9 + t * 1.2), 48]} />
      <meshBasicMaterial color={COL.navy} transparent opacity={0.5 * (1 - t)} />
    </mesh>
  );
};

// Name tag that always faces the camera. h = height in world units.
export const Tag: React.FC<{ text: string; at?: number; until?: number; position: V3; h?: number; bg?: string; fg?: string }> = ({ text, at = -99, until = Infinity, position, h = 0.34, bg = COL.navy, fg = COL.card }) => {
  const f = useCurrentFrame();
  const w = Math.max(150, text.length * 47 + 60);
  const tex = useCanvasTex(w, 124, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, 124);
    ctx.fillStyle = fg;
    ctx.font = '700 76px "IBM Plex Mono"';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, 66);
  });
  const s = f >= until ? 1 - ease(f, until, until + 6) : popIn(f, at, 10);
  return s > 0.01 ? <Label tex={tex} position={position} scale={[(h * w * s) / 124, h * s]} /> : null;
};

const ROD = G.cyl(0.055, 0.055, 1, 12);
const BALL = new THREE.SphereGeometry(0.12, 16, 12);
// Cable through a list of points; p = how much of it is drawn, dot = frame-driven pulse
export const Cable: React.FC<{ pts: V3[]; p: number; color?: string; pulse?: string | null }> = ({ pts, p, color = COL.navy, pulse = COL.red }) => {
  const f = useCurrentFrame();
  if (p <= 0) return null;
  const v = pts.map((q) => new THREE.Vector3(...q));
  const lens = v.slice(1).map((b, i) => b.distanceTo(v[i]));
  const total = lens.reduce((a, b) => a + b, 0);
  let left = total * p;
  const at = (d: number) => {
    let r = d;
    for (let i = 0; i < lens.length; i++) {
      if (r <= lens[i]) return v[i].clone().lerp(v[i + 1], r / lens[i]);
      r -= lens[i];
    }
    return v[v.length - 1].clone();
  };
  return (
    <>
      {lens.map((len, i) => {
        const k = Math.min(1, Math.max(0, left / len));
        left -= len;
        if (k <= 0) return null;
        const q = new THREE.Quaternion().setFromUnitVectors(UP, v[i + 1].clone().sub(v[i]).normalize());
        return (
          <mesh key={i} geometry={ROD} position={v[i].clone().lerp(v[i + 1], k / 2)} quaternion={q} scale={[1, len * k + 0.05, 1]} castShadow>
            <meshLambertMaterial color={color} />
          </mesh>
        );
      })}
      {pulse && p >= 1 && [0, 0.5].map((o) => (
        <mesh key={o} geometry={BALL} position={at((((f / 34 + o) % 1) + 1) % 1 * total)}>
          <meshBasicMaterial color={pulse} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
};

// ---------------- the site: network slab, web server, firewall with one port, database ----------------

export const SITE = {
  slab: G.box(4.0, 0.22, 3.9),
  server: G.box(0.95, 1.45, 0.9),
  wallL: G.box(2.05, 0.95, 0.24),
  wallR: G.box(0.85, 0.95, 0.24),
  lintel: G.box(0.7, 0.3, 0.24),
  door: G.box(0.7, 0.65, 0.12),
  drum: G.cyl(0.68, 0.68, 1.1, 40),
};
// The cable hits the shut port, springs back and flops on the floor. t = frames since the hit.
const flop = (t: number): V3[] => {
  const k = [0, 5, 11, 15, 18, 21, 24];
  const path = (v: number[]) => interpolate(t, k, v, CL);
  const tip = [path([0.6, 0.72, 1.12, 1.3, 1.32, 1.34, 1.34]), path([0.5, 1.15, 1.0, 0.28, 0.46, 0.28, 0.28]), path([0.14, 0.75, 1.35, 1.6, 1.64, 1.66, 1.66])];
  const c = [0.6 - 0.25 * path([0, 0.5, 1, 1, 1, 1, 1]), path([0.5, 0.6, 0.6, 0.3, 0.34, 0.28, 0.28]), 1.1];
  const m = [(c[0] + tip[0]) / 2, (c[1] + tip[1]) / 2 + path([0, 0.55, 0.5, 0.1, 0.18, 0.04, 0.04]), (c[2] + tip[2]) / 2];
  const pts: V3[] = [[-0.6, 0.5, 1.1]];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    pts.push([0, 1, 2].map((j) => (1 - u) * (1 - u) * c[j] + 2 * u * (1 - u) * m[j] + u * u * tip[j]) as V3);
  }
  return pts;
};
const SPARK = G.box(0.05, 0.24, 0.05);

// The web server box, standing on its base
export const Server: React.FC = () => {
  const face = useCanvasTex(400, 640, (ctx) => {
    ctx.fillStyle = COL.beige;
    ctx.fillRect(0, 0, 400, 640);
    ctx.fillStyle = "rgba(30,62,102,0.55)";
    for (let i = 0; i < 5; i++) ctx.fillRect(50, 60 + i * 70, 300, 26);
    ctx.fillStyle = COL.navy;
    ctx.fillRect(36, 440, 328, 140);
    ctx.fillStyle = COL.card;
    ctx.font = '700 92px "IBM Plex Mono"';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("web", 200, 512);
  });
  return (
    <>
      <Solid geo={SITE.server} position={[0, 0.725, 0]} />
      <mesh position={[0, 0.725, 0.453]}>
        <planeGeometry args={[0.86, 1.36]} />
        <meshBasicMaterial map={face} toneMapped={false} />
      </mesh>
    </>
  );
};

const GHOST = new THREE.MeshBasicMaterial({ color: "#7FA6D6", transparent: true, opacity: 0.1, depthWrite: false });
export type Drops = { net: number; server: number; wall: number; db: number };
const LANDED: Drops = { net: -99, server: -99, wall: -99, db: -99 };
export const DOOR: V3 = [0.6, 0.55, 0];
export const Site: React.FC<{
  position?: V3;
  scale?: number;
  drops?: Drops;
  ghost?: boolean;
  door?: number; // 0 shut, 1 open
  link?: number; // cable drawn 0..1
  dbName?: string;
  dbTag?: string;
  shatter?: number;
  rise?: number;
  gone?: number; // server and firewall sink away 0..1
  hop?: number; // frame the server jumps
  shake?: boolean; // the server trembles
  bonk?: number; // frame the cable hits the shut port
}> = ({ position, scale = 1, drops = LANDED, ghost = false, door = 1, link = 1, dbName = "database", dbTag, shatter = 0, rise = 1, gone = 0, hop = -999, shake = false, bonk = Infinity }) => {
  const f = useCurrentFrame();
  const y = (d: number) => interpolate(f, [d, d + 10], [9, 0], { ...CL, easing: FALL });
  if (ghost) {
    const g = { material: GHOST, edge: "#7FA6D6", shadow: false, width: 2.6 };
    return (
      <group position={position} scale={scale}>
        <Solid geo={SITE.slab} position={[0, 0.11, 0]} {...g} />
        <Solid geo={SITE.server} position={[-1.05, 0.95, 1.1]} {...g} />
        <Solid geo={SITE.wallL} position={[-0.78, 0.7, 0]} {...g} />
        <Solid geo={SITE.wallR} position={[1.38, 0.7, 0]} {...g} />
        <Solid geo={SITE.lintel} position={[0.6, 1.02, 0]} {...g} />
        <Solid geo={SITE.drum} position={[0.6, 0.77, -1.15]} {...g} />
      </group>
    );
  }
  const sink = 1 - gone;
  const hit = f - bonk;
  const jolt = hit >= 0 && hit < 12 ? Math.sin(hit * 2.6) * 0.07 * (1 - hit / 12) : 0;
  const h = f - hop;
  const jump = h < 0 ? 0 : h < 12 ? Math.sin((h / 12) * Math.PI) * 0.42 : h < 20 ? Math.sin(((h - 12) / 8) * Math.PI) * 0.16 : 0;
  const tremble = shake ? Math.sin(f * 2.4) * 0.035 : 0;
  const cable: V3[] = hit >= 0 ? flop(hit) : door > 0.5 ? [[-0.6, 0.5, 1.1], [0.6, 0.5, 1.1], [0.6, 0.5, -0.55]] : [[-0.6, 0.5, 1.1], [0.6, 0.5, 1.1], [0.6, 0.5, 0.12]];
  return (
    <group position={position} scale={scale}>
      {f >= drops.net && <Solid geo={SITE.slab} position={[0, 0.11 + y(drops.net), 0]} color={COL.card} />}
      {f >= drops.server && sink > 0.02 && (
        <group position={[-1.05, 0.22 + y(drops.server) + jump, 1.1]} rotation={[0, 0, tremble]} scale={[1, sink, 1]}>
          <Server />
        </group>
      )}
      {f >= drops.wall && sink > 0.02 && (
        <group position={[0, 0.22 + y(drops.wall), 0]} scale={[1, sink, 1]}>
          <Solid geo={SITE.wallL} position={[-0.78, 0.475, 0]} color={COL.beigeDark} />
          <Solid geo={SITE.wallR} position={[1.38, 0.475, 0]} color={COL.beigeDark} />
          <Solid geo={SITE.lintel} position={[0.6, 0.8, 0]} color={COL.beigeDark} />
          {door < 0.98 && <Solid geo={SITE.door} position={[0.6, 0.325 + door * 0.62, jolt]} scale={[1, 1 - door, 1]} color={COL.red} />}
        </group>
      )}
      {f >= drops.db && (
        <group position={[0.6, 0.22 + y(drops.db), -1.15]} scale={0.72}>
          <Database position={[0, 0, 0]} t={shatter} label={dbName} tag={dbTag} rise={rise} facing={0.12} />
        </group>
      )}
      {gone < 0.1 && <Cable pts={cable} p={link} pulse={door > 0.5 ? COL.green : null} color={door > 0.5 ? COL.navy : COL.red} />}
      {hit >= 0 && hit < 9 && [0, 1, 2, 3, 4, 5, 6].map((i) => {
        const an = (i / 7) * Math.PI * 2 + 0.3;
        const d = 0.2 + hit * 0.055;
        return <Solid key={i} geo={SPARK} position={[0.6 + Math.sin(an) * d, 0.52 + Math.cos(an) * d, 0.3]} rotation={[0, 0, -an]} scale={1 - hit / 10} color={COL.hot} shadow={false} />;
      })}
      <Dust at={drops.net + 10} position={[0, 0.02, 0]} r={2.6} />
      <Dust at={drops.server + 10} position={[-1.05, 0.24, 1.1]} r={0.7} />
      <Dust at={drops.wall + 10} position={[0, 0.24, 0]} r={1.4} />
      <Dust at={drops.db + 10} position={[0.6, 0.24, -1.15]} r={0.8} />
    </group>
  );
};

export { BACK, CL, MONO, PLEX, ease, popIn };
