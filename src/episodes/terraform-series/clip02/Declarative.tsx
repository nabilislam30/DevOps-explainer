import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import WORDS from "./words.json";
import { COL, Card, G, Label, Solid, useCanvasTex } from "../../terraform-blend/world3d";
import { Actor } from "../Actor";
import { CL, Dust, FALL, V3, Word, ease, makeCue, popIn, tween } from "../kit";
import { Button, Code, Plate, Scan, Srv, Terminal, onButton, press } from "../props";
import { Hit, Lesson, Show, cam, shot } from "../Show";
import { walk } from "../../../characters/adam/act";

// Terraform Deep Dive, clip 2: declarative + idempotent. 9:16, Instagram/TikTok only.
// Script and sources: docs/terraform-02-declarative-script.md. Every move hangs off a word in words.json.

const words = WORDS as Word[];
const cue = makeCue(words);
const st = (n: number) => (n === 0 ? 0 : cue(n) - 9);
const NEXT = st(13);
export const DECLARATIVE_FRAMES = words[words.length - 1].e + 78;
const at = (n: number) => n * 18; // one station per scene

// ---------------- 0: asked for 3, got 6 ----------------
const LAND = 12, SIX = cue(0, "about") + 2;
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const y = interpolate(f, [0, LAND], [1.5, 0], { ...CL, easing: FALL });
  return (
    <>
      {[-1.25, 0, 1.25].map((x, i) => <Srv key={x} position={[x, 0, -0.9]} label={`${i + 1}`} />)}
      {[-1.25, 0, 1.25].map((x, i) => <Srv key={x} position={[x, 1.46, -0.9]} label={`${i + 4}`} at={SIX - 8 + i * 4} tint={COL.red} />)}
      <Dust at={LAND} position={[0, 0.02, 1.3]} r={0.8} />
      <Actor
        path={[0, y, 1.3]}
        turn={[[0, [20]], [LAND, [0], 8], [SIX + 2, [150], 9], [SIX + 22, [8], 10]]}
        d={{
          mood: [[0, "Shock"], [LAND + 4, "Confidence"], [SIX - 2, "Shock", 3], [SIX + 22, "Nervousness"]],
          armL: [[0, "fall"], [LAND, "raised", 4], [LAND + 10, "hip"], [SIX, "raised", 5], [SIX + 22, "head"]], armR: [[0, "fall"], [LAND, "raised", 4], [LAND + 10, "up"], [SIX, "raised", 5], [SIX + 22, "soft"]],
          handL: [[0, "open"], [SIX + 22, "claw"]], handR: [[0, "open"], [LAND + 10, "thumb"], [SIX, "open"], [SIX + 22, "rest"]],
          head: [[0, [-8, 0, 0]], [LAND, [8, 0, 0], 4], [LAND + 8, [0, 0, 0]], [SIX, [-16, 0, 0], 5], [SIX + 22, [0, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 1 + 2: a script, run twice ----------------
const RUN1 = cue(1, "runs"), DROP1 = cue(1, "up") - 8, OFF = cue(2, "drops"), RUN2 = cue(2, "runs") + 4, DROP2 = RUN2 + 14;
const BTN: V3 = [0.62, 0, 1.35];
const Wifi: React.FC = () => {
  const f = useCurrentFrame();
  const off = f >= OFF, k = popIn(f, st(2) + 4, 10) * (1 + (off ? 0.25 * (1 - ease(f, OFF, OFF + 8)) : 0));
  const tex = useCanvasTex(420, 340, (c) => {
    c.lineCap = "round";
    c.strokeStyle = c.fillStyle = off ? COL.red : COL.navy;
    c.lineWidth = 32;
    [70, 135, 200].forEach((r) => { c.beginPath(); c.arc(210, 275, r, -Math.PI * 0.76, -Math.PI * 0.24); c.stroke(); });
    c.beginPath(); c.arc(210, 275, 24, 0, 7); c.fill();
    if (off) {
      c.strokeStyle = COL.card; c.lineWidth = 56; c.beginPath(); c.moveTo(70, 40); c.lineTo(350, 310); c.stroke();
      c.strokeStyle = COL.red; c.lineWidth = 30; c.beginPath(); c.moveTo(70, 40); c.lineTo(350, 310); c.stroke();
    }
  });
  return k > 0.01 && f < DROP2 - 8 ? <Label tex={tex} position={[1.25, 3.2, 0.4]} scale={[1.05 * k, 0.85 * k]} /> : null;
};
const PLINTH = G.box(2.5, 1.15, 1.9);
const ROW = [-1.72, -0.96, -0.2];
const Script: React.FC = () => {
  const f = useCurrentFrame();
  const down = press(f, [RUN1, RUN2]);
  return (
    <>
      <Solid geo={PLINTH} position={[-0.7, 0.575, -1.5]} color={COL.beigeDark} />
      <Terminal
        position={[-0.7, 1.15, -1.5]} scale={0.84} size={112}
        lines={[
          { segs: [["create.sh", COL.hot, true]], at: 0, fast: true },
          { segs: [["aws ec2 run-instances \\", COL.text]], at: st(1) + 8 },
          { segs: [["  --count 3", COL.green, true]], at: cue(1, "create") },
          { segs: [["$ ./create.sh", COL.text]], at: RUN1, fast: true },
          { segs: [["Read timeout", COL.hot, true]], at: OFF, fast: true },
          { segs: [["$ ./create.sh", COL.text]], at: RUN2, fast: true },
        ]}
      />
      {ROW.map((x, i) => <Srv key={x} position={[x, 0, 0.5]} scale={0.72} label={`${i + 1}`} at={DROP1 + i * 5} />)}
      {ROW.map((x, i) => <Srv key={x} position={[x + 0.1, 0, 1.45]} scale={0.72} label={`${i + 4}`} at={DROP2 + i * 5} tint={COL.red} />)}
      <Wifi />
      <Button position={BTN} text="RUN" down={down} />
      <Actor
        size={1.25} path={[1.42, 0, 0.9]} turn={[[0, [-38]], [OFF + 4, [-12]], [RUN2 - 14, [-38]], [DROP2 + 12, [-52]], [DROP2 + 30, [0]]]}
        reach={[{ side: "R", wrist: onButton(BTN, down), w: Math.max(ease(f, RUN1 - 14, RUN1 - 5) * (1 - ease(f, RUN1 + 8, RUN1 + 20)), ease(f, RUN2 - 14, RUN2 - 5) * (1 - ease(f, RUN2 + 8, RUN2 + 20))) }]}
        d={{
          seed: 2, mood: [[0, "Deep concentration"], [DROP1 + 8, "Confidence"], [OFF, "Raised eyebrow", 4], [OFF + 18, "Confusion"], [RUN2 - 10, "Deep concentration"], [DROP2 + 8, "Shock", 4], [DROP2 + 30, "Deadpan"]],
          armL: [[0, "rest"], [DROP1 + 8, "hip"], [OFF + 8, "open"], [RUN2 - 14, "rest"], [DROP2 + 10, "head", 6]], handL: [[0, "rest"], [OFF + 8, "open"], [RUN2 - 14, "rest"], [DROP2 + 10, "claw", 6]],
          armR: [[0, "soft"], [OFF + 8, "open"], [RUN2 - 14, "soft"], [DROP2 + 10, "head", 6]], handR: [[0, "press"], [OFF + 8, "open"], [RUN2 - 14, "press"], [DROP2 + 10, "claw", 6]],
          head: [[0, [2, 0, 0]], [OFF, [-14, 0, 0], 6], [OFF + 22, [0, 0, 6]], [RUN2 - 14, [8, 0, 0]], [RUN2 + 10, [0, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 3: imperative, a list of steps ----------------
const LIST = cue(3, "list"), REP = cue(3, "repeats");
const LAPS = [LIST - 2, REP - 4, REP + 26]; // the steps run again and again
const Steps: React.FC = () => {
  const f = useCurrentFrame();
  const lap = LAPS.filter((a) => f >= a).length - 1;
  const on = lap < 0 ? -1 : Math.floor((f - LAPS[lap]) / 8);
  return (
    <>
      {[0, 1, 2].map((i) => {
        const hot = on === i;
        return <Plate key={i} text={`${i + 1}  create server`} w={2.75} h={0.52} font={0.24} align="left" position={[-0.62 + (hot ? 0.1 : 0), 3.15 - i * 0.58, -0.9 + (hot ? 0.18 : 0)]} bg={hot ? COL.red : COL.card} fg={hot ? COL.card : COL.navy} scale={popIn(f, st(3) + 6 + i * 4, 10)} />;
      })}
      {LAPS.flatMap((a, l) => [0, 1, 2].map((i) => <Srv key={`${l}${i}`} position={[-1.6 + i * 0.64, l * 0.755, 0.6]} scale={0.52} label={`${l * 3 + i + 1}`} at={a + i * 8 + 2} tint={l ? COL.red : COL.navy} />))}
      <Actor
        size={1.2} path={[[0, [1.15, 0, 1.0]], [REP + 30, [1.32, 0, 1.2], 14]]} turn={[[0, [-30]], [REP + 34, [-4]]]}
        d={{
          seed: 4, mood: [[0, "Curiosity"], [REP, "Raised eyebrow"], [REP + 20, "Disbelief"], [REP + 38, "Exhaustion"]],
          armR: [[0, "point"], [LIST + 30, "open"], [REP + 24, "head"]], handR: [[0, "point"], [LIST + 30, "open"], [REP + 24, "claw"]],
          armL: [[0, "hip"], [REP + 10, "open"], [REP + 36, "soft"]], handL: [[0, "rest"], [REP + 10, "open"]],
          head: [[0, [-6, 0, 0]], [REP + 10, [-10, 0, 0]], [REP + 38, [6, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 4: declarative, write down the result ----------------
const RES = (n: string, t = -99) => [{ t: 'resource "aws_instance" "web" {', at: t }, { t: `  count         = ${n}`, at: t + 13 }, { t: "  ami           = var.ami", at: t + 24 }, { t: '  instance_type = "t3.micro"', at: t + 34 }, { t: "}", at: t + 46 }];
const WRITE = cue(4, "write"), COUNT = cue(4, "count");
const Goal: React.FC = () => {
  const f = useCurrentFrame();
  const lines = RES("3", WRITE - 6).map((l, i) => (i === 1 ? { ...l, hot: COUNT - 2 } : l));
  return (
    <>
      <Code lines={lines} w={3.9} h={1.95} size={0.175} position={[0, 2.5, -0.5]} scale={popIn(f, st(4) + 6, 12)} />
      {[-1.45, -0.55, 0.35].map((x, i) => <Srv key={x} ghost position={[x, 0, 0.7]} scale={0.72 * popIn(f, COUNT + 4 + i * 5, 10) + 0.001} />)}
      <Actor
        size={1.1} path={[1.45, 0, 1.2]} turn={[[0, [-26]], [COUNT + 24, [-6]]]}
        d={{
          seed: 5, mood: [[0, "Curiosity"], [WRITE, "Realisation"], [COUNT, "Confidence"], [COUNT + 22, "Friendly smile"]],
          armR: [[0, "think"], [WRITE, "up"], [COUNT - 4, "point", 8], [COUNT + 24, "open"]], handR: [[0, "chin"], [WRITE, "point"], [COUNT + 24, "open"]],
          armL: [[0, "rest"], [COUNT + 24, "hip"]], head: [[0, [-10, 0, 0]], [COUNT + 24, [0, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 5: check, compare, build what's missing ----------------
const CHECK = cue(5, "checks"), COMP = cue(5, "compares"), ONLY = cue(5, "builds");
const XS = [-1.55, -0.55, 0.45];
const Compare: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <Code lines={[{ t: 'resource "aws_instance" "web" {' }, { t: "  count = 3", hot: COMP }, { t: "}" }]} w={3.9} h={1.5} size={0.18} position={[0, 2.75, -0.7]} />
      <Plate text="AWS" position={[-0.55, 1.58, 0.5]} bg={COL.navy} fg={COL.card} w={2.95} h={0.4} scale={popIn(f, st(5) + 8, 10)} />
      <Srv position={[XS[0], 0, 0.5]} scale={0.88} label="1" />
      {[1, 2].map((i) => f < ONLY + i * 7 ? <Srv key={i} ghost position={[XS[i], 0, 0.5]} scale={0.88 * popIn(f, COMP + i * 5, 10) + 0.001} /> : null)}
      {[1, 2].map((i) => <Srv key={i} position={[XS[i], 0, 0.5]} scale={0.88} label={`${i + 1}`} at={ONLY - 4 + i * 7} />)}
      <Scan from={CHECK} to={CHECK + 44} a={-2.2} b={1.0} z={0.5} h={1.6} d={1.6} />
      <Actor
        size={1.15} path={[1.5, 0, 1.1]} turn={[[0, [-48]], [ONLY + 24, [-8]]]}
        d={{
          seed: 6, mood: [[0, "Curiosity"], [COMP, "Deep concentration"], [ONLY, "Genuine happiness"], [ONLY + 24, "Confidence"]],
          armR: [[0, "soft"], [COMP, "think"], [ONLY - 4, "point", 8], [ONLY + 24, "up"]], handR: [[0, "rest"], [COMP, "chin"], [ONLY - 4, "point"], [ONLY + 24, "thumb"]],
          armL: [[0, "hip"]], head: [[0, [0, 0, 0]], [COMP, [-10, 0, 4]], [ONLY, [0, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 6 + 7: terraform apply, again and again ----------------
const AP1 = cue(6, "runs"), GETS = cue(6, "gets"), AP2 = cue(6, "runs", 1) + 2, NOCH = cue(6, "no"), HUN = cue(7, "100"), THREE = cue(7, "still");
const MASH = Array.from({ length: 7 }, (_, i) => HUN - 6 + i * 7);
const Apply: React.FC = () => {
  const f = useCurrentFrame();
  const down = press(f, [AP1, AP2, ...MASH]);
  const runs = f < MASH[0] ? 2 : Math.min(100, Math.round(interpolate(f, [MASH[0], MASH[6]], [3, 100], CL)));
  const w = (a: number, b: number) => ease(f, a - 14, a - 5) * (1 - ease(f, b + 8, b + 20));
  return (
    <>
      <Solid geo={PLINTH} position={[-0.7, 0.575, -1.5]} color={COL.beigeDark} />
      <Terminal
        position={[-0.7, 1.15, -1.5]} scale={0.84} size={106}
        lines={[
          { segs: [["$ terraform apply", COL.text]], at: AP1, fast: true },
          { segs: [["Plan: 3 to add", COL.dim]], at: AP1 + 12, fast: true },
          { segs: [["Apply complete!", COL.green, true]], at: GETS + 14, fast: true },
          { segs: [["$ terraform apply", COL.text]], at: AP2, fast: true },
          { segs: [["No changes.", COL.green, true]], at: NOCH - 4, fast: true },
          { segs: [["Your infrastructure", COL.text]], at: NOCH + 3, fast: true },
          { segs: [["matches the config-", COL.text]], at: NOCH + 6, fast: true },
          { segs: [["uration.", COL.text]], at: NOCH + 9, fast: true },
        ]}
      />
      {ROW.map((x, i) => <Srv key={x} position={[x, 0, 0.9]} scale={0.8} label={`${i + 1}`} at={GETS - 6 + i * 5} />)}
      {f >= st(7) && (
        <>
          <Plate text={`RUNS  ${runs}`} w={1.25} h={0.4} font={0.19} position={[-1.52, 1.42, 1.0]} bg={COL.navy} fg={COL.card} scale={popIn(f, HUN - 12, 10)} />
          <Plate text="SERVERS  3" w={1.25} h={0.4} font={0.19} position={[-0.2, 1.42, 1.0]} bg={f >= THREE ? COL.red : COL.card} fg={f >= THREE ? COL.card : COL.navy} scale={popIn(f, HUN - 8, 10) * (1 + 0.12 * Math.max(0, 1 - Math.abs(f - THREE - 3) / 6))} />
        </>
      )}
      <Button position={BTN} text="APPLY" down={down} />
      <Actor
        size={1.25} path={[1.42, 0, 0.9]} turn={[[0, [-38]], [NOCH + 8, [-6]], [HUN - 20, [-34]], [THREE - 2, [0]]]}
        extra={{ head: [f >= MASH[0] && f < MASH[6] + 6 ? 4 * down : 0, 0, 0] }}
        reach={[{ side: "R", wrist: onButton(BTN, down), w: Math.max(w(AP1, AP1), w(AP2, AP2), w(MASH[0], MASH[6])) }]}
        d={{
          seed: 7, mood: [[0, "Deep concentration"], [GETS, "Confidence"], [AP2 - 8, "Confidence"], [NOCH, "Raised eyebrow"], [NOCH + 14, "Genuine happiness"], [HUN - 16, "Deep concentration"], [THREE - 2, "Excitement"]],
          armR: [[0, "soft"], [NOCH + 8, "open"], [HUN - 18, "soft"], [THREE - 2, "cheer", 8]], handR: [[0, "press"], [NOCH + 8, "open"], [HUN - 18, "fist"]],
          armL: [[0, "hip"], [NOCH + 8, "open"], [HUN - 18, "rest"], [THREE - 2, "cheer", 8]], handL: [[0, "rest"], [NOCH + 8, "open"], [THREE - 2, "fist"]],
          head: [[0, [4, 0, 0]], [GETS, [-2, 0, 0]], [NOCH, [-8, 0, 0]], [HUN - 16, [6, 0, 0]], [THREE - 2, [-4, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 8: one goes missing, the next apply puts it back ----------------
const DEL = cue(8, "deletes") + 2, NEXTA = cue(8, "next"), BACKAT = cue(8, "puts") - 6;
const Repair: React.FC = () => {
  const f = useCurrentFrame();
  const t = ease(f, DEL - 4, DEL + 8), gone = ease(f, DEL + 10, DEL + 20);
  return (
    <>
      <Srv position={[-1.5, 0, 0]} label="1" />
      <Srv position={[-0.35, 0, 0]} label="2" />
      {f < DEL + 20 && <Srv position={[0.8 - 0.35 * t, 0, 0.1 + 0.5 * t]} rotation={[1.5 * t * t, 0, 0]} scale={1 - gone * 0.999} label="3" />}
      {f >= DEL + 14 && f < BACKAT + 9 && <Srv ghost position={[0.8, 0, 0]} scale={popIn(f, DEL + 14, 10) + 0.001} />}
      <Srv position={[0.8, 0, 0]} at={BACKAT} label="3" />
      <Dust at={DEL + 8} position={[0.5, 0.03, 1.0]} r={0.8} />
      <Plate text="terraform apply" w={3.1} h={0.52} position={[-0.3, 2.45, -0.3]} bg={COL.navy} fg={COL.card} scale={popIn(f, NEXTA, 10)} />
      <Scan from={NEXTA + 6} to={cue(8, "gap") + 6} a={-2.3} b={0.9} h={1.8} d={1.6} />
      <Actor
        size={1.25} path={[[0, [1.5, 0, 0.3]], [DEL + 2, [1.62, 0, 0.9], 8]]} turn={[[0, [-4]], [DEL, [-62], 7], [DEL + 22, [-10]], [BACKAT + 2, [-44]], [BACKAT + 20, [0]]]}
        reach={[{ side: "R", wrist: [0.98, 1.56, 0.2], w: 1 - ease(f, DEL - 4, DEL + 2) }]}
        d={{
          seed: 8, mood: [[0, "Confidence"], [DEL, "Shock", 3], [DEL + 22, "Nervousness"], [BACKAT + 4, "Raised eyebrow"], [BACKAT + 18, "Relief"]],
          armR: [[0, "soft"], [DEL, "raised", 5], [DEL + 20, "head"], [BACKAT + 16, "soft"]], handR: [[0, "flat"], [DEL, "open"], [DEL + 20, "claw"], [BACKAT + 16, "rest"]],
          armL: [[0, "hip"], [DEL, "raised", 5], [DEL + 20, "soft"], [BACKAT + 16, "face"]], handL: [[0, "rest"], [DEL, "open"], [BACKAT + 16, "flat"]],
          head: [[0, [0, 0, 0]], [DEL, [12, 0, 0], 5], [DEL + 22, [0, 0, 0]], [BACKAT - 2, [-14, 0, 0], 6], [BACKAT + 12, [0, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 9: the sat nav ----------------
const DEST = cue(9, "destination,"), WRONG = cue(9, "wrong"), NEWR = cue(9, "finds");
const P0: [number, number] = [-0.2, -1.55], P1: [number, number] = [-0.2, -0.5], P2: [number, number] = [1.35, -0.5], P3: [number, number] = [-0.2, 1.7];
const mapX = (p: [number, number]): [number, number] => [(p[0] + 2.4) * 200, (p[1] + 3) * 200];
const PIN = { ball: G.cyl(0.24, 0.24, 0.14, 32), cone: G.cyl(0.16, 0.0, 0.55, 20) };
const SatNav: React.FC = () => {
  const f = useCurrentFrame();
  const a = tween(f, DEST - 20, WRONG - 12), b = tween(f, WRONG - 8, WRONG + 18), c = tween(f, NEWR + 6, st(10) - 2, 0, 1, (t) => t);
  const go = (p: [number, number], q: [number, number], t: number): [number, number] => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const pos = c > 0 ? go(P2, P3, c) : b > 0 ? go(P1, P2, b) : go(P0, P1, a);
  const dist = a * 1.05 + b * 1.55 + c * 2.69;
  const moving = (a > 0 && a < 1) || (b > 0 && b < 1) || (c > 0 && c < 1);
  const re = ease(f, NEWR - 4, NEWR + 8);
  const tex = useCanvasTex(960, 1040, (x) => {
    x.fillStyle = "#DCE6EE"; x.fillRect(0, 0, 960, 1040);
    x.lineCap = x.lineJoin = "round";
    const line = (ps: [number, number][], w: number, col: string) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); ps.forEach((p, i) => (i ? x.lineTo(...mapX(p)) : x.moveTo(...mapX(p)))); x.stroke(); };
    const roads: [number, number][][] = [[[-3, -0.5], [3, -0.5]], [[-3, 1.7], [3, 1.7]], [[-0.2, -4], [-0.2, 4]], [[1.35, -4], [1.35, 4]], [[-1.7, -4], [-1.7, 4]], [P2, P3], [[-3, -1.9], [3, -1.9]]];
    roads.forEach((r) => line(r, 92, "#B3C1CF"));
    roads.forEach((r) => line(r, 78, "#FFFFFF"));
    line(re > 0 ? [P2, go(P2, P3, re)] : [P0, P1, P3], 26, re > 0 ? COL.red : f > WRONG - 4 ? "#AEBBCB" : COL.navy);
    x.strokeStyle = COL.navy; x.lineWidth = 12; x.strokeRect(6, 6, 948, 1028);
  });
  const pin = popIn(f, DEST - 8, 12) * (1 - ease(c, 0.72, 0.9));
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -0.4]} receiveShadow>
        <planeGeometry args={[4.8, 5.2]} />
        <meshLambertMaterial map={tex} />
      </mesh>
      <group position={[P3[0], 0.05 + 0.05 * Math.sin(f / 5), P3[1]]} scale={pin + 0.001}>
        <Solid geo={PIN.cone} position={[0, 0.28, 0]} color={COL.red} />
        <Solid geo={PIN.ball} position={[0, 0.68, 0]} rotation={[Math.PI / 2, 0, 0]} color={COL.red} />
      </group>
      <Plate text={re > 0 ? "new route" : f > WRONG + 6 ? "wrong turn" : "3 servers"} position={f > WRONG + 6 ? [-0.72, 1.35, -0.5] : [P3[0], 1.25, P3[1]]} bg={f > WRONG + 6 && re <= 0 ? COL.red : COL.navy} fg={COL.card} scale={0.8 * (re > 0 ? popIn(f, NEWR - 4, 10) * (1 - ease(f, NEWR + 24, NEWR + 30)) : f > WRONG + 6 ? popIn(f, WRONG + 7, 8) : pin)} />
      <Actor
        size={0.95} path={[pos[0], 0.03, pos[1]]} turn={[[0, [0]], [WRONG - 14, [82], 9], [NEWR - 6, [-35], 12], [st(10) - 8, [0], 8]]}
        extra={moving ? walk(dist, 1) : {}}
        d={{ seed: 9, energy: 0.6, mood: [[0, "Confidence"], [WRONG + 12, "Confusion"], [NEWR, "Realisation"], [NEWR + 20, "Friendly smile"]], armR: [[0, "rest"], [WRONG + 16, "head"], [NEWR - 2, "rest"]], armL: [[0, "rest"]] }}
      />
    </>
  );
};

// ---------------- 10: change the 3 to a 5 ----------------
const CHG = cue(10, "5."), ADDS = cue(10, "adds");
const Five: React.FC = () => {
  const f = useCurrentFrame();
  const poke = press(f, [CHG]);
  return (
    <>
      <Code lines={RES(f >= CHG ? "5" : "3").map((l, i) => (i === 1 ? { ...l, hot: cue(10, "changes") } : l))} w={3.9} h={1.95} size={0.175} position={[0, 2.5, -0.6]} scale={1 + 0.025 * poke} />
      {[0, 1, 2, 3, 4].map((i) => <Srv key={i} position={[-1.72 + i * 0.66, 0, 0.5 + (i % 2) * 0.1]} scale={0.64} label={`${i + 1}`} at={i < 3 ? -99 : ADDS - 2 + (i - 3) * 9} tint={i < 3 ? COL.navy : COL.red} />)}
      <Plate text="+ 2" w={0.9} h={0.5} font={0.3} position={[0.95, 1.38, 0.4]} bg={COL.red} fg={COL.card} scale={popIn(f, ADDS + 18, 10)} />
      <Actor
        size={1.1} path={[[0, [1.0, 0, 1.15]], [CHG + 8, [1.68, 0, 1.3], 14]]} turn={[[0, [-150]], [CHG + 8, [-40], 12], [ADDS + 22, [-4]]]}
        reach={[{ side: "L", wrist: [0.28, 2.42 - 0.03 * poke, 0.0 - 0.1 * poke], w: ease(f, CHG - 20, CHG - 6) * (1 - ease(f, CHG + 6, CHG + 16)) }]}
        d={{
          seed: 10, mood: [[0, "Deep concentration"], [CHG + 12, "Curiosity"], [ADDS + 8, "Excitement"]], handL: [[0, "point"], [CHG + 14, "rest"]], armL: [[0, "soft"], [ADDS + 14, "up"]],
          armR: [[0, "rest"], [ADDS + 10, "open"]], handR: [[0, "rest"], [ADDS + 10, "open"]], head: [[0, [-10, 0, 0]], [CHG + 12, [0, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 11: only what's in its records ----------------
const REC = cue(11, "records,"), HAND = cue(11, "hand,"), WONT = cue(11, "won't");
const Records: React.FC = () => {
  const f = useCurrentFrame();
  const rows = useCanvasTex(900, 860, (c) => {
    c.fillStyle = COL.card; c.fillRect(0, 0, 900, 860);
    c.strokeStyle = COL.navy; c.lineWidth = 10; c.strokeRect(5, 5, 890, 850);
    c.fillStyle = COL.navy; c.fillRect(0, 0, 900, 150);
    c.textBaseline = "middle"; c.font = '700 68px "IBM Plex Mono"'; c.fillStyle = COL.card; c.fillText("terraform.tfstate", 48, 80);
    [0, 1, 2, 3, 4].forEach((i) => {
      const on = f >= REC + i * 4;
      c.fillStyle = COL.navy; c.font = '700 66px "IBM Plex Mono"'; c.fillText(`web[${i}]`, 70, 235 + i * 126);
      if (on) { c.strokeStyle = "#2F8F5E"; c.lineWidth = 16; c.lineCap = "round"; c.beginPath(); c.moveTo(720, 235 + i * 126); c.lineTo(752, 265 + i * 126); c.lineTo(812, 200 + i * 126); c.stroke(); }
    });
  });
  const slide = 1 - ease(f, HAND - 30, HAND - 4);
  return (
    <>
      <Card w={2.25} h={2.15} tex={rows} position={[-0.8, 2.45, -0.8]} rotation={[-0.05, 0.06, 0]} />
      {[0, 1, 2, 3, 4].map((i) => <Srv key={i} position={[-1.85 + i * 0.5, 0, 0.9]} scale={0.5} label={`${i}`} />)}
      {f >= HAND - 34 && <Srv position={[1.0 + slide * 1.6, 0, 1.5]} scale={0.86} label="mine" tint={COL.red} />}
      <Scan from={WONT - 12} to={WONT + 20} a={-2.3} b={0.42} z={0.9} h={1.1} d={1.1} />
      <Actor
        size={1.2} path={[[0, [1.35, 0, 0.9]], [HAND - 34, [2.9, 0, 1.0], 4], [HAND - 30, [1.72, 0, 0.95], 26]]} turn={[[0, [-36]], [HAND - 36, [-72], 6], [HAND + 2, [-30]], [WONT + 22, [0]]]}
        reach={[{ side: "R", wrist: [1.42, 1.32, 1.5], w: ease(f, HAND, HAND + 8) * (1 - ease(f, WONT - 8, WONT + 2)) }]}
        d={{
          seed: 11, mood: [[0, "Curiosity"], [HAND - 34, "Deep concentration"], [HAND + 2, "Confidence"], [WONT + 4, "Confusion"], [WONT + 22, "Deadpan"]],
          armR: [[0, "point"], [HAND - 34, "push"], [HAND, "soft"], [WONT - 4, "wave"], [WONT + 22, "open"]], handR: [[0, "point"], [HAND - 34, "flat"], [WONT - 4, "open"]],
          armL: [[0, "hip"], [HAND - 34, "push"], [HAND + 2, "hip"], [WONT + 22, "open"]], handL: [[0, "rest"], [HAND - 34, "flat"], [HAND + 2, "rest"], [WONT + 22, "open"]],
          head: [[0, [-4, 0, 0]], [WONT, [0, 0, 6]], [WONT + 22, [2, 0, 0]]],
        }}
      />
    </>
  );
};

// ---------------- 12: steps or the result ----------------
const TF = cue(12, "Terraform");
const Takeaway: React.FC = () => {
  const f = useCurrentFrame();
  const sink = ease(f, TF - 6, TF + 8);
  return (
    <>
      {[0, 1, 2].map((i) => <Plate key={i} text={`${i + 1}  step`} w={1.5} h={0.46} font={0.24} align="left" position={[-1.25, 2.85 - i * 0.58 - sink * 5, -0.3]} scale={popIn(f, st(12) + 6 + i * 4, 10)} />)}
      {[0, 1, 2].map((i) => <Srv key={i} position={[-1.3 + i * 1.3, 0, -0.9]} scale={1.1} label={`${i + 1}`} at={TF + i * 5} />)}
      <Plate text="count = 3" w={2.6} h={0.66} font={0.36} position={[0, 2.62, -0.6]} bg={COL.red} fg={COL.card} scale={popIn(f, TF + 20, 12)} />
      <Actor
        path={[0.55 - 0.55 * ease(f, TF - 4, TF + 12), 0, 1.2]} turn={[[0, [-34]], [TF, [0]]]}
        d={{
          seed: 12, mood: [[0, "Curiosity"], [TF + 4, "Confidence"], [TF + 26, "Friendly smile"]],
          armR: [[0, "point"], [TF, "open"], [TF + 30, "point"]], handR: [[0, "point"], [TF, "open"], [TF + 30, "point"]], armL: [[0, "hip"], [TF, "open"], [TF + 30, "hip"]], handL: [[0, "rest"], [TF, "open"], [TF + 30, "rest"]],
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
const taps = (list: number[], src = "click", v = 0.5): Hit[] => list.map((a) => [a, src, v, 10]);

const show: Lesson = {
  words, score: "tf_clip02_score.wav", end: NEXT, next: ["Read any", "Terraform file"],
  stations: [span(Hook, 0, 0, 1), span(Script, 1, 1, 3), span(Steps, 2, 3, 4), span(Goal, 3, 4, 5), span(Compare, 4, 5, 6), span(Apply, 5, 6, 8), span(Repair, 6, 8, 9), span(SatNav, 7, 9, 10), span(Five, 8, 10, 11), span(Records, 9, 11, 12), span(Takeaway, 10, 12, 13)],
  keys: [
    cam(at(0), 0, [0.3, 1.9, 8.6], [0, 1.75, 0]), cam(at(0), SIX - 10, [0.1, 1.9, 8.2], [0, 1.6, 0], 36), cam(at(0), SIX + 8, [0, 2.1, 11], [0, 1.5, 0], 36), cam(at(0), st(1), [-0.2, 2.1, 11.2], [0, 1.75, 0]),
    ...shot(at(1), st(1), OFF - 4, [1.0, 2.6, 12.4], [0.5, 2.5, 11.6], [-0.1, 1.55, 0], 38), cam(at(1), OFF + 10, [0.5, 2.3, 11.0], [0.15, 1.7, 0], 38), cam(at(1), DROP2 - 8, [0.4, 2.4, 11.0], [0.12, 1.65, 0], 38), cam(at(1), DROP2 + 10, [0.3, 3.0, 12.6], [-0.1, 1.5, 0], 38), cam(at(1), st(3), [0.7, 3.0, 12.9], [-0.1, 1.5, 0], 38),
    ...shot(at(2), st(3), st(4), [0.8, 2.3, 12.0], [-0.4, 2.5, 12.5], [-0.1, 1.6, 0], 38),
    ...shot(at(3), st(4), COUNT - 8, [-0.6, 2.4, 12.6], [0, 2.3, 12.0], [0, 1.65, 0], 38), cam(at(3), st(5), [0.3, 2.2, 11.3], [0, 1.55, 0], 38),
    ...shot(at(4), st(5), st(6), [-1.1, 2.4, 12.4], [0.5, 2.2, 11.7], [0, 1.6, 0], 38),
    ...shot(at(5), st(6), st(7), [0.9, 2.6, 12.4], [0.3, 2.5, 11.5], [-0.1, 1.55, 0], 38), cam(at(5), HUN - 4, [0.2, 2.3, 12.3], [-0.05, 1.4, 0], 38), cam(at(5), st(8), [0.1, 2.2, 12.0], [-0.05, 1.4, 0], 38),
    ...shot(at(6), st(8), DEL + 6, [-0.6, 1.9, 11.2], [0.1, 2.0, 10.8], [0, 1.35, 0], 38), cam(at(6), st(9), [0.5, 2.1, 11.2], [0, 1.35, 0], 38),
    ...shot(at(7), st(9), WRONG - 4, [0.8, 6.6, 9.6], [0.5, 6.2, 9.2], [0, 0.45, -0.3]), cam(at(7), st(10), [-0.4, 5.6, 9.0], [0, 0.25, -0.1]),
    ...shot(at(8), st(10), ADDS - 6, [0.5, 2.5, 12.4], [0.2, 2.4, 11.9], [0, 1.65, 0], 38), cam(at(8), st(11), [-0.4, 2.4, 11.8], [0, 1.55, 0], 38),
    ...shot(at(9), st(11), HAND - 30, [-0.5, 2.5, 12.3], [0, 2.4, 12.2], [0, 1.65, 0], 38), cam(at(9), st(12), [0.5, 2.3, 12.0], [0.05, 1.5, 0], 38),
    ...shot(at(10), st(12), TF - 6, [0.6, 1.9, 11.4], [0.3, 1.9, 11.0], [0, 1.4, 0], 38), cam(at(10), NEXT + 14, [-0.2, 1.8, 9.8], [0, 1.4, 0], 38),
  ],
  focus: [0, 1, 3, 4, 5, 6, 8, 9, 10, 11, 12].map((n, i): [number, V3] => [st(n), [at(i), 1, 0.5]]),
  moods: [[0, "day"], [OFF - 1, "day"], [OFF + 8, "dim"], [st(3) - 2, "dim"], [st(3) + 8, "day"]],
  impacts: [{ at: LAND, amp: 8 }, { at: SIX + 2, amp: 22, flash: 0.25, split: 12 }, { at: OFF, amp: 8, split: 10 }, { at: DROP2 + 20, amp: 14, split: 6 }, { at: THREE, amp: 6 }, { at: DEL + 8, amp: 14 }, { at: BACKAT + 10, amp: 8 }, { at: ADDS + 17, amp: 7 }, { at: TF + 20, amp: 7 }],
  titles: [
    { tag: "TERRAFORM DEEP DIVE · 2", lines: ["Asked for 3.", "Billed for 6."], from: LAND - 2, to: st(1) },
    { tag: "THE SCRIPT", lines: ["Create 3 servers"], from: st(1), to: st(2) },
    { tag: "THE PROBLEM", lines: ["Run it twice"], from: st(2), to: st(3) },
    { tag: "DEFINITION", lines: ["Imperative"], from: st(3), to: st(4) },
    { tag: "DEFINITION", lines: ["Declarative"], from: st(4), to: st(5) },
    { tag: "HOW IT WORKS", lines: ["Fill the gap"], from: st(5), to: st(6) },
    { tag: "SAME TEST, TERRAFORM", lines: ["Run it again"], from: st(6), to: st(7) },
    { tag: "DEFINITION", lines: ["Idempotent"], from: st(7), to: st(8) },
    { tag: "SOMETHING BREAKS", lines: ["It puts it back"], from: st(8), to: st(9) },
    { tag: "THINK OF A SAT NAV", lines: ["Pick the destination"], from: st(9), to: st(10) },
    { tag: "CHANGE YOUR MIND", lines: ["Edit one number"], from: st(10), to: st(11) },
    { tag: "WATCH OUT", lines: ["It must know about it"], from: st(11), to: st(12) },
    { tag: "REMEMBER THIS", lines: ["Describe the result,", "not the steps"], from: st(12), to: NEXT + 8 },
  ],
  hits: [
    ...[1, 3, 4, 5, 6, 8, 9, 10, 11, 12].map((n): Hit => [st(n) - 2, "whoosh", 0.32, 25]),
    [LAND, "kick", 0.45, 18], ...land([SIX - 8, SIX - 4, SIX], 0.4), [SIX + 2, "stamp", 0.5, 20],
    ...taps([RUN1, RUN2]), ...land([DROP1, DROP1 + 5, DROP1 + 10]), [OFF, "powerdown", 0.4, 34], ...land([DROP2, DROP2 + 5, DROP2 + 10], 0.38), [DROP2 + 22, "denied", 0.35, 24],
    ...LAPS.flatMap((a) => [0, 8, 16].flatMap((d): Hit[] => [[a + d, "tick", 0.35, 8], [a + d + 12, "kick", 0.24, 14]])),
    ...taps([0, 6, 12, 19, 25, 31, 38, 44].map((d) => WRITE + d), "click", 0.2), [COUNT, "tick", 0.45, 8],
    [CHECK, "riser", 0.12, 40], [COMP, "tick", 0.4, 8], ...land([ONLY + 3, ONLY + 10]),
    ...taps([AP1, AP2]), ...land([GETS - 6, GETS - 1, GETS + 4]), [NOCH, "ding", 0.26, 36], ...taps(MASH, "click", 0.45), [THREE, "ding", 0.3, 36],
    [DEL + 8, "boom", 0.45, 30], [DEL + 12, "glitch", 0.25, 16], [NEXTA, "click", 0.4, 10], ...land([BACKAT], 0.4), [BACKAT + 16, "ding", 0.24, 36],
    [DEST - 8, "tick", 0.4, 8], [WRONG + 7, "denied", 0.3, 24], [NEWR - 4, "ding", 0.26, 36], [CHG, "click", 0.6, 10], ...land([ADDS - 2, ADDS + 7], 0.34), [ADDS + 18, "tick", 0.4, 8],
    ...[0, 4, 8, 12, 16].map((d): Hit => [REC + d, "tick", 0.3, 8]), [HAND - 4, "kick", 0.35, 16], [WONT - 12, "riser", 0.12, 30], [WONT + 20, "denied", 0.25, 24],
    ...land([TF, TF + 5, TF + 10], 0.34), [TF + 20, "stamp", 0.4, 20],
  ],
};
export const Declarative: React.FC = () => <Show show={show} />;

