import React from "react";
import { AbsoluteFill, interpolate, random, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { Sfx } from "../../../components/EpisodeShell";
import { BRAND } from "../../../brand";
import { DISPLAY } from "../../../theme";
import { Backdrop, Band, Blocks, CL, CRT, Chunky, DISCLAIMER, Glitch, K, Logo, OUT, PixelText, SplitDefs, ease, glitchFrom, splitFilter } from "./kit";

// Kubernetes series, neon glitch-retro style test (13 s, 9:16).
// The look: near-black screen, Kubernetes blue + cyan + ice white, red only for failures.
// Chunky extruded title type, a bitmap pixel font for terminal text, RGB split, slice glitches,
// datamosh blocks, scanlines and a perspective grid. No pink or magenta.
//
// Facts, checked against the docs source (github.com/kubernetes/website, main):
// - content/en/docs/concepts/workloads/pods/pod-lifecycle.md: "the kubelet restarts them with an exponential
//   backoff delay (10s, 20s, 40s, …), that is capped at 300 seconds (5 minutes)"; "CrashLoopBackOff may appear
//   in the Status field of some kubectl commands". (Alpha feature gates can lower these defaults.)
// - content/en/docs/concepts/workloads/controllers/deployment.md: ReplicaSet names are [DEPLOYMENT-NAME]-[HASH],
//   the basis for the Pod names (e.g. nginx-deployment-75675f5897-7ci7o).
// Terminal output is shortened and reflowed to fit the portrait frame; timings are sped up.

const T = { boom: 4, logo: 4, title: 10, band: 22, tease: 40, out: 90, pod: 96, type: 100, row: 120, spawn: 112, crash1: 150, back1: 158, up1: 178, crash2: 198, back2: 204, up2: 222, crash3: 240, back3: 246, line: 262, end: 300 };
export const K8S_RETRO_FRAMES = 390;

// ---------------- glitch timing ----------------

const BURSTS: [number, number, number][] = [
  [0, 10, 1], [10, 8, 0.7], [52, 4, 0.35], [76, 4, 0.4], [88, 10, 1],
  [T.crash1, 10, 1], [T.crash2, 10, 1], [T.crash3, 14, 1], [T.back3, 6, 0.8], [T.end - 4, 10, 1], [T.end + 4, 6, 0.6], [334, 4, 0.3], [362, 4, 0.3],
];
const glitchAt = glitchFrom(BURSTS);

// ---------------- scene 1: title ----------------

const TitleScene: React.FC = () => {
  const f = useCurrentFrame();
  const typed = Math.max(0, Math.floor((f - T.tease) * 1.1));
  return (
    <AbsoluteFill>
      <Backdrop horizon={1460} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 330 }}>
        <Logo at={T.logo} size={260} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 650 }}>
        <Chunky text="KUBERNETES" size={196} at={T.title} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 900 }}>
        <Band text="EXPLAINED" at={T.band} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1110, display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <PixelText segs={[["Why pods keep", K.ice]]} px={6} glow={K.cyan} chars={typed} />
        <PixelText segs={[["crashing", K.ice]]} px={6} glow={K.cyan} chars={Math.max(0, typed - 13)} />
      </div>
    </AbsoluteFill>
  );
};

// ---------------- scene 2: the pod ----------------

const NAME = "api-5d8f7c6b9d-x2k9q";
type Status = { s: string; r: number; red: boolean };
const statusAt = (f: number): Status => {
  if (f < T.crash1) return { s: "Running", r: 0, red: false };
  if (f < T.back1) return { s: "Error", r: 0, red: true };
  if (f < T.up1 + 8) return { s: "CrashLoopBackOff", r: 0, red: true };
  if (f < T.crash2) return { s: "Running", r: 1, red: false };
  if (f < T.back2) return { s: "Error", r: 1, red: true };
  if (f < T.up2 + 8) return { s: "CrashLoopBackOff", r: 1, red: true };
  if (f < T.crash3) return { s: "Running", r: 2, red: false };
  if (f < T.back3) return { s: "Error", r: 2, red: true };
  return { s: "CrashLoopBackOff", r: 2, red: true };
};
// 0 = whole pod, 1 = blown apart
const SCATTER: [number, number][] = [
  [T.spawn, 1], [T.spawn + 14, 0], [T.crash1, 0], [T.crash1 + 8, 1], [T.up1, 1], [T.up1 + 10, 0],
  [T.crash2, 0], [T.crash2 + 8, 1], [T.up2, 1], [T.up2 + 10, 0], [T.crash3, 0], [T.crash3 + 10, 1],
];
const scatterAt = (f: number) => interpolate(f, SCATTER.map((k) => k[0]), SCATTER.map((k) => k[1]), { ...CL, easing: OUT });

// an isometric cube: the pod
const CUBE = { cx: 540, cy: 900, s: 230 };
const iso = (x: number, y: number, z: number) => [CUBE.cx + (x - z) * CUBE.s * 0.866, CUBE.cy + (x + z) * CUBE.s * 0.5 - y * CUBE.s];
const P = (pts: number[][]) => pts.map((p) => p.join(",")).join(" ");
const FACES = {
  top: [iso(-0.5, 0.5, -0.5), iso(0.5, 0.5, -0.5), iso(0.5, 0.5, 0.5), iso(-0.5, 0.5, 0.5)],
  left: [iso(-0.5, 0.5, 0.5), iso(0.5, 0.5, 0.5), iso(0.5, -0.5, 0.5), iso(-0.5, -0.5, 0.5)],
  right: [iso(0.5, 0.5, -0.5), iso(0.5, 0.5, 0.5), iso(0.5, -0.5, 0.5), iso(0.5, -0.5, -0.5)],
};
const insidePoly = (x: number, y: number, poly: number[][]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const FACE_COL = { top: "#7FB0FF", left: K.blue, right: "#1D4CB4" };
const PIX = (() => {
  const out: { x: number; y: number; col: string; dx: number; dy: number; rot: number }[] = [];
  const step = 22;
  for (let y = CUBE.cy - CUBE.s * 1.05; y < CUBE.cy + CUBE.s * 1.05; y += step)
    for (let x = CUBE.cx - CUBE.s; x < CUBE.cx + CUBE.s; x += step) {
      const face = (Object.keys(FACES) as (keyof typeof FACES)[]).find((k) => insidePoly(x + step / 2, y + step / 2, FACES[k]));
      if (!face) continue;
      const i = out.length;
      const a = Math.atan2(y - CUBE.cy, x - CUBE.cx) + (random(`pa${i}`) - 0.5) * 0.9;
      const d = 160 + random(`pd${i}`) * 420;
      out.push({ x, y, col: FACE_COL[face], dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.8, rot: (random(`pr${i}`) - 0.5) * 3 });
    }
  return out;
})();

const Pod: React.FC = () => {
  const f = useCurrentFrame() + T.pod; // global frame (the pod lives inside the pod scene's Sequence)
  const sc = scatterAt(f);
  const st = statusAt(f);
  const hit = Math.max(...[T.crash1, T.crash2, T.crash3].map((a) => (f >= a && f < a + 8 ? 1 - (f - a) / 8 : 0)));
  const edge = st.red && sc < 0.05 ? K.red : hit > 0 ? K.red : K.cyan;
  const bob = Math.sin(f * 0.12) * 8;
  if (sc < 0.02)
    return (
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, transform: `translateY(${bob}px)` }}>
        <g style={{ filter: `drop-shadow(0 0 22px ${edge})` }} stroke={edge} strokeWidth={7} strokeLinejoin="round">
          <polygon points={P(FACES.left)} fill={FACE_COL.left} />
          <polygon points={P(FACES.right)} fill={FACE_COL.right} />
          <polygon points={P(FACES.top)} fill={FACE_COL.top} />
        </g>
      </svg>
    );
  const drift = f * 0.4;
  return (
    <AbsoluteFill style={{ transform: `translateY(${bob}px)` }}>
      {PIX.map((p, i) => {
        const k = sc;
        const x = p.x + p.dx * k + Math.sin(drift * 0.05 + i) * 6 * k;
        const y = p.y + p.dy * k + Math.cos(drift * 0.04 + i) * 6 * k;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: 20, height: 20, background: hit > 0.3 && i % 3 === 0 ? K.red : p.col, opacity: 1 - 0.45 * k, transform: `rotate(${p.rot * k}rad)`, boxShadow: `0 0 ${10 * k}px ${K.cyan}` }} />;
      })}
    </AbsoluteFill>
  );
};

const BACKOFF: { s: number; at: number; end: number }[] = [
  { s: 10, at: T.back1, end: T.up1 },
  { s: 20, at: T.back2, end: T.up2 },
  { s: 40, at: T.back3, end: T.back3 + 60 },
];

const PodScene: React.FC = () => {
  const f = useCurrentFrame() + T.pod; // global frame
  const st = statusAt(f);
  const cmd = Math.max(0, Math.floor((f - T.type) * 1.2));
  const rows = f >= T.row;
  const slam = ease(f, T.back3, T.back3 + 8);
  const words1 = "Kubernetes waits twice as long".split(" ");
  const words2 = "before each restart.".split(" ");
  return (
    <AbsoluteFill>
      <Backdrop />
      {/* terminal */}
      <div style={{ position: "absolute", left: 70, top: 250, display: "flex", flexDirection: "column", gap: 22 }}>
        <PixelText segs={[["$ ", K.dim], ["kubectl get pods", K.ice]]} px={4} glow={K.cyan} chars={cmd} />
        {rows && (
          <>
            <PixelText segs={[[NAME, K.ice]]} px={4} glow={K.cyan} />
            <PixelText segs={[["STATUS            RESTARTS", K.dim]]} px={4} />
            <PixelText segs={[[st.s.padEnd(18, " "), st.red ? K.red : K.cyan], [String(st.r), K.ice]]} px={4} glow={st.red ? K.red : K.cyan} />
          </>
        )}
      </div>
      {f >= T.spawn && <Pod />}
      {/* back-off: each wait doubles */}
      <div style={{ position: "absolute", left: 70, top: 1190, display: "flex", flexDirection: "column", gap: 18 }}>
        {BACKOFF.map((b) => {
          if (f < b.at) return null;
          const full = (b.s / 40) * 640;
          const fill = interpolate(f, [b.at, b.end], [0, 1], CL);
          return (
            <div key={b.s} style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <PixelText segs={[[`${b.s}s`.padStart(3, " "), K.ice]]} px={4} glow={K.cyan} />
              <div style={{ position: "relative", width: full * ease(f, b.at, b.at + 6), height: 34, border: `3px solid ${K.cyan}`, boxShadow: `0 0 14px ${K.cyan}` }}>
                <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${fill * 100}%`, background: `repeating-linear-gradient(90deg, ${K.cyan} 0 16px, transparent 16px 22px)`, opacity: 0.85 }} />
              </div>
            </div>
          );
        })}
      </div>
      {/* the slam */}
      {f >= T.back3 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 830, display: "flex", justifyContent: "center", transform: `scale(${1.6 - 0.6 * slam})`, opacity: slam }}>
          <div style={{ background: "rgba(3,5,11,0.82)", padding: "18px 26px", border: `4px solid ${K.red}`, boxShadow: `0 0 30px rgba(255,59,59,0.6)` }}>
            <PixelText segs={[["CrashLoopBackOff", K.red]]} px={7} glow={K.red} />
          </div>
        </div>
      )}
      {/* the line */}
      <div style={{ position: "absolute", left: 70, right: 70, top: 1470, fontFamily: DISPLAY, fontWeight: 600, fontSize: 56, lineHeight: 1.22, color: K.ice, textShadow: `-2px 0 rgba(70,227,255,0.7), 2px 0 rgba(255,59,59,0.45)` }}>
        {[words1, words2].map((ws, li) => (
          <div key={li}>
            {ws.map((w, i) => {
              const k = li * words1.length + i;
              const t = ease(f, T.line + k * 2, T.line + k * 2 + 8);
              return (
                <span key={i} style={{ display: "inline-block", marginRight: 14, opacity: t, transform: `translateY(${(1 - t) * 18}px)`, filter: t < 0.98 ? `blur(${(1 - t) * 10}px)` : undefined }}>
                  {w}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------------- scene 3: end card ----------------

const EndScene: React.FC = () => {
  const f = useCurrentFrame();
  const pop = ease(f, 24, 34);
  return (
    <AbsoluteFill>
      <Backdrop horizon={1420} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 380 }}>
        <Logo at={2} size={230} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 680 }}>
        <Chunky text="KUBERNETES" size={196} at={6} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 930 }}>
        <Band text="EXPLAINED" at={14} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1110, display: "flex", justifyContent: "center", transform: `scale(${0.8 + 0.2 * pop})`, opacity: pop }}>
        <div style={{ padding: "22px 30px", border: `4px solid ${K.cyan}`, boxShadow: `0 0 26px rgba(70,227,255,0.55), inset 0 0 18px rgba(70,227,255,0.25)` }}>
          <PixelText segs={[[`Follow @${BRAND.socialHandle}`, K.ice]]} px={4} glow={K.cyan} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 120, right: 120, top: 1300, textAlign: "center", fontFamily: DISPLAY, fontSize: 24, lineHeight: 1.45, color: K.ice, opacity: 0.6 * ease(f, 30, 40) }}>{DISCLAIMER}</div>
    </AbsoluteFill>
  );
};

// ---------------- finishing ----------------

const Audio_: React.FC = () => (
  <>
    <Audio name="Score" src={staticFile("audio/k8s_retro_test.wav")} volume={0.9} />
    <Sfx at={0} src="glitch" volume={0.45} dur={20} />
    <Sfx at={T.out - 2} src="glitch" volume={0.4} dur={20} />
    {Array.from({ length: 6 }, (_, i) => (
      <Sfx key={`k${i}`} at={T.type + 1 + i * 3} src="click" volume={0.28} dur={8} />
    ))}
    {[T.crash1, T.crash2, T.crash3].map((a) => (
      <Sfx key={`c${a}`} at={a} src="glitch" volume={0.5} dur={20} />
    ))}
    {[T.back1, T.back2, T.back3].map((a) => (
      <Sfx key={`d${a}`} at={a} src="denied" volume={0.32} dur={20} />
    ))}
    {[T.up1, T.up2].map((a) => (
      <Sfx key={`u${a}`} at={a} src="tick" volume={0.35} dur={10} />
    ))}
    <Sfx at={T.end - 3} src="glitch" volume={0.45} dur={20} />
    <Sfx at={T.end + 26} src="ding" volume={0.25} dur={40} />
  </>
);

export const K8sRetroTest: React.FC = () => {
  const f = useCurrentFrame();
  const g = glitchAt(f);
  return (
    <AbsoluteFill style={{ background: K.bg }}>
      <SplitDefs />
      <AbsoluteFill style={{ filter: splitFilter(g) }}>
        <Glitch amt={g} seed="main">
          <Sequence from={0} durationInFrames={T.pod} layout="none">
            <TitleScene />
          </Sequence>
          <Sequence from={T.pod} durationInFrames={T.end - T.pod} layout="none">
            <PodScene />
          </Sequence>
          <Sequence from={T.end} durationInFrames={K8S_RETRO_FRAMES - T.end} layout="none">
            <EndScene />
          </Sequence>
        </Glitch>
        <Blocks amt={g} />
      </AbsoluteFill>
      <CRT amt={g} />
      <Audio_ />
    </AbsoluteFill>
  );
};
