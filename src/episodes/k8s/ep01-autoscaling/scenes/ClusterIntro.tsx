import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { CL, EASE_OUT, fadeIn, fadeInOut, pop, rise } from "../../../../components/anim";
import { Server } from "../../../../components/Icons";
import { Sfx } from "../../../../components/EpisodeShell";
import { usePalette, withAlpha } from "../../../../palettes";
import { DISPLAY, MONO } from "../../../../theme";
import { K8S_BLUE, MiniPod } from "../../shared/Cluster";
import { Chapter, Hl, lerp, SHOP, ShopCard, slotC, StoryNode, Sub, Subs, TinyPod } from "./common";

// 2 · THE SETUP  (0–390)   johnlewis.com → Kubernetes on Google Cloud → Nodes → Pods
// 3 · SCALING UP (390–855) traffic jumps → Pods multiply → "several hundred Pods"
export const INTRO_FRAMES = 855;
const S3 = 390;

const FR = { x: 40, y: 640, w: 1000, h: 700 }; // the cluster
const NY = 720;
const NXI = [75, 390, 705];
const POD_CARD = 220;
const NODE_CARD = 290;

// Pods multiply in generations (each Pod "splits" into two), then zoom out to hundreds.
const COUNTS = [3, 6, 12, 24, 48, 300];
const LT = [0, 440, 490, 580, 625, 690];
const LD = [0, 26, 26, 26, 26, 44];
const FIELD = { x: 70, y: 712, w: 940, h: 600 };
const HPA_AT = 545;
const HUNDREDS_AT = 745;

const SUBS: Sub[] = [
  { from: 8, to: 140, text: <>johnlewis.com runs on <Hl>Kubernetes</Hl>, on Google Cloud.</> },
  { from: 150, to: 385, text: <>Each part of the site runs as <Hl>Pods</Hl> (copies of the app) on machines called <Hl>Nodes</Hl>.</> },
  { from: S3 + 8, to: 530, text: <>When traffic jumps, Kubernetes <Hl>adds Pods</Hl> automatically.</> },
  { from: 540, to: 630, text: <>That&apos;s the <Hl>Horizontal Pod Autoscaler</Hl>.</> },
  { from: 640, to: 850, text: <>When John Lewis tested their site under <Hl>heavy traffic</Hl>, some services grew to <Hl>several hundred Pods</Hl>.</> },
];

const grid = (c: number, i: number) => {
  const cols = Math.ceil(Math.sqrt((c * FIELD.w) / FIELD.h));
  const rows = Math.ceil(c / cols);
  const cell = Math.min(FIELD.w / cols, FIELD.h / rows);
  const r = Math.floor(i / cols);
  const inRow = r === rows - 1 ? c - r * cols : cols;
  return {
    x: FIELD.x + (FIELD.w - inRow * cell) / 2 + (i % cols) * cell + cell / 2,
    y: FIELD.y + (FIELD.h - rows * cell) / 2 + r * cell + cell / 2,
    size: Math.min(110, cell * 0.74),
  };
};
const posL = (L: number, i: number) => (L === 0 ? { ...slotC(NXI[i], NY, 0), size: 64 } : grid(COUNTS[L], i));
const birth = (i: number) => COUNTS.findIndex((c) => i < c);
const layoutAt = (f: number) => LT.reduce((L, t, k) => (f >= t ? k : L), 0);

type PodState = { x: number; y: number; size: number; s: number; flash: number };
const podAt = (i: number, f: number): PodState | null => {
  const b = birth(i);
  const L = layoutAt(f);
  if (b > L) return null;
  if (L === 0) {
    const at = 100 + i * 15;
    if (f < at) return null;
    return { ...posL(0, i), s: pop(f, at, 14), flash: interpolate(f, [at, at + 18], [0, 1], CL) };
  }
  const t = interpolate(f, [LT[L], LT[L] + LD[L]], [0, 1], { ...CL, easing: EASE_OUT });
  const to = posL(L, i);
  if (b === L && L === COUNTS.length - 1) {
    const d = Math.hypot(to.x - 540, to.y - (FIELD.y + FIELD.h / 2)) / 560;
    const at = LT[L] + 6 + d * 34;
    if (f < at) return null;
    return { ...to, s: pop(f, at, 10), flash: 0 };
  }
  const from = b === L ? posL(L - 1, i - COUNTS[L - 1]) : posL(L - 1, i);
  return { x: lerp(from.x, to.x, t), y: lerp(from.y, to.y, t), size: lerp(from.size, to.size, t), s: 1, flash: b === L ? t : 0 };
};

const Gauge: React.FC<{ size: number; color: string; angle: number }> = ({ size, color, angle }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <path d="M14 66 A38 38 0 1 1 86 66" fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" />
    <line x1={50} y1={58} x2={50 + Math.sin((angle * Math.PI) / 180) * 30} y2={58 - Math.cos((angle * Math.PI) / 180) * 30} stroke={color} strokeWidth={7} strokeLinecap="round" />
    <circle cx={50} cy={58} r={7} fill={color} />
  </svg>
);

export const ClusterIntro: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const L = layoutAt(f);
  const load = interpolate(f, [0, 400, 520], [0.25, 0.25, 0.95], CL);
  const nodesOut = interpolate(f, [S3 + 4, S3 + 30], [1, 0], CL);
  const podPulse = interpolate(f, [POD_CARD + 2, POD_CARD + 24], [0, 1], CL);
  const nodeGlow = interpolate(f, [NODE_CARD, NODE_CARD + 10, NODE_CARD + 60, NODE_CARD + 80], [0, 1, 1, 0], CL);
  const hpaPulse = Math.max(...LT.slice(3).map((t) => interpolate(f, [t, t + 8, t + 26], [0, 1, 0], CL)));

  const pods = Array.from({ length: COUNTS[COUNTS.length - 1] }, (_, i) => podAt(i, f));
  const visible = pods.filter((x): x is PodState => x !== null && x.s > 0.5);
  const count = L < COUNTS.length - 1 ? String(visible.length) : "100s";

  return (
    <AbsoluteFill>
      <Chapter n={2} label="The setup" to={S3} note="simplified view" />
      <Chapter n={3} label="Scaling up" from={S3} note="simplified view" />

      <ShopCard load={load} />

      {/* "runs on" connector */}
      <div style={{ opacity: fadeInOut(f, 10, S3 + 20, 10) }}>
        <div
          style={{
            position: "absolute",
            left: 538,
            top: SHOP.y + SHOP.h + 4,
            width: 5,
            height: interpolate(f, [12, 36], [0, FR.y - SHOP.y - SHOP.h - 8], { ...CL, easing: EASE_OUT }),
            borderRadius: 3,
            backgroundColor: p.accent,
          }}
        />
        <div style={{ position: "absolute", left: 562, top: SHOP.y + SHOP.h + 22, fontFamily: MONO, fontSize: 24, color: p.accent, opacity: fadeIn(f, 24) }}>runs on</div>
      </div>

      {/* the cluster */}
      <div
        style={{
          position: "absolute",
          left: FR.x,
          top: FR.y,
          width: FR.w,
          height: FR.h,
          borderRadius: 38,
          border: `4px solid ${withAlpha(K8S_BLUE, 0.7)}`,
          backgroundColor: withAlpha(p.panel3, 0.55),
          boxShadow: `0 0 60px ${withAlpha(K8S_BLUE, 0.18)}`,
          opacity: fadeIn(f, 28, 12),
          scale: String(0.96 + 0.04 * pop(f, 28, 16)),
        }}
      />
      <div style={{ position: "absolute", left: FR.x + 26, top: FR.y + 20, display: "flex", alignItems: "center", gap: 12, opacity: fadeIn(f, 36) }}>
        <TinyPod size={32} />
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, color: p.ink }}>
          Kubernetes <span style={{ color: p.muted, fontWeight: 400 }}>· on Google Cloud</span>
        </div>
      </div>

      {/* Pod counter */}
      <div
        style={{
          position: "absolute",
          right: 1080 - (FR.x + FR.w) + 26,
          top: FR.y + 16,
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "4px 14px",
          borderRadius: 10,
          backgroundColor: p.panel2,
          opacity: fadeIn(f, S3 + 10),
        }}
      >
        <div style={{ fontFamily: MONO, fontSize: 22, color: p.muted, letterSpacing: 2 }}>PODS</div>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, color: p.accent, minWidth: 56, textAlign: "right" }}>{count}</div>
      </div>

      {/* Nodes (the machines) */}
      {NXI.map((x, n) => (
        <StoryNode key={n} x={x} y={NY} label={`Node ${n + 1}`} at={50 + n * 14} opacity={nodesOut} glow={nodeGlow} />
      ))}

      {/* traffic: visitors → Pods */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {f > 110 && visible.length > 0
          ? Array.from({ length: Math.round(5 + load * 30) }, (_, k) => {
              const t = ((f * 0.026 + random(`tp${k}`)) % 1 + 1) % 1;
              const target = visible[Math.floor(random(`tt${k}`) * visible.length)];
              const sx = SHOP.x + 80 + random(`tx${k}`) * (SHOP.w - 160);
              const sy = SHOP.y + SHOP.h;
              return <circle key={k} cx={sx + (target.x - sx) * t} cy={sy + (target.y - sy) * t} r={6} fill={p.accent} opacity={Math.sin(t * Math.PI) * 0.8} />;
            })
          : null}
      </svg>

      {/* Pods */}
      {pods.map((st, i) => {
        if (!st) return null;
        const flash = L === 0 ? (st.flash < 1 ? st.flash : f >= POD_CARD && podPulse < 1 ? podPulse : 0) : st.flash > 0 && st.flash < 1 ? st.flash : 0;
        return (
          <div key={i} style={{ position: "absolute", left: st.x - st.size / 2, top: st.y - st.size / 2, scale: String(st.s), opacity: Math.min(1, st.s * 1.5) }}>
            {st.size < 52 ? <TinyPod size={st.size} /> : <MiniPod size={st.size} status="running" flash={flash} />}
          </div>
        );
      })}

      {/* definitions */}
      <div style={{ opacity: fadeInOut(f, POD_CARD, S3 - 2, 10) }}>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <line x1={156} y1={1040} x2={156} y2={interpolate(f, [POD_CARD, POD_CARD + 16], [1040, 876], { ...CL, easing: EASE_OUT })} stroke={p.accent} strokeWidth={4} strokeDasharray="10 8" />
          {f >= NODE_CARD ? (
            <line x1={855} y1={1040} x2={855} y2={interpolate(f, [NODE_CARD, NODE_CARD + 16], [1040, NY + 272 + 6], { ...CL, easing: EASE_OUT })} stroke={p.accent} strokeWidth={4} strokeDasharray="10 8" />
          ) : null}
        </svg>
        {[
          { at: POD_CARD, left: 80, icon: <MiniPod size={84} status="running" />, term: "Pod", def: "a copy of the app" },
          { at: NODE_CARD, left: 560, icon: <Server size={84} color={p.ink} />, term: "Node", def: "a machine it runs on" },
        ].map((c) => (
          <div
            key={c.term}
            style={{
              position: "absolute",
              top: 1040,
              left: c.left,
              width: 440,
              height: 250,
              borderRadius: 30,
              backgroundColor: p.panel,
              border: `4px solid ${p.accent}`,
              boxShadow: `0 0 40px ${withAlpha(p.accent, 0.25)}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              opacity: fadeIn(f, c.at),
              translate: rise(f, c.at, 30),
            }}
          >
            {c.icon}
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 54, color: p.accent }}>{c.term}</div>
            <div style={{ fontFamily: DISPLAY, fontSize: 36, color: p.ink }}>{c.def}</div>
          </div>
        ))}
      </div>

      {/* HPA */}
      <div
        style={{
          position: "absolute",
          top: 566,
          left: 100,
          right: 100,
          height: 96,
          borderRadius: 48,
          backgroundColor: p.panel2,
          border: `4px solid ${p.accent}`,
          boxShadow: `0 0 ${30 + 50 * hpaPulse}px ${withAlpha(p.accent, 0.35 + 0.4 * hpaPulse)}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          scale: String(pop(f, HPA_AT, 16) * (1 + 0.04 * hpaPulse)),
          opacity: fadeIn(f, HPA_AT, 6),
        }}
      >
        <Gauge size={58} color={p.accent} angle={interpolate(f, [HPA_AT, 700], [-40, 70], CL) + Math.sin(f / 5) * 6} />
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 40, color: p.ink }}>Horizontal Pod Autoscaler</div>
        <div style={{ padding: "4px 14px", borderRadius: 12, backgroundColor: p.safe, color: p.accentInk, fontFamily: MONO, fontWeight: 700, fontSize: 26 }}>+ Pods</div>
      </div>

      {/* several hundred */}
      <div
        style={{
          position: "absolute",
          top: 900,
          left: 130,
          right: 130,
          padding: "26px 20px",
          borderRadius: 34,
          backgroundColor: withAlpha(p.bg, 0.9),
          border: `4px solid ${p.accent}`,
          boxShadow: `0 0 60px ${withAlpha(p.accent, 0.4)}`,
          textAlign: "center",
          scale: String(pop(f, HUNDREDS_AT, 16)),
          opacity: fadeIn(f, HUNDREDS_AT, 6),
        }}
      >
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 80, lineHeight: 1.05, color: p.ink }}>Several hundred Pods</div>
        <div style={{ fontFamily: MONO, fontSize: 26, color: p.accent, marginTop: 10, letterSpacing: 2 }}>JOHN LEWIS · LOAD TESTS</div>
      </div>

      <Subs items={SUBS} />

      {[50, 64, 78].map((a) => (
        <Sfx key={`n${a}`} at={a} src="tick" volume={0.35} dur={8} />
      ))}
      {[100, 115, 130].map((a) => (
        <Sfx key={`p${a}`} at={a} src="tick" volume={0.3} dur={8} />
      ))}
      <Sfx at={POD_CARD} src="notify" volume={0.35} dur={30} />
      <Sfx at={NODE_CARD} src="notify" volume={0.35} dur={30} />
      <Sfx at={S3 + 4} src="whoosh" volume={0.4} />
      {LT.slice(1, 5).map((a) => (
        <Sfx key={`g${a}`} at={a} src="tick" volume={0.4} dur={10} />
      ))}
      <Sfx at={HPA_AT} src="ding" volume={0.4} dur={40} />
      <Sfx at={LT[5]} src="whoosh" volume={0.45} />
      <Sfx at={HUNDREDS_AT} src="boom" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};

