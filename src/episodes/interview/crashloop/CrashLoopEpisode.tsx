// Interview Questions #01: "A pod is stuck in CrashLoopBackOff. What do you do?"
// Built from the reusable template in src/episodes/interview/ (room, question card, terminal, wrong-answer strike,
// takeaway, face-cam slots, captions). Only the pod loop, the causes board and the delete-and-respawn beat are
// specific to this episode. Script, sources and post caption: docs/interview/01-crashloopbackoff.md.
// Captions run on ESTIMATED timings (scripts/interview/crashloop_est_timing.py) until the voice-over is recorded.
import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { Burst, LightLeak } from "../../whatsapp/fx";
import { FaceCamSlot, LogoChip, QuestionCard, Takeaway, TestingCard, WrongAnswer } from "../Cards";
import { Captions } from "../Captions";
import { InterviewRoom } from "../InterviewRoom";
import { Atmosphere, Finish, Key, Shot, glass } from "../Stage";
import { Terminal, TLine, cmdBlock } from "../Terminal";
import { BACK, DISPLAY, IQ, MONO, r01 } from "../theme";
import { VO_CHUNKS, VO_END, VO_START, VO_WORDS } from "./vo";

export const CL_INTRO = 90; // face-cam intro slot (3 s)
export const CL_OUTRO = 90; // face-cam outro slot (3 s)
export const CL_BODY = VO_END + 16;
export const CRASHLOOP_FRAMES = CL_INTRO + CL_BODY + CL_OUTRO;

type Sec = Exclude<keyof typeof VO_START, "end">;
const S = VO_START;
const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9'-]/g, "");
const at = (sec: Sec, word: string, n = 0) => {
  const hits = VO_WORDS[sec].filter(([w]) => clean(w) === clean(word));
  if (!hits[n]) throw new Error(`cue not found: ${sec}/${word}`);
  return hits[n][1];
};

const POD = "api-7d9f8c6b5-x2kqp";
const POD2 = "api-7d9f8c6b5-m8wzt";

// ---------------- the pod ----------------

type PodState = "run" | "crash" | "wait" | "gone";
const Pod: React.FC<{ x: number; y: number; size?: number; state: PodState; name: string; status: string; restarts?: number; flash?: number; o?: number }> = ({ x, y, size = 300, state, name, status, restarts, flash = 0, o = 1 }) => {
  const f = useCurrentFrame();
  const col = state === "run" ? IQ.green : state === "crash" ? IQ.red : IQ.steel;
  const glow = state === "run" ? 0.6 + 0.4 * Math.sin(f / 8) : state === "crash" ? 1 : 0.25;
  const fill = state === "wait" ? 0.25 : 1;
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, opacity: o }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: size * 0.24, background: "linear-gradient(150deg, #1D2838, #0B1018)", border: `3px solid ${col}`, boxShadow: `0 0 ${50 * glow}px ${col}88, inset 0 0 ${40 * flash}px ${IQ.red}` }} />
      {/* the container inside: an isometric box */}
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: "absolute", inset: 0, opacity: fill }}>
        <polygon points="50,24 74,37 50,50 26,37" fill={col} opacity={0.95} />
        <polygon points="26,37 50,50 50,77 26,64" fill={col} opacity={0.6} />
        <polygon points="74,37 50,50 50,77 74,64" fill={col} opacity={0.38} />
      </svg>
      {flash > 0 ? <div style={{ position: "absolute", inset: -40, borderRadius: size * 0.3, background: `radial-gradient(closest-side, ${IQ.red}aa, transparent)`, opacity: flash, mixBlendMode: "screen" }} /> : null}
      <div style={{ position: "absolute", left: -200, right: -200, top: size + 22, textAlign: "center", font: `600 26px ${MONO}`, color: IQ.dim }}>{name}</div>
      <div style={{ position: "absolute", left: -260, right: -260, top: size + 66, textAlign: "center" }}>
        <span style={{ display: "inline-block", padding: "8px 22px", borderRadius: 30, font: `700 30px ${MONO}`, color: state === "run" ? IQ.green : state === "crash" ? IQ.red : IQ.ink, background: "rgba(8,12,18,.85)", border: `2px solid ${col}88` }}>{status}</span>
        {restarts !== undefined ? <span style={{ marginLeft: 16, font: `600 26px ${MONO}`, color: IQ.dim }}>RESTARTS {restarts}</span> : null}
      </div>
    </div>
  );
};

// ---------------- 1+2. interview room: the question, then what they're testing ----------------

const RoomShot: React.FC = () => {
  const f = useCurrentFrame();
  const qAt = at("hook", "asks") + 26; // once the camera has pulled back from the clock
  const keys: Key[] = [
    [0, 790, 470, 2.7, -3],
    [24, 760, 520, 2.2, -1],
    [62, 540, 880, 1.04, 0],
    [S.testing, 540, 940, 1.16, 0.6],
    [S.status, 540, 1000, 1.32, 1],
  ];
  const dim = r01(f, S.testing - 10, S.testing + 10);
  return (
    <>
      <Shot from={0} to={S.status} keys={keys} whipIn={false}>
        <div style={{ position: "absolute", inset: 0, filter: dim > 0 ? `blur(${dim * 10}px) brightness(${1 - dim * 0.45})` : undefined }}>
          <InterviewRoom par={r01(f, 20, S.status, Easing.inOut(Easing.quad))} sheetGlow={r01(f, qAt - 10, qAt + 10) * (1 - dim)} clock={{ startSec: 12, minute: 41, hour: 10 }} />
        </div>
      </Shot>
      {/* screen-space cards over the room */}
      <AbsoluteFill style={{ opacity: 1 - r01(f, S.status - 6, S.status + 6) }}>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,6,10,.75) 0%, rgba(4,6,10,0) 45%)", opacity: r01(f, qAt - 10, qAt + 6) }} />
        <QuestionCard number="#01" text="A pod is stuck in CrashLoopBackOff. What do you do?" at={qAt} step={5} hot={["CrashLoopBackOff."]} y={760} out={S.testing - 8} />
        <TestingCard at={S.testing} not="Memorised commands" yes="Systematic debugging" y={520} />
      </AbsoluteFill>
    </>
  );
};

// ---------------- 3. the status: a restart loop with a stretching back-off ----------------

const BACKOFF = [10, 20, 40, 80, 160, 300]; // seconds (docs: 10s, 20s, 40s, ..., capped at 300 s)
const LABEL = ["10s", "20s", "40s", "80s", "160s", "5 min"];
const WAITF = [10, 14, 20, 27, 36, 48]; // on-screen frames for each wait (compressed, but visibly stretching)
const RUNF = 9;

const loopTimeline = (t0: number) => {
  const cycles: { run: number; crash: number; wait: number; end: number }[] = [];
  let t = t0;
  for (let i = 0; i < BACKOFF.length; i++) {
    const run = t;
    const crash = t + RUNF;
    const wait = crash + 6;
    const end = wait + WAITF[i];
    cycles.push({ run, crash, wait, end });
    t = end;
  }
  return cycles;
};

const StatusShot: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.status, to = S.describe;
  const cycles = loopTimeline(at("status", "keeps") - 4);
  let ci = cycles.findIndex((c) => f < c.end);
  if (ci < 0) ci = cycles.length - 1;
  const c = cycles[ci];
  const started = f >= cycles[0].run;
  const state: PodState = !started ? "run" : f < c.crash ? "run" : f < c.wait ? "crash" : f >= cycles[cycles.length - 1].end ? "wait" : "wait";
  const restarts = started ? ci + (f >= c.crash ? 1 : 0) : 0;
  const flash = started ? Math.max(0, 1 - (f - c.crash) / 10) * (f >= c.crash ? 1 : 0) : 0;
  const status = !started || state === "run" ? "Running" : state === "crash" ? "Error" : "CrashLoopBackOff";
  const waitT = state === "wait" ? Math.min(1, (f - c.wait) / WAITF[ci]) : 0;
  const shake = (g: number) => {
    const k = cycles.find((q) => g >= q.crash && g < q.crash + 8);
    return k ? 0.7 * (1 - (g - k.crash) / 8) : 0;
  };
  const keys: Key[] = [[from, 540, 860, 1.12, -1], [from + 60, 540, 840, 1.0, 0], [at("status", "from"), 540, 880, 0.97, 0.4], [to, 540, 900, 1.04, 0]];
  const PX = 540, PY = 820, RR = 240;
  // timeline bar: segment widths proportional to the real back-off delays
  const total = BACKOFF.reduce((a, b) => a + b, 0);
  const barX = 90, barW = 900, barY = 1300;
  let acc = 0;
  const capAt = at("status", "5");
  return (
    <Shot from={from} to={to} keys={keys} shake={shake}>
      <Atmosphere tint={state === "crash" ? IQ.red : IQ.cyan} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 270, textAlign: "center", opacity: r01(f, from, from + 12) }}>
        <LogoChip src="brand/kubernetes-icon-color.svg" ratio={223.35 / 230.1} label="Kubernetes" size={58} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 380, textAlign: "center", font: `700 30px ${MONO}`, letterSpacing: ".22em", color: IQ.dim, opacity: r01(f, from + 6, from + 18) }}>
        KUBELET RESTARTS THE CONTAINER
      </div>
      {/* back-off ring */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <circle cx={PX} cy={PY} r={RR} fill="none" stroke={IQ.faint} strokeWidth={10} />
        <circle cx={PX} cy={PY} r={RR} fill="none" stroke={IQ.cyan} strokeWidth={10} strokeLinecap="round" strokeDasharray={2 * Math.PI * RR} strokeDashoffset={2 * Math.PI * RR * (1 - waitT)} transform={`rotate(-90 ${PX} ${PY})`} style={{ filter: `drop-shadow(0 0 12px ${IQ.cyan})` }} />
        {Array.from({ length: 60 }, (_, i) => {
          const a = (i / 60) * Math.PI * 2;
          return <line key={i} x1={PX + Math.sin(a) * (RR + 22)} y1={PY - Math.cos(a) * (RR + 22)} x2={PX + Math.sin(a) * (RR + (i % 5 ? 30 : 40))} y2={PY - Math.cos(a) * (RR + (i % 5 ? 30 : 40))} stroke={IQ.faint} strokeWidth={i % 5 ? 2 : 4} />;
        })}
      </svg>
      <Pod x={PX} y={PY - 40} size={250} state={state} name={POD} status={status} restarts={restarts} flash={flash} />
      {started && state === "wait" ? (
        <div style={{ position: "absolute", left: PX + RR - 40, top: PY - RR - 70, padding: "10px 20px", borderRadius: 14, background: "rgba(8,12,18,.9)", border: `2px solid ${IQ.cyan}`, font: `700 34px ${MONO}`, color: IQ.cyan, transform: `scale(${r01(f, c.wait, c.wait + 6, BACK)})` }}>
          BACK-OFF {LABEL[ci]}
        </div>
      ) : null}
      {cycles.map((q, i) => (
        <Burst key={i} p={[PX, PY - 40]} t={(f - q.crash) / 20} n={26} colors={[IQ.red, IQ.steel, "#FFFFFF"]} spread={300} seed={i * 13} />
      ))}
      {/* the stretching delays, to scale */}
      <div style={{ position: "absolute", left: barX, top: barY - 64, font: `700 26px ${MONO}`, letterSpacing: ".2em", color: IQ.dim, opacity: r01(f, cycles[0].wait, cycles[0].wait + 10) }}>DELAY BEFORE EACH RESTART · TO SCALE</div>
      {BACKOFF.map((b, i) => {
        const w = (b / total) * barW;
        const x = barX + acc;
        acc += w;
        const show = r01(f, cycles[i].wait, cycles[i].end);
        if (show <= 0) return null;
        return (
          <div key={i} style={{ position: "absolute", left: x + 3, top: barY, width: Math.max(3, (w - 6) * show), height: 46, borderRadius: 10, background: i === 5 ? IQ.cyanDeep : `${IQ.cyan}${["ff", "e6", "cc", "b3", "99", "80"][i]}`, boxShadow: show > 0 ? `0 0 16px ${IQ.cyan}55` : undefined }}>
            {w > 60 && show > 0.6 ? <div style={{ position: "absolute", left: 12, top: 8, font: `700 24px ${MONO}`, color: IQ.bg }}>{LABEL[i]}</div> : null}
          </div>
        );
      })}
      <div style={{ position: "absolute", left: barX, right: 1080 - barX - barW, top: barY + 70, display: "flex", justifyContent: "space-between", font: `600 26px ${MONO}`, color: IQ.steel, opacity: r01(f, cycles[2].wait, cycles[2].wait + 10) }}>
        <span>10s → 20s → 40s …</span>
        <span style={{ color: f >= capAt ? IQ.cyan : IQ.steel }}>capped at 5 min</span>
      </div>
    </Shot>
  );
};

// ---------------- 4+5. the terminal: describe, then logs --previous ----------------

const termLines = (): TLine[] => {
  const d0 = S.describe + 4;
  const H137 = at("describe", "137"), HOOM = at("describe", "OOMKilled"), HMEM = at("describe", "memory");
  const describe = cmdBlock(`kubectl describe pod ${POD}`, d0, [
    { text: `Name:         ${POD}` },
    { text: "Status:       Running" },
    { text: "Containers:" },
    { text: "  api:" },
    { text: "    State:          Waiting", hl: [] },
    { text: "      Reason:       CrashLoopBackOff", hl: [{ text: "CrashLoopBackOff", at: d0 + 52, color: IQ.cyanDeep }] },
    { text: "    Last State:     Terminated" },
    { text: "      Reason:       OOMKilled", hl: [{ text: "OOMKilled", at: HOOM }] },
    { text: "      Exit Code:    137", hl: [{ text: "137", at: H137 }] },
    { text: "    Restart Count:  6" },
    { text: "    Limits:" },
    { text: "      memory:  256Mi", hl: [{ text: "256Mi", at: HMEM }] },
    { text: "Events:" },
    { text: "  Warning  BackOff  Back-off restarting failed container", kind: "dim" },
  ]);
  const l0 = at("logs", "kubectl");
  const HLAST = at("logs", "last");
  const logs = cmdBlock(`kubectl logs ${POD} --previous`, l0, [
    { text: "10:41:52 INFO  starting api v2.3.1" },
    { text: "10:41:52 INFO  loading product cache" },
    { text: "10:41:54 INFO  cache 128Mi loaded" },
    { text: "10:41:56 INFO  cache 192Mi loaded" },
    { text: "10:41:58 INFO  cache 248Mi loaded", hl: [{ text: "cache 248Mi loaded", at: HLAST }] },
    { text: "# the log stops here: the container was killed", kind: "dim" },
  ], 4);
  return [...describe, { kind: "dim", text: " ", at: l0 - 2 }, ...logs];
};

const TerminalShot: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.describe, to = S.causes;
  const lines = React.useMemo(termLines, []);
  const H137 = at("describe", "137"), l0 = at("logs", "kubectl"), HLAST = at("logs", "last");
  // the terminal's rows sit from y=438; follow the clues with the camera
  const keys: Key[] = [
    [from, 540, 860, 1.0, -0.6],
    [H137 - 30, 540, 860, 1.0, 0],
    [H137 - 6, 480, 880, 1.12, 0],
    [at("describe", "limit.") + 4, 480, 980, 1.1, 0],
    [l0 - 4, 540, 860, 1.0, 0],
    [HLAST - 10, 540, 860, 1.0, 0],
    [HLAST + 6, 500, 1040, 1.12, 0.4],
    [to, 500, 1060, 1.15, 0.6],
  ];
  const shake = (g: number) => (g >= at("describe", "OOMKilled") && g < at("describe", "OOMKilled") + 8 ? 0.4 : 0);
  return (
    <Shot from={from} to={to} keys={keys} shake={shake}>
      <Atmosphere />
      <Terminal x={40} y={330} w={1000} h={1060} title="zsh — prod-cluster" lines={lines} fontSize={25} o={r01(f, from - 4, from + 8)} />
      {/* clue callout */}
      <div style={{ position: "absolute", left: 640, top: 760, padding: "14px 22px", borderRadius: 16, background: IQ.red, font: `700 30px ${DISPLAY}`, color: "#fff", boxShadow: `0 20px 50px ${IQ.red}66`, opacity: r01(f, at("describe", "OOMKilled") + 4, at("describe", "OOMKilled") + 12) * (1 - r01(f, l0 - 8, l0)), transform: `scale(${r01(f, at("describe", "OOMKilled") + 4, at("describe", "OOMKilled") + 14, BACK)})` }}>
        Hit its memory limit
      </div>
    </Shot>
  );
};

// ---------------- 6. the usual causes ----------------

const CAUSES: { title: string; clue: string; word: [Sec, string]; icon: "app" | "key" | "probe" | "mem"; found?: boolean }[] = [
  { title: "App crashes on start", clue: "the error is in logs --previous", word: ["causes", "dies"], icon: "app" },
  { title: "Missing config, Secret or env var", clue: "the logs name what's missing", word: ["causes", "Secret"], icon: "key" },
  { title: "Failing liveness probe", clue: "Events: failed liveness probe, will be restarted", word: ["causes", "liveness"], icon: "probe" },
  { title: "Hit the memory limit", clue: "Reason: OOMKilled · Exit Code: 137", word: ["causes", "You"], icon: "mem", found: true },
];

const CauseIcon: React.FC<{ kind: string; c: string; t: number }> = ({ kind, c, t }) => (
  <svg width={84} height={84} viewBox="0 0 24 24" style={{ overflow: "visible" }}>
    <g fill="none" stroke={c} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t}>
      {kind === "app" ? <path pathLength={1} d="M4 5h16v14H4z M4 9h16 M9 13l2 2 4-4" /> : null}
      {kind === "key" ? <path pathLength={1} d="M14 10a4 4 0 1 0-1.2 2.8L20 20 M17 17l2-2" /> : null}
      {kind === "probe" ? <path pathLength={1} d="M3 12h4l2-6 4 12 2-6h6" /> : null}
      {kind === "mem" ? <path pathLength={1} d="M5 7h14v10H5z M8 7V4 M12 7V4 M16 7V4 M8 20v-3 M12 20v-3 M16 20v-3" /> : null}
    </g>
  </svg>
);

const CausesShot: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.causes, to = S.wrong;
  const keys: Key[] = [[from, 540, 880, 1.1, 1], [from + 40, 540, 860, 1.0, 0], [to, 540, 900, 1.05, -0.6]];
  return (
    <Shot from={from} to={to} keys={keys}>
      <Atmosphere tint={IQ.violet} />
      <div style={{ position: "absolute", left: 80, top: 260, font: `700 30px ${MONO}`, letterSpacing: ".22em", color: IQ.cyan, opacity: r01(f, from, from + 10) }}>THE USUAL CAUSES</div>
      <div style={{ position: "absolute", left: 80, top: 306, width: 920, height: 2, background: `linear-gradient(90deg, ${IQ.cyan}, transparent)`, transform: `scaleX(${r01(f, from + 4, from + 24)})`, transformOrigin: "0 50%" }} />
      {CAUSES.map((cz, i) => {
        const cue = cz.found ? from + 8 : at(cz.word[0], cz.word[1]);
        const a = r01(f, cue - 6, cue + 10, BACK);
        const lit = r01(f, cue, cue + 10);
        const y = 370 + i * 255;
        const col = cz.found ? IQ.red : IQ.cyan;
        const side = i % 2 ? 1 : -1;
        return (
          <div key={i} style={{ position: "absolute", left: 80, width: 920, top: y, height: 220, ...glass(col), borderRadius: 28, opacity: Math.min(1, a * 1.3) * (0.45 + 0.55 * lit), transform: `translateX(${(1 - a) * 300 * side}px) rotate(${(1 - a) * 3 * side}deg)`, display: "flex", alignItems: "center", gap: 30, padding: "0 36px" }}>
            <div style={{ width: 120, height: 120, borderRadius: 30, background: `${col}1f`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 ${30 * lit}px ${col}55` }}>
              <CauseIcon kind={cz.icon} c={col} t={lit} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ font: `700 46px/1.1 ${DISPLAY}`, color: IQ.ink, letterSpacing: -0.8 }}>{cz.title}</div>
              <div style={{ marginTop: 12, font: `600 24px/1.3 ${MONO}`, color: cz.found ? IQ.red : IQ.steel }}>{cz.clue}</div>
            </div>
            {cz.found ? <div style={{ position: "absolute", right: 26, top: 20, padding: "6px 14px", borderRadius: 10, background: IQ.red, font: `700 18px ${MONO}`, letterSpacing: ".14em", color: "#fff" }}>THIS EXAMPLE</div> : null}
          </div>
        );
      })}
    </Shot>
  );
};

// ---------------- 7. the wrong answer: delete it, and the same spec brings it back ----------------

const WrongShot: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.wrong, to = S.takeaway;
  const del = from + 4;
  const gone = at("wrong", "help.") + 2;
  const spawn = at("wrong", "new") - 2;
  const crash2 = at("wrong", "same") + 2;
  const keys: Key[] = [[from, 540, 900, 1.08, -1], [from + 30, 540, 880, 1.0, 0], [crash2, 540, 920, 1.04, 0], [to, 540, 960, 1.14, 0.8]];
  const shake = (g: number) => (g >= crash2 && g < crash2 + 8 ? 0.7 : 0);
  const oldO = 1 - r01(f, gone - 6, gone + 6);
  const newA = r01(f, spawn, spawn + 14, BACK);
  const crashed = f >= crash2;
  const lines = cmdBlock(`kubectl delete pod ${POD}`, del, [{ text: `pod "${POD}" deleted` }]);
  return (
    <Shot from={from} to={to} keys={keys} shake={shake}>
      <Atmosphere tint={crashed ? IQ.red : IQ.cyan} />
      <WrongAnswer at={from} strikeAt={at("wrong", "won't")} text="Just delete the pod and hope" y={250} />
      <Terminal x={80} y={640} w={920} h={230} title="zsh — prod-cluster" lines={lines} fontSize={25} />
      {/* ReplicaSet with its pod template */}
      <div style={{ position: "absolute", left: 360, top: 940, width: 360, padding: "18px 0", textAlign: "center", ...glass(IQ.steel), borderRadius: 22, opacity: r01(f, from + 20, from + 32) }}>
        <div style={{ font: `700 26px ${MONO}`, color: IQ.ink }}>ReplicaSet</div>
        <div style={{ marginTop: 6, font: `600 22px ${MONO}`, color: IQ.dim }}>same pod template</div>
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path d="M 540 1040 L 540 1110" stroke={IQ.steel} strokeWidth={4} strokeDasharray="10 8" strokeDashoffset={-f} opacity={r01(f, spawn - 8, spawn)} />
      </svg>
      <Pod x={540} y={1230} size={170} state="crash" name={POD} status="CrashLoopBackOff" o={oldO} />
      <Burst p={[540, 1230]} t={(f - gone + 4) / 20} n={30} colors={[IQ.steel, IQ.red, "#FFFFFF"]} spread={280} seed={41} />
      {newA > 0 ? (
        <div style={{ transform: `scale(${newA})`, transformOrigin: "540px 1230px", position: "absolute", inset: 0 }}>
          <Pod x={540} y={1230} size={170} state={crashed ? "crash" : "run"} name={POD2} status={crashed ? "CrashLoopBackOff" : "Running"} flash={crashed ? Math.max(0, 1 - (f - crash2) / 10) : 0} />
        </div>
      ) : null}
      <Burst p={[540, 1230]} t={(f - crash2) / 20} n={26} colors={[IQ.red, IQ.steel]} spread={260} seed={77} />
    </Shot>
  );
};

// ---------------- 8. takeaway ----------------

const TakeawayShot: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.takeaway, to = CL_BODY;
  const keys: Key[] = [[from, 540, 900, 1.08, -0.6], [to, 540, 880, 1.0, 0]];
  const chk = r01(f, at("takeaway", "fix") - 4, at("takeaway", "fix") + 14);
  return (
    <Shot from={from} to={to} keys={keys} whipOut={false}>
      <Atmosphere tint={IQ.green} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <circle cx={540} cy={470} r={120} fill="none" stroke={IQ.green} strokeWidth={8} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - r01(f, from, from + 22)} style={{ filter: `drop-shadow(0 0 18px ${IQ.green})` }} transform="rotate(-90 540 470)" />
        <path d="M 488 474 L 528 512 L 600 436" fill="none" stroke={IQ.green} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - chk} style={{ filter: `drop-shadow(0 0 14px ${IQ.green})` }} />
      </svg>
      <Takeaway at={from + 4} text="Read the evidence, then fix one thing." y={680} />
      <div style={{ position: "absolute", left: 80, top: 1180, font: `600 30px ${MONO}`, color: IQ.dim, opacity: r01(f, from + 30, from + 44) }}>@devwithnabil · Interview Questions</div>
    </Shot>
  );
};

// ---------------- assembly ----------------

const CAPTION_KEYS = ["CrashLoopBackOff.", "debug,", "10", "seconds", "5", "minutes.", "kubectl", "describe", "137", "OOMKilled", "limit.", "--previous", "Secret", "liveness", "Deleting", "spec.", "evidence,", "fix"];
const CUTS = [S.testing, S.status, S.describe, S.causes, S.wrong, S.takeaway];

const Body: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: IQ.bg }}>
      <RoomShot />
      <StatusShot />
      <TerminalShot />
      <CausesShot />
      <WrongShot />
      <TakeawayShot />
      {CUTS.map((c, i) => (
        <LightLeak key={i} l={f - c + 4} seed={i * 3 + 1} />
      ))}
      <Captions vo={{ chunks: VO_CHUNKS, words: VO_WORDS }} offset={0} until={CL_BODY - 4} keys={CAPTION_KEYS} top={1490} />
    </AbsoluteFill>
  );
};

const DISCLAIMER = "Kubernetes and the Kubernetes logo are registered trademarks of The Linux Foundation, shown only to identify the project. Not affiliated with or endorsed by The Linux Foundation or the CNCF. Terminal output is an example.";

export const CrashLoopEpisode: React.FC<{ bed?: boolean }> = ({ bed = true }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: IQ.bg }}>
      {bed ? <Audio src={staticFile("audio/iq_crashloop_bed.wav")} /> : null}
      <Sequence durationInFrames={CL_INTRO}>
        <FaceCamSlot kind="INTRO" seconds={3} dur={CL_INTRO} fadeOut={false} note="Placeholder: film your intro, about 3 seconds" />
      </Sequence>
      <Sequence from={CL_INTRO} durationInFrames={CL_BODY}>
        <Body />
      </Sequence>
      <Sequence from={CL_INTRO + CL_BODY} durationInFrames={CL_OUTRO}>
        <FaceCamSlot kind="OUTRO" seconds={3} dur={CL_OUTRO} fadeIn={false} note="Placeholder: film your outro, about 3 seconds" />
        <div style={{ position: "absolute", left: 90, right: 90, bottom: 90, textAlign: "center", font: `500 22px/1.35 ${DISPLAY}`, color: IQ.dim }}>
          <Img src={staticFile("brand/kubernetes-icon-color.svg")} style={{ width: 40, height: 40 * (223.35 / 230.1), verticalAlign: "middle", marginRight: 10 }} />
          {DISCLAIMER}
        </div>
      </Sequence>
      <LightLeak l={f - CL_INTRO + 4} seed={9} />
      <LightLeak l={f - CL_INTRO - CL_BODY + 4} seed={12} />
      <Finish />
    </AbsoluteFill>
  );
};
