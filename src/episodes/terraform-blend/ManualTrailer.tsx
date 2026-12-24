import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, random, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BACK, CL } from "../../components/anim";
import { Sfx } from "../../components/EpisodeShell";
import { BRAND } from "../../brand";
import { MONO, PLEX, TerraformMark, ease, popIn } from "./look";
import { DISCLAIMER, HEAD } from "./trailerData";
import { COL, CamKey, Card, Computer, Database, Floor, G, LOGO_GEOS, Label, Padlock, Rig, Seg, Solid, camAt, drawCard, drawTerm, useCanvasTex } from "./world3d";

// The Terraform trailer in the 1980s manual style, as a 35-second 3D trailer.
// One continuous camera flies across a 3D world drawn like the style frame (styles7/style1.jpg):
// the database shatters (and un-shatters for the rewind), a replacement rises, the state locks,
// a server grows, a scanner finds the password, the graph builds, a stamp blocks a bucket,
// the topics fly past, infrastructure drops into place, and the logo assembles in 3D.

const S = {
  hook: [0, 48],
  apply: [48, 96],
  field: [96, 174],
  destroy: [174, 260],
  lock: [260, 336],
  drift: [336, 412],
  secret: [412, 488],
  graph: [488, 564],
  policy: [564, 640],
  montage: [640, 800],
  build: [800, 910],
  reveal: [910, 1030],
  end: [1030, 1090],
} as const;
type B = keyof typeof S;
export const MANUAL_FRAMES = S.end[1];
const WORD = 20;
// Two clips from each season, none already shown in the trailer, as short titles of similar length
// ("Declarative" is short for the clip "Declarative + idempotent"). One big title per card,
// all at the same type size.
const MORE = ["Declarative", "HCL anatomy", "State", "Providers", "Modules", "Environments", "CI/CD", "OpenTofu"];
const X = 72;

const OUTE = (t: number) => 1 - Math.pow(1 - t, 3);
const DB_A: [number, number, number] = [3.7, 0, 1.4];
const PWY = 4.0 - (140 + 130 * 6 + 65) * 0.003; // the password line on the state file

// events (global frames)
const EV = {
  hookHit: 2,
  shatter: 196,
  rise: 224,
  lockShut: 304,
  grow: 372,
  scanHit: 456,
  graph: [496, 512, 528],
  stamp: 610,
  drops: [818, 830, 842, 854],
  logo: [4, 10, 16, 22],
};
const IMPACTS: { at: number; amp: number; flash: number }[] = [
  { at: EV.hookHit, amp: 10, flash: 0.4 },
  { at: EV.shatter, amp: 16, flash: 0.45 },
  { at: EV.lockShut, amp: 8, flash: 0.18 },
  { at: EV.scanHit, amp: 6, flash: 0.14 },
  { at: EV.stamp, amp: 12, flash: 0.25 },
  { at: S.montage[0], amp: 0, flash: 0.3 },
  { at: S.build[0], amp: 0, flash: 0.3 },
  ...MORE.slice(1).map((_, i) => ({ at: S.montage[0] + (i + 1) * WORD, amp: 4, flash: 0.1 })),
  ...EV.drops.map((d) => ({ at: d + 10, amp: 5, flash: 0 })),
  { at: S.reveal[0] + 36, amp: 8, flash: 0.14 },
  { at: S.reveal[0] + 82, amp: 5, flash: 0.1 },
];

// shatter time for the database at station A
const shatterT = (f: number) => {
  if (f < 30) return interpolate(f, [0, 28], [0.32, 0.62], CL); // flash-forward, slow motion
  if (f < 48) return interpolate(f, [30, 46], [0.62, 0], { ...CL, easing: (t) => t * t }); // rewind
  if (f < EV.shatter) return 0;
  return interpolate(f, [EV.shatter, EV.shatter + 5, EV.shatter + 24, EV.shatter + 42], [0.03, 0.3, 0.5, 1.4], CL);
};

// ---------------- camera path (one take, with cuts into the montage and the build) ----------------
// one hard cut per card, on the kick, each from a different angle (front, low, high, side, dutch)
const cardAt = (i: number) => S.montage[0] + i * WORD;
const ANG: number[][] = [
  [0.6, 0.25, 10.6, 0.1, 0.05, 8.3, 0],
  [0.0, -1.3, 9.4, 0.0, -1.0, 7.9, 0.07],
  [0.4, 3.0, 9.6, 0.1, 2.3, 8.1, -0.05],
  [-3.0, 0.3, 8.8, -2.2, 0.2, 7.9, 0],
  [2.4, -1.0, 9.0, 1.5, -0.8, 7.9, -0.07],
  [-1.8, 2.6, 9.4, -1.0, 2.0, 8.0, 0.05],
  [0, 0.1, 12.5, 0, 0.05, 7.8, 0],
  [0, -1.5, 9.8, 0, -1.0, 7.6, 0],
];
const MONTAGE_KEYS: CamKey[] = MORE.flatMap((_, i) => {
  const z = -i * 14;
  const [sx, sy, sz, ex, ey, ez, r] = ANG[i];
  return [
    [cardAt(i) + (i === 0 ? 1 : 0), 200 + sx, 1.7 + sy, z + sz, 200, 1.7, z, 34, r] as CamKey,
    [cardAt(i) + WORD - 1, 200 + ex, 1.7 + ey, z + ez, 200, 1.7, z, 34, r * 0.6] as CamKey,
  ];
});
const KEYS: CamKey[] = [
  // flash-forward: low, close, orbiting the exploding database
  [0, 6.4, 0.5, 5.8, 3.7, 1.3, 1.4, 38, -0.06],
  [28, 1.4, 0.7, 5.4, 3.7, 1.2, 1.4, 38, 0.04],
  [30, 1.4, 0.7, 5.4, 3.7, 1.2, 1.4, 38, 0.04],
  // rewind lands tight on the command being typed, then pulls back
  [48, -0.47, 2.27, 4.4, -0.47, 2.22, 0.7, 30],
  [66, -0.4, 2.25, 4.2, -0.4, 2.2, 0.7, 30],
  [90, 0.0, 1.95, 9.4, 0, 1.62, 0.7, 30],
  // the plan: room goes dark, then a dolly zoom on "forces replacement"
  [96, 0.0, 1.9, 9.6, 0, 1.6, 0.7, 30],
  [112, 0.0, 1.85, 9.3, 0, 1.62, 0.7, 30],
  [130, 0.0, 1.85, 9.0, 0, 1.66, 0.7, 30],
  [150, 0.0, 1.85, 5.6, 0, 1.66, 0.7, 48.8],
  [158, 0.0, 1.82, 5.5, 0, 1.64, 0.7, 49.5],
  [174, 0.0, 1.72, 6.0, 0, 1.56, 0.7, 46],
  // bullet-time orbit round the shattering database, then up for the new one
  [186, 6.8, 1.2, 6.0, 3.7, 1.0, 1.4, 34, -0.05],
  [196, 6.2, 1.1, 5.5, 3.7, 1.0, 1.4, 34, -0.04],
  [222, 0.9, 2.4, 5.3, 3.7, 1.0, 1.4, 34, 0.04],
  [240, 5.8, 3.9, 9.6, 3.6, 1.0, 1.3, 34],
  [258, 5.4, 3.1, 10.0, 3.6, 1.1, 1.3, 34],
  // lock: worm's-eye between the two terminals, the padlock drops into frame
  [270, 14.0, 0.4, 9.8, 14, 1.5, -0.4, 50, 0.03],
  [304, 14.0, 0.55, 9.3, 14, 1.45, -0.3, 50],
  [336, 14.0, 1.05, 5.4, 14, 1.4, -0.3, 44, -0.03],
  // drift: low hero shot, the server towers over the lens
  [346, 25.7, 0.3, 8.6, 28.3, 1.9, 0.0, 46, 0.05],
  [372, 26.0, 0.3, 8.0, 28.3, 2.0, 0.0, 46, 0.03],
  [412, 26.3, 0.35, 7.5, 28.3, 2.1, 0.0, 46],
  // secrets: raking angle tracking down with the scanner, then square on the password
  [422, 44.8, 3.6, 5.8, 42, 2.6, 0, 34, -0.06],
  [452, 43.4, PWY + 0.7, 5.0, 42, PWY + 0.2, 0, 34, -0.03],
  [466, 41.96, PWY + 0.3, 9.5, 41.96, PWY, 0.1, 30],
  [488, 41.96, PWY + 0.25, 9.1, 41.96, PWY, 0.1, 30],
  // graph: straight down on the blueprint, rotating, then craning down
  [498, 56.0, 11.5, 0.7, 56, 0, -0.25, 38, -0.12],
  [534, 56.0, 11.0, 0.75, 56, 0, -0.25, 38, 0.04],
  [564, 56.0, 7.6, 9.2, 56, 0.2, -0.3, 38],
  // policy: high angle, the stamp comes down past the lens
  [574, 70.0, 6.9, 5.7, 70, 0.8, 0.4, 40],
  [604, 70.0, 6.5, 5.3, 70, 0.8, 0.4, 40],
  [640, 70.0, 6.2, 5.0, 70, 0.8, 0.4, 40],
  ...MONTAGE_KEYS,
  [800, 200, 1.7 - 1.0, -7 * 14 + 7.5, 200, 1.7, -98, 34],
  // build: low from the side, craning up into the hero shot
  [801, 302.4, 0.6, 7.6, 300, 1.3, -0.6, 40, 0.06],
  [850, 301.0, 2.0, 9.4, 300, 1.1, -0.4, 38, 0.02],
  [910, 299.2, 5.6, 10.2, 300, 0.9, -0.4, 34],
];

// camera speed → horizontal motion blur for whip moves (cuts excluded)
const CUTS = [640, 800, ...MORE.slice(1).map((_, i) => cardAt(i + 1) - 1)];
const camSpeed = (f: number) => {
  if (CUTS.includes(f)) return 0;
  return camAt(f, KEYS).pos.distanceTo(camAt(f + 1, KEYS).pos);
};
const WHIP = [6, 12, 18, 24];

// ---------------- station A: computer + database ----------------

type L = { segs: Seg[]; at: number; type?: boolean }[];
const typedLines = (f: number, lines: L, first = 1.6) =>
  lines.map((l, i) => {
    const full = l.segs.map((s) => s[0]).join("").length;
    const typing = i === 0 || l.type;
    return { segs: l.segs, chars: typing ? Math.min(full, Math.max(0, Math.floor((f - l.at) * first))) : f >= l.at ? full : 0 };
  });

const W_ = COL.text;
const PLAN: L = [
  { segs: [["$ terraform apply", COL.dim, true]], at: 0 },
  { segs: [], at: 0 },
  { segs: [["  # aws_db_instance.orders must be replaced", W_, true]], at: 104 },
  { segs: [["-", COL.hot, true], ["/", W_], ["+", COL.green, true], [' resource "aws_db_instance" "orders" {', W_]], at: 107 },
  { segs: [["      ~ storage_encrypted = false -> true ", W_], ["# forces replacement", COL.hot, true]], at: 110 },
  { segs: [["    }", W_]], at: 113 },
  { segs: [], at: 0 },
  { segs: [["Plan: 1 to add, 0 to change, ", W_], ["1 to destroy.", COL.hot, true]], at: 118 },
  { segs: [], at: 0 },
  { segs: [["  Enter a value: ", W_], ["yes", COL.hot, true]], at: 152, type: true },
];
const APPLY: L = [
  { segs: [["$ terraform apply", COL.green, true]], at: 54 },
  { segs: [], at: 0 },
  { segs: [["Terraform will perform", COL.dim]], at: 80 },
  { segs: [["the following actions:", COL.dim]], at: 82 },
];
const DESTROY: L = [
  { segs: [["aws_db_instance.orders:", W_, true]], at: 182 },
  { segs: [["  Destroying...", COL.hot, true]], at: 190 },
  { segs: [], at: 0 },
  { segs: [["aws_db_instance.orders:", W_, true]], at: 228 },
  { segs: [["  Creating...", COL.green, true]], at: 232 },
];

const StationA: React.FC = () => {
  const f = useCurrentFrame();
  const screen = useCanvasTex(2048, 1456, (ctx) => {
    if (f < 96) drawTerm(ctx, 2048, 1456, typedLines(f, APPLY, 1.1), { size: 96, frame: f, cursor: true });
    else if (f < 178) drawTerm(ctx, 2048, 1456, typedLines(f, PLAN, 1.1), { size: 52, pad: 80, lh: 96, frame: f, hi: 4, hiP: ease(f, 132, 142), cursor: true });
    else drawTerm(ctx, 2048, 1456, typedLines(f, DESTROY), { size: 96, frame: f, cursor: true });
    if (f >= 138 && f < 178) {
      const s = popIn(f, 138, 10);
      ctx.save();
      ctx.translate(1120, 666);
      ctx.scale(s, s);
      ctx.fillStyle = COL.red;
      ctx.fillRect(0, 0, 760, 76);
      ctx.fillStyle = COL.card;
      ctx.font = '700 50px "IBM Plex Mono"';
      ctx.textBaseline = "middle";
      ctx.fillText("CAN'T CHANGE IN PLACE", 30, 40);
      ctx.restore();
    }
  });
  const t = shatterT(f);
  const rise = interpolate(f, [EV.rise, EV.rise + 18], [0, 1], { ...CL, easing: BACK });
  return (
    <group>
      <Computer screen={screen} />
      {(f < EV.rise || t > 0.02) && <Database position={DB_A} t={t} label="orders-db" />}
      {f >= EV.rise && <Database position={DB_A} t={0} label="orders-db" tag="NEW" rise={rise} />}
    </group>
  );
};

// ---------------- station B: state locking ----------------

const StationB: React.FC = () => {
  const f = useCurrentFrame();
  const scr1 = useCanvasTex(1024, 728, (ctx) =>
    drawTerm(
      ctx,
      1024,
      728,
      typedLines(f, [
        { segs: [["$ terraform apply", COL.green, true]], at: 268 },
        { segs: [["Acquiring state lock.", COL.green]], at: 286 },
        { segs: [["This may take a few", COL.green]], at: 288 },
        { segs: [["moments...", COL.green]], at: 290 },
      ]),
      { size: 50, frame: f, cursor: true },
    ),
  );
  const scr2 = useCanvasTex(1024, 728, (ctx) =>
    drawTerm(
      ctx,
      1024,
      728,
      typedLines(f, [
        { segs: [["$ terraform apply", COL.green, true]], at: 274 },
        { segs: [["Error: Error acquiring", COL.hot, true]], at: EV.lockShut + 2 },
        { segs: [["the state lock", COL.hot, true]], at: EV.lockShut + 2 },
      ]),
      { size: 50, frame: f, cursor: true },
    ),
  );
  const doc = useCanvasTex(600, 760, (ctx) =>
    drawCard(ctx, 600, 760, () => {
      ctx.fillStyle = COL.navy;
      ctx.font = '700 46px "IBM Plex Mono"';
      ctx.fillText("terraform", 50, 110);
      ctx.fillText(".tfstate", 50, 166);
      ctx.fillStyle = "rgba(30,62,102,0.35)";
      for (let i = 0; i < 7; i++) ctx.fillRect(50, 240 + i * 66, i % 2 ? 360 : 480, 22);
    }),
  );
  const drop = interpolate(f, [EV.lockShut - 10, EV.lockShut], [3.4, 0], { ...CL, easing: (t) => t * t });
  const bounce = f > EV.lockShut && f < EV.lockShut + 10 ? Math.sin(((f - EV.lockShut) / 10) * Math.PI) * 0.12 : 0;
  const shut = f >= EV.lockShut ? 1 : 0;
  const ped = useMemo(() => G.box(1.7, 0.6, 1.5), []);
  return (
    <group position={[14, 0, 0]}>
      <Computer screen={scr1} position={[-1.08, 0, 2.0]} rotation={[0, 0.3, 0]} scale={0.44} />
      <Computer screen={scr2} position={[1.08, 0, 2.0]} rotation={[0, -0.3, 0]} scale={0.44} />
      <Solid geo={ped} position={[0, 0.3, -0.4]} />
      <Card w={1.2} h={1.52} tex={doc} position={[0, 1.38, -0.4]} depth={0.12} />
      {f > EV.lockShut - 12 && <Padlock position={[0, 1.22 + drop + bounce, -0.04]} shut={shut} />}
    </group>
  );
};

// ---------------- station C: drift ----------------

const StationC: React.FC = () => {
  const f = useCurrentFrame();
  const grow = interpolate(f, [EV.grow, EV.grow + 16], [0, 1], { ...CL, easing: BACK });
  const large = f >= EV.grow + 8;
  const code = useCanvasTex(1100, 720, (ctx) =>
    drawCard(ctx, 1100, 720, () => {
      ctx.fillStyle = COL.red;
      ctx.font = '700 44px "IBM Plex Mono"';
      ctx.fillText("THE CODE  ·  main.tf", 60, 110);
      ctx.fillStyle = COL.navy;
      ctx.font = '700 62px "IBM Plex Mono"';
      ctx.fillText("instance_type =", 60, 330);
      ctx.fillText('  "t3.small"', 60, 430);
    }),
  );
  const face = useCanvasTex(512, 1024, (ctx) => {
    ctx.fillStyle = COL.beige;
    ctx.fillRect(0, 0, 512, 1024);
    ctx.fillStyle = "rgba(30,62,102,0.55)";
    for (let i = 0; i < 9; i++) ctx.fillRect(60, 120 + i * 86, 392, 30);
    ctx.fillStyle = large ? COL.red : COL.navy;
    ctx.fillRect(40, 880, 432, 110);
    ctx.fillStyle = COL.card;
    ctx.font = '700 64px "IBM Plex Mono"';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(large ? "t3.large" : "t3.small", 256, 936);
  });
  const neq = useCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = COL.red;
    ctx.font = '700 230px "IBM Plex Sans"';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("≠", 128, 140);
  });
  const h = 1.5 + 1.3 * grow;
  const tower = useMemo(() => G.box(1.1, 1, 1.1), []);
  const stand = useMemo(() => G.box(0.2, 1.65, 0.2), []);
  const ns = 1.1 * popIn(f, EV.grow + 20, 10);
  return (
    <group position={[28, 0, 0]}>
      <Solid geo={stand} position={[0, 0.82, -1.7]} />
      <Card w={2.6} h={1.7} tex={code} position={[0, 2.5, -1.6]} />
      <group position={[0, 0, 1.0]} rotation={[0, -0.3, 0]}>
        <Solid geo={tower} position={[0, h / 2, 0]} scale={[1, h, 1]} />
        <mesh position={[0, h / 2, 0.553]}>
          <planeGeometry args={[1.0, h * 0.94]} />
          <meshBasicMaterial map={face} toneMapped={false} />
        </mesh>
      </group>
      {ns > 0.01 && <Label tex={neq} position={[1.3, 2.0, 0.2]} scale={[ns, ns]} />}
    </group>
  );
};

// ---------------- station D: secrets in state ----------------

const STATE = ['"type": "aws_db_instance",', '"name": "orders",', '"instances": [{', '  "attributes": {', '    "engine": "postgres",', '    "username": "admin",', '    "password": "Sup3rS3cret!",', '    "port": 5432,'];
const PW = 6;
const StationD: React.FC = () => {
  const f = useCurrentFrame();
  const hit = ease(f, EV.scanHit, EV.scanHit + 6);
  const scan = interpolate(f, [420, EV.scanHit - 2], [0, PW], { ...CL, easing: (t) => 1 - (1 - t) * (1 - t) });
  const doc = useCanvasTex(1000, 1300, (ctx) =>
    drawCard(ctx, 1000, 1300, () => {
      ctx.fillStyle = COL.red;
      ctx.font = '700 40px "IBM Plex Mono"';
      ctx.fillText("terraform.tfstate", 60, 90);
      STATE.forEach((l, i) => {
        const red = i === PW && hit > 0.5;
        const y = 140 + 130 * i + 65;
        if (red) {
          ctx.fillStyle = "rgba(217,70,47,0.16)";
          ctx.fillRect(30, y - 60, 940, 120);
        }
        ctx.fillStyle = red ? COL.red : `rgba(30,62,102,${hit > 0.5 && i !== PW ? 0.4 : 1})`;
        ctx.font = `${red ? 700 : 500} 46px "IBM Plex Mono"`;
        ctx.textBaseline = "middle";
        ctx.fillText(l, 60, y);
      });
    }),
  );
  const beamY = 4.0 - (140 + 130 * scan + 65) * 0.003;
  const beam = useMemo(() => G.box(3.15, 0.36, 0.06), []);
  const beamMat = useMemo(() => new THREE.MeshBasicMaterial({ color: COL.red, transparent: true, opacity: 0.22 }), []);
  return (
    <group position={[42, 0, 0]}>
      <Card w={3.0} h={3.9} tex={doc} position={[0, 2.05, 0]} />
      {f > 418 && <Solid geo={beam} material={beamMat} edge={COL.red} position={[0, beamY, 0.1]} shadow={false} />}
    </group>
  );
};

// ---------------- station E: the dependency graph ----------------

const NODE = G.box(1.8, 0.6, 1.1);
const NODES = [
  { id: "vpc", n: 1, p: [0, 0, -2.3] as [number, number, number], at: EV.graph[0] },
  { id: "subnet", n: 2, p: [0, 0, -0.4] as [number, number, number], at: EV.graph[1] },
  { id: "web", n: 3, p: [-1.6, 0, 1.6] as [number, number, number], at: EV.graph[2] },
  { id: "db", n: 3, p: [1.6, 0, 1.6] as [number, number, number], at: EV.graph[2] },
];
const NodeTop: React.FC<{ id: string; n: number }> = ({ id, n }) => {
  const tex = useCanvasTex(720, 440, (ctx) =>
    drawCard(
      ctx,
      720,
      440,
      () => {
        ctx.fillStyle = COL.red;
        ctx.beginPath();
        ctx.arc(100, 100, 62, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = COL.card;
        ctx.font = '700 72px "IBM Plex Sans"';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(n), 100, 104);
        ctx.fillStyle = COL.navy;
        ctx.font = '700 120px "IBM Plex Mono"';
        ctx.fillText(id, 380, 250);
      },
      false,
    ),
  );
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.302, 0]}>
      <planeGeometry args={[1.8, 1.1]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
};
const BEAM_GEO = G.cyl(0.06, 0.06, 1, 12);
const BALL_GEO = new THREE.SphereGeometry(0.13, 16, 12);
const Beam: React.FC<{ from: [number, number, number]; to: [number, number, number]; at: number }> = ({ from, to, at }) => {
  const f = useCurrentFrame();
  const p = ease(f, at, at + 10);
  if (p <= 0) return null;
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const len = a.distanceTo(b);
  const mid = a.clone().lerp(b, p / 2);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  const pulse = a.clone().lerp(b, (((f - at - 10) % 20) + 20) % 20 / 20);
  return (
    <>
      <mesh geometry={BEAM_GEO} position={mid} rotation={e} scale={[1, len * p, 1]}>
        <meshLambertMaterial color={COL.navy} />
      </mesh>
      {f > at + 10 && (
        <mesh geometry={BALL_GEO} position={pulse}>
          <meshBasicMaterial color={COL.red} />
        </mesh>
      )}
    </>
  );
};
const StationE: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group position={[56, 0, 0]} scale={0.72}>
      {NODES.map((nd) => {
        const t = interpolate(f, [nd.at, nd.at + 12], [0, 1], { ...CL, easing: BACK });
        return (
          <group key={nd.id} position={[nd.p[0], 0.3 + (1 - Math.min(1, t)) * 2.5, nd.p[2]]} scale={[Math.max(0.001, t), Math.max(0.001, t), Math.max(0.001, t)]} visible={t > 0}>
            <Solid geo={NODE} />
            <NodeTop id={nd.id} n={nd.n} />
          </group>
        );
      })}
      <Beam from={[0, 0.3, -1.75]} to={[0, 0.3, -0.95]} at={EV.graph[1] - 4} />
      <Beam from={[-0.5, 0.3, 0.15]} to={[-1.3, 0.3, 1.05]} at={EV.graph[2] - 4} />
      <Beam from={[0.5, 0.3, 0.15]} to={[1.3, 0.3, 1.05]} at={EV.graph[2] - 4} />
    </group>
  );
};

// ---------------- station F: policy blocks a public bucket ----------------

const BUCKET_MAT = new THREE.MeshLambertMaterial({ color: COL.beige, side: THREE.DoubleSide });
const StationF: React.FC = () => {
  const f = useCurrentFrame();
  const card = useCanvasTex(1200, 560, (ctx) =>
    drawCard(ctx, 1200, 560, () => {
      ctx.fillStyle = COL.navy;
      ctx.font = '700 54px "IBM Plex Mono"';
      ctx.fillText("# aws_s3_bucket_acl.uploads", 60, 150);
      ctx.fillText("  will be created", 60, 240);
      ctx.fillStyle = COL.red;
      ctx.fillText('+ acl = "public-read"', 60, 400);
    }),
  );
  const stampTex = useCanvasTex(1200, 420, (ctx) => {
    ctx.fillStyle = COL.card;
    ctx.fillRect(0, 0, 1200, 420);
    ctx.strokeStyle = COL.red;
    ctx.lineWidth = 34;
    ctx.strokeRect(17, 17, 1166, 386);
    ctx.fillStyle = COL.red;
    ctx.font = '700 230px "IBM Plex Sans"';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("BLOCKED", 600, 222);
  });
  const bucket = useMemo(() => G.cyl(0.95, 0.72, 1.5, 40, true), []);
  const bottom = useMemo(() => G.cyl(0.72, 0.72, 0.06, 40), []);
  const drop = interpolate(f, [EV.stamp - 8, EV.stamp], [5, 0], { ...CL, easing: (t) => t * t });
  const tilt = interpolate(f, [EV.stamp - 8, EV.stamp], [0.6, -0.1], CL);
  return (
    <group position={[70, 0, 0]}>
      <group position={[0, 0, -1.2]}>
        <Solid geo={bucket} position={[0, 0.75, 0]} material={BUCKET_MAT} />
        <Solid geo={bottom} position={[0, 0.03, 0]} />
      </group>
      <Card w={2.6} h={1.2} tex={card} position={[0, 0.75, 0.5]} rotation={[-0.75, 0, 0]} />
      {f > EV.stamp - 9 && <Card w={2.8} h={0.98} tex={stampTex} position={[0, 0.84 + drop, 0.6]} rotation={[-0.75, 0, tilt]} depth={0.14} />}
    </group>
  );
};

// ---------------- montage: topics fly past ----------------

const WordCard: React.FC<{ i: number }> = ({ i }) => {
  const word = MORE[i];
  const tex = useCanvasTex(1280, 570, (ctx) =>
    drawCard(ctx, 1280, 570, () => {
      ctx.fillStyle = COL.red;
      ctx.fillRect(560, 120, 160, 16);
      ctx.fillStyle = COL.navy;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      // one size for every card: the largest that fits the longest title
      let size = 170;
      ctx.font = `700 ${size}px "IBM Plex Sans"`;
      while (Math.max(...MORE.map((w) => ctx.measureText(w).width)) > 1080 && size > 60) {
        size -= 4;
        ctx.font = `700 ${size}px "IBM Plex Sans"`;
      }
      ctx.fillText(word, 640, 330);
    }),
  );
  // each card snaps in on its cut
  const f = useCurrentFrame();
  const t = interpolate(f, [S.montage[0] + i * WORD, S.montage[0] + i * WORD + 7], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const side = i % 2 === 0 ? 1 : -1;
  return (
    <group position={[200, 1.7, -i * 14]} scale={0.86 + 0.14 * t} rotation={[0, side * 0.22 * (1 - t), side * -0.03 * (1 - t)]}>
      <Card w={2.3} h={1.03} tex={tex} position={[0, 0, 0]} />
    </group>
  );
};

// ---------------- station G: code becomes infrastructure ----------------

const CODE = ['resource "aws_vpc" "main" { … }', 'resource "aws_subnet" "app" { … }', 'resource "aws_instance" "web" { … }', 'resource "aws_db_instance" "orders" { … }'];
const Dust: React.FC<{ at: number; position: [number, number, number]; r: number }> = ({ at, position, r }) => {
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
const BLabel: React.FC<{ text: string; at: number; position: [number, number, number] }> = ({ text, at, position }) => {
  const f = useCurrentFrame();
  const tex = useCanvasTex(400, 140, (ctx) => {
    ctx.fillStyle = COL.navy;
    ctx.fillRect(0, 0, 400, 140);
    ctx.fillStyle = COL.card;
    ctx.font = '700 76px "IBM Plex Mono"';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 200, 74);
  });
  const s = popIn(f, at, 10);
  return s > 0.01 ? <Label tex={tex} position={position} scale={[0.7 * s, 0.245 * s]} /> : null;
};
const StationG: React.FC = () => {
  const f = useCurrentFrame();
  const code = useCanvasTex(1400, 660, (ctx) =>
    drawCard(ctx, 1400, 660, () => {
      ctx.fillStyle = COL.red;
      ctx.font = '700 44px "IBM Plex Mono"';
      ctx.fillText("main.tf", 60, 100);
      CODE.forEach((l, i) => {
        if (f < EV.drops[i] - 8) return;
        const lit = interpolate(f, [EV.drops[i] - 8, EV.drops[i] - 4, EV.drops[i] + 10], [0, 1, 0], CL);
        if (lit > 0) {
          ctx.fillStyle = `rgba(217,70,47,${0.18 * lit})`;
          ctx.fillRect(40, 150 + i * 120, 1320, 100);
        }
        ctx.fillStyle = COL.navy;
        ctx.font = '700 52px "IBM Plex Mono"';
        ctx.textBaseline = "middle";
        ctx.fillText(l, 60, 200 + i * 120);
      });
    }),
  );
  const vpc = useMemo(() => G.box(3.4, 0.3, 2.6), []);
  const sub = useMemo(() => G.box(2.4, 0.25, 1.7), []);
  const web = useMemo(() => G.box(0.55, 0.85, 0.55), []);
  const db = useMemo(() => G.cyl(0.34, 0.34, 0.8, 40), []);
  const y = (i: number, rest: number) => rest + interpolate(f, [EV.drops[i], EV.drops[i] + 10], [8, 0], { ...CL, easing: (t) => t * t });
  const vis = (i: number) => f >= EV.drops[i];
  return (
    <group position={[300, 0, 0]}>
      <Card w={3.0} h={1.42} tex={code} position={[0, 1.55, -1.7]} rotation={[-0.08, 0, 0]} />
      {vis(0) && <Solid geo={vpc} position={[0, y(0, 0.15), 0.4]} />}
      {vis(1) && <Solid geo={sub} position={[0, y(1, 0.425), 0.4]} color={COL.card} />}
      {vis(2) && <Solid geo={web} position={[-0.55, y(2, 0.975), 0.4]} />}
      {vis(3) && <Solid geo={db} position={[0.6, y(3, 0.95), 0.4]} />}
      {EV.drops.map((d, i) => (
        <Dust key={d} at={d + 10} position={[i === 2 ? -0.55 : i === 3 ? 0.6 : 0, i < 2 ? 0.02 + i * 0.3 : 0.56, 0.4]} r={i === 0 ? 2.0 : i === 1 ? 1.4 : 0.45} />
      ))}
      <BLabel text="vpc" at={870} position={[-1.15, 0.45, 1.95]} />
      <BLabel text="subnet" at={874} position={[1.15, 0.75, 1.55]} />
      <BLabel text="web" at={878} position={[-1.25, 1.25, 0.55]} />
      <BLabel text="db" at={882} position={[1.3, 1.25, 0.55]} />
    </group>
  );
};

// ---------------- lighting moods: every scene gets its own light ----------------

type Mood = { bg: string; near: number; far: number; hemi: number; amb: number; key: number; rim: number; floor: string; spot: number; ink: number };
const MOODS: Record<string, Mood> = {
  day: { bg: "#F1E9D8", near: 16, far: 44, hemi: 1.05, amb: 0.35, key: 1.25, rim: 0.55, floor: "#FFFFFF", spot: 0, ink: 0 },
  dim: { bg: "#4C5870", near: 9, far: 30, hemi: 0.34, amb: 0.08, key: 0.32, rim: 0.7, floor: "#8E97AA", spot: 0, ink: 1 },
  night: { bg: "#0B1626", near: 9, far: 28, hemi: 0.22, amb: 0.05, key: 0.12, rim: 1.0, floor: "#5A6C8E", spot: 2.3, ink: 1 },
  cold: { bg: "#13243B", near: 9, far: 30, hemi: 0.3, amb: 0.08, key: 0.2, rim: 1.1, floor: "#6E81A4", spot: 2.0, ink: 1 },
  blue: { bg: "#1B3A63", near: 14, far: 40, hemi: 0.95, amb: 0.3, key: 0.9, rim: 0.6, floor: "#6A90C8", spot: 0, ink: 1 },
};
const MOOD_KEYS: [number, keyof typeof MOODS][] = [
  [0, "night"], [38, "night"], [48, "day"], [100, "day"], [124, "dim"], [176, "dim"], [186, "night"],
  [262, "night"], [270, "cold"], [336, "cold"], [344, "day"], [412, "day"], [420, "night"], [488, "night"],
  [496, "blue"], [564, "blue"], [572, "night"], [800, "night"], [801, "day"], [910, "day"],
];
const C1 = new THREE.Color();
const C2 = new THREE.Color();
const mixHex = (a: string, b: string, t: number) => "#" + C1.set(a).lerp(C2.set(b), t).getHexString();
const moodAt = (f: number): Mood => {
  let i = MOOD_KEYS.findIndex((k) => k[0] > f);
  if (i === -1) return MOODS[MOOD_KEYS[MOOD_KEYS.length - 1][1]];
  if (i === 0) return MOODS[MOOD_KEYS[0][1]];
  const [fa, ma] = MOOD_KEYS[i - 1];
  const [fb, mb] = MOOD_KEYS[i];
  const t = (f - fa) / (fb - fa);
  const A = MOODS[ma];
  const Bm = MOODS[mb];
  const n = (k: keyof Mood) => (A[k] as number) + ((Bm[k] as number) - (A[k] as number)) * t;
  return { bg: mixHex(A.bg, Bm.bg, t), near: n("near"), far: n("far"), hemi: n("hemi"), amb: n("amb"), key: n("key"), rim: n("rim"), floor: mixHex(A.floor, Bm.floor, t), spot: n("spot"), ink: n("ink") };
};

// where the spotlight hangs in each scene
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const spotAt = (f: number) => {
  if (f < 48) return { pos: V(5.2, 7.5, 4.6), tgt: V(3.7, 0.8, 1.4), angle: 0.5, k: 1.7 };
  if (f < 262) return { pos: V(3.7, 8.0, 2.6), tgt: V(3.7, 0.6, 1.4), angle: 0.36, k: f >= EV.rise - 2 ? 1.5 : 1 };
  if (f < 340) return { pos: V(14, 8.0, 0.8), tgt: V(14, 0.8, 0.2), angle: 0.5, k: 1 };
  if (f < 416) return { pos: V(28, 8, 1.5), tgt: V(28, 0, 0.6), angle: 0.4, k: 0 };
  if (f < 492) return { pos: V(42.6, 7.5, 4.5), tgt: V(42, 2.0, 0), angle: 0.36, k: 1 };
  if (f < 568) return { pos: V(56, 9, 0), tgt: V(56, 0, 0), angle: 0.4, k: 0 };
  if (f < 641) return { pos: V(70, 8.0, 2.4), tgt: V(70, 0.7, 0.3), angle: 0.42, k: 1 };
  if (f < 801) {
    const i = Math.min(7, Math.max(0, Math.floor((f - S.montage[0]) / WORD)));
    return { pos: V(200 + (i % 2 ? -1.5 : 1.5), 6.5, -i * 14 + 3.0), tgt: V(200, 1.3, -i * 14), angle: 0.36, k: 1 };
  }
  return { pos: V(300, 8, 2), tgt: V(300, 0, 0), angle: 0.4, k: 0 };
};

// the alarm: the spotlight flickers while the database shatters
const flickerAt = (f: number) => (f >= EV.shatter && f < EV.shatter + 30 ? (random(`fl${Math.floor(f / 2)}`) > 0.45 ? 1.25 : 0.25) : 1);

// a soft volumetric cone under the spotlight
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
const CONE_MAT = new THREE.MeshBasicMaterial({ color: "#CFDDF2", transparent: true, opacity: 0.2, alphaMap: CONE_ALPHA ?? undefined, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
const CONE_GEO = new THREE.ConeGeometry(1, 1, 48, 1, true);
const UP = new THREE.Vector3(0, 1, 0);

const Lights: React.FC<{ mood: Mood }> = ({ mood }) => {
  const f = useCurrentFrame();
  const scene = useThree((st) => st.scene);
  const spot = useRef<THREE.SpotLight>(null);
  const sp = spotAt(f);
  const spotI = mood.spot * sp.k * flickerAt(f);
  const glow = interpolate(f, [100, 124, 176, 188], [0, 3.2, 3.2, 0], CL);
  useLayoutEffect(() => {
    scene.background = new THREE.Color(mood.bg);
    scene.fog = new THREE.Fog(mood.bg, mood.near, mood.far);
    const s = spot.current;
    if (s) {
      s.position.copy(sp.pos);
      s.target.position.copy(sp.tgt);
      s.target.updateMatrixWorld();
    }
  });
  const len = sp.pos.distanceTo(sp.tgt);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, sp.pos.clone().sub(sp.tgt).normalize());
  return (
    <>
      <hemisphereLight args={["#FFFFFF", "#8C9AB0", mood.hemi]} />
      <ambientLight intensity={mood.amb} />
      <spotLight ref={spot} intensity={spotI} angle={sp.angle} penumbra={0.55} decay={0} distance={0} color="#F4F7FF" castShadow={spotI > 0.05} shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} />
      {spotI > 0.05 && (
        <mesh geometry={CONE_GEO} material={CONE_MAT} position={sp.pos.clone().lerp(sp.tgt, 0.5)} quaternion={q} scale={[len * Math.tan(sp.angle) * 0.95, len, len * Math.tan(sp.angle) * 0.95]} renderOrder={5} />
      )}
      {glow > 0 && <pointLight position={[0, 1.7, 2.3]} intensity={glow} color="#5F9BFF" distance={7} decay={1} />}
    </>
  );
};

// ---------------- the world ----------------

const World: React.FC<{ shake: [number, number] }> = ({ shake }) => {
  const f = useCurrentFrame();
  const mood = moodAt(f);
  return (
    <ThreeCanvas width={1080} height={1920} flat shadows>
      <Lights mood={mood} />
      <Rig keys={KEYS} shake={shake} keyI={mood.key} rimI={mood.rim} />
      <Floor tint={mood.floor} />
      <StationA />
      <StationB />
      <StationC />
      <StationD />
      <StationE />
      <StationF />
      {MORE.map((_, i) => (
        <WordCard key={i} i={i} />
      ))}
      <StationG />
    </ThreeCanvas>
  );
};

// ---------------- screen-space type ----------------

const FocusWords: React.FC<{ lines: string[]; at: number; size: number; lh: number; color?: string; align?: "left" | "center"; style?: React.CSSProperties }> = ({ lines, at, size, lh, color = COL.navy, align = "left", style }) => {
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

const rgba = (hex: string, a: number) => {
  const c = C1.set(hex);
  return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;
};
// Scene title; colours follow the scene's light (navy on paper, cream in the dark). g0 = the scene's first frame.
const Title: React.FC<{ tag: string; lines?: string[]; at?: number; g0?: number }> = ({ tag, lines, at = 4, g0 = 0 }) => {
  const f = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  const m = moodAt(f + g0);
  const ink = mixHex(COL.navy, COL.cream, m.ink);
  const o = interpolate(f, [d - 6, d], [1, 0], CL);
  const typed = Math.floor(Math.max(0, f - at) * 1.6);
  const rulesY = 262 + (lines ? lines.length * 80 + 22 : 0);
  return (
    <AbsoluteFill style={{ opacity: o, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: rulesY + 170, background: `linear-gradient(${rgba(m.bg, 0.97)} 0%, ${rgba(m.bg, 0.9)} 62%, ${rgba(m.bg, 0)})` }} />
      <div style={{ position: "absolute", left: X, top: 210, fontFamily: MONO, fontWeight: 700, fontSize: 26, letterSpacing: 6, color: COL.red }}>
        {tag.slice(0, typed)}
        {typed < tag.length && <span style={{ opacity: Math.floor(f / 4) % 2 ? 1 : 0 }}>▌</span>}
      </div>
      {lines && <FocusWords lines={lines} at={at + 4} size={70} lh={80} color={ink} style={{ position: "absolute", left: X - 2, right: 0, top: 256, whiteSpace: "nowrap" }} />}
      <div style={{ position: "absolute", left: X, top: rulesY, width: 200 * ease(f, at + 10, at + 22), height: 8, background: COL.red }} />
      <div style={{ position: "absolute", left: X, top: rulesY + 16, width: 130 * ease(f, at + 13, at + 25), height: 8, background: COL.red }} />
    </AbsoluteFill>
  );
};

const Caption: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const f = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  const o = Math.min(ease(f, at, at + 8), interpolate(f, [d - 6, d], [1, 0], CL));
  return (
    <div style={{ position: "absolute", left: X, right: X, top: 1500, padding: "22px 28px 24px 30px", background: "rgba(251,247,238,0.95)", borderLeft: `8px solid ${COL.red}`, boxShadow: "0 20px 50px rgba(0,0,0,0.16)", fontFamily: PLEX, fontSize: 40, lineHeight: 1.3, color: COL.navy, opacity: o, transform: `translateY(${(1 - ease(f, at, at + 12)) * 40}px)` }}>
      {children}
    </div>
  );
};

// Flash-forward tag, then the tape rewind
const HookOverlay: React.FC = () => {
  const f = useCurrentFrame();
  const rw = interpolate(f, [30, 38], [0, 1], CL) * interpolate(f, [44, 48], [1, 0], CL);
  return (
    <>
      <AbsoluteFill style={{ opacity: rw, backgroundImage: "repeating-linear-gradient(180deg, rgba(255,255,255,0) 0 46px, rgba(255,255,255,0.55) 46px 52px, rgba(11,22,38,0.3) 52px 60px, rgba(255,255,255,0) 60px 140px)", backgroundPosition: `0 ${f * 70}px`, mixBlendMode: "screen" }} />
      <div style={{ position: "absolute", right: X, top: 200, fontFamily: MONO, fontWeight: 700, fontSize: 70, color: COL.cream, letterSpacing: -8, opacity: rw > 0.05 ? (Math.floor(f / 3) % 2 ? 1 : 0.35) : 0 }}>◀◀</div>
    </>
  );
};

// ---------------- reveal: the logo assembles in 3D ----------------

const FLY: [number, number, number, number][] = [
  [-7, 5, -6, -2.6],
  [-8, -3, -4, 2.2],
  [3, -8, -5, -2.0],
  [8, 4, -7, 2.8],
];
const LOGO_MAT = new THREE.MeshStandardMaterial({ color: COL.purple, roughness: 0.35, metalness: 0.25, emissive: "#2A1440", emissiveIntensity: 0.6 });
// Slow-drifting motes of light for depth behind the logo
const MOTES = Array.from({ length: 70 }, (_, i) => ({
  x: (random(`mx${i}`) - 0.5) * 9,
  y: (random(`my${i}`) - 0.5) * 12,
  z: -1 - random(`mz${i}`) * 7,
  s: 0.02 + random(`ms${i}`) * 0.05,
  v: 0.006 + random(`mv${i}`) * 0.012,
}));
const MOTE_GEO = new THREE.SphereGeometry(1, 10, 8);
const MOTE_MAT = new THREE.MeshBasicMaterial({ color: "#E9E1F7", transparent: true, opacity: 0.35, depthWrite: false });
const Motes: React.FC = () => {
  const f = useCurrentFrame();
  const mesh = useMemo(() => new THREE.InstancedMesh(MOTE_GEO, MOTE_MAT, MOTES.length), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  MOTES.forEach((m, i) => {
    const y = ((m.y + f * m.v + 6) % 12) - 6;
    o.position.set(m.x + Math.sin(f * 0.02 + i) * 0.15, y, m.z);
    o.scale.setScalar(m.s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

const LogoRig: React.FC = () => {
  const f = useCurrentFrame();
  const settle = interpolate(f, [0, 60, 120], [0.5, 0.06, 0], { ...CL, easing: OUTE });
  return (
    <>
      <Rig keys={[[0, 0, 0.2, 13, 0, 0.0, 0, 30], [60, 0, 0.1, 10.6, 0, 0, 0, 30], [120, 0, 0, 10.2, 0, 0, 0, 30]]} handheld={0.6} />
      <Motes />
      <group position={[0, 1.75, 0]} rotation={[0, settle, 0]} scale={0.55}>
        {LOGO_GEOS.map((g, i) => {
          const t = interpolate(f, [EV.logo[i], EV.logo[i] + 14], [0, 1], { ...CL, easing: OUTE });
          const [dx, dy, dz, r] = FLY[i];
          const pop = f > EV.logo[i] + 14 && f < EV.logo[i] + 22 ? 1 + 0.08 * (1 - (f - EV.logo[i] - 14) / 8) : 1;
          return <mesh key={i} geometry={g} material={LOGO_MAT} position={[dx * (1 - t), dy * (1 - t), dz * (1 - t)]} rotation={[r * (1 - t), r * 1.3 * (1 - t), r * 0.6 * (1 - t)]} scale={pop} visible={f >= EV.logo[i]} />;
        })}
      </group>
    </>
  );
};
const Reveal: React.FC = () => {
  const f = useCurrentFrame();
  const T = 40;
  const sweep = interpolate(f, [T + 18, T + 44], [-30, 130], CL);
  const burst = 0.6 * interpolate(f, [36, 38, 64], [0, 1, 0], CL);
  return (
    <AbsoluteFill style={{ background: "#0B1626" }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 30%, rgba(40,78,128,0.95) 0%, rgba(11,22,38,1) 60%)" }} />
      <div style={{ position: "absolute", left: 540 - 650, top: 450 - 650, width: 1300, height: 1300, borderRadius: 650, background: "radial-gradient(circle, rgba(160,110,220,0.6) 0%, rgba(160,110,220,0) 60%)", opacity: burst, transform: `scale(${0.6 + 0.6 * burst})` }} />
      <AbsoluteFill>
        <ThreeCanvas width={1080} height={1920}>
          <ambientLight intensity={0.55} />
          <directionalLight position={[3, 5, 6]} intensity={2.0} />
          <directionalLight position={[-6, -2, 3]} intensity={0.9} color="#9FB8FF" />
          <pointLight position={[0, 2, 3]} intensity={6 * ease(f, 36, 44)} color="#C9A2FF" distance={10} />
          {/* a light sweeps across the logo once it has landed */}
          <pointLight position={[interpolate(f, [38, 76], [-4.5, 4.5], CL), 2.4, 2.2]} intensity={10 * interpolate(f, [38, 46, 68, 76], [0, 1, 1, 0], CL)} color="#FFFFFF" distance={6} />
          <LogoRig />
        </ThreeCanvas>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 660 }}>
        <FocusWords lines={["TERRAFORM"]} at={T} size={170} lh={190} color={COL.cream} align="center" />
        <div style={{ position: "absolute", inset: 0, textAlign: "center", fontFamily: PLEX, fontWeight: 700, fontSize: 170, lineHeight: "190px", letterSpacing: -3.7, color: "transparent", backgroundImage: "linear-gradient(105deg, rgba(255,255,255,0) 40%, rgba(255,255,255,0.95) 50%, rgba(255,255,255,0) 60%)", backgroundSize: "250% 100%", backgroundPosition: `${100 - sweep}% 0%`, WebkitBackgroundClip: "text", backgroundClip: "text", opacity: f > T + 16 && f < T + 48 ? 1 : 0 }}>
          TERRAFORM
        </div>
      </div>
      <div style={{ position: "absolute", left: 540 - 390 * ease(f, T + 8, T + 22), width: 780 * ease(f, T + 8, T + 22), top: 870, height: 12, background: COL.red }} />
      <div style={{ position: "absolute", left: 540 - 390 * ease(f, T + 11, T + 25), width: 780 * ease(f, T + 11, T + 25), top: 894, height: 12, background: COL.red }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 926 }}>
        <FocusWords lines={["Deep Dive"]} at={T + 14} size={140} lh={160} color={COL.red} align="center" />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1250 }}>
        <FocusWords lines={["Coming soon."]} at={82} size={110} lh={126} color={COL.cream} align="center" />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1396, textAlign: "center", fontFamily: PLEX, fontSize: 40, color: COL.cream, opacity: 0.85 * ease(f, 96, 108) }}>For engineers and non-engineers alike.</div>
      <div style={{ position: "absolute", left: 120, right: 120, bottom: 200, textAlign: "center", fontFamily: PLEX, fontSize: 24, lineHeight: 1.45, color: COL.cream, opacity: 0.6 * ease(f, 44, 54) }}>{DISCLAIMER}</div>
    </AbsoluteFill>
  );
};

const End: React.FC<{ handle: string }> = ({ handle }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#0B1626" }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, rgba(40,78,128,0.95) 0%, rgba(11,22,38,1) 62%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center" }}>
        <TerraformMark size={130} f={f} at={0} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 820 }}>
        <FocusWords lines={["Terraform Deep Dive"]} at={4} size={76} lh={90} color={COL.cream} align="center" />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 980, display: "flex", justifyContent: "center" }}>
        <div style={{ padding: "26px 56px", background: COL.cream, color: COL.navy, fontFamily: PLEX, fontWeight: 700, fontSize: 68, transform: `scale(${popIn(f, 12, 12)})`, boxShadow: `10px 10px 0 ${COL.red}` }}>Follow @{handle}</div>
      </div>
      <div style={{ position: "absolute", left: 120, right: 120, bottom: 200, textAlign: "center", fontFamily: PLEX, fontSize: 24, lineHeight: 1.45, color: COL.cream, opacity: 0.6 }}>{DISCLAIMER}</div>
    </AbsoluteFill>
  );
};

// ---------------- finishing ----------------

const impactState = (f: number) => {
  let sx = 0;
  let sy = 0;
  let flash = 0;
  for (const im of IMPACTS) {
    const t = f - im.at;
    if (t >= 0 && t < 16) {
      const k = 1 - t / 16;
      sx += Math.sin(t * 2.9) * im.amp * k;
      sy += Math.cos(t * 3.4) * im.amp * 0.7 * k;
    }
    flash = Math.max(flash, im.flash * interpolate(f, [im.at, im.at + 2, im.at + 10], [0, 1, 0], CL));
  }
  return { sx, sy, flash };
};

const Finish: React.FC = () => {
  const f = useCurrentFrame();
  const { flash } = impactState(f);
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 64%, rgba(5,10,20,0.26) 100%)", pointerEvents: "none" }} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.05, mixBlendMode: "multiply", pointerEvents: "none" }}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 24} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.4 0" />
        </filter>
        <rect width={1080} height={1920} filter="url(#grain)" />
      </svg>
      {flash > 0 && <AbsoluteFill style={{ background: "#FFFFFF", opacity: flash }} />}
    </>
  );
};

// ---------------- sound ----------------

// Score: scripts/tf_trailer_score.py (synthesised to the same cue sheet). Effects sit on top.
const ManualAudio: React.FC = () => (
  <>
    <Audio name="Score" src={staticFile("audio/tf_trailer_score.wav")} volume={0.6} />
    <Sfx at={EV.hookHit} src="glitch" volume={0.3} dur={20} />
    <Sfx at={30} src="glitch" volume={0.35} dur={20} />
    <Sfx at={34} src="whoosh" volume={0.4} dur={25} />
    {[56, 59, 62, 65, 68].map((a) => (
      <Sfx key={`c${a}`} at={a} src="click" volume={0.3} dur={8} />
    ))}
    {[104, 107, 110, 113, 118].map((a) => (
      <Sfx key={`t${a}`} at={a} src="tick" volume={0.22} dur={8} />
    ))}
    <Sfx at={132} src="tick" volume={0.4} dur={10} />
    <Sfx at={138} src="click" volume={0.45} dur={10} />
    {[152, 155, 158, 161, 164, 167].map((a) => (
      <Sfx key={`y${a}`} at={a} src="click" volume={0.32} dur={8} />
    ))}
    <Sfx at={171} src="stamp" volume={0.32} dur={14} />
    <Sfx at={176} src="whoosh" volume={0.45} dur={25} />
    <Sfx at={EV.shatter} src="glitch" volume={0.28} dur={20} />
    <Sfx at={EV.rise + 12} src="kick" volume={0.4} dur={18} />
    {(["lock", "drift", "secret", "graph", "policy"] as B[]).map((b) => (
      <Sfx key={b} at={S[b][0] - 2} src="whoosh" volume={0.4} dur={25} />
    ))}
    <Sfx at={S.montage[0] - 3} src="whoosh" volume={0.45} dur={25} />
    <Sfx at={S.build[0] - 3} src="whoosh" volume={0.45} dur={25} />
    <Sfx at={EV.lockShut} src="lock" volume={0.75} dur={20} />
    <Sfx at={EV.lockShut + 2} src="denied" volume={0.3} dur={20} />
    <Sfx at={EV.grow} src="riser" volume={0.22} dur={18} />
    <Sfx at={EV.grow + 20} src="tick" volume={0.45} dur={10} />
    {[426, 434, 442, 450].map((a) => (
      <Sfx key={`s${a}`} at={a} src="tick" volume={0.16} dur={8} />
    ))}
    <Sfx at={EV.scanHit} src="denied" volume={0.45} dur={20} />
    {EV.graph.map((a) => (
      <Sfx key={`g${a}`} at={a + 8} src="kick" volume={0.3} dur={18} />
    ))}
    <Sfx at={EV.stamp} src="stamp" volume={0.8} dur={20} />
    {EV.drops.map((a) => (
      <Sfx key={`d${a}`} at={a + 10} src="boom" volume={0.28} dur={30} />
    ))}
    {EV.logo.map((a) => (
      <Sfx key={`lb${a}`} at={S.reveal[0] + a + 13} src="kick" volume={0.5} dur={18} />
    ))}
    <Sfx at={S.reveal[0] + 58} src="whoosh" volume={0.22} dur={25} />
    <Sfx at={S.end[0] + 12} src="ding" volume={0.28} dur={40} />
  </>
);

// ---------------- timeline ----------------

const OVERLAYS: [B, React.ReactNode][] = [
  ["apply", <Title key="a" tag="FRIDAY, 4:52 P.M." lines={["One small", "change."]} at={8} g0={S.apply[0]} />],
  ["field", <Title key="f" tag="THE PLAN" lines={HEAD.field} g0={S.field[0]} />],
  ["destroy", <Title key="d" tag="THE PLAN" lines={HEAD.destroy} at={10} g0={S.destroy[0]} />],
  ["lock", <Title key="l" tag="REMOTE STATE + LOCKING" lines={HEAD.lock} g0={S.lock[0]} />],
  ["drift", <Title key="r" tag="DRIFT + IMPORT + MOVED" lines={HEAD.drift} g0={S.drift[0]} />],
  ["secret", <Title key="s" tag="SECRETS IN STATE" lines={HEAD.secret} g0={S.secret[0]} />],
  ["graph", <Title key="g" tag="THE DEPENDENCY GRAPH" lines={HEAD.graph} g0={S.graph[0]} />],
  ["policy", <Title key="p" tag="POLICY AS CODE" lines={HEAD.policy} g0={S.policy[0]} />],
  ["montage", <Title key="m" tag="TERRAFORM DEEP DIVE" g0={S.montage[0]} />],
];

// chromatic split on the hits (red / cyan fringes), fading over a few frames
const SPLIT_AT: [number, number][] = [[EV.hookHit, 14], [EV.shatter, 16], [EV.rise + 12, 8], [EV.lockShut, 14], [EV.scanHit, 10], [EV.stamp, 16], [S.build[0], 8], ...MORE.map((_, i): [number, number] => [cardAt(i), 7])];
const SPLIT = [4, 8, 14];
const splitAt = (f: number) => Math.max(0, ...SPLIT_AT.map(([at, a]) => (f >= at && f < at + 6 ? a * (1 - (f - at) / 6) : 0)));

const WorldLayer: React.FC = () => {
  const f = useCurrentFrame();
  const { sx, sy } = impactState(f);
  const blur = Math.min(50, camSpeed(f) * 12);
  const id = blur < 6 ? null : blur < 18 ? WHIP[0] : blur < 34 ? WHIP[1] : blur < 56 ? WHIP[2] : WHIP[3];
  const sp = splitAt(f);
  const sid = sp < 2.5 ? null : sp < 6 ? SPLIT[0] : sp < 11 ? SPLIT[1] : SPLIT[2];
  const filter = id ? `url(#whip${id})` : sid ? `url(#rgb${sid})` : undefined;
  return (
    <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(1.02)`, filter }}>
      <World shake={[sx, sy]} />
    </AbsoluteFill>
  );
};

const BuildTitles: React.FC = () => {
  const f = useCurrentFrame();
  return f < 70 ? (
    <Title tag="WHY IaC?" lines={["It starts with a few", "lines of code."]} g0={S.build[0]} />
  ) : (
    <Sequence from={70} layout="none">
      <Title tag="WHY IaC?" lines={["Terraform turns it into", "real infrastructure."]} at={0} g0={S.build[0] + 70} />
    </Sequence>
  );
};

export const ManualTrailer: React.FC<{ handle?: string }> = ({ handle = BRAND.socialHandle }) => (
  <AbsoluteFill style={{ background: COL.cream }}>
    <svg width={0} height={0} style={{ position: "absolute" }}>
      {WHIP.map((n) => (
        <filter key={n} id={`whip${n}`} x="-20%" y="0" width="140%" height="100%">
          <feGaussianBlur stdDeviation={`${n} 0`} />
        </filter>
      ))}
      {SPLIT.map((n) => (
        <filter key={`s${n}`} id={`rgb${n}`} x="-5%" y="0" width="110%" height="100%" colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feOffset in="r" dx={n} result="r2" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
          <feOffset in="gb" dx={-n} result="gb2" />
          <feBlend in="r2" in2="gb2" mode="screen" />
        </filter>
      ))}
    </svg>
    <Sequence name="3D world" from={0} durationInFrames={S.build[1]}>
      <WorldLayer />
    </Sequence>
    <Sequence name="hook" from={S.hook[0]} durationInFrames={S.hook[1] - S.hook[0]}>
      <HookOverlay />
    </Sequence>
    <Sequence name="title hook" from={S.hook[0]} durationInFrames={33}>
      <Title tag="FRIDAY, 5:01 P.M." lines={["The database is gone."]} at={0} />
    </Sequence>
    {OVERLAYS.map(([b, node]) => (
      <Sequence key={b} name={`title ${b}`} from={S[b][0]} durationInFrames={S[b][1] - S[b][0]}>
        {node}
      </Sequence>
    ))}
    <Sequence name="graph caption" from={S.graph[0]} durationInFrames={S.graph[1] - S.graph[0]}>
      <Caption at={50}>Web and db don't depend on each other, so they build at the same time.</Caption>
    </Sequence>
    <Sequence name="title build" from={S.build[0]} durationInFrames={S.build[1] - S.build[0]}>
      <BuildTitles />
    </Sequence>
    <Sequence name="reveal" from={S.reveal[0]} durationInFrames={S.reveal[1] - S.reveal[0]}>
      <Reveal />
    </Sequence>
    <Sequence name="end" from={S.end[0]} durationInFrames={S.end[1] - S.end[0]}>
      <End handle={handle} />
    </Sequence>
    <Finish />
    <ManualAudio />
  </AbsoluteFill>
);

// ---------------- cover (Instagram / TikTok) ----------------
// A frame of the trailer's own 3D world with the title over it. Registered as a composition the length of the
// trailer, so the background is picked with --frame (Freeze does not reach inside the 3D canvas).
// All text sits between y 460 and 1440 so it survives the Instagram grid crop.
export const COVER_FRAME = 18; // the flash-forward: the database blown apart in slow motion
export const ManualTrailerCover: React.FC<{ text?: boolean }> = ({ text = true }) => (
  <AbsoluteFill style={{ background: COL.cream }}>
    <AbsoluteFill>
      <World shake={[0, 0]} />
    </AbsoluteFill>
    {text && <CoverText />}
  </AbsoluteFill>
);
const CoverText: React.FC = () => (
  <>
    {/* darken the top two-thirds so the type reads, keep the cubes bright below */}
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(6,12,24,0.9) 0%, rgba(6,12,24,0.78) 36%, rgba(6,12,24,0.2) 56%, rgba(6,12,24,0) 70%, rgba(6,12,24,0.5) 100%)" }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.45) 100%)" }} />
    <div style={{ position: "absolute", top: 470, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "12px 26px 12px 18px", background: "rgba(6,12,24,0.85)", border: `2px solid ${COL.red}`, boxShadow: `6px 6px 0 ${COL.red}` }}>
        <TerraformMark size={44} />
        <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 32, letterSpacing: 6, color: COL.cream }}>TERRAFORM DEEP DIVE</span>
      </div>
    </div>
    <div style={{ position: "absolute", top: 600, left: X, right: X, fontFamily: PLEX, fontWeight: 700, letterSpacing: -2.5, lineHeight: 1.02, textShadow: "0 6px 30px rgba(0,0,0,0.85)" }}>
      <div style={{ fontSize: 104, color: COL.cream }}>One small change.</div>
      <div style={{ display: "flex", gap: 16, marginTop: 34, marginBottom: 30 }}>
        <div style={{ width: 210, height: 12, background: COL.red }} />
        <div style={{ width: 120, height: 12, background: COL.red }} />
      </div>
      <div style={{ fontSize: 150, color: COL.red, letterSpacing: -5 }}>The database</div>
      <div style={{ fontSize: 150, color: COL.red, letterSpacing: -5 }}>is gone.</div>
    </div>
    <div style={{ position: "absolute", top: 1356, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 8, color: COL.navy, background: COL.cream, padding: "14px 30px", boxShadow: `8px 8px 0 ${COL.red}` }}>COMING SOON</div>
    </div>
  </>
);
