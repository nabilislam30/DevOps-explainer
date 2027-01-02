import React from "react";
import { useCurrentFrame } from "remotion";
import WORDS from "./words.json";
import { COL, Card, G, Solid, useCanvasTex } from "../../terraform-blend/world3d";
import { Actor } from "../Actor";
import { Dust, V3, Word, ease, makeCue, popIn, tween } from "../kit";
import { Code, Plate, Srv, Terminal, falling } from "../props";
import { Hit, Lesson, Show, cam, shot } from "../Show";

// Terraform Deep Dive, clip 3: how to read HCL. 9:16, Instagram/TikTok only.
// Script and sources: docs/terraform-03-hcl-script.md. Every move hangs off a word in words.json.

const words = WORDS as Word[];
const cue = makeCue(words);
const st = (n: number) => (n === 0 ? 0 : cue(n) - 9);
const NEXT = st(13);
export const ANATOMY_FRAMES = words[words.length - 1].e + 78;
const at = (n: number) => n * 18;

// ---------------- 0: a form is a Terraform file ----------------
const FLIP = cue(0, "you", 1);
const FIELDS: [string, string, number][] = [["What", "server", 14], ["Name", "web", 26], ["Size", "t3.micro", 38]];
const Form: React.FC = () => {
  const f = useCurrentFrame();
  const front = useCanvasTex(1080, 900, (c) => {
    c.fillStyle = COL.card; c.fillRect(0, 0, 1080, 900);
    c.strokeStyle = COL.navy; c.lineWidth = 10; c.strokeRect(5, 5, 1070, 890);
    c.fillStyle = COL.navy; c.fillRect(0, 0, 1080, 190);
    c.textBaseline = "middle"; c.fillStyle = COL.card; c.font = '700 100px "IBM Plex Sans"'; c.fillText("Order form", 60, 102);
    FIELDS.forEach(([k, v, t], i) => {
      const y = 320 + i * 205;
      c.fillStyle = COL.navy; c.font = '600 70px "IBM Plex Sans"'; c.fillText(k, 60, y);
      c.strokeStyle = "rgba(30,62,102,0.5)"; c.lineWidth = 6; c.strokeRect(330, y - 70, 690, 140);
      c.fillStyle = COL.red; c.font = '700 82px "IBM Plex Mono"'; c.fillText(v.slice(0, Math.max(0, Math.floor((f - t) * 0.9))), 370, y + 4);
    });
  });
  const x = tween(f, 0, 20, 0.5, 0), turn = tween(f, FLIP - 4, FLIP + 14) * Math.PI;
  return (
    <>
      {/* steps back while it turns, so its edge passes behind him */}
      <group position={[x, 1.72, -1.5 * Math.sin(turn)]} rotation={[0, turn, 0]}>
        <Card w={3.6} h={3.0} tex={front} position={[0, 0, 0.05]} />
        <group rotation={[0, Math.PI, 0]}>
          <Code lines={[{ t: 'resource "aws_instance"' }, { t: '         "web" {' }, { t: "" }, { t: "  instance_type =" }, { t: '    "t3.micro"' }, { t: "}" }]} w={3.6} h={3.0} size={0.215} position={[0, 0, 0.05]} rotation={[0, 0, 0]} />
        </group>
      </group>
      <Actor
        path={[[0, [1.75, 0, 0.75]], [1, [1.3, 0, 0.9], 20]]} turn={[[0, [-74]], [20, [-24]], [FLIP + 14, [0]]]}
        d={{
          mood: [[0, "Deep concentration"], [20, "Confidence"], [FLIP, "Raised eyebrow"], [FLIP + 12, "Genuine happiness"]],
          armL: [[0, "push"], [20, "hip"], [FLIP + 12, "open"]], armR: [[0, "push"], [20, "up"], [FLIP - 4, "side"], [FLIP + 12, "open"]],
          handL: [[0, "flat"], [20, "rest"], [FLIP + 12, "open"]], handR: [[0, "flat"], [20, "point"], [FLIP - 4, "flat"], [FLIP + 12, "open"]],
        }}
      />
    </>
  );
};

// ---------------- 1: HCL, and a file made of blocks ----------------
const LONG = cue(1, "HashiCorp"), FILE = cue(1, "Every"), SAME = cue(1, "same");
const BL = { top: G.box(2.5, 0.34, 0.9), mid: G.box(0.34, 0.42, 0.9), foot: G.box(2.5, 0.16, 0.9) };
// one HCL block as a real object: a header, an open body, a closing edge
const Block: React.FC<{ at: number; y: number; text: string; color: string; x?: number }> = ({ at: t, y, text, color, x = -0.5 }) => {
  const f = useCurrentFrame();
  if (f < t) return null;
  const lit = f >= SAME ? Math.max(0, 1 - Math.abs(f - SAME - 6) / 10) : 0;
  return (
    <group position={[x, y + falling(f, t, 7), 0]} scale={1 + 0.05 * lit}>
      <Solid geo={BL.top} position={[0, 0.75, 0]} color={color} />
      <Solid geo={BL.mid} position={[-1.08, 0.37, 0]} color={color} />
      <Solid geo={BL.foot} position={[0, 0.08, 0]} color={color} />
      <Plate text={text} w={2.5} h={0.34} font={0.2} depth={0.02} align="left" position={[0, 0.75, 0.46]} bg={color} fg={color === COL.card ? COL.navy : COL.card} />
      <Plate text="settings" w={1.8} h={0.34} font={0.18} depth={0.1} align="left" position={[0.2, 0.37, 0.25]} />
    </group>
  );
};
const Language: React.FC = () => {
  const f = useCurrentFrame();
  const out = 1 - ease(f, FILE - 8, FILE + 2);
  return (
    <>
      {["HashiCorp", "Configuration", "Language"].map((w, i) => {
        const k = ease(f, LONG - 4 + i * 5, LONG + 8 + i * 5);
        return (
          <group key={w}>
            <Plate text={w[0]} w={0.82} h={0.82} font={0.58} depth={0.3} position={[-1.3 * k + (1 - k) * (i - 1) * 0.95, 1.7 + (1 - i) * 0.95 * k, 0]} bg={COL.red} fg={COL.card} scale={popIn(f, st(1) + 5 + i * 4, 10) * out} />
            <Plate text={w.slice(1)} w={2.15} h={0.66} font={0.27} align="left" position={[0.2, 1.7 + (1 - i) * 0.95, -0.05]} scale={popIn(f, LONG + 6 + i * 5, 8) * out} />
          </group>
        );
      })}
      <Block at={FILE + 2} y={0} text="resource" color={COL.navy} />
      <Block at={FILE + 12} y={0.96} text="variable" color={COL.red} />
      <Block at={FILE + 22} y={1.92} text="output" color={COL.navyKey} />
      <Dust at={FILE + 12} position={[-0.5, 0.02, 0]} r={1.5} />
      <Actor
        size={1.15} path={[1.68, 0, 0.9]} turn={[[0, [-30]], [SAME + 10, [-8]]]}
        d={{
          seed: 2, mood: [[0, "Curiosity"], [LONG + 10, "Raised eyebrow"], [FILE + 8, "Excitement"], [SAME, "Realisation"]],
          armR: [[0, "think"], [LONG, "open"], [FILE, "raised", 6], [FILE + 34, "soft"], [SAME, "up"]], handR: [[0, "chin"], [LONG, "open"], [SAME, "point"]],
          armL: [[0, "soft"], [FILE, "raised", 6], [FILE + 34, "hip"]], handL: [[0, "rest"], [FILE, "open"], [FILE + 34, "rest"]],
          head: [[0, [-4, 0, 0]], [FILE, [-16, 0, 0]], [FILE + 34, [0, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 2 to 4: the first line, one word at a time ----------------
const KIND = cue(2, "first"), BUILT = cue(2, "built."), TYPE = cue(3, "aws_instance"), VIRT = cue(3, "virtual"), NICK = cue(4, "web,"), POINT = cue(4, "point");
const PARTS: [string, string, number][] = [["resource", "what kind", KIND], ['"aws_instance"', "which type", TYPE - 3], ['"web"', "nickname", NICK - 4]];
const FirstLine: React.FC = () => {
  const f = useCurrentFrame();
  const now = PARTS.filter((p) => f >= p[2]).length - 1;
  return (
    <>
      {PARTS.map(([t, note, a], i) => {
        const on = i === now, s = popIn(f, a, 10);
        return (
          <group key={t}>
            <Plate text={t} h={0.56} font={0.29} w={t.length * 0.175 + 0.3} position={[-1.95 + (t.length * 0.175 + 0.3) / 2 + i * 0.16, 3.1 - i * 0.68, (on ? 0.2 : 0) - 0.5]} bg={on ? COL.red : COL.card} fg={on ? COL.card : COL.navy} scale={s} depth={0.24} />
            <Plate text={note} h={0.36} font={0.155} w={note.length * 0.095 + 0.2} position={[i === 1 ? 1.58 : i ? 0.13 : 0.55, 3.1 - i * 0.68, -0.5]} bg={COL.navy} fg={COL.card} scale={popIn(f, a + 8, 10)} />
          </group>
        );
      })}
      {f < VIRT && <Srv ghost position={[-0.75, 0, 0.3]} scale={popIn(f, BUILT - 8, 12) * 0.9 + 0.001} />}
      <Srv position={[-0.75, 0, 0.3]} scale={0.9} at={VIRT - 4} label={f >= NICK ? "web" : "?"} tint={f >= NICK ? COL.red : COL.navy} />
      <Plate text="aws_instance.web" w={2.0} h={0.32} font={0.17} position={[-0.72, 0.16, 1.75]} bg={COL.navy} fg={COL.card} scale={popIn(f, POINT - 2, 10)} />
      <Actor
        size={1.2} path={[[0, [1.25, 0, 0.9]], [VIRT + 20, [0.95, 0, 0.75], 20]]} turn={[[0, [-32]], [VIRT + 18, [-60]], [NICK + 14, [-10]]]}
        reach={[{ side: "R", wrist: [-0.2, 0.98, 0.95], w: ease(f, NICK - 14, NICK - 2) * (1 - ease(f, NICK + 10, NICK + 22)) }]}
        d={{
          seed: 3, mood: [[0, "Curiosity"], [BUILT, "Realisation"], [TYPE, "Raised eyebrow"], [VIRT + 6, "Genuine happiness"], [NICK, "Smug satisfaction"], [POINT, "Friendly smile"]],
          armR: [[0, "up"], [BUILT - 8, "point"], [TYPE, "up"], [VIRT, "open"], [NICK - 14, "soft"], [NICK + 18, "open"]], handR: [[0, "point"], [VIRT, "open"], [NICK - 14, "flat"], [NICK + 18, "open"]],
          armL: [[0, "hip"], [VIRT, "open"], [NICK - 10, "hip"]], handL: [[0, "rest"], [VIRT, "open"], [NICK - 10, "rest"]], head: [[0, [-10, 0, 0]], [BUILT - 6, [0, 0, 0]], [TYPE, [-8, 0, 0]], [VIRT, [0, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 5: settings, name on the left, answer on the right ----------------
const LEFT = cue(5, "name"), RIGHT = cue(5, "your"), PICK = cue(5, "t3.micro,"), CPU = cue(5, "2"), GB = cue(5, "1");
const Settings: React.FC = () => {
  const f = useCurrentFrame();
  const l = f >= LEFT - 2 && f < RIGHT - 2, r = f >= RIGHT - 2;
  return (
    <>
      <Code lines={[{ t: 'resource "aws_instance" "web" {' }, { t: "" }, { t: "" }, { t: "}" }]} w={4.0} h={1.75} size={0.18} position={[0, 2.62, -0.6]} />
      <Plate text="instance_type" w={1.75} h={0.44} font={0.195} position={[-0.86, 2.6, -0.35 + (l ? 0.25 : 0)]} bg={l ? COL.red : COL.card} fg={l ? COL.card : COL.navy} scale={popIn(f, st(5) + 12, 10)} />
      <Plate text="=" w={0.34} h={0.44} font={0.24} position={[0.22, 2.6, -0.4]} scale={popIn(f, st(5) + 16, 10)} />
      <Plate text={f >= PICK - 2 ? '"t3.micro"' : "answer"} w={1.4} h={0.44} font={0.195} position={[1.13, 2.6, -0.35 + (r ? 0.25 : 0)]} bg={r ? COL.red : COL.card} fg={r ? COL.card : COL.navy} scale={popIn(f, st(5) + 20, 10) * (1 + 0.14 * Math.max(0, 1 - Math.abs(f - PICK - 2) / 6))} />
      <Srv position={[-1.25, 0, 0.5]} scale={0.95} label="web" at={PICK + 8} />
      <Plate text="2 vCPUs" w={1.35} h={0.42} font={0.22} position={[0.05, 1.12, 0.6]} bg={COL.navy} fg={COL.card} scale={popIn(f, CPU, 10)} />
      <Plate text="1 GB" w={1.35} h={0.42} font={0.22} position={[0.05, 0.6, 0.6]} bg={COL.navy} fg={COL.card} scale={popIn(f, GB, 10)} />
      <Actor
        size={1.15} path={[1.45, 0, 1.0]} turn={[[0, [-30]], [LEFT - 4, [-46]], [RIGHT, [-10]], [CPU, [-34]], [GB + 30, [-4]]]}
        d={{
          seed: 4, mood: [[0, "Curiosity"], [RIGHT, "Realisation"], [PICK, "Confidence"], [GB + 20, "Friendly smile"]],
          armR: [[0, "soft"], [LEFT - 4, "point"], [RIGHT - 2, "raised"], [PICK + 14, "soft"], [CPU - 2, "point"], [GB + 24, "up"]], handR: [[0, "rest"], [LEFT - 4, "point"], [CPU - 2, "point"], [GB + 24, "thumb"]],
          armL: [[0, "hip"]], head: [[0, [-8, 0, 0]], [PICK + 10, [0, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 6: text takes quotes, the rest doesn't ----------------
const QUO = cue(6, "quotes."), NUM = cue(6, "Numbers"), BOOL = cue(6, "true");
const Types: React.FC = () => {
  const f = useCurrentFrame();
  const q = ease(f, QUO - 8, QUO);
  const row = (i: number, text: string, kind: string, a: number, mark: boolean) => (
    <group key={kind}>
      <Plate text={text} w={1.4} h={0.62} font={0.33} depth={0.3} position={[-0.85, 3.05 - i * 0.76, -0.2]} bg={f >= a ? (mark ? COL.red : COL.navy) : COL.card} fg={f >= a ? COL.card : COL.navy} scale={popIn(f, st(6) + 4 + i * 5, 10)} />
      <Plate text={kind} {...(i === 2 ? { w: 1.3, h: 0.62, font: 0.33, depth: 0.3, bg: COL.navy, fg: COL.card } : { w: 1.15, h: 0.4, font: 0.2 })} position={[i === 2 ? 0.58 : 0.98, 3.05 - i * 0.76, i === 2 ? -0.2 : -0.25]} scale={popIn(f, a, 10)} />
    </group>
  );
  return (
    <>
      {row(0, "web", "text", st(6) + 10, true)}
      {row(1, "20", "number", NUM, false)}
      {row(2, "true", "false", BOOL, false)}
      {[-1, 1].map((s) => <Plate key={s} text={'"'} w={0.4} h={0.62} font={0.44} depth={0.3} position={[-0.85 + s * (0.92 + 1.2 * (1 - q)), 3.05 + 1.1 * (1 - q), 0]} rotation={[0, 0, s * 1.2 * (1 - q)]} bg={COL.red} fg={COL.card} scale={f >= QUO - 10 ? 1 : 0} />)}
      <Actor
        size={1.1} path={[1.5, 0, 0.9]} turn={[[0, [-26]], [NUM, [0]], [BOOL + 14, [-6]]]}
        d={{
          seed: 5, mood: [[0, "Curiosity"], [QUO, "Genuine happiness"], [NUM, "Deadpan"], [BOOL + 12, "Smug satisfaction"]],
          armR: [[0, "point"], [QUO - 8, "knock", 6], [NUM, "open"], [BOOL + 12, "hip"]], handR: [[0, "point"], [QUO - 8, "fist"], [NUM, "open"], [BOOL + 12, "rest"]],
          armL: [[0, "hip"], [NUM, "open"], [BOOL + 12, "hip"]], handL: [[0, "rest"], [NUM, "open"], [BOOL + 12, "rest"]], head: [[0, [-8, 0, 0]], [NUM, [0, 7, 0], 5], [NUM + 8, [0, -7, 0], 6], [NUM + 16, [0, 0, 0], 6]],
        }}
      />
    </>
  );
};

// ---------------- 7 + 8: four more blocks ----------------
const FOUR: [string, string, string, number][] = [
  ['provider "aws" {', '  region = "eu-west-2"', "which cloud", cue(7, "provider") - 2], ['data "aws_ami" "os" {', "  most_recent = true", "look it up", cue(8, "data") - 2],
  ['variable "size" {', "  type = string", "fill in later", cue(8, "variable") - 2], ['output "size" {', "  value = var.size", "show the answer", cue(8, "output") - 2],
];
const More: React.FC = () => {
  const f = useCurrentFrame();
  const now = FOUR.filter((b) => f >= b[3]).length - 1;
  return (
    <>
      {FOUR.map(([a, b, note, t], i) => {
        const on = i === now, p: V3 = [i % 2 ? 1.06 : -1.06, 3.05 - Math.floor(i / 2) * 1.16, on ? 0.1 : -0.5];
        return (
          <group key={a}>
            <Code name={note} lines={[{ t: a, hot: t, cool: FOUR[i + 1]?.[3] }, { t: b }, { t: "}" }]} w={2.02} h={1.12} size={0.13} position={p} scale={popIn(f, st(7) + 6 + i * 5, 10) * (on ? 1.06 : 1)} />
          </group>
        );
      })}
      <Actor
        size={0.88} path={[[0, [0, 0, 1.3]], [FOUR[0][3], [0.55, 0, 1.3], 14], [FOUR[1][3], [-0.55, 0, 1.3], 16], [FOUR[2][3], [0.6, 0, 1.3], 16], [FOUR[3][3], [-0.35, 0, 1.3], 16]]}
        turn={[[0, [0]], [FOUR[0][3], [-24]], [FOUR[1][3], [24]], [FOUR[2][3], [-24]], [FOUR[3][3], [20]], [FOUR[3][3] + 46, [0]]]}
        d={{
          seed: 6, mood: [[0, "Curiosity"], [FOUR[0][3], "Confidence"], [FOUR[1][3], "Curiosity"], [FOUR[2][3], "Raised eyebrow"], [FOUR[3][3], "Realisation"], [FOUR[3][3] + 46, "Friendly smile"]],
          armR: [[0, "open"], [FOUR[0][3], "up"], [FOUR[1][3], "hip"], [FOUR[2][3], "point"], [FOUR[3][3], "hip"]], handR: [[0, "open"], [FOUR[0][3], "point"], [FOUR[1][3], "rest"], [FOUR[2][3], "point"], [FOUR[3][3], "rest"]],
          armL: [[0, "open"], [FOUR[0][3], "hip"], [FOUR[1][3], "up"], [FOUR[2][3], "hip"], [FOUR[3][3], "up"]], handL: [[0, "open"], [FOUR[0][3], "rest"], [FOUR[1][3], "point"], [FOUR[2][3], "rest"], [FOUR[3][3], "point"]],
          head: [[0, [-6, 0, 0]], [FOUR[3][3] + 46, [0, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 9: one file, two sizes ----------------
const LIVE = cue(9, "live"), TEST = cue(9, "test"), SWAP = cue(9, "var.size,") - 2, BOTH = cue(9, "covers");
const Sizes: React.FC = () => {
  const f = useCurrentFrame();
  const v = f >= SWAP;
  return (
    <>
      <Code lines={[{ t: 'resource "aws_instance" "web" {' }, { t: v ? "  instance_type = var.size" : '  instance_type = "t3.micro"', hot: cue(9, "swaps") }, { t: "}" }]} w={3.9} h={1.5} size={0.175} position={[0, 2.72, -0.6]} scale={1 + 0.06 * Math.max(0, 1 - Math.abs(f - SWAP - 2) / 7)} />
      <Srv position={[-1.3, 0, 0.1]} scale={1.15} label="live" at={LIVE - 8} tint={COL.red} />
      <Srv position={[-0.05, 0, 0.35]} scale={0.66} label="test" at={TEST - 8} />
      <Plate text={f >= BOTH ? "t3.large" : "8 GB"} w={1.15} h={0.36} font={0.18} position={[-1.3, 1.16, 0.72]} bg={COL.red} fg={COL.card} scale={popIn(f, LIVE + 8, 10)} />
      <Plate text={f >= BOTH ? "t3.micro" : "1 GB"} w={1.15} h={0.36} font={0.18} position={[-0.05, 1.2, 0.35]} bg={COL.navy} fg={COL.card} scale={popIn(f, TEST + 8, 10)} />
      <Actor
        size={1.2} path={[1.3, 0, 0.9]} turn={[[0, [-34]], [SWAP - 16, [-20]], [BOTH, [-4]]]}
        d={{
          seed: 7, mood: [[0, "Curiosity"], [TEST, "Raised eyebrow"], [SWAP - 12, "Deep concentration"], [SWAP + 6, "Realisation"], [BOTH, "Genuine happiness"]],
          armR: [[0, "point"], [TEST + 20, "think"], [SWAP - 8, "up", 8], [BOTH, "open"]], handR: [[0, "point"], [TEST + 20, "chin"], [SWAP - 8, "point"], [BOTH, "open"]],
          armL: [[0, "hip"], [BOTH, "open"]], handL: [[0, "rest"], [BOTH, "open"]], head: [[0, [2, 0, 0]], [SWAP - 10, [-10, 0, 0]], [BOTH, [0, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 10: 2 files or 20, read as one ----------------
const TWO = cue(10, "2"), TWENTY = cue(10, "20."), READS = cue(10, "reads"), ONE = cue(10, "one.");
const NAMES = ["main.tf", "network.tf", "database.tf", "variables.tf", "outputs.tf"];
const Page: React.FC<{ i: number }> = ({ i }) => {
  const f = useCurrentFrame();
  const born = i < 2 ? (i ? TWO - 4 : st(10) + 6) : TWENTY - 8 + i * 1.3;
  const c = i % 4, r = Math.floor(i / 4);
  const first = ease(f, TWENTY - 10, TWENTY + 4);
  const grid: V3 = [-1.5 + c * 1.0, 3.35 - r * 0.62, -0.6];
  const big: V3 = [-0.85 + i * 1.7, 2.3, -0.4];
  const m = ease(f, READS - 2 + i * 1.6, READS + 16 + i * 1.6);
  const from = i < 2 ? ([0, 1, 2].map((k) => big[k] + (grid[k] - big[k]) * first) as V3) : grid;
  const size = (i < 2 ? 1.6 + (0.9 - 1.6) * first : 0.9) * popIn(f, born, 8) * (1 - 0.75 * m);
  const tex = useCanvasTex(520, 300, (x) => {
    x.fillStyle = COL.card; x.fillRect(0, 0, 520, 300);
    x.strokeStyle = COL.navy; x.lineWidth = 9; x.strokeRect(4, 4, 512, 292);
    x.fillStyle = COL.red; x.font = '700 60px "IBM Plex Mono"'; x.textBaseline = "middle"; x.fillText(NAMES[i % 5], 32, 66);
    x.fillStyle = "rgba(30,62,102,0.4)";
    [330, 410, 250].forEach((w, k) => x.fillRect(32, 130 + k * 50, w, 22));
  });
  if (f < born || m >= 1) return null;
  const p = [0, 1, 2].map((k) => from[k] + ([-0.35, 1.2, 0.2][k] - from[k]) * m) as V3;
  return <group position={[p[0], p[1] + Math.sin(m * Math.PI) * 0.5, p[2] + Math.sin(m * Math.PI) * 0.6]} rotation={[0, 0, m * (i % 2 ? 1 : -1) * 0.6]} scale={size}><Card w={1} h={0.577} tex={tex} position={[0, 0, 0]} depth={0.05} /></group>;
};
const FOLDER = { back: G.box(2.6, 1.55, 0.1), tab: G.box(0.9, 0.25, 0.1), front: G.box(2.6, 1.2, 0.1) };
const Files: React.FC = () => {
  const f = useCurrentFrame();
  const s = popIn(f, TWENTY + 14, 10), done = popIn(f, ONE - 10, 12);
  return (
    <>
      {Array.from({ length: 20 }, (_, i) => <Page key={i} i={i} />)}
      <group position={[-0.35, 0, 0.2]} scale={s + 0.001}>
        <Solid geo={FOLDER.back} position={[0, 0.78, -0.2]} color={COL.navyKey} />
        <Solid geo={FOLDER.tab} position={[-0.85, 1.67, -0.2]} color={COL.navyKey} />
        <Solid geo={FOLDER.front} position={[0, 0.6, 0.25]} rotation={[0.16, 0, 0]} color={COL.navy} />
        <Plate text="1 folder" w={1.5} h={0.4} font={0.2} depth={0.03} position={[0, 0.62, 0.33]} rotation={[0.16, 0, 0]} />
      </group>
      <Plate text="1 configuration" w={3.0} h={0.62} font={0.28} position={[-0.1, 2.5, 0]} bg={COL.red} fg={COL.card} scale={done} />
      <Actor
        size={1.15} path={[1.5, 0, 1.1]} turn={[[0, [-22]], [READS, [-46]], [ONE - 4, [-4]]]}
        d={{
          seed: 8, mood: [[0, "Friendly smile"], [TWENTY - 4, "Shock", 4], [READS, "Curiosity"], [ONE - 6, "Relief"]],
          armR: [[0, "open"], [TWENTY - 6, "raised", 6], [READS, "side"], [ONE - 6, "up"]], handR: [[0, "open"], [READS, "flat"], [ONE - 6, "point"]],
          armL: [[0, "hip"], [TWENTY - 6, "raised", 6], [READS, "hip"]], handL: [[0, "rest"], [TWENTY - 6, "open"], [READS, "rest"]], head: [[0, [0, 0, 0]], [TWENTY - 6, [-14, 0, 0]], [READS, [4, 0, 0]], [ONE - 6, [0, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 11: terraform validate points at line 3 ----------------
const MISSQ = cue(11, "quote"), VALID = cue(11, "validate") - 4, PTS = cue(11, "points");
const Validate: React.FC = () => {
  const f = useCurrentFrame();
  const fly = ease(f, MISSQ - 2, MISSQ + 18);
  return (
    <>
      <Code numbers lines={[{ t: 'resource "aws_instance" "web" {' }, { t: "  ami           = var.ami" }, { t: `  instance_type = "t3.micro${f < MISSQ ? '"' : ""}`, hot: PTS - 4 }, { t: "}" }]} w={4.1} h={1.7} size={0.17} position={[0, 2.75, -0.7]} />
      {f >= MISSQ - 2 && fly < 1 && <Plate text={'"'} w={0.34} h={0.4} font={0.32} position={[1.25 + fly * 1.2, 2.55 + Math.sin(fly * Math.PI) * 0.7 - fly * 1.8, 0.1 + fly]} rotation={[0, 0, -fly * 4]} bg={COL.red} fg={COL.card} scale={1} />}
      <Terminal
        position={[-0.6, 0, -0.1]} scale={0.7} size={130}
        lines={[
          { segs: [["$ terraform validate", COL.text]], at: VALID, fast: true },
          { segs: [["Error: Invalid multi-", COL.hot, true]], at: PTS - 12, fast: true },
          { segs: [["line string", COL.hot, true]], at: PTS - 9, fast: true },
          { segs: [["on main.tf ", COL.text], ["line 3", COL.green, true]], at: PTS - 4, fast: true },
        ]}
      />
      <Actor
        size={1.15} path={[1.42, 0, 1.0]} turn={[[0, [-24]], [VALID, [-52]], [PTS + 6, [-16]]]}
        d={{
          seed: 9, mood: [[0, "Friendly smile"], [MISSQ + 2, "Shock", 4], [VALID, "Deep concentration"], [PTS, "Relief"]],
          armR: [[0, "soft"], [MISSQ, "raised", 6], [VALID, "soft"], [PTS, "up"]], handR: [[0, "rest"], [MISSQ, "open"], [VALID, "press"], [PTS, "point"]],
          armL: [[0, "hip"], [MISSQ, "raised", 6], [VALID, "hip"]], handL: [[0, "rest"], [MISSQ, "open"], [VALID, "rest"]], head: [[0, [-4, 0, 0]], [VALID, [6, 0, 0]], [PTS, [-6, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 12: pick, name, fill ----------------
const PK = cue(12, "pick"), NM = cue(12, "name"), FL = cue(12, "fill"), HOW = cue(12, "That's");
const Recap: React.FC = () => {
  const f = useCurrentFrame();
  const rows: [string, string, number][] = [["1  pick a block", "resource", PK], ["2  name it", '"web"', NM], ["3  fill it in", "size", FL]];
  return (
    <>
      {rows.map(([t], i) => <Plate key={t} text={t} w={2.8} h={0.62} font={0.27} align="left" position={[-0.62, 3.0 - i * 0.74, -0.7]} bg={i === 2 ? COL.navyKey : i ? COL.red : COL.navy} fg={COL.card} scale={popIn(f, rows[i][2] - 2, 10)} depth={0.3} />)}
      <Srv position={[-1.15, 0, 0.2]} scale={0.72} label="web" at={HOW - 4} />
      <Actor
        path={[1.28 - 0.3 * ease(f, HOW, HOW + 16), 0, 1.0]} turn={[[0, [-22]], [HOW, [0]]]}
        d={{
          seed: 10, mood: [[0, "Confidence"], [HOW, "Genuine happiness"], [HOW + 40, "Friendly smile"]],
          armR: [[0, "up"], [HOW, "cheer", 8], [HOW + 34, "point"]], handR: [[0, "point"], [HOW, "fist"], [HOW + 34, "point"]], armL: [[0, "hip"], [HOW, "cheer", 8], [HOW + 34, "hip"]], handL: [[0, "rest"], [HOW, "fist"], [HOW + 34, "rest"]],
        }}
      />
    </>
  );
};

// ---------------- the clip ----------------
const span = (S: React.FC, i: number, a: number, b: number): [React.FC, number, number] => {
  const Placed: React.FC = () => <group position={[at(i), 0, 0]}><S /></group>;
  return [Placed, st(a) - (a ? 2 : 0), b > 12 ? NEXT + 20 : st(b) + 11];
};
const land = (list: number[], v = 0.3): Hit[] => list.map((a) => [a + 10, "boom", v, 26]);
const on = (list: number[], src = "tick", v = 0.38): Hit[] => list.map((a) => [a, src, v, 10]);

const show: Lesson = {
  words, score: "tf_clip03_score.wav", end: NEXT, next: ["terraform init"],
  stations: [span(Form, 0, 0, 1), span(Language, 1, 1, 2), span(FirstLine, 2, 2, 5), span(Settings, 3, 5, 6), span(Types, 4, 6, 7), span(More, 5, 7, 9), span(Sizes, 6, 9, 10), span(Files, 7, 10, 11), span(Validate, 8, 11, 12), span(Recap, 9, 12, 13)],
  keys: [
    cam(at(0), 0, [0.9, 2.0, 11.4], [0.1, 1.6, 0], 38), cam(at(0), st(1), [-0.3, 2.1, 11.8], [0, 1.6, 0], 38),
    ...shot(at(1), st(1), FILE - 10, [0.5, 2.1, 11.6], [0.1, 2.1, 11.2], [0, 1.6, 0], 38), cam(at(1), FILE + 8, [0.6, 2.5, 12.3], [0, 1.55, 0], 38), cam(at(1), st(2), [-0.5, 2.4, 12.0], [0, 1.55, 0], 38),
    ...shot(at(2), st(2), st(3), [-0.5, 2.3, 12.4], [0.1, 2.2, 12.0], [0, 1.6, 0], 38), cam(at(2), st(4), [0.5, 2.2, 11.9], [0, 1.6, 0], 38), cam(at(2), st(5), [0.1, 2.2, 11.5], [0, 1.55, 0], 38),
    ...shot(at(3), st(5), PICK, [0.5, 2.3, 12.2], [0, 2.2, 11.8], [0, 1.6, 0], 38), cam(at(3), st(6), [-0.5, 2.3, 11.8], [0, 1.55, 0], 38),
    ...shot(at(4), st(6), st(7), [0.6, 2.2, 12.0], [-0.1, 2.2, 11.6], [0, 1.6, 0], 38),
    ...shot(at(5), st(7), st(8), [-0.5, 2.2, 12.2], [0, 2.2, 11.9], [0, 1.6, 0], 38), cam(at(5), st(9), [0.4, 2.2, 11.9], [0, 1.6, 0], 38),
    ...shot(at(6), st(9), st(10), [0.6, 2.3, 12.2], [-0.2, 2.2, 11.7], [0, 1.55, 0], 38),
    ...shot(at(7), st(10), st(11), [-0.4, 2.4, 12.4], [0.3, 2.4, 12.1], [0, 1.6, 0], 38),
    ...shot(at(8), st(11), st(12), [0.5, 2.3, 12.3], [0, 2.2, 11.9], [0, 1.6, 0], 38),
    ...shot(at(9), st(12), HOW, [0.5, 2.0, 11.9], [0.1, 1.9, 11.6], [0, 1.6, 0], 38), cam(at(9), NEXT + 14, [-0.2, 1.9, 10.6], [0, 1.6, 0], 38),
  ],
  focus: [0, 1, 2, 5, 6, 7, 9, 10, 11, 12].map((n, i): [number, V3] => [st(n), [at(i), 1, 0.5]]),
  moods: [[0, "day"]],
  impacts: [{ at: FLIP + 8, amp: 8 }, { at: FILE + 12, amp: 10 }, { at: FILE + 32, amp: 8 }, { at: VIRT + 6, amp: 8 }, { at: NICK, amp: 7 }, { at: PICK + 18, amp: 8 }, { at: QUO, amp: 9, split: 5 }, { at: LIVE + 2, amp: 7 }, { at: SWAP, amp: 7 }, { at: ONE - 2, amp: 9 }, { at: PTS - 10, amp: 8, split: 7 }, { at: HOW + 6, amp: 8 }],
  titles: [
    { tag: "TERRAFORM DEEP DIVE · 3", lines: ["Read any Terraform file"], from: 0, to: st(1) },
    { tag: "THE LANGUAGE", lines: ["Made of blocks"], from: st(1), to: st(2) },
    { tag: "WORD 1", lines: ["The block type"], from: st(2), to: st(3) },
    { tag: "WORD 2", lines: ["The resource type"], from: st(3), to: st(4) },
    { tag: "WORD 3", lines: ["The name you pick"], from: st(4), to: st(5) },
    { tag: "INSIDE THE BRACKETS", lines: ["Name = answer"], from: st(5), to: st(6) },
    { tag: "THE ANSWERS", lines: ["When to use quotes"], from: st(6), to: st(7) },
    { tag: "4 MORE BLOCKS", lines: ["Same shape, new job"], from: st(7), to: st(9) },
    { tag: "VARIABLES", lines: ["One file, two sizes"], from: st(9), to: st(10) },
    { tag: "FILES", lines: ["Split it up freely"], from: st(10), to: st(11) },
    { tag: "TERRAFORM VALIDATE", lines: ["Spot the mistake"], from: st(11), to: st(12) },
    { tag: "REMEMBER THIS", lines: ["Block, name, settings"], from: st(12), to: NEXT + 8 },
  ],
  hits: [
    ...[1, 2, 5, 6, 7, 9, 10, 11, 12].map((n): Hit => [st(n) - 2, "whoosh", 0.32, 25]),
    ...on([16, 20, 28, 32, 40, 44, 48], "click", 0.25), [FLIP - 4, "whoosh", 0.4, 25], [FLIP + 10, "kick", 0.4, 18],
    ...on([5, 9, 13].map((d) => st(1) + d)), ...on([6, 11, 16].map((d) => LONG + d), "click", 0.35), ...land([FILE + 2, FILE + 12, FILE + 22], 0.36), [SAME, "ding", 0.22, 36],
    ...on(PARTS.map((p) => p[2])), ...land([VIRT - 4], 0.38), [NICK, "stamp", 0.45, 20], [POINT - 2, "tick", 0.38, 8],
    ...on([LEFT - 2, RIGHT - 2]), [PICK - 2, "click", 0.55, 10], ...land([PICK + 8]), ...on([CPU, GB]),
    [QUO, "stamp", 0.5, 20], ...on([NUM, BOOL]), ...on(FOUR.map((b) => b[3]), "tick", 0.42),
    ...land([LIVE - 8], 0.38), ...land([TEST - 8], 0.24), [SWAP, "click", 0.6, 10], [BOTH, "ding", 0.25, 36],
    ...on([st(10) + 6, TWO - 4]), ...on([0, 3, 6, 9, 12, 15, 18].map((d) => TWENTY - 6 + d), "click", 0.3), [READS, "riser", 0.14, 36], [ONE - 8, "stamp", 0.45, 20],
    [MISSQ, "glitch", 0.25, 16], [VALID, "click", 0.45, 10], [PTS - 11, "denied", 0.38, 24], [PTS + 4, "ding", 0.2, 36],
    ...on([PK, NM, FL], "stamp", 0.34), ...land([HOW - 4], 0.34), [HOW + 8, "ding", 0.28, 36],
  ],
};
export const Anatomy: React.FC = () => <Show show={show} />;
