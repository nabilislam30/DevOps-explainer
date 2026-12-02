import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Sfx } from "../../../components/EpisodeShell";
import { CheckDot, fadeWindow } from "./Art";
import { CloudTile } from "./Tiles";
import { SceneTitle } from "./Chrome";
import { alpha, CODE, K, ROUND, snap } from "./style";

const DUR = 300;
const CARDS = [
  { cloud: "AWS", feature: "IRSA", color: K.aws, grad: ["#232F3E", "#3B4B61"], glyph: K.aws },
  { cloud: "GCP", feature: "Workload Identity", color: K.gcp, grad: ["#1A56C9", "#4C8DF6"], glyph: "#FFFFFF" },
  { cloud: "Azure", feature: "Workload Identity", color: K.azure, grad: ["#0A5BA8", "#2A9DF4"], glyph: "#FFFFFF" },
];
const CHECKS = ["No Static Keys", "Auto-Rotating", "CloudTrail Audited"];
const CARD_AT = 18;
const BEAM = 70;
const CHECK_AT = 140;
const TAG = 222;
const CX = [420, 960, 1500];

export const S4Parity: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const beam = interpolate(frame, [BEAM, BEAM + 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const oidc = snap(frame, fps, BEAM + 36);
  const pulse = 0.6 + 0.4 * Math.sin(frame / 7);
  const tag = snap(frame, fps, TAG);

  return (
    <AbsoluteFill style={{ opacity: fadeWindow(frame, DUR) }}>
      <SceneTitle step="04" label="SAME IDEA EVERYWHERE" color={K.emerald}>
        Cloud parity, powered by OIDC
      </SceneTitle>

      {/* OIDC beam linking all three */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={CX[0]} y1={660} x2={CX[0] + (CX[2] - CX[0]) * beam} y2={660} stroke={alpha(K.violet, 0.5)} strokeWidth={22} strokeLinecap="round" style={{ filter: "blur(6px)" }} opacity={pulse} />
        <line x1={CX[0]} y1={660} x2={CX[0] + (CX[2] - CX[0]) * beam} y2={660} stroke={K.violet} strokeWidth={8} strokeLinecap="round" />
        {CX.map((x, i) => (
          <line key={i} x1={x} y1={590} x2={x} y2={590 + 70 * beam} stroke={K.violet} strokeWidth={6} strokeLinecap="round" />
        ))}
      </svg>
      <div style={{ position: "absolute", left: 960 - 90, top: 660 - 32, width: 180, display: "flex", justifyContent: "center", scale: String(oidc) }}>
        <div style={{ padding: "8px 26px", borderRadius: 18, backgroundColor: K.violet, fontFamily: CODE, fontWeight: 800, fontSize: 32, color: "#FFFFFF", boxShadow: `0 0 ${36 * pulse}px ${K.violet}` }}>
          OIDC
        </div>
      </div>

      {CARDS.map((c, i) => {
        const s = snap(frame, fps, CARD_AT + i * 12);
        return (
          <div
            key={c.cloud}
            style={{
              position: "absolute",
              left: CX[i] - 250,
              top: 280,
              width: 500,
              height: 310,
              borderRadius: 40,
              backgroundColor: K.panel2,
              border: `5px solid ${c.color}`,
              boxShadow: `0 24px 50px rgba(0,0,0,0.4), 0 0 40px ${alpha(c.color, 0.2)}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              scale: String(s),
            }}
          >
            <CloudTile size={130} grad={c.grad} id={`cloud-${c.cloud}`} glyph={c.glyph} />
            <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 52, color: K.ink }}>{c.cloud}</div>
            <div style={{ fontFamily: CODE, fontWeight: 700, fontSize: 30, color: c.color }}>{c.feature}</div>
          </div>
        );
      })}

      {CHECKS.map((t, i) => {
        const s = snap(frame, fps, CHECK_AT + i * 22);
        return (
          <div
            key={t}
            style={{
              position: "absolute",
              left: CX[i] - 270,
              top: 770,
              width: 540,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 18,
              opacity: Math.min(1, s * 1.5),
              scale: String(0.6 + 0.4 * s),
            }}
          >
            <CheckDot size={72} color={K.emerald} />
            <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 42, color: K.ink, whiteSpace: "nowrap" }}>{t}</div>
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          top: 930,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: ROUND,
          fontWeight: 900,
          fontSize: 54,
          color: K.ink,
          opacity: Math.min(1, tag * 1.5),
          scale: String(0.8 + 0.2 * tag),
        }}
      >
        Static keys are a <span style={{ color: K.coral }}>relic.</span> Stop using them.
      </div>

      {CARDS.map((c, i) => (
        <Sfx key={c.cloud} at={CARD_AT + i * 12} src="tick" volume={0.45} dur={10} />
      ))}
      <Sfx at={BEAM} src="whoosh" volume={0.45} />
      <Sfx at={BEAM + 36} src="lock" volume={0.55} dur={15} />
      {CHECKS.map((t, i) => (
        <Sfx key={t} at={CHECK_AT + i * 22} src="ding" volume={0.3} dur={40} />
      ))}
      <Sfx at={TAG} src="boom" volume={0.5} dur={50} />
    </AbsoluteFill>
  );
};
