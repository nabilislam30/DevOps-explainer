import React from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { Sfx } from "../../../components/EpisodeShell";
import { BRAND } from "../../../brand";
import { DISCLAIMER } from "../../terraform-blend/trailerData";
import { TerraformMark } from "../../terraform-blend/look";
import { COL, CamKey, camAt, Card, Computer, Floor, G, Rig, Seg, Solid, drawCard, drawTerm, useCanvasTex } from "../../terraform-blend/world3d";
import {
  BACK, CL, Captions, Dust, EffectDefs, FALL, Finish, FocusWords, Impact, Lights, MONO, MoodContext, MoodKey, PLEX, SITE, Server, Site, Tag, Title, V3, Word,
  ease, impactState, makeCue, moodAt, popIn, tween, worldFilter,
} from "../kit";
import { useAdam } from "../../../characters/adam/Adam";
import { WALK_SPEED, walk } from "../../../characters/adam/act";
import { Actor, Stage } from "../Actor";
import wordsJson from "./words.json";

// Terraform Deep Dive, clip 1: Why IaC? Script, storyboard and sources: docs/terraform-01-why-iac-script.md.
// Every frame below comes from words.json, so the real voice-over only has to replace that file.

const WORDS = wordsJson as Word[];
const cue = makeCue(WORDS);
const line = (n: number) => cue(n);
const LAST = WORDS[WORDS.length - 1].e;
export const WHY_IAC_FRAMES = LAST + 78;

// scene n starts just before line n
const st = (n: number) => (n === 0 ? 0 : line(n) - 9);
const NEXT = st(13);

// stations along the floor
const A = 0, B = 18, C = 36, H = 54, F = 72, P = 90, T = 108, V = 126, R = 144, K = 162;

// ---------------- events ----------------
const PROBLEM = cue(0, "problem");
// every click throws another window out of the screen, faster and faster, until the computer is buried
const POPS = Array.from({ length: 20 }, (_, i) => Math.round(8 + (PROBLEM - 20) * Math.pow(i / 19, 0.62)));
const DEF = { server: cue(1, "servers"), net: cue(1, "networks"), db: cue(1, "databases"), build: cue(1, "tool") };
const seq = (at: number, step = 7) => ({ net: at, wall: at + step, server: at + step * 2, db: at + step * 3 });
const DEF_DROPS = seq(DEF.build);
const LEFT = cue(2, "Then");
const LAST_DAY = cue(2, "they");
const PAGES = [cue(2, "website"), cue(2, "hand"), cue(2, "AWS"), cue(2, "console"), cue(2, "one"), cue(2, "page"), cue(2, "time")];
const ASK = ["nobody", "knows", "every", "setting"].map((w) => cue(3, w));
const COPY_DROPS = seq(st(4) - 2, 5);
const MISS = cue(4, "5432");
const BLOCK = cue(4, "can't");
const BLOCK_RULE = cue(6, "block");
const PORT = cue(6, "5432");
const PLAN_AT = cue(7, "terraform");
const LIST_AT = cue(7, "lists");
const YES = cue(8, "apply");
const BUILD_DROPS = seq(cue(8, "Terraform", 1), 9);
const DONE = cue(8, "build");
const TEST_DROPS = seq(cue(9, "run"), 7);
const OPEN = cue(9, "5432");
const LOG = [cue(10, "Git"), cue(10, "keeps"), cue(10, "every")];
const WHO = cue(10, "who");
const PRESS = cue(11, "deletes") + 2; // the red button, then a second of silence
const GONE = cue(11, "lot") + 7;
// pieces land on the score's half beats (BEAT = 20 frames)
const REBUILD_DROPS = seq(Math.ceil((cue(11, "rebuild") + 6) / 20) * 20 - 10, 10);
const RESTORE = cue(11, "data") + 10;
const COPIES = cue(12, "Code");

const land = (d: { net: number; wall: number; server: number; db: number }, amp = 5): Impact[] => [d.net, d.wall, d.server, d.db].map((x) => ({ at: x + 10, amp }));
const IMPACTS: Impact[] = [
  { at: PROBLEM, amp: 14, flash: 0.25, split: 14 },
  ...land(DEF_DROPS),
  { at: LAST_DAY, amp: 6, split: 6 },
  ...land(COPY_DROPS, 4),
  { at: MISS, amp: 6, split: 8 },
  { at: BLOCK, amp: 12, flash: 0.2, split: 14 },
  { at: PORT, amp: 5, split: 6 },
  ...land(BUILD_DROPS),
  ...land(TEST_DROPS, 4),
  { at: WHO, amp: 5, split: 6 },
  { at: PRESS, amp: 4 },
  { at: GONE, amp: 20, flash: 0.35, split: 14 },
  { at: GONE + 12, amp: 12 },
  ...land(REBUILD_DROPS, 4),
  { at: RESTORE + 6, amp: 5, split: 5 },
  { at: COPIES + 10, amp: 8, flash: 0.12, split: 8 },
];

const MOOD_KEYS: MoodKey[] = [
  [0, "day"], [PROBLEM - 4, "day"], [PROBLEM + 4, "dim"], [st(1) - 4, "dim"], [st(1) + 6, "day"],
  [LEFT - 6, "day"], [LEFT + 10, "dim"], [st(3) - 4, "dim"], [st(3) + 6, "day"],
  [st(4) - 4, "day"], [st(4) + 14, "night"], [st(5) - 4, "night"], [st(5) + 6, "day"],
  [st(7) - 4, "day"], [st(7) + 6, "blue"], [st(8) - 4, "blue"], [st(8) + 20, "day"],
  [PRESS - 2, "day"], [PRESS + 8, "dim"], [GONE - 1, "dim"], [GONE + 3, "night"], [cue(11, "rebuild") - 6, "night"], [cue(11, "rebuild") + 16, "day"],
];

// ---------------- camera ----------------
const at = (x: number, f: number, p: V3, t: V3, fov = 34, roll = 0): CamKey => [f, x + p[0], p[1], p[2], x + t[0], t[1], t[2], fov, roll];
const DUO_CAM: [V3, V3] = [[2.8, 9.9, 16.4], [0.35, 0.4, -1.0]]; // two sites, one behind the other
const DOOR_CAM: [V3, V3] = [[1.7, 4.9, 17.2], [0.6, 0.9, 1.5]]; // the front site's firewall
const KEYS: CamKey[] = [
  // the console, close; then back to make room for the pile
  at(A, 0, [0.1, 2.5, 10.4], [0.2, 1.6, 0.9], 34, 0.02),
  at(A, POPS[3], [0.2, 2.8, 12.4], [0.1, 1.6, 0.9]),
  at(A, PROBLEM - 6, [-0.2, 3.4, 15.4], [0, 1.65, 1.4]),
  at(A, st(1), [-0.4, 3.4, 14.8], [0, 1.65, 1.4]),
  // definition: the file above, the site below
  at(B, st(1) + 10, [2.4, 5.8, 17.0], [0, 1.8, 0]),
  at(B, DEF.build - 10, [1.2, 5.6, 16.2], [0, 1.8, 0]),
  at(B, st(2), [-1.4, 6.2, 16.2], [0, 1.8, 0]),
  // the desk
  at(A, st(2) + 10, [-2.2, 3.4, 15.2], [-0.1, 1.35, 0.8]),
  at(A, LEFT - 8, [-0.8, 2.8, 14.2], [-0.1, 1.35, 0.8]),
  at(A, LEFT + 16, [1.3, 3.3, 16.2], [-0.12, 1.2, 1.0]),
  at(A, st(3), [1.7, 3.5, 16.4], [-0.1, 1.2, 1.0]),
  at(C, st(3) + 10, ...DUO_CAM),
  at(C, st(4), [1.8, 9.7, 16.2], [0.35, 0.4, -1.0]),
  at(C, MISS - 10, [1.7, 7.4, 15.8], [0.4, 0.6, 0.4]),
  at(C, MISS + 8, ...DOOR_CAM),
  at(C, st(5), [1.1, 4.9, 16.6], [0.6, 0.9, 1.5]),
  // houses
  at(H, st(5) + 10, [2.2, 4.6, 16.4], [0, 1.25, 0]),
  at(H, st(6), [-1.2, 4.2, 15.6], [0, 1.25, 0]),
  // the file
  at(F, st(6) + 10, [0.9, 4.3, 15.0], [0, 1.95, 0]),
  at(F, PORT - 14, [0.0, 3.9, 14.6], [0, 1.95, 0]),
  at(F, PORT + 4, [-0.4, 3.8, 13.5], [-0.1, 1.9, 0]),
  at(F, st(7), [-0.4, 3.8, 13.3], [-0.1, 1.9, 0]),
  // plan on the CRT, then out to the site being built
  at(P, st(7) + 10, [0.7, 2.3, 7.5], [0.38, 1.62, -2.3]),
  at(P, st(8) - 2, [0.5, 2.2, 7.0], [0.36, 1.62, -2.3]),
  at(P, YES + 4, [0.5, 2.2, 7.1], [0.36, 1.62, -2.3]),
  at(P, YES + 26, [2.4, 8.4, 15.6], [0, 0.72, -0.7]),
  at(P, st(9), [0.4, 8.0, 15.0], [0, 0.72, -0.7]),
  // same view as the failed copy, this time it works
  at(T, st(9) + 10, ...DUO_CAM),
  at(T, OPEN - 16, [1.8, 9.6, 16.1], [0.35, 0.4, -0.9]),
  at(T, OPEN + 10, ...DOOR_CAM),
  at(T, st(10), [1.2, 4.9, 16.7], [0.6, 0.9, 1.5]),
  // git log
  at(V, st(10) + 10, [2.0, 2.9, 16.8], [0.12, 2.1, 0], 34, -0.03),
  at(V, WHO - 6, [0.9, 2.6, 16.0], [0.14, 2.1, 0], 34, -0.01),
  at(V, st(11), [0.2, 2.5, 15.5], [0.14, 2.1, 0.3]),
  // deleted, rebuilt
  at(R, st(11) + 10, [0.7, 2.7, 12.4], [0.1, 1.12, 2.6]), // the button fills the frame
  at(R, PRESS + 4, [0.3, 2.3, 10.9], [0.1, 1.12, 2.8]),
  at(R, GONE, [0.5, 4.4, 15.0], [0, 1.55, 0.6]),
  at(R, GONE + 26, [-1.0, 5.2, 16.2], [0, 1.8, 0]),
  at(R, st(12), [1.4, 5.6, 16.0], [0, 1.8, 0]),
  // takeaway
  at(K, st(12) + 10, [1.6, 5.6, 11.5], [0, 0.6, 0]),
  at(K, COPIES - 4, [1.0, 5.4, 11.0], [0, 0.6, 0]),
  at(K, COPIES + 26, [2.0, 16.5, 21.0], [0, 0.2, -2.8]),
  at(K, NEXT + 14, [0.6, 17.5, 21.8], [0, 0.2, -2.8]),
];

const FOCUS: [number, V3][] = [
  [0, [A, 1, 0.6]], [st(1), [B, 0.6, 0]], [st(2), [A + 0.6, 1, 1]], [st(3), [C, 0.4, 1.8]], [st(5), [H, 1, 0]], [st(6), [F, 1.4, 0]],
  [st(7), [P, 1, -1]], [st(9), [T, 0.4, 0]], [st(10), [V, 2, 0]], [st(11), [R, 0.6, 0]], [st(12), [K, 0.5, 0]],
];
const focusAt = (f: number) => FOCUS.filter((k) => k[0] <= f).pop()![1];

// ---------------- station A: the console, and the empty chair ----------------

const roundBtn = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, bg: string, text: string, fg: string, size: number) => {
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.font = `700 ${size}px "IBM Plex Sans"`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 48, y + h / 2 + 4);
};
const pointer = (ctx: CanvasRenderingContext2D, x: number, y: number, press: number) => {
  if (press > 0) {
    ctx.strokeStyle = COL.red;
    ctx.lineWidth = 12 * press;
    ctx.beginPath();
    ctx.arc(x, y, 40 + 90 * (1 - press), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(4.6 - press * 0.7, 4.6 - press * 0.7);
  ctx.beginPath();
  [[0, 0], [0, 34], [8, 27], [14, 40], [20, 37], [14, 25], [25, 25]].forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
  ctx.closePath();
  ctx.fillStyle = COL.card;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COL.navy;
  ctx.stroke();
  ctx.restore();
};
const BTNS = ["Create server", "Create network", "Create database"];
const FIELDS = ["Region", "Server size", "Subnet", "Disk", "Backups", "Firewall port", "Database size"];

export const drawConsole = (ctx: CanvasRenderingContext2D, f: number) => {
  const w = 2048, h = 1456;
  ctx.fillStyle = "#E9EEF5";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = COL.navy;
  ctx.fillRect(0, 0, w, 190);
  ctx.fillStyle = COL.card;
  ctx.font = '700 92px "IBM Plex Sans"';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("Cloud console", 90, 100);
  if (f < st(1) + 14) {
    BTNS.forEach((b, i) => {
      const done = f >= POPS[i];
      const y = 290 + i * 330;
      roundBtn(ctx, 110, y, 1080, 230, done ? COL.navy : "#FFFFFF", b, done ? COL.card : COL.navy, 104);
      if (!done) {
        ctx.strokeStyle = COL.navy;
        ctx.lineWidth = 8;
        ctx.stroke();
      }
      if (done) {
        ctx.fillStyle = "#2F8F5E";
        ctx.font = '700 88px "IBM Plex Sans"';
        ctx.fillText("Created", 1290, y + 120);
      }
    });
    const n = POPS.filter((p) => f >= p).length;
    const from = 405 + (n ? (n + 2) % 3 : 0) * 330;
    const to = 405 + (n % 3) * 330;
    const t0 = n ? POPS[n - 1] : 0;
    const t1 = POPS[n] ?? t0 + 1;
    pointer(ctx, 960, n < POPS.length ? tween(f, t0, t1, from, to) : from, n ? Math.max(0, 1 - (f - t0) / 8) : 0);
    return;
  }
  // page after page of settings
  const page = PAGES.filter((p) => f >= p).length;
  ctx.fillStyle = COL.navy;
  ctx.font = '700 84px "IBM Plex Sans"';
  ctx.fillText(FIELDS[Math.max(0, page - 1)], 110, 320);
  ctx.textAlign = "right";
  ctx.font = '700 74px "IBM Plex Mono"';
  ctx.fillStyle = COL.red;
  ctx.fillText(`page ${Math.max(1, page)}`, w - 100, 320);
  ctx.textAlign = "left";
  const lastP = PAGES[Math.max(0, page - 1)];
  for (let i = 0; i < 4; i++) {
    const y = 420 + i * 190;
    const on = i === (page * 3) % 4 && f >= lastP + 3;
    ctx.fillStyle = on ? COL.navy : "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(110, y, 1828, 150, 18);
    ctx.fill();
    ctx.fillStyle = on ? COL.card : "rgba(30,62,102,0.35)";
    ctx.fillRect(170, y + 58, [760, 980, 620, 860][(i + page) % 4], 34);
  }
  roundBtn(ctx, 1420, 1210, 520, 170, COL.navy, "Next page", COL.card, 80);
  const pr = PAGES.reduce((m, p) => (f >= p - 1 && f < p + 9 ? 1 - (f - p + 1) / 10 : m), 0);
  pointer(ctx, 1700, 1310, pr);
};

// ---------------- the pile of windows ----------------

const WINDOWS = ["Create server", "Region", "Server size", "Subnet", "Disk", "Are you sure?", "Create network", "Firewall port", "Backups", "Timed out", "Create database", "Password", "Zone", "Are you sure?", "Tags", "Try again", "Next page", "Timed out", "Next page", "Really sure?"];
// [x, y, z] each window comes to rest at: a heap, bottom row first
const HEAP: V3[] = [
  [-1.12, 0.46, 3.5], [1.1, 0.46, 3.58], [0.02, 0.5, 3.68], [-0.62, 0.44, 3.86], [0.66, 0.48, 3.96],
  [-1.05, 1.12, 3.2], [1.02, 1.16, 3.28], [-0.05, 1.1, 3.38], [0.55, 1.05, 3.56], [-0.6, 1.0, 3.66],
  [-0.86, 1.8, 2.9], [0.88, 1.84, 2.98], [0.04, 1.72, 3.08], [-0.42, 1.66, 3.24], [0.5, 1.62, 3.34],
  [-0.5, 2.42, 2.6], [0.52, 2.46, 2.68], [0.0, 2.36, 2.8], [0.12, 2.98, 2.4], [-0.1, 2.0, 3.5],
];
const Win: React.FC<{ i: number }> = ({ i }) => {
  const f = useCurrentFrame();
  const warn = /sure|out/.test(WINDOWS[i]);
  const tex = useCanvasTex(720, 480, (ctx) =>
    drawCard(ctx, 720, 480, () => {
      ctx.fillStyle = warn ? COL.red : COL.navy;
      ctx.fillRect(8, 8, 704, 124);
      ctx.fillStyle = COL.card;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = '700 70px "IBM Plex Sans"';
      ctx.fillText(WINDOWS[i], 40, 74);
      ctx.fillStyle = "rgba(30,62,102,0.28)";
      ctx.fillRect(44, 186, 560, 34);
      ctx.fillRect(44, 252, 400, 34);
      ctx.fillStyle = COL.navy;
      ctx.fillRect(440, 344, 236, 92);
      ctx.fillStyle = COL.card;
      ctx.font = '700 56px "IBM Plex Sans"';
      ctx.textAlign = "center";
      ctx.fillText("OK", 558, 392);
    }),
  );
  const t = f - POPS[i];
  if (t < 0) return null;
  const u = Math.min(1, t / 11);
  const e = 1 - Math.pow(1 - u, 2);
  const r = (k: string, a: number) => (random(`win${k}${i}`) - 0.5) * 2 * a;
  const rattle = t > 11 && t < 20 ? Math.sin(t * 2.2) * 0.04 * (1 - (t - 11) / 9) : 0;
  const quake = f >= PROBLEM && f < PROBLEM + 12 ? Math.sin(f * 2.6 + i) * 0.05 * (1 - (f - PROBLEM) / 12) : 0;
  const [x, y, z] = HEAP[i];
  const up = Math.sin(u * Math.PI);
  return (
    <group position={[x * e, 1.67 + (y - 1.67) * e + up * 0.9, 0.9 + (z - 0.9) * e + up * 1.1]} rotation={[-0.2 * e + (1 - e) * r("a", 1.4), r("b", 0.16) * e, r("c", 0.2) * e + (1 - e) * r("d", 2.4) + rattle + quake]} scale={0.25 + 0.75 * e}>
      <Card w={1.36} h={0.91} tex={tex} position={[0, 0, 0]} depth={0.07} />
    </group>
  );
};
const Pile: React.FC = () => {
  const f = useCurrentFrame();
  const stamp = useCanvasTex(1500, 340, (ctx) => {
    ctx.fillStyle = COL.red;
    ctx.fillRect(0, 0, 1500, 340);
    ctx.fillStyle = COL.card;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 160px "IBM Plex Sans"';
    ctx.fillText("NO PLANS SAVED", 750, 182);
  });
  const s = interpolate(f, [PROBLEM - 5, PROBLEM], [2.6, 1], { ...CL, easing: FALL });
  return (
    <>
      {WINDOWS.map((_, i) => (
        <Win key={i} i={i} />
      ))}
      {f >= PROBLEM - 5 && (
        <group position={[0, 1.55, 4.35]} rotation={[-0.08, 0, -0.07]} scale={s}>
          <Card w={3.1} h={0.7} tex={stamp} position={[0, 0, 0]} depth={0.08} />
        </group>
      )}
    </>
  );
};

const CHAIR = { seat: G.box(1.15, 0.2, 1.1), back: G.box(1.1, 1.25, 0.18), pole: G.cyl(0.09, 0.09, 0.7, 16), foot: G.cyl(0.55, 0.62, 0.12, 24) };
// He clicks away at the console until the windows bury him, then his head comes out of the pile.
const Clicker: React.FC = () => {
  const f = useCurrentFrame();
  const n = POPS.filter((p) => f >= p).length;
  const tap = Math.max(0, 1 - Math.abs(f - (POPS[n - 1] ?? -99)) / 4, 1 - Math.abs(f - (POPS[n] ?? 999)) / 4);
  const row = (i: number) => 2.16 - (((i % 3) + 3) % 3) * 0.36;
  const aim = n ? tween(f, POPS[n - 1], POPS[n] ?? 999, row(n - 1), row(n)) : row(0);
  const out = PROBLEM - 7;
  return (
    <Actor
      size={1.3}
      path={[[0, [1.02, 0, 2.55]], [POPS[9], [0.5, -0.1, 3.3], 12], [out, [0.18, 1.06, 3.32], 7]]}
      turn={[[0, [-132]], [POPS[6], [-40], 10], [out - 10, [0], 8]]}
      d={{
        energy: ease(f, 0, 20), // starts from the opening's last pose
        mood: [[0, "Confidence"], [POPS[4], "Raised eyebrow"], [POPS[6], "Panic"], [out, "Shock", 3], [PROBLEM + 7, "Deadpan", 5]],
        blinks: [PROBLEM + 14], armR: [[0, "point"], [POPS[6], "raised", 7], [out - 10, "rest"], [out, [0.7, -0.5, -0.1, 0.1, -0.8, -0.2], 5]], handR: [[0, "press"], [POPS[6], "open", 6], [out, "claw", 5]],
        armL: [[0, "rest"], [POPS[6], "raised", 7], [out - 10, "rest"], [out, [0.7, -0.5, -0.1, 0.1, -0.8, -0.2], 5]], handL: [[0, "rest"], [POPS[6], "open", 6], [out, "claw", 5]],
        head: [[0, [-4, 0, -14]], [POPS[6], [-6, 0, 0]], [out, [-4, 0, 0]], [PROBLEM + 7, [4, 0, -4]]],
      }}
      reach={[{ side: "R", wrist: [0.72 - 0.12 * tap, aim, 1.5 - 0.16 * tap], w: 1 - ease(f, POPS[6] - 2, POPS[6] + 6) }]}
    />
  );
};
// Someone else's setup, and then their empty chair: now it is his problem.
const Watcher: React.FC = () => {
  const f = useCurrentFrame();
  const page = PAGES.filter((p) => f >= p).length;
  return (
    <Actor
      size={1.32}
      path={[-1.72, 0, 2.5]}
      turn={[[0, [52]], [LEFT + 2, [66], 10], [LAST_DAY + 4, [14], 10]]}
      d={{
        seed: 3, mood: [[0, "Curiosity"], [PAGES[2], "Neutral"], [PAGES[4], "Mild annoyance"], [PAGES[5], "Exhaustion"], [LEFT, "Curiosity", 5], [LEFT + 9, "Disbelief"], [LAST_DAY + 2, "Shock", 4], [LAST_DAY + 12, "Nervousness"]],
        armR: [[0, "rest"], [PAGES[1], "think", 12], [LEFT - 2, "soft"], [LAST_DAY + 2, "head", 8]], handR: [[0, "rest"], [PAGES[1], "chin", 12], [LEFT - 2, "rest"], [LAST_DAY + 2, "claw", 8]],
        armL: [[0, "rest"], [PAGES[1], [0.3, -0.3, -0.9, -0.82, -0.55, 0.1], 12], [LEFT, "point", 8], [LAST_DAY + 2, "head", 8]], handL: [[0, "rest"], [PAGES[1], "flat", 12], [LEFT, "palm"], [LAST_DAY + 2, "claw", 8]],
      }}
      extra={{ head: [page % 2 ? 2 : -1, 0, 0] }}
    />
  );
};
const StationA: React.FC = () => {
  const f = useCurrentFrame();
  const screen = useCanvasTex(2048, 1456, (ctx) => drawConsole(ctx, f));
  const cal = useCanvasTex(700, 760, (ctx) =>
    drawCard(ctx, 700, 760, () => {
      ctx.fillStyle = COL.red;
      ctx.fillRect(10, 10, 680, 210);
      ctx.fillStyle = COL.card;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '700 140px "IBM Plex Sans"';
      ctx.fillText("FRIDAY", 350, 122);
      ctx.fillStyle = COL.navy;
      ctx.font = '700 150px "IBM Plex Sans"';
      ctx.fillText("Last", 350, 400);
      ctx.fillText("day", 350, 560);
    }),
  );
  const desk = f > st(1) + 14;
  const roll = tween(f, LEFT - 4, LEFT + 34);
  const fall = interpolate(f, [LAST_DAY - 8, LAST_DAY], [6, 0], { ...CL, easing: FALL });
  return (
    <group position={[A, 0, 0]}>
      <Computer screen={screen} />
      {!desk && <Pile />}
      {!desk && <Clicker />}
      {desk && <Watcher />}
      {desk && (
        <>
          <group position={[1.3 + roll * 0.3, 0, 3.0 + roll * 0.3]} rotation={[0, -2.4 + roll * 3.6, 0]}>
            <Solid geo={CHAIR.foot} position={[0, 0.06, 0]} color={COL.navyKey} />
            <Solid geo={CHAIR.pole} position={[0, 0.45, 0]} color={COL.navyKey} />
            <Solid geo={CHAIR.seat} position={[0, 0.85, 0]} color={COL.red} />
            <Solid geo={CHAIR.back} position={[0, 1.6, -0.5]} color={COL.red} />
          </group>
          {f > LAST_DAY - 9 && <Card w={1.35} h={1.47} tex={cal} position={[-0.45, 0.78 + fall, 3.3]} rotation={[-0.12, 0.12, 0]} />}
          <Dust at={LAST_DAY} position={[-0.45, 0.02, 3.3]} r={0.9} />
        </>
      )}
    </group>
  );
};

// ---------------- the file that describes the site ----------------

const CODE: [string, number][] = [
  ['resource "aws_instance" "web" { … }', 0],
  ['resource "aws_vpc" "main" { … }', 1],
  ['resource "aws_db_instance" "main" { … }', 2],
];
const FileCard: React.FC<{ at: number[]; lit?: number }> = ({ at: when, lit = -99 }) => {
  const f = useCurrentFrame();
  const tex = useCanvasTex(1500, 560, (ctx) =>
    drawCard(ctx, 1500, 560, () => {
      const glow = f >= lit && f < lit + 40 ? 1 - (f - lit) / 40 : 0;
      ctx.fillStyle = COL.red;
      ctx.font = '700 64px "IBM Plex Mono"';
      ctx.textBaseline = "middle";
      ctx.fillText("main.tf", 60, 80);
      CODE.forEach(([l], i) => {
        const y = 200 + i * 128;
        const n = Math.max(0, Math.floor((f - when[i] + 6) * 2.4));
        const hot = Math.max(glow, interpolate(f, [when[i] - 4, when[i] + 2, when[i] + 26], [0, 1, 0], CL));
        if (hot > 0) {
          ctx.fillStyle = `rgba(217,70,47,${0.2 * hot})`;
          ctx.fillRect(36, y - 58, 1428, 116);
        }
        ctx.fillStyle = COL.navy;
        ctx.font = '700 58px "IBM Plex Mono"';
        ctx.fillText(l.slice(0, n), 60, y);
      });
    }),
  );
  return <Card w={4.9} h={1.83} tex={tex} position={[0, 3.2, -1.7]} rotation={[-0.06, 0, 0]} />;
};

const StationB: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group position={[B, 0, 0]}>
      <FileCard at={[DEF.server, DEF.net, DEF.db]} />
      <Actor
        size={1.14}
        path={[-2.02, 0, 2.0]}
        turn={[[0, [8]], [DEF.server - 4, [26], 10], [DEF.db + 24, [6], 12], [DEF_DROPS.net - 4, [44], 10]]}
        d={{
          seed: 5, mood: [[0, "Friendly smile"], [DEF.server - 4, "Curiosity"], [DEF.db + 20, "Confidence"], [DEF_DROPS.net + 6, "Excitement", 5], [DEF_DROPS.db + 14, "Genuine happiness"]],
          armL: [[0, "soft"], [cue(1, "describe"), "open"], [DEF.server - 4, [0.5, -0.5, 0.35, 0.3, -0.4, 0.85], 9], [DEF.db + 20, "soft", 12], [DEF_DROPS.net - 2, "side", 8], [DEF_DROPS.db + 14, "cheer", 8]],
          handL: [[0, "rest"], [cue(1, "describe"), "palm"], [DEF.server - 4, "point", 8], [DEF.db + 20, "rest"], [DEF_DROPS.net - 2, "palm"], [DEF_DROPS.db + 14, "fist"]],
          armR: [[0, "soft"], [cue(1, "describe") + 4, "open"], [DEF.server - 2, "rest"], [DEF_DROPS.db + 15, "cheer", 8]], handR: [[0, "rest"], [cue(1, "describe") + 4, "palm"], [DEF.server - 2, "rest"], [DEF_DROPS.db + 15, "fist"]],
          head: [[0, [0, 0, 0]], [DEF.server - 4, [-16, 0, 10]], [DEF.db + 20, [0, 0, 0]], [DEF_DROPS.net - 4, [6, 0, 8]], [DEF_DROPS.db + 14, [-6, 0, -22]]],
          gaze: [[0, [0, 0]], [DEF.server - 6, [10, 12], 5], [DEF.db + 20, [0, 0], 5]],
        }}
      />
      {f < DEF_DROPS.db + 8 && <Site ghost position={[0, 0, 0.6]} scale={0.78} />}
      <Site position={[0, 0, 0.6]} scale={0.78} drops={DEF_DROPS} link={tween(f, DEF_DROPS.db + 10, DEF_DROPS.db + 24)} />
      <Tag text="network" at={DEF_DROPS.net + 12} position={[1.1, 0.12, 2.25]} h={0.27} />
      <Tag text="server" at={DEF_DROPS.server + 12} position={[-1.1, 1.62, 1.5]} h={0.27} />
      <Tag text="firewall" at={DEF_DROPS.wall + 12} position={[1.55, 0.98, 0.75]} h={0.27} />
      <Tag text="database" at={DEF_DROPS.db + 12} position={[0.5, 1.42, -0.3]} h={0.27} />
    </group>
  );
};

// ---------------- station C / T: a live site and its copy ----------------

const LIVE: V3 = [0, 0, -3.5];
const COPY: V3 = [0, 0, 1.4];
const StationC: React.FC = () => {
  const f = useCurrentFrame();
  const q: V3[] = [[-1.05, 1.3, 2.6], [-0.2, 0.55, 1.5], [1.4, 0.75, 1.5], [0.6, 1.2, 0.2]];
  return (
    <group position={[C, 0, 0]}>
      <Site position={LIVE} />
      <Tag text="LIVE SITE" at={st(3) + 8} until={MISS - 14} position={[-1.0, 0.1, -1.45]} h={0.4} />
      {f < COPY_DROPS.db + 8 && <Site ghost position={COPY} />}
      <Site position={COPY} drops={COPY_DROPS} door={0} link={tween(f, BLOCK - 12, BLOCK, 0, 1, FALL)} bonk={BLOCK} shake={f >= BLOCK && f < BLOCK + 25} />
      <Tag text="THE COPY" at={cue(3, "copy")} until={MISS - 14} position={[0.85, 0.3, 2.75]} h={0.4} />
      {q.map((p, i) => (
        <Tag key={i} text="?" at={ASK[i]} until={st(4) - 6} position={p} h={0.5} bg={COL.red} />
      ))}
      {/* he waits by the copy, leans in to look at the port, and the cable gives him a fright */}
      <Actor
        size={1.28}
        path={[[0, [2.52, 0, 1.0]], [BLOCK, [2.62, 0.34, 0.95], 5], [BLOCK + 5, [2.62, 0, 0.95], 5]]}
        turn={[[0, [-30]], [ASK[0] - 6, [-8], 12], [MISS - 22, [-52], 14], [BLOCK + 24, [-12], 12]]}
        d={{
          seed: 7, mood: [[0, "Friendly smile"], [cue(3, "identical"), "Confidence"], [ASK[0] - 4, "Confusion"], [ASK[3] + 20, "Concern"], [MISS - 20, "Curiosity"], [MISS + 4, "Suspicion"], [BLOCK, "Shock", 3], [BLOCK + 22, "Embarrassment"]],
          armR: [[0, "soft"], [cue(3, "identical"), "side"], [ASK[0] - 4, "open"], [ASK[3] + 20, "think", 12], [MISS - 20, "soft", 12], [BLOCK, "raised", 5], [BLOCK + 22, "face", 9]],
          handR: [[0, "rest"], [cue(3, "identical"), "palm"], [ASK[0] - 4, "palm"], [ASK[3] + 20, "chin", 12], [MISS - 20, "rest", 12], [BLOCK, "open", 4], [BLOCK + 22, "flat", 8]],
          armL: [[0, "soft"], [ASK[0] - 3, "open"], [ASK[3] + 20, "hip", 12], [BLOCK, "raised", 5], [BLOCK + 22, "soft", 10]], handL: [[0, "rest"], [ASK[0] - 3, "palm"], [ASK[3] + 20, "fist", 12], [BLOCK, "open", 4], [BLOCK + 22, "rest", 10]],
          shrug: [[0, [0, 0]], [ASK[0] - 3, [12, 12]], [ASK[3] + 20, [0, 0]]],
          head: [[0, [8, 0, -12]], [ASK[0] - 4, [-4, 0, 0]], [MISS - 20, [12, 0, -8]], [BLOCK, [-6, 0, 0], 4], [BLOCK + 22, [8, 0, 0]]],
          spine: [[0, [0, 0, 0]], [MISS - 16, [12, 0, 0], 14], [BLOCK, [-8, 0, 0], 4], [BLOCK + 10, [0, 0, 0]]],
        }}
      />
      <Tag text="5432 SHUT" at={MISS} position={[0.65, 1.62, 1.6]} h={0.34} bg={COL.red} />
    </group>
  );
};

const StationT: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group position={[T, 0, 0]}>
      <Site position={LIVE} />
      <Tag text="LIVE SITE" at={st(9) + 4} until={OPEN - 20} position={[-1.0, 0.1, -1.45]} h={0.4} />
      <Site position={COPY} drops={TEST_DROPS} link={tween(f, OPEN - 4, OPEN + 10)} hop={OPEN + 11} />
      <Tag text="TEST SITE" at={cue(9, "test")} until={OPEN - 20} position={[0.85, 0.3, 2.75]} h={0.4} />
      <Actor
        size={1.28}
        path={[[0, [2.52, 0, 1.0]], [OPEN + 10, [2.52, 0.55, 1.0], 6], [OPEN + 16, [2.52, 0, 1.0], 6]]}
        turn={[[0, [-20]], [OPEN - 14, [-52], 14], [OPEN + 8, [-14], 8]]}
        d={{
          seed: 11, mood: [[0, "Friendly smile"], [cue(9, "run"), "Confidence"], [OPEN - 14, "Nervousness"], [OPEN + 8, "Excitement", 4], [OPEN + 22, "Genuine happiness"]],
          armR: [[0, "soft"], [cue(9, "run"), "side"], [cue(9, "settings"), "soft", 12], [OPEN - 12, [0.2, -0.5, -0.85, -0.35, -0.7, 0.6], 10], [OPEN + 8, "cheer", 6]], handR: [[0, "rest"], [cue(9, "run"), "point"], [cue(9, "settings"), "rest"], [OPEN - 12, "fist"]],
          armL: [[0, "soft"], [cue(9, "run"), "hip", 12], [OPEN - 12, [0.2, -0.5, -0.85, -0.35, -0.7, 0.6], 10], [OPEN + 8, "cheer", 6]], handL: [[0, "rest"], [cue(9, "run"), "fist", 12]],
          head: [[0, [8, 0, -10]], [OPEN - 14, [12, 0, -8]], [OPEN + 8, [-8, 0, 0], 6]], spine: [[0, [0, 0, 0]], [OPEN - 14, [10, 0, 0], 12], [OPEN + 8, [-4, 0, 0], 5]],
        }}
      />
      <Tag text="5432 OPEN" at={OPEN} position={[0.65, 1.62, 1.6]} h={0.34} bg="#2F7A52" />
    </group>
  );
};

// ---------------- station H: copying a house without the plans ----------------

const HOUSE = {
  body: G.box(2.0, 1.35, 1.7),
  roof: (() => {
    const s = new THREE.Shape();
    s.moveTo(-1.25, 0);
    s.lineTo(1.25, 0);
    s.lineTo(0, 0.95);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 2.0, bevelEnabled: false });
    g.translate(0, 0, -1.0);
    return g;
  })(),
  door: G.box(0.42, 0.78, 0.08),
  win: G.box(0.42, 0.42, 0.08),
  chimney: G.box(0.28, 0.8, 0.28),
};
const House: React.FC<{ position: V3; wonky?: boolean; t?: number }> = ({ position, wonky = false, t = 1 }) => {
  if (t <= 0) return null;
  const w = wonky ? 1 : 0;
  return (
    <group position={position} scale={[t, t, t]} rotation={[0, wonky ? -0.12 : 0.12, 0]}>
      <Solid geo={HOUSE.body} position={[0, 0.675, 0]} color={wonky ? COL.beigeDark : COL.card} />
      <Solid geo={HOUSE.roof} position={[0.22 * w, 1.35 + 0.1 * w, 0]} rotation={[0, 0, -0.16 * w]} color={wonky ? COL.navyKey : COL.red} />
      <Solid geo={HOUSE.chimney} position={wonky ? [-1.15, 0.4, 0.5] : [0.62, 1.95, -0.3]} rotation={[0, 0, 0.3 * w]} />
      <Solid geo={HOUSE.door} position={wonky ? [0.5, 0.95, 0.87] : [0, 0.39, 0.87]} rotation={[0, 0, 0.12 * w]} color={COL.navy} />
      <Solid geo={HOUSE.win} position={[-0.62, wonky ? 0.35 : 0.8, 0.87]} rotation={[0, 0, -0.2 * w]} color="#A9C2DA" />
      {!wonky && <Solid geo={HOUSE.win} position={[0.62, 0.8, 0.87]} color="#A9C2DA" />}
    </group>
  );
};
const StationH: React.FC = () => {
  const f = useCurrentFrame();
  const at2 = cue(5, "house");
  return (
    <group position={[H, 0, 0]}>
      <House position={[-0.95, 0, -1.7]} />
      <House position={[0.85, 0, 1.1]} wonky t={interpolate(f, [at2, at2 + 12], [0, 0.86], { ...CL, easing: BACK })} />
      <Actor
        size={1.2}
        path={[-1.62, 0, 1.9]}
        turn={[[0, [30]], [at2 - 4, [66], 8], [cue(5, "plans"), [12], 9]]}
        d={{
          seed: 2, mood: [[0, "Friendly smile"], [at2 + 3, "Shock", 4], [at2 + 16, "Disbelief"], [cue(5, "plans"), "Deadpan"]], blinks: [at2 - 8, cue(5, "plans") + 8],
          armL: [[0, "soft"], [at2 - 2, [0.5, -0.6, -0.5, 0.3, -0.8, 0.4], 7], [cue(5, "plans") - 2, "open"]], handL: [[0, "rest"], [at2 - 2, "open", 6], [cue(5, "plans") - 2, "palm"]],
          armR: [[0, "soft"], [at2 + 12, "hip"]], handR: [[0, "rest"], [at2 + 12, "fist"]], head: [[0, [0, 0, 0]], [at2 + 8, [0, 14, 0], 8], [cue(5, "plans"), [0, 0, 0]]],
        }}
      />
      <Tag text="ORIGINAL" at={st(5) + 6} position={[-1.0, 2.85, -1.7]} h={0.36} />
      <Tag text="COPY?" at={cue(5, "without")} position={[1.0, 2.4, 1.1]} h={0.36} bg={COL.red} />
    </group>
  );
};

// ---------------- station F: the firewall rule, in code ----------------

const RULE = ['resource "aws_vpc_security_group_ingress_rule" "db" {', "  security_group_id = aws_security_group.db.id", '  cidr_ipv4         = "10.0.1.0/24"', "  from_port         = 5432", "  to_port           = 5432", '  ip_protocol       = "tcp"', "}"];
const StationF: React.FC = () => {
  const f = useCurrentFrame();
  const tex = useCanvasTex(2000, 1180, (ctx) =>
    drawCard(ctx, 2000, 1180, () => {
      ctx.textBaseline = "middle";
      ctx.fillStyle = COL.red;
      ctx.font = '700 72px "IBM Plex Mono"';
      ctx.fillText("main.tf", 70, 110);
      const block = ease(f, BLOCK_RULE, BLOCK_RULE + 10);
      const port = ease(f, PORT, PORT + 6);
      ctx.fillStyle = `rgba(30,62,102,${0.1 * block * (1 - port)})`;
      ctx.fillRect(40, 190, 1920 * block, 940);
      ctx.fillStyle = COL.red;
      ctx.fillRect(40, 190, 14, 940 * block);
      if (port > 0) {
        ctx.fillStyle = "rgba(217,70,47,0.18)";
        ctx.fillRect(54, 260 + 3 * 130 - 65, 1906 * port, 260);
      }
      RULE.forEach((l, i) => {
        const hot = i === 3 || i === 4;
        ctx.font = '700 56px "IBM Plex Mono"';
        ctx.fillStyle = port > 0.5 ? (hot ? COL.red : "rgba(30,62,102,0.45)") : COL.navy;
        ctx.fillText(l.slice(0, Math.max(0, Math.floor((f - st(6) - 4 - i * 4) * 3))), 80, 260 + i * 130);
      });
    }),
  );
  return (
    <group position={[F, 0, 0]}>
      <Card w={4.1} h={2.42} tex={tex} position={[0, 3.1, -0.6]} rotation={[-0.05, 0, 0]} />
      <Actor
        size={1.02}
        path={[-1.78, 0, 1.5]}
        turn={[[0, [20]], [cue(6, "called") - 8, [14], 10], [BLOCK_RULE - 6, [34], 8], [PORT - 6, [58], 9], [PORT + 24, [8], 10]]}
        d={{
          seed: 9, mood: [[0, "Friendly smile"], [cue(6, "called") - 6, "Curiosity"], [BLOCK_RULE, "Confidence"], [PORT, "Realisation", 5], [PORT + 20, "Genuine happiness"]],
          armL: [[0, "soft"], [cue(6, "settings"), "open"], [cue(6, "called") - 6, [0.4, -0.5, 0.4, 0.3, -0.4, 0.85], 9], [BLOCK_RULE - 24, "soft", 12], [BLOCK_RULE - 4, [0.5, -0.5, 0.3, 0.45, -0.4, 0.8], 8], [PORT - 6, "side", 9], [PORT + 22, "soft", 10]],
          handL: [[0, "rest"], [cue(6, "settings"), "palm"], [cue(6, "called") - 6, "point"], [BLOCK_RULE - 24, "rest"], [BLOCK_RULE - 4, "point"], [PORT + 22, "rest"]],
          armR: [[0, "soft"], [BLOCK_RULE - 4, "hip", 12], [PORT + 20, [0.2, -0.42, -0.88, 0.1, -0.8, 0.58], 10]], handR: [[0, "rest"], [BLOCK_RULE - 4, "fist"], [PORT + 20, "thumb"]],
          head: [[0, [0, 0, 0]], [cue(6, "called") - 6, [-16, 0, 8]], [BLOCK_RULE - 24, [-4, 0, -6]], [BLOCK_RULE - 4, [-18, 0, 8]], [PORT - 4, [6, 0, 4]], [PORT + 22, [0, 0, 0]]],
        }}
      />
      <Site position={[-0.05, 0, 0.7]} scale={0.6} door={tween(f, PORT + 2, PORT + 12)} link={tween(f, PORT + 10, PORT + 26)} />
    </group>
  );
};

// ---------------- station P: plan, then apply ----------------

const PLAN_LINES: Seg[][] = [
  [["$ terraform plan", COL.green, true]],
  [],
  [["  # aws_vpc.main ", COL.text, true], ["will be created", COL.green]],
  [["  # aws_instance.web ", COL.text, true], ["will be created", COL.green]],
  [["  # aws_db_instance.main ", COL.text, true], ["will be created", COL.green]],
  [["  ...", COL.dim]],
  [],
  [["Plan: ", COL.text, true], ["9 to add", COL.green, true], [", 0 to change,", COL.text, true]],
  [["      0 to destroy.", COL.text, true]],
];
const StationP: React.FC = () => {
  const f = useCurrentFrame();
  const crt = useCanvasTex(2048, 1456, (ctx) => {
    if (f < st(8) + 4) {
      const n = (i: number) => (i === 0 ? Math.floor(Math.max(0, f - PLAN_AT) * 0.8) : f >= LIST_AT + i * 5 ? 99 : 0);
      drawTerm(ctx, 2048, 1456, PLAN_LINES.map((segs, i) => ({ segs, chars: n(i) })), { size: 76, pad: 90, lh: 140, frame: f, cursor: true });
      return;
    }
    const L: { segs: Seg[]; chars: number }[] = [
      { segs: [["$ terraform apply", COL.green, true]], chars: Math.floor(Math.max(0, f - st(8) - 6) * 0.8) },
      { segs: [], chars: 0 },
      { segs: [["  Enter a value: ", COL.text], ["yes", COL.green, true]], chars: f < YES - 10 ? 0 : f < YES ? 17 : 17 + Math.floor((f - YES) / 2) },
      { segs: [], chars: 0 },
      { segs: [["Apply complete!", COL.green, true]], chars: f >= DONE ? 99 : 0 },
      { segs: [["Resources: 9 added,", COL.text]], chars: f >= DONE ? 99 : 0 },
      { segs: [["0 changed, 0 destroyed.", COL.text]], chars: f >= DONE ? 99 : 0 },
    ];
    drawTerm(ctx, 2048, 1456, L, { size: 104, pad: 100, lh: 176, frame: f, cursor: true });
  });
  return (
    <group position={[P, 0, 0]}>
      <Computer screen={crt} position={[0, 0, -3.2]} />
      {/* he reads the plan line by line before he says yes */}
      <Actor
        size={1.2}
        path={[[0, [1.72, 0, -1.3]], [st(7) + 2, [1.42, 0, -1.3], 14]]}
        turn={[[0, [-58]], [cue(8, "right") - 4, [-14], 9], [cue(8, "terraform") - 2, [-118], 10], [YES + 10, [-8], 12]]}
        d={{
          seed: 4, mood: [[0, "Curiosity"], [LIST_AT - 4, "Deep concentration"], [cue(8, "looks"), "Confidence"], [YES, "Nervousness"], [BUILD_DROPS.net + 8, "Excitement", 5], [DONE + 6, "Genuine happiness"]],
          blinks: [st(7) + 20, LIST_AT + 48, cue(8, "right") + 12, YES + 30],
          armR: [[0, "soft"], [LIST_AT - 8, "think", 12], [cue(8, "looks") - 2, [0.2, -0.42, -0.88, 0.1, -0.8, 0.58], 9], [cue(8, "terraform") - 2, "point", 9], [YES + 8, "soft", 10], [DONE, "cheer", 7]],
          handR: [[0, "rest"], [LIST_AT - 8, "chin", 12], [cue(8, "looks") - 2, "thumb", 8], [cue(8, "terraform") - 2, "press"], [YES + 8, "rest"], [DONE, "fist"]],
          armL: [[0, "soft"], [LIST_AT - 8, [0.3, -0.3, -0.9, -0.82, -0.55, 0.1], 12], [cue(8, "looks") - 2, "soft"], [DONE + 1, "cheer", 7]], handL: [[0, "rest"], [LIST_AT - 8, "flat", 12], [cue(8, "looks") - 2, "rest"], [DONE + 1, "fist"]],
          head: [[0, [-2, 0, -8]], [LIST_AT + 8, [-4, 0, -10], 8], [LIST_AT + 34, [6, 0, -10], 24], [cue(8, "looks"), [0, 0, 0]], [YES + 10, [8, 0, -4]], [DONE, [-6, 0, 0]]],
          gaze: [[0, [-6, 0]], ...[0, 1, 2, 3, 4].flatMap((i): [number, [number, number], number][] => [[LIST_AT + i * 14, [-16, 5 - i * 3], 4], [LIST_AT + i * 14 + 5, [-2, 5 - i * 3], 9]]), [cue(8, "looks") - 6, [0, 0], 4]],
        }}
      />
      {f > st(8) && <Site position={[0, 0, 1.9]} scale={0.85} drops={BUILD_DROPS} link={tween(f, BUILD_DROPS.db + 10, BUILD_DROPS.db + 24)} />}
    </group>
  );
};

// ---------------- station V: the git history ----------------

const COMMITS: [string, string, string][] = [
  ["Resize the database", "Database team", "9 March"],
  ["Open port 5432 for web", "Network team", "2 March"],
  ["Add the web server", "Web team", "20 February"],
];
const Commit: React.FC<{ i: number }> = ({ i }) => {
  const f = useCurrentFrame();
  const hot = i === 1 ? ease(f, WHO, WHO + 8) : 0;
  const dimmed = i !== 1 ? ease(f, WHO, WHO + 8) : 0;
  const [msg, who, date] = COMMITS[i];
  const tex = useCanvasTex(1500, 400, (ctx) =>
    drawCard(ctx, 1500, 400, () => {
      ctx.textBaseline = "middle";
      ctx.fillStyle = hot > 0.5 ? COL.red : COL.navy;
      ctx.beginPath();
      ctx.arc(110, 200, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(30,62,102,${1 - 0.55 * dimmed})`;
      ctx.font = '700 92px "IBM Plex Sans"';
      ctx.fillText(msg, 210, 140);
      ctx.font = '700 72px "IBM Plex Mono"';
      ctx.fillStyle = hot > 0.5 ? COL.red : `rgba(30,62,102,${0.8 - 0.4 * dimmed})`;
      ctx.fillText(`${who}, ${date}`, 210, 274);
    }),
  );
  const slot = LOG[2 - i];
  const t = interpolate(f, [slot, slot + 12], [0, 1], { ...CL, easing: BACK });
  if (f < slot) return null;
  return (
    <group position={[(1 - t) * 6, 3.55 - i * 1.28, hot * 0.7]} rotation={[0, (1 - t) * -0.8, 0]} scale={1 + 0.06 * hot}>
      <Card w={3.75} h={1.0} tex={tex} position={[0, 0, 0]} depth={0.12} />
    </group>
  );
};
const RAIL = G.box(0.1, 3.7, 0.1);
const StationV: React.FC = () => (
  <group position={[V, 0, 0]}>
    <Solid geo={RAIL} position={[-1.6, 1.85, -0.2]} color={COL.navyKey} />
    {COMMITS.map((_, i) => (
      <Commit key={i} i={i} />
    ))}
    <Actor
      size={1.2}
      path={[1.86, 0, 1.9]}
      turn={[[0, [-24]], [WHO - 6, [-44], 8], [cue(10, "when") - 4, [-6], 9]]}
      d={{
        seed: 6, mood: [[0, "Curiosity"], [WHO - 4, "Realisation", 5], [cue(10, "when") - 4, "Smug satisfaction"]],
        armR: [[0, "soft"], [LOG[2] + 6, "think", 11], [WHO - 5, [0.45, -0.5, 0.25, 0.5, -0.4, 0.75], 8], [cue(10, "when") + 4, "hip", 11]], handR: [[0, "rest"], [LOG[2] + 6, "chin", 11], [WHO - 5, "point", 7], [cue(10, "when") + 4, "fist"]],
        armL: [[0, "soft"], [WHO - 2, "hip", 12]], handL: [[0, "rest"], [WHO - 2, "fist"]],
        head: [[0, [-14, 0, -10]], [LOG[1], [-9, 0, -10]], [LOG[2], [-3, 0, -10]], [WHO - 6, [-10, 0, -8]], [cue(10, "when") - 4, [0, 0, 0]]],
      }}
    />
  </group>
);

// ---------------- station R: delete it all, build it again ----------------

const BTN = { base: G.cyl(0.46, 0.52, 0.24, 40), cap: G.cyl(0.33, 0.35, 0.24, 40) };
const DeleteButton: React.FC = () => {
  const f = useCurrentFrame();
  const show = popIn(f, st(11) + 2, 10) * (1 - ease(f, GONE + 8, GONE + 18));
  const press = f < PRESS - 2 ? 0 : interpolate(f, [PRESS - 2, PRESS, PRESS + 10, PRESS + 16], [0, 1, 1, 0.35], CL);
  if (show < 0.02) return null;
  return (
    <group position={[0, 0, 3.4]} scale={show * 1.5}>
      <Solid geo={BTN.base} position={[0, 0.12, 0]} color={COL.navyKey} />
      <Solid geo={BTN.cap} position={[0, 0.34 - press * 0.15, 0]} color={COL.red} />
      <Tag text="DELETE" position={[-0.36, 0.86, 0.1]} h={0.22} bg={COL.red} />
    </group>
  );
};

// Everything the button deletes comes straight at the camera: [part, start, how far it misses the lens by, delay, frames]
type Flyer = [string, V3, [number, number], number, number];
const FLYERS: Flyer[] = [
  ["server", [-0.82, 0.5, 1.46], [0.62, -0.5], 0, 15],
  ["wallL", [-0.6, 0.7, 0.6], [-1.0, 0.35], 1, 19],
  ["wallR", [1.08, 0.7, 0.6], [1.1, 0.7], 2, 17],
  ["lintel", [0.47, 0.95, 0.6], [-0.35, 0.95], 4, 21],
  ...Array.from({ length: 22 }, (_, i): Flyer => {
    const an = random(`fa${i}`) * Math.PI * 2;
    const d = 0.7 + random(`fd${i}`) * 1.9;
    return ["cube", [(random(`fx${i}`) - 0.5) * 2.4, 0.4 + random(`fy${i}`) * 0.8, 0.6], [Math.cos(an) * d, Math.sin(an) * d], Math.floor(random(`fw${i}`) * 9), 14 + Math.floor(random(`fs${i}`) * 12)];
  }),
];
const CUBE = G.box(0.3, 0.3, 0.3);
const Blast: React.FC = () => {
  const f = useCurrentFrame();
  if (f < GONE || f > GONE + 45) return null;
  const cam = camAt(GONE + 14, KEYS).pos;
  return (
    <>
      {FLYERS.map(([part, s, miss, wait, dur], i) => {
        const t = (f - GONE - wait) / dur;
        if (t > 1.1) return null;
        const u = Math.max(0, t);
        const up = Math.sin(Math.min(1, u) * Math.PI) * 0.7;
        const p: V3 = [s[0] + (cam.x - R + miss[0] - s[0]) * u, s[1] + (cam.y + miss[1] - s[1]) * u + up, s[2] + (cam.z - s[2]) * u];
        const sp = (k: string) => (random(`sp${k}${i}`) - 0.5) * 9 * u;
        return (
          <group key={i} position={p} rotation={part === "server" ? [u * 8.6, u * 0.4, u * 0.7] : [sp("x"), sp("y"), sp("z")]} scale={0.78}>
            {part === "server" ? (
              <group position={[0, -0.725, 0]}>
                <Server />
              </group>
            ) : part === "cube" ? (
              <Solid geo={CUBE} color={i % 2 ? COL.navyKey : COL.beige} />
            ) : (
              <Solid geo={SITE[part as "wallL" | "wallR" | "lintel"]} color={COL.beigeDark} />
            )}
          </group>
        );
      })}
    </>
  );
};

// He only wanted to see what the button does.
const Culprit: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - GONE;
  const back = cue(11, "rebuild") - 22; // he runs back in
  if (t < 0) {
    const down = f < PRESS - 2 ? 0 : 1;
    const hover = tween(f, st(11) + 10, PRESS - 8);
    return (
      <Actor
        size={1.2}
        path={[0.72, 0, 2.15]}
        turn={-24}
        d={{
          seed: 8, mood: [[0, "Curiosity"], [PRESS + 3, "Shock", 3], [PRESS + 9, "Awkward smile", 4]], blinks: [], spine: [[0, [6, 0, 0]], [st(11) + 8, [15, -6, 0], 12], [PRESS + 3, [4, 0, 0], 5]],
          head: [[0, [6, 0, -4]], [PRESS + 5, [0, 0, 20], 4]], armR: [[0, "point"]], handR: [[0, "press"]], armL: [[0, "soft"], [PRESS + 3, "raised", 5]], handL: [[0, "rest"], [PRESS + 3, "open", 4]], gaze: [[0, [-4, -12]], [PRESS + 4, [4, 2], 3]],
        }}
        reach={[{ side: "R", wrist: [0.3, 1.42 - 0.24 * hover - 0.3 * down * (1 - ease(f, PRESS + 6, PRESS + 12)), 3.12], w: 1 }]}
      />
    );
  }
  if (f < back) {
    // blown out of the picture with everything else
    const u = t / 20;
    return u > 1 ? null : (
      <Actor size={1.2} path={[0.72 - 4.2 * u, 0.3 + 5.2 * u - 3.4 * u * u, 2.15 + 3.4 * u]} turn={-24 - 260 * u} tilt={[-150 * u, 0, 70 * u]}
        d={{ mood: [[0, "Panic"]], blinks: [], armL: [[0, "fall"]], armR: [[0, "fall"]], handL: [[0, "open"]], handR: [[0, "open"]] }}
        extra={{ footL: [0.25, -0.5 + 0.5 * Math.sin(f), 0.7, 20, 0], footR: [-0.25, 0.5 * Math.cos(f), 0.5, 20, 0] }} />
    );
  }
  const from: V3 = [-5.2, 0, 1.9], to = -1.98, sp = WALK_SPEED * 1.16 * 2.2;
  const x = Math.min(to, from[0] + (f - back) * sp);
  const stop = back + (to - from[0]) / sp;
  const w = 1 - ease(f, stop - 2, stop + 7);
  return (
    <Actor
      size={1.16}
      path={[x, 0, from[2]]}
      turn={[[0, [90]], [stop - 2, [24], 9], [RESTORE - 14, [44], 9], [RESTORE + 12, [6], 10]]}
      d={{
        seed: 8, mood: [[0, "Panic"], [stop + 4, "Concern"], [REBUILD_DROPS.net + 8, "Realisation"], [REBUILD_DROPS.db + 12, "Nervousness"], [RESTORE + 6, "Relief", 6]], blinks: [stop + 12, RESTORE + 44],
        ...(f < stop - 2 ? {} : {
          armL: [[stop - 2, "rest"], [stop + 6, [0.5, -0.5, 0.35, 0.3, -0.4, 0.85], 9], [REBUILD_DROPS.net + 2, "soft", 10], [REBUILD_DROPS.db + 10, [0.2, -0.5, -0.85, -0.35, -0.7, 0.6], 9], [RESTORE + 8, "rest", 12]],
          handL: [[stop - 2, "rest"], [stop + 6, "point"], [REBUILD_DROPS.net + 2, "rest"], [REBUILD_DROPS.db + 10, "fist"], [RESTORE + 8, "rest"]],
          armR: [[stop - 2, "rest"], [REBUILD_DROPS.db + 10, [0.2, -0.5, -0.85, -0.35, -0.7, 0.6], 9], [RESTORE + 6, "face", 10]], handR: [[stop - 2, "rest"], [REBUILD_DROPS.db + 10, "fist"], [RESTORE + 6, "flat", 9]],
          head: [[stop - 2, [0, 0, 0]], [stop + 6, [-14, 0, 10]], [REBUILD_DROPS.net + 4, [4, 0, 8]], [RESTORE + 8, [0, 0, 0]]],
        }),
      }}
      extra={w > 0.01 ? walk(x - from[0], w) : {}}
    />
  );
};

const TAPE = G.box(1.15, 0.26, 0.8);
const StationR: React.FC = () => {
  const f = useCurrentFrame();
  const back = f >= REBUILD_DROPS.net;
  const s = 2.0 - tween(f, RESTORE - 14, RESTORE + 6) * 2.0;
  const label = useCanvasTex(600, 136, (ctx) => {
    ctx.fillStyle = COL.navy;
    ctx.fillRect(0, 0, 600, 136);
    ctx.fillStyle = COL.card;
    ctx.font = '700 92px "IBM Plex Mono"';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("BACKUP", 300, 74);
  });
  return (
    <group position={[R, 0, 0]}>
      {/* the file shows up out of the flash: it is the one thing that survives */}
      {f > GONE && <FileCard at={[-99, -99, -99]} lit={cue(11, "main")} />}
      {!back && <Site position={[0, 0, 0.6]} scale={0.78} shatter={f < GONE ? 0 : interpolate(f, [GONE, GONE + 6, GONE + 40], [0.05, 0.3, 1.5], CL)} gone={f < GONE ? 0 : 1} link={f < GONE ? 1 : 0} shake={f >= PRESS} />}
      <DeleteButton />
      <Culprit />
      <Blast />
      {back && <Site position={[0, 0, 0.6]} scale={0.78} drops={REBUILD_DROPS} link={tween(f, REBUILD_DROPS.db + 10, REBUILD_DROPS.db + 24)} />}
      <Tag text="NO DATA YET" at={REBUILD_DROPS.db + 12} until={RESTORE - 2} position={[0.6, 1.55, -0.2]} h={0.3} bg={COL.red} />
      <Tag text="DATA BACK" at={RESTORE + 8} position={[0.6, 1.78, -0.2]} h={0.3} bg="#2F7A52" />
      {f > RESTORE - 16 && (
        <group position={[0.47 + s, 1.27 + s * 0.35, -0.3 + s * 0.4]} scale={0.86}>
          <Solid geo={TAPE} color={COL.card} />
          <mesh position={[0, 0, 0.402]}>
            <planeGeometry args={[1.0, 0.226]} />
            <meshBasicMaterial map={label} toneMapped={false} />
          </mesh>
        </group>
      )}
    </group>
  );
};

// ---------------- station K: one by hand, or as many as you need ----------------

const GRID: V3[] = [[-2.75, 0, 0], [2.75, 0, 0], [0, 0, -2.9], [-2.75, 0, -2.9], [2.75, 0, -2.9], [0, 0, -5.8], [-2.75, 0, -5.8], [2.75, 0, -5.8]];
const StationK: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group position={[K, 0, 0]}>
      <Site scale={0.6} />
      <Actor
        size={1.0}
        path={[[0, [0.1, 0, 1.95]], [COPIES + 4, [0.1, 0.4, 1.95], 6], [COPIES + 10, [0.1, 0, 1.95], 6]]}
        turn={[[0, [6]]]}
        d={{
          seed: 12, mood: [[0, "Deadpan"], [COPIES - 4, "Realisation", 5], [COPIES + 6, "Excitement", 5], [COPIES + 34, "Genuine happiness"]],
          armR: [[0, [0.3, -0.5, -0.8, 0.1, -0.8, 0.6]], [COPIES, "cheer", 7]], handR: [[0, "point"], [COPIES, "open"]], armL: [[0, "hip"], [COPIES + 1, "cheer", 7]], handL: [[0, "fist"], [COPIES + 1, "open"]],
          head: [[0, [-6, 0, 0]], [COPIES + 2, [-22, 0, 0]]],
        }}
      />
      {GRID.map((p, i) => {
        const d = COPIES + i * 4;
        return f >= d ? <Site key={i} position={p} scale={0.6} drops={{ net: d, wall: d + 2, server: d + 4, db: d + 6 }} link={tween(f, d + 16, d + 26)} /> : null;
      })}
    </group>
  );
};

// ---------------- the world ----------------

const STATIONS: [React.FC, number, number][] = [
  [StationA, 0, st(1) + 4], [StationB, st(1) - 2, st(2) + 4], [StationA, st(2) - 2, st(3) + 4], [StationC, st(3) - 2, st(5) + 4],
  [StationH, st(5) - 2, st(6) + 4], [StationF, st(6) - 2, st(7) + 4], [StationP, st(7) - 2, st(9) + 4], [StationT, st(9) - 2, st(10) + 4],
  [StationV, st(10) - 2, st(11) + 4], [StationR, st(11) - 2, st(12) + 4], [StationK, st(12) - 2, NEXT + 16],
];
const World: React.FC = () => {
  const f = useCurrentFrame();
  const mood = moodAt(f, MOOD_KEYS);
  const { sx, sy, split } = impactState(f, IMPACTS);
  const model = useAdam();
  if (!model) return null;
  return (
    <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(1.02)`, filter: worldFilter(f, KEYS, split) }}>
      <ThreeCanvas width={1080} height={1920} flat shadows>
        <Lights mood={mood} at={focusAt(f)} flicker={[GONE, GONE + 26]} />
        <Rig keys={KEYS} shake={[sx, sy]} keyI={mood.key} rimI={mood.rim} handheld={0.8 * ease(f, 0, 20)} />
        <Floor tint={mood.floor} />
        <Stage model={model} mood={mood}>
          {STATIONS.map(([S, a, b], i) => (f >= a && f < b ? <S key={i} /> : null))}
        </Stage>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

// ---------------- end card ----------------

const EndCard: React.FC<{ handle: string }> = ({ handle }) => {
  const f = useCurrentFrame();
  if (f < NEXT) return null;
  const a = NEXT + 2;
  return (
    <AbsoluteFill style={{ background: "#0B1626", clipPath: `inset(${(1 - ease(f, NEXT, NEXT + 14)) * 100}% 0 0 0)` }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 38%, rgba(40,78,128,0.95) 0%, rgba(11,22,38,1) 62%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, display: "flex", justifyContent: "center" }}>
        <TerraformMark size={170} f={f} at={a + 6} />
      </div>
      <FocusWords lines={["Terraform Deep Dive"]} at={a + 14} size={64} lh={80} color={COL.cream} align="center" style={{ position: "absolute", left: 0, right: 0, top: 540 }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 716, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 8, color: COL.hot, opacity: ease(f, a + 20, a + 30) }}>NEXT CLIP</div>
      <FocusWords lines={["Declarative", "+ idempotent"]} at={a + 24} size={112} lh={124} color={COL.cream} align="center" style={{ position: "absolute", left: 0, right: 0, top: 780 }} />
      <div style={{ position: "absolute", left: 540 - 220 * ease(f, a + 34, a + 48), width: 440 * ease(f, a + 34, a + 48), top: 1062, height: 10, background: COL.red }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1150, display: "flex", justifyContent: "center" }}>
        <div style={{ padding: "24px 52px", background: COL.cream, color: COL.navy, fontFamily: PLEX, fontWeight: 700, fontSize: 60, transform: `scale(${popIn(f, a + 52, 12)})`, boxShadow: `10px 10px 0 ${COL.red}` }}>Follow @{handle}</div>
      </div>
      <div style={{ position: "absolute", left: 120, right: 120, top: 1610, textAlign: "center", fontFamily: PLEX, fontSize: 25, lineHeight: 1.45, color: COL.cream, opacity: 0.65 }}>{DISCLAIMER.replace("by HashiCorp.", "by HashiCorp or AWS.")}</div>
    </AbsoluteFill>
  );
};

// ---------------- sound ----------------

const Sound: React.FC = () => (
  <>
    <Audio name="Score" src={staticFile("audio/tf_clip01_score.wav")} volume={0.5} />
    {POPS.map((a, i) => <Sfx key={`o${a}`} at={a} src="click" volume={0.5 - i * 0.012} dur={8} />)}
    {POPS.filter((_, i) => i % 2 === 0).map((a) => <Sfx key={`h${a}`} at={a + 10} src="kick" volume={0.2} dur={10} />)}
    <Sfx at={PROBLEM} src="stamp" volume={0.65} dur={20} />
    <Sfx at={PROBLEM + 1} src="boom" volume={0.4} dur={30} />
    {[1, 2, 3, 5, 6, 7, 9, 10, 11, 12, 13].map((n) => <Sfx key={`w${n}`} at={st(n) - 2} src="whoosh" volume={0.32} dur={25} />)}
    {[DEF.server, DEF.net, DEF.db].map((a) => <Sfx key={`d${a}`} at={a} src="tick" volume={0.32} dur={8} />)}
    {[DEF_DROPS, COPY_DROPS, BUILD_DROPS, TEST_DROPS, REBUILD_DROPS].flatMap((d) => [d.net, d.wall, d.server, d.db]).map((a) => <Sfx key={`b${a}`} at={a + 10} src="boom" volume={0.24} dur={26} />)}
    {PAGES.map((a) => <Sfx key={`p${a}`} at={a} src="click" volume={0.36} dur={8} />)}
    <Sfx at={LAST_DAY} src="stamp" volume={0.45} dur={20} />
    {ASK.map((a) => <Sfx key={`q${a}`} at={a} src="tick" volume={0.35} dur={8} />)}
    <Sfx at={MISS} src="lock" volume={0.6} dur={20} />
    <Sfx at={BLOCK} src="kick" volume={0.6} dur={18} />
    <Sfx at={BLOCK + 3} src="denied" volume={0.4} dur={24} />
    <Sfx at={BLOCK + 15} src="tick" volume={0.45} dur={8} />
    <Sfx at={BLOCK + 21} src="tick" volume={0.25} dur={8} />
    <Sfx at={cue(5, "house") + 6} src="kick" volume={0.4} dur={18} />
    <Sfx at={BLOCK_RULE} src="tick" volume={0.4} dur={8} />
    <Sfx at={PORT} src="click" volume={0.5} dur={8} />
    <Sfx at={PORT + 6} src="lock" volume={0.4} dur={20} />
    {[0, 4, 8, 12, 16].map((a) => <Sfx key={`t${a}`} at={PLAN_AT + a} src="click" volume={0.22} dur={6} />)}
    {[2, 3, 4, 7].map((i) => <Sfx key={`l${i}`} at={LIST_AT + i * 5} src="tick" volume={0.3} dur={8} />)}
    {[0, 2, 4].map((a) => <Sfx key={`y${a}`} at={YES + a} src="click" volume={0.34} dur={6} />)}
    <Sfx at={DONE} src="ding" volume={0.22} dur={36} />
    <Sfx at={OPEN + 9} src="lock" volume={0.35} dur={20} />
    <Sfx at={OPEN + 11} src="ding" volume={0.26} dur={36} />
    {LOG.map((a) => <Sfx key={`g${a}`} at={a + 6} src="kick" volume={0.32} dur={18} />)}
    <Sfx at={WHO} src="tick" volume={0.5} dur={8} />
    <Sfx at={PRESS} src="click" volume={0.9} dur={8} />
    <Sfx at={GONE} src="glitch" volume={0.4} dur={20} />
    <Sfx at={GONE + 1} src="boom" volume={0.5} dur={30} />
    <Sfx at={GONE + 6} src="whoosh" volume={0.45} dur={25} />
    <Sfx at={RESTORE + 6} src="lock" volume={0.5} dur={20} />
    <Sfx at={COPIES} src="riser" volume={0.16} dur={18} />
    {GRID.map((_, i) => <Sfx key={`c${i}`} at={COPIES + i * 4 + 10} src="kick" volume={0.26} dur={12} />)}
  </>
);

export const WhyIac: React.FC<{ handle?: string }> = ({ handle = BRAND.socialHandle }) => {
  const f = useCurrentFrame();
  const { flash } = impactState(f, IMPACTS);
  return (
    <MoodContext.Provider value={MOOD_KEYS}>
      <AbsoluteFill style={{ background: COL.cream }}>
        <EffectDefs />
        {f < NEXT + 16 && <World />}
        <Title tag="TERRAFORM DEEP DIVE · 1" lines={["Why IaC?"]} from={0} to={st(1)} />
        <Title tag="DEFINITION" lines={["Infrastructure", "as code"]} from={st(1)} to={st(2)} />
        <Title tag="THE PROBLEM" lines={["Built by hand"]} from={st(2)} to={st(3)} />
        <Title tag="THE PROBLEM" lines={["Now copy it"]} from={st(3)} to={st(4)} />
        <Title tag="THE PROBLEM" lines={["One setting missed"]} from={st(4)} to={st(5)} />
        <Title tag="THINK OF A HOUSE" lines={["No plans,", "no exact copy"]} from={st(5)} to={st(6)} />
        <Title tag="STEP 1 · WRITE" lines={["Put it in a file"]} from={st(6)} to={st(7)} />
        <Title tag="STEP 2 · PLAN" lines={["Check it first"]} from={st(7)} to={st(8)} />
        <Title tag="STEP 3 · APPLY" lines={["Terraform builds it"]} from={st(8)} to={st(9)} />
        <Title tag="WHAT YOU GET · 1" lines={["Same setup, again"]} from={st(9)} to={st(10)} />
        <Title tag="WHAT YOU GET · 2" lines={["A full history"]} from={st(10)} to={st(11)} />
        <Title tag="WHAT YOU GET · 3" lines={["A way back"]} from={st(11)} to={st(12)} />
        <Title tag="REMEMBER THIS" lines={["Clicks don't scale.", "Code does."]} from={st(12)} to={NEXT + 8} />
        <EndCard handle={handle} />
        <Captions words={WORDS} />
        <Finish flash={flash} />
        <Sound />
      </AbsoluteFill>
    </MoodContext.Provider>
  );
};
