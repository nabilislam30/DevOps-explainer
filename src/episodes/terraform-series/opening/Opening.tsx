import React, { useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { Sfx } from "../../../components/EpisodeShell";
import { TerraformMark } from "../../terraform-blend/look";
import { COL, CamKey, Card, Computer, Database, Floor, G, LOGO_GEOS, Padlock, Rig, Seg, Solid, drawCard, drawTerm, useCanvasTex } from "../../terraform-blend/world3d";
import { CL, Captions, Dust, EffectDefs, FALL, Finish, FocusWords, Impact, Lights, MONO, MOODS, Mood, PLEX, Server, Site, Tag, V3, Word, ease, impactState, makeCue, popIn, tween, worldFilter } from "../kit";
import { useAdam } from "../../../characters/adam/Adam";
import { Direction, WALK_SPEED, typing, walk } from "../../../characters/adam/act";
import { PoseState } from "../../../characters/adam/solve";
import { Actor, Stage } from "../Actor";
import { drawConsole } from "../clip01/WhyIac";
import wordsJson from "./words.json";

// Terraform Deep Dive, the opening story: how he ends up inside the manual. Script and sources: docs/terraform-00-opening-script.md.

const WORDS = wordsJson as Word[];
const cue = makeCue(WORDS);
export const OPENING_FRAMES = 912; // its last frame is clip 1's first: same camera, same console, same pose

// ---------------- events ----------------

const ZERO = 270; // nine seconds in, the manual lands on ENTER
const LOOK = cue(1, "know"); // he notices the caption
const GETS_IT = 176;
const HANDS_UP = cue(3) - 2;
const ROLL = HANDS_UP + 6;
const CREAK = cue(5) - 2; // the cover opens by itself
const WIND = CREAK + 16;
const LIFT = WIND + 24;
const SLAM = LIFT + 40;
const DIVE = 470;
const TUNNEL = 488;
const WORLDS = cue(6, "and");
const LAND = 690;
const GLASS = 716;
const KNOCKS = [cue(7) + 2, cue(7) + 9, cue(7) + 16];
const TITLE = 796;
const TURN = 850, GO = 860, WALK_LEN = Math.hypot(1.02, 1.45), PACE = WALK_SPEED * 1.3 * 1.8; // he turns and walks up to the console
const ARRIVE = GO + WALK_LEN / PACE;
const LZ = 2.6; // puts the computer where clip 1 has it

const T = 60, W = 120, L = 200; // where the tunnel, the worlds and world 1 stand
const DT = 0.86; // desk height
const BOOK: V3 = [0.74, DT, 0.18]; // the edge the manual tips over

// ---------------- shots: every one is a cut ----------------

type Shot = { from: number; keys: CamKey[]; mood: Mood; at: V3; front?: boolean; shake?: number };
const OFFICE: Mood = { ...MOODS.night, spot: 0.9, hemi: 0.42, amb: 0.16, key: 0.3, floor: "#4A5A78" };
const INSIDE: Mood = { ...MOODS.blue, near: 10, far: 34 };
const SPACE: Mood = { ...MOODS.night, bg: "#10233F", near: 40, far: 190, hemi: 1.0, amb: 0.3, key: 1.25, rim: 1.1, spot: 0 };
const k = (f: number, p: V3, t: V3, fov: number, roll = 0): CamKey => [f, ...p, ...t, fov, roll];
const SHOTS: Shot[] = [
  { from: 0, mood: OFFICE, at: [0, 0.8, 0.4], keys: [k(0, [1.1, 3.0, 5.6], [0.12, 1.46, 0], 38, 0.02), k(118, [0.5, 2.95, 4.3], [0.1, 1.66, -0.3], 36)] },
  { from: 118, mood: OFFICE, at: [0, 0.8, 0.8], front: true, keys: [k(118, [-1.0, 1.75, -2.2], [0.14, 1.35, 1.1], 36), k(GETS_IT - 2, [-0.55, 1.7, -1.6], [0.08, 1.42, 1.2], 36), k(GETS_IT + 8, [-0.1, 1.66, -0.75], [0, 1.52, 1.2], 36), k(HANDS_UP, [-0.06, 1.66, -0.6], [0, 1.52, 1.2], 36)] },
  { from: HANDS_UP, mood: OFFICE, at: [0.2, 0.8, 1.0], front: true, shake: 1, keys: [k(HANDS_UP, [0.25, 1.95, -3.4], [0.44, 1.22, 1.6], 38), k(ROLL + 20, [0.42, 1.85, -3.0], [0.5, 1.16, 1.4], 38), k(ZERO, [0.5, 1.8, -2.55], [0.58, 1.1, 1.0], 38)] },
  { from: ZERO + 12, mood: OFFICE, at: [0, 0.8, 0.4], keys: [k(ZERO + 12, [0.3, 2.95, 6.1], [0.02, 1.62, 0], 34), k(CREAK - 4, [0.16, 2.9, 5.5], [0.0, 1.66, -0.2], 34)] },
  { from: CREAK - 4, mood: OFFICE, at: [0.74, 0.8, 0.6], front: true, keys: [k(CREAK - 4, [-0.3, 2.0, -3.2], [0.4, 1.15, 1.3], 40, -0.03), k(LIFT, [-0.2, 2.15, -3.3], [0.38, 1.35, 1.3], 42, 0.03), k(SLAM, [0.35, 2.2, -2.9], [0.6, 1.1, 0.7], 40)] },
  { from: SLAM + 6, mood: OFFICE, at: [0.74, 0.8, 0.6], front: true, keys: [k(SLAM + 6, [0.74, 3.0, -1.15], [0.74, 0.93, 0.44], 34), k(DIVE, [0.74, 2.65, -0.65], [0.74, 0.93, 0.44], 34), k(TUNNEL, [0.7, 1.06, 0.5], [0.7, 0.9, 0.55], 34)] },
  { from: TUNNEL, mood: INSIDE, at: [T, 3, 0], keys: [k(TUNNEL, [T, 3.0, 6.6], [T, 3, 0], 58, 0), k(WORLDS, [T, 3.3, 7.6], [T, 3, 0], 58, 0.5)] },
  { from: WORLDS, mood: SPACE, at: [W, 0, 0], keys: [k(WORLDS, [W + 1.4, 4.6, 9.5], [W + 1.2, 1.3, -6], 48, 0.05), k(LAND - 14, [W - 0.6, 10.6, 16], [W + 0.4, 3.6, -18], 48, 0), k(LAND - 12, [W - 0.6, 10.6, 16], [W + 0.4, 3.6, -18], 48, 0)] },
  { from: LAND - 12, mood: MOODS.day, at: [L, 0, 1 + LZ], keys: [k(LAND - 12, [L + 0.5, 1.5, 8.2 + LZ], [L, 1.1, 0.4 + LZ], 36), k(GLASS, [L + 0.2, 1.2, 7.2 + LZ], [L, 0.85, 0.8 + LZ], 36)] },
  { from: GLASS, mood: MOODS.day, at: [L, 1, 2 + LZ], keys: [k(GLASS, [L, 1.95, 5.6 + LZ], [L, 1.82, 2.2 + LZ], 34), k(TITLE - 8, [L, 1.95, 5.35 + LZ], [L, 1.82, 2.2 + LZ], 34), k(TITLE + 24, [L + 0.3, 3.0, 15.2 + LZ], [L, 2.16, 1.4 + LZ], 34), k(TURN, [L + 0.4, 3.0, 14.9 + LZ], [L, 2.14, 1.4 + LZ], 34), k(OPENING_FRAMES, [L + 0.1, 2.5, 10.4], [L + 0.2, 1.6, 0.9], 34, 0.02)] },
];
const shotAt = (f: number) => [...SHOTS].reverse().find((s) => f >= s.from)!;

const IMPACTS: Impact[] = [
  { at: GETS_IT, amp: 3, split: 5 }, { at: ROLL, amp: 6 }, { at: ZERO, amp: 26, flash: 0.55, split: 14 }, { at: LIFT, amp: 8 }, { at: SLAM, amp: 24, flash: 0.35, split: 9 },
  { at: SLAM + 30, amp: 5 }, { at: SLAM + 42, amp: 6 }, { at: TUNNEL - 2, amp: 8, flash: 0.9 }, { at: WORLDS, amp: 6, flash: 0.5 }, { at: LAND, amp: 22, split: 7 }, ...KNOCKS.map((at) => ({ at, amp: 9 })),
];

// ---------------- the manual ----------------

const BW = 0.62, BH = 0.8, BD = 0.13;
const BK = { block: G.box(BW - 0.04, BD - 0.03, BH - 0.04), cover: G.box(BW, 0.016, BH), spine: G.box(0.016, BD, BH) };
const BEAM = (() => {
  const g = new THREE.CylinderGeometry(0.85, 0.27, 2.4, 48, 12, true);
  g.translate(0, 1.2, 0);
  return g;
})();
// light that fades towards its own edges and with height, so the beam has no outline
const BEAM_MAT = new THREE.ShaderMaterial({
  uniforms: { k: { value: 0 } },
  vertexShader: "varying vec3 n; varying vec3 v; varying float h; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); h = position.y / 2.4; gl_Position = projectionMatrix * p; }",
  fragmentShader: "uniform float k; varying vec3 n; varying vec3 v; varying float h; void main(){ float e = pow(abs(dot(normalize(n), normalize(v))), 2.2); gl_FragColor = vec4(vec3(.72, .86, 1.) * e * pow(1. - h, 1.5) * k, 1.); }",
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
});
// Lies flat with its bottom edge towards +z and its spine on the left. open: degrees the cover has swung back.
const Manual: React.FC<{ open?: number; glow?: number }> = ({ open = 0, glow = 0 }) => {
  const f = useCurrentFrame();
  BEAM_MAT.uniforms.k.value = 0.8 * glow;
  const cover = useCanvasTex(775, 1000, (ctx) => {
    ctx.fillStyle = COL.navy;
    ctx.fillRect(0, 0, 775, 1000);
    ctx.strokeStyle = "rgba(251,247,238,0.5)";
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, 703, 928);
    ctx.fillStyle = COL.red;
    ctx.fillRect(84, 560, 300, 16);
    ctx.fillRect(84, 592, 190, 16);
    ctx.fillStyle = COL.card;
    ctx.textBaseline = "alphabetic";
    ctx.font = '700 106px "IBM Plex Sans"';
    ctx.fillText("Terraform", 80, 484);
    ctx.font = '700 54px "IBM Plex Mono"';
    ctx.fillText("THE MANUAL", 84, 720);
    ctx.fillStyle = "rgba(226,222,212,0.16)"; // dust: nobody has touched it
    for (let i = 0; i < 420; i++) {
      const r = 1.5 + random(`du${i}`) * 5;
      ctx.beginPath();
      ctx.arc(random(`dx${i}`) * 775, Math.pow(random(`dy${i}`), 1.7) * 1000, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const page = useCanvasTex(600, 800, (ctx) => {
    const g = ctx.createRadialGradient(300, 400, 20, 300, 400, 480);
    g.addColorStop(0, "#FFFFFF");
    g.addColorStop(0.5, "#CFE4FF");
    g.addColorStop(1, "#7FB0E8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 600, 800);
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 9;
    for (let a = 0; a < 7; a++) {
      ctx.beginPath();
      for (let i = 0; i < 60; i++) {
        const r = i * 7.5, an = (a / 7) * Math.PI * 2 + i * 0.075 - f * 0.16;
        ctx.lineTo(300 + Math.cos(an) * r, 400 + Math.sin(an) * r);
      }
      ctx.stroke();
    }
  });
  return (
    <group>
      <Solid geo={BK.cover} position={[0, 0.008, 0]} color={COL.navyKey} />
      <Solid geo={BK.block} position={[0.008, BD / 2, 0]} color={COL.card} />
      <Solid geo={BK.spine} position={[-BW / 2, BD / 2, 0]} color={COL.navyKey} />
      {open > 1 && (
        <mesh position={[0.008, BD - 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[BW - 0.05, BH - 0.05]} />
          <meshBasicMaterial map={page} toneMapped={false} />
        </mesh>
      )}
      <group position={[-BW / 2, BD - 0.006, 0]} rotation={[0, 0, (open * Math.PI) / 180]}>
        <Solid geo={BK.cover} position={[BW / 2, 0.006, 0]} color={COL.navyKey} />
        <mesh position={[BW / 2, 0.0155, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[BW, BH]} />
          <meshLambertMaterial map={cover} emissiveMap={cover} emissive="#FFFFFF" emissiveIntensity={0.34} toneMapped={false} />
        </mesh>
      </group>
      {glow > 0.01 && (
        <>
          <mesh geometry={BEAM} material={BEAM_MAT} position={[0, BD, 0]} renderOrder={6} />
          <pointLight position={[0, 0.7, 0]} color="#BFDCFF" intensity={1.9 * glow} distance={7} decay={1} />
        </>
      )}
    </group>
  );
};

// ---------------- the office ----------------

const SEATED: PoseState = { pos: [0, 0, -0.86], footL: [0.06, -0.98, 0, 0, 6], footR: [-0.06, -0.9, 0, 0, -6] };
const DESK = { top: G.box(3.3, 0.07, 2.35), leg: G.box(0.08, DT - 0.07, 2.1), kb: G.box(1.24, 0.05, 0.42), key: G.box(0.07, 0.03, 0.07), enter: G.box(0.17, 0.045, 0.17) };
const CHAIR = { seat: G.box(0.62, 0.1, 0.58), back: G.box(0.58, 0.66, 0.08), pole: G.cyl(0.045, 0.045, 0.36, 16), foot: G.cyl(0.28, 0.32, 0.06, 24) };
const MUG = { cup: G.cyl(0.085, 0.078, 0.18, 28), coffee: G.cyl(0.075, 0.075, 0.01, 28), ear: new THREE.TorusGeometry(0.052, 0.015, 10, 20) };
const SHEET = G.box(0.3, 0.004, 0.4);

const Skyline: React.FC = () => {
  const tex = useCanvasTex(2000, 1000, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 1000);
    g.addColorStop(0, "#0C1A30");
    g.addColorStop(1, "#27476F");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 2000, 1000);
    for (let layer = 0; layer < 2; layer++)
      for (let i = 0; i < 17; i++) {
        const w = 90 + random(`w${layer}${i}`) * 90, h = (layer ? 180 : 330) + random(`h${layer}${i}`) * 360, x = i * 124 - 30 + layer * 50;
        ctx.fillStyle = layer ? "#0B172A" : "#142744";
        ctx.fillRect(x, 1000 - h, w, h);
        for (let yy = 1000 - h + 24; yy < 980; yy += 34)
          for (let xx = x + 14; xx < x + w - 18; xx += 26)
            if (random(`l${layer}${i}${xx}${yy}`) > 0.72) {
              ctx.fillStyle = layer ? "rgba(214,230,255,0.85)" : "rgba(170,200,240,0.4)";
              ctx.fillRect(xx, yy, 11, 15);
            }
      }
    ctx.fillStyle = "#16263F"; // the window frame
    for (const x of [0, 490, 990, 1490, 1980]) ctx.fillRect(x, 0, 20, 1000);
    ctx.fillRect(0, 0, 2000, 20);
    ctx.fillRect(0, 980, 2000, 20);
  });
  return (
    <mesh position={[0, 2.9, -3.4]}>
      <planeGeometry args={[11, 5.5]} />
      <meshBasicMaterial map={tex} toneMapped={false} fog={false} />
    </mesh>
  );
};
// behind him: a dark room, and the only way out
const BackRoom: React.FC = () => {
  const tex = useCanvasTex(2000, 1000, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 1000);
    g.addColorStop(0, "#101F38");
    g.addColorStop(1, "#1C3254");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 2000, 1000);
    ctx.fillStyle = "#0C1830";
    ctx.fillRect(1180, 330, 300, 670);
    ctx.strokeStyle = "#2E4B77";
    ctx.lineWidth = 12;
    ctx.strokeRect(1180, 330, 300, 690);
    ctx.fillStyle = COL.red;
    ctx.fillRect(1230, 220, 200, 78);
    ctx.fillStyle = COL.card;
    ctx.font = '700 62px "IBM Plex Mono"';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("EXIT", 1330, 262);
    ctx.fillStyle = "#16294A";
    for (const x of [120, 430, 740]) {
      ctx.fillRect(x, 380, 260, 620);
      ctx.fillStyle = "#22406C";
      for (let i = 0; i < 6; i++) ctx.fillRect(x + 26, 420 + i * 92, 208, 12);
      ctx.fillStyle = "#16294A";
    }
  });
  return (
    <mesh position={[0, 2.4, 6.4]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[11, 5.5]} />
      <meshBasicMaterial map={tex} toneMapped={false} fog={false} />
    </mesh>
  );
};

// Something the book swallows: flies from p to the page in a rising spiral, shrinking as it goes
const PAGE_AT: V3 = [BOOK[0], DT + 0.14, BOOK[2] + BH / 2];
const suck = (p: V3, a: number, d: number, f: number, lift = 0.7) => {
  const t = interpolate(f, [a, a + d], [0, 1], { ...CL, easing: (x) => x * x * (3 - 2 * x) });
  const sw = Math.sin(t * Math.PI), an = t * 7;
  const pos: V3 = [p[0] + (PAGE_AT[0] - p[0]) * t + Math.cos(an) * 0.35 * sw, p[1] + (PAGE_AT[1] - p[1]) * t + lift * sw, p[2] + (PAGE_AT[2] - p[2]) * t + Math.sin(an) * 0.35 * sw];
  return { t, pos, s: Math.max(0.02, 1 - Math.pow(t, 2.2)) };
};
const Loose: React.FC<{ p: V3; a: number; d?: number; spin?: V3; rot?: V3; lift?: number; children: React.ReactNode }> = ({ p, a, d = 24, spin = [5, 7, 4], rot = [0, 0, 0], lift, children }) => {
  const f = useCurrentFrame();
  const { t, pos, s } = suck(p, a, d, f, lift);
  if (t >= 1) return null;
  const buzz = f > WIND - 4 && t === 0 ? Math.sin(f * 2.3 + p[0] * 9) * 0.03 : 0;
  return (
    <group position={pos} rotation={[rot[0] + spin[0] * t, rot[1] + spin[1] * t + buzz, rot[2] + spin[2] * t]} scale={s}>
      {children}
    </group>
  );
};

// A whole-body flight around his middle
const Flight: React.FC<{ at: V3; rot: V3; size: number; d: Direction; extra?: PoseState }> = ({ at, rot, size, d, extra }) => (
  <group position={at} rotation={rot}>
    <Actor size={size} path={[0, -0.95 * size, 0]} d={d} extra={extra} />
  </group>
);
const kicks = (f: number, k = 1): PoseState => ({ footL: [0.2, -0.45 + 0.5 * Math.sin(f * 0.5) * k, 0.55, 24, 0], footR: [-0.2, 0.1 - 0.5 * Math.sin(f * 0.5) * k, 0.4, 24, 0] });

const KEYS: V3[] = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 11; c++) if (!(c > 9 && (r === 1 || r === 2))) KEYS.push([-0.53 + c * 0.094, 0.04, -0.14 + r * 0.094]);

const Office: React.FC<{ front: boolean }> = ({ front }) => {
  const f = useCurrentFrame();
  const dead = f >= ZERO;
  const screen = useCanvasTex(2048, 1456, (ctx) => {
    const lines: { segs: Seg[]; chars: number }[] = dead
      ? [
          { segs: [["  Enter a value: ", COL.text], ["yes", COL.green, true]], chars: 99 },
          { segs: [], chars: 0 },
          { segs: [["Destroying...", COL.hot]], chars: 99 },
          { segs: [], chars: 0 },
          { segs: [["Destroy complete!", COL.hot, true]], chars: f >= ZERO + 16 ? 99 : 0 },
          { segs: [["Resources: 9 destroyed.", COL.hot, true]], chars: f >= ZERO + 16 ? 99 : 0 },
        ]
      : [
          { segs: [["prod $ ", COL.hot, true], ["terraform destroy", COL.green, true]], chars: Math.floor(8 + f * 1.2) },
          { segs: [], chars: 0 },
          { segs: [["Plan: ", COL.text, true], ["9 to destroy.", COL.hot, true]], chars: f > 22 ? 99 : 0 },
          { segs: [], chars: 0 },
          { segs: [["Do you really want to", COL.text]], chars: f > 34 ? 99 : 0 },
          { segs: [["destroy all resources?", COL.text]], chars: f > 34 ? 99 : 0 },
          { segs: [["  Enter a value: ", COL.text], ["yes", COL.green, true]], chars: f > 40 ? (f < 78 ? 17 : 17 + Math.floor((f - 78) / 5)) : 0 },
        ];
    drawTerm(ctx, 2048, 1456, lines, { size: 116, pad: 110, lh: 182, frame: f, cursor: true });
  });
  // the desk takes a knock when he shoves off, and the manual starts to rock
  const rock = f < ROLL ? 0 : f < ZERO - 12 ? Math.sin((f - ROLL) * 0.42) * 5 * (0.35 + (f - ROLL) / 36) + (f - ROLL) * 0.16 : 0;
  const lean = f < ZERO - 12 ? rock : interpolate(f, [ZERO - 12, ZERO, ZERO + 3, ZERO + 6], [6, 90, 86, 90], { ...CL, easing: (t) => t * t });
  const press = f >= ZERO ? 1 : 0;
  const open = f < SLAM - 5 ? interpolate(f, [CREAK, CREAK + 9, CREAK + 12, CREAK + 24], [0, 14, 12, 152], CL) + (f > WIND ? Math.sin(f * 1.9) * 3 : 0) : interpolate(f, [SLAM - 5, SLAM], [152, 0], { ...CL, easing: FALL });
  const glow = ease(f, CREAK, CREAK + 20) * (1 - ease(f, SLAM - 4, SLAM));
  const hop = [SLAM + 30, SLAM + 42].reduce((n, a) => n + (f >= a && f < a + 9 ? Math.sin(((f - a) / 9) * Math.PI) : 0), 0);
  const seatZ = 1.28 + tween(f, ROLL, ROLL + 30, 0, 1.5, (t) => 1 - Math.pow(1 - t, 3));
  const gone = f >= SLAM;
  const fly = suck([0, 1.25, seatZ], LIFT, SLAM - LIFT - 4, f, 0.55);
  const flick = f >= ZERO && f < ZERO + 26 ? (random(`of${Math.floor(f / 2)}`) > 0.5 ? 1.3 : 0.25) : 1;
  const caption = f < GETS_IT && f > LOOK - 4;
  const wind = ease(f, WIND - 6, WIND + 8);
  return (
    <group>
      <Skyline />
      <BackRoom />
      <pointLight position={[0, 1.75, 0.35]} color="#A9CBFF" intensity={(dead ? 0.7 : 2.6) * flick} distance={6} decay={1.1} />
      <Solid geo={DESK.top} position={[0, DT - 0.035, -0.2]} color={COL.beigeDark} />
      <Solid geo={DESK.leg} position={[-1.5, (DT - 0.07) / 2, -0.2]} color={COL.navyKey} />
      <Solid geo={DESK.leg} position={[1.5, (DT - 0.07) / 2, -0.2]} color={COL.navyKey} />
      {!front && <Computer screen={screen} keyboard={false} scale={0.6} position={[0, DT, -0.62]} />}
      <group position={[0, DT, 0.52]}>
        <Solid geo={DESK.kb} position={[0, 0.025, 0]} color={COL.beige} />
        {KEYS.map((p, i) => (
          <Loose key={i} p={p} a={9999}>
            <Solid geo={DESK.key} color={COL.navyKey} shadow={false} width={1.6} />
          </Loose>
        ))}
        <Solid geo={DESK.enter} position={[0.5, 0.06 - press * 0.03, 0]} color={COL.red} />
      </group>
      {/* things on the desk that do not stay there */}
      <Loose p={[-0.86, DT + 0.09, 0.5]} a={WIND + 6}>
        <Solid geo={MUG.cup} color={COL.card} />
        <Solid geo={MUG.coffee} position={[0, 0.088, 0]} color="#3A2A22" shadow={false} />
        <mesh geometry={MUG.ear} position={[-0.1, 0, 0]}>
          <meshLambertMaterial color={COL.card} />
        </mesh>
      </Loose>
      {Array.from({ length: 16 }, (_, i) => (
        <Loose key={i} p={[-1.15 + random(`pa${i}`) * 0.1, DT + 0.005 + i * 0.006, 0.1 + random(`pb${i}`) * 0.1]} rot={[0, random(`pc${i}`) * 0.4, 0]} a={WIND + (15 - i) * 2.1} d={22} spin={[6 + random(`pd${i}`) * 6, 5, 7]} lift={0.5 + random(`pe${i}`) * 0.9}>
          <Solid geo={SHEET} color={COL.card} width={1.8} />
        </Loose>
      ))}
      {/* the manual, standing with its back to him */}
      <group position={[BOOK[0], BOOK[1] + hop * 0.09, BOOK[2]]} rotation={[((lean - 90) * Math.PI) / 180, 0, hop * 0.08]}>
        <group rotation={[0, Math.PI, 0]} position={[0, 0, BH / 2]}>
          <Manual open={open} glow={glow} />
        </group>
      </group>
      <Dust at={ZERO} position={[BOOK[0], DT + 0.01, 0.55]} r={0.4} />
      <Dust at={SLAM} position={[BOOK[0], DT + 0.01, 0.55]} r={0.45} />
      {/* his chair */}
      {!gone && (
        <Loose p={[0, 0, seatZ + 0.05]} a={LIFT + 8} d={SLAM - LIFT - 10} spin={[4, 9, 3]}>
          <Solid geo={CHAIR.foot} position={[0, 0.03, 0]} color={COL.navyKey} />
          <Solid geo={CHAIR.pole} position={[0, 0.22, 0]} color={COL.navyKey} />
          <Solid geo={CHAIR.seat} position={[0, 0.4, 0]} color={COL.red} />
          <Solid geo={CHAIR.back} position={[0, 0.84, 0.3]} color={COL.red} />
        </Loose>
      )}
      {!gone && f < LIFT && (
        <Actor
          size={1.3}
          path={[0, 0, seatZ]}
          turn={180}
          d={{
            seed: 4,
            blinks: [24, 96, 140, GETS_IT + 30],
            mood: [[0, "Friendly smile"], [LOOK + 2, "Curiosity", 6], [GETS_IT, "Shock", 4], [GETS_IT + 14, "Panic", 6], [HANDS_UP, "Nervousness", 6], [ROLL + 34, "Relief", 5], [ZERO - 9, "Shock", 4], [ZERO + 14, "Disbelief"], [CREAK + 6, "Fear", 6], [WIND + 8, "Panic", 5]],
            armL: [[0, "type"], [HANDS_UP - 4, "raised", 6], [ZERO + 8, "head", 8], [CREAK + 8, "raised", 8], [WIND + 10, "fall", 7]],
            armR: [[0, "type"], [HANDS_UP - 4, "raised", 6], [ZERO + 8, "head", 8], [CREAK + 8, "raised", 8], [WIND + 10, "fall", 7]],
            handL: [[0, "type"], [HANDS_UP - 4, "open", 5], [ZERO + 8, "claw", 6], [CREAK + 8, "open", 6]],
            handR: [[0, "type"], [HANDS_UP - 4, "open", 5], [ZERO + 8, "claw", 6], [CREAK + 8, "open", 6]],
            head: [[0, [4, 0, 0]], [LOOK, [12, 0, 0], 8], [GETS_IT, [0, 0, -2], 4], [HANDS_UP, [2, 0, 0]], [ZERO - 9, [6, 0, 8], 5], [ZERO + 12, [-6, 0, 0]], [CREAK + 4, [10, 0, 8], 7]],
            gaze: [[0, [0, -3]], [LOOK, [-16, -16], 5], [LOOK + 8, [14, -16], 14], [GETS_IT, [2, 1], 3], [HANDS_UP + 4, [0, -12], 5], [ROLL + 16, [-10, -12], 6], [ZERO + 12, [0, 0]], [CREAK + 4, [-8, -14]]],
            spine: [[0, [5, 0, 0]], [HANDS_UP, [-5, 0, 0], 6], [CREAK + 6, [4, 0, 0]], [WIND, [16, 0, 0], 20]],
          }}
          extra={{ ...SEATED, ...(f < HANDS_UP - 4 && !caption ? typing(f) : {}), ...(wind > 0 ? { footL: [0.1, -0.98 - 0.35 * wind, 0.5 * wind, 0, 0], footR: [-0.1, -0.9 - 0.35 * wind, 0.35 * wind, 0, 0] } : {}) }}
          reach={[
            { side: "L", wrist: [-0.2, DT + 0.13, 0.84], w: 1 - ease(f, HANDS_UP - 5, HANDS_UP + 1) },
            { side: "R", wrist: [0.2, DT + 0.13, 0.84], w: 1 - ease(f, HANDS_UP - 5, HANDS_UP + 1) },
          ]}
        />
      )}
      {f >= LIFT && fly.t < 1 && (
        <Flight at={fly.pos} rot={[fly.t * 3.4, Math.PI + fly.t * 6, fly.t * 2.4]} size={1.3 * fly.s} d={{ mood: [[0, "Panic"]], blinks: [], armL: [[0, "fall"]], armR: [[0, "fall"]], handL: [[0, "open"]], handR: [[0, "open"]] }} extra={kicks(f)} />
      )}
    </group>
  );
};

// ---------------- falling through the pages ----------------

const PAGES = Array.from({ length: 130 }, (_, i) => ({ an: random(`ta${i}`) * Math.PI * 2, r: 3.1 + random(`tr${i}`) * 2.2, z: random(`tz${i}`) * 40, s: 0.8 + random(`ts${i}`) * 0.8, a: random(`tb${i}`) * 3, b: random(`tc${i}`) * 3, v: random(`tv${i}`) }));
const Tunnel: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - TUNNEL;
  const text = useCanvasTex(480, 640, (ctx) =>
    drawCard(ctx, 480, 640, () => {
      ctx.fillStyle = "rgba(30,62,102,0.45)";
      for (let i = 0; i < 11; i++) ctx.fillRect(54, 130 + i * 42, 240 + random(`tl${i}`) * 130, 15);
      ctx.fillStyle = COL.red;
      ctx.fillRect(54, 62, 170, 24);
    }),
  );
  const fig = useCanvasTex(900, 640, (ctx) =>
    drawCard(ctx, 900, 640, () => {
      ctx.strokeStyle = COL.navy;
      ctx.lineWidth = 9;
      ctx.strokeRect(90, 190, 190, 250);
      ctx.strokeRect(610, 190, 200, 250);
      for (const y of [250, 300, 350]) ctx.strokeRect(120, y, 130, 1);
      ctx.beginPath();
      ctx.moveTo(280, 315);
      ctx.lineTo(600, 315);
      ctx.lineTo(560, 285);
      ctx.moveTo(600, 315);
      ctx.lineTo(560, 345);
      ctx.stroke();
      ctx.fillStyle = COL.red;
      ctx.font = '700 46px "IBM Plex Mono"';
      ctx.fillText("FIG. 1", 90, 120);
      ctx.fillStyle = COL.navy;
      ctx.fillText("web", 140, 510);
      ctx.fillText("database", 600, 510);
    }),
  );
  const core = useCanvasTex(512, 512, (ctx) => {
    const g = ctx.createRadialGradient(256, 256, 10, 256, 256, 256);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(200,224,255,0.75)");
    g.addColorStop(1, "rgba(120,170,230,0)");
    ctx.clearRect(0, 0, 512, 512);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  });
  const geo = useMemo(() => new THREE.PlaneGeometry(0.9, 1.2), []);
  const mat = useMemo(() => new THREE.MeshLambertMaterial({ map: text, side: THREE.DoubleSide, toneMapped: false }), [text]);
  const z = tween(t, 0, 16, 2.5, 0, (x) => 1 - Math.pow(1 - x, 2));
  return (
    <group position={[T, 3, 0]}>
      <mesh position={[0, 0, -30]}>
        <planeGeometry args={[34, 34]} />
        <meshBasicMaterial map={core} transparent toneMapped={false} fog={false} depthWrite={false} />
      </mesh>
      <pointLight position={[0, 0.5, -3]} color="#DCEBFF" intensity={9} distance={16} decay={1} />
      {PAGES.map((p, i) => {
        const zz = ((p.z + t * 0.62) % 40) - 32;
        const an = p.an + t * 0.012;
        return <mesh key={i} geometry={geo} material={mat} scale={p.s} position={[Math.cos(an) * p.r, Math.sin(an) * p.r, zz]} rotation={[p.a + t * 0.05 * p.v, p.b + t * 0.06, an]} />;
      })}
      {[0, 1].map((i) => {
        const u = (t - 10 - i * 34) / 46;
        if (u < 0 || u > 1) return null;
        return <Card key={i} w={2.7} h={1.92} tex={fig} position={[(i ? 1 : -1) * (1.9 + u * 0.9), 1.1 - i * 2.4, -22 + u * 30]} rotation={[0.1, (i ? -1 : 1) * 0.5, (i ? 1 : -1) * 0.15]} />;
      })}
      <Flight
        at={[Math.sin(t * 0.06) * 0.5, 0.15 + Math.sin(t * 0.045) * 0.35, z]}
        rot={[-0.7 + t * 0.022, 0.35 * Math.sin(t * 0.05), -0.5 + t * 0.03]}
        size={1.3}
        d={{ mood: [[0, "Panic"], [TUNNEL + 34, "Shock"], [TUNNEL + 60, "Curiosity"]], blinks: [TUNNEL + 50], armL: [[0, "fall"], [TUNNEL + 46, "side", 16]], armR: [[0, "fall"], [TUNNEL + 54, "raised", 16]], handL: [[0, "open"]], handR: [[0, "open"]] }}
        extra={kicks(f, 0.8)}
      />
    </group>
  );
};

// ---------------- sixteen worlds and the way home ----------------

const DISC = G.cyl(1.75, 1.45, 0.5, 48);
const DOT = new THREE.SphereGeometry(0.09, 12, 8);
const STAR = new THREE.SphereGeometry(0.06, 6, 5);
const world = (i: number): V3 => [Math.sin(i * 0.72) * (3.6 + i * 0.42), i * 0.86, -i * 5.0];
const DOORWAY = { side: G.box(0.3, 3.4, 0.3), top: G.box(2.2, 0.3, 0.3) };
const Thing: React.FC<{ i: number; screen: THREE.Texture }> = ({ i, screen }) => {
  const n = i % 8;
  if (n === 0) return <Computer screen={screen} keyboard={false} scale={0.56} position={[0, 0, -0.3]} />;
  if (n === 1) return <Site scale={0.52} />;
  if (n === 2) return <group scale={0.95}><Server /></group>;
  if (n === 3) return <group scale={0.72}><Database position={[0, 0, 0]} t={0} label="state" facing={0.1} /></group>;
  if (n === 4) return <group scale={1.15}><Padlock position={[0, 0.4, 0]} shut={i > 8 ? 0 : 1} /></group>;
  if (n === 5) return <group position={[0, 0, 0]} scale={2.1} rotation={[0.9, 0, 0]}><group position={[0, 0.25, -0.2]}><Manual /></group></group>;
  if (n === 6) return <group position={[0, 1.15, 0]} scale={0.8}>{LOGO_GEOS.map((g, j) => <mesh key={j} geometry={g} castShadow><meshLambertMaterial color={COL.purple} /></mesh>)}</group>;
  return <>{[-0.75, 0, 0.75].map((x) => <group key={x} position={[x, 0, 0]} scale={0.62}><Server /></group>)}</>;
};
const Worlds: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - WORLDS;
  const screen = useCanvasTex(1024, 728, (ctx) => drawTerm(ctx, 1024, 728, [{ segs: [["$ _", COL.green, true]], chars: 9 }], { size: 120, pad: 80, lh: 150, frame: f, cursor: false }));
  const home = world(16);
  const drop = interpolate(t, [0, LAND - 14 - WORLDS], [0, 1], { ...CL, easing: (x) => 0.35 * x + 0.65 * x * x });
  return (
    <group position={[W, 0, 0]}>
      {Array.from({ length: 150 }, (_, i) => (
        <mesh key={i} geometry={STAR} position={[(random(`sx${i}`) - 0.5) * 90, (random(`sy${i}`) - 0.3) * 60, -20 - random(`sz${i}`) * 80]} scale={0.6 + random(`ss${i}`) * 1.6}>
          <meshBasicMaterial color="#C9DBF5" fog={false} transparent opacity={0.25 + 0.5 * random(`so${i}`)} />
        </mesh>
      ))}
      {Array.from({ length: 16 }, (_, i) => {
        const p = world(i), a = WORLDS + 4 + i * 3.4, s = popIn(f, a, 12), q = world(i + 1);
        if (s < 0.02) return null;
        return (
          <React.Fragment key={i}>
            <group position={[p[0], p[1] + Math.sin(f * 0.05 + i) * 0.08, p[2]]} scale={s} rotation={[0, -Math.sin(i * 0.72) * 0.25, 0]}>
              <Solid geo={DISC} position={[0, -0.25, 0]} color={i % 2 ? COL.beige : COL.card} />
              <Thing i={i} screen={screen} />
              <Tag text={String(i + 1)} position={[0, 2.35, 0]} h={0.62} bg={i ? COL.navyKey : COL.red} />
            </group>
            {[0.36, 0.5, 0.64].map((u) => (f > a + 5 ? <mesh key={u} geometry={DOT} position={[p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - 0.1, p[2] + (q[2] - p[2]) * u]}><meshBasicMaterial color={COL.green} toneMapped={false} /></mesh> : null))}
          </React.Fragment>
        );
      })}
      <group position={home} scale={popIn(f, WORLDS + 62, 14) * 2.3}>
        <Solid geo={DISC} position={[0, -0.25, 0]} color={COL.card} />
        <Solid geo={DOORWAY.side} position={[-0.95, 1.7, 0]} />
        <Solid geo={DOORWAY.side} position={[0.95, 1.7, 0]} />
        <Solid geo={DOORWAY.top} position={[0, 3.4, 0]} />
        <mesh position={[0, 1.65, 0]}>
          <planeGeometry args={[1.6, 3.3]} />
          <meshBasicMaterial color="#F4F9FF" toneMapped={false} fog={false} />
        </mesh>
        <Tag text="HOME" position={[0, 4.4, 0]} h={1.0} bg="#2F7A52" />
      </group>
      <Flight at={[1.6 - drop * 1.2, 8.2 - drop * 7.5, 2.2 - drop * 0.8]} rot={[2.4 + t * 0.05, 0.4, t * 0.06]} size={1.0} d={{ mood: [[0, "Panic"]], blinks: [], armL: [[0, "fall"]], armR: [[0, "fall"]], handL: [[0, "open"]], handR: [[0, "open"]] }} extra={kicks(f)} />
    </group>
  );
};

// ---------------- world 1 ----------------

const World1: React.FC = () => {
  const f = useCurrentFrame();
  const screen = useCanvasTex(2048, 1456, (ctx) => drawConsole(ctx, 0));
  const gone = Math.min(WALK_LEN, Math.max(0, f - GO) * PACE); // how far he has walked
  const u = gone / WALK_LEN;
  const step = ease(f, GO - 3, GO + 5) * (1 - ease(f, ARRIVE - 3, ARRIVE + 5));
  const hit = KNOCKS.reduce((n, a) => Math.max(n, 1 - Math.abs(f - a) / 4), 0);
  const fallY = interpolate(f, [LAND - 11, LAND], [7.5, 0.2], { ...CL, easing: FALL });
  const flop = f < LAND ? 0 : Math.sin(Math.min(1, (f - LAND) / 9) * Math.PI) * 0.16;
  return (
    <group position={[L, 0, LZ]}>
      <Computer screen={screen} position={[0, 0, -2.6]} />
      {f < GLASS ? (
        <>
          <Dust at={LAND} position={[0, 0.02, 1.2]} r={1.1} />
          <Dust at={LAND + 2} position={[0, 0.03, 1.2]} r={0.7} />
          <Actor
            size={1.3}
            path={[0, fallY + flop, 0.1]}
            tilt={[84, 0, 0]}
            d={{ mood: [[0, "Panic"], [LAND, "Exhaustion", 3], [LAND + 15, "Deadpan", 4]], blinks: [LAND + 19], armL: [[0, "fall"]], armR: [[0, "fall"]], handL: [[0, "open"]], handR: [[0, "open"]], head: [[0, [-20, 0, 0]], [LAND, [6, 0, 0], 3], [LAND + 12, [-52, 0, 0], 8]] }}
            extra={f < LAND + 8 ? { footL: [0.15, 0.3, 0.5 * (1 - ease(f, LAND, LAND + 8)), 20, 0], footR: [-0.15, 0.2, 0.3 * (1 - ease(f, LAND, LAND + 8)), 20, 0] } : {}}
          />
        </>
      ) : (
        <Actor
          size={1.3}
          path={f < GO ? [[0, [0, 0, 2.2]], [TITLE - 4, [0, 0, 1.4], 22]] : [1.02 * u, 0, 1.4 - 1.45 * u]}
          turn={[[0, [0]], [TURN, [145], 14], [ARRIVE - 4, [228], 12]]}
          d={{
            seed: 5,
            energy: 1 - ease(f, TURN, OPENING_FRAMES - 4),
            blinks: [GLASS + 10, KNOCKS[2] + 22, TITLE + 6, TITLE + 44],
            mood: [[0, "Curiosity"], [KNOCKS[0] - 4, "Concern", 5], [KNOCKS[2] + 8, "Nervousness"], [TITLE - 6, "Disbelief"], [TITLE + 30, "Deadpan"], [TURN, "Confidence"]],
            armR: [[0, "soft"], [KNOCKS[0] - 10, "knock", 8], [KNOCKS[2] + 8, "raised", 9], [TITLE - 6, "soft", 12], [TURN - 2, "rest", 10], [ARRIVE + 2, "point", 9]],
            handR: [[0, "rest"], [KNOCKS[0] - 10, "fist", 6], [KNOCKS[2] + 8, "flat", 8], [TITLE - 6, "rest"], [ARRIVE + 2, "press", 8]],
            armL: [[0, "soft"], [KNOCKS[2] + 8, "raised", 9], [TITLE - 6, "soft", 12], [TURN - 2, "rest", 10]],
            handL: [[0, "rest"], [KNOCKS[2] + 8, "flat", 8], [TITLE - 6, "rest"]],
            head: [[0, [0, 0, 8]], [GLASS + 8, [0, 0, -8]], [KNOCKS[0] - 6, [2, 0, 0], 6], [KNOCKS[2] + 10, [4, 7, 0]], [TITLE - 2, [-20, 0, 0], 12], [TITLE + 34, [0, 0, 0]], [ARRIVE, [-4, 0, -14], 10]],
            gaze: [[0, [10, 4]], [GLASS + 6, [-10, 6], 4], [KNOCKS[0] - 6, [0, 2], 4], [TITLE - 2, [0, 12], 6], [TITLE + 32, [0, 0], 5]],
            spine: [[0, [2, 0, 0]], [KNOCKS[0] - 8, [9, 0, 0], 9], [TITLE - 6, [0, 0, 0], 12]],
          }}
          extra={step > 0.01 ? walk(gone, step) : {}}
          reach={f < TURN
            ? [{ side: "R", wrist: [-0.3, 1.9 + 0.02 * hit, 2.58 + 0.13 * hit], w: ease(f, KNOCKS[0] - 10, KNOCKS[0] - 3) * (1 - ease(f, KNOCKS[2] + 6, KNOCKS[2] + 14)) }]
            : [{ side: "R", wrist: [0.72, 2.16, 1.5 - LZ], w: ease(f, ARRIVE + 2, OPENING_FRAMES - 2) }]}
        />
      )}
    </group>
  );
};

// ---------------- on top of the picture ----------------

const Countdown: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= CREAK - 6) return null;
  const n = Math.max(0, 9 - Math.floor(f / 30));
  const since = f < ZERO ? f % 30 : f - ZERO;
  const pop = 1 + 0.22 * Math.max(0, 1 - since / 7);
  const done = f >= ZERO + 12;
  const late = n <= 3;
  return (
    <AbsoluteFill style={{ opacity: 1 - ease(f, CREAK - 14, CREAK - 6) }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 640, background: "linear-gradient(rgba(8,16,30,0.9), rgba(8,16,30,0.55) 60%, rgba(8,16,30,0))" }} />
      <div style={{ position: "absolute", left: 72, top: 206, fontFamily: MONO, fontWeight: 700, fontSize: 40, letterSpacing: 5, color: COL.hot }}>{done ? "WEBSITE" : "WEBSITE DELETED IN"}</div>
      {done ? (
        <div style={{ position: "absolute", left: 68, top: 256, fontFamily: PLEX, fontWeight: 700, fontSize: 150, lineHeight: 1, letterSpacing: -4, color: COL.red, transform: `scale(${1 + 0.25 * (1 - ease(f, ZERO + 12, ZERO + 18))})`, transformOrigin: "0 50%" }}>DELETED</div>
      ) : (
        <div style={{ position: "absolute", left: 64, top: 246, fontFamily: PLEX, fontWeight: 700, fontSize: 270, lineHeight: 1, letterSpacing: -10, color: late ? COL.red : COL.cream, transform: `scale(${pop})`, transformOrigin: "20% 50%" }}>{n}</div>
      )}
    </AbsoluteFill>
  );
};
// the phone screen he knocks on
const Glass: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      {KNOCKS.map((a) => {
        const t = (f - a) / 16;
        if (t < 0 || t > 1) return null;
        return [0, 1].map((r) => <circle key={`${a}${r}`} cx={310} cy={850} r={40 + (130 + r * 110) * (1 - Math.pow(1 - t, 2))} fill="none" stroke={COL.navy} strokeWidth={9 * (1 - t)} opacity={0.55 * (1 - t)} />);
      })}
    </svg>
  );
};
const OpeningTitle: React.FC = () => {
  const f = useCurrentFrame();
  if (f < TITLE) return null;
  return (
    <AbsoluteFill style={{ opacity: 1 - ease(f, TURN + 6, TURN + 20) }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 900, opacity: ease(f, TITLE, TITLE + 14), background: "linear-gradient(rgba(241,233,216,0.97) 0%, rgba(241,233,216,0.9) 66%, rgba(241,233,216,0))" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 196, display: "flex", justifyContent: "center" }}>
        <TerraformMark size={128} f={f} at={TITLE + 2} />
      </div>
      <FocusWords lines={["Terraform", "Deep Dive"]} at={TITLE + 8} size={134} lh={138} align="center" style={{ position: "absolute", left: 0, right: 0, top: 356 }} />
      <div style={{ position: "absolute", left: 540 - 170 * ease(f, TITLE + 18, TITLE + 30), width: 340 * ease(f, TITLE + 18, TITLE + 30), top: 660, height: 9, background: COL.red }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 690, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 46, letterSpacing: 6, color: COL.red, opacity: ease(f, TITLE + 22, TITLE + 32) }}>WORLD 1</div>
    </AbsoluteFill>
  );
};

const World: React.FC = () => {
  const f = useCurrentFrame();
  const model = useAdam();
  const s = shotAt(f);
  const { sx, sy, split } = impactState(f, IMPACTS);
  const calm = ease(f, TURN, OPENING_FRAMES - 2); // the camera settles so the join cannot be seen
  if (!model) return null;
  return (
    <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${1.03 - 0.01 * calm})`, filter: worldFilter(f, s.keys, split) }}>
      <ThreeCanvas width={1080} height={1920} flat shadows>
        <Lights mood={s.mood} at={s.at} flicker={[ZERO, ZERO + 24]} />
        <Rig keys={s.keys} shake={[sx, sy]} keyI={s.mood.key} rimI={s.mood.rim} handheld={0.8 * (1 - calm)} />
        <Stage model={model} mood={s.mood}>
          {f < TUNNEL && <Office front={!!s.front} />}
          {f >= TUNNEL && f < WORLDS && <Tunnel />}
          {f >= WORLDS && f < LAND - 12 && <Worlds />}
          {f >= LAND - 12 && <World1 />}
          {(f < TUNNEL || f >= LAND - 12) && <Floor tint={s.mood.floor} />}
        </Stage>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

// ---------------- sound ----------------

const Sound: React.FC = () => (
  <>
    {[0, 6, 13, 19, 27, 33, 78, 83, 88].map((a) => <Sfx key={`t${a}`} at={a + 2} src="click" volume={0.2} dur={6} />)}
    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => <Sfx key={`c${i}`} at={i * 30} src="tick" volume={0.25 + i * 0.045} dur={8} />)}
    <Sfx at={GETS_IT} src="stamp" volume={0.4} dur={20} />
    <Sfx at={ROLL} src="whoosh" volume={0.34} dur={25} />
    <Sfx at={ZERO} src="stamp" volume={0.8} dur={20} />
    <Sfx at={ZERO} src="boom" volume={0.6} dur={30} />
    <Sfx at={ZERO + 4} src="powerdown" volume={0.5} dur={40} />
    <Sfx at={ZERO + 12} src="glitch" volume={0.3} dur={18} />
    <Sfx at={WIND + 2} src="whoosh" volume={0.35} dur={25} />
    <Sfx at={LIFT} src="whoosh" volume={0.5} dur={25} />
    <Sfx at={SLAM} src="stamp" volume={0.85} dur={20} />
    <Sfx at={SLAM} src="boom" volume={0.5} dur={30} />
    {[SLAM + 30, SLAM + 42].map((a) => <Sfx key={a} at={a} src="kick" volume={0.55} dur={14} />)}
    <Sfx at={DIVE + 4} src="whoosh" volume={0.5} dur={25} />
    <Sfx at={WORLDS - 2} src="whoosh" volume={0.4} dur={25} />
    {Array.from({ length: 16 }, (_, i) => <Sfx key={`w${i}`} at={WORLDS + 4 + i * 3.4} src="tick" volume={0.26} dur={8} />)}
    <Sfx at={LAND} src="stamp" volume={0.7} dur={20} />
    <Sfx at={LAND} src="boom" volume={0.4} dur={30} />
    <Sfx at={TITLE} src="whoosh" volume={0.34} dur={25} />
  </>
);

export const Opening: React.FC = () => {
  const f = useCurrentFrame();
  const { flash } = impactState(f, IMPACTS);
  return (
    <AbsoluteFill style={{ background: "#0B1626" }}>
      <EffectDefs />
      <World />
      <Countdown />
      <Glass />
      <OpeningTitle />
      <Captions words={WORDS} />
      <Finish flash={flash} />
      <Sound />
    </AbsoluteFill>
  );
};
