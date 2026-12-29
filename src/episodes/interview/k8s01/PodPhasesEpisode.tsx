// Kubernetes Interview Questions · Part 1 · Season 1 · Ep 1: "Five phases".
// Question: "What phases can a pod be in?" Script, sources and post caption: docs/interview/k8s01-pod-phases.md.
// Built on the template (Frame.tsx, Cards.tsx, Terminal.tsx). Episode-specific: the phase map and the STATUS-vs-phase
// terminal. Captions run on ESTIMATED timings (scripts/interview/k8s01_est_timing.py) until the voice-over exists.
import React from "react";
import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";
import { Burst, LightLeak } from "../../whatsapp/fx";
import { LogoChip, Takeaway, WrongAnswer } from "../Cards";
import { Captions } from "../Captions";
import { EpisodeFrame, INTRO_FRAMES, OUTRO_FRAMES, RoomOpening, SeriesTag, cues } from "../Frame";
import { Atmosphere, Key, Shot, glass } from "../Stage";
import { Terminal, TLine, cmdBlock, typeFrames } from "../Terminal";
import { BACK, DISPLAY, IQ, MONO, r01 } from "../theme";
import { VO_CHUNKS, VO_END, VO_START, VO_WORDS } from "./vo";

export const K8S01_BODY = VO_END + 16;
export const K8S01_FRAMES = INTRO_FRAMES + K8S01_BODY + OUTRO_FRAMES;

type Sec = Exclude<keyof typeof VO_START, "end">;
const S = VO_START;
const at = cues<Sec>(VO_WORDS);
const POD = "api-7d9f8c6b5-x2kqp";

// ---------------- the phase map ----------------

type Phase = "pending" | "running" | "succeeded" | "failed" | "unknown";
const NODES: Record<Phase, { x: number; y: number; name: string; line: string; c: string; n: number }> = {
  pending: { x: 540, y: 520, name: "Pending", line: "accepted · not set up yet", c: IQ.cyan, n: 1 },
  running: { x: 540, y: 800, name: "Running", line: "on a node · up or restarting", c: IQ.green, n: 2 },
  succeeded: { x: 290, y: 1090, name: "Succeeded", line: "every container exited OK", c: IQ.green, n: 3 },
  failed: { x: 790, y: 1090, name: "Failed", line: "all stopped · one or more failed", c: IQ.red, n: 4 },
  unknown: { x: 540, y: 1340, name: "Unknown", line: "can't reach its node", c: IQ.steel, n: 5 },
};
const CW = 430, CH = 170;

const PhaseCard: React.FC<{ p: Phase; show: number; lit: number; children?: React.ReactNode }> = ({ p, show, lit, children }) => {
  const nd = NODES[p];
  const w = p === "succeeded" || p === "failed" ? 440 : CW;
  const dashed = p === "unknown";
  return (
    <div
      style={{
        position: "absolute",
        left: nd.x - w / 2,
        top: nd.y - CH / 2,
        width: w,
        height: CH,
        ...glass(nd.c),
        border: `${dashed ? "2.5px dashed" : "2px solid"} ${lit > 0.05 ? nd.c : IQ.faint}`,
        borderRadius: 30,
        opacity: show * (0.3 + 0.7 * Math.max(lit, 0.0)),
        transform: `scale(${(0.85 + 0.15 * show) * (1 + 0.04 * lit)})`,
        boxShadow: `0 30px 70px rgba(0,0,0,.55), 0 0 ${60 * lit}px ${nd.c}55`,
      }}
    >
      <div style={{ position: "absolute", left: 24, top: 22, width: 46, height: 46, borderRadius: 23, border: `2px solid ${lit > 0.05 ? nd.c : IQ.faint}`, display: "flex", alignItems: "center", justifyContent: "center", font: `700 24px ${MONO}`, color: lit > 0.05 ? nd.c : IQ.dim }}>{nd.n}</div>
      <div style={{ position: "absolute", left: 88, top: 16, font: `700 54px ${DISPLAY}`, letterSpacing: -1.2, color: IQ.ink }}>{nd.name}</div>
      <div style={{ position: "absolute", left: 26, right: 20, top: 104, font: `600 20px ${MONO}`, color: lit > 0.05 ? IQ.steel : IQ.dim, opacity: r01(lit, 0.2, 0.8, (t) => t) }}>{nd.line}</div>
      {children}
    </div>
  );
};

// a small pod token (rounded tile + container cube)
const PodToken: React.FC<{ x: number; y: number; c: string; s?: number; o?: number; glyph?: "check" | "x" | "q" | "spin"; f: number }> = ({ x, y, c, s = 1, o = 1, glyph, f }) => (
  <div style={{ position: "absolute", left: x - 48 * s, top: y - 48 * s, width: 96 * s, height: 96 * s, opacity: o }}>
    <div style={{ position: "absolute", inset: 0, borderRadius: 26 * s, background: "linear-gradient(150deg, #1D2838, #0B1018)", border: `3px solid ${c}`, boxShadow: `0 0 26px ${c}88` }} />
    <svg width={96 * s} height={96 * s} viewBox="0 0 100 100" style={{ position: "absolute", inset: 0 }}>
      <polygon points="50,22 76,36 50,50 24,36" fill={c} />
      <polygon points="24,36 50,50 50,78 24,64" fill={c} opacity={0.6} />
      <polygon points="76,36 50,50 50,78 76,64" fill={c} opacity={0.38} />
      {glyph === "spin" ? <circle cx={50} cy={50} r={44} fill="none" stroke={c} strokeWidth={4} strokeDasharray="40 240" transform={`rotate(${f * 12} 50 50)`} /> : null}
    </svg>
    {glyph && glyph !== "spin" ? (
      <div style={{ position: "absolute", right: -18 * s, top: -18 * s, width: 44 * s, height: 44 * s, borderRadius: 22 * s, background: c, display: "flex", alignItems: "center", justifyContent: "center", font: `800 ${26 * s}px ${DISPLAY}`, color: IQ.bg }}>
        {glyph === "check" ? "✓" : glyph === "x" ? "✕" : "?"}
      </div>
    ) : null}
  </div>
);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const PhasesShot: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.five, to = S.wrong;
  const tFive = at("five", "5.");
  const tPend = at("pending", "Pending"), tWaitNode = at("pending", "waiting"), tPull = at("pending", "pulling");
  const tRun = at("running", "Running,"), tRestart = at("running", "restarting.");
  const tSucc = at("done", "Succeeded"), tFail = at("done", "Failed");
  const tUnk = at("unknown", "Unknown"), tReach = at("unknown", "reached.");
  const keys: Key[] = [
    [from, 540, 900, 1.0, -0.8],
    [tFive + 20, 540, 900, 0.94, 0],
    [tPend - 4, 540, 600, 1.22, 0],
    [tRun - 10, 540, 620, 1.18, 0],
    [tRun + 6, 540, 830, 1.22, 0.4],
    [tSucc - 8, 540, 860, 1.12, 0],
    [tSucc + 4, 540, 1060, 1.06, 0],
    [tUnk - 6, 540, 1080, 1.04, 0],
    [tUnk + 8, 540, 1220, 1.08, -0.4],
    [tReach + 18, 540, 1220, 1.07, 0],
    [to, 540, 940, 0.92, 0],
  ];
  const show = (i: number) => r01(f, tFive + i * 4 - 6, tFive + i * 4 + 8, BACK);
  const lit = (t0: number) => r01(f, t0 - 2, t0 + 8);
  // the pod's journey: waits in Pending, moves into Running, then a split to Succeeded / Failed
  const move = r01(f, tRun - 6, tRun + 10, Easing.inOut(Easing.cubic));
  const px = lerp(NODES.pending.x + 300, NODES.running.x + 300, move);
  const py = lerp(NODES.pending.y, NODES.running.y, move);
  const pull = r01(f, tPull - 4, tPull + 26, (t) => t);
  const toS = r01(f, tSucc - 4, tSucc + 12, Easing.inOut(Easing.cubic));
  const toF = r01(f, tFail - 4, tFail + 12, Easing.inOut(Easing.cubic));
  const unkLost = r01(f, tUnk, tUnk + 10);
  const flick = f >= tUnk && f < tReach + 20 ? (Math.floor(f / 4) % 3 === 0 ? 0.3 : 1) : 1;
  const arrow = (x1: number, y1: number, x2: number, y2: number, t: number, c: string, dash = false) => (
    <g opacity={t}>
      <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * t} y2={y1 + (y2 - y1) * t} stroke={c} strokeWidth={5} strokeLinecap="round" strokeDasharray={dash ? "12 12" : undefined} strokeDashoffset={dash ? -f * 1.5 : undefined} />
      {t > 0.95 ? <circle cx={x2} cy={y2} r={8} fill={c} /> : null}
    </g>
  );
  return (
    <Shot from={from} to={to} keys={keys}>
      <Atmosphere tint={f >= tFail && f < tUnk ? IQ.red : IQ.cyan} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 236, textAlign: "center", opacity: r01(f, from, from + 12) }}>
        <LogoChip src="brand/kubernetes-icon-color.svg" ratio={223.35 / 230.1} label="Kubernetes" size={52} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", font: `700 28px ${MONO}`, letterSpacing: ".24em", color: IQ.dim, opacity: r01(f, from + 4, from + 16) }}>
        POD PHASES ·{" "}
        <span style={{ display: "inline-block", color: IQ.cyan, font: `700 44px ${MONO}`, transform: `scale(${1 + 0.6 * (1 - r01(f, tFive, tFive + 12, BACK))})`, opacity: r01(f, tFive - 2, tFive + 4) }}>5</span>
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {arrow(540, 605, 540, 715, r01(f, tRun - 12, tRun + 2), IQ.green)}
        {arrow(470, 885, 330, 1005, r01(f, tSucc - 6, tSucc + 6), IQ.green)}
        {arrow(610, 885, 750, 1005, r01(f, tFail - 6, tFail + 6), IQ.red)}
        {arrow(540, 885, 540, 1255, r01(f, tUnk - 6, tUnk + 8), IQ.steel, true)}
      </svg>
      <PhaseCard p="pending" show={show(0)} lit={lit(tPend)}>
        {/* waiting for a node, then the image pulling */}
        <div style={{ position: "absolute", left: 0, right: 0, top: CH + 16, textAlign: "center", font: `600 22px ${MONO}`, color: IQ.cyan, opacity: r01(f, tWaitNode, tWaitNode + 8) * (1 - r01(f, tPull - 4, tPull)) }}>waiting for a node…</div>
        <div style={{ position: "absolute", left: 90, right: 90, top: CH + 12, opacity: r01(f, tPull - 4, tPull + 4) * (1 - move) }}>
          <div style={{ textAlign: "center", font: `600 22px ${MONO}`, color: IQ.cyan }}>pulling image {Math.round(pull * 100)}%</div>
          <div style={{ marginTop: 6, height: 8, borderRadius: 4, background: IQ.faint }}>
            <div style={{ width: `${pull * 100}%`, height: 8, borderRadius: 4, background: IQ.cyan, boxShadow: `0 0 10px ${IQ.cyan}` }} />
          </div>
        </div>
      </PhaseCard>
      <PhaseCard p="running" show={show(1)} lit={lit(tRun)} />
      <PhaseCard p="succeeded" show={show(2)} lit={lit(tSucc)} />
      <PhaseCard p="failed" show={show(3)} lit={lit(tFail)} />
      <PhaseCard p="unknown" show={show(4)} lit={lit(tUnk) * flick} />
      {/* the pod */}
      {f >= tPend - 8 ? (
        <PodToken f={f} x={px} y={py + 6} c={move > 0.5 ? IQ.green : IQ.cyan} s={0.9} o={r01(f, tPend - 8, tPend + 4) * (1 - 0.6 * toS)} glyph={f >= tRestart - 4 && f < tSucc ? "spin" : undefined} />
      ) : null}
      {toS > 0 ? <PodToken f={f} x={lerp(px, NODES.succeeded.x + 175, toS)} y={lerp(py, NODES.succeeded.y - 50, toS)} c={IQ.green} s={lerp(0.9, 0.5, toS)} o={toS} glyph={toS > 0.9 ? "check" : undefined} /> : null}
      {toF > 0 ? <PodToken f={f} x={lerp(px, NODES.failed.x + 175, toF)} y={lerp(py, NODES.failed.y - 50, toF)} c={IQ.red} s={lerp(0.9, 0.5, toF)} o={toF} glyph={toF > 0.9 ? "x" : undefined} /> : null}
      {unkLost > 0 ? <PodToken f={f} x={NODES.unknown.x + 170} y={NODES.unknown.y - 50} c={IQ.steel} s={0.5} o={unkLost * flick} glyph="q" /> : null}
      <Burst p={[NODES.failed.x + 175, NODES.failed.y - 50]} t={(f - tFail - 8) / 20} n={22} colors={[IQ.red, "#FFFFFF"]} spread={200} seed={5} />
      <Burst p={[NODES.succeeded.x + 175, NODES.succeeded.y - 50]} t={(f - tSucc - 8) / 20} n={22} colors={[IQ.green, "#FFFFFF"]} spread={200} seed={9} />
      {/* restart arrow label on Running */}
      <div style={{ position: "absolute", left: NODES.running.x - 270, width: 540, textAlign: "center", top: NODES.running.y + CH / 2 + 16, padding: "8px 16px", borderRadius: 12, background: "rgba(8,12,18,.9)", border: `2px solid ${IQ.green}`, font: `700 22px ${MONO}`, color: IQ.green, opacity: r01(f, tRestart - 4, tRestart + 6) * (1 - r01(f, tSucc - 8, tSucc)), transform: `scale(${r01(f, tRestart - 4, tRestart + 10, BACK)})` }}>
        still Running while it restarts
      </div>
      {/* lost node beside Unknown */}
      <div style={{ position: "absolute", left: NODES.unknown.x - 380, top: NODES.unknown.y - 50, width: 120, opacity: unkLost }}>
        <svg width={120} height={100} viewBox="0 0 24 20">
          <rect x={2} y={2} width={20} height={12} rx={2.5} fill="none" stroke={IQ.steel} strokeWidth={1.4} />
          <path d="M8 18h8 M12 14v4" stroke={IQ.steel} strokeWidth={1.4} strokeLinecap="round" />
          <path d="M6 5 L18 11 M18 5 L6 11" stroke={IQ.red} strokeWidth={1.6} strokeLinecap="round" opacity={flick} />
        </svg>
        <div style={{ textAlign: "center", font: `600 18px ${MONO}`, color: IQ.dim }}>node</div>
      </div>
    </Shot>
  );
};

// ---------------- the wrong answer: STATUS vs phase ----------------

const WrongShot: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.wrong, to = S.takeaway;
  const tStatus = at("wrong", "STATUS,"), tRun = at("wrong", "Running.");
  const c1 = from + 8;
  const cmd2 = `kubectl get pod ${POD} -o jsonpath='{.status.phase}'`;
  const c2 = tRun - typeFrames(cmd2) - 14;
  const lines: TLine[] = [
    ...cmdBlock(`kubectl get pod ${POD}`, c1, [
      { text: "NAME                  READY   STATUS             RESTARTS   AGE", kind: "dim", hl: [{ text: "STATUS", at: tStatus, color: IQ.cyanDeep }] },
      { text: `${POD}   0/1     CrashLoopBackOff   6          9m`, hl: [{ text: "CrashLoopBackOff", at: at("wrong", "CrashLoopBackOff") }] },
    ]),
    { kind: "dim", text: " ", at: c2 - 2 },
    ...cmdBlock(cmd2, c2, [{ text: "Running", hl: [{ text: "Running", at: tRun, color: "#1E9E62" }] }]),
  ];
  const keys: Key[] = [[from, 540, 860, 1.12, -1], [from + 30, 540, 800, 1.08, 0], [tRun - 4, 540, 810, 1.12, 0], [to, 540, 840, 1.18, 0.6]];
  const shake = (g: number) => (g >= at("wrong", "won't") + 8 && g < at("wrong", "won't") + 16 ? 0.5 : 0);
  return (
    <Shot from={from} to={to} keys={keys} shake={shake}>
      <Atmosphere />
      <WrongAnswer at={from} strikeAt={at("wrong", "won't")} text="CrashLoopBackOff is a phase" y={250} />
      <Terminal x={40} y={600} w={1000} h={400} title="zsh — prod-cluster" lines={lines} fontSize={21} />
      <div style={{ position: "absolute", left: 60, right: 60, top: 1040, display: "flex", gap: 20 }}>
        <div style={{ flex: 1, padding: "16px 20px", borderRadius: 18, ...glass(IQ.red), opacity: r01(f, tStatus, tStatus + 10), transform: `translateY(${(1 - r01(f, tStatus, tStatus + 12, BACK)) * 30}px)` }}>
          <div style={{ font: `700 20px ${MONO}`, letterSpacing: ".16em", color: IQ.red }}>STATUS</div>
          <div style={{ marginTop: 6, font: `600 26px ${DISPLAY}`, color: IQ.ink }}>what kubectl displays</div>
        </div>
        <div style={{ flex: 1, padding: "16px 20px", borderRadius: 18, ...glass(IQ.green), opacity: r01(f, tRun, tRun + 10), transform: `translateY(${(1 - r01(f, tRun, tRun + 12, BACK)) * 30}px)` }}>
          <div style={{ font: `700 20px ${MONO}`, letterSpacing: ".16em", color: IQ.green }}>.status.phase</div>
          <div style={{ marginTop: 6, font: `600 26px ${DISPLAY}`, color: IQ.ink }}>what the API stores</div>
        </div>
      </div>
    </Shot>
  );
};

// ---------------- takeaway ----------------

const TakeawayShot: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.takeaway, to = K8S01_BODY;
  const tPhase = at("takeaway", "Phase");
  const keys: Key[] = [[from, 540, 900, 1.08, -0.6], [to, 540, 880, 1.0, 0]];
  const col = (x: number, label: string, items: string[], c: string, t0: number) => {
    const a = r01(f, t0, t0 + 12, BACK);
    return (
      <div style={{ position: "absolute", left: x, top: 300, width: 440, padding: "24px 26px", ...glass(c), borderRadius: 26, opacity: a, transform: `translateY(${(1 - a) * 40}px)` }}>
        <div style={{ font: `700 24px ${MONO}`, letterSpacing: ".18em", color: c }}>{label}</div>
        <div style={{ marginTop: 14, display: "flex", flexWrap: "wrap", gap: 10 }}>
          {items.map((it, i) => (
            <span key={i} style={{ padding: "6px 12px", borderRadius: 10, background: `${c}22`, font: `600 22px ${MONO}`, color: IQ.ink, opacity: r01(f, t0 + 6 + i * 4, t0 + 14 + i * 4) }}>{it}</span>
          ))}
        </div>
      </div>
    );
  };
  return (
    <Shot from={from} to={to} keys={keys} whipOut={false}>
      <Atmosphere tint={IQ.green} />
      {col(70, "STATUS · FOR YOU", ["CrashLoopBackOff", "Terminating"], IQ.red, from + 2)}
      {col(570, "PHASE · STORED", ["Pending", "Running", "Succeeded", "Failed", "Unknown"], IQ.green, tPhase - 4)}
      <Takeaway at={from + 8} text="Status is for you. Phase is what Kubernetes stores." y={700} />
      <div style={{ position: "absolute", left: 80, top: 1250, font: `600 30px ${MONO}`, color: IQ.dim, opacity: r01(f, from + 40, from + 54) }}>@devwithnabil · Kubernetes Interview Questions</div>
    </Shot>
  );
};

// ---------------- assembly ----------------

const CAPTION_KEYS = ["phases", "Kubernetes", "5.", "Pending", "Running,", "restarting.", "Succeeded", "Failed", "Unknown", "CrashLoopBackOff", "STATUS,", "Running.", "Status", "Phase"];
const CUTS = [S.testing, S.five, S.wrong, S.takeaway];

const Body: React.FC = () => {
  const f = useCurrentFrame();
  const qAt = at("hook", "asks") + 8;
  return (
    <AbsoluteFill style={{ background: IQ.bg }}>
      <RoomOpening
        number="· EP 1"
        question="What phases can a pod be in?"
        hot={["phases"]}
        qAt={qAt}
        step={3}
        pullAt={40}
        testingAt={S.testing}
        qOut={S.testing + 14}
        testingCardAt={S.testing + 20}
        endAt={S.five}
        notText="What kubectl prints"
        yesText="The data model"
        clock={{ startSec: 4, minute: 0, hour: 22 }}
      />
      <PhasesShot />
      <WrongShot />
      <TakeawayShot />
      {CUTS.map((c, i) => (
        <LightLeak key={i} l={f - c + 4} seed={i * 3 + 2} />
      ))}
      <SeriesTag text="K8S · PART 1 · S1 · EP 1" from={8} to={K8S01_BODY} />
      <Captions vo={{ chunks: VO_CHUNKS, words: VO_WORDS }} offset={0} until={K8S01_BODY - 4} keys={CAPTION_KEYS} top={1490} />
    </AbsoluteFill>
  );
};

export const PodPhasesEpisode: React.FC<{ bed?: boolean }> = ({ bed = true }) => (
  <EpisodeFrame body={K8S01_BODY} bed={bed ? "audio/iq_k8s01_bed.wav" : undefined}>
    <Body />
  </EpisodeFrame>
);
